import { SHAPES } from '../solid';

/**
 * The solid cat, one function per part. Each returns vec4(distance, colour) for a
 * point. Edit or remove any part on its own. Joints come from skeleton.ts.
 */
export const PARTS = /* glsl */ `
${SHAPES}
uniform float uEar, uEyes, uTongue, uXmas, uYarn;
uniform vec3 uChest, uRump, uHip[4], uKnee[4], uFoot[4], uSkull, uForward, uCrown, uTail[4], uBall;

// Ginger tabby.
const vec3 COAT = vec3(.89, .60, .31), STRIPE = vec3(.70, .40, .18), CREAM = vec3(.98, .92, .81);
const vec3 PINK = vec3(.92, .55, .52), RED = vec3(.785, .25, .23), BRASS = vec3(.95, .76, .31);

// ---- Body ----
vec4 body(vec3 p) {
  float chest = ball(p, uChest, vec3(10.5, 10.8, 9.6)), rump = ball(p, uRump, vec3(11.5, 11., 10.4));
  float waist = bone(p, uChest, uRump, 9., 9.);
  float d = blend(blend(vec4(chest, COAT), vec4(rump, COAT), 7.), vec4(waist, COAT), 4.).x;
  if (d > 3.) return vec4(d, COAT);
  // Measured along the spine, so the markings ride with it through every pose.
  vec3 axis = uChest - uRump; float len = max(length(axis), 1.); axis /= len;
  float along = dot(p - uRump, axis);
  vec3 off = p - uRump - axis * along; float above = off.y;
  vec3 c = COAT;
  float band = abs(fract((along + abs(off.z) * .35) / 7.) - .5);
  c = mix(c, STRIPE, smoothstep(.22, .14, band) * smoothstep(1., 4.5, above));
  c = mix(c, CREAM, smoothstep(-4., -6.5, above));
  // Bib.
  c = mix(CREAM, c, smoothstep(6., 8.5, length((p - uChest - vec3(9., -3., 0.)) * vec3(1., .8, .9))));
  return vec4(d, c);
}
vec4 tail(vec3 p) {
  float best = 1e3, at = 0.;
  for (int i = 0; i < 3; i++) {
    float r = 4.1 - float(i) * .25, d = bone(p, uTail[i], uTail[i + 1], r, r - .25);
    if (d < best) { vec3 ab = uTail[i + 1] - uTail[i]; best = d; at = float(i) + clamp(dot(p - uTail[i], ab) / dot(ab, ab), 0., 1.); }
  }
  // Rings, and a cream tip.
  vec3 c = mix(COAT, STRIPE, smoothstep(.2, .1, abs(fract(at * 1.6) - .5)));
  return vec4(best, mix(c, CREAM, smoothstep(2.5, 2.65, at)));
}
vec4 leg(vec3 p, vec3 hip, vec3 knee, vec3 foot, bool hind) {
  float d = bone(p, hip, knee, hind ? 6.4 : 4.3, 2.9);
  d = min(d, bone(p, knee, foot, 2.9, 2.6));
  return vec4(d, mix(CREAM, COAT, smoothstep(5., 6.2, length(p - foot))));
}
vec4 paw(vec3 p, vec3 foot) { return vec4(ball(p, foot + vec3(1.2, -.1, 0.), vec3(4.2, 2.7, 3.4)), CREAM); }

// ---- Head. q is skull space: x nose, y crown, z ear. Mirrored, so z is never negative. ----
vec4 skull(vec3 q) {
  vec4 h = vec4(ball(q, vec3(0., .5, 0.), vec3(11., 10.4, 12.)), COAT);
  h = blend(h, vec4(ball(q, vec3(2., -3.5, 6.), vec3(7.4, 5.6, 7.2)), COAT), 3.);
  // Forehead stripes.
  float brow = min(abs(q.z), abs(q.z - 4.6));
  h.yzw = mix(h.yzw, STRIPE, smoothstep(1.5, .9, brow) * smoothstep(5.2, 6.8, q.y) * step(-3., q.x));
  return h;
}
vec4 muzzle(vec3 q) { return vec4(ball(q, vec3(8.6, -4.2, 2.4), vec3(4.4, 3.5, 4.2)), CREAM); }
vec4 eye(vec3 q) {
  vec3 at = vec3(9., .9, 5.6);
  if (uEyes > 1.5) return vec4(min(bone(q, at + vec3(.9, -.9, -2.4), at + vec3(1.3, 1., 0.), .65, .65), bone(q, at + vec3(1.3, 1., 0.), at + vec3(.1, -.9, 2.4), .65, .65)), INK);
  if (uEyes > .5) return vec4(min(bone(q, at + vec3(1., .2, -2.4), at + vec3(1.3, -.9, 0.), .65, .65), bone(q, at + vec3(1.3, -.9, 0.), at + vec3(.2, .2, 2.4), .65, .65)), INK);
  vec4 e = vec4(ball(q, at, vec3(2.2, 3.5, 2.8)), INK);
  return join(e, vec4(length(q - at - vec3(1.9, 1.3, .7)) - .95, vec3(1.)));
}
vec4 nose(vec3 q) { return vec4(ball(q, vec3(12.9, -2.6, 0.), vec3(1.4, 1.2, 1.9)), mix(PINK, RED, uXmas)); }
vec4 tongue(vec3 q) { return vec4(ball(q, vec3(11.6, -7., 0.), vec3(2.6, 1.5, 1.9)), PINK); }
vec4 whiskers(vec3 q) {
  float d = min(bone(q, vec3(10., -3.6, 6.), vec3(8.5, -2.4, 16.), .35, .1), bone(q, vec3(10., -5., 6.), vec3(8.5, -6., 15.5), .35, .1));
  return vec4(d, CREAM);
}
vec4 ear(vec3 q) {
  vec3 root = vec3(-1., 6.5, 6.5), tip = vec3(-1.5 - uEar * 2., 17.5 - uEar, 10.5 + uEar);
  vec3 s = q; s.x = (s.x + 1.) * 1.7 - 1.;
  float d = bone(s, root, tip, 5., .9) * .7;
  float inside = smoothstep(.4, 1.4, q.x) * smoothstep(3., 1.8, length((q - mix(root, tip, .48)).yz * vec2(.6, 1.)));
  return vec4(d, mix(COAT, PINK, inside));
}

// ---- Toy ----
vec4 yarn(vec3 p) {
  vec3 q = p - uBall; float r = length(q) - 5.4 * uYarn;
  if (r > 2.) return vec4(r, RED);
  float wound = sin(q.x * 1.9 + q.y * 1.1) * step(0., q.y + q.z) + sin(q.y * 1.9 - q.z * 1.2) * step(q.y + q.z, 0.);
  vec4 b = vec4(r, mix(RED, RED * 1.28, smoothstep(.2, .7, wound)));
  return join(b, vec4(bone(p, uBall + vec3(-2., -4.8, 1.), uBall + vec3(-13., -4.8, 5.), .8, .8), RED));
}

// ---- Christmas ----
vec4 collar(vec3 p) {
  vec3 to = uSkull - uChest; vec3 along = normalize(to), m = mix(uChest, uSkull, .56), r = p - m;
  float a = dot(r, along); vec3 across = r - along * a;
  vec4 band = vec4(length(vec2(length(across) - 8., max(0., abs(a) - 1.))) - 1.15, vec3(.22, .53, .35));
  vec3 front = normalize(uForward - along * dot(uForward, along));
  return join(band, vec4(length(p - m - front * 9.4 + along * 1.6) - 2.5, BRASS));
}
// A nightcap worn between the ears, flopping back.
vec4 hat(vec3 q) {
  vec3 a = vec3(0., 9.5, 0.), b = vec3(-2., 17.5, 0.), c = vec3(-10., 18.5, 0.);
  vec4 h = vec4(min(bone(q, a, b, 5.4, 3.), bone(q, b, c, 3., 1.2)), RED);
  h = join(h, vec4(length(vec2(length((q - a).xz) - 5.2, q.y - a.y)) - 1.5, CREAM));
  return join(h, vec4(length(q - c) - 2.5, CREAM));
}

// ---- Assembly ----
vec4 head(vec3 p) {
  vec3 r = p - uSkull, side = cross(uForward, uCrown);
  float far = length(r) - 27.;
  if (far > 3.) return vec4(far, COAT);
  vec3 w = vec3(dot(r, uForward), dot(r, uCrown), dot(r, side)), q = vec3(w.xy, abs(w.z));
  vec4 d = blend(skull(q), muzzle(q), 1.6);
  if (near(q, vec3(-1.5, 11.8, 8.5), 13., (d.x + 1.4) / .7)) d = blend(d, ear(q), 1.4);
  if (near(q, vec3(9.6, .8, 5.6), 7., d.x * 1.3)) d = join(d, eye(q));
  if (near(q, vec3(12.9, -2.6, 0.), 4., d.x * 1.3)) d = join(d, nose(q));
  if (near(q, vec3(9.3, -4.3, 11.), 7., d.x)) d = join(d, whiskers(q));
  if (uTongue > .5) d = join(d, tongue(w));
  if (uXmas > .5) d = join(d, hat(w));
  return d;
}
vec4 cat(vec3 p) {
  float away = length(p - vec3(2., 24., 0.)) - 52.;
  if (away > 3.) return vec4(away, COAT);
  vec4 d = body(p);
  // Each part sits in a ball. near() skips the ones too far off to touch what is drawn here.
  for (int i = 0; i < 4; i++) {
    vec3 hip = uHip[i], knee = uKnee[i], foot = uFoot[i], mid = (hip + foot) * .5;
    if (!near(p, mid, max(distance(hip, mid), distance(knee, mid)) + 6.6, d.x + 2.4)) continue;
    d = blend(d, leg(p, hip, knee, foot, i > 1), 2.4); d = blend(d, paw(p, foot), 1.2);
  }
  vec3 bend = (uTail[0] + uTail[3]) * .5;
  if (near(p, bend, max(distance(uTail[0], bend), max(distance(uTail[1], bend), distance(uTail[2], bend))) + 4.3, d.x + 1.4)) d = blend(d, tail(p), 1.4);
  d = join(d, head(p));
  if (uXmas > .5 && near(p, mix(uChest, uSkull, .56), 13.5, d.x)) d = join(d, collar(p));
  if (uYarn > .02) d = join(d, yarn(p));
  return d;
}
`;
