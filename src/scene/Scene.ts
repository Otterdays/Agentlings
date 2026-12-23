import { crewIn, desksIn } from '../core/rooms';
import type { OfficeStore } from '../core/store';
import type { RoomId } from '../core/types';
import type { VideoSettings } from '../core/video';
import { Actor } from './actor';
import { drawAgentSprite } from './agentSprite';
import { drawCrewV2 } from './crew-v2/renderer';
import { drawFurniture } from './furniture/draw';
import { CatBody } from './critters/cat-v2/CatBody';
import { CritterBody } from './critters/CritterBody';
import { glow, seen, seenAt, setSeen, shadow, still, type C } from './draw';
import { Painter, type Tile } from './gpu/painter';
import { buildWalkGrid, CUB, cubicleAt, LAYOUTS, seatOf, yardOf, type Layout } from './layout';
import { drawCritterBubble, drawNameTag, drawStatus, drawWorkParticles } from './overlay';
import { drawArmchair, drawBoard, drawCat, drawChair, drawCoffeeBar, drawCubicle, drawDecorGlow, drawLongTable, drawScreen, drawStool, drawTable, drawTreeLive, drawTreeSprite, drawWallBulbs, drawWallDecorStatic, hangLights, steam, trainCars, type Lights } from './props';
import { drawAmbient, drawFire, drawOutdoorSnow, drawStaticRoom, drawWindowSnow, windowGlass } from './room';
import { dropPictures } from './world/solidProp';
import { drawEmbers, drawValleyLive, duskLight, LIT_HOUSE, paintLodgeLight, paintTile, valleyGlow, valleyItems, valleyLights } from './world/Valley';

const PANELS = ['#c9766a', '#d9a05b', '#7f9f78', '#7d97b5', '#b98a9e', '#c99a6a'];
const layer = () => document.createElement('canvas');
const ease = (from: number, to: number, dt: number, rate = 7) => from + (to - from) * (1 - Math.exp(-dt * rate));
const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
/** The light map is blurry by nature, so a quarter of the resolution is plenty. */
const LIGHT_RES = 0.25;
/** Frames a second while resting behind another window. */
const RESTING = 10;
/** Wide decor is kept in pieces this long, so it fits the sprite sheet and off-screen pieces are skipped. */
const DECOR_STEP = 400;
/** The valley's land is painted in squares this many pixels wide, as they come into view. */
const TILE = 1024;
interface Land { picture: WebGLTexture | HTMLCanvasElement; used: number }

/** CSS pixels covered by floating controls. The room is framed in what is left. */
export interface Insets { right: number; top: number; bottom: number }

