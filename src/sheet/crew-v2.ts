import { seed } from '../core/seed';
import { CREW_REST, type CrewPose } from '../scene/crew-v2/pose';
import { drawCrewV2, newFrame } from '../scene/crew-v2/renderer';
import type { Position, Sheet } from './sheets';

const deg = (d: number) => (d * Math.PI) / 180;
const TURNS: [string, number][] = [['Facing right', 0], ['Front right', 45], ['Front', 90], ['Front left', 135], ['Facing left', 180], ['Back left', 225], ['Back', 270], ['Back right', 315]];

/** Walking, turning, looking, then every job with the moments on the way into it. */
const POSES: [string, Partial<CrewPose>][] = [
  ...[0, 0.2, 0.4, 0.6, 0.8].map((phase, i): [string, Partial<CrewPose>] => [`Walk, step ${i + 1}`, { walk: 1, phase, yaw: deg(15) }]),
  ...TURNS.map(([label, d]): [string, Partial<CrewPose>] => [label, { yaw: deg(d) }]),
  ['Looks at you', { yaw: deg(20), look: 0.75 }], ['Looks away', { yaw: deg(60), look: -0.8 }],

  ['Reaching for the keys', { sit: 1, type: 0.45, yaw: deg(290) }], ['Typing, from behind', { sit: 1, type: 1, yaw: deg(270) }], ['Typing, from the side', { sit: 1, type: 1, yaw: deg(200) }],
  ['Sitting down', { sit: 0.5, yaw: deg(55) }], ['Sitting', { sit: 1, yaw: deg(90) }],

  ['Laptop on the lap', { sit: 1, laptop: 1, yaw: deg(75) }], ['Laptop, standing', { laptop: 1, yaw: deg(125) }], ['Laptop, from behind', { laptop: 1, yaw: deg(235) }],
  ['With cocoa', { sit: 1, mug: 1, yaw: deg(75) }], ['Taking a sip', { sit: 1, mug: 1, t: 2.2, yaw: deg(60) }],

  ['Hand going up', { ask: 0.5, yaw: deg(90) }], ['Asking', { ask: 1, yaw: deg(90) }], ['Asking, wave', { ask: 1, t: 1.4, yaw: deg(60) }], ['Asking, seated', { ask: 1, sit: 1, t: 1.2, yaw: deg(110) }],
  ['Oh no', { upset: 0.55, yaw: deg(90) }], ['Upset', { upset: 1, yaw: deg(90) }], ['Upset, from the side', { upset: 1, yaw: deg(30) }], ['Upset, seated', { upset: 1, sit: 1, yaw: deg(105) }],
  ['Warming up', { warm: 1, yaw: deg(25) }], ['Warming up, from behind', { warm: 1, yaw: deg(250) }],
];

/** One sheet each: the same poses, but every one of the crew has a different hat, cut and colours. */
export const CREW_SHEETS: Sheet[] = seed().agents.map((a) => ({
  id: `crew-${a.id}`, name: a.name, wall: 'wood' as const,
  positions: POSES.map(([label, pose]): Position => ({ label, draw: (c, scale, christmas) => {
    c.save(); c.translate(0, pose.sit ? -9 * pose.sit : 0);
    drawCrewV2(c, a.look, { ...CREW_REST, ...pose, christmas }, scale, newFrame(), 1200); c.restore();
  } })),
}));
