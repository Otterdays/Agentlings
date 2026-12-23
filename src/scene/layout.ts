import type { CubicleSlot, RoomId } from '../core/types';
import { BRIDGE, FOOTING, MEADOW, PLACES, POND, RIVER, RIVER_HALF, TREES, VIEW } from './world/map';

export const CUB = { w: 180, deskTop: 22, deskFront: 64, deskBottom: 78, sideBottom: 124, seatY: 106 };

export interface Pt { x: number; y: number }
export type Dir = 'up' | 'down' | 'left' | 'right';
export interface Spot extends Pt { id: string; dir: Dir; sit?: boolean }
export interface Rect { x: number; y: number; w: number; h: number }

/** Everything that differs between rooms, in world units. Walls run from l to r. */
export interface Layout {
  l: number;
  r: number;
  view: Rect;
  windows: Rect[];
  wreaths: number[];
  shelves: number[];
  plants: Pt[];
  door: number;
  fire: Pt;
  tree: Pt & { scale: number; train: boolean };
  table: Pt;
  chairs: Pt[];
  board: Pt;
  coffee: Pt;
  longTable?: Pt;
  cat?: Pt;
  /** Left edge of the second desk block. */
  eastDesks: number;
  spots: Spot[];
  /** Set when there is a world outside to walk in: how much of it a close view shows, where to open, and the deer's meadow. */
  world?: { closeH: number; home: Pt; yard: Rect };
}

/** Heights are shared, so every room is exactly as tall as the first. */
export const WALL_TOP = 50;
export const FLOOR_TOP = 152;
export const FLOOR_BOTTOM = 716;

/** The snowy strip below the building where critters roam. */
export const yardOf = (L: Layout): Rect => L.world?.yard ?? { x: L.l + 10, y: 822, w: L.r - L.l - 20, h: 42 };

const windowsAt = (...xs: number[]): Rect[] => xs.map((cx) => ({ x: cx - 52, y: 66, w: 104, h: 62 }));

const CABIN: Layout = {
  l: 80, r: 1200, view: { x: 6, y: 6, w: 1268, h: 876 },
  windows: windowsAt(202, 410, 618), wreaths: [306, 514], shelves: [730],
  plants: [{ x: 112, y: 700 }, { x: 1168, y: 696 }, { x: 730, y: 700 }, { x: 1166, y: 452 }],
  door: 640, fire: { x: 940, y: 152 }, tree: { x: 1125, y: 300, scale: 1, train: false },
  table: { x: 940, y: 412 }, chairs: [{ x: 828, y: 414 }, { x: 1052, y: 414 }],
  board: { x: 840, y: 590 }, coffee: { x: 1096, y: 590 }, eastDesks: 0,
  spots: [
    { id: 'chairL', x: 828, y: 410, dir: 'down', sit: true },
    { id: 'chairR', x: 1052, y: 410, dir: 'down', sit: true },
    { id: 'fire', x: 922, y: 250, dir: 'up' },
    { id: 'tree', x: 1036, y: 300, dir: 'right' },
    { id: 'board', x: 840, y: 640, dir: 'up' },
    { id: 'coffee', x: 1080, y: 640, dir: 'up' },
    { id: 'door', x: 640, y: 680, dir: 'down' },
    { id: 'aisle', x: 410, y: 400, dir: 'down' },
  ],
};

/** Twice as wide, same height: a desk wing at each end, a great hall between. */
const LODGE: Layout = {
  l: 80, r: 2468, view: { x: 6, y: 6, w: 2536, h: 876 },
  windows: windowsAt(202, 410, 618, 1070, 1478, 1680, 1930, 2138, 2346), wreaths: [306, 514, 1579, 2034, 2242], shelves: [740, 1748],
  plants: [{ x: 112, y: 700 }, { x: 2436, y: 696 }, { x: 742, y: 700 }, { x: 1806, y: 700 }, { x: 1166, y: 700 }, { x: 1382, y: 700 }],
  door: 1274, fire: { x: 1274, y: 152 }, tree: { x: 930, y: 372, scale: 1.3, train: true },
  table: { x: 1274, y: 400 }, chairs: [{ x: 1162, y: 402 }, { x: 1386, y: 402 }],
  board: { x: 900, y: 590 }, coffee: { x: 1650, y: 380 }, longTable: { x: 1590, y: 612 }, cat: { x: 1348, y: 262 }, eastDesks: 1840,
  spots: [
    { id: 'chairL', x: 1162, y: 398, dir: 'down', sit: true },
    { id: 'chairR', x: 1386, y: 398, dir: 'down', sit: true },
    { id: 'bench1', x: 1510, y: 592, dir: 'down', sit: true },
    { id: 'bench2', x: 1590, y: 592, dir: 'down', sit: true },
    { id: 'bench3', x: 1670, y: 592, dir: 'down', sit: true },
    { id: 'fire', x: 1256, y: 250, dir: 'up' },
    { id: 'tree', x: 930, y: 462, dir: 'up' },
    { id: 'board', x: 880, y: 640, dir: 'up' },
    { id: 'coffee', x: 1634, y: 430, dir: 'up' },
    { id: 'door', x: 1274, y: 676, dir: 'down' },
    { id: 'aisleW', x: 410, y: 400, dir: 'down' },
    { id: 'aisleE', x: 2138, y: 400, dir: 'down' },
  ],
};