export class Scene {
  /** What the room is drawn on: the GPU painter, or a 2D canvas. Both take the same calls. */
  private ctx!: C;
  private gpu: Painter | null = null;
  private engine = '';
  /** What the cached layers were made for, so they are only remade when that changes. */
  private framed = '';
  private drawn = 0;
  private room!: RoomId;
  private L!: Layout;
  private lights!: Lights;
  private actors: Actor[] = [];
  private critters: CritterBody[] = [];
  private cats: CatBody[] = [];
  private power = new Map<string, number>();
  private xmas: number;
  private bg = layer();
  private decor = layer();
  private tree = layer();
  private ambient = layer();
  private light = layer();
  private scale = 1;
  private ox = 0;
  private oy = 0;
  /** Horizontal camera offset in device pixels. Non-zero only when the room is wider than the view. */
  private pan = 0;
  private panTo = 0;
  private maxPan = 0;
  /** The same, up and down. Only the valley is taller than the view. */
  private panY = 0;
  private panYTo = 0;
  private maxPanY = 0;
  private freeH = 1;
  /** The spot in the world to keep in the middle when the zoom changes. */
  private focus: { x: number; y: number } | null = null;
  private land = new Map<string, Land>();
  private freeW = 1;
  private follow: string | null = null;
  private close = false;
  private hover: string | null = null;
  private last = 0;
  private raf = 0;
  private calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** Told after every re-frame whether zooming would change anything. */
  onFrame: (f: { close: boolean; canZoom: boolean; canPan: boolean }) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private store: OfficeStore, private insets: () => Insets, private video: VideoSettings) {
    this.useEngine();
    const s = store.get();
    s.cubicles.forEach((c) => this.power.set(c.id, c.enabled ? 1 : 0));
    this.xmas = s.decor.christmas ? 1 : 0;
    this.enter(s.room);
    let selected = s.selectedId;
    store.subscribe((n) => {
      if (n.room !== this.room) { this.enter(n.room); this.refit(); }
      if (n.selectedId !== selected) this.follow = selected = n.selectedId;
    });
    new ResizeObserver(() => this.refit()).observe(this.canvas.parentElement!);
    video.subscribe(() => { this.useEngine(); this.refit(); });
    // Words drawn before the font arrived were drawn in the wrong one.
    document.fonts?.addEventListener('loadingdone', () => this.gpu?.drop());
    addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement;
      if (el.matches?.('textarea, input')) return;
      if (e.key === 'ArrowLeft') this.nudge(-260);
      if (e.key === 'ArrowRight') this.nudge(260);
      if (e.key === 'ArrowUp') this.nudge(0, -220);
      if (e.key === 'ArrowDown') this.nudge(0, 220);
    });
  }

  /** Pick who paints. A canvas can only ever have one kind of painter, so switching swaps it. */
  private useEngine() {
    const { engine } = this.video.get();
    if (engine === this.engine) return;
    const fresh = () => { const cv = this.canvas.cloneNode() as HTMLCanvasElement; this.canvas.replaceWith(cv); this.canvas = cv; };
    if (this.engine) fresh();
    this.dropLand();
    this.engine = engine; this.framed = '';
    this.gpu = engine === 'fast' ? Painter.on(this.canvas) : null;
    if (this.gpu) {
      this.ctx = this.gpu as unknown as C;
      this.gpu.onReset = () => { this.land.clear(); this.framed = ''; this.refit(); };
    } else {
      // No graphics card, or the classic engine was asked for.
      if (engine === 'fast') fresh();
      this.ctx = this.canvas.getContext('2d', { alpha: false })!;
    }
    this.bindPointer();
  }

  /** Put the visible crew in a room. Their state carries on untouched. */
  private enter(room: RoomId) {
    const s = this.store.get(), desks = desksIn(s);
    this.room = room;
    this.L = LAYOUTS[room];
    this.lights = hangLights(this.L);
    buildWalkGrid(this.L, desks);
    const standing = this.L.spots.filter((p) => !p.sit);
    this.actors = crewIn(s).map((a, i) => {
      const desk = desks.find((c) => c.id === a.deskId && c.enabled);
      return new Actor(a, desk && a.status !== 'walking' ? seatOf(this.L, desk) : standing[i % standing.length], this.L);
    });
    this.critters = s.critters.filter((k) => k.species === 'reindeer').map((k) => new CritterBody(k, yardOf(this.L)));
    this.cats = s.critters.filter((k) => k.species === 'cat').map((k) => new CatBody(k, this.L, desks.filter((d) => d.enabled)));
    this.hover = null;
    const el = this.canvas.parentElement!;
    // Small rooms open whole. Wide rooms, and any room on a phone, open close up.
    this.close = room !== 'cabin' || el.clientWidth < el.clientHeight;
    this.maxPan = this.maxPanY = 0;
    this.focus = this.L.world?.home ?? null;
  }

  setClose(close: boolean) { this.keepFocus(); this.close = close; this.refit(); }

  /** Remember what is in the middle of the view, so a new zoom stays on it. */
  private keepFocus() {
    if (this.L.world) this.focus = { x: (this.panTo + this.freeW / 2 - this.ox) / this.scale, y: (this.panYTo + this.freeTop + this.freeH / 2 - this.oy) / this.scale };
  }
  private freeTop = 0;

  private bindPointer() {
    const { canvas } = this;
    let drag: { x: number; y: number; pan: number; panY: number; moved: boolean } | null = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, pan: this.panTo, panY: this.panYTo, moved: false }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (drag && (this.maxPan || this.maxPanY) && (drag.moved || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5)) {
        drag.moved = true; this.follow = null; this.hover = null;
        this.panTo = this.pan = clamp(drag.pan - (e.clientX - drag.x) * this.dpr, this.maxPan);
        this.panYTo = this.panY = clamp(drag.panY - (e.clientY - drag.y) * this.dpr, this.maxPanY);
      } else this.hover = this.hit(e) ?? this.hitCat(e)?.critter.id ?? null;
      canvas.style.cursor = drag?.moved ? 'grabbing' : this.hover ? 'pointer' : this.maxPan || this.maxPanY ? 'grab' : this.L.world && !this.close ? 'zoom-in' : 'default';
    });
    canvas.addEventListener('pointerup', (e) => { if (drag && !drag.moved) {
      const agent = this.hit(e), cat = agent ? null : this.hitCat(e);
      if (cat) this.store.pet(cat.critter.id);
      // From above, a click on the land goes there.
      else if (!agent && this.L.world && !this.close) { this.focus = this.point(e); this.close = true; this.refit(); }
      else this.store.select(agent);
    } drag = null; });
    canvas.addEventListener('pointercancel', () => (drag = null));
    canvas.addEventListener('pointerleave', () => (this.hover = null));
    canvas.addEventListener('wheel', (e) => {
      if (!this.maxPan && !this.maxPanY) return;
      const k = e.deltaMode ? 30 : 1;
      e.preventDefault();
      if (this.maxPanY) this.nudge((e.shiftKey ? e.deltaX || e.deltaY : e.deltaX) * k, e.shiftKey ? 0 : e.deltaY * k); else this.nudge((e.deltaX || e.deltaY) * k);
    }, { passive: false });
  }

  private nudge(px: number, py = 0) { this.follow = null; this.panTo = clamp(this.panTo + px * this.dpr, this.maxPan); this.panYTo = clamp(this.panYTo + py * this.dpr, this.maxPanY); }
  private get dpr() { return Math.min(2, devicePixelRatio || 1) * this.video.get().sharpness; }

  start() {
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const { fps, rest } = this.video.get(), cap = rest && !document.hasFocus() ? RESTING : fps;
      // Half a screen refresh of slack, so a cap lands on the nearest refresh.
      if (cap && now - this.last < 1000 / cap - 8) return;
      const dt = Math.min(cap ? 0.15 : 0.05, (now - this.last) / 1000 || 0);
      this.last = now;
      this.update(dt);
      this.render(now / 1000);
    };
    this.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(this.raf);
  }

  /** Where the pointer is, in room units. */
  private point(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect(), k = this.canvas.width / r.width;
    return { x: ((e.clientX - r.left) * k - this.ox + this.pan) / this.scale, y: ((e.clientY - r.top) * k - this.oy + this.panY) / this.scale };
  }

  private hitCat(e: PointerEvent) {
    const { x, y } = this.point(e);
    return this.cats.find((cat) => cat.hit(x, y));
  }

  private hit(e: PointerEvent): string | null {
    const { x, y } = this.point(e);
    const hits = this.actors.filter((a) => Math.abs(x - a.x) < 28 && y > a.y - 112 && y < a.y + 12);
    return hits.sort((a, b) => b.y - a.y)[0]?.agent.id ?? null;
  }

  /** Frames drawn so far, for the frame rate readout. */
  get frames() { return this.drawn; }
  /** Is the graphics card doing the drawing? */
  get fast() { return !!this.gpu; }

  /** Re-frame the room and redraw every cached layer. Call when the controls change size. */
  refit() {
    const el = this.canvas.parentElement!, { dpr, L } = this, V = L.view, inset = this.insets();
    const framed = [this.room, this.close, el.clientWidth, el.clientHeight, dpr, inset.right, inset.top, inset.bottom].join();
    if (framed === this.framed) return;
    this.framed = framed;
    const w = Math.max(1, Math.round(el.clientWidth * dpr)), h = Math.max(1, Math.round(el.clientHeight * dpr));
    const freeW = Math.max(1, w - inset.right * dpr), freeH = Math.max(1, h - (inset.top + inset.bottom) * dpr);
    const whole = Math.min(freeW / V.w, freeH / V.h), tall = freeH / (L.world?.closeH ?? V.h), canZoom = tall > whole * 1.08;
    setSeen(-Infinity, Infinity); // Cached layers cover the whole room, not just the view.
    // A window of a new size keeps looking at the same place.
    if (L.world && !this.focus) this.keepFocus();
    const at = this.maxPan ? this.panTo / this.maxPan : 0.5;
    this.canvas.width = w; this.canvas.height = h; this.freeW = freeW; this.freeH = freeH; this.freeTop = inset.top * dpr;
    this.scale = this.close && canZoom ? tall : whole;
    const roomW = V.w * this.scale;
    this.maxPan = Math.max(0, Math.round(roomW - freeW));
    this.ox = Math.round(Math.max(0, (freeW - roomW) / 2) - V.x * this.scale);
    this.oy = inset.top * dpr + (freeH - V.h * this.scale) / 2 - V.y * this.scale;
    this.pan = this.panTo = at * this.maxPan;
    this.panY = this.panYTo = this.maxPanY = 0;
    dropPictures();
    if (L.world) {
      const roomH = V.h * this.scale, look = this.focus ?? L.world.home;
      this.maxPanY = Math.max(0, Math.round(roomH - freeH));
      this.oy = Math.round(this.freeTop + Math.max(0, (freeH - roomH) / 2) - V.y * this.scale);
      this.pan = this.panTo = clamp(look.x * this.scale + this.ox - freeW / 2, this.maxPan);
      this.panY = this.panYTo = clamp(look.y * this.scale + this.oy - this.freeTop - freeH / 2, this.maxPanY);
      this.focus = null;
      this.dropLand();
      const lodge = (cv: HTMLCanvasElement) => {
        const k = this.scale * LIGHT_RES; cv.width = Math.ceil(LIT_HOUSE.w * k); cv.height = Math.ceil(LIT_HOUSE.h * k);
        const c = cv.getContext('2d')!; c.setTransform(k, 0, 0, k, -LIT_HOUSE.x * k, -LIT_HOUSE.y * k); paintLodgeLight(c, L);
      };
      if (this.gpu) this.gpu.resize(w, LIGHT_RES, null, lodge);
      else { lodge(this.ambient); this.prep(this.light, LIGHT_RES, w); this.keepTree(); }
      this.onFrame({ close: this.close, canZoom, canPan: true });
      this.render(performance.now() / 1000);
      return;
    }

    const full = { x: -this.ox / this.scale, y: -this.oy / this.scale, w: (w + this.maxPan) / this.scale, h: h / this.scale };
    if (this.gpu) this.gpu.resize(w + this.maxPan, LIGHT_RES, (cv, x) => {
      const c = cv.getContext('2d')!;
      c.setTransform(this.scale, 0, 0, this.scale, this.ox - x, this.oy); c.lineJoin = 'round';
      drawStaticRoom(c, L, full);
    }, (cv) => drawAmbient(this.prep(cv, LIGHT_RES, w + this.maxPan), L, full));
    else {
      drawStaticRoom(this.prep(this.bg, 1, w + this.maxPan), L, full);
      drawWallDecorStatic(this.prep(this.decor, 1, w + this.maxPan), L, this.lights);
      drawAmbient(this.prep(this.ambient, LIGHT_RES, w + this.maxPan), L, full);
      this.prep(this.light, LIGHT_RES, w);
      this.keepTree();
    }
    this.onFrame({ close: this.close, canZoom, canPan: this.maxPan > 0 });
    this.render(performance.now() / 1000); // Resizing clears the canvas, so avoid a blank frame.
  }

  private keepTree() {
    const k = this.scale * this.L.tree.scale;
    this.tree.width = Math.ceil(170 * k); this.tree.height = Math.ceil(210 * k);
    const tc = this.tree.getContext('2d')!;
    tc.scale(k, k); tc.translate(85, 180); tc.lineJoin = 'round';
    drawTreeSprite(tc);
  }

  private dropLand() {
    if (this.gpu && !this.gpu.lost) for (const l of this.land.values()) this.gpu.dropTile(l.picture as WebGLTexture);
    this.land.clear();
  }

  /** The squares of land on screen, painting any that are new. One more just out of sight is made ready each frame. */
  private landInView(pan: number, panY: number): (Omit<Tile, 'picture'> & { picture: Land['picture'] })[] {
    const { gpu, L, scale } = this, V = L.view, { width, height } = this.canvas;
    const get = (i: number, j: number) => {
      const key = `${i} ${j}`; let l = this.land.get(key);
      if (!l) {
        const cv = document.createElement('canvas'); cv.width = cv.height = TILE;
        paintTile(cv.getContext('2d', { alpha: false })!, L, TILE, this.ox - i * TILE, this.oy - j * TILE, scale);
        this.land.set(key, (l = { picture: gpu ? gpu.keepTile(cv) : cv, used: 0 }));
      }
      l.used = this.drawn; return l.picture;
    };
    const i0 = Math.floor(pan / TILE), i1 = Math.floor((pan + width - 1) / TILE), j0 = Math.floor(panY / TILE), j1 = Math.floor((panY + height - 1) / TILE), out = [];
    let made = this.land.size;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) out.push({ picture: get(i, j), x: i * TILE - pan, y: j * TILE - panY, w: TILE, h: TILE });
    made = this.land.size - made;
    // Only what the camera can reach is worth making early.
    const right = V.w * scale + this.ox + V.x * scale + width - this.freeW, low = V.h * scale + this.oy + V.y * scale + height - this.freeH;
    if (!made && this.drawn % 3 === 0) ahead: for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) {
      if (i < 0 || j < 0 || i * TILE > right || j * TILE > low || this.land.has(`${i} ${j}`)) continue;
      get(i, j); break ahead;
    }
    // Let go of land left far behind.
    const room = (i1 - i0 + 3) * (j1 - j0 + 3) + 12;
    if (this.land.size > room) for (const [key, l] of [...this.land].sort((a, b) => a[1].used - b[1].used).slice(0, this.land.size - room)) { gpu?.dropTile(l.picture as WebGLTexture); this.land.delete(key); }
    return out;
  }

  private prep(cv: HTMLCanvasElement, res: number, width: number): C {
    cv.width = Math.ceil(width * res); cv.height = Math.ceil(this.canvas.height * res);
    const c = cv.getContext('2d')!;
    c.setTransform(this.scale * res, 0, 0, this.scale * res, this.ox * res, this.oy * res);
    c.lineJoin = 'round';
    return c;
  }

  private update(dt: number) {
    const s = this.store.get(), desks = desksIn(s);
    this.xmas = ease(this.xmas, s.decor.christmas ? 1 : 0, dt);
    for (const c of s.cubicles) this.power.set(c.id, ease(this.power.get(c.id)!, c.enabled ? 1 : 0, dt));
    for (const a of this.actors) {
      const agent = s.agents.find((g) => g.id === a.agent.id);
      if (agent) a.update(dt, agent, desks, this.actors);
    }
    for (const b of this.critters) {
      const k = s.critters.find((g) => g.id === b.critter.id);
      if (k) b.update(dt, k);
    }
    for (const b of this.cats) {
      const k = s.critters.find((g) => g.id === b.critter.id);
      if (k) b.update(dt, k);
    }
    const target = this.actors.find((a) => a.agent.id === this.follow);
    if (target) {
      this.panTo = clamp(target.x * this.scale + this.ox - this.freeW / 2, this.maxPan);
      this.panYTo = clamp((target.y - 40) * this.scale + this.oy - this.freeTop - this.freeH / 2, this.maxPanY);
    }
    this.pan = this.calm.matches ? this.panTo : ease(this.pan, this.panTo, dt, 5);
    this.panY = this.calm.matches ? this.panYTo : ease(this.panY, this.panYTo, dt, 5);
  }

  private render(t: number) {
    this.drawn++;
    // A second try is only needed on the rare frame where the sprite sheet has to grow.
    for (let i = 0; i < 4; i++) { this.paint(t); if (!this.gpu || this.gpu.finish()) return; }
  }

  private paint(t: number) {
    const c = this.ctx, { gpu } = this, s = this.store.get(), { scale, L, lights } = this, pan = Math.round(this.pan), panY = Math.round(this.panY), ox = this.ox - pan, oy = this.oy - panY, { world } = L;
    // Calm stops the smoke, water and sky, but fires still flicker.
    const wt = this.calm.matches ? 4 : t;
    const vis = { x: -ox / scale, y: -oy / scale, w: this.canvas.width / scale, h: this.canvas.height / scale };
    const cubicles = desksIn(s);
    setSeen(vis.x, vis.x + vis.w, vis.y, vis.y + vis.h);
    const land = world && this.landInView(pan, panY);
    if (gpu) {
      gpu.begin(pan, scale, land as Tile[] | undefined);
      const k = scale * LIGHT_RES;
      const place = () => c.setTransform(k, 0, 0, k, ox * LIGHT_RES, oy * LIGHT_RES), draw = () => { place(); this.drawLights(c, t); };
      if (world) gpu.lights(ox * LIGHT_RES + LIT_HOUSE.x * k, oy * LIGHT_RES + LIT_HOUSE.y * k, draw, () => { place(); duskLight(c, vis.x, vis.y, vis.w, vis.h); });
      else gpu.lights(-pan * LIGHT_RES, 0, draw);
    } else {
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (land) for (const l of land) c.drawImage(l.picture as HTMLCanvasElement, l.x, l.y); else c.drawImage(this.bg, -pan, 0);
    }
    c.setTransform(scale, 0, 0, scale, ox, oy);
    c.lineJoin = 'round';
    drawWindowSnow(c, L, t); windowGlass(c, L); drawFire(c, L, t);
    if (this.xmas > 0.01) {
      c.globalAlpha = this.xmas;
      if (gpu || world) this.decorStills(c);
      else { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.decor, -pan, 0); c.setTransform(scale, 0, 0, scale, ox, oy); }
      drawWallBulbs(c, lights, t);
      c.globalAlpha = 1;
    }

    // Painter's order by the y of whatever touches the floor.
    const solid = this.video.get().style === 'solid', festive = this.xmas > 0.5;
    const { table, board, coffee, chairs, tree, longTable, cat } = L;
    const items: { y: number; draw: () => void }[] = [
      { y: table.y, draw: () => {
        if (solid) {
          c.save(); c.translate(table.x, table.y + 8);
          const ok = drawFurniture(c, 'table', { on: true, christmas: festive }, scale);
          c.restore();
          if (ok) { steam(c, table.x + 12, table.y - 24, t); return; }
        }
        drawTable(c, table, t, this.xmas);
      } },
      { y: board.y, draw: () => {
        if (solid) {
          c.save(); c.translate(board.x, board.y + 2);
          const ok = drawFurniture(c, 'board', { on: true, christmas: festive }, scale);
          c.restore();
          if (ok) return;
        }
        drawBoard(c, board);
      } },
      { y: coffee.y, draw: () => {
        if (solid) {
          c.save(); c.translate(coffee.x, coffee.y + 2);
          const ok = drawFurniture(c, 'coffee', { on: true, christmas: festive }, scale);
          c.restore();
          if (ok) { steam(c, coffee.x - 18, coffee.y - 60, t); return; }
        }
        drawCoffeeBar(c, coffee, t, this.xmas);
      } },
      ...chairs.map((p) => ({ y: p.y - 8, draw: () => {
        if (solid) {
          c.save(); c.translate(p.x, p.y + 4);
          const ok = drawFurniture(c, 'armchair', { on: true, christmas: festive }, scale);
          c.restore();
          if (ok) return;
        }
        drawArmchair(c, p);
      } })),
    ];
    if (longTable && seen(longTable.x, 160)) {
      items.push({ y: longTable.y, draw: () => {
        if (solid) {
          c.save(); c.translate(longTable.x, longTable.y + 20);
          const ok = drawFurniture(c, 'longtable', { on: true, christmas: festive }, scale);
          c.restore();
          if (ok) { for (const dx of [-102, 102]) steam(c, longTable.x + dx, longTable.y - 22, t + dx); return; }
        }
        drawLongTable(c, longTable, t, this.xmas);
      } });
      for (const p of L.spots) if (p.id.startsWith('bench')) items.push({ y: p.y - 1, draw: () => {
        if (solid) {
          c.save(); c.translate(p.x, p.y + 4);
          const ok = drawFurniture(c, 'stool', { on: true, christmas: festive }, scale);
          c.restore();
          if (ok) return;
        }
        drawStool(c, p);
      } });
    }
    if (cat) items.push({ y: cat.y, draw: () => drawCat(c, cat, t) });
    if (this.xmas > 0.01 && seen(tree.x, 160)) {
      items.push({ y: tree.y, draw: () => {
        c.save(); c.translate(tree.x, tree.y); c.scale(tree.scale, tree.scale);
        const grow = this.xmas > 0.999 ? 1 : this.xmas;
        if (solid) {
          c.scale(grow, grow);
          if (drawFurniture(c, 'tree', { on: true, christmas: true }, scale * tree.scale)) { drawTreeLive(c, t); c.restore(); return; }
          c.scale(1 / grow, 1 / grow);
        }
        if (gpu) { still(c, 'tree', -85, -180, 170, 210, drawTreeSprite, grow); c.scale(grow, grow); }
        else { c.scale(this.xmas, this.xmas); c.drawImage(this.tree, -85, -180, 170, 210); }
        drawTreeLive(c, t); c.restore();
      } });
      if (tree.train) items.push(...trainCars(c, tree, t, this.xmas));
    }
    cubicles.forEach((cub, i) => {
      const p = cubicleAt(L, cub), seat = seatOf(L, cub), sitter = this.actors.find((a) => a.seated && a.spot.id === cub.id);
      if (!seen(seat.x, 120)) return;
      const panel = PANELS[i % PANELS.length], colour = cub.enabled ? panel : '#80736e';
      items.push({ y: p.y + CUB.deskBottom, draw: () => {
        const power = this.power.get(cub.id)!, working = sitter?.agent.status === 'working';
        if (solid) {
          c.save(); c.translate(p.x + CUB.w / 2, p.y + CUB.deskBottom - 16);
          const ok = drawFurniture(c, 'desk', { on: power > 0.5, kind: i % 6, christmas: festive }, scale);
          c.restore();
          if (ok) {
            if (power > 0.02) {
              c.save(); c.translate(p.x + CUB.w / 2, p.y - 1); c.scale(0.92, 0.88);
              drawScreen(c, { x: -CUB.w / 2, y: -9 }, power, working, t, i + 1);
              c.restore();
            }
            if (power > 0.5) steam(c, p.x + CUB.w - 38, p.y + 22, t + i + 1);
            return;
          }
        }
        drawCubicle(c, p, power, working, panel, this.xmas, t, i + 1);
      } });
      items.push({ y: seat.y - 1, draw: () => {
        const dy = cub.enabled ? 0 : -10; // Tucked in when vacant.
        if (solid) {
          c.save(); c.translate(seat.x, seat.y + dy + 6);
          const ok = drawFurniture(c, 'chair', { on: cub.enabled, kind: 1, christmas: festive }, scale);
          if (ok && sitter?.dir === 'down') drawFurniture(c, 'chair', { on: cub.enabled, kind: 3, christmas: festive }, scale);
          c.restore();
          if (ok) return;
        }
        drawChair(c, seat.x, seat.y + dy, colour, 'base');
        if (sitter?.dir === 'down') drawChair(c, seat.x, seat.y, colour, 'behind');
      } });
      if (!sitter || sitter.dir === 'up') items.push({ y: seat.y + 1, draw: () => {
        const dy = cub.enabled ? 0 : -10;
        if (solid) {
          c.save(); c.translate(seat.x, seat.y + dy + 6);
          const ok = drawFurniture(c, 'chair', { on: cub.enabled, kind: 2, christmas: festive }, scale);
          c.restore();
          if (ok) return;
        }
        drawChair(c, seat.x, seat.y + dy, colour, 'front');
      } });
    });
    for (const a of this.actors) if (seenAt(a.x, a.y - 36, 60, 70)) items.push({ y: a.y, draw: () => this.drawActor(a, t) });
    for (const b of this.critters) items.push({ y: b.y, draw: () => b.draw(c, t, this.xmas > 0.5, scale) });
    for (const b of this.cats) items.push({ y: b.y, draw: () => b.draw(c, t, this.xmas > 0.5, scale) });
    if (world) { items.push(...valleyItems(c, scale, ox, oy, this.xmas > 0.5, wt, this.drawn)); drawValleyLive(c, wt); }
    items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
    c.globalAlpha = 1;

    // The GPU painter lights things as it draws them. From here on, nothing is lit.
    if (gpu) gpu.lit = false;
    else {
      this.renderLight(t, pan, ox, oy, vis);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'multiply';
      c.drawImage(this.light, 0, 0, this.canvas.width, this.canvas.height);
      c.setTransform(scale, 0, 0, scale, ox, oy);
    }
    c.globalCompositeOperation = 'lighter';
    if (this.xmas > 0.01) { c.globalAlpha = this.xmas; drawDecorGlow(c, L, lights, t); c.globalAlpha = 1; }
    if (world) valleyGlow(c, wt);
    glow(c, L.fire.x, 168, 110 + Math.sin(t * 8) * 5, '255,130,50', 0.42);
    for (const cub of cubicles) {
      const p = cubicleAt(L, cub), k = this.power.get(cub.id)!;
      glow(c, p.x + 31, p.y + 22, 52, '255,190,90', 0.42 * k);
      glow(c, p.x + CUB.w / 2, p.y + 10, 62, '110,220,210', 0.2 * k);
    }
    c.globalCompositeOperation = 'source-over';
    if (world) drawEmbers(c, wt);
    drawOutdoorSnow(c, L, t, vis, this.video.get().snow === 'light' ? 0.35 : 1);

    for (const b of this.critters) drawCritterBubble(c, b.critter.name, b.x, b.top);
    if (cat) drawCritterBubble(c, 'Cat v1', cat.x, cat.y - 26);
    for (const b of this.cats) { drawCritterBubble(c, b.critter.name, b.x, b.top); b.drawSigns(c, t); }
    for (const a of this.actors) if (a.agent.status === 'working' && a.arrived) drawWorkParticles(c, a, t);
    for (const a of [...this.actors].sort((p, q) => p.y - q.y)) {
      drawStatus(c, a, t);
      if (a.agent.id === this.hover || a.agent.id === s.selectedId) drawNameTag(c, a);
    }
  }

  private drawActor(a: Actor, t: number) {
    const c = this.ctx, { status, look } = a.agent, offset = a.agent.id.length * 1.7, upset = status === 'error';
    const sx = upset && !this.calm.matches ? Math.sin(t * 46) * (a.statusAge < 0.8 ? 3.5 : 1.3) : 0;
    if (a.agent.id === this.store.get().selectedId) {
      c.save(); c.setLineDash([9, 6]); c.lineDashOffset = -t * 14; c.strokeStyle = '#fffaf0'; c.lineWidth = 3.5;
      c.beginPath(); c.ellipse(a.x, a.y, 30, 13, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    if (!a.seated) shadow(c, a.x, a.y, 19, 7, 0.3);
    c.save(); c.translate(a.x + sx, a.y - (a.seated ? 7 : 0));
    const working = status === 'working' && a.arrived;
    const solid = this.video.get().style === 'solid' && drawCrewV2(c, look, {
      ...a.pose, t: t + offset, phase: a.phase, gait: 34, look: 0, yaw: a.yaw, calm: this.calm.matches, christmas: this.xmas > 0.5,
    }, this.scale, a.frame);
    if (!solid) {
      drawAgentSprite(c, look, {
        t: t + offset, dir: working && !a.atDesk ? 'down' : a.dir, stride: a.stride, moving: a.moving, seated: a.seated, typing: working,
        laptop: working && !a.atDesk, mug: a.arrived && a.spot.id === 'chairL' && status === 'idle',
        mood: !a.arrived ? 'calm' : upset ? 'upset' : status === 'needs_input' ? 'asking' : 'calm',
      });
    }
    c.restore();
  }

  /** Wall decor. Most of the wall is bare, so only the parts with something on them are kept. */
  private decorStills(c: C) {
    const { L, lights } = this, draw = (c: C) => drawWallDecorStatic(c, L, lights), { tree } = L;
    const piece = (x: number, y: number, w: number, h: number) => { if (seen(x + w / 2, w / 2)) still(c, `decor ${x} ${y}`, x, y, w, h, draw); };
    for (let x = L.l - 10; x < L.r + 10; x += DECOR_STEP) {
      piece(x, 36, DECOR_STEP, 44); // String lights and garlands.
      piece(x, 710, DECOR_STEP, 20); // Lights over the front wall.
    }
    for (const w of L.windows) piece(w.x - 4, 134, w.w + 8, 20);
    for (const x of L.wreaths) piece(x - 26, 80, 52, 54);
    piece(L.fire.x - 94, 80, 188, 54);
    if (tree.train) piece(tree.x - 136, tree.y - 56, 272, 112);
  }

  private renderLight(t: number, pan: number, ox: number, oy: number, vis: { x: number; y: number; w: number; h: number }) {
    const { scale } = this, c = this.light.getContext('2d')!, k = scale * LIGHT_RES;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.L.world) c.drawImage(this.ambient, -pan * LIGHT_RES, 0);
    c.setTransform(k, 0, 0, k, ox * LIGHT_RES, oy * LIGHT_RES);
    if (this.L.world) { duskLight(c, vis.x, vis.y, vis.w, vis.h); c.drawImage(this.ambient, LIT_HOUSE.x, LIT_HOUSE.y, this.ambient.width / k, this.ambient.height / k); }
    c.globalCompositeOperation = 'lighter';
    this.drawLights(c, t);
    c.globalCompositeOperation = 'source-over';
  }

  /** Every soft light in the room. */
  private drawLights(c: C, t: number) {
    const { L } = this;
    if (L.world) {
      valleyLights(c, t);
      for (const a of this.actors) if (a.y > 770) glow(c, a.x, a.y - 36, 95, '255,205,140', 0.45);
    }
    glow(c, L.fire.x, 215, 390 + Math.sin(t * 7) * 9 + Math.sin(t * 13) * 5, '255,170,90', 0.62);
    glow(c, (L.board.x + L.coffee.x) / 2, 590, 290, '255,190,120', 0.35);
    if (L.longTable) glow(c, L.longTable.x, L.longTable.y - 20, 270, '255,195,120', 0.45);
    glow(c, L.door, 660, 220, '255,190,120', 0.25);
    for (const cub of desksIn(this.store.get())) { const p = cubicleAt(L, cub); glow(c, p.x + CUB.w / 2, p.y + 45, 175, '255,200,125', 0.58 * this.power.get(cub.id)!); }
    for (const b of this.cats) glow(c, b.x, b.y - 22, 60, '255,205,140', 0.28);
    // Keep critters in their true colours out in the blue snow light.
    for (const b of this.critters) glow(c, b.x, b.y - 40, 105, '255,205,140', 0.6);
    if (this.xmas > 0.01) {
      glow(c, L.tree.x, L.tree.y - 70, 210 * L.tree.scale, '255,205,120', 0.5 * this.xmas);
      for (let x = 130; x < L.r; x += 130) glow(c, x, 70, 130, '255,200,130', 0.3 * this.xmas);
    }
  }
}
