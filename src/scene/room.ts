import { box, dot, glow, INK, oval, path, rng, seen, shadow, still, TAU, type C } from './draw';
import { FLOOR_BOTTOM, FLOOR_TOP, WALL_TOP, type Layout, type Rect } from './layout';

const LOGS = ['#b5743f', '#a96a38', '#bb7b45', '#a56535', '#b27140'];

function hLog(c: C, x: number, y: number, w: number, h: number, fill: string, r: () => number) {
  box(c, x, y, w, h, h / 2.4, fill);
  c.save();
  c.beginPath(); c.roundRect(x + 1, y + 1, w - 2, h - 2, h / 2.4); c.clip();
  c.fillStyle = 'rgba(255,221,160,.26)'; c.fillRect(x, y + 2, w, h * 0.22);
  c.fillStyle = 'rgba(60,22,10,.22)'; c.fillRect(x, y + h * 0.7, w, h * 0.3);
  c.strokeStyle = 'rgba(70,30,14,.3)'; c.lineWidth = 1.2;
  for (let i = 0; i < w / 70; i++) {
    const gx = x + r() * w, gy = y + h * (0.35 + r() * 0.35);
    c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 18 + r() * 40, gy); c.stroke();
    if (r() < 0.25) { c.beginPath(); c.ellipse(gx - 12, gy, 5, 2.6, 0, 0, TAU); c.stroke(); }
  }
  c.restore();
}

function vLog(c: C, x: number, y: number, w: number, h: number, fill: string, r: () => number) {
  c.save(); c.translate(x + w, y); c.rotate(Math.PI / 2);
  hLog(c, 0, 0, h, w, fill, r);
  c.restore();
}

function logEnd(c: C, x: number, y: number, rad: number) {
  oval(c, x, y, rad, rad, '#dba869');
  c.strokeStyle = 'rgba(120,66,30,.65)'; c.lineWidth = 1.4;
  for (const k of [0.68, 0.38]) { c.beginPath(); c.arc(x, y, rad * k, 0, TAU); c.stroke(); }
  // Cap of snow on each exposed end.
  c.beginPath(); c.arc(x, y, rad, Math.PI * 1.08, Math.PI * 1.92); c.quadraticCurveTo(x, y - rad * 0.25, x - rad * 0.95, y - rad * 0.25);
  c.fillStyle = '#f4f8ff'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
}

function pine(c: C, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  oval(c, 8, 8, 34, 12, 'rgba(70,96,150,.25)', 0);
  box(c, -5, -8, 10, 14, 2, '#6b452f');
  for (const [w, yy] of [[34, -4], [27, -24], [19, -42]]) {
    path(c, `M${-w} ${yy}Q${-w / 2} ${yy + 7} 0 ${yy + 3}Q${w / 2} ${yy + 7} ${w} ${yy}L0 ${yy - 36}Z`, '#44705f');
    path(c, `M${-w * 0.55} ${yy - 15}Q${-w * 0.2} ${yy - 8} 0 ${yy - 14}Q${w * 0.25} ${yy - 8} ${w * 0.55} ${yy - 15}L0 ${yy - 36}Z`, '#f2f7ff', 0);
  }
  c.restore();
}

