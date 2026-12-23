import type { C } from '../../draw';
import type { CritterPose } from '../pose';
import { solidModel, type Frame } from '../solid';
import { PARTS } from './parts.glsl';
import { solve } from './skeleton';

export { newFrame, type Frame } from '../solid';

const render = solidModel('Reindeer v2', PARTS, 'deer');

/**
 * Render the solid reindeer with its hooves at 0,0. `scale` is screen pixels per
 * room unit. Returns false when WebGL is missing, so the caller can fall back.
 */
export function drawReindeerV2(c: C, p: CritterPose, scale: number, frame: Frame, maxSize = 400): boolean {
  return render(c, p.t, scale, frame, maxSize, (gl, u) => {
    const s = solve(p);
    gl.uniform1f(u('uYaw'), p.yaw); gl.uniform1f(u('uHeight'), s.height);
    gl.uniform1f(u('uTail'), s.tail); gl.uniform1f(u('uEar'), s.ear);
    gl.uniform1f(u('uBlink'), s.blink ? 1 : 0); gl.uniform1f(u('uXmas'), p.christmas ? 1 : 0);
    gl.uniform3fv(u('uHip'), s.hips.flat()); gl.uniform3fv(u('uKnee'), s.knees.flat()); gl.uniform3fv(u('uFoot'), s.feet.flat());
    gl.uniform3fv(u('uNeck'), s.neckBase); gl.uniform3fv(u('uSkull'), s.skull);
    gl.uniform3fv(u('uForward'), s.forward); gl.uniform3fv(u('uCrown'), s.crown);
  });
}