/** The Lodge, with its door open on a valley. The land itself is in `world/map.ts`. */
const VALLEY: Layout = {
  ...LODGE, view: VIEW, world: { closeH: 1180, home: { x: 1274, y: 800 }, yard: MEADOW },
  spots: [...LODGE.spots,
    { id: 'fireW', x: 1130, y: 1062, dir: 'right', sit: true },
    { id: 'fireE', x: 1418, y: 1062, dir: 'left', sit: true },
    { id: 'fireS', x: 1300, y: 1166, dir: 'up' },
    { id: 'snowman', x: 950, y: 978, dir: 'right' },
    { id: 'stall', x: 1640, y: 1034, dir: 'up' },
    { id: 'sled', x: 1392, y: 918, dir: 'right' },
    { id: 'meadow', x: 900, y: 1190, dir: 'up' },
    { id: 'pondE', x: 660, y: 1362, dir: 'down', sit: true },
    { id: 'pondW', x: 250, y: 1362, dir: 'down', sit: true },
    { id: 'bridge', x: 2010, y: 1170, dir: 'down' },
    { id: 'market', x: 2500, y: 1452, dir: 'up' },
    { id: 'well', x: 2720, y: 1396, dir: 'up' },
  ],
};

export const LAYOUTS: Record<RoomId, Layout> = { cabin: CABIN, lodge: LODGE, valley: VALLEY };

export const cubicleAt = (L: Layout, c: Pick<CubicleSlot, 'col' | 'row'>): Pt => ({
  x: (c.col < 3 ? 112 : L.eastDesks) + (c.col % 3) * 208, y: 212 + c.row * 248,
});
export const seatOf = (L: Layout, c: CubicleSlot): Spot => {
  const p = cubicleAt(L, c);
  return { id: c.id, x: p.x + CUB.w / 2, y: p.y + CUB.seatY, dir: 'up', sit: true };
};

const CELL = 10;
let COLS = 128;
let ROWS = 80;
/** Where the grid starts. Rooms start at 0,0. */
let GX = 0, GY = 0;
let blocked = new Uint8Array(COLS * ROWS);

function block(x: number, y: number, w: number, h: number, pad = 9) {
  const from = (v: number) => Math.max(0, Math.floor(v / CELL) - 1);
  for (let j = from(y - pad - GY), J = Math.min(ROWS, from(y + h + pad - GY) + 3); j < J; j++) for (let i = from(x - pad - GX), I = Math.min(COLS, from(x + w + pad - GX) + 3); i < I; i++) {
    const cx = GX + i * CELL + 5, cy = GY + j * CELL + 5;
    if (cx > x - pad && cx < x + w + pad && cy > y - pad && cy < y + h + pad) blocked[j * COLS + i] = 1;
  }
}