function snowfield(c: C, L: Layout, { x, y, w, h }: Rect) {
  c.fillStyle = '#dbe7f7'; c.fillRect(x, y, w, h);
  const r = rng(11);
  const span = L.r + 1500;
  for (let i = 0; i < span / 30; i++) oval(c, -700 + r() * span, -500 + r() * 1900, 40 + r() * 110, 14 + r() * 30, r() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(160,184,224,.2)', 0);
  // Footprints leaving the front door.
  for (let i = 0; i < 16; i++) oval(c, L.door + Math.sin(i / 3) * 26 + (i % 2 ? 7 : -7), 786 + i * 17, 4, 6, 'rgba(110,136,186,.5)', 0);
  const trees: [number, number, number][] = [];
  for (let i = 0; i < span / 38; i++) {
    const tx = -650 + r() * span, ty = -350 + r() * 1600;
    if (tx > -20 && tx < L.r + 100 && ty > -20 && ty < 985) continue;
    trees.push([tx, ty, 0.9 + r() * 0.7]);
  }
  trees.sort((a, b) => a[1] - b[1]).forEach((t) => pine(c, ...t));
}

function floor(c: C, L: Layout) {
  const r = rng(5), { l, r: rr } = L, floorTop = FLOOR_TOP, b = FLOOR_BOTTOM;
  const tones = ['#d59c5f', '#cf9558', '#daa468', '#c98e52', '#d39a5c'];
  c.save(); c.beginPath(); c.rect(l, floorTop, rr - l, b - floorTop); c.clip();
  for (let y = floorTop, row = 0; y < b; y += 24, row++) {
    for (let x = l - 160 + ((row * 67) % 160); x < rr; ) {
      const w = 130 + Math.floor(r() * 90);
      c.fillStyle = tones[Math.floor(r() * tones.length)]; c.fillRect(x, y, w, 24);
      c.strokeStyle = 'rgba(122,70,32,.22)'; c.lineWidth = 1;
      c.beginPath(); const gy = y + 7 + r() * 10, gx = x + 14 + r() * 40; c.moveTo(gx, gy); c.bezierCurveTo(gx + 18, gy - 2, gx + 30, gy + 2, gx + 52, gy); c.stroke();
      c.strokeStyle = 'rgba(88,46,20,.5)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 24); c.stroke();
      c.fillStyle = 'rgba(88,46,20,.5)'; c.fillRect(x + 4, y + 5, 2, 2); c.fillRect(x + 4, y + 17, 2, 2);
      x += w;
    }
    c.fillStyle = 'rgba(88,46,20,.45)'; c.fillRect(l, y, rr - l, 1.5);
    c.fillStyle = 'rgba(255,230,180,.2)'; c.fillRect(l, y + 1.5, rr - l, 1.5);
  }
  // Contact shadow from the walls.
  for (const [x0, y0, x1, y1] of [[l, floorTop, l, floorTop + 34], [l, 0, l + 22, 0], [rr, 0, rr - 14, 0]]) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(50,20,10,.42)'); g.addColorStop(1, 'rgba(50,20,10,0)');
    c.fillStyle = g; c.fillRect(l, floorTop, rr - l, b - floorTop);
  }
  c.restore();
}

