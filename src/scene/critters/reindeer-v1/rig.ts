import type { C } from '../../draw';
import type { CritterPose } from '../pose';
import * as part from './parts';

/** Pin a part to its parent at x,y, turned by `turn`. Children drawn inside follow it. */
function at(c: C, x: number, y: number, turn: number, draw: () => void) {
  c.save(); c.translate(x, y); c.rotate(turn); draw(); c.restore();
}

const LEGS = [
  { x: 19, phase: Math.PI, far: true }, { x: -13, phase: 0, far: true },
  { x: 12, phase: 0, far: false }, { x: -20, phase: Math.PI, far: false },
];

/** Assemble the reindeer with its hooves at 0,0, facing right. The caller mirrors it. */
export function drawReindeer(c: C, p: CritterPose) {
  const gait = p.stride * 0.13, breathe = Math.sin(p.t * 1.8) * 0.6;
  const chew = Math.sin(p.t * 9) * 0.05 * p.graze;
  const bob = -Math.abs(Math.sin(gait)) * 2 * p.walk;

  c.save();
  c.translate(0, -38 + bob + p.rest * 19);
  // Standing legs shorten as the body sinks, so the hooves stay on the snow. Folded legs take over near the bottom.
  const lying = p.rest > 0.7, squash = 1 - p.rest * 0.76;
  const legs = (far: boolean) => LEGS.filter((l) => l.far === far).forEach((l) =>
    at(c, l.x, 13, Math.sin(gait + l.phase) * 0.5 * p.walk, () => { c.scale(1, squash); part.leg(c, far); }));
  if (lying) at(c, 18, 8, 0, () => part.foldedForeleg(c, true));
  else legs(true);
  at(c, -27, -6, Math.sin(p.t * 3.1) ** 9 * 0.5, () => part.tail(c));
  part.body(c);
  if (lying) {
    at(c, 12, 10, 0, () => part.foldedForeleg(c, false));
    at(c, -14, 6, 0, () => part.foldedHindLeg(c));
  } else legs(false);

  const neckTurn = p.graze * 1.95 - p.look * 0.12 + p.rest * 0.12 + Math.sin(gait * 2) * 0.05 * p.walk + breathe * 0.02;
  at(c, 20, -6, neckTurn, () => {
    const headTurn = -p.graze * 0.75 - p.look * 0.1 + Math.sin(p.t * 0.9) * 0.07 * p.look + chew;
    at(c, 10, -24, headTurn, () => {
      at(c, 3, -13, 0.34, () => part.antler(c, true));
    });
    part.neck(c);
    if (p.christmas) part.collar(c, Math.sin(gait * 2) * 0.4 * p.walk - neckTurn);
    at(c, 10, -24, headTurn, () => {
      part.head(c, p.t % 4.3 < 0.14 || p.rest > 0.9);
      at(c, 24, -2, 0, () => part.nose(c, p.christmas));
      at(c, -1, -13, 0, () => part.antler(c, false));
      at(c, -7, -9, Math.sin(p.t * 2.3) ** 15 * 0.6, () => part.ear(c));
    });
  });
  at(c, 17, 2, 0, () => part.shoulder(c));
  if (p.christmas) at(c, -3, breathe, 0, () => part.blanket(c));
  c.restore();
}
