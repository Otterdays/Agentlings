import { dot, glow, oval, seenAt, still, type C } from '../draw';
import type { Layout } from '../layout';
import { drawAmbient, drawStaticRoom, flame } from '../room';
import { paintGround } from './ground';
import { MODELS } from './models';
import { drawProp } from './prop';
import { lookKey, PLAIN, settle, type PropLook } from './solidProp';
import { BRIDGE, FOOT, HOUSE, PEAKS, PLACES, RIVER, TREES, type Placed } from './map';

/** Dusk over the snow. Everything outdoors is tinted by this. */
export const DUSK = '#8da2dc';
/** The part of the light map the Lodge needs. The rest is plain dusk. */
export const LIT_HOUSE = { x: -80, y: -60, w: HOUSE.w + 200, h: 900 };
const TILT = 0.27;
/** Commonest first, so the valley fills in from the forest down. */
const KINDS = [MODELS.pine, MODELS.cottage, MODELS.lantern, ...Object.values(MODELS).filter((m) => m.id !== 'peak')];

const OBJECTS: Placed[] = [...PLACES, ...TREES,
  { id: 'bridge', x: BRIDGE.x, y: BRIDGE.y, yaw: 0, kind: 1, size: 1, on: true, snow: 0.45 },
  { id: 'bridge', x: BRIDGE.x, y: BRIDGE.y, yaw: 0, kind: 2, size: 1, on: true, snow: 1 }];
/** Which things are in front. Benches sit a little back, so whoever sits on them is in front. */
const depth = (p: Placed) => p.y + (p.id === 'bench' ? -16 : p.id === 'bridge' ? (p.kind === 1 ? -44 : 26) : 0);
const HOUSES = PLACES.filter((p) => p.id === 'cottage'), LANTERNS = PLACES.filter((p) => p.id === 'lantern'), STALLS = PLACES.filter((p) => p.id === 'stall');
const TOWER = PLACES.find((p) => p.id === 'tower')!, FIRE = PLACES.find((p) => p.id === 'campfire')!;

/** Where a point on a model ends up in the room. */
function spot(p: Placed, x: number, y: number, z: number) {
  const a = Math.cos(p.yaw), b = Math.sin(p.yaw), across = a * x - b * z, toward = b * x + a * z;
  return { x: p.x + across * p.size, y: p.y - (Math.cos(TILT) * y - Math.sin(TILT) * toward) * p.size };
}
const CHIMNEYS = HOUSES.filter((p) => p.on).map((p) => spot(p, 38, 184, -18));
const WINDOWS = HOUSES.filter((p) => p.on).flatMap((p) => [spot(p, -42, 56, 66), spot(p, 42, 56, 66), spot(p, 0, 106, 66), spot(p, p.yaw < 0 ? -74 : 74, 54, 0)]);

/** One tile of still land: snow, mountains and the Lodge. `ox`,`oy` place the room's 0,0 on the tile. */
export function paintTile(c: C, L: Layout, size: number, ox: number, oy: number, scale: number) {
  const x = -ox / scale, y = -oy / scale, w = size / scale;
  paintGround(c, x, y, size, size, scale);
  c.save(); c.setTransform(scale, 0, 0, scale, ox, oy); c.lineJoin = 'round';
  const touches = (l: number, t: number, wide: number, high: number) => l < x + w && l + wide > x && t < y + w && t + high > y;
  for (const p of PEAKS) {
    const [bw, up, down] = MODELS.peak.box, k = p.size;
    if (!touches(p.x - (bw / 2) * k, p.y - up * k, bw * k, (up + down) * k)) continue;
    c.save(); c.translate(p.x, p.y); c.scale(k, k); drawProp(c, 'peak', { ...PLAIN, kind: p.kind, on: p.on }, scale * k, false); c.restore();
  }
  // Mist where the mountains meet the forest.
  if (y < FOOT + 160 && y + w > FOOT - 260) {
    const g = c.createLinearGradient(0, FOOT - 260, 0, FOOT + 160);
    g.addColorStop(0, 'rgba(226,232,255,0)'); g.addColorStop(0.55, 'rgba(226,232,255,.8)'); g.addColorStop(1, 'rgba(226,232,255,0)');
    c.fillStyle = g; c.fillRect(x, FOOT - 260, w, 420);
  }
  if (touches(HOUSE.x - 20, HOUSE.y - 20, HOUSE.w + 70, HOUSE.h + 60)) drawStaticRoom(c, L, LIT_HOUSE);
  c.restore();
}

export const paintLodgeLight = (c: C, L: Layout) => drawAmbient(c, L, LIT_HOUSE, DUSK);

/** The light under everything: dusk on the snow, brighter toward the sky. */
export function duskLight(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = DUSK; c.fillRect(x, y, w, h);
  if (y > FOOT + 60) return;
  c.fillStyle = 'rgba(236,232,255,.13)';
  for (let i = 0; i < 9; i++) { const low = FOOT + 60 - i * 34; if (low > y) c.fillRect(x, y, w, low - y); }
}

