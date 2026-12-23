import { drawReindeer } from '../scene/critters/reindeer-v1/rig';
import { drawReindeerV2, newFrame } from '../scene/critters/reindeer-v2/renderer';
import type { CritterPose } from '../scene/critters/pose';
import type { C } from '../scene/draw';
import { CAT_POSITIONS } from './cat';
import { CREW_SHEETS } from './crew-v2';
import { FURNITURE_SHEETS } from './furniture';
import { VALLEY_SHEETS } from './valley';

/** DESIGN.md: 25 positions is the bare minimum for anything we design. */
export const MIN_POSITIONS = 25;

export interface Position {
  label: string;
  /** Draw with the feet at 0,0. `scale` is screen pixels per room unit. */
  draw: (c: C, scale: number, christmas: boolean) => void;
}
export interface Sheet {
  id: string;
  name: string;
  /** What it hangs on in the website gallery. Animals on snow, people and furniture on wood. */
  wall?: 'snow' | 'wood';
  positions: Position[];
}

const REST: CritterPose = { t: 1, stride: 0, walk: 0, graze: 0, look: 0, rest: 0, turn: 1, yaw: 0.3, christmas: true };
const deg = (d: number) => (d * Math.PI) / 180;
const GAIT = 36;

/** Five rows of five: walking, turning, looking, grazing, lying down. */
const REINDEER: [string, Partial<CritterPose>][] = [
  ['Walk, step 1', { walk: 1, stride: 0, yaw: 0.1 }],
  ['Walk, step 2', { walk: 1, stride: GAIT * 0.2, yaw: 0.1 }],
  ['Walk, step 3', { walk: 1, stride: GAIT * 0.4, yaw: 0.1 }],
  ['Walk, step 4', { walk: 1, stride: GAIT * 0.6, yaw: 0.1 }],
  ['Walk, step 5', { walk: 1, stride: GAIT * 0.8, yaw: 0.1 }],

  ['Facing right', { yaw: 0 }],
  ['Front right', { yaw: deg(45) }],
  ['Front', { yaw: deg(90) }],
  ['Front left', { yaw: deg(135) }],
  ['Facing left', { yaw: deg(180) }],

  ['Back left', { yaw: deg(225) }],
  ['Back', { yaw: deg(270) }],
  ['Back right', { yaw: deg(315) }],
  ['Looks at you', { look: 1, t: 1.75 }],
  ['Looks away', { look: 1, t: 5.2 }],

  ['Head going down', { graze: 0.35 }],
  ['Nearly there', { graze: 0.7 }],
  ['Grazing', { graze: 1 }],
  ['Grazing, left', { graze: 1, yaw: deg(155) }],
  ['Grazing, front', { graze: 1, yaw: deg(70) }],

  ['Starting to lie down', { rest: 0.35 }],
  ['Halfway down', { rest: 0.65 }],
  ['Asleep', { rest: 1 }],
  ['Asleep, left', { rest: 1, yaw: deg(155) }],
  ['Asleep, front', { rest: 1, yaw: deg(65) }],
];

const reindeer = (draw: (c: C, p: CritterPose, scale: number, slot: number) => void): Position[] =>
  REINDEER.map(([label, part], i) => ({ label, draw: (c, scale, christmas) => draw(c, { ...REST, ...part, christmas }, scale, i) }));

const frames = REINDEER.map(newFrame);

/** Register every new design here. */
export const SHEETS: Sheet[] = [
  { id: 'cat-v2', name: 'Cat v2', wall: 'wood', positions: CAT_POSITIONS },
  { id: 'deer-v2', name: 'Deer v2', positions: reindeer((c, p, scale, i) => { frames[i].at = -1; drawReindeerV2(c, p, scale, frames[i], 1200); }) },
  { id: 'deer-v1', name: 'Deer v1', positions: reindeer((c, p) => { if (Math.cos(p.yaw) < -0.01) c.scale(-1, 1); drawReindeer(c, p); }) },
  ...CREW_SHEETS,
  ...FURNITURE_SHEETS,
  ...VALLEY_SHEETS,
];

for (const s of SHEETS) if (s.positions.length < MIN_POSITIONS) throw new Error(`${s.name} has ${s.positions.length} positions. The minimum is ${MIN_POSITIONS}.`);
