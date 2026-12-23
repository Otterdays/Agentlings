import type { CrewPose } from './pose';

/**
 * Joint positions for a solid crew member. They face +z, y is up, +x is their left
 * (the viewer's right when they face us) and the ground is y = 0. About 72 units to the crown.
 */
export type V3 = [number, number, number];
export interface Skeleton {
  pelvis: V3; chest: V3; skull: V3;
  /** Skull axes: nose direction, crown direction. */
  forward: V3; crown: V3;
  /** Left then right, all of these. */
  shoulders: V3[]; elbows: V3[]; hands: V3[];
  hips: V3[]; knees: V3[]; feet: V3[];
  /** Middle of the laptop's hinge. */
  laptop: V3;
  /** 0 open, 1 closed, 2 screwed up. */
  eyes: number;
  /** 0 smile, 1 round, 2 sad. */
  mouth: number;
  /** How far the tip of a floppy hat swings. */
  sway: number;
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Two equal bones from a to b, bending toward `pole`. Pulls b in when it is out of reach. */
function reach(a: V3, b: V3, bone: number, pole: V3): { mid: V3; end: V3 } {
  let d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
  if (d > bone * 1.98) { b = mix3(a, b, (bone * 1.98) / d); d = bone * 1.98; }
  const n: V3 = [(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d];
  // Only the part of the pole that is square to the limb bends it.
  const along = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2];
  const side: V3 = [pole[0] - n[0] * along, pole[1] - n[1] * along, pole[2] - n[2] * along], l = Math.hypot(...side) || 1;
  const out = Math.sqrt(Math.max(0, bone * bone - (d * d) / 4)) / l;
  return { mid: add(mix3(a, b, 0.5), [side[0] * out, side[1] * out, side[2] * out]), end: b };
}

export function solve(p: CrewPose): Skeleton {
  const { t, walk, sit, type, laptop, mug, warm, ask, upset } = p, TAU = Math.PI * 2;
  const breathe = Math.sin(t * 2.2) * 0.4, still = 1 - walk, step = p.gait / 2;
  const beat = Math.sin(p.phase * TAU), busy = Math.max(type, laptop);

  // Feet: planted for half the cycle, lifted for the other half.
  const feet: V3[] = [0, 1].map((i) => {
    const s = i ? -1 : 1, u = (((p.phase + i * 0.5) % 1) + 1) % 1, swing = u > 0.5;
    const z = swing ? -step / 2 + (u - 0.5) * 2 * step : step / 2 - u * 2 * step;
    const y = swing ? Math.sin((u - 0.5) * TAU) * 5.5 : 0;
    const walking: V3 = [s * mix(6.2, 4.6, walk), y * walk, z * walk];
    // On a seat they dangle, and swing a little.
    return mix3(walking, [s * 6.4, 4 + Math.sin(t * 1.6 + i * 2) * 0.5, 13 + Math.sin(t * 1.6 + i * 2) * 1.1 * (1 - busy)], sit);
  });

  // The body rides over whichever foot is down, dips as they pass and leans into the walk.
  const dip = Math.cos(p.phase * TAU * 2) * 1.3 * walk, shift = -beat * 1.1 * walk + Math.sin(t * 0.8) * 0.7 * still * (1 - sit);
  const pelvis: V3 = [shift, 17 - dip - sit * 1.5, 0];
  const slump = upset * 1.6 + laptop * 0.8;
  const chest: V3 = [shift * 0.6, 27.5 - dip - sit * 1.5 + breathe - slump * 0.5, walk * 2.2 + type * 2 + laptop * 1.4 + upset];
  const skull: V3 = [shift * 0.35, 47.5 - dip * 1.25 - sit * 1.5 + breathe * 1.3 - slump, walk * 3.4 + type * 2.6 + laptop * 2.4 + upset * 1.6 + 0.6];

  // Hands. Each job is a target, laid over the last by its weight.
  const wave = p.calm ? 0 : Math.sin(t * 8), sip = Math.max(0, Math.sin(t * 0.7)) ** 6;
  const lap: V3 = mix3([0, 23, 16], [0, 19.5, 15.5], sit);
  const shoulders: V3[] = [], elbows: V3[] = [], hands: V3[] = [];
  [1, -1].forEach((s, i) => {
    const tap = Math.sin(t * 19 + i * 1.7);
    let hand: V3 = [s * 15, 15.5 + breathe * 0.6 + Math.abs(beat) * 1.6 * walk, 2.5 - s * beat * 9 * walk];
    hand = mix3(hand, [s * 7.5, 19, 11.5], sit);
    hand = mix3(hand, [s * 9.5, 29.5 + tap * 1.5, 18 + tap * 0.4], type);
    hand = mix3(hand, [s * 7.5, lap[1] + 2.6 + tap * 0.9, lap[2] - 3], laptop);
    hand = mix3(hand, [s * 9, 28 + Math.sin(t * 2 + i) * 0.8, 17], warm);
    if (s > 0) hand = mix3(hand, [mix(10.5, 5, sip), 27 + sip * 7, 15.5], mug);
    if (s > 0) hand = mix3(hand, [25 + wave * 2.8, 44.5 - Math.abs(wave) * 1.2, 7], ask);
    hand = mix3(hand, [s * 19.6, 42 + (p.calm ? 0 : Math.sin(t * 17) * 0.5), 8.5], upset);
    const shoulder = add(chest, [s * 9.6, 3.4 + ask * (s > 0 ? 1.4 : 0), 0]);
    const arm = reach(shoulder, hand, 10.6, [s, -0.55, -0.6]);
    shoulders.push(shoulder); elbows.push(arm.mid); hands.push(arm.end);
  });

  const hips: V3[] = [], knees: V3[] = [];
  feet.forEach((foot, i) => {
    const s = i ? -1 : 1, hip = add(pelvis, [s * 5.4, -3.5, sit * 2]), ankle = add(foot, [0, 4.5, 0]);
    const d = Math.hypot(ankle[0] - hip[0], ankle[1] - hip[1], ankle[2] - hip[2]);
    hips.push(hip); knees.push(reach(hip, ankle, mix(d / 2 + 0.25, 9.2, sit), [s * 0.12, 0.5 * sit, 1]).mid);
  });

  // A slow look round, unless there is something to look at.
  const free = still * (1 - busy) * (1 - ask) * (1 - upset);
  const yaw = p.look + Math.sin(t * 0.7) * 0.32 * free + (p.calm ? 0 : Math.sin(t * 3.1) * 0.16 * upset);
  const pitch = -0.05 - laptop * 0.24 - upset * 0.2 + ask * 0.07 - type * 0.06 + sip * mug * 0.16;
  const tilt = ask * (p.calm ? 0.12 : Math.sin(t * 2) * 0.16) + beat * 0.04 * walk + Math.sin(t * 0.7 + 1) * 0.05 * free;
  const forward: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const up: V3 = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
  const crown = mix3(up, [Math.cos(yaw), 0, -Math.sin(yaw)], Math.sin(tilt)), l = Math.hypot(...crown);

  return {
    pelvis, chest, skull, forward, crown: [crown[0] / l, crown[1] / l, crown[2] / l],
    shoulders, elbows, hands, hips, knees, feet, laptop: lap,
    eyes: upset > 0.5 ? 2 : (t + 0.4) % 3.7 < 0.13 || sip * mug > 0.6 ? 1 : 0,
    mouth: upset > 0.5 ? 2 : ask > 0.5 ? 1 : 0,
    sway: beat * 3.4 * walk + Math.sin(t * 2) * still,
  };
}