function rug(c: C, L: Layout) {
  const { x, y } = L.table;
  shadow(c, x, y + 5, 178, 84, 0.18);
  oval(c, x, y, 176, 82, '#a8453d');
  oval(c, x, y, 160, 72, '#f0dcb6', 0);
  oval(c, x, y, 150, 66, '#b9564a', 0);
  c.strokeStyle = '#f0dcb6'; c.lineWidth = 3; c.setLineDash([10, 9]);
  c.beginPath(); c.ellipse(x, y, 128, 53, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  oval(c, x, y, 104, 41, '#a8453d', 0);
}

function windowFrame(c: C, w: { x: number; y: number; w: number; h: number }) {
  box(c, w.x - 7, w.y - 7, w.w + 14, w.h + 14, 4, '#7c4a2a');
  const g = c.createLinearGradient(0, w.y, 0, w.y + w.h);
  g.addColorStop(0, '#6f97cc'); g.addColorStop(1, '#cfe2f8');
  c.fillStyle = g; c.fillRect(w.x, w.y, w.w, w.h);
  c.save(); c.beginPath(); c.rect(w.x, w.y, w.w, w.h); c.clip();
  oval(c, w.x + 22, w.y + w.h + 6, 60, 24, '#e6f0fc', 0);
  oval(c, w.x + 88, w.y + w.h + 8, 54, 30, '#f5f9ff', 0);
  pine(c, w.x + 26, w.y + w.h - 8, 0.44); pine(c, w.x + 84, w.y + w.h - 10, 0.56);
  c.restore();
}

/** Drawn over the falling snow so the glass reads as in front of it. */
export function windowGlass(c: C, L: Layout) {
  for (const w of L.windows) if (seen(w.x + w.w / 2, 80)) still(c, `glass ${w.x}`, w.x - 16, w.y - 4, w.w + 32, w.h + 22, (c) => glass(c, w));
}
function glass(c: C, w: Rect) {
  c.fillStyle = 'rgba(255,255,255,.2)';
  c.beginPath(); c.moveTo(w.x + 10, w.y + w.h); c.lineTo(w.x + 44, w.y); c.lineTo(w.x + 60, w.y); c.lineTo(w.x + 26, w.y + w.h); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(w.x, w.y, w.w, w.h);
  box(c, w.x + w.w / 2 - 3, w.y, 6, w.h, 0, '#8d5832', 1.5);
  box(c, w.x, w.y + w.h / 2 - 3, w.w, 6, 0, '#8d5832', 1.5);
  path(c, `M${w.x} ${w.y + w.h}V${w.y + w.h - 9}Q${w.x + 18} ${w.y + w.h - 14} ${w.x + 34} ${w.y + w.h - 5}T${w.x + 70} ${w.y + w.h - 6}T${w.x + w.w} ${w.y + w.h - 10}V${w.y + w.h}Z`, '#fff', 0);
  box(c, w.x - 12, w.y + w.h + 4, w.w + 24, 9, 3, '#9a6238');
}

function fireplace(c: C, L: Layout) {
  const { x, y } = L.fire, r = rng(3);
  shadow(c, x, y + 46, 92, 14);
  // Chimney breast up the wall.
  box(c, x - 58, 34, 116, 70, 3, '#8d8580');
  box(c, x - 74, 88, 148, 108, 5, '#9a918b');
  c.save(); c.beginPath(); c.rect(x - 73, 36, 146, 159); c.clip();
  for (let j = 0; j < 10; j++) for (let i = -1; i < 7; i++) {
    const sx = x - 74 + i * 26 + (j % 2) * 13, sy = 36 + j * 16;
    if (sy < 88 && (sx < x - 58 || sx + 24 > x + 58)) continue;
    const v = 130 + Math.floor(r() * 38);
    box(c, sx + 1, sy + 1, 23, 13, 4, `rgb(${v + 8},${v},${v - 6})`, 1);
  }
  c.restore();
  c.lineWidth = 2.5; c.strokeStyle = INK; c.strokeRect(x - 74, 88, 148, 108);
  path(c, `M${x - 42} 196V142Q${x - 42} 120 ${x} 120T${x + 42} 142V196Z`, '#2a1512');
  box(c, x - 84, 84, 168, 13, 3, '#8a532e'); box(c, x - 84, 84, 168, 5, 2, '#b3743f', 0);
  box(c, x - 84, 196, 168, 14, 4, '#7f7772');
  box(c, x - 30, 186, 60, 9, 4, '#7b4a2b', 2); box(c, x - 22, 180, 46, 8, 4, '#93592f', 2);
}

function bookshelf(c: C, x: number) {
  const y = 92, r = rng(x);
  shadow(c, x + 44, 192, 50, 8);
  box(c, x, y, 88, 98, 4, '#8a532e');
  for (let s = 0; s < 3; s++) {
    const sy = y + 8 + s * 29;
    c.fillStyle = '#54301c'; c.fillRect(x + 7, sy, 74, 23);
    for (let bx = x + 9; bx < x + 70; ) {
      const w = 6 + Math.floor(r() * 5), h = 14 + r() * 8;
      box(c, bx, sy + 23 - h, w, h, 1, ['#b9564a', '#e0a03a', '#4f7f6c', '#5c7ba6', '#ead9b5'][Math.floor(r() * 5)], 1.2);
      bx += w + (r() < 0.15 ? 9 : 0.5);
    }
  }
}

function plant(c: C, x: number, y: number) {
  shadow(c, x, y + 2, 20, 7);
  for (const a of [-1, -0.55, 0, 0.5, 0.95]) {
    c.save(); c.translate(x, y - 18); c.rotate(a);
    path(c, 'M0 0Q-11 -18 0 -38Q11 -18 0 0Z', a === 0 ? '#6b9a5b' : '#567f4d', 2); c.restore();
  }
  path(c, `M${x - 14} ${y - 20}H${x + 14}L${x + 10} ${y}H${x - 10}Z`, '#c9704a');
  box(c, x - 16, y - 24, 32, 7, 2, '#d98259');
}

/** Standing open, so the crew can come and go. */
function openDoor(c: C, x: number) {
  box(c, x - 52, 708, 104, 54, 4, '#7a3f2c');
  c.fillStyle = '#c98e52'; c.fillRect(x - 42, 704, 84, 58);
  c.strokeStyle = 'rgba(88,46,20,.5)'; c.lineWidth = 1.5; for (const y of [722, 742]) { c.beginPath(); c.moveTo(x - 42, y); c.lineTo(x + 42, y); c.stroke(); }
  c.fillStyle = 'rgba(255,230,180,.25)'; c.fillRect(x - 42, 704, 84, 4);
  // The two leaves, folded back against the wall.
  for (const s of [-1, 1]) { box(c, x + (s < 0 ? -92 : 52), 752, 40, 13, 3, '#a4523a', 2.2); oval(c, x + s * 60, 758, 2.6, 2.6, '#f2c14e', 1.5); }
  box(c, x - 50, 760, 100, 12, 4, '#9a918b', 2.2);
}

/** Everything that never moves. Rendered once per resize. */
export function drawStaticRoom(c: C, L: Layout, vis: Rect) {
  // The valley paints its own land.
  if (!L.world) snowfield(c, L, vis);
  const { l, r: R, door } = L, wallTop = WALL_TOP, floorTop = FLOOR_TOP, r = rng(9), long = R + 28;
  c.fillStyle = 'rgba(84,108,160,.3)'; c.beginPath(); c.roundRect(34, 40, R + 26, 742, 20); c.fill();
  floor(c, L); rug(c, L);

  // North wall seen front-on, so its windows and decor are readable.
  for (let i = 0; i < 5; i++) hLog(c, l - 12, wallTop + i * 20.4, R - l + 24, 20.4, LOGS[i], r);
  box(c, l, floorTop - 3, R - l, 8, 2, '#7c4a2a', 2);

  // Side and south walls from above. Alternating courses interlock at the corners.
  vLog(c, 42, 20, 20, 748, LOGS[1], r); vLog(c, 61, 20, 20, 748, LOGS[2], r);
  vLog(c, R - 1, 20, 20, 748, LOGS[0], r); vLog(c, R + 18, 20, 20, 748, LOGS[3], r);
  hLog(c, 26, 28, long, 22, LOGS[2], r);
  hLog(c, 26, 715, long, 21, LOGS[4], r); hLog(c, 26, 735, long, 21, LOGS[0], r);
  for (const y of [39, 725, 746]) for (const x of [30, R + 50]) logEnd(c, x, y, 11);
  // Rafter stubs.
  for (let x = 110; x < R - 20; x += 104) box(c, x - 7, 24, 14, 32, 3, '#8a532e', 2);
  // Side windows, seen from above as strips of cold glass.
  for (const y of [270, 520]) for (const x of [42, R - 1]) {
    box(c, x - 2, y - 6, 43, 112, 4, '#7c4a2a'); box(c, x + 9, y, 21, 100, 2, '#a9c9ee', 2);
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 13, y + 8, 4, 84); box(c, x + 8, y + 47, 23, 6, 0, '#8d5832', 1.5);
  }
  // Snow along the outer eaves.
  c.fillStyle = '#f6faff'; c.strokeStyle = INK; c.lineWidth = 2;
  c.beginPath(); c.moveTo(44, 26);
  for (let x = 44; x < R + 36; x += 46) c.quadraticCurveTo(x + 23, 14 + (x % 5) * 2, Math.min(x + 46, R + 36), 26);
  for (let x = R + 36; x > 44; x -= 34) c.quadraticCurveTo(x - 17, 36 + (x % 4) * 2, Math.max(x - 34, 44), 29);
  c.closePath(); c.fill(); c.stroke();

  L.windows.forEach((w) => windowFrame(c, w));
  L.shelves.forEach((x) => bookshelf(c, x));
  fireplace(c, L);

  // Front door and mat.
  if (L.world) openDoor(c, door);
  else {
    box(c, door - 48, 712, 96, 47, 4, '#7a3f2c'); box(c, door - 40, 718, 80, 34, 3, '#a4523a', 2);
    oval(c, door + 28, 735, 4, 4, '#f2c14e', 2);
  }
  box(c, door - 42, 676, 84, 32, 5, '#7d8c5a'); c.strokeStyle = '#dfe0b4'; c.lineWidth = 2; c.strokeRect(door - 35, 683, 70, 18);
  L.plants.forEach((p) => plant(c, p.x, p.y));
}

