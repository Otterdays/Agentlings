import { Painter } from './gpu/painter';

/** What art is drawn on: a 2D canvas, or the GPU painter standing in for one. */
export type C = CanvasRenderingContext2D;
export const gpu = (c: C) => ((c as unknown) instanceof Painter ? (c as unknown as Painter) : null);
export const INK = '#2b1a14';
export const TAU = Math.PI * 2;

/** Repeatable noise, so static art looks the same after every resize. */
export function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function box(c: C, x: number, y: number, w: number, h: number, r: number, fill: string, line = 2.5) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
}

export function oval(c: C, x: number, y: number, rx: number, ry: number, fill: string, line = 2.5) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
}

/** A plain round dot in the current fill colour. Snow and sparkle use hundreds. */
export function dot(c: C, x: number, y: number, r: number) {
  const g = gpu(c);
  if (g) { g.dot(x, y, r); return; }
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

/** A fixed shape. Each one is remembered, so never build `d` from something that moves. */
export function path(c: C, d: string, fill: string | null, line = 2.5, stroke = INK) {
  const g = gpu(c);
  if (g) { g.svg(d, fill, line, stroke); return; }
  const p = cachedPath(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.lineWidth = line; c.strokeStyle = stroke; c.stroke(p); }
}
const paths = new Map<string, Path2D>();
function cachedPath(d: string) {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
}

export const shadow = (c: C, x: number, y: number, rx: number, ry: number, a = 0.24) => oval(c, x, y, rx, ry, `rgba(40,18,10,${a})`, 0);

let seenL = -Infinity, seenR = Infinity, seenT = -Infinity, seenB = Infinity;
/** Tell the draw helpers which part of the world is on screen, so the rest is skipped. */
export function setSeen(l: number, r: number, t = -Infinity, b = Infinity) { seenL = l; seenR = r; seenT = t; seenB = b; }
export const seen = (x: number, pad: number) => x + pad > seenL && x - pad < seenR;
/** The same, up and down too. For the valley, which is taller than the screen. */
export const seenAt = (x: number, y: number, padX: number, padY: number) => seen(x, padX) && y + padY > seenT && y - padY < seenB;

const glows = new Map<string, HTMLCanvasElement>();
/** Soft round light. Cached per colour, so hundreds are cheap. `always` skips the on-screen test, for a moved or stretched canvas. */
export function glow(c: C, x: number, y: number, r: number, rgb: string, a: number, always = false) {
  if (a <= 0 || (!always && !seenAt(x, y, r, r))) return;
  const fast = gpu(c);
  if (fast) { fast.glow(x, y, r, rgb, a); return; }
  let g = glows.get(rgb);
  if (!g) {
    g = document.createElement('canvas');
    g.width = g.height = 128;
    const gc = g.getContext('2d')!;
    const gr = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(0.35, `rgba(${rgb},.45)`);
    gr.addColorStop(0.7, `rgba(${rgb},.1)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    gc.fillStyle = gr;
    gc.fillRect(0, 0, 128, 128);
    glows.set(rgb, g);
  }
  const old = c.globalAlpha;
  c.globalAlpha = Math.max(0, Math.min(1, old * a));
  c.drawImage(g, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = old;
}

/**
 * Draw something that does not change. The GPU painter keeps the picture under `key`
 * and reuses it, so put everything that alters the look in the key. The box must hold
 * all of it. A plain canvas just draws it. `grow` scales it about 0,0.
 */
export function still(c: C, key: string, x: number, y: number, w: number, h: number, draw: (c: C) => void, grow = 1) {
  const g = gpu(c);
  if (g) { g.sprite(key, x, y, w, h, draw, grow); return; }
  if (grow === 1) { draw(c); return; }
  c.save(); c.scale(grow, grow); draw(c); c.restore();
}
