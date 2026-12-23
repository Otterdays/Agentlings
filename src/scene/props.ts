import { box, dot, glow, seen, INK, oval, path, rng, shadow, still, TAU, type C } from './draw';
import { CUB, type Layout, type Pt } from './layout';

const SCREEN = { x: CUB.w / 2 - 29, y: -8, w: 58, h: 34 };

/** Desk, partitions, monitor. `power` 0..1 fades the desk between vacant and live. */
export function drawCubicle(c: C, p: Pt, power: number, working: boolean, accent: string, xmas: number, t: number, seed: number) {
  const on = power > 0.5, festive = xmas > 0.5;
  still(c, `desk ${seed} ${on} ${festive}`, p.x - 4, p.y - 34, CUB.w + 16, CUB.sideBottom + 46, (c) => drawDesk(c, p, on, accent, festive, seed));
  if (power > 0.02) drawScreen(c, p, power, working, t, seed);
  if (xmas > 0.02) { c.save(); c.globalAlpha = xmas; still(c, `cane ${seed}`, p.x + CUB.w - 46, p.y + 12, 24, 22, (c) => drawCane(c, p)); c.restore(); }
  if (on) steam(c, p.x + CUB.w - 38, p.y + 31, t + seed);
}

/** Everything on a desk that stays put. */
function drawDesk(c: C, p: Pt, on: boolean, accent: string, festive: boolean, seed: number) {
  const { w, deskTop, deskFront, deskBottom, sideBottom } = CUB;
  c.save(); c.translate(p.x, p.y);
  c.fillStyle = 'rgba(40,18,10,.22)'; c.beginPath(); c.roundRect(6, 10, w + 4, sideBottom - 2, 6); c.fill();
  c.fillStyle = on ? 'rgba(120,64,40,.28)' : 'rgba(60,40,40,.3)'; c.fillRect(8, deskBottom, w - 16, sideBottom - deskBottom - 2);
  // Back partition: upholstered panel in a wooden frame.
  box(c, 0, -30, w, 56, 4, '#9a6238');
  box(c, 7, -22, w - 14, 46, 3, on ? accent : '#80736e', 2);
  c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(9, -20, w - 18, 5);
  // Pinned notes.
  const r = rng(seed * 31 + 7);
  for (const x of [20, 37, 137, 154]) {
    c.save(); c.translate(x, -10 + r() * 5); c.rotate((r() - 0.5) * 0.25);
    box(c, -6, -5, 13, 13, 1, ['#ffe38a', '#f7c5bd', '#cfe6c4', '#fbf2dc'][Math.floor(r() * 4)], 1.5); c.restore();
  }
  // Side partitions from above.
  for (const x of [0, w - 9]) {
    box(c, x, -30, 9, sideBottom + 18, 3, '#b3743f'); c.fillStyle = 'rgba(255,225,170,.35)'; c.fillRect(x + 2, -26, 2, sideBottom + 10);
    box(c, x, sideBottom - 14, 9, 14, 3, '#8a532e', 2);
  }
  // Desk top and front edge.
  box(c, 9, deskFront - 4, w - 18, deskBottom - deskFront + 4, 3, '#925a30');
  box(c, 9, deskTop, w - 18, deskFront - deskTop, 3, '#d8a063');
  c.fillStyle = 'rgba(255,235,190,.4)'; c.fillRect(12, deskTop + 2, w - 24, 3);
  c.strokeStyle = 'rgba(122,70,32,.3)'; c.lineWidth = 1.2;
  for (const y of [36, 47, 57]) { c.beginPath(); c.moveTo(22, y); c.lineTo(w - 30, y); c.stroke(); }

  // Monitor.
  const s = SCREEN, cx = w / 2;
  shadow(c, cx, 38, 24, 5); box(c, cx - 5, 24, 10, 12, 1, '#5b4d52', 2); box(c, cx - 15, 33, 30, 5, 2, '#6b5c61', 2);
  box(c, s.x - 5, s.y - 5, s.w + 10, s.h + 10, 5, '#4c4047');
  box(c, s.x, s.y, s.w, s.h, 2, '#241d26', 1.5);
  // Keyboard.
  box(c, cx - 22, 45, 44, 12, 3, '#efe3cf', 2);
  c.fillStyle = '#b6a48f'; for (let i = 0; i < 8; i++) { c.fillRect(cx - 18 + i * 4.7, 48, 3, 2.5); c.fillRect(cx - 18 + i * 4.7, 52, 3, 2.5); }
  // Lamp.
  shadow(c, 32, 44, 12, 4); oval(c, 31, 42, 9, 4, '#7c5b3a', 2);
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(31, 41); c.lineTo(31, 22); c.stroke();
  c.strokeStyle = '#c99a4c'; c.lineWidth = 2; c.stroke();
  path(c, 'M22 8H40L46 24H16Z', on ? '#ffd98a' : '#a3938a');
  // Mug.
  c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(w - 29, 42, 5, -1.3, 1.3); c.stroke();
  box(c, w - 46, 34, 16, 16, 3, festive ? '#c8403a' : '#f3ead8', 2.2);
  if (festive) { c.fillStyle = '#fff'; c.fillRect(w - 44, 40, 12, 3); }
  // Power light on the desk edge.
  oval(c, w - 24, 70, 3, 3, on ? '#8cf08a' : '#6a4a3c', 1.5);
  c.restore();
}

