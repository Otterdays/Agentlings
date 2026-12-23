import { oval, path, type C } from '../../draw';
import { solidModel, type Frame } from '../solid';
import { PARTS } from './parts.glsl';
import type { CatPose } from './pose';
import { solve } from './skeleton';

export { newFrame, type Frame } from '../solid';

/** Room units per model unit. A cat is a small thing beside the crew. */
export const CAT_SIZE = 0.78;

const render = solidModel('Cat v2', PARTS, 'cat');

/** Draw the solid cat with its paws at 0,0. `scale` is screen pixels per room unit. */
export function drawCatV2(c: C, p: CatPose, scale: number, frame: Frame, maxSize = 320) {
  c.save(); c.scale(CAT_SIZE, CAT_SIZE);
  const ok = render(c, p.t, scale * CAT_SIZE, frame, maxSize, (gl, u) => {
    const s = solve(p);
    gl.uniform1f(u('uYaw'), p.yaw); gl.uniform1f(u('uEar'), s.ear); gl.uniform1f(u('uEyes'), s.eyes);
    gl.uniform1f(u('uTongue'), s.tongue); gl.uniform1f(u('uXmas'), p.christmas ? 1 : 0); gl.uniform1f(u('uYarn'), p.play);
    gl.uniform3fv(u('uChest'), s.chest); gl.uniform3fv(u('uRump'), s.rump); gl.uniform3fv(u('uBall'), s.ball);
    gl.uniform3fv(u('uHip'), s.hips.flat()); gl.uniform3fv(u('uKnee'), s.knees.flat()); gl.uniform3fv(u('uFoot'), s.feet.flat());
    gl.uniform3fv(u('uSkull'), s.skull); gl.uniform3fv(u('uForward'), s.forward); gl.uniform3fv(u('uCrown'), s.crown);
    gl.uniform3fv(u('uTail'), s.tail.flat());
  });
  if (!ok) simpleCat(c);
  c.restore();
}

/** Something simpler for a machine without WebGL, never a hole. */
function simpleCat(c: C) {
  oval(c, 0, -15, 18, 14, '#e39a4f');
  path(c, 'M-12 -34L-10 -51L-2 -42L5 -42L13 -51L15 -34Z', '#e39a4f', 2.2);
  oval(c, 2, -32, 14, 12, '#e39a4f');
  oval(c, -3, -33, 1.8, 2.6, '#2b1a14', 0); oval(c, 8, -33, 1.8, 2.6, '#2b1a14', 0);
}
