import type { CatPose } from './pose';

/**
 * Joint positions for the solid cat. It faces +x, y is up, z is toward the viewer
 * and the ground is y = 0. Each pose is a set of targets, blended by its weight.
 */
export type V3 = [number, number, number];
export interface Skeleton {
  chest: V3; rump: V3;
  /** Front near, front far, hind near, hind far. */
  hips: V3[]; knees: V3[]; feet: V3[];
  skull: V3;
  /** Skull axes: nose direction, crown direction. */
  forward: V3; crown: V3;
  tail: V3[];
  ball: V3;
  ear: number; tongue: number;
  /** 0 open, 1 closed, 2 happily closed. */
  eyes: 0 | 1 | 2;
}

interface Shape { chest: V3; rump: V3; feet: V3[]; skull: V3; tail: V3[]; pitch: number; yaw: number; tilt: number }

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const towards = (a: Shape, b: Shape, k: number): Shape => ({
  chest: mix3(a.chest, b.chest, k), rump: mix3(a.rump, b.rump, k), skull: mix3(a.skull, b.skull, k),
  feet: a.feet.map((f, i) => mix3(f, b.feet[i], k)), tail: a.tail.map((p, i) => mix3(p, b.tail[i], k)),
  pitch: mix(a.pitch, b.pitch, k), yaw: mix(a.yaw, b.yaw, k), tilt: mix(a.tilt, b.tilt, k),
});

const paws = (front: number, hind: number, fz = 5.5, hz = 6.5, y = 2.6): V3[] => [[front, y, fz], [front, y, -fz], [hind, y, hz], [hind, y, -hz]];

const STEP = 13;
const PHASE = { walk: [0, 0.5, 0.5, 0], run: [0, 0.12, 0.5, 0.62] };