const flakes = Array.from({ length: 170 }, (_, i) => {
  const r = rng(i * 977 + 13); r();
  return { x: r(), y: r(), s: 1.2 + r() * 2.2, v: 0.6 + r() * 0.8, p: r() * TAU };
});

export function drawWindowSnow(c: C, L: Layout, t: number) {
  c.fillStyle = '#fff';
  L.windows.forEach((w, i0) => {
    if (!seen(w.x + w.w / 2, 60)) return;
    const k = i0 % 7;
    c.save(); c.beginPath(); c.rect(w.x, w.y, w.w, w.h); c.clip();
    for (let i = k * 24; i < k * 24 + 24; i++) {
      const f = flakes[i], y = ((f.y + t * 0.16 * f.v) % 1) * w.h, x = f.x * w.w + Math.sin(t + f.p) * 5;
      dot(c, w.x + x, w.y + y, f.s * 0.62);
    }
    c.restore();
  });
}

export function drawOutdoorSnow(c: C, L: Layout, t: number, vis: Rect, amount = 1) {
  c.save(); c.beginPath(); c.rect(vis.x, vis.y, vis.w, vis.h); c.rect(38, 22, L.r + 4, 734); c.clip('evenodd');
  c.fillStyle = 'rgba(255,255,255,.95)';
  for (const f of amount < 1 ? flakes.slice(0, flakes.length * amount) : flakes) {
    // In the valley the flakes stay put in the world while the camera moves up and down.
    const v = f.y + t * 0.045 * f.v - (L.world ? vis.y / vis.h : 0), y = (v - Math.floor(v)) * vis.h, u = f.x + Math.sin(t * 0.5 + f.p) * 0.008 + t * 0.006 - vis.x / vis.w, x = (u - Math.floor(u)) * vis.w;
    dot(c, vis.x + x, vis.y + y, f.s);
  }
  c.restore();
}