/** Build the walk grid. Desks stay solid even when powered down. */
export function buildWalkGrid(L: Layout, cubicles: CubicleSlot[]) {
  const out = L.world && L.view;
  GX = out ? out.x : 0; GY = out ? -60 : 0;
  COLS = Math.ceil((out ? out.w : L.r + 80) / CELL); ROWS = out ? Math.ceil((out.y + out.h - GY) / CELL) : 80;
  blocked = new Uint8Array(COLS * ROWS);
  block(0, 0, L.r + 80, 172, 0);
  if (out) { blockLand(); block(0, 704, L.door - 34, 64, 0); block(L.door + 34, 704, L.r + 46 - L.door, 64, 0); }
  else block(0, 704, L.r + 80, 100, 0);
  block(0, 0, L.l + 12, 800, 0);
  block(L.r - 12, 0, 92, 800, 0);
  for (const c of cubicles) {
    const p = cubicleAt(L, c);
    block(p.x, p.y, CUB.w, CUB.deskBottom, 4);
    block(p.x, p.y, 8, CUB.sideBottom);
    block(p.x + CUB.w - 8, p.y, 8, CUB.sideBottom);
  }
  const { fire, tree, table, board, coffee, longTable, cat } = L;
  block(fire.x - 70, 150, 140, 62);
  if (tree.train) block(tree.x - 136, tree.y - 52, 272, 108);
  else block(tree.x - 44, tree.y - 26, 88, 36);
  block(table.x - 38, table.y - 22, 76, 30);
  block(board.x - 55, board.y - 12, 110, 18);
  block(coffee.x - 75, coffee.y - 30, 150, 36);
  if (longTable) block(longTable.x - 140, longTable.y - 14, 280, 34);
  if (cat) block(cat.x - 20, cat.y - 10, 40, 14);
  for (const x of L.shelves) block(x, 150, 90, 40);
}

/** Water, trees and everything standing outdoors. The bridge is the only way over the river. */
function blockLand() {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20);
    for (let k = 0; k < n; k++) block(ax + ((bx - ax) * k) / n - RIVER_HALF, ay + ((by - ay) * k) / n - RIVER_HALF * 0.8, RIVER_HALF * 2, RIVER_HALF * 1.6, 0);
  }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x = GX + i * CELL + 5, y = GY + j * CELL + 5;
    if (Math.abs(x - BRIDGE.x) < 150 && Math.abs(y - BRIDGE.y) < 70) blocked[j * COLS + i] = Math.abs(y - BRIDGE.y) < 12 ? 0 : 1;
    if (((x - POND.x) / (POND.rx + 22)) ** 2 + ((y - POND.y) / (POND.ry + 22)) ** 2 < 1) blocked[j * COLS + i] = 1;
  }
  for (const p of [...PLACES, ...TREES]) {
    const f = FOOTING[p.id];
    if (f) block(p.x - f[0] * p.size, p.y - f[1] * p.size, f[0] * 2 * p.size, (f[1] + f[2]) * p.size, 5);
  }
}

const cell = (p: Pt) => Math.floor((p.y - GY) / CELL) * COLS + Math.floor((p.x - GX) / CELL);
const centre = (i: number): Pt => ({ x: GX + (i % COLS) * CELL + 5, y: GY + Math.floor(i / COLS) * CELL + 5 });

function nearestFree(p: Pt): number {
  const start = cell(p);
  if (!blocked[start]) return start;
  let best = start, bd = Infinity;
  for (let i = 0; i < blocked.length; i++) {
    if (blocked[i]) continue;
    const c = centre(i), d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function clear(a: Pt, b: Pt) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 0; i <= n; i++) if (blocked[cell({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })]) return false;
  return true;
}

/** The nearest place something small can stand. */
export const freeSpot = (p: Pt): Pt => (blocked[cell(p)] ? centre(nearestFree(p)) : p);

/** Breadth-first search, then straighten by line of sight. */
export function findPath(from: Pt, to: Pt): Pt[] {
  const s = nearestFree(from), g = nearestFree(to);
  const prev = new Int32Array(COLS * ROWS).fill(-1);
  prev[s] = s;
  const queue = [s];
  for (let q = 0; q < queue.length && prev[g] < 0; q++) {
    const i = queue[q];
    for (const d of [1, -1, COLS, -COLS, COLS + 1, COLS - 1, -COLS + 1, -COLS - 1]) {
      const n = i + d;
      if (n >= 0 && n < blocked.length && !blocked[n] && prev[n] < 0) { prev[n] = i; queue.push(n); }
    }
  }
  if (prev[g] < 0) return [to];
  const raw: Pt[] = [];
  for (let i = g; i !== s; i = prev[i]) raw.unshift(centre(i));
  raw.unshift(centre(s));
  const out: Pt[] = [];
  for (let i = 0; i < raw.length - 1; ) {
    let j = raw.length - 1;
    while (j > i + 1 && !clear(raw[i], raw[j])) j--;
    out.push(raw[j]);
    i = j;
  }
  out.push({ x: to.x, y: to.y });
  return out;
}