/** What the monitor shows: scrolling code at work, a drifting snowflake when idle. */
export function drawScreen(c: C, p: Pt, power: number, working: boolean, t: number, seed: number) {
  const s = SCREEN, cx = CUB.w / 2;
  c.save(); c.translate(p.x, p.y); c.globalAlpha = power; c.beginPath(); c.rect(s.x + 1, s.y + 1, s.w - 2, s.h - 2); c.clip();
  c.fillStyle = working ? '#1f4a4d' : '#2f5f68'; c.fillRect(s.x, s.y, s.w, s.h);
  if (working) {
    const off = (t * 9) % 6, first = Math.floor((t * 9) / 6);
    for (let i = 0; i < 7; i++) {
      const lr = rng((first + i) * 131 + seed); lr();
      c.fillStyle = ['#8ff0c0', '#ffd77a', '#9ad4ff', '#e8fff6'][Math.floor(lr() * 4)];
      c.fillRect(s.x + 5 + Math.floor(lr() * 3) * 5, s.y + i * 6 - off + 2, 10 + lr() * 28, 2.6);
    }
    c.fillStyle = `rgba(200,255,240,${0.05 + 0.06 * Math.max(0, Math.sin(t * 23 + seed))})`; c.fillRect(s.x, s.y, s.w, s.h);
  } else {
    // Screensaver: one drifting snowflake.
    const px = cx + Math.sin(t * 0.7 + seed) * 18, py = s.y + 17 + Math.sin(t * 1.1 + seed) * 8;
    c.strokeStyle = '#d9f4ff'; c.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) { const a = t * 0.5 + (i * Math.PI) / 3; c.beginPath(); c.moveTo(px - Math.cos(a) * 6, py - Math.sin(a) * 6); c.lineTo(px + Math.cos(a) * 6, py + Math.sin(a) * 6); c.stroke(); }
  }
  c.restore();
}

/** A candy cane standing in the mug, so it stops at the rim. */
function drawCane(c: C, p: Pt) {
  const { w } = CUB;
  c.save(); c.translate(p.x, p.y); c.beginPath(); c.rect(w - 46, 12, 24, 21); c.clip();
  for (const [col, lw, dash] of [[INK, 6, []], ['#fff', 3.4, []], ['#d8423c', 3.4, [3, 3]]] as [string, number, number[]][]) {
    c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash); c.lineCap = dash.length ? 'butt' : 'round';
    c.beginPath(); c.moveTo(w - 40, 40); c.lineTo(w - 40, 23); c.arc(w - 35, 23, 5, Math.PI, 0); c.stroke();
  }
  c.restore();
}

export function steam(c: C, x: number, y: number, t: number) {
  c.save(); c.lineCap = 'round'; c.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const p = (t * 0.45 + i * 0.5) % 1;
    c.strokeStyle = `rgba(255,255,255,${0.5 * Math.sin(p * Math.PI)})`;
    c.beginPath(); c.moveTo(x + i * 5 - 2, y - p * 14); c.quadraticCurveTo(x + i * 5 + 3 * Math.sin(t * 3 + i), y - 5 - p * 14, x + i * 5 - 2, y - 9 - p * 14); c.stroke();
  }
  c.restore();
}

