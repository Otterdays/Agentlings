import { SHAPES } from '../critters/solid';

/**
 * A solid crew member, one function per part. Each returns vec4(distance, colour) for
 * a point. Edit or remove any part on its own. Joints come from skeleton.ts, colours and
 * hats from the agent's look.
 */
export const PARTS = /* glsl */ `
${SHAPES}
uniform vec3 uSkin, uHair, uShirt, uAccent, uHatColour;
uniform float uHat, uCut, uEyes, uMouth, uSway, uXmas, uLaptop, uMug;
uniform vec3 uPelvis, uChest, uSkull, uForward, uCrown, uLap;
uniform vec3 uShoulder[2], uElbow[2], uHand[2], uHip[2], uKnee[2], uFoot[2];

const vec3 TROUSERS = vec3(.36, .29, .36), BOOT = vec3(.50, .31, .20), SOLE = vec3(.29, .19, .16);
const vec3 WOOL = vec3(.98, .95, .88), BRASS = vec3(.95, .76, .31), RED = vec3(.785, .25, .23), BLUSH = vec3(.91, .42, .36);

float slab(vec3 p, vec3 c, vec3 h, float r) { vec3 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }

// ---- Body ----
vec4 jumper(vec3 p) {
  float belly = ball(p, uPelvis + vec3(0., 1.8, 0.), vec3(12.6, 10.2, 10.6)), chest = ball(p, uChest, vec3(11., 9., 8.8));
  float d = blend(vec4(belly, uShirt), vec4(chest, uShirt), 8.).x;
  if (d > 3.) return vec4(d, uShirt);
  float up = p.y - uPelvis.y, turn = atan(p.x - uPelvis.x, p.z - uPelvis.z);
  // A knitted band with a zigzag, and a ribbed hem.
  float zig = abs(fract(turn * 2.4) - .5) * 4.4;
  vec3 c = mix(uShirt, uAccent, smoothstep(1.35, .95, abs(up - 4.6 - zig + 1.1)));
  c = mix(c, uShirt * .72, smoothstep(-3.6, -4.4, up));
  c = mix(c, TROUSERS, smoothstep(-6.4, -6.9, up));
  return vec4(d, c);
}
vec4 arm(vec3 p, vec3 shoulder, vec3 elbow, vec3 hand) {
  float d = min(bone(p, shoulder, elbow, 5., 4.4), bone(p, elbow, hand, 4.4, 3.9));
  return vec4(d, mix(uAccent, uShirt, smoothstep(5.2, 5.7, length(p - hand))));
}
vec4 hand(vec3 p, vec3 at, vec3 elbow) { return vec4(length(p - at - normalize(at - elbow) * 1.6) - 4., uSkin); }
vec4 leg(vec3 p, vec3 hip, vec3 knee, vec3 foot) { return vec4(min(bone(p, hip, knee, 5.4, 4.7), bone(p, knee, foot + vec3(0., 4.5, 0.), 4.7, 4.2)), TROUSERS); }
vec4 boot(vec3 p, vec3 foot) {
  float d = blend(vec4(ball(p, foot + vec3(0., 3.6, 2.), vec3(5.1, 4., 7.4)), BOOT), vec4(bone(p, foot + vec3(0., 4., -.6), foot + vec3(0., 7.6, -.6), 4.6, 4.9), BOOT), 2.).x;
  d = max(d, foot.y - p.y);
  float up = p.y - foot.y;
  return vec4(d, up < 1.7 ? SOLE : up > 8.2 ? WOOL : BOOT);
}
vec4 scarf(vec3 p) {
  vec3 at = mix(uChest, uSkull, .34), q = p - at;
  float ringD = length(vec2(length(q.xz) - 8.2, q.y * .85 - q.z * .06)) - 3.7;
  // One end hangs down the front.
  vec3 a = at + vec3(-5., -1., 9.5), b = at + vec3(-6.4 - uSway * .3, -13., 10.2);
  vec3 s = p; s.x = (s.x - a.x) * .72 + a.x;
  float tailD = bone(s, a, b, 2.9, 3.), d = min(ringD, tailD);
  if (d > 2.) return vec4(d, uAccent);
  if (tailD < ringD) return vec4(tailD, at.y - p.y > 11.2 ? uAccent * .78 : uAccent);
  return vec4(ringD, uAccent * mix(.86, 1., smoothstep(-.3, .3, sin(atan(q.x, q.z) * 11. + q.y * 1.3))));
}

// ---- Head. q is skull space: x their left, y crown, z nose. ----
/** Everything that is flat on the skin: cheeks, mouth, shut eyes and brows. */
vec3 paint(vec3 q) {
  vec2 m = vec2(abs(q.x), q.y); vec3 c = uSkin;
  c = mix(c, BLUSH, .5 * smoothstep(4.4, 2.2, length((m - vec2(11., -5.4)) * vec2(.85, 1.2))));
  if (q.z < 4.) return c;
  vec2 e = m - vec2(6.6, .4);
  if (uEyes > 1.5) { float a = min(abs(e.y - e.x * .8), abs(e.y + e.x * .8)); if (a < .95 && abs(e.x) < 2.9) c = INK; }
  else if (uEyes > .5) { if (abs(length(e - vec2(0., 1.6)) - 3.2) < .62 && e.y < .2) c = INK; }
  // Brows rise to ask, and pinch when upset.
  float brow = uMouth > 1.5 ? 6.2 - (m.x - 6.) * .45 : uMouth > .5 ? 7. - abs(m.x - 6.4) * .3 : 5.9 - abs(m.x - 6.6) * .16;
  if (abs(q.y - brow) < .68 && abs(m.x - 6.6) < 2.7) c = mix(uHair, INK, .35);
  if (uMouth > 1.5) { if (abs(length(vec2(q.x, q.y + 12.)) - 3.6) < .66 && q.y > -10.3) c = INK; }
  else if (uMouth > .5) { float o = length(vec2(q.x, (q.y + 8.6) * .82)); if (o < 2.5) c = o < 1.7 ? vec3(.62, .22, .22) : INK; }
  else if (abs(length(vec2(q.x, q.y + 5.4)) - 3.6) < .64 && q.y < -6.9) c = INK;
  return c;
}
vec4 skull(vec3 q) {
  float d = ball(q, vec3(0.), vec3(18., 16.4, 16.)); vec3 m = vec3(abs(q.x), q.yz);
  d = blend(vec4(d, uSkin), vec4(ball(m, vec3(7.5, -6., 4.4), vec3(9.4, 7.6, 9.4)), uSkin), 5.).x;
  return vec4(d, d < 2. ? paint(q) : uSkin);
}
vec4 ear(vec3 m) { return vec4(ball(m, vec3(17.6, -1.4, -.6), vec3(3.4, 4.6, 3.)), uSkin * .97); }
vec4 nose(vec3 q) { return vec4(ball(q, vec3(0., -3.3, 16.), vec3(2.2, 1.8, 1.9)), mix(uSkin, BLUSH, .42)); }
vec4 eye(vec3 q) {
  vec3 at = vec3(q.x < 0. ? -6.6 : 6.6, .4, 14.4);
  return join(vec4(ball(q, at, vec3(2.7, 3.8, 1.9)), INK), vec4(length(q - at - vec3(-.9, 1.4, 1.4)) - 1.05, vec3(1.)));
}
// Cuts: 0 short, 1 bob, 2 braids, 3 curls.
vec4 hair(vec3 q) {
  vec3 m = vec3(abs(q.x), q.yz);
  float d = ball(q, vec3(0., .9, -1.2), vec3(19.3, 17.8, 17.2));
  if (uCut > 2.5) d += .75 * sin(q.x * .85) * sin(q.y * .85 + 1.) * sin(q.z * .85);
  // The face shows through the front. Short hair stops at the nape.
  d = max(d, -ball(q, vec3(0., -5.6, 15.5), vec3(15.8, 14., 14.5)));
  if (uCut < .5) d = max(d, -9. - q.y);
  d = blend(vec4(d, uHair), vec4(ball(q, vec3(-6., 11., 10.4), vec3(9.6, 4.8, 5.4)), uHair), 3.).x;
  if (uCut > .5 && uCut < 1.5) d = blend(vec4(d, uHair), vec4(ball(m, vec3(14., -9., -2.), vec3(6.4, 10., 9.)), uHair), 5.).x;
  if (uCut > 1.5 && uCut < 2.5) {
    float s = clamp((-6. - q.y) / 22., 0., 1.), r = 4.3 - s * 1.2 + .9 * sin(q.y * 1.1);
    d = min(d, max(length(m - vec3(17.5 + s * 1.5, clamp(q.y, -27., -6.), 4. * s)) - r, -30. - q.y) * .8);
  }
  // Strands, combed round the head.
  if (d > 2.) return vec4(d, uHair);
  return vec4(d, uHair * mix(.88, 1.1, smoothstep(-.4, .6, sin(atan(q.x + 3., q.z) * 15. + q.y * .25))));
}

// ---- Hats. Santa, elf and antlers are for Christmas, and step down to plain winter wear. ----
vec4 bobble(vec3 q) {
  float a = atan(q.x, q.z), rib = abs(sin(a * 9.)), dome = (max(ball(q, vec3(0., 7., -.6), vec3(19.4, 18.6, 18.)), 7. - q.y) + .5 * (1. - rib)) * .9;
  float cuff = length(vec2(length(q.xz * vec2(1., 1.07)) - 17.6, max(0., abs(q.y - 8.6) - 2.4))) - 2.7;
  float pom = length(q - vec3(uSway * .4, 28.5, -.6)) - 5.9 + .5 * sin(q.x * 2.4) * sin(q.y * 2.4) * sin(q.z * 2.4);
  float d = min(dome, min(cuff, pom));
  if (d > 2.) return vec4(d, uHatColour);
  vec4 r = vec4(dome, uHatColour * mix(.8, 1., rib));
  r = join(r, vec4(cuff, mix(uHatColour * 1.18 + .05, WOOL, step(abs(q.y - 8.6), 1.1))));
  return join(r, vec4(pom, WOOL));
}
vec4 santa(vec3 q) {
  vec3 a = vec3(0., 9.5, -.5), b = vec3(3.5, 23.5, -2.), c = vec3(14., 28., -2.5), e = vec3(23. + uSway, 17.5, -1.);
  float cone = min(bone(q, a, b, 16.4, 8.6), min(bone(q, b, c, 8.6, 5.2), bone(q, c, e, 5.2, 3.)));
  vec4 d = vec4(max(cone, 5. - q.y), uHatColour);
  float fluff = .55 * sin(q.x * 1.5) * sin(q.y * 1.5 + 1.) * sin(q.z * 1.5);
  d = join(d, vec4(length(vec2(length(q.xz * vec2(1., 1.08)) - 16.9, (q.y - 8.) * .9)) - 4.3 + fluff, WOOL));
  return join(d, vec4(length(q - e - vec3(.6, -3.4, 0.)) - 5.2 + fluff, WOOL));
}
vec4 bear(vec3 q) {
  vec3 m = vec3(abs(q.x), q.yz);
  float hood = max(ball(q, vec3(0., .8, -1.6), vec3(21.4, 19.8, 19.6)), -ball(q, vec3(0., -2.6, 17.), vec3(15.6, 14., 15.)));
  vec4 d = vec4(blend(vec4(hood, uHatColour), vec4(ball(m, vec3(14., 16.6, -2.), vec3(6.8, 6.8, 4.6)), uHatColour), 2.).x, uHatColour);
  float in_ = smoothstep(4.4, 3.4, length(m.xy - vec2(14., 16.8))) * step(-.5, q.z);
  d.yzw = mix(d.yzw, vec3(.95, .77, .68), in_);
  return d;
}
vec4 headphones(vec3 q) {
  vec3 m = vec3(abs(q.x), q.yz);
  float band = max(length(vec2(length(q.xy) - 20.6, q.z)) - 2.1, 2. - q.y);
  vec4 d = vec4(band, uAccent * .8);
  d = join(d, vec4(ball(m, vec3(20., -.6, 0.), vec3(4.4, 8., 8.)), uAccent));
  d = join(d, vec4(ball(m, vec3(23., -.6, 0.), vec3(2.4, 5., 5.)), uAccent * .72));
  return join(d, vec4(length(q - vec3(0., 20.5, -6.)) - 7.4, uHair));
}
vec4 elf(vec3 q) {
  vec3 a = vec3(0., 9., -.5), b = vec3(1.5, 25., -1.5), c = vec3(6. + uSway, 41., -3.);
  float turn = atan(q.x, q.z), zig = abs(fract(turn * 1.592) - .5) * 9.;
  vec4 d = vec4(max(min(bone(q, a, b, 16.9, 8.6), bone(q, b, c, 8.6, 2.2)), 4.6 - q.y), uHatColour);
  if (uXmas < .5) return join(d, vec4(length(vec2(length(q.xz * vec2(1., 1.07)) - 17., q.y - 7.)) - 3., uHatColour * .78));
  float collar = max(length(vec2(length(q.xz * vec2(1., 1.07)) - 17.4 + max(q.y - 6., 0.) * .32, max(0., abs(q.y - 8.) - 5.))) - 1.5, 9. - zig - q.y + 2.5);
  d = join(d, vec4(collar * .8, RED));
  return join(d, vec4(length(q - c - vec3(0., 1.6, 0.)) - 3.7, BRASS));
}
vec4 antlers(vec3 q) {
  vec4 d = vec4(length(vec2(length(q.xz * vec2(1., 1.07)) - 17.9, max(0., abs(q.y - 9.) - 1.2))) - 1.7, uHatColour);
  if (uXmas < .5) {
    // A knitted headband with a bow.
    vec3 m = vec3(abs(q.x), q.yz);
    d = join(d, vec4(ball(m, vec3(5.4, 13.2, 14.6), vec3(5., 3.8, 2.6)), uHatColour)); return join(d, vec4(length(q - vec3(0., 12.8, 15.6)) - 2.4, uHatColour * .8));
  }
  vec3 m = vec3(abs(q.x), q.yz), horn = vec3(.70, .49, .30);
  float a = bone(m, vec3(8., 13., 0.), vec3(12., 24., -1.), 2.8, 2.3);
  a = min(a, bone(m, vec3(12., 24., -1.), vec3(19.5, 32., 0.), 2.3, 1.6)); a = min(a, bone(m, vec3(11., 21., 0.), vec3(8., 31., 1.), 2., 1.4)); a = min(a, bone(m, vec3(14.5, 26.5, -1.), vec3(23., 25.5, 1.), 1.9, 1.4));
  return join(d, vec4(a, horn));
}

// ---- Things they hold ----
vec4 laptop(vec3 p) {
  vec3 q = p - uLap; vec4 d = vec4(slab(q, vec3(0., 0., 0.), vec3(13.5, 1., 7.6), .8), vec3(.66, .63, .68));
  // The lid leans away from them.
  vec3 l = q - vec3(0., .6, 7.8); l = vec3(l.x, .94 * l.y + .34 * l.z, -.34 * l.y + .94 * l.z);
  vec3 c = l.z < 0. ? vec3(.55, .84, .82) : length(l.xy - vec2(0., 8.4)) < 2.2 ? vec3(1.) : vec3(.76, .73, .78);
  return join(d, vec4(slab(l, vec3(0., 8.4, 0.), vec3(13.5, 8.4, .9), .8), c));
}
vec4 mug(vec3 p) {
  vec3 q = p - uHand[0] - vec3(-1.6, 1.6, 4.6);
  vec2 r = vec2(length(q.xz) - 4.8, abs(q.y) - 5.);
  float d = min(max(r.x, r.y), 0.) + length(max(r, 0.)) - .5;
  vec3 c = q.y > 4.6 && length(q.xz) < 3.9 ? vec3(.40, .23, .16) : abs(q.y) < 1.3 ? RED : WOOL;
  return vec4(d, c);
}

// ---- Assembly ----
vec4 head(vec3 p, float best) {
  vec3 r = p - uSkull;
  float far = length(r - vec3(0., 9., 0.)) - 43.;
  if (far > max(best, 3.)) return vec4(far, uHair);
  vec3 side = cross(uCrown, uForward);
  vec3 q = vec3(dot(r, side), dot(r, uCrown), dot(r, uForward)), m = vec3(abs(q.x), q.yz);
  vec4 d = skull(q);
  bool hood = uHat > 1.5 && uHat < 2.5;
  if (!hood) {
    if ((uHat < 2.5 || uHat > 3.5) && near(m, vec3(17.6, -1.4, -.6), 5.2, d.x)) d = join(d, ear(m));
    if (near(q, vec3(0., -3., -1.), uCut > 1.5 && uCut < 2.5 ? 32. : 25., d.x)) d = join(d, hair(q));
  } else if (near(q, vec3(-3., 12.5, 8.6), 12., d.x)) d = join(d, vec4(ball(q, vec3(-3., 12.5, 8.6), vec3(11., 5., 6.)), uHair));
  if (uEyes < .5 && near(m, vec3(6.6, .4, 14.6), 4.5, d.x)) d = join(d, eye(q));
  if (near(q, vec3(0., -3.3, 16.), 2.8, d.x)) d = join(d, nose(q));
  if (hood) { if (near(q, vec3(0., 4., -1.5), 27., d.x)) d = join(d, bear(q)); }
  else if (uHat < .5) { if (near(q, vec3(4., 18., -1.), 30., d.x)) d = join(d, uXmas > .5 ? santa(q) : bobble(q)); }
  else if (uHat < 1.5) { if (near(q, vec3(0., 18., -.6), 24., d.x)) d = join(d, bobble(q)); }
  else if (uHat < 3.5) { if (near(q, vec3(0., 8., -1.), 27., d.x)) d = join(d, headphones(q)); }
  else if (uHat < 4.5) { if (near(q, vec3(2., 22., -1.), 29., d.x)) d = join(d, elf(q)); }
  else if (near(q, vec3(0., 20., 1.), 28., d.x)) d = join(d, antlers(q));
  return d;
}
vec4 crew(vec3 p) {
  float away = length(p - vec3(0., 46., 2.)) - 54.;
  if (away > 3.) return vec4(away, uShirt);
  vec4 d = jumper(p);
  for (int i = 0; i < 2; i++) {
    vec3 a = uHip[i], b = uKnee[i], c = uFoot[i], mid = (a + c) * .5;
    if (near(p, mid, max(distance(a, mid), distance(b, mid)) + 11., d.x + 2.)) { d = blend(d, leg(p, a, b, c), 1.6); d = join(d, boot(p, c)); }
  }
  if (near(p, mix(uChest, uSkull, .34), 18., d.x)) d = join(d, scarf(p));
  for (int i = 0; i < 2; i++) {
    vec3 a = uShoulder[i], b = uElbow[i], c = uHand[i], mid = (a + c) * .5;
    if (near(p, mid, max(distance(a, mid), distance(b, mid)) + 6.5, d.x + 1.6)) { d = blend(d, arm(p, a, b, c), 1.4); d = join(d, hand(p, c, b)); }
  }
  d = join(d, head(p, d.x));
  if (uLaptop > .5 && near(p, uLap + vec3(0., 8., 4.), 22., d.x)) d = join(d, laptop(p));
  if (uMug > .5 && near(p, uHand[0] + vec3(-1.6, 1.6, 4.6), 9., d.x)) d = join(d, mug(p));
  return d;
}
`;
