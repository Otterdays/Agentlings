import { rng, TAU } from '../draw';
import type { ModelId } from './models';

/**
 * The map of the valley: where the river runs, where the paths go and what stands
 * where. Only facts live here. `ground.ts` paints the land and `Valley.ts` the rest.
 * The Lodge keeps its own coordinates, so its front door is at 1274, 756.
 */
export type Line = [x: number, y: number][];
export interface Oval { x: number; y: number; rx: number; ry: number }
export interface Placed { id: ModelId; x: number; y: number; yaw: number; kind: number; size: number; on: boolean; snow: number }

/** What the camera may look at. */
export const VIEW = { x: -820, y: -900, w: 4240, h: 2860 };
/** The Lodge and its walls. */
export const HOUSE = { x: 20, y: 14, w: 2516, h: 756 };
/** Above this line it is mountains, then sky. */
export const FOOT = -400;

/** A gentle curve through the given points. */
function curve(points: Line, steps: number): Line {
  const out: Line = [], at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < steps; k++) {
    const u = k / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const mix = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3);
    out.push([mix(0), mix(1)]);
  }
  out.push(points[points.length - 1]);
  return out;
}

export const RIVER_HALF = 58;
export const RIVER = curve([[2800, -520], [2750, -200], [2800, 120], [2740, 440], [2730, 690], [2560, 890], [2230, 960], [2030, 1090], [2000, 1260], [1905, 1470], [1960, 1740], [1860, 2060], [1930, 2700]], 4);
export const PATH_HALF = 30;
export const PATHS: Line[] = [
  curve([[1274, 750], [1268, 900], [1274, 1080]], 3),
  curve([[1274, 1100], [1600, 1140], [1860, 1165], [2160, 1165], [2420, 1230], [2720, 1330]], 3),
  curve([[1274, 1100], [1060, 1200], [860, 1290], [700, 1345]], 3),
  curve([[860, 1290], [500, 1215], [130, 1175], [-130, 980], [-370, 800]], 3),
  curve([[1274, 1100], [1330, 1330], [1300, 1520], [1340, 1660]], 3),
  curve([[2720, 1330], [2760, 1180], [2960, 1040]], 2),
  curve([[2720, 1330], [2950, 1390], [3180, 1370]], 2),
  curve([[2720, 1330], [2660, 1490], [2480, 1590]], 2),
  curve([[2720, 1330], [2840, 1540], [2980, 1690]], 2),
];
export const POND: Oval = { x: 400, y: 1560, rx: 390, ry: 165 };
/** Cobbled places to gather. */
export const SQUARES: Oval[] = [{ x: 1274, y: 1090, rx: 240, ry: 125 }, { x: 2720, y: 1335, rx: 215, ry: 110 }];
/** Open snow where the deer live. Nothing solid may stand here. */
export const MEADOW = { x: 200, y: 870, w: 720, h: 230 };
export const BRIDGE = { x: 2010, y: 1168 };

export function toLine(line: Line, x: number, y: number) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], bx = line[i + 1][0] - ax, by = line[i + 1][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1)));
    best = Math.min(best, Math.hypot(x - ax - bx * u, y - ay - by * u));
  }
  return best;
}
const inOval = (o: Oval, x: number, y: number, pad: number) => ((x - o.x) / (o.rx + pad)) ** 2 + ((y - o.y) / (o.ry + pad)) ** 2 < 1;

/** Here a yaw above 0 turns something to face right. */
const put = (id: ModelId, x: number, y: number, more: Partial<Placed> = {}): Placed => ({ id, x, y, kind: 0, size: 1, on: true, snow: 1, ...more, yaw: -(more.yaw ?? 0) });

