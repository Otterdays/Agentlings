import type { C } from '../draw';
import { ADD, BACK_FRAG, BACK_VERT, BUTT, FRAG, KIND, LIT, VERT } from './shader';

/**
 * A stand-in for a 2D canvas that paints on the graphics card.
 *
 * It has the same methods and settings as CanvasRenderingContext2D (the part the
 * live art uses), so drawing code never knows the difference. Calls are only
 * written down. `finish` sends the whole frame over at once, in a few draw calls.
 *
 * Things that never move should go through `sprite`: drawn once by a real 2D
 * canvas at exact screen pixels, then reused.
 */

/** Numbers per instance. Must match the attributes in `link`. */
const SIZE = 30;
const TAU = Math.PI * 2;
/** Curves are split until they are within this many screen pixels of the truth. */
const FLAT = 0.1;
const ATLAS = 4096;

class Batch {
  f = new Float32Array(SIZE * 1024);
  u = new Uint32Array(this.f.buffer);
  n = 0;
  vao: WebGLVertexArrayObject | null = null;
  buffer: WebGLBuffer | null = null;
  next() {
    if ((this.n + 1) * SIZE > this.f.length) { const f = new Float32Array(this.f.length * 2); f.set(this.f); this.f = f; this.u = new Uint32Array(f.buffer); }
    return this.n++ * SIZE;
  }
}

/** Packs rectangles in rows. */
class Shelves {
  private x = 0; private y = 0; private row = 0;
  constructor(readonly w: number, readonly h: number) {}
  /** How far down it is used. */
  get used() { return this.y + this.row; }
  add(w: number, h: number): { x: number; y: number } | null {
    if (this.x + w > this.w) { this.y += this.row; this.x = this.row = 0; }
    if (w > this.w || this.y + h > this.h) return null;
    const at = { x: this.x, y: this.y };
    this.x += w; this.row = Math.max(this.row, h);
    return at;
  }
}

/** A piece of the still background, placed in screen pixels. */
export interface Tile { picture: WebGLTexture; x: number; y: number; w: number; h: number }
interface Sprite { x: number; y: number; w: number; h: number; dx: number; dy: number; k: number }
interface Job { s: Sprite; draw: (c: C) => void; scale: number; e: number; f: number }
interface Svg { lines: Float32Array; box: [number, number, number, number] }
/** A solid model's place in the shared model texture. */
export interface Slot { index: number; size: number; made: number }
interface Saved { a: number; b: number; c: number; d: number; e: number; f: number; s: number; alpha: number; fill: string; stroke: string; width: number; cap: CanvasLineCap; font: string; align: CanvasTextAlign; base: CanvasTextBaseline; op: GlobalCompositeOperation; clip: number; cx: number; cy: number; cw: number; ch: number; cr: number; dash: number[]; dashAt: number }

const LITTLE = document.createElement('canvas').getContext('2d')!;
const widths = new Map<string, TextMetrics>();