/** Swivel chair. `front` draws only the backrest, over a sitter facing away. */
export function drawChair(c: C, x: number, y: number, colour: string, part: 'base' | 'front' | 'behind') {
  still(c, `chair ${x} ${y} ${colour} ${part}`, x - 26, y - 45, 52, 60, (c) => chair(c, x, y, colour, part));
}
function chair(c: C, x: number, y: number, colour: string, part: 'base' | 'front' | 'behind') {
  if (part === 'base') {
    shadow(c, x, y + 3, 24, 9);
    for (const dx of [-13, 0, 13]) oval(c, x + dx, y + 4, 3.5, 3, '#3d3136', 1.5);
    box(c, x - 18, y - 14, 36, 15, 7, colour);
  } else {
    const yy = part === 'front' ? y - 23 : y - 42;
    box(c, x - 18, yy, 36, 25, 9, colour);
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.roundRect(x - 13, yy + 4, 26, 4, 2); c.fill();
  }
}

export const drawArmchair = (c: C, p: Pt) => still(c, `armchair ${p.x}`, p.x - 44, p.y - 58, 88, 78, (c) => armchair(c, p));
function armchair(c: C, { x, y }: Pt) {
  shadow(c, x, y + 6, 42, 12);
  box(c, x - 32, y - 54, 64, 50, 15, '#4f7f6c'); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.roundRect(x - 23, y - 49, 46, 7, 4); c.fill();
  box(c, x - 26, y - 20, 52, 24, 7, '#659a84');
  for (const s of [-1, 1]) box(c, x + s * 31 - 9, y - 30, 18, 36, 8, '#4f7f6c');
}

export function drawTable(c: C, p: Pt, t: number, xmas: number) {
  const festive = xmas > 0.5;
  still(c, `table ${festive}`, p.x - 48, p.y - 26, 96, 48, (c) => table(c, p, festive));
  steam(c, p.x + 13, p.y - 19, t);
}
function table(c: C, { x, y }: Pt, festive: boolean) {
  shadow(c, x, y + 10, 46, 10);
  box(c, x - 34, y - 4, 8, 16, 2, '#7c4a2a'); box(c, x + 26, y - 4, 8, 16, 2, '#7c4a2a');
  oval(c, x, y, 44, 18, '#8a532e'); oval(c, x, y - 5, 44, 18, '#d8a063');
  box(c, x - 26, y - 14, 22, 13, 2, '#5c7ba6', 2); box(c, x - 23, y - 17, 20, 12, 2, '#ead9b5', 2);
  box(c, x + 8, y - 17, 12, 13, 3, '#f3ead8', 2);
  if (festive) { oval(c, x + 29, y - 5, 9, 4, '#fff', 1.8); oval(c, x + 27, y - 7, 3.5, 3, '#c98645', 1.2); oval(c, x + 32, y - 7, 3.5, 3, '#b87238', 1.2); }
}

export const drawBoard = (c: C, p: Pt) => still(c, 'board', p.x - 62, p.y - 88, 124, 102, (c) => board(c, p));
function board(c: C, { x, y }: Pt) {
  shadow(c, x, y + 4, 60, 8);
  for (const s of [-1, 1]) { box(c, x + s * 46 - 3, y - 20, 6, 24, 2, '#7c4a2a', 2); box(c, x + s * 46 - 10, y, 20, 6, 3, '#7c4a2a', 2); }
  box(c, x - 56, y - 84, 112, 68, 4, '#9a6238'); box(c, x - 50, y - 78, 100, 56, 2, '#fdfaf2', 2);
  c.lineWidth = 2; c.strokeStyle = '#c8403a'; c.strokeRect(x - 42, y - 70, 22, 14);
  c.strokeStyle = '#3f7d58'; c.strokeRect(x - 10, y - 50, 22, 14); c.strokeStyle = '#4a76a8'; c.strokeRect(x + 20, y - 70, 22, 14);
  c.strokeStyle = '#6b5c61'; c.beginPath(); c.moveTo(x - 20, y - 62); c.lineTo(x, y - 62); c.lineTo(x, y - 51); c.moveTo(x + 12, y - 43); c.lineTo(x + 31, y - 43); c.lineTo(x + 31, y - 55); c.stroke();
  for (const [dx, w] of [[-42, 24], [-42, 16]] as const) { c.fillStyle = '#b6a48f'; c.fillRect(x + dx, y - (w === 24 ? 42 : 35), w, 2.5); }
  box(c, x - 24, y - 22, 48, 6, 2, '#c99a4c', 2); c.fillStyle = '#c8403a'; c.fillRect(x - 14, y - 23, 10, 3); c.fillStyle = '#4a76a8'; c.fillRect(x + 2, y - 23, 10, 3);
}

