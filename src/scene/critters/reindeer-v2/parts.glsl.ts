/**
 * The solid reindeer, one function per part. Each returns vec4(distance, colour)
 * for a point, and `blend` melts neighbours together the way hide does. Edit or
 * remove any part on its own. Joints come from skeleton.ts.
 */
export const PARTS = /* glsl */ `
uniform float uHeight, uTail, uEar, uBlink, uXmas;
uniform vec3 uHip[4], uKnee[4], uFoot[4], uNeck, uSkull, uForward, uCrown;

const vec3 COAT = vec3(.69, .46, .285), DEEP = vec3(.50, .31, .19), CREAM = vec3(.96, .885, .765);
const vec3 HOOF = vec3(.25, .17, .15), BONE = vec3(.90, .77, .56), INK = vec3(.168, .10, .078);

// ---- Shapes ----
float ball(vec3 p, vec3 c, vec3 r) { p -= c; float k = length(p / r); return k * (k - 1.) / max(length(p / (r * r)), 1e-4); }
float bone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a, pa = p - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2;
  float y = dot(pa, ba), z = y - l2; vec3 q = pa * l2 - ba * y; float x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
vec4 blend(vec4 a, vec4 b, float k) { float h = clamp(.5 + .5 * (b.x - a.x) / k, 0., 1.); return vec4(mix(b.x, a.x, h) - k * h * (1. - h), mix(b.yzw, a.yzw, h)); }
vec4 join(vec4 a, vec4 b) { return a.x < b.x ? a : b; }

// ---- Body ----
float barrel(vec3 p) {
  float chest = ball(p, vec3(9., uHeight, 0.), vec3(14., 13.5, 10.8)), rump = ball(p, vec3(-13., uHeight + .5, 0.), vec3(13., 12., 10.6));
  float h = clamp(.5 + .5 * (rump - chest) / 12., 0., 1.); return mix(rump, chest, h) - 12. * h * (1. - h);
}
vec4 body(vec3 p) {
  float y = p.y - uHeight, d = barrel(p);
  if (d > 3.) return vec4(d, COAT); // Markings only matter near the skin.
  vec3 c = mix(CREAM, COAT, smoothstep(-8.5, -5., y + .6 * sin(p.x * .9)));
  c = mix(c, DEEP, .45 * smoothstep(7., 12., y));
  // Dapples: one per cell, each nudged, sized or skipped by chance, and different on each side.
  vec2 cell = vec2(p.x, y) / 5.2, id = floor(cell);
  vec3 luck = fract(sin(vec3(dot(id, vec2(12.99, 78.23)), dot(id, vec2(39.35, 11.14)), dot(id, vec2(73.16, 52.24))) + (p.z > 0. ? 1.7 : 5.3)) * 4375.85);
  vec2 spot = id + .5 + (luck.xy - .5) * .5; float size = .13 + .12 * luck.z;
  if (luck.z > .22 && spot.x < .9 && spot.y > -.5 && spot.y < 1.9) c = mix(CREAM, c, smoothstep(size - .03, size + .05, length(cell - spot)));
  // Pale rump round the tail.
  c = mix(CREAM, c, smoothstep(4.5, 7.5, length((p - vec3(-26., uHeight - .5, 0.)) * vec3(1., .75, 1.))));
  return vec4(d, c);
}
// A perky tuft, held up so it reads as a tail from behind too. Brown in front, cream behind.
vec4 tail(vec3 p) {
  vec3 root = vec3(-23.5, uHeight + 4.5, 0.), mid = root + vec3(-4., 4., uTail * 2.), tip = mid + vec3(-1., 6., uTail * 3.);
  float d = min(bone(p, root, mid, 2.6, 3.5), bone(p, mid, tip, 3.5, 1.1));
  return vec4(d, mix(CREAM, COAT, smoothstep(-27.5, -25.5, p.x)));
}
vec4 neck(vec3 p) { return vec4(bone(p, uNeck, uSkull, 8.6, 6.), COAT); }
vec4 ruff(vec3 p) {
  vec3 along = normalize(uSkull - uNeck), front = normalize(vec3(along.y, -along.x, 0.));
  return vec4(bone(p, uNeck + front * 6.6 - along * 2., uSkull + front * 3.6 - along * 5., 6.2, 4.), CREAM);
}
vec4 leg(vec3 p, vec3 hip, vec3 knee, vec3 foot, bool hind) {
  float d = bone(p, hip, knee, hind ? 8.2 : 5.6, hind ? 3.1 : 3.);
  d = min(d, bone(p, knee, foot, hind ? 3.1 : 3., 2.4));
  return vec4(d, mix(CREAM, COAT, smoothstep(5., 7.5, length(p - foot))));
}
vec4 hoof(vec3 p, vec3 foot) { return vec4(ball(p, foot + vec3(.8, -.3, 0.), vec3(3.7, 2.7, 3.1)), HOOF); }

// ---- Head. q is skull space: x nose, y crown, z ear. Mirrored, so z is never negative. ----
vec4 skull(vec3 q) {
  vec4 h = vec4(ball(q, vec3(1.5, 1., 0.), vec3(8.8, 8., 7.4)), COAT);
  h = blend(h, vec4(ball(q, vec3(3., -2.2, 4.), vec3(5., 4.4, 3.8)), mix(COAT, vec3(.91, .52, .42), .4)), 3.);
  return blend(h, vec4(bone(q, vec3(6., -1.5, 0.), vec3(14.5, -2.6, 0.), 5.6, 4.1), CREAM), 3.5);
}
vec4 eye(vec3 q) {
  vec3 at = vec3(6.2, 2.4, 6.1);
  if (uBlink > .5) return vec4(bone(q, at + vec3(-2., -.3, .5), at + vec3(2., -.3, 0.), .7, .7), INK);
  vec4 e = vec4(ball(q, at, vec3(2.4, 3.2, 1.9)), INK);
  return join(e, vec4(length(q - at - vec3(.8, 1.1, 1.35)) - .75, vec3(1.)));
}
vec4 nose(vec3 q) { float r = mix(2.7, 3.7, uXmas); return vec4(ball(q, vec3(17.6, -.6, 0.), vec3(r, r * .9, r)), mix(vec3(.30, .19, .17), vec3(.90, .16, .17), uXmas)); }
vec4 ear(vec3 q) {
  vec3 root = vec3(-2.5, 5.2, 5.2), tip = root + vec3(-7.5 + uEar * 3., 4.5 + uEar * 2., 9.5), m = (root + tip) * .5, ax = normalize(tip - root);
  vec3 r = q - m; float a = dot(r, ax); r -= ax * a; float wide = dot(r, normalize(cross(ax, vec3(1., 0., 0.))));
  float flatD = sqrt(wide * wide + pow(r.x * 1.8, 2.)), d = (length(vec2(a / 7.6, flatD / 3.6)) - 1.) * 3.;
  return vec4(d, mix(vec3(.93, .70, .63), COAT, smoothstep(1., 1.7, abs(wide) + max(0., -r.x) * 3. + max(0., abs(a) - 3.5))));
}
vec4 antler(vec3 q) {
  vec3 a = vec3(-1.5, 7., 2.8), b = vec3(-7., 15., 7.5), c = vec3(-7., 24., 11.5), e = vec3(-1., 32., 11.);
  float d = bone(q, a, b, 2.4, 2.1);
  d = min(d, min(bone(q, b, c, 2.1, 1.8), bone(q, c, e, 1.8, 1.3)));
  d = min(d, min(bone(q, vec3(-3., 9.5, 4.), vec3(5., 15.5, 5.), 1.9, 1.3), bone(q, b, vec3(-13., 21., 8.5), 1.8, 1.2)));
  d = min(d, bone(q, c, vec3(-13., 31., 13.), 1.7, 1.2));
  return vec4(d, mix(DEEP, BONE, smoothstep(7., 12., q.y)));
}

// ---- Christmas ----
vec4 blanket(vec3 p) {
  float y = p.y - uHeight, d = max(barrel(p) - 1.1, max(abs(p.x + 4.) - 9.5, -3. - y));
  vec3 c = y < .4 || abs(abs(p.x + 4.) - 8.4) < .9 ? vec3(.97, .91, .78) : vec3(.80, .235, .22);
  vec2 s = vec2(p.x + 4., y - 4.9); float an = abs(mod(atan(s.x, s.y) + .6283, 1.2566) - .6283); // Five points, mirrored.
  vec2 k = length(s) * vec2(cos(an), sin(an));
  if (k.x + k.y * 1.376 < 4.6) c = vec3(.96, .76, .30);
  return vec4(d, c);
}
vec4 collar(vec3 p) {
  vec3 along = normalize(uSkull - uNeck), front = normalize(vec3(along.y, -along.x, 0.)), m = uNeck + along * 9.5 + front * 1.6, r = p - m;
  float a = dot(r, along); vec3 across = r - along * a;
  vec4 band = vec4(length(vec2(length(across * vec3(1., 1., 1.08)) - 9., max(0., abs(a) - 1.2))) - 1.1, vec3(.22, .53, .35));
  return join(band, vec4(length(p - m - front * 10.8 + along * 2.5) - 2.9, vec3(.96, .76, .30)));
}

// ---- Assembly ----
vec4 deer(vec3 p) {
  vec4 d = blend(body(p), neck(p), 7.);
  d = blend(d, ruff(p), 3.);
  d = blend(d, tail(p), 2.);
  // Above the hips no leg can be nearest, so skip all four.
  if (p.y < uHeight + 7.) for (int i = 0; i < 4; i++) { d = blend(d, leg(p, uHip[i], uKnee[i], uFoot[i], i > 1), 3.2); d = join(d, hoof(p, uFoot[i])); }
  vec3 r = p - uSkull, side = cross(uForward, uCrown);
  float far = length(r - uCrown * 14.) - 33.;
  if (far < 3.) {
    vec3 q = vec3(dot(r, uForward), dot(r, uCrown), abs(dot(r, side)));
    d = blend(d, skull(q), 4.);
    d = blend(d, ear(q), 1.2);
    d = join(d, eye(q)); d = join(d, nose(q)); d = join(d, antler(q));
  } else d.x = min(d.x, far);
  if (uXmas > .5) { d = join(d, blanket(p)); d = join(d, collar(p)); }
  return d;
}
`;
