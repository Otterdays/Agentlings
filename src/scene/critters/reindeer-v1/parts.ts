import { box, INK, oval, path, type C } from '../../draw';

/**
 * Reindeer parts. Each is drawn on its own with its joint at 0,0, facing right.
 * rig.ts places and rotates them, so any part can be restyled or swapped alone.
 */
const COAT = '#a9744a', SHADE = '#875636', CREAM = '#f1dfc2', HOOF = '#4a3028', ANTLER = '#e0bd8a';

/** Joint: hip or shoulder. Hangs down 25. */
export function leg(c: C, far: boolean) {
  box(c, -4, -5, 8, 27, 4, far ? SHADE : COAT, 2.2);
  box(c, -4.5, 12, 9, 6, 2, far ? '#cdb896' : CREAM, 0);
  box(c, -5, 18, 10, 7, 2.5, HOOF, 2.2);
}

/** Lying down. Joint: shoulder, 9 above the snow. The foreleg lies flat, hoof forward. */
export function foldedForeleg(c: C, far: boolean) {
  box(c, -8, 0, 30, 9, 4.5, far ? SHADE : COAT, 2.2);
  box(c, 11, 1.1, 5, 6.8, 1, far ? '#cdb896' : CREAM, 0);
  box(c, 16, -0.5, 8, 9.5, 3, HOOF, 2.2);
}

/** Lying down. Joint: hip, 13 above the snow. A round haunch with the hoof tucked forward under it. */
export function foldedHindLeg(c: C) {
  box(c, -6, 5, 26, 8, 4, COAT, 2.2);
  box(c, 9, 6.1, 5, 5.8, 1, CREAM, 0);
  box(c, 14, 4, 8, 9, 3, HOOF, 2.2);
  oval(c, -2, 0, 13, 11.5, COAT, 2.2);
}

/** Joint: middle of the barrel. */
export function body(c: C) {
  oval(c, 0, 0, 29, 17, COAT);
  c.save(); c.beginPath(); c.ellipse(0, 0, 27.6, 15.6, 0, 0, Math.PI * 2); c.clip();
  oval(c, 2, 16, 27, 10, CREAM, 0);
  for (const [x, y] of [[-16, -8], [-9, -11], [-19, -1], [-8, -4]]) oval(c, x, y, 2.2, 1.8, 'rgba(255,240,214,.75)', 0);
  c.restore();
}

/** Joint: rump. */
export function tail(c: C) {
  path(c, 'M2 3Q-6 4 -9 -5Q-3 -10 3 -4Z', CREAM, 2.2);
}

/** Joint: chest. Reaches up to the skull at 11,-23. */
export function neck(c: C) {
  path(c, 'M-11 4Q-5 -13 2 -24L17 -18Q14 -5 10 9Q-1 14 -11 4Z', COAT);
  path(c, 'M12 -13Q15 1 9 11Q2 14 -1 10Q7 3 7 -9Z', CREAM, 0);
}

/** Joint: chest, fixed to the body. Hides the seam where the neck meets it. */
export function shoulder(c: C) {
  oval(c, 0, 0, 8.5, 8, COAT, 0);
}

/** Joint: where the skull meets the neck. */
export function head(c: C, blink: boolean) {
  path(c, 'M-11 -3Q-11 -15 2 -15Q11 -15 15 -7Q25 -6 25 1Q25 8 14 8Q-10 11 -11 -3Z', COAT);
  path(c, 'M14 -5Q24 -5 24 1Q24 7 14 7Q9 1 14 -5Z', CREAM, 0);
  c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 1.8;
  c.beginPath(); c.arc(17, 2.5, 3.2, 0.5, 2.2); c.stroke();
  if (blink) { c.lineWidth = 2.2; c.beginPath(); c.moveTo(3, -4); c.lineTo(9, -4); c.stroke(); }
  else { oval(c, 6, -4.5, 2.8, 3.6, INK, 0); oval(c, 7, -6, 1.1, 1.1, '#fff', 0); }
  oval(c, 4, 2.5, 3.4, 2, 'rgba(232,96,84,.35)', 0);
}

/** Joint: end of the muzzle. Red and shiny at Christmas. */
export function nose(c: C, red: boolean) {
  oval(c, 0, 0, red ? 5 : 3.8, red ? 4.6 : 3.2, red ? '#e23b3b' : '#5a3a30', 2);
  oval(c, -1.2, -1.5, 1.3, 1, 'rgba(255,255,255,.85)', 0);
}

/** Joint: base of the ear. */
export function ear(c: C) {
  path(c, 'M2 2Q-3 -8 -14 -7Q-12 3 -2 5Z', COAT, 2.2);
  path(c, 'M-1 1Q-5 -4 -10 -4.5Q-8 1 -2 2.5Z', '#e8b7a0', 0);
}

/** Joint: base of the antler on the skull. */
export function antler(c: C, far: boolean) {
  for (const [colour, width] of [[INK, 7.5], [far ? '#bd9763' : ANTLER, 3.4]] as const) {
    c.strokeStyle = colour; c.lineWidth = width; c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(0, 0); c.bezierCurveTo(-3, -10, -15, -14, -13, -31);
    c.moveTo(-3, -8); c.quadraticCurveTo(5, -11, 6, -18);
    c.moveTo(-10, -16); c.quadraticCurveTo(-3, -20, -3, -28);
    c.moveTo(-11, -17); c.quadraticCurveTo(-19, -18, -22, -25);
    c.stroke();
  }
}

/** Joint: middle of the barrel. Christmas only. */
export function blanket(c: C) {
  path(c, 'M-13 -16Q0 -20 12 -16L14 5Q0 10 -15 5Z', '#c8403a', 2.2);
  path(c, 'M-14.5 0Q0 5 13.5 0L14 5Q0 10 -15 5Z', '#f7e7c4', 1.5);
  path(c, 'M0 -13L2 -8L7 -8L3 -5L4.500 0L0 -3L-4.500 0L-3 -5L-7 -8L-2 -8Z', '#f2c14e', 0);
}

/** Joint: chest, same as the neck. Christmas only. */
export function collar(c: C, sway: number) {
  path(c, 'M-5 -9L14 -2L12 4L-8 -3Z', '#3f8a5a', 2.2);
  c.save(); c.translate(9, 3); c.rotate(sway); oval(c, 0, 4, 4.6, 4.6, '#f2c14e', 2); oval(c, 0, 6, 1.2, 1.2, INK, 0); c.restore();
}