export function drawCoffeeBar(c: C, p: Pt, t: number, xmas: number) {
  const festive = xmas > 0.5;
  still(c, `coffee ${festive}`, p.x - 84, p.y - 90, 168, 106, (c) => coffeeBar(c, p, festive));
  steam(c, p.x - 20, p.y - 62, t);
}
function coffeeBar(c: C, { x, y }: Pt, festive: boolean) {
  shadow(c, x, y + 4, 82, 10);
  box(c, x - 75, y - 30, 150, 34, 4, '#925a30');
  for (const dx of [-72, -23, 26]) { box(c, x + dx, y - 22, 46, 22, 2, '#a96a38', 2); oval(c, x + dx + 23, y - 12, 2.5, 2.5, '#f2c14e', 1.5); }
  box(c, x - 80, y - 56, 160, 30, 5, '#e2cfac'); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - 76, y - 53, 152, 4);
  box(c, x - 40, y - 86, 42, 46, 5, '#b9463e'); box(c, x - 35, y - 66, 32, 20, 2, '#40282a', 2); box(c, x - 26, y - 58, 13, 12, 2, '#fff6e2', 1.8);
  oval(c, x - 30, y - 76, 3, 3, '#8cf08a', 1.5); oval(c, x - 20, y - 76, 3, 3, '#f2c14e', 1.5);
  for (let i = 0; i < 3; i++) box(c, x + 12 + i * 16, y - 52, 12, 13, 3, festive && i % 2 ? '#3f7d58' : ['#c8403a', '#e0a03a', '#5c7ba6'][i], 2);
  box(c, x - 66, y - 62, 16, 22, 4, '#ead9b5', 2); box(c, x - 67, y - 65, 18, 6, 2, '#8a532e', 2);
}

// ---- Christmas layer ------------------------------------------------------

const BULBS = ['255,96,80', '255,206,96', '110,220,140', '120,190,255', '255,150,200'];
interface Bulb { x: number; y: number; k: number }
type Wire = [x0: number, y0: number, x1: number, y1: number, sag: number];
export interface Lights { bulbs: Bulb[]; wires: Wire[] }

/** Hang the string lights to suit a room. */
export function hangLights(L: Layout): Lights {
  const bulbs: Bulb[] = [], wires: Wire[] = [];
  for (let x = 110, n = 0; x < L.r - 100; x += 104) {
    wires.push([x, 54, x + 104, 54, 18]);
    for (let i = 1; i < 7; i++) { const u = i / 7; bulbs.push({ x: x + 104 * u, y: 54 + 18 * 2 * u * (1 - u) + 3, k: n++ }); }
  }
  for (const w of L.windows) for (let i = 0; i < 7; i++) bulbs.push({ x: w.x + 4 + (i * (w.w - 8)) / 6, y: w.y + w.h + 15 + (i % 2) * 2, k: i });
  for (let x = 100, n = 0; x < L.r - 10; x += 40) if (Math.abs(x - L.door) > 55) bulbs.push({ x, y: 718 + (n % 2) * 4, k: n++ });
  return { bulbs, wires };
}

const treeBulbs: Bulb[] = [];
for (let row = 0, n = 0; row < 5; row++) for (let i = 0; i <= row + 1; i++) {
  const half = 14 + row * 12;
  treeBulbs.push({ x: -half + (i * half * 2) / (row + 1), y: -134 + row * 25 + Math.sin((i / (row + 1)) * Math.PI) * 9, k: n++ });
}
const twinkle = (k: number, t: number) => 0.45 + 0.55 * Math.sin(t * (1.6 + (k % 4) * 0.35) + k * 2.4) ** 2;

function bulb(c: C, b: Bulb, t: number, r: number) {
  const a = twinkle(b.k, t);
  oval(c, b.x, b.y, r, r * 1.15, `rgb(${BULBS[b.k % 5]})`, 1.2);
  c.fillStyle = `rgba(255,255,255,${a * 0.75})`; dot(c, b.x, b.y, r * 0.6);
}

