import type { CritterPose } from '../pose';

/**
 * Joint positions for the solid reindeer. Units match the room. The deer faces
 * +x, y is up and z is toward the viewer's side. The ground is y = 0.
 */
export type V3 = [number, number, number];
export interface Skeleton {
  /** Height of the spine. */
  height: number;
  hips: V3[]; knees: V3[]; feet: V3[];
  neckBase: V3; skull: V3;
  /** Skull axes: nose direction, crown direction. */
  forward: V3; crown: V3;
  tail: number; ear: number; blink: boolean;
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const STEP = 18;

const LEGS = [
  { x: 13, z: 6, front: true, phase: 0 }, { x: 13, z: -6, front: true, phase: 0.5 },
  { x: -16, z: 6, front: false, phase: 0.5 }, { x: -16, z: -6, front: false, phase: 0 },
];

export function solve(p: CritterPose): Skeleton {
  const cycle = p.stride / (STEP * 2), breathe = Math.sin(p.t * 1.8) * 0.4;
  const height = mix(39, 13.5, p.rest) + breathe + Math.sin(cycle * Math.PI * 4) * 0.9 * p.walk;
  const hips: V3[] = [], knees: V3[] = [], feet: V3[] = [];

  for (const l of LEGS) {
    // Planted half the cycle, sliding back exactly as fast as the body moves on, then swung through.
    const u = (((cycle + l.phase) % 1) + 1) % 1, swing = u > 0.5;
    const reach = swing ? -STEP / 2 + (u - 0.5) * 2 * STEP : STEP / 2 - u * 2 * STEP;
    const lift = swing ? Math.sin((u - 0.5) * 2 * Math.PI) * 6 : 0;
    const hip: V3 = [l.x, height - 5 + p.rest * 1.5, l.z];
    const foot: V3 = [
      l.x + reach * p.walk + p.rest * (l.front ? 3 : 4),
      2.6 + lift * p.walk,
      l.z * (1 + p.rest * (l.front ? 0.35 : 0.9)),
    ];
    // Two-bone reach. Forelegs bend forward and hocks bend back. Lying down, all knees fold forward.
    const bone = l.front ? 16 : 17, dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.min(bone * 2, Math.hypot(dx, dy)) || 1;
    const out = Math.sqrt(Math.max(0, bone * bone - (d * d) / 4)) * (l.front ? 1 : mix(-1, 1, p.rest));
    hips.push(hip); feet.push(foot);
    knees.push([(hip[0] + foot[0]) / 2 - (dy / d) * out, Math.max(3.4, (hip[1] + foot[1]) / 2 + (dx / d) * out), (hip[2] + foot[2]) / 2 + p.rest * Math.sign(l.z) * 2]);
  }

  const neckAngle = mix(1.08 + p.look * 0.1, -0.92, p.graze) + Math.sin(cycle * Math.PI * 4) * 0.05 * p.walk;
  const neckBase: V3 = [16, height + 4, 0];
  const skull: V3 = [neckBase[0] + Math.cos(neckAngle) * 25, neckBase[1] + Math.sin(neckAngle) * 25, 0];
  const pitch = mix(-0.12, -1.05, p.graze) + p.look * 0.08 - p.rest * 0.06 + Math.sin(p.t * 9) * 0.04 * p.graze;
  // Glances round, mostly toward the viewer.
  const yaw = p.look * (0.45 + Math.sin(p.t * 0.9) * 0.65) + (1 - p.graze) * Math.sin(p.t * 0.5) * 0.12;
  return {
    height, hips, knees, feet, neckBase, skull,
    forward: [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)],
    crown: [-Math.sin(pitch) * Math.cos(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.sin(yaw)],
    tail: Math.sin(p.t * 3.1) ** 9, ear: Math.sin(p.t * 2.3) ** 15,
    blink: p.t % 4.3 < 0.14 || p.rest > 0.9,
  };
}