// ---- Colours, packed for the card ----
const colours = new Map<string, number>();
const pack = (r: number, g: number, b: number, a: number) => ((Math.round(a * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
let lastName = '', lastColour = 0;
function colour(s: string): number {
  // Snow and lights ask for the same one hundreds of times in a row.
  if (s === lastName) return lastColour;
  lastName = s;
  return (lastColour = colours.get(s) ?? read(s));
}
function read(s: string): number {
  // Fading colours are new every frame. Do not let them pile up.
  if (colours.size > 2000) colours.clear();
  let v: number;
  if (s.startsWith('rgb')) {
    const n = s.slice(s.indexOf('(') + 1, -1).split(',');
    v = pack(+n[0], +n[1], +n[2], n.length > 3 ? Math.max(0, Math.min(1, +n[3])) : 1);
    colours.set(s, v);
    return v;
  }
  const h = s.length === 4 ? s[1] + s[1] + s[2] + s[2] + s[3] + s[3] : s.slice(1);
  if (s[0] !== '#' || h.length !== 6) throw new Error(`The GPU painter cannot read the colour "${s}". Use #rrggbb or rgba().`);
  v = pack(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1);
  colours.set(s, v);
  return v;
}

export class Painter {
  // ---- The same settings a 2D canvas has ----
  globalAlpha = 1;
  fillStyle = '#000000';
  strokeStyle = '#000000';
  lineWidth = 1;
  lineCap: CanvasLineCap = 'butt';
  /** Every corner is round, which is what all the art asks for. */
  lineJoin: CanvasLineJoin = 'round';
  lineDashOffset = 0;
  font = '10px sans-serif';
  textAlign: CanvasTextAlign = 'start';
  textBaseline: CanvasTextBaseline = 'alphabetic';
  globalCompositeOperation: GlobalCompositeOperation = 'source-over';
  /** True until the lighting goes on. */
  lit = true;

  /** Compiled solid models live here, so they are dropped if the card resets. */
  programs = new Map<object, unknown>();
  lost = false;
  /** Set when everything cached has to be made again. */
  onReset: () => void = () => {};

  private a = 1; private b = 0; private c = 0; private d = 1; private e = 0; private f = 0;
  /** Screen pixels per unit. */
  private s = 1;
  /** The same for the room as a whole. Kept pictures use this, as things often pop up from nothing. */
  private unit = 1;
  private clipKind = 0; private cx = 0; private cy = 0; private cw = 0; private ch = 0; private cr = 0;
  private dash: number[] = [];
  private stack: Saved[] = [];
  private depth = 0;

  private room = new Batch();
  private glows = new Batch();
  private to = this.room;

  // ---- The path being drawn. Boxes and ovals stay whole, anything else becomes short lines ----
  private shapes = 0;
  private sKind = new Uint8Array(256);
  private sData = new Float32Array(256 * 5);
  private lines = new Float32Array(1024 * 4 * 16);
  private lineCount = 0;
  private lineRows = 0;
  private penX = 0; private penY = 0; private startX = 0; private startY = 0;
  private open = false;
  /** Has the pen touched down since beginPath? */
  private down = false;
  /** The last thing filled, so an outline in the same breath shares its quad. */
  private filled = -1;

  private main!: { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
  /** A much simpler program for the still room, which fills the whole screen. */
  private still!: { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
  private sprites = new Map<string, Sprite>();
  private shelves = new Shelves(ATLAS, 2048);
  private atlasH = 2048;
  private atlas: WebGLTexture | null = null;
  private jobs: Job[] = [];
  private full = false;
  private svgs = new Map<string, Svg>();
  private lineTex: WebGLTexture | null = null;
  private lightTex: WebGLTexture | null = null;
  private lightFbo: WebGLFramebuffer | null = null;
  private blank: WebGLTexture | null = null;
  private lightW = 1; private lightH = 1;
  private ambient: WebGLTexture | null = null;
  private tiles: WebGLTexture[] = [];
  private models: WebGLTexture | null = null;
  private modelFbo: WebGLFramebuffer | null = null;
  private again = false;
  private modelCell = 0; private modelCols = 0; private modelMade = 0;
  private slots: Slot[] = [];
  private scoutTex: WebGLTexture | null = null;
  private scoutFbo: WebGLFramebuffer | null = null;
  private scoutSize = 0;

  /** Null when the machine has no real graphics card for WebGL 2. */
  static on(canvas: HTMLCanvasElement): Painter | null {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (!gl) return null;
    const p = new Painter(canvas, gl);
    return p.link() ? p : null;
  }

  private constructor(readonly canvas: HTMLCanvasElement, readonly gl: WebGL2RenderingContext) {
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.forget(); if (this.link()) this.onReset(); });
  }

  private forget() {
    this.programs.clear(); this.sprites.clear(); this.jobs.length = 0; this.shelves = new Shelves(ATLAS, this.atlasH);
    this.atlas = this.lineTex = this.lightTex = this.lightFbo = this.ambient = this.models = this.modelFbo = this.blank = null;
    this.tiles = []; this.lineRows = this.modelCell = this.modelCols = this.scoutSize = 0; this.scoutTex = this.scoutFbo = null; this.slots = []; this.modelMade++;
  }

  private build(vert: string, frag: string) {
    const { gl } = this, program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error('Painter shader:', gl.getShaderInfoLog(s)); return null; }
    }
    gl.linkProgram(program); gl.useProgram(program);
    const at: Record<string, WebGLUniformLocation | null> = {};
    ['uSprites', 'uPicture', 'uModels', 'uLight', 'uLines', 'uSize', 'uAt'].forEach((n, i) => {
      at[n] = gl.getUniformLocation(program, n);
      if (i < 5 && at[n]) gl.uniform1i(at[n], i); // The first five are textures, each in its own place.
    });
    return { program, at };
  }

  private link() {
    const { gl } = this, main = this.build(VERT, FRAG), still = this.build(BACK_VERT, BACK_FRAG);
    if (!main || !still) return false;
    this.main = main; this.still = still;
    for (const b of [this.room, this.glows]) {
      b.vao = gl.createVertexArray(); b.buffer = gl.createBuffer();
      gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer);
      const put = (i: number, n: number, at: number, type: number = gl.FLOAT) => {
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, type !== gl.FLOAT, SIZE * 4, at * 4); gl.vertexAttribDivisor(i, 1);
      };
      put(0, 4, 0); put(1, 4, 4); put(2, 4, 8); put(3, 4, 12); put(4, 4, 16);
      put(5, 4, 20, gl.UNSIGNED_BYTE); put(6, 4, 21, gl.UNSIGNED_BYTE); put(7, 4, 22); put(8, 2, 26);
    }
    gl.bindVertexArray(null); // Solid models set up their own, and must not touch these.
    this.blank = this.texture(1, 1);
    return true;
  }

  private texture(w: number, h: number, smooth = true, floats = false) {
    const { gl } = this, t = gl.createTexture()!, f = smooth ? gl.LINEAR : gl.NEAREST;
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D, 1, floats ? gl.RGBA32F : gl.RGBA8, w, h);
    return t;
  }

  private picture(cv: HTMLCanvasElement) {
    const { gl } = this, t = this.texture(cv.width, cv.height);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    cv.width = cv.height = 0; // The card has it now.
    return t;
  }

  // ---- Layers ----

  /**
   * New size or framing: everything cached is for the old one. `paint` draws the
   * still room, shifted left by `x`. It is kept in strips no wider than any card allows.
   * Without `paint`, the caller keeps its own tiles and hands them to `begin`.
   */
  resize(width: number, lightRes: number, paint: ((cv: HTMLCanvasElement, x: number) => void) | null, paintAmbient: (cv: HTMLCanvasElement) => void) {
    const { gl, canvas } = this, strip = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    this.drop(); this.svgs.clear();
    this.tiles.forEach((t) => gl.deleteTexture(t)); this.tiles = [];
    if (paint) for (let x = 0; x < width; x += strip) {
      const cv = document.createElement('canvas');
      cv.width = Math.min(strip, width - x); cv.height = canvas.height;
      paint(cv, x); this.tiles.push(this.picture(cv));
    }
    this.strip = strip; this.backW = width;
    const cv = document.createElement('canvas');
    paintAmbient(cv);
    gl.deleteTexture(this.ambient); this.ambientW = cv.width; this.ambientH = cv.height; this.ambient = this.picture(cv);
    const w = Math.ceil(canvas.width * lightRes), h = Math.ceil(canvas.height * lightRes);
    if (w !== this.lightW || h !== this.lightH || !this.lightFbo) {
      gl.deleteTexture(this.lightTex); gl.deleteFramebuffer(this.lightFbo);
      this.lightW = w; this.lightH = h; this.lightTex = this.texture(w, h);
      this.lightFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.lightFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.lightTex, 0);
    }
  }
  private strip = 4096; private backW = 0; private ambientW = 0; private ambientH = 0;

  /** Throw away every sprite, for a new size or a font that just arrived. */
  drop() { this.sprites.clear(); this.jobs.length = 0; this.shelves = new Shelves(ATLAS, this.atlasH); }

  /** Hand a painted canvas to the card, as a tile for `begin`. The canvas is emptied. */
  keepTile(cv: HTMLCanvasElement) { return this.picture(cv); }
  dropTile(t: WebGLTexture) { this.gl.deleteTexture(t); }
  private backs: Tile[] = [];

  /** Start a frame. `pan` is how far the room has slid, in whole pixels, and `unit` is the size of one room unit. */
  begin(pan: number, unit: number, tiles?: Tile[]) {
    this.unit = unit;
    this.backs = tiles ?? this.tiles.map((picture, i) => ({ picture, x: i * this.strip - pan, y: 0, w: Math.min(this.strip, this.backW - i * this.strip), h: this.canvas.height }));
    this.room.n = this.glows.n = this.lineCount = this.depth = 0;
    this.filled = -1; this.lit = true; this.clipKind = 0; this.dash = []; this.globalAlpha = 1; this.globalCompositeOperation = 'source-over';
    this.setTransform(1, 0, 0, 1, 0, 0);
    this.to = this.room;
  }

  /** Record lights into the soft light map instead of the room. Draw with `glow` under the room's usual transform. The still light goes at x,y, over whatever `under` paints. */
  lights(x: number, y: number, draw: () => void, under?: () => void) {
    this.to = this.glows; this.lit = false;
    under?.();
    this.setTransform(1, 0, 0, 1, 0, 0);
    this.emit(KIND.picture, 0, 0, this.ambientW, this.ambientH, 0, 0, 0, 0, 0xffffffff, x, y, 1);
    this.globalCompositeOperation = 'lighter';
    draw();
    this.globalCompositeOperation = 'source-over';
    this.to = this.room; this.lit = true; this.filled = -1;
  }

  /** Send the frame. False means the sprites outgrew their sheet: draw the frame again. */
  finish(): boolean {
    const { gl } = this;
    if (this.lost) return true;
    if (this.full) { this.grow(); return false; }
    if (this.again) { this.again = false; return false; }
    this.bake();
    if (!this.atlas) this.atlas = this.texture(ATLAS, this.atlasH);
    gl.useProgram(this.main.program); gl.disable(gl.SCISSOR_TEST);
    const rows = Math.ceil(this.lineCount / 1024);
    if (rows > this.lineRows || !this.lineTex) { gl.deleteTexture(this.lineTex); this.lineRows = Math.max(16, rows * 2); this.lineTex = this.texture(1024, this.lineRows, false, true); }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.lineTex);
    if (rows) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, rows, gl.RGBA, gl.FLOAT, this.lines); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.models ?? this.blank);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // 1. The light map, a quarter of the size because light is soft.
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.ambient);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lightFbo); gl.viewport(0, 0, this.lightW, this.lightH);
    gl.uniform2f(this.main.at.uSize, this.lightW, this.lightH);
    gl.enable(gl.BLEND); this.send(this.glows);

    // 2. The still room, already lit. It covers everything, so nothing underneath is read back.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.lightTex);
    gl.activeTexture(gl.TEXTURE1); gl.disable(gl.BLEND);
    gl.useProgram(this.still.program); gl.uniform2f(this.still.at.uSize, this.canvas.width, this.canvas.height);
    this.backs.forEach(({ picture, x, y, w, h }) => {
      if (x >= this.canvas.width || x + w <= 0 || y >= this.canvas.height || y + h <= 0) return;
      gl.bindTexture(gl.TEXTURE_2D, picture); gl.uniform4f(this.still.at.uAt, x, y, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    // 3. Everything alive.
    gl.useProgram(this.main.program); gl.uniform2f(this.main.at.uSize, this.canvas.width, this.canvas.height);
    gl.enable(gl.BLEND); this.send(this.room);
    gl.bindVertexArray(null);
    return true;
  }

  private send(b: Batch) {
    const { gl } = this;
    gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, b.f, gl.STREAM_DRAW, 0, b.n * SIZE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n);
  }

  // ---- State, as on a 2D canvas ----

  save() {
    const o = (this.stack[this.depth++] ??= {} as Saved);
    o.a = this.a; o.b = this.b; o.c = this.c; o.d = this.d; o.e = this.e; o.f = this.f; o.s = this.s;
    o.alpha = this.globalAlpha; o.fill = this.fillStyle; o.stroke = this.strokeStyle; o.width = this.lineWidth; o.cap = this.lineCap;
    o.font = this.font; o.align = this.textAlign; o.base = this.textBaseline; o.op = this.globalCompositeOperation;
    o.clip = this.clipKind; o.cx = this.cx; o.cy = this.cy; o.cw = this.cw; o.ch = this.ch; o.cr = this.cr; o.dash = this.dash; o.dashAt = this.lineDashOffset;
  }
  restore() {
    if (!this.depth) return;
    const o = this.stack[--this.depth];
    this.a = o.a; this.b = o.b; this.c = o.c; this.d = o.d; this.e = o.e; this.f = o.f; this.s = o.s;
    this.globalAlpha = o.alpha; this.fillStyle = o.fill; this.strokeStyle = o.stroke; this.lineWidth = o.width; this.lineCap = o.cap;
    this.font = o.font; this.textAlign = o.align; this.textBaseline = o.base; this.globalCompositeOperation = o.op;
    this.clipKind = o.clip; this.cx = o.cx; this.cy = o.cy; this.cw = o.cw; this.ch = o.ch; this.cr = o.cr; this.dash = o.dash; this.lineDashOffset = o.dashAt;
    this.filled = -1;
  }
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) { this.a = a; this.b = b; this.c = c; this.d = d; this.e = e; this.f = f; this.s = Math.sqrt(Math.abs(a * d - b * c)); this.filled = -1; }
  translate(x: number, y: number) { this.e += this.a * x + this.c * y; this.f += this.b * x + this.d * y; this.filled = -1; }
  scale(x: number, y: number) { this.a *= x; this.b *= x; this.c *= y; this.d *= y; this.s *= Math.sqrt(Math.abs(x * y)); this.filled = -1; }
  rotate(r: number) {
    const k = Math.cos(r), n = Math.sin(r), { a, b, c, d } = this;
    this.a = a * k + c * n; this.b = b * k + d * n; this.c = c * k - a * n; this.d = d * k - b * n; this.filled = -1;
  }
  setLineDash(d: number[]) { this.dash = d; }

  // ---- Paths ----

  beginPath() { this.shapes = 0; this.open = this.down = false; this.filled = -1; }
  private whole(kind: number, x: number, y: number, rx: number, ry: number, r: number) {
    const i = this.shapes++, o = i * 5, { sData } = this;
    this.sKind[i] = kind; sData[o] = x; sData[o + 1] = y; sData[o + 2] = rx; sData[o + 3] = ry; sData[o + 4] = r;
    this.open = false;
  }
  rect(x: number, y: number, w: number, h: number) { this.whole(KIND.box, x + w / 2, y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, 0); }
  roundRect(x: number, y: number, w: number, h: number, r: number) { this.whole(KIND.box, x + w / 2, y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); }

  moveTo(x: number, y: number) { this.penX = this.startX = x; this.penY = this.startY = y; this.open = false; this.down = true; }
  /** Start a run of lines at the pen if there is none. sData holds: first line, how many, closed. */
  private run() {
    if (this.open) return;
    const i = this.shapes++, o = i * 5;
    this.sKind[i] = KIND.shape; this.sData[o] = this.lineCount; this.sData[o + 1] = 0; this.sData[o + 2] = 0;
    this.startX = this.penX; this.startY = this.penY; this.open = true;
  }
  private seg(x: number, y: number) {
    if (this.lineCount * 4 + 8 > this.lines.length) { const l = new Float32Array(this.lines.length * 2); l.set(this.lines); this.lines = l; }
    const o = this.lineCount++ * 4, { lines } = this;
    lines[o] = this.penX; lines[o + 1] = this.penY; lines[o + 2] = x; lines[o + 3] = y;
    this.penX = x; this.penY = y; this.sData[(this.shapes - 1) * 5 + 1]++;
  }
  lineTo(x: number, y: number) {
    if (!this.down) { this.moveTo(x, y); return; }
    this.run(); this.seg(x, y);
  }
  quadraticCurveTo(x1: number, y1: number, x: number, y: number) {
    this.run();
    const x0 = this.penX, y0 = this.penY, n = Math.max(1, Math.ceil(Math.sqrt((Math.hypot(x0 - 2 * x1 + x, y0 - 2 * y1 + y) * this.s) / (4 * FLAT))));
    for (let i = 1; i <= n; i++) { const u = i / n, v = 1 - u; this.seg(v * v * x0 + 2 * v * u * x1 + u * u * x, v * v * y0 + 2 * v * u * y1 + u * u * y); }
  }
  bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number) {
    this.run();
    const x0 = this.penX, y0 = this.penY, bend = Math.max(Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2), Math.hypot(x1 - 2 * x2 + x, y1 - 2 * y2 + y));
    const n = Math.max(1, Math.ceil(Math.sqrt((bend * 6 * this.s) / (8 * FLAT))));
    for (let i = 1; i <= n; i++) {
      const u = i / n, v = 1 - u, p = v * v * v, q = 3 * v * v * u, r = 3 * v * u * u, w = u * u * u;
      this.seg(p * x0 + q * x1 + r * x2 + w * x, p * y0 + q * y1 + r * y2 + w * y);
    }
  }
  arc(x: number, y: number, r: number, from: number, to: number) { this.ellipse(x, y, r, r, 0, from, to); }
  ellipse(x: number, y: number, rx: number, ry: number, turn: number, from: number, to: number) {
    if (!this.down && to - from >= TAU - 1e-4) { this.whole(KIND.oval, x, y, rx, ry, turn); return; }
    const k = Math.cos(turn), m = Math.sin(turn), big = Math.max(rx, ry) * this.s;
    const n = Math.max(2, Math.ceil(Math.abs(to - from) / (2 * Math.acos(Math.max(0, 1 - FLAT / Math.max(big, FLAT))))));
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n, px = Math.cos(a) * rx, py = Math.sin(a) * ry, X = x + px * k - py * m, Y = y + px * m + py * k;
      this.lineTo(X, Y);
    }
  }
  closePath() {
    if (!this.open) return;
    this.seg(this.startX, this.startY);
    this.sData[(this.shapes - 1) * 5 + 2] = 1; this.open = false;
  }

  /** The clip is one box or oval, set square to the screen. "evenodd" keeps what is outside the second box. */
  clip(rule?: CanvasFillRule) {
    const i = rule === 'evenodd' ? 1 : 0, o = i * 5, { sData, sKind, a, d } = this;
    if (sKind[i] === KIND.shape || this.b || this.c) throw new Error('The GPU painter only clips to boxes and ovals that are not turned.');
    this.cx = sData[o] * a + this.e; this.cy = sData[o + 1] * d + this.f;
    this.cw = sData[o + 2] * Math.abs(a); this.ch = sData[o + 3] * Math.abs(d); this.cr = sKind[i] === KIND.box ? sData[o + 4] * this.s : 0;
    this.clipKind = i ? 2 : sKind[i] === KIND.oval ? 3 : 1;
  }

  fill() { this.paint(colour(this.fillStyle), 0, 0); }
  stroke() {
    const ink = colour(this.strokeStyle), hw = this.lineWidth / 2;
    if (this.dash.length) { this.dashes(ink, hw); return; }
    // An outline straight after its fill rides on the same quad.
    if (this.filled >= 0 && this.shapes === 1) {
      const { f, u } = this.to, o = this.filled, pad = hw;
      f[o + 6] = hw; u[o + 21] = ink; f[o + 8] -= pad; f[o + 9] -= pad; f[o + 10] += pad; f[o + 11] += pad;
      this.filled = -1; return;
    }
    this.paint(0, ink, hw);
  }

  private paint(fill: number, ink: number, hw: number) {
    const { sData, sKind, lines } = this;
    let last = -1;
    for (let i = 0; i < this.shapes; i++) {
      const o = i * 5, x = sData[o], y = sData[o + 1], p = hw + 1 / this.s;
      if (sKind[i] !== KIND.shape) {
        const rx = sData[o + 2], ry = sData[o + 3], r = sData[o + 4];
        if (sKind[i] === KIND.oval && r) {
          this.save(); this.translate(x, y); this.rotate(r);
          this.emit(KIND.oval, -rx - p, -ry - p, rx + p, ry + p, 0, 0, rx, ry, fill, 0, 0, 1, ink, hw); this.restore();
        } else last = this.emit(sKind[i], x - rx - p, y - ry - p, x + rx + p, y + ry + p, x, y, rx, ry, fill, 0, 0, 1, ink, hw, r);
        continue;
      }
      let count = y; const closed = sData[o + 2];
      if (!count) continue;
      const butt = this.lineCap === 'butt' && !closed ? BUTT : 0;
      if (count === 1 && !fill) {
        const l = x * 4, x0 = lines[l], y0 = lines[l + 1], x1 = lines[l + 2], y1 = lines[l + 3];
        this.emit(KIND.line, Math.min(x0, x1) - p, Math.min(y0, y1) - p, Math.max(x0, x1) + p, Math.max(y0, y1) + p, x0, y0, x1, y1, 0, 0, 0, 1, ink, hw, 0, butt);
        continue;
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let l = x * 4, end = (x + count) * 4; l < end; l += 2) { const X = lines[l], Y = lines[l + 1]; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      let first = x; const drawn = count;
      if (fill && !closed) {
        // A fill always closes its shape. Copy the run, so the outline stays open.
        first = this.lineCount; const l = x * 4, e = (x + count) * 4;
        if ((first + count + 1) * 4 > lines.length) { const more = new Float32Array(lines.length * 2); more.set(lines); this.lines = more; }
        this.lines.copyWithin(first * 4, l, e);
        const z = (first + count) * 4; this.lines[z] = lines[e - 2]; this.lines[z + 1] = lines[e - 1]; this.lines[z + 2] = lines[l]; this.lines[z + 3] = lines[l + 1];
        this.lineCount += ++count;
      }
      const at = this.emit(KIND.shape, x0 - p, y0 - p, x1 + p, y1 + p, first, count, drawn, 0, fill, 0, 0, 1, ink, hw, 0, fill ? 0 : butt);
      last = closed ? at : -1;
    }
    this.filled = fill && this.shapes === 1 ? last : -1;
  }

  /** Dashes round a box or oval outline, each drawn as its own short line. */
  private dashes(ink: number, hw: number) {
    const { sData, sKind, dash } = this;
    const [on, off] = dash, period = on + (off ?? on);
    if (this.shapes !== 1 || sKind[0] !== KIND.oval) throw new Error('The GPU painter only dashes ovals.');
    const [x, y, rx, ry] = [sData[0], sData[1], sData[2], sData[3]], N = 160;
    this.beginPath();
    let along = (((this.lineDashOffset % period) + period) % period), px = x + rx, py = y;
    for (let i = 1; i <= N; i++) {
      const a = (i / N) * TAU, X = x + Math.cos(a) * rx, Y = y + Math.sin(a) * ry, l = Math.hypot(X - px, Y - py);
      for (let u = 0; u < l - 1e-6; ) {
        const left = (along < on ? on : period) - along, m = Math.min(left, l - u), x0 = px + ((X - px) * u) / l, y0 = py + ((Y - py) * u) / l, x1 = px + ((X - px) * (u + m)) / l, y1 = py + ((Y - py) * (u + m)) / l;
        if (along < on) { if (!this.open) this.moveTo(x0, y0); this.lineTo(x1, y1); } else this.open = false;
        u += m; along = (along + m) % period; if (along > period - 1e-6) along = 0;
      }
      px = X; py = Y;
    }
    this.paint(0, ink, hw);
  }

  fillRect(x: number, y: number, w: number, h: number) {
    const p = 1 / this.s; this.filled = -1;
    this.emit(KIND.box, x - p, y - p, x + w + p, y + h + p, x + w / 2, y + h / 2, w / 2, h / 2, colour(this.fillStyle));
  }
  strokeRect(x: number, y: number, w: number, h: number) {
    const hw = this.lineWidth / 2, p = hw + 1 / this.s; this.filled = -1;
    this.emit(KIND.box, x - p, y - p, x + w + p, y + h + p, x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 0, 1, colour(this.strokeStyle), hw);
  }

  /** Write one instance. `ox`,`oy` shift it in local units and `grow` scales it about the origin. */
  private emit(kind: number, x0: number, y0: number, x1: number, y1: number, p0: number, p1: number, p2: number, p3: number, fill: number, ox = 0, oy = 0, grow = 1, ink = 0, hw = 0, radius = 0, flags = 0) {
    const o = this.to.next(), { f, u } = this.to;
    f[o] = this.a * grow; f[o + 1] = this.b * grow; f[o + 2] = this.c * grow; f[o + 3] = this.d * grow;
    f[o + 4] = this.e + this.a * ox + this.c * oy; f[o + 5] = this.f + this.b * ox + this.d * oy; f[o + 6] = hw; f[o + 7] = this.s * grow;
    f[o + 8] = x0; f[o + 9] = y0; f[o + 10] = x1; f[o + 11] = y1;
    f[o + 12] = p0; f[o + 13] = p1; f[o + 14] = p2; f[o + 15] = p3;
    const a = this.globalAlpha;
    f[o + 16] = radius; f[o + 17] = a < 0 ? 0 : a > 1 ? 1 : a; f[o + 18] = kind; f[o + 19] = flags | (this.lit ? LIT : 0) | (this.globalCompositeOperation === 'lighter' ? ADD : 0);
    u[o + 20] = fill; u[o + 21] = ink;
    f[o + 22] = this.cx; f[o + 23] = this.cy; f[o + 24] = this.cw; f[o + 25] = this.ch; f[o + 26] = this.cr; f[o + 27] = this.clipKind;
    return o;
  }

  // ---- Shortcuts that beat the plain canvas way. draw.ts picks these ----

  /** Fill and outline an SVG path, given as M L H V Q T Z. Curves are worked out once. */
  svg(d: string, fill: string | null, line: number, ink: string) {
    let p = this.svgs.get(d);
    if (this.svgs.size > 500) this.svgs.clear();
    if (!p) this.svgs.set(d, (p = this.parse(d)));
    const n = p.lines.length / 4, first = this.lineCount, pad = line / 2 + 1 / this.s, [x0, y0, x1, y1] = p.box;
    if ((first + n) * 4 > this.lines.length) { const l = new Float32Array(this.lines.length * 2); l.set(this.lines); this.lines = l; }
    this.lines.set(p.lines, first * 4); this.lineCount += n; this.filled = -1;
    this.emit(KIND.shape, x0 - pad, y0 - pad, x1 + pad, y1 + pad, first, n, n, 0, fill ? colour(fill) : 0, 0, 0, 1, line ? colour(ink) : 0, line / 2);
  }
  private parse(d: string): Svg {
    const held = { n: this.lineCount, s: this.s };
    this.s = this.unit * 1.5; this.beginPath();
    let x = 0, y = 0, qx = 0, qy = 0, runs = 0;
    for (const [, op, rest] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
      const v = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
      const each = (n: number, fn: (i: number) => void) => { for (let i = 0; i < v.length; i += n) fn(i); };
      if (op === 'M') { if (v.length !== 2 || runs++) throw new Error(`One shape per path, please: ${d}`); [x, y] = v; this.moveTo(x, y); }
      else if (op === 'L') each(2, (i) => { x = v[i]; y = v[i + 1]; this.lineTo(x, y); });
      else if (op === 'H') { x = v[0]; this.lineTo(x, y); }
      else if (op === 'V') { y = v[0]; this.lineTo(x, y); }
      else if (op === 'Q') each(4, (i) => { [qx, qy, x, y] = v.slice(i, i + 4); this.quadraticCurveTo(qx, qy, x, y); });
      else if (op === 'T') each(2, (i) => { qx = 2 * x - qx; qy = 2 * y - qy; x = v[i]; y = v[i + 1]; this.quadraticCurveTo(qx, qy, x, y); });
      else if (op === 'Z') { this.closePath(); }
      else throw new Error(`The GPU painter cannot read "${op}" in a path.`);
    }
    const lines = this.lines.slice(held.n * 4, this.lineCount * 4);
    const xs = lines.filter((_, i) => !(i & 1)), ys = lines.filter((_, i) => i & 1);
    this.lineCount = held.n; this.s = held.s; this.beginPath();
    return { lines, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  }

  /** A round dot in the fill colour, straight to the list. */
  dot(x: number, y: number, r: number) {
    const p = r + 1 / this.s; this.filled = -1;
    this.emit(KIND.oval, x - p, y - p, x + p, y + p, x, y, r, r, colour(this.fillStyle));
  }

  /** Soft round light. */
  glow(x: number, y: number, r: number, rgb: string, a: number) {
    const old = this.globalAlpha; this.globalAlpha = old * Math.min(1, a);
    let k = colours.get(rgb);
    if (k === undefined) { const [R, G, B] = rgb.split(',').map(Number); colours.set(rgb, (k = pack(R, G, B, 1))); }
    this.emit(KIND.glow, -1, -1, 1, 1, 0, 0, 0, 0, k, x, y, r); this.globalAlpha = old;
  }

  /**
   * Something that does not change, drawn once and kept under `key`. The box must
   * hold all of it. `grow` scales it about 0,0 without drawing it again.
   */
  sprite(key: string, x: number, y: number, w: number, h: number, draw: (c: C) => void, grow = 1) {
    let s = this.sprites.get(key);
    if (!s) {
      // Line up with the screen's pixels exactly, so it looks the same as drawing it here.
      const k = this.a, X = Math.floor(this.e + k * x), Y = Math.floor(this.f + k * y), W = Math.floor(this.e + k * (x + w)) - X, H = Math.floor(this.f + k * (y + h)) - Y;
      const at = this.shelves.add(W + 2, H + 2);
      if (!at) { this.full = true; return; }
      s = { x: at.x + 1, y: at.y + 1, w: W, h: H, dx: (X - this.e) / k, dy: (Y - this.f) / k, k };
      this.sprites.set(key, s); this.jobs.push({ s, draw, scale: k, e: this.e - X, f: this.f - Y });
    }
    this.stamp(s, grow);
  }
  private stamp(s: Sprite, grow: number, x = 0, y = 0) {
    this.emit(KIND.sprite, 0, 0, s.w, s.h, s.x, s.y, 0, 0, 0xffffffff, x + s.dx * grow, y + s.dy * grow, grow / s.k); this.filled = -1;
  }
  private bake() {
    if (!this.jobs.length) return;
    const { gl } = this;
    this.atlas ??= this.texture(ATLAS, this.atlasH);
    // One canvas for the lot, then copied over piece by piece.
    const pack = new Shelves(ATLAS, this.atlasH), spots = this.jobs.map((j) => pack.add(j.s.w + 2, j.s.h + 2)!);
    const cv = document.createElement('canvas'); cv.width = ATLAS; cv.height = pack.used;
    const c = cv.getContext('2d')!;
    this.jobs.forEach((j, i) => {
      const x = spots[i].x + 1, y = spots[i].y + 1;
      c.save(); c.beginPath(); c.rect(x, y, j.s.w, j.s.h); c.clip();
      c.setTransform(j.scale, 0, 0, j.scale, x + j.e, y + j.f); c.lineJoin = 'round';
      j.draw(c); c.restore();
    });
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.jobs.forEach((j, i) => {
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, spots[i].x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, spots[i].y);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, j.s.x - 1, j.s.y - 1, j.s.w + 2, j.s.h + 2, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    });
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    cv.width = cv.height = 0; this.jobs.length = 0;
  }
  private grow() {
    this.full = false;
    // Mostly old sprites nobody needs? Clearing them may be enough. Otherwise get a bigger sheet.
    if (this.fresh && this.atlasH < (this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number)) { this.gl.deleteTexture(this.atlas); this.atlas = null; this.atlasH *= 2; }
    this.fresh = !this.fresh; this.drop();
  }
  private fresh = false;

  // ---- Words ----

  fillText(s: string, x: number, y: number) { this.words(s, x, y, this.fillStyle, 0); }
  strokeText(s: string, x: number, y: number) { this.words(s, x, y, this.strokeStyle, this.lineWidth); }
  measureText(s: string): TextMetrics {
    const key = this.font + s;
    let m = widths.get(key);
    if (!m) { LITTLE.font = this.font; widths.set(key, (m = LITTLE.measureText(s))); }
    return m;
  }
  private words(str: string, x: number, y: number, ink: string, line: number) {
    const { font, textAlign, textBaseline } = this, key = `${str}|${font}|${textAlign}|${textBaseline}|${ink}|${line}`;
    let s = this.sprites.get(key);
    if (!s) {
      const size = parseFloat(font.slice(font.search(/[\d.]+px/))), w = this.measureText(str).width + size, k = this.unit * 2;
      // Twice as fine as needed, because words bob and pulse.
      const W = Math.ceil(w * 2 * k), H = Math.ceil(size * 3 * k), at = this.shelves.add(W + 2, H + 2);
      if (!at) { this.full = true; return; }
      s = { x: at.x + 1, y: at.y + 1, w: W, h: H, dx: -W / 2 / k, dy: -H / 2 / k, k };
      this.sprites.set(key, s);
      this.jobs.push({ s, scale: k, e: W / 2, f: H / 2, draw: (c) => {
        c.font = font; c.textAlign = textAlign; c.textBaseline = textBaseline;
        if (line) { c.strokeStyle = ink; c.lineWidth = line; c.strokeText(str, 0, 0); } else { c.fillStyle = ink; c.fillText(str, 0, 0); }
      } });
    }
    this.stamp(s, 1, x, y);
  }

  // ---- Solid models ----

  /**
   * Render a model into its slot, `size` pixels square. First `scout` draws a tiny map
   * `small` pixels square, then `draw` can read it from the texture unit it is given.
   * Both set their own programs.
   */
  model(slot: Slot, size: number, small: number, scout: () => void, draw: (unit: number) => void) {
    const { gl } = this;
    if (small !== this.scoutSize) {
      gl.deleteTexture(this.scoutTex); gl.deleteFramebuffer(this.scoutFbo);
      this.scoutSize = small; this.scoutTex = this.texture(small, small, false);
      this.scoutFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.scoutFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.scoutTex, 0);
    }
    if (slot.index < 0 || slot.made !== this.modelMade || this.slots[slot.index] !== slot) { slot.index = this.slots.length; this.slots.push(slot); }
    if (size > this.modelCell || this.slots.length > this.modelCols ** 2) {
      this.modelCell = Math.max(size, this.modelCell); this.modelCols = Math.max(2, Math.ceil(Math.sqrt(this.slots.length)));
      gl.deleteTexture(this.models); gl.deleteFramebuffer(this.modelFbo);
      this.models = this.texture(this.modelCell * this.modelCols, this.modelCell * this.modelCols);
      this.modelFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.modelFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.models, 0);
      this.modelMade++; this.slots = [slot]; slot.index = 0;
      this.again = true; // Anything already placed this frame pointed at the old sheet.
    }
    slot.size = size; slot.made = this.modelMade;
    const x = (slot.index % this.modelCols) * this.modelCell, y = Math.floor(slot.index / this.modelCols) * this.modelCell;
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, this.blank); // Nothing may read the map while it is drawn.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scoutFbo); gl.viewport(0, 0, small, small); scout();
    gl.bindTexture(gl.TEXTURE_2D, this.scoutTex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.modelFbo); gl.viewport(x, y, size, size);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, size, size);
    draw(6);
    gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST);
  }
  /** Is this slot's picture still there? */
  holds(slot: Slot) { return slot.index >= 0 && slot.made === this.modelMade; }
  drawModel(slot: Slot, x: number, y: number, w: number, h: number) {
    const k = w / slot.size, X = (slot.index % this.modelCols) * this.modelCell, Y = Math.floor(slot.index / this.modelCols) * this.modelCell;
    // The card stores pictures bottom up, so this one is drawn flipped.
    this.save(); this.translate(x, y + h); this.scale(k, -k);
    this.emit(KIND.model, 0, 0, slot.size, slot.size, X, Y, 0, 0, 0xffffffff); this.restore();
  }
}