function garland(c: C, x0: number, x1: number, y: number, sag: number) {
  const n = Math.ceil((x1 - x0) / 7), r = rng(Math.floor(x0));
  for (const pass of [0, 1]) for (let i = 0; i <= n; i++) {
    const u = i / n, gx = x0 + (x1 - x0) * u, gy = y + sag * 4 * u * (1 - u);
    if (pass === 0) oval(c, gx, gy, 7, 6, INK, 0);
    else { oval(c, gx, gy, 5.2, 4.4, i % 2 ? '#4d8a58' : '#3b7049', 0); if (r() < 0.22) oval(c, gx, gy + 1, 2.4, 2.4, '#d8423c', 0); }
  }
}

function bow(c: C, x: number, y: number, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  path(c, 'M0 0L-5 13L1 10L6 14L3 0Z', '#b53530', 1.8); path(c, 'M0 0Q-13 -10 -13 1T0 0Q13 -10 13 1T0 0Z', '#d8423c', 1.8); oval(c, 0, 0, 3, 3, '#f06a5c', 1.5);
  c.restore();
}

function wreath(c: C, x: number, y: number, r: number) {
  for (const pass of [0, 1]) for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (!pass) oval(c, px, py, r * 0.46, r * 0.46, INK, 0);
    else { oval(c, px, py, r * 0.36, r * 0.36, i % 2 ? '#4d8a58' : '#3b7049', 0); if (i % 4 === 1) oval(c, px, py, 2.4, 2.4, '#d8423c', 0); }
  }
  bow(c, x, y + r, r / 18);
}

export function drawWallDecorStatic(c: C, L: Layout, lights: Lights) {
  const FIRE = L.fire;
  for (const x of L.wreaths) wreath(c, x, 104, 15);
  wreath(c, FIRE.x, 60, 15);
  garland(c, FIRE.x - 82, FIRE.x, 92, 5); garland(c, FIRE.x, FIRE.x + 82, 92, 5);
  for (const w of L.windows) { garland(c, w.x - 8, w.x + w.w + 8, w.y - 6, 3); bow(c, w.x + w.w / 2, w.y - 2, 0.8); }
  ['#c8403a', '#3f7d58', '#e0a03a', '#4a76a8'].forEach((col, i) => {
    const x = FIRE.x - 62 + i * 37 + (i > 1 ? 8 : 0);
    path(c, `M${x} 100H${x + 12}V118Q${x + 12} 126 ${x + 4} 126H${x - 5}Q${x - 9} 119 ${x} 116Z`, col, 2); box(c, x - 2, 97, 16, 7, 3, '#fff8ea', 2);
  });
  if (L.tree.train) drawTrack(c, L.tree);
  c.strokeStyle = '#33402f'; c.lineWidth = 2;
  for (const [x0, y0, x1, y1, s] of lights.wires) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 + s, x1, y1); c.stroke(); }
  // Coloured glass is baked in. Only the twinkle is drawn live.
  for (const b of lights.bulbs) oval(c, b.x, b.y, 3.4, 3.9, `rgb(${BULBS[b.k % 5]})`, 1.2);
}

export const drawWallBulbs = (c: C, lights: Lights, t: number) => {
  c.fillStyle = '#fff';
  const base = c.globalAlpha;
  for (const b of lights.bulbs) if (seen(b.x, 4)) { c.globalAlpha = base * twinkle(b.k, t) * 0.75; dot(c, b.x, b.y, 2); }
  c.globalAlpha = base;
};