/** Everything placed by hand. */
export const PLACES: Placed[] = [
  // Round the fire, in front of the Lodge.
  put('campfire', 1274, 1096, { kind: 1 }),
  put('bench', 1130, 1070, { yaw: 0.5, kind: 0 }), put('bench', 1418, 1070, { yaw: -0.5, kind: 2 }),
  put('snowman', 1010, 960, { yaw: 0.35 }), put('stall', 1640, 985, { yaw: -0.18, kind: 0 }), put('sled', 1470, 910, { yaw: 0.25 }),
  put('snowman', 1840, 900, { yaw: -0.3, kind: 2, size: 0.8 }), put('sled', 2900, 1235, { yaw: 2.8, kind: 1 }),
  put('pine', 1095, 1375, { size: 1.15 }), put('pine', 1500, 1400, { size: 1.05, kind: 3 }), put('pine', 2210, 1420, { size: 1.1 }), put('pine', 3290, 1130, { size: 1.15 }),
  // The pond.
  put('bench', 660, 1370, { yaw: -0.35, kind: 1 }), put('bench', 250, 1370, { yaw: 0.1, kind: 2 }), put('snowman', 60, 1395, { yaw: 0.5, kind: 1 }),
  // The village across the river.
  put('tower', 2790, 1165, { yaw: -0.42 }), put('well', 2720, 1345, { yaw: 0.35 }), put('stall', 2490, 1400, { yaw: 0.3, kind: 1 }),
  put('cottage', 2420, 1115, { yaw: 0.45, kind: 1 }), put('cottage', 3050, 1010, { yaw: -0.5, kind: 0 }), put('cottage', 3240, 1330, { yaw: -0.62, kind: 2 }),
  put('cottage', 2390, 1655, { yaw: 0.55, kind: 3 }), put('cottage', 3020, 1760, { yaw: -0.35, kind: 1 }), put('cottage', 3300, 1660, { yaw: -0.7, kind: 3, on: false }),
  put('bench', 2590, 1290, { yaw: 0.3, kind: 0 }), put('bench', 2870, 1420, { yaw: -0.3, kind: 1 }), put('snowman', 3000, 1290, { yaw: -0.4, kind: 3 }),
  // Homes further out.
  put('cottage', -420, 790, { yaw: 0.5, kind: 2 }), put('cottage', 1370, 1750, { yaw: -0.4, kind: 0 }), put('sled', -210, 935, { yaw: 0.2, kind: 0 }),
  put('cottage', 3130, 420, { yaw: -0.45, kind: 3 }), put('bench', 1130, 1610, { yaw: 0.4, kind: 3 }),
  ...([[1200, 850], [1346, 850], [1056, 1040], [1490, 1040], [1740, 1105], [1840, 1240], [2190, 1255], [2350, 1165], [2610, 1475], [2880, 1310], [985, 1300], [780, 1365], [440, 1260], [90, 1230], [-150, 1040], [1390, 1360], [1235, 1520], [2830, 1610], [2575, 1580], [2900, 1130]] as Line).map(([x, y], i) => put('lantern', x, y, { kind: i % 9 === 4 ? 1 : 0 })),
  put('lantern', 1880, 1088, { kind: 3 }),
  ...([[2650, 930, 0], [2880, 640, 1], [2880, 90, 2], [2130, 860, 2], [1790, 1560, 1], [2080, 1530, 0], [2060, 1850, 3], [900, 1590, 0], [-60, 1600, 1], [640, 1770, 2], [3380, 900, 3], [-560, 1330, 3]] as [number, number, number][]).map(([x, y, kind], i) => put('rock', x, y, { kind, yaw: i, on: i % 4 === 1 })),
];
export const PEAKS: Placed[] = [
  put('peak', -900, -470, { kind: 1, size: 0.95, on: false }), put('peak', 420, -500, { kind: 3, size: 0.86 }), put('peak', 1950, -510, { kind: 0, size: 0.9 }), put('peak', 3650, -480, { kind: 2, size: 0.98, on: false }),
  put('peak', -260, -430, { kind: 0, size: 1.08 }), put('peak', 1180, -430, { kind: 2, size: 1.15 }), put('peak', 2640, -470, { kind: 1, size: 0.92 }), put('peak', 3230, -420, { kind: 3, size: 1.05 }),
];

/** Is this patch of snow free for a tree? */
function open(x: number, y: number) {
  if (x > HOUSE.x - 60 && x < HOUSE.x + HOUSE.w + 60 && y > HOUSE.y - 6 && y < HOUSE.y + HOUSE.h + 200) return false;
  if (x > MEADOW.x - 70 && x < MEADOW.x + MEADOW.w + 70 && y > MEADOW.y - 40 && y < MEADOW.y + MEADOW.h + 60) return false;
  if (toLine(RIVER, x, y) < RIVER_HALF + 48 || PATHS.some((p) => toLine(p, x, y) < 78 || toLine(p, x, y - 95) < 66 || toLine(p, x, y - 165) < 40)) return false;
  if (inOval(POND, x, y, 80) || SQUARES.some((o) => inOval(o, x, y, 90) || inOval(o, x, y - 130, 60))) return false;
  // Keep trees from standing in front of anything placed by hand.
  return !PLACES.some((p) => { const big = p.id === 'cottage' || p.id === 'tower' ? 150 : p.id === 'stall' ? 110 : 60; return Math.abs(x - p.x) < big && y > p.y - 50 && y < p.y + (big > 100 ? 290 : 215); });
}

/** Trees, thick at the edges and thin round the houses. The same every time. */
function forest(): Placed[] {
  const r = rng(77), out: Placed[] = [], near = (x: number, y: number, gap: number) => out.some((t) => Math.abs(t.x - x) < gap && Math.abs(t.y - y) < gap * 0.5);
  for (let i = 0; i < 5200; i++) {
    const x = -2100 + r() * 7000, y = FOOT - 60 + r() * 3000, a = r(), b = r(), k = r();
    const edge = Math.max(0, (VIEW.x + 420 - x) / 420, (x - VIEW.x - VIEW.w + 260) / 300, (y - 1760) / 260, (-150 - y) / 160);
    const wood = Math.sin(x * 0.0043 + 1.3) + Math.sin(y * 0.0061 + x * 0.002) + Math.sin((x - y) * 0.0031);
    const thick = Math.min(1, Math.max(edge, (wood - 0.1) * 0.75));
    if (a > thick + 0.05 || !open(x, y) || near(x, y, 74 + (1 - thick) * 50)) continue;
    const birch = k > 0.93 && edge < 0.5;
    out.push(put(birch ? 'birch' : 'pine', Math.round(x), Math.round(y), { kind: Math.floor(b * 4), yaw: 0, size: birch ? 1 : [0.86, 1, 1.18][Math.floor(k * 3)], on: false }));
  }
  return out;
}
export const TREES = forest();

/** How far to each side of its foot an object blocks the way. */
export const FOOTING: Partial<Record<ModelId, [number, number, number]>> = {
  // half width, up, down
  pine: [16, 10, 8], birch: [10, 6, 5], cottage: [100, 34, 30], tower: [46, 22, 18], lantern: [8, 6, 4], snowman: [24, 12, 10], campfire: [50, 22, 20], well: [44, 16, 16], sled: [54, 14, 12], stall: [76, 18, 16], rock: [42, 14, 12], bench: [48, 10, 4],
};
export const ring = (o: Oval, n: number) => Array.from({ length: n }, (_, i) => ({ x: o.x + Math.cos((i / n) * TAU) * o.rx, y: o.y + Math.sin((i / n) * TAU) * o.ry }));