export const drawFire = (c: C, L: Layout, t: number) => flame(c, L.fire.x, 188, t);

/** Flames with their base at x,y. */
export function flame(c: C, x: number, y: number, t: number, k0 = 1) {
  if (k0 !== 1) { c.save(); c.translate(x, y); c.scale(k0, k0); flame(c, 0, 0, t); c.restore(); return; }
  for (const [w, h, col, k] of [[25, 46, '#e2572f', 0], [18, 35, '#f5932f', 2], [10, 22, '#ffd867', 4]] as const) {
    const f = Math.sin(t * 9 + k) * 4 + Math.sin(t * 15 + k * 3) * 2.5, s = Math.sin(t * 6 + k) * 4;
    c.beginPath(); c.moveTo(x - w, y);
    c.bezierCurveTo(x - w - 3, y - h * 0.5, x - w * 0.3 + s, y - h * 0.5, x + s, y - h - f);
    c.bezierCurveTo(x + w * 0.4 + s, y - h * 0.6, x + w + 3, y - h * 0.4, x + w, y); c.closePath();
    c.fillStyle = col; c.fill();
    if (!k) { c.lineWidth = 2; c.strokeStyle = '#7b2419'; c.stroke(); }
  }
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.5 + i / 6) % 1;
    c.globalAlpha = 1 - p; c.fillStyle = '#ffc25a';
    c.fillRect(x + Math.sin(i * 9 + t * 2) * 18, y - 10 - p * 46, 2.5, 2.5);
  }
  c.globalAlpha = 1;
}

/** Cool ambient outdoors, warm dim ambient indoors, with moonlit pools below each window. */
export function drawAmbient(c: C, L: Layout, vis: Rect, outdoors = '#9fb4e2') {
  c.fillStyle = outdoors; c.fillRect(vis.x, vis.y, vis.w, vis.h);
  c.fillStyle = '#b2968e'; c.fillRect(40, 24, L.r, 732);
  for (const w of L.windows) { c.fillStyle = '#e4edff'; c.fillRect(w.x, w.y, w.w, w.h); }
  c.globalCompositeOperation = 'lighter';
  for (const w of L.windows) {
    const g = c.createLinearGradient(0, 130, 0, 300);
    g.addColorStop(0, 'rgba(70,110,190,.5)'); g.addColorStop(1, 'rgba(70,110,190,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(w.x, 140); c.lineTo(w.x + w.w, 140); c.lineTo(w.x + w.w + 34, 300); c.lineTo(w.x - 14, 300); c.fill();
  }
  for (const y of [320, 570]) { glow(c, 80, y, 120, '70,110,190', 0.55); glow(c, L.r, y, 120, '70,110,190', 0.55); }
  c.globalCompositeOperation = 'source-over';
}