export function drawTreeSprite(c: C) {
  shadow(c, 0, 4, 66, 16, 0.3);
  box(c, -8, -20, 16, 22, 3, '#7b4a2b'); path(c, 'M-20 -10H20L15 8H-15Z', '#b9463e'); box(c, -22, -15, 44, 8, 3, '#d8584c');
  const tiers: [number, number, number][] = [[64, -18, 58], [52, -54, 52], [39, -88, 46], [25, -118, 40]];
  for (const [w, y, h] of tiers) {
    let d = `M0 ${y - h}L${-w} ${y}`;
    for (let i = 0; i < 6; i++) { const a = -w + (i * w * 2) / 6; d += `Q${a + w / 6} ${y + 14} ${a + w / 3} ${y + (i === 5 ? 0 : 3)}`; }
    path(c, `${d}Z`, '#3d7a50');
    path(c, `M0 ${y - h + 4}L${w * 0.16} ${y - h * 0.25}L${w * 0.82} ${y - 1}Q${w * 0.6} ${y + 7} ${w * 0.36} ${y + 2}Q${w * 0.2} ${y - h * 0.3} 0 ${y - h + 4}Z`, 'rgba(20,60,50,.3)', 0);
    path(c, `M${-w * 0.2} ${y - h * 0.62}L${-w * 0.68} ${y - 8}`, null, 4, 'rgba(150,205,130,.35)');
  }
  c.strokeStyle = '#f2c14e'; c.lineWidth = 2.5;
  for (const [w, y] of [[17, -124], [30, -92], [43, -58], [54, -26]]) { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + 20, w, y - 2); c.stroke(); }
  for (const [x, y, col] of [[-12, -100, '#c8403a'], [16, -72, '#e8c15a'], [-27, -62, '#5c8fc4'], [31, -33, '#c8403a'], [-41, -27, '#e8c15a'], [3, -42, '#c98bb5'], [-8, -22, '#c8403a'], [10, -112, '#5c8fc4']] as const) {
    oval(c, x, y, 5.5, 5.5, col, 2); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - 3, y - 3, 2.5, 2.5);
  }
  for (const [x, y, w, h, col, rib] of [[-62, -10, 30, 22, '#c8403a', '#f7e7c4'], [-36, 0, 22, 16, '#5c8fc4', '#fff'], [30, -14, 26, 28, '#e0a03a', '#b9463e'], [12, 2, 24, 15, '#5a9467', '#f7e7c4']] as const) {
    box(c, x, y, w, h, 2, col); c.fillStyle = rib; c.fillRect(x + w / 2 - 2, y + 1, 4, h - 2); c.fillRect(x + 1, y + h / 2 - 2, w - 2, 4); bow(c, x + w / 2, y, 0.6);
  }
}

export function drawTreeLive(c: C, t: number) {
  treeBulbs.forEach((b) => bulb(c, b, t, 3.6));
  c.save(); c.translate(0, -160); c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6 : 14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fillStyle = '#ffd867'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.restore();
}

export function drawDecorGlow(c: C, L: Layout, lights: Lights, t: number) {
  const { x, y, scale } = L.tree;
  for (const b of lights.bulbs) glow(c, b.x, b.y, 19, BULBS[b.k % 5], 0.6 * twinkle(b.k, t));
  for (const b of treeBulbs) glow(c, x + b.x * scale, y + b.y * scale, 20 * scale, BULBS[b.k % 5], 0.6 * twinkle(b.k, t));
  glow(c, x, y - 160 * scale, (46 + Math.sin(t * 2) * 4) * scale, '255,216,110', 0.6);
}

// ---- Lodge extras ---------------------------------------------------------

const TRACK = { rx: 124, ry: 44 };

function drawTrack(c: C, { x, y }: Pt) {
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU;
    c.save(); c.translate(x + Math.cos(a) * TRACK.rx, y + Math.sin(a) * TRACK.ry); c.rotate(Math.atan2(Math.sin(a) * TRACK.rx, Math.cos(a) * TRACK.ry));
    box(c, -7, -2, 14, 4, 1, '#7c4a2a', 1.2); c.restore();
  }
  for (const [k, col, lw] of [[-3.5, INK, 3.5], [3.5, INK, 3.5], [-3.5, '#cfc6cc', 1.6], [3.5, '#cfc6cc', 1.6]] as const) {
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(x, y, TRACK.rx + k, TRACK.ry + k, 0, 0, TAU); c.stroke();
  }
}

/** Toy train round the tree. One entry per car, so each sorts behind or in front on its own. */
export function trainCars(c: C, tree: Pt, t: number, show: number): { y: number; draw: () => void }[] {
  return ['#c8403a', '#3f7d58', '#e0a03a', '#4a76a8'].map((col, i) => {
    const a = t * 0.45 - i * 0.3, x = tree.x + Math.cos(a) * TRACK.rx, y = tree.y + Math.sin(a) * TRACK.ry;
    return { y: y + 2, draw: () => {
      const along = -Math.sin(a), flip = along < 0 ? -1 : 1;
      c.save(); c.globalAlpha = show; c.translate(x, y);
      shadow(c, 0, 3, 17, 5);
      c.scale(flip * Math.max(0.62, Math.abs(along)), 1);
      box(c, -15, -16, 30, 15, 3, col, 2);
      if (i === 0) {
        box(c, -15, -27, 14, 14, 2, '#a5322c', 2); box(c, -12, -24, 8, 7, 1, '#ffe9a8', 1.5); box(c, 5, -25, 6, 10, 1, '#4c4047', 2);
        oval(c, 15, -9, 3, 3, '#ffe9a8', 1.5);
        for (let p = 0; p < 3; p++) { const q = (t * 0.8 + p / 3) % 1; oval(c, 8 - q * 18, -30 - q * 18, 2.5 + q * 4, 2.5 + q * 4, `rgba(255,255,255,${0.7 * (1 - q)})`, 0); }
      } else { box(c, -9, -24, 11, 9, 1, i % 2 ? '#f7e7c4' : '#d8584c', 1.8); box(c, 3, -22, 8, 7, 1, '#7fb0dc', 1.8); }
      for (const w of [-8, 8]) { oval(c, w, -1, 4.2, 4.2, '#4c4047', 2); oval(c, w, -1, 1.4, 1.4, '#f2c14e', 0); }
      c.restore();
    } };
  });
}

