import { CAT_SIZE, drawCatV2, newFrame } from '../scene/critters/cat-v2/renderer';
import { CAT_REST, type CatPose } from '../scene/critters/cat-v2/pose';
import type { Position } from './sheets';

const deg = (d: number) => (d * Math.PI) / 180;
const GAIT = 26;
const steps = (label: string, part: Partial<CatPose>): [string, Partial<CatPose>][] =>
  [0, 1, 2, 3, 4].map((i) => [`${label}, step ${i + 1}`, { ...part, stride: GAIT * i * 0.2 }]);

/** Rows of five, one row for each thing the cat does. */
const CAT: [string, Partial<CatPose>][] = [
  ...steps('Walk', { walk: 1, yaw: 0.1 }),
  ...steps('Zoomies', { walk: 1, run: 1, yaw: 0.15 }),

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

  ['Starting to sit', { sit: 0.35 }],
  ['Halfway to sitting', { sit: 0.7 }],
  ['Sitting', { sit: 1 }],
  ['Sitting, front', { sit: 1, yaw: deg(80) }],
  ['Sitting, back', { sit: 1, yaw: deg(260) }],

  ['Lifting a paw', { sit: 1, groom: 0.45 }],
  ['Washing, lick', { sit: 1, groom: 1, t: 1.15 }],
  ['Washing, rub', { sit: 1, groom: 1, t: 1.6 }],
  ['Washing, front', { sit: 1, groom: 1, yaw: deg(75), t: 1.15 }],
  ['Washing, left', { sit: 1, groom: 1, yaw: deg(150), t: 1.15 }],

  ['Tucking in', { loaf: 0.55 }],
  ['Loaf', { loaf: 1 }],
  ['Loaf, front', { loaf: 1, yaw: deg(80) }],
  ['Kneading, left paw', { loaf: 0.6, knead: 1, t: 0.3 }],
  ['Kneading, right paw', { loaf: 0.6, knead: 1, t: 0.95, yaw: deg(60) }],

  ['Dozing off', { sleep: 0.5 }],
  ['Curled up', { sleep: 1 }],
  ['Curled up, front', { sleep: 1, yaw: deg(75) }],
  ['Curled up, left', { sleep: 1, yaw: deg(140) }],
  ['Curled up, back', { sleep: 1, yaw: deg(255) }],

  ['Reaching out', { stretch: 0.5 }],
  ['Big stretch', { stretch: 1 }],
  ['Stretch, front', { stretch: 1, yaw: deg(60) }],
  ['Stretch, left', { stretch: 1, yaw: deg(160) }],
  ['Stretch, back', { stretch: 1, yaw: deg(290) }],

  ['Spots the yarn', { play: 0.55 }],
  ['Wiggle', { play: 1, t: 2.0 }],
  ['Swat', { play: 1, t: 0.46 }],
  ['Yarn, front', { play: 1, yaw: deg(65), t: 0.46 }],
  ['Yarn, left', { play: 1, yaw: deg(165), t: 2.0 }],

  ['Petted', { purr: 1, sit: 1, yaw: deg(70), t: 1.1 }],
  ['Purring, side', { purr: 1, sit: 1, yaw: deg(20), t: 1.7 }],
  ['Purring, loaf', { purr: 1, loaf: 1, yaw: deg(100), t: 2.2 }],
  ['Purring, standing', { purr: 1, yaw: deg(40), t: 1.1 }],
  ['Purring, left', { purr: 1, sit: 1, yaw: deg(130), t: 1.7 }],
];

const frames = CAT.map(newFrame);

export const CAT_POSITIONS: Position[] = CAT.map(([label, part], i) => ({
  label,
  draw: (c, scale, christmas) => {
    frames[i].at = -1;
    // Shown larger than life on the sheet, so every part can be judged.
    c.scale(1.45 / CAT_SIZE * 0.95, 1.45 / CAT_SIZE * 0.95);
    drawCatV2(c, { ...CAT_REST, ...part, christmas }, scale * 1.8, frames[i], 1200);
  },
}));