export function solve(p: CatPose): Skeleton {
  const { t } = p;
  const cycle = p.stride / (STEP * 2), breathe = Math.sin(t * (p.sleep > 0.5 ? 1.4 : 2.2)) * 0.35;
  const sway = Math.sin(t * 1.7), bound = Math.sin(cycle * Math.PI * 2) * p.run;

  // Standing, with the gait laid over it.
  let s: Shape = {
    chest: [8, 21 + bound * 3, 0], rump: [-9, 21.5 - bound * 3, 0], skull: [17, 35 + bound * 2, 0],
    feet: paws(10, -11).map(([x, y, z], i) => {
      const u = (((cycle + mix(PHASE.walk[i], PHASE.run[i], p.run)) % 1) + 1) % 1, swing = u > 0.5;
      const step = STEP * (1 + p.run * 0.45);
      const reach = swing ? -step / 2 + (u - 0.5) * 2 * step : step / 2 - u * 2 * step;
      const lift = swing ? Math.sin((u - 0.5) * 2 * Math.PI) * (4.5 + p.run * 4) : 0;
      return [x + reach * p.walk, y + lift * p.walk, z] as V3;
    }),
    // Up and curled at the tip: a content cat.
    tail: [[-18, 24, 0], [-27, 32 - p.run * 6, sway * 2], [-28 - p.run * 5, 44 - p.run * 14, sway * 4], [-22 - p.run * 9, 50 - p.run * 18, sway * 6]],
    pitch: -0.08, yaw: 0, tilt: 0,
  };
  s.chest[1] += Math.sin(cycle * Math.PI * 4) * 0.6 * p.walk + breathe;
  s.rump[1] += Math.sin(cycle * Math.PI * 4) * 0.6 * p.walk + breathe * 0.6;

  const sit: Shape = {
    chest: [4, 23 + breathe, 0], rump: [-7, 11.5, 0], skull: [8, 39 + breathe, 0], feet: paws(10, 1, 4.5, 10),
    tail: [[-15, 8, 0], [-16, 3.5, 12], [-3, 3, 15 + sway], [10, 3.2 + Math.max(0, sway) * 3, 13]], pitch: -0.06, yaw: 0, tilt: 0,
  };
  s = towards(s, sit, Math.max(p.sit, p.groom));

  // One paw up to the mouth, head dipping to meet it.
  const lick = Math.sin(t * 7);
  s = towards(s, { ...sit, skull: [10, 35 + lick * 1.3, 2], feet: [[17 + lick * 0.6, 27 + lick * 1.6, 5.5], ...sit.feet.slice(1)], pitch: -0.55 + lick * 0.1, yaw: 0.35, tilt: 0.22 }, p.groom);

  s = towards(s, {
    chest: [7, 11.5 + breathe, 0], rump: [-8, 12 + breathe, 0], skull: [17, 25 + breathe, 0], feet: paws(11, -5, 4, 7, 3),
    tail: [[-18, 9, 0], [-20, 3.5, 11], [-8, 3, 15], [5, 3, 14]], pitch: -0.05, yaw: 0, tilt: 0,
  }, p.loaf);

  s = towards(s, {
    chest: [6, 10.5 + breathe, 0], rump: [-8, 11 + breathe * 1.6, 0], skull: [15, 12.5 + breathe * 0.4, 5], feet: paws(16, -3, 4, 8, 2.8),
    tail: [[-17, 9, 0], [-19, 4, 13], [-4, 3, 17], [13, 3.4, 15]], pitch: -0.28, yaw: 0.6, tilt: 0.3,
  }, p.sleep);

  // Front end down and reaching, back end high.
  s = towards(s, {
    chest: [10, 11, 0], rump: [-10, 25, 0], skull: [23, 17, 0], feet: paws(28, -12),
    tail: [[-18, 30, 0], [-23, 42, 0], [-22, 52, sway * 2], [-16, 57, sway * 3]], pitch: 0.25, yaw: 0, tilt: 0,
  }, p.stretch);

  // Hunt the yarn: wiggle, then swat.
  const wiggle = Math.sin(t * 11) * (1.6 + Math.sin(t * 1.3)), swat = Math.max(0, Math.sin(t * 3.4)) ** 3;
  s = towards(s, {
    chest: [6, 13, 0], rump: [-10, 19, wiggle], skull: [17, 23, 0],
    feet: [[14 + swat * 11, 2.8 + Math.sin(swat * Math.PI) * 10, 5.5], [13, 2.6, -5.5], [-9, 2.6, 7.5], [-9, 2.6, -7.5]],
    tail: [[-19, 20, wiggle], [-30, 21, 0], [-36, 27, -wiggle * 2], [-36, 35, -wiggle * 3]], pitch: -0.3, yaw: 0, tilt: 0,
  }, p.play);

  // Kneading: front paws take turns, eyes shut with bliss.
  const press = Math.sin(t * 5);
  s.feet[0][1] += Math.max(0, press) * 5.5 * p.knead; s.feet[1][1] += Math.max(0, -press) * 5.5 * p.knead;
  s.chest[1] += press * press * -1.2 * p.knead;
  // Purring: chin up, leaning into it, the whole cat humming.
  const hum = Math.sin(t * 38) * 0.22 * p.purr;
  s.skull = [s.skull[0] - p.purr, s.skull[1] + p.purr * 2 + hum, s.skull[2]]; s.chest[1] += hum;
  s.pitch += p.purr * 0.18; s.tilt += p.purr * Math.sin(t * 2.4) * 0.22;

  // Glances round, mostly toward the viewer.
  s.yaw += p.look * (0.5 + Math.sin(t * 0.9) * 0.7) + (1 - p.sleep) * Math.sin(t * 0.6) * 0.1;

  const ball: V3 = [31 + swat * 6, 5.5, 3 + Math.sin(t * 1.7) * 3];
  const hips: V3[] = [], knees: V3[] = [];
  s.feet.forEach((foot, i) => {
    const front = i < 2, at = front ? s.chest : s.rump, z = (i % 2 ? -1 : 1) * (front ? 5 : 6);
    const hip: V3 = [at[0] + (front ? 2 : -1), at[1] - 2, at[2] + z];
    // Two-bone reach. Elbows and hocks both point backward.
    const bone = front ? 10.5 : 11.5, dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.hypot(dx, dy) || 1;
    const out = Math.sqrt(Math.max(0, bone * bone - (Math.min(d, bone * 2) ** 2) / 4)) * (front ? 0.45 : 1);
    hips.push(hip);
    knees.push([(hip[0] + foot[0]) / 2 + (dy / d) * out, Math.max(3, (hip[1] + foot[1]) / 2 - (dx / d) * out), (hip[2] + foot[2]) / 2 + (front ? 0 : p.sit * (i % 2 ? -2 : 2))]);
  });

  const { pitch, yaw, tilt } = s;
  const forward: V3 = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)];
  const up: V3 = [-Math.sin(pitch) * Math.cos(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.sin(yaw)];
  const crown = mix3(up, [-Math.sin(yaw), 0, Math.cos(yaw)], Math.sin(tilt));
  const length = Math.hypot(...crown);

  return {
    chest: s.chest, rump: s.rump, hips, knees, feet: s.feet, skull: s.skull, tail: s.tail, ball,
    forward, crown: [crown[0] / length, crown[1] / length, crown[2] / length],
    ear: Math.sin(t * 2.1) ** 21,
    tongue: p.groom > 0.6 && lick > 0 ? 1 : 0,
    eyes: p.sleep > 0.55 ? 1 : p.purr > 0.4 || p.knead > 0.5 || p.stretch > 0.7 ? 2 : p.groom > 0.6 || t % 3.9 < 0.13 ? 1 : 0,
  };
}