export const drawStool = (c: C, p: Pt) => still(c, `stool ${p.x}`, p.x - 20, p.y - 14, 40, 26, (c) => stool(c, p));
function stool(c: C, p: Pt) {
  shadow(c, p.x, p.y + 4, 18, 6);
  box(c, p.x - 14, p.y - 10, 28, 12, 5, '#b9564a', 2.2);
}

export function drawLongTable(c: C, p: Pt, t: number, xmas: number) {
  const festive = xmas > 0.5;
  still(c, `long table ${festive}`, p.x - 152, p.y - 46, 304, 84, (c) => longTable(c, p, festive));
  for (const dx of [-108, 92]) steam(c, p.x + dx + 5, p.y - 22, t + dx);
}
function longTable(c: C, { x, y }: Pt, festive: boolean) {
  shadow(c, x, y + 24, 150, 12);
  for (const s of [-1, 1]) box(c, x + s * 122 - 6, y + 2, 12, 24, 2, '#7c4a2a', 2);
  box(c, x - 140, y - 2, 280, 14, 3, '#925a30'); box(c, x - 140, y - 22, 280, 24, 5, '#d8a063');
  c.fillStyle = 'rgba(255,235,190,.4)'; c.fillRect(x - 135, y - 19, 270, 3);
  if (festive) {
    box(c, x - 24, y - 22, 48, 34, 2, '#c8403a', 2); c.fillStyle = '#fff6e2'; c.fillRect(x - 19, y - 21, 3, 32); c.fillRect(x + 16, y - 21, 3, 32);
    // Gingerbread house.
    box(c, x - 13, y - 26, 26, 19, 2, '#b87238', 2); path(c, `M${x - 18} ${y - 25}L${x} ${y - 42}L${x + 18} ${y - 25}Z`, '#fffaf0', 2); box(c, x - 4, y - 17, 8, 10, 2, '#7b3f22', 1.5);
  }
  for (const dx of [-108, 92]) box(c, x + dx, y - 20, 12, 12, 3, '#f3ead8', 2);
}

export function drawCat(c: C, { x, y }: Pt, t: number) {
  const breathe = Math.sin(t * 1.6) * 0.8;
  oval(c, x, y, 32, 12, '#6d86a8'); oval(c, x, y - 1, 25, 8, '#e6ecf5', 0);
  oval(c, x + 2, y - 8 - breathe / 2, 19, 11 + breathe, '#e39a4f');
  c.strokeStyle = '#b86c2c'; c.lineWidth = 2.4; for (const d of [0, 6, 12]) { c.beginPath(); c.moveTo(x + d, y - 18); c.lineTo(x + d + 1, y - 12); c.stroke(); }
  path(c, `M${x - 22} ${y - 12}L${x - 21} ${y - 22}L${x - 14} ${y - 16}L${x - 8} ${y - 22}L${x - 5} ${y - 12}Z`, '#e39a4f', 2.2);
  oval(c, x - 13, y - 9, 10, 8, '#e39a4f', 2.2); oval(c, x - 13, y - 11, 8, 5, '#e39a4f', 0);
  c.lineWidth = 1.6; c.strokeStyle = INK; for (const d of [-17, -9]) { c.beginPath(); c.arc(x + d, y - 10, 2.2, 0.2, Math.PI - 0.2); c.stroke(); }
  oval(c, x - 13, y - 7, 1.4, 1, '#c9585a', 0);
}
