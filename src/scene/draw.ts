export type C = CanvasRenderingContext2D;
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

export function path(c: C, d: string, fill: string | null, line = 2.5, stroke = INK) {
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

let seenL = -Infinity, seenR = Infinity;
/** Tell the draw helpers which world columns are on screen, so the rest is skipped. */
export function setSeen(l: number, r: number) { seenL = l; seenR = r; }
export const seen = (x: number, pad: number) => x + pad > seenL && x - pad < seenR;

const glows = new Map<string, HTMLCanvasElement>();
/** Soft round light. Cached per colour, so hundreds are cheap. */
export function glow(c: C, x: number, y: number, r: number, rgb: string, a: number) {
  if (a <= 0 || !seen(x, r)) return;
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
