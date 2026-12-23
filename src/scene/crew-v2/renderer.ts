import type { AgentLook } from '../../core/types';
import type { C } from '../draw';
import { solidModel, type Frame } from '../critters/solid';
import { PARTS } from './parts.glsl';
import { CUTS, HAT_COLOURS, HATS, type CrewPose } from './pose';
import { solve } from './skeleton';

export { newFrame, type Frame } from '../critters/solid';

const render = solidModel('Crew v2', PARTS, 'crew');
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * Draw one solid crew member with their boots at 0,0. `scale` is screen pixels per room unit.
 * Returns false when WebGL is missing, so the caller can draw the flat one.
 */
export function drawCrewV2(c: C, look: AgentLook, p: CrewPose, scale: number, frame: Frame, maxSize = 400): boolean {
  return render(c, p.t, scale, frame, maxSize, (gl, u) => {
    const s = solve(p), one = (n: string, v: number) => gl.uniform1f(u(n), v), three = (n: string, v: number[]) => gl.uniform3fv(u(n), v);
    // The model faces the viewer. A heading of 0 faces right.
    one('uYaw', p.yaw - Math.PI / 2);
    three('uSkin', rgb(look.skin)); three('uHair', rgb(look.hair)); three('uShirt', rgb(look.shirt)); three('uAccent', rgb(look.accent));
    three('uHatColour', rgb(look.hatColour ?? HAT_COLOURS[look.hat]));
    one('uHat', HATS.indexOf(look.hat)); one('uCut', CUTS.indexOf(look.cut ?? 'short'));
    one('uEyes', s.eyes); one('uMouth', s.mouth); one('uSway', s.sway); one('uXmas', p.christmas ? 1 : 0);
    one('uLaptop', p.laptop > 0.5 ? 1 : 0); one('uMug', p.mug > 0.5 ? 1 : 0);
    three('uPelvis', s.pelvis); three('uChest', s.chest); three('uSkull', s.skull); three('uForward', s.forward); three('uCrown', s.crown); three('uLap', s.laptop);
    three('uShoulder', s.shoulders.flat()); three('uElbow', s.elbows.flat()); three('uHand', s.hands.flat());
    three('uHip', s.hips.flat()); three('uKnee', s.knees.flat()); three('uFoot', s.feet.flat());
  });
}