/** Everything standing outdoors that is on screen, ready to be sorted with the crew. */
export function valleyItems(c: C, scale: number, ox: number, oy: number, christmas: boolean, t: number, frame: number): { y: number; draw: () => void }[] {
  const items: { y: number; draw: () => void }[] = [], ready = settle(KINDS, frame);
  for (const p of OBJECTS) {
    const [w, up, down] = MODELS[p.id].box, k = p.size;
    if (!ready.has(p.id)) continue;
    if (!seenAt(p.x, p.y - ((up - down) / 2) * k, (w / 2) * k + 20, ((up + down) / 2) * k)) continue;
    items.push({ y: depth(p), draw: () => {
      const look: PropLook = { yaw: p.yaw, on: p.on, snow: p.snow, kind: p.kind, christmas: christmas && p.on };
      // Stand on a whole pixel, so the kept picture stays sharp.
      const x = (Math.round(p.x * scale + ox) - ox) / scale, y = (Math.round(p.y * scale + oy) - oy) / scale, wide = w + 44;
      c.save(); c.translate(x, y); c.scale(k, k);
      still(c, `${lookKey(MODELS[p.id], look)} ${k}`, -wide / 2, -up, wide, up + down, (c) => drawProp(c, p.id, look, scale * k));
      c.restore();
      if (p === FIRE) flame(c, p.x, p.y - 10, t, 0.95);
    } });
  }
  return items;
}

/** Smoke from the chimneys and light on the water. */
export function drawValleyLive(c: C, t: number) {
  for (const [i, s] of CHIMNEYS.entries()) {
    if (!seenAt(s.x + 30, s.y - 70, 90, 110)) continue;
    for (let k = 0; k < 7; k++) {
      const p = (t * 0.085 + k / 7 + i * 0.31) % 1, r = 6 + p * 17;
      oval(c, s.x + p * 58 + Math.sin(t * 0.7 + k * 2 + i) * 5 * p, s.y - p * 128, r, r * 0.86, `rgba(236,240,255,${(0.62 * Math.sin(Math.min(1, p * 5) * Math.PI * 0.5) * (1 - p)).toFixed(3)})`, 0);
    }
  }
  c.save(); c.lineCap = 'round'; c.lineWidth = 2.4;
  for (let i = 1; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
    if (!seenAt(ax, ay, 120, 120)) continue;
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.22 + k / 3 + i * 0.37) % 1, off = ((i * 37 + k * 53) % 60) - 30, x = ax + dx * p * l - dy * off, y = ay + dy * p * l + dx * off;
      if (Math.abs(x - BRIDGE.x) < 160 && Math.abs(y - BRIDGE.y) < 60) continue;
      c.strokeStyle = `rgba(226,245,255,${(0.75 * Math.sin(p * Math.PI)).toFixed(3)})`;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * 17, y + dy * 17); c.stroke();
    }
  }
  c.restore();
}

/** Warm pools on the snow, drawn into the light map. */
export function valleyLights(c: C, t: number) {
  const pool = (x: number, y: number, r: number, rgb: string, a: number) => { if (seenAt(x, y, r, r)) glow(c, x, y, r, rgb, a); };
  pool(FIRE.x, FIRE.y - 20, 430 + Math.sin(t * 7) * 9 + Math.sin(t * 13) * 5, '255,155,70', 0.8);
  for (const p of LANTERNS) pool(p.x, p.y - 34, 185, '255,180,95', 0.5);
  for (const p of HOUSES) if (p.on) { const s = spot(p, 0, 20, 96); pool(s.x, s.y, 245, '255,175,90', 0.55); }
  for (const p of STALLS) pool(p.x, p.y - 40, 190, '255,185,105', 0.55);
  pool(TOWER.x, TOWER.y - 185, 190, '255,205,135', 0.75); pool(TOWER.x, TOWER.y - 20, 200, '255,195,120', 0.5);
}

/** Halos round whatever burns, added last. */
export function valleyGlow(c: C, t: number) {
  const halo = (x: number, y: number, r: number, rgb: string, a: number) => { if (seenAt(x, y, r, r)) glow(c, x, y, r, rgb, a); };
  halo(FIRE.x, FIRE.y - 34, 130 + Math.sin(t * 8) * 6, '255,130,50', 0.5);
  for (const [i, p] of LANTERNS.entries()) halo(p.x, p.y - 87 * p.size, 50, '255,190,95', 0.55 + 0.05 * Math.sin(t * 3 + i * 1.9));
  for (const w of WINDOWS) halo(w.x, w.y, 34, '255,180,85', 0.34);
  halo(TOWER.x, TOWER.y - 190, 92, '255,205,120', 0.36);
  // The northern lights breathe.
  for (let i = 0; i < 9; i++) {
    const x = -700 + i * 520 + Math.sin(t * 0.11 + i * 1.7) * 130, y = -765 + Math.sin(i * 2.3) * 55;
    if (!seenAt(x, y, 420, 130)) continue;
    c.save(); c.translate(x, y); c.scale(3.1, 1);
    glow(c, 0, 0, 125, i % 3 === 1 ? '150,110,255' : '80,255,180', 0.15 + 0.13 * Math.sin(t * 0.35 + i * 2.1), true); c.restore();
  }
}

/** Embers drifting up from the campfire, after the lighting so they shine. */
export function drawEmbers(c: C, t: number) {
  if (!seenAt(FIRE.x, FIRE.y - 80, 60, 100)) return;
  for (let i = 0; i < 9; i++) {
    const p = (t * 0.28 + i / 9) % 1; c.globalAlpha = (1 - p) * 0.95; c.fillStyle = i % 2 ? '#ffc25a' : '#ff8a3c';
    dot(c, FIRE.x + Math.sin(i * 7 + t * 1.4) * (8 + p * 26), FIRE.y - 40 - p * 120, 1.9 - p);
  }
  c.globalAlpha = 1;
}
