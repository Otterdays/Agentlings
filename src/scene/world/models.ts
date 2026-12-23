import type { PropModel } from './solidProp';

/**
 * Everything solid in the valley. Each model is a set of parts, one GLSL function
 * per part returning vec4(distance, colour), then `model` puts them together.
 * x is right, y is up, z is toward the viewer. Units are room units: the crew stand about 75 tall.
 */

const pine: PropModel = {
  id: 'pine', name: 'Pine', frame: 250, centre: 98, box: [150, 212, 18], shade: [48, 13], step: 0.6,
  parts: /* glsl */ `
// Kinds: 0 full, 1 tall and slim, 2 young, 3 leaning.
vec4 trunk(vec3 p) { return vec4(bone(p, vec3(0.), vec3(0., 40., 0.), 8., 6.), DARKWOOD); }
vec4 tier(vec3 p, float i, float low, float high, float wide) {
  float a = atan(p.z, p.x), r = length(p.xz), h = clamp((p.y - low) / (high - low), 0., 1.);
  // Boughs: fingers round the rim that droop at their tips.
  float finger = abs(sin(a * 4.5 + i * 1.7 + uKind)) , out_ = wide * pow(1. - h, .82) * (.84 + .16 * finger);
  float droop = low + 9. * (1. - finger) - 5. * smoothstep(.4, 1., r / wide);
  float d = max((r - out_) * .78, droop - p.y);
  d = max(d, p.y - high);
  vec3 c = mix(PINE * .84, PINE * 1.12, smoothstep(.15, .9, finger * (1. - h * .6)));
  // Snow lies along each bough and leaves the drooping rim green.
  float up = (p.y - droop) / (high - low), line = mix(1.3, .17, min(uSnow, 1.)) - .10 * finger + (noise3(p * .13 + i) - .5) * .22;
  if (uSnow > .05) c = mix(c, SNOW, smoothstep(line, line + .035, up));
  return vec4(d - 1.6, c);
}
vec4 lights(vec3 p, float low, float wide, float i) {
  float a = atan(p.z, p.x), n = 7., k = floor((a + i) / 6.2832 * n + .5), b = k / n * 6.2832 - i;
  return vec4(length(p - vec3(cos(b) * wide, low, sin(b) * wide)) - 2.9, bulbs(k + i));
}
vec4 star(vec3 p, vec3 c) { p -= c; float a = atan(p.y, p.x), r = 6.5 + 3.4 * cos(a * 5. - 1.57 * 5.); return vec4(max((length(p.xy) - r) * .6, abs(p.z) - 2.4), 2. + vec3(1., .85, .42)); }
vec4 model(vec3 p) {
  float tall = uKind > .5 && uKind < 1.5 ? 1.12 : uKind > 1.5 && uKind < 2.5 ? .62 : 1., slim = uKind > .5 && uKind < 1.5 ? .76 : uKind > 1.5 && uKind < 2.5 ? .66 : 1.;
  if (uKind > 2.5) p.x -= p.y * p.y * .0006;
  vec3 q = vec3(p.x / slim, p.y / tall, p.z / slim);
  vec4 d = trunk(q);
  d = join(d, tier(q, 0., 22., 92., 60.)); d = join(d, tier(q, 1., 62., 128., 48.));
  d = join(d, tier(q, 2., 100., 160., 36.)); d = join(d, tier(q, 3., 134., 186., 23.));
  if (uXmas > .5 && uOn > .5) {
    d = join(d, lights(q, 34., 54., 0.)); d = join(d, lights(q, 74., 42., .5)); d = join(d, lights(q, 111., 31., 1.)); d = join(d, lights(q, 144., 19., 1.5));
    d = join(d, star(q, vec3(0., 189., 0.)));
  }
  d.x *= min(slim, tall); return d;
}` };

const birch: PropModel = {
  id: 'birch', name: 'Birch', frame: 220, centre: 88, box: [150, 188, 14], shade: [26, 8],
  parts: /* glsl */ `
vec3 bark(vec3 p) { float m = noise3(vec3(p.xz * .12, p.y * .55)); return mix(vec3(.93, .90, .88), vec3(.30, .25, .28), smoothstep(.70, .76, m)); }
float trunk(vec3 p) { return min(bone(p, vec3(0.), vec3(3., 80., 0.), 7.5, 5.), bone(p, vec3(3., 80., 0.), vec3(-2., 158., 1.), 5., 1.4)); }
float branches(vec3 p) {
  float d = 1e3;
  for (int k = 0; k < 6; k++) {
    float i = float(k), a = i * 2.4 + uKind * 1.3, up = 66. + i * 13., l = 46. - i * 4.5; vec3 from = vec3(3. - i * .4, up, 0.), dir = vec3(cos(a), 0., sin(a));
    vec3 mid = from + dir * l * .6 + vec3(0., l * .45, 0.), tip = from + dir * l + vec3(0., l * 1.05, 0.), twig = mid + vec3(-dir.z, 1.1, dir.x) * l * .42;
    for (int j = 0; j < 3; j++) d = min(d, bone(p, j == 0 ? from : mid, j == 0 ? mid : j == 1 ? tip : twig, j == 0 ? 3.1 : 2.2, j == 0 ? 2.2 : 1.));
  }
  return d;
}
vec4 bauble(vec3 p, float i) {
  float a = i * 2.4 + uKind * 1.3, l = 46. - i * 4.5; vec3 at = vec3(3. - i * .4 + cos(a) * l * .75, 62. + i * 13. + l * .42, sin(a) * l * .75);
  vec4 d = vec4(length(p - at) - 4.4, mod(i, 2.) < .5 ? RED : BRASS); return join(d, vec4(bone(p, at, at + vec3(0., 12., 0.), .5, .5), DARKWOOD));
}
vec4 model(vec3 p) {
  if (uKind > 1.5 && uKind < 2.5) p.x -= 13. * sin(p.y * .035); if (uKind > 2.5) p.xz *= .78;
  float t = trunk(p); if (uKind > .5 && uKind < 1.5) t = min(t, trunk(p * 1.35 + vec3(-22., 0., 8.)) * .74);
  vec4 d = blend(vec4(t, bark(p)), vec4(branches(p), .62, .53, .53), 1.5);
  if (uXmas > .5 && uOn > .5) for (int i = 0; i < 5; i++) d = join(d, bauble(p, float(i)));
  return d;
}` };

const cottage: PropModel = {
  id: 'cottage', name: 'Cottage', frame: 330, centre: 92, box: [290, 212, 58], shade: [104, 34],
  parts: /* glsl */ `
// Kinds paint the walls: 0 logs, 1 red, 2 pine green, 3 cream.
const float RIDGE = 146., HX = 72., HZ = 64.;
const vec2 SLOPE = vec2(.735, -.678), OUT = vec2(.678, .735);
vec2 onRoof(vec3 p) { vec2 q = vec2(abs(p.x), p.y - RIDGE); return vec2(dot(q, SLOPE), dot(q, OUT)); }
vec4 walls(vec3 p) {
  float d = max(box3(p, vec3(0., 72., 0.), vec3(HX, 72., HZ), 2.), onRoof(p).y + 1.);
  float log_ = abs(fract(p.y / 13.) - .5) * 2.;
  vec3 c = uKind < .5 ? WOOD : uKind < 1.5 ? vec3(.72, .30, .26) : uKind < 2.5 ? vec3(.33, .53, .47) : vec3(.90, .80, .64);
  c *= mix(.72, 1.05, smoothstep(0.05, .35, 1. - log_));
  // Corner posts and a stone foot.
  float corner = min(HX - abs(p.x), 99.) + min(HZ - abs(p.z), 99.);
  return vec4(d + .9 * log_ * log_, corner < 9. ? DARKWOOD : c);
}
vec4 footing(vec3 p) { vec3 c = STONE * mix(.82, 1.12, noise3(floor(vec3(p.x + p.z, p.y, 0.) / vec3(13., 8., 1.)) * 7.3)); return vec4(box3(p, vec3(0., 5., 0.), vec3(HX + 4., 8., HZ + 4.), 3.), c); }
vec4 roof(vec3 p) {
  vec2 r = onRoof(p); float z = abs(p.z);
  vec4 wood = vec4(box3(vec3(r, z), vec3(50., 2., 0.), vec3(56., 3.5, HZ + 14.), 1.5), DARKWOOD * 1.15);
  float hang = 100. + 5. * sin(p.z * .16) + 3. * sin(p.z * .37 + 1.), thick = 6. + 1.6 * sin(p.z * .09 + p.x * .05);
  vec4 snow = vec4(box3(vec3(r, z), vec3(hang * .5 - 3., 5.5 + thick * uSnow, 0.), vec3(hang * .5 + 3., thick * uSnow + .5, HZ + 12.), min(6., thick * uSnow)), SNOW);
  return uSnow > .05 ? join(wood, snow) : wood;
}
vec4 chimney(vec3 p) {
  vec3 c = STONE * mix(.8, 1.15, noise3(floor(p / vec3(9., 7., 9.)) * 5.1));
  vec4 d = vec4(box3(p, vec3(38., 138., -18.), vec3(12., 34., 12.), 2.), c);
  d = join(d, vec4(box3(p, vec3(38., 172., -18.), vec3(15., 4., 15.), 2.), STONE * .8));
  return uSnow > .3 ? join(d, vec4(box3(p, vec3(38., 178., -18.), vec3(14., 4., 14.), 4.), SNOW)) : d;
}
vec4 pane(vec3 q, vec2 h) {
  // q sits on the wall, z outward.
  vec4 d = vec4(box3(q, vec3(0.), vec3(h + 5., 3.), 1.5), DARKWOOD);
  vec4 g = vec4(box3(q, vec3(0., 0., 1.4), vec3(h, 2.6), .5), lamp(vec3(.33, .42, .56)));
  if (min(abs(q.x), abs(q.y)) < 1.5) g.yzw = DARKWOOD;
  d = join(d, g);
  return join(d, vec4(box3(q, vec3(0., -h.y - 6., 3.), vec3(h.x + 7., 2.4, 4.5), 1.5), WOOD));
}
vec4 windows(vec3 p) {
  vec4 d = pane(vec3(abs(p.x) - 42., p.y - 56., p.z - HZ), vec2(12., 14.));
  d = join(d, pane(vec3(abs(p.z) - 28., p.y - 54., abs(p.x) - HX), vec2(12., 13.)));
  // A round one in the gable, and one at the back.
  vec4 round_ = vec4(post(vec3(p.x, abs(p.z) - HZ, p.y - 106.), vec3(0.), 13., 3., 1.), DARKWOOD);
  round_ = join(round_, vec4(post(vec3(p.x, abs(p.z) - HZ, p.y - 106.), vec3(0., 1.2, 0.), 9.5, 3., .5), min(abs(p.x), abs(p.y - 106.)) < 1.3 ? DARKWOOD : lamp(vec3(.33, .42, .56))));
  d = join(d, round_);
  return join(d, pane(vec3(p.x, p.y - 56., -p.z - HZ), vec2(17., 15.)));
}
vec4 door(vec3 p) {
  vec3 q = p - vec3(0., 0., HZ); vec3 c = uKind > .5 && uKind < 1.5 ? vec3(.33, .53, .47) : vec3(.64, .25, .20);
  vec4 d = vec4(max(box3(q, vec3(0., 32., 0.), vec3(20., 37., 3.), 2.), length(q.xy - vec2(0., 40.)) - 31.), DARKWOOD);
  float board = abs(fract(q.x / 8.) - .5) * 2.;
  d = join(d, vec4(max(box3(q, vec3(0., 32., 1.5), vec3(15.5, 33., 3.5), 1.), length(q.xy - vec2(0., 38.)) - 28.), c * mix(1.06, .74, smoothstep(.8, .95, board))));
  d = join(d, vec4(length(q - vec3(10., 32., 6.)) - 2.2, BRASS));
  return join(d, vec4(box3(q, vec3(0., 3., 12.), vec3(26., 4., 12.), 2.), STONE));
}
vec4 porchLamp(vec3 p) { return vec4(length(p - vec3(25., 58., HZ + 7.)) - 4.2, lamp(BRASS * .7)); }
vec4 wreath(vec3 p) {
  vec3 q = p - vec3(0., 48., HZ + 6.); float a = atan(q.y, q.x);
  vec4 d = vec4(length(vec2(length(q.xy) - 8.5, q.z)) - 3.2 - .7 * sin(a * 14.), mix(GREEN, GREEN * .75, step(0., sin(a * 9.))));
  return join(d, vec4(ball(q, vec3(0., -8.5, 3.), vec3(5.5, 3., 2.4)), RED));
}
vec4 fairyLights(vec3 p) {
  vec2 r = onRoof(p); float n = floor(r.x / 13. + .5); n = clamp(n, 0., 7.);
  vec3 q = vec3(r.x - n * 13., r.y + 4., abs(p.z) - HZ - 14.);
  vec4 d = vec4(length(q) - 3.3, bulbs(n + step(0., p.x) * 2.));
  float k = clamp(floor(p.z / 14. + .5), -5., 5.);
  return join(d, vec4(length(vec3(r.x - 105., r.y + 3., p.z - k * 14.)) - 3.3, bulbs(k + 9.)));
}
vec4 model(vec3 p) {
  vec4 d = join(walls(p), footing(p)); d = join(d, roof(p)); d = join(d, chimney(p));
  if (d.x < 14.) { d = join(d, windows(p)); d = join(d, door(p)); d = join(d, porchLamp(p)); }
  else d.x = min(d.x, max(d.x - 12., 2.));
  if (uXmas > .5) { d = join(d, wreath(p)); if (uOn > .5) d = join(d, fairyLights(p)); }
  return d;
}` };

const tower: PropModel = {
  id: 'tower', name: 'Clock tower', frame: 400, centre: 150, box: [170, 346, 34], shade: [58, 20],
  parts: /* glsl */ `
vec3 brick(vec3 p) { float row = floor(p.y / 11.); return STONE * mix(.82, 1.14, noise3(vec3(floor((p.x + p.z) / 17. + mod(row, 2.) * .5) * 3.7, row * 5.3, 2.))); }
vec4 shaft(vec3 p) {
  float w = 33. - p.y * .022; vec4 d = vec4(box3(p, vec3(0., 104., 0.), vec3(w, 104., w), 3.), brick(p));
  d = join(d, vec4(box3(p, vec3(0., 9., 0.), vec3(40., 12., 40.), 3.), STONE * .85));
  return join(d, vec4(box3(p, vec3(0., 158., 0.), vec3(36., 4., 36.), 2.), DARKWOOD * 1.2));
}
vec4 head(vec3 p) { vec4 d = vec4(box3(p, vec3(0., 196., 0.), vec3(38., 34., 38.), 3.), uKind < .5 ? WOOD : uKind < 1.5 ? vec3(.72, .30, .26) : uKind < 2.5 ? vec3(.33, .53, .47) : vec3(.90, .80, .64)); return join(d, vec4(box3(vec3(abs(p.x), p.y, abs(p.z)), vec3(37., 196., 37.), vec3(5., 35., 5.), 1.5), DARKWOOD)); }
vec4 clock(vec3 p) {
  // Fold round to whichever side this is.
  vec3 q = abs(p.x) > abs(p.z) ? vec3(p.z * -sign(p.x), p.y, abs(p.x)) : vec3(p.x * sign(p.z), p.y, abs(p.z)); q -= vec3(0., 197., 38.);
  float r = length(q.xy), a = atan(q.x, q.y);
  vec4 d = vec4(post(q.xzy, vec3(0.), 27., 3., 1.5), BRASS * .9);
  vec3 face = uOn > .5 ? 2. + vec3(1., .93, .74) : CREAM;
  float tick = abs(fract(a / .5236 + .5) - .5) * .5236 * r; if (r > 17.5 && r < 21. && tick < 1.1) face = INK;
  d = join(d, vec4(post(q.xzy, vec3(0., 1.2, 0.), 23., 3., .5), face));
  float hands = min(bone(q, vec3(0., 0., 5.), vec3(8., 8.5, 5.), 1.5, 1.1), bone(q, vec3(0., 0., 5.), vec3(-8.5, 14., 5.), 1.2, .8));
  return join(d, vec4(hands, INK));
}
vec4 roof(vec3 p) {
  float r = max(abs(p.x), abs(p.z)), flare = 4. * smoothstep(262., 232., p.y);
  float d = max((r - (300. - p.y) * .66 - flare) * .78, 230. - p.y);
  vec4 o = vec4(max(d, r - 50.) - 1., DARKWOOD * 1.1);
  if (uSnow > .05) o = join(o, vec4(max((r - (304. - p.y) * .66 - flare) * .78, 238. + 4. * sin(p.x * .2 + p.z * .2) - p.y) - 2.5 * uSnow, SNOW));
  o = join(o, vec4(bone(p, vec3(0., 298., 0.), vec3(0., 322., 0.), 2.2, 1.4), BRASS));
  return join(o, vec4(length(p - vec3(0., 308., 0.)) - 5., BRASS));
}
vec4 door(vec3 p) { vec3 q = p - vec3(0., 0., 33.); return join(vec4(max(box3(q, vec3(0., 34., 0.), vec3(20., 38., 4.), 2.), length(q.xy - vec2(0., 42.)) - 30.), DARKWOOD), vec4(max(box3(q, vec3(0., 34., 2.), vec3(15., 33., 4.), 1.), length(q.xy - vec2(0., 40.)) - 26.), vec3(.64, .25, .20))); }
vec4 slits(vec3 p) { vec3 q = abs(p.x) > abs(p.z) ? vec3(p.z, p.y, abs(p.x)) : vec3(p.x, p.y, abs(p.z)); return join(vec4(box3(q, vec3(0., 116., 30.), vec3(9., 18., 4.), 4.), DARKWOOD), vec4(box3(q, vec3(0., 116., 32.), vec3(5.5, 14., 4.), 3.), lamp(vec3(.33, .42, .56)))); }
vec4 garland(vec3 p) {
  float r = max(abs(p.x), abs(p.z)), along = abs(p.x) > abs(p.z) ? p.z : p.x, y = 150. - 9. * (1. - pow(along / 36., 2.));
  vec4 d = vec4(length(vec2(r - 36., p.y - y)) - 4. - sin(along * 1.6), GREEN);
  float k = floor(along / 12. + .5), ky = 146. - 9. * (1. - pow(k * 12. / 36., 2.));
  return uOn > .5 ? join(d, vec4(length(vec3(along - k * 12., p.y - ky, r - 40.)) - 3., bulbs(k + 6.))) : d;
}
vec4 model(vec3 p) {
  vec4 d = join(shaft(p), head(p)); d = join(d, roof(p)); d = join(d, clock(p)); d = join(d, door(p)); d = join(d, slits(p));
  if (uXmas > .5) d = join(d, garland(p));
  return d;
}` };

const lantern: PropModel = {
  id: 'lantern', name: 'Lantern', frame: 134, centre: 56, box: [56, 122, 12], shade: [13, 5],
  parts: /* glsl */ `
const vec3 IRON = vec3(.27, .25, .33);
vec4 pole(vec3 p) { vec4 d = vec4(bone(p, vec3(0., 4., 0.), vec3(0., 78., 0.), 3., 2.2), IRON); d = join(d, vec4(post(p, vec3(0., 4., 0.), 7.5, 5., 2.), IRON)); return join(d, vec4(ring(p, vec3(0., 30., 0.), 2.6, 1.8), IRON * 1.3)); }
vec4 lampBox(vec3 p) {
  float s = 7. + (p.y - 80.) * .16; vec4 d = vec4(box3(p, vec3(0., 90., 0.), vec3(s, 10., s), 1.), lamp(vec3(.42, .50, .60)));
  d = join(d, vec4(box3(vec3(abs(p.x), p.y, abs(p.z)), vec3(s, 90., s), vec3(1.2, 11., 1.2), .5), IRON));
  return join(d, vec4(box3(p, vec3(0., 79.5, 0.), vec3(8., 1.8, 8.), 1.), IRON));
}
vec4 cap(vec3 p) { float r = max(abs(p.x), abs(p.z)); vec4 d = vec4(max((r - (113. - p.y) * 1.05) * .68, 101. - p.y) - .5, IRON); d = join(d, vec4(length(p - vec3(0., 113., 0.)) - 2.4, BRASS)); return uSnow > .2 ? join(d, vec4(ball(p, vec3(0., 106., 0.), vec3(9.5, 4.5 * uSnow + .5, 9.5)), SNOW)) : d; }
vec4 bow(vec3 p) {
  vec3 q = p - vec3(0., 68., 4.); q.x = abs(q.x); vec4 d = vec4(ball(q, vec3(5.5, 1., 0.), vec3(5.5, 3.6, 2.)), RED);
  d = join(d, vec4(bone(q, vec3(0.), vec3(5., -12., 0.), 1.6, 2.2), RED * .9)); return join(d, vec4(length(q) - 2.6, RED * 1.15));
}
vec4 spiral(vec3 p) { float a = atan(p.z, p.x), y = p.y - a / 6.2832 * 14.; y = (fract(y / 14.) - .5) * 14.; return vec4(max(length(vec2(length(p.xz) - 3.4, y)) - 1.9, max(p.y - 62., 12. - p.y)) * .8, GREEN); }
// Kinds: 0 a post, 1 two lamps on an arm, 2 short, 3 leaning with a sign.
vec4 arm(vec3 p) { vec4 d = vec4(bone(p, vec3(-19., 72., 0.), vec3(19., 72., 0.), 2.2, 2.2), IRON); return join(d, vec4(length(p - vec3(0., 78., 0.)) - 4., BRASS)); }
vec4 sign_(vec3 p) { return join(vec4(box3(p, vec3(10., 52., 4.), vec3(19., 6.5, 2.), 1.5), WOOD), vec4(box3(p, vec3(-8., 38., 4.), vec3(17., 6., 2.), 1.5), WOOD * .85)); }
vec4 model(vec3 p) {
  if (uKind > 1.5 && uKind < 2.5) p.y += 26. * smoothstep(0., 20., p.y); if (uKind > 2.5) p.x -= p.y * .05;
  bool twin = uKind > .5 && uKind < 1.5; vec3 q = twin ? vec3(abs(p.x) - 19., p.y + 4., p.z) : p;
  vec4 d = join(pole(p), lampBox(q)); d = join(d, cap(q)); if (twin) d = join(d, arm(p)); if (uKind > 2.5) d = join(d, sign_(p)); if (uXmas > .5) { d = join(d, spiral(p)); d = join(d, bow(p)); } return d; }` };

const snowman: PropModel = {
  id: 'snowman', name: 'Snowman', frame: 134, centre: 48, box: [112, 114, 14], shade: [28, 9],
  parts: /* glsl */ `
// Kinds: 0 top hat, 1 bobble hat, 2 bucket, 3 bare with earmuffs. Christmas always brings the red cap.
vec4 body(vec3 p) {
  vec4 d = vec4(ball(p, vec3(0., 20., 0.), vec3(26., 23., 25.)), SNOW);
  d = blend(d, vec4(ball(p, vec3(0., 49., 0.), vec3(18.5, 17., 18.)), SNOW), 3.);
  return blend(d, vec4(ball(p, vec3(0., 72., 0.), vec3(14.5, 13.5, 14.)), SNOW), 2.);
}
vec4 face(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); vec4 d = vec4(ball(q, vec3(5.4, 75., 12.4), vec3(1.9, 2.5, 1.6)), INK);
  d = join(d, vec4(bone(p, vec3(0., 71., 13.), vec3(1.5, 70., 25.), 2.7, .6), vec3(.93, .53, .22)));
  float a = clamp(floor(atan(q.x, 76. - p.y) / .3 + .5), 0., 2.) * .3; vec3 at = vec3(sin(a) * 8.6, 75. - cos(a) * 9.4, 12.6 - a * 1.6);
  d = join(d, vec4(length(q - at) - 1.05, INK));
  return join(d, vec4(ball(q, vec3(9.2, 69.6, 10.), vec3(2.6, 1.6, 1.2)), vec3(.96, .66, .64)));
}
vec4 buttons(vec3 p) { return vec4(min(length(p - vec3(0., 53., 17.6)) - 2., min(length(p - vec3(0., 44., 17.6)) - 2., length(p - vec3(0., 30., 23.6)) - 2.2)), INK); }
vec4 arms(vec3 p) {
  float s = sign(p.x); vec3 q = vec3(abs(p.x), p.yz), h = vec3(43., s > 0. ? 74. : 48., 4.);
  float d = min(bone(q, vec3(14., 52., 0.), h, 1.9, 1.4), min(bone(q, h, h + vec3(7., 6., 1.), 1.3, .8), bone(q, h, h + vec3(8., -3., 2.), 1.3, .8)));
  return vec4(min(d, bone(q, h, h + vec3(1., 8., 2.), 1.3, .8)), DARKWOOD);
}
vec4 scarf(vec3 p) {
  vec3 c = uKind < .5 ? RED : uKind < 1.5 ? GREEN : uKind < 2.5 ? vec3(.40, .56, .77) : vec3(.90, .64, .26); if (uXmas > .5) c = uKind < .5 ? GREEN : uKind < 1.5 ? RED : c; float stripe = step(.5, fract(p.y * .13));
  vec4 d = vec4(ring(p, vec3(0., 61., 0.), 13., 4.4), c);
  return join(d, vec4(box3(p, vec3(8., 49., 16.5), vec3(4.4, 12., 1.8), 1.6), mix(c, CREAM, stripe)));
}
vec4 hat(vec3 p) {
  if (uXmas > .5) {
    vec4 d = vec4(min(bone(p, vec3(0., 86., 0.), vec3(4., 99., 0.), 9.5, 5.), bone(p, vec3(4., 99., 0.), vec3(16., 98., 2.), 5., 2.4)), RED);
    d = join(d, vec4(ring(p, vec3(0., 83., 0.), 10.4, 3.4), CREAM)); return join(d, vec4(length(p - vec3(18., 96., 2.)) - 4.2, CREAM));
  }
  if (uKind < .5) { vec4 d = vec4(post(p, vec3(0., 83.5, 0.), 17., 1.7, 1.2), vec3(.25, .22, .30)); d = join(d, vec4(post(p, vec3(0., 95., 0.), 10.5, 12., 1.5), vec3(.25, .22, .30))); return join(d, vec4(post(p, vec3(0., 88., 0.), 11.1, 2.6, .8), RED)); }
  if (uKind < 1.5) { vec4 d = vec4(max(ball(p, vec3(0., 81., 0.), vec3(14.5, 15., 14.5)), 80. - p.y), vec3(.88, .63, .23) * mix(.82, 1.05, step(0., sin(atan(p.z, p.x) * 14.)))); d = join(d, vec4(ring(p, vec3(0., 82., 0.), 13., 2.8), CREAM)); return join(d, vec4(length(p - vec3(0., 98., 0.)) - 5., CREAM)); }
  if (uKind < 2.5) { float r = 13.5 - (p.y - 82.) * .2; vec4 d = vec4(post(p, vec3(0., 92., 0.), r, 11., 1.), vec3(.50, .58, .68)); return join(d, vec4(ring(p, vec3(0., 82., 0.), 13.6, 1.5), vec3(.62, .70, .79))); }
  vec3 q = vec3(abs(p.x), p.yz); return join(vec4(ball(q, vec3(14.8, 73., 0.), vec3(4., 6.5, 6.5)), RED), vec4(max(length(vec2(length(p.xy - vec2(0., 73.)) - 15., p.z)) - 1.5, 73. - p.y), DARKWOOD));
}
vec4 model(vec3 p) { vec4 d = join(body(p), face(p)); d = join(d, buttons(p)); d = join(d, arms(p)); d = join(d, scarf(p)); return join(d, hat(p)); }` };

const campfire: PropModel = {
  id: 'campfire', name: 'Campfire', frame: 134, centre: 20, box: [110, 62, 22], shade: [44, 15],
  parts: /* glsl */ `
vec4 stones(vec3 p) {
  float a = atan(p.z, p.x), n = 11., k = floor(a / 6.2832 * n + .5), b = k / n * 6.2832, s = hash1(k + 20.);
  return vec4(ball(p, vec3(cos(b) * 36., 6., sin(b) * 36.), vec3(9. + s * 2.5, 7. + s * 3., 8.)), STONE * mix(.82, 1.18, s));
}
vec4 log_(vec3 p, float a, float lift) {
  vec3 u = vec3(cos(a), 0., sin(a)), from = -u * 27. + vec3(0., 6., 0.), to = u * 12. + vec3(0., 24. + lift, 0.);
  float d = bone(p, from, to, 5.6, 5.2), along = dot(p - from, normalize(to - from));
  vec3 c = mix(WOOD * .85, uOn > .5 ? 2. + vec3(1., .50, .16) : vec3(.22, .17, .19), smoothstep(26., 34., along + noise3(p * .4) * 9.)); return vec4(d, c);
}
vec4 embers(vec3 p) { vec3 c = uOn > .5 ? 2. + mix(vec3(.93, .33, .14), vec3(1., .78, .32), step(.52, noise3(p * .34))) : vec3(.36, .31, .34); return vec4(ball(p, vec3(0., 1., 0.), vec3(29., 7., 29.)), c); }
vec4 treats(vec3 p) { vec3 q = vec3(abs(p.x), p.yz); vec3 a = vec3(50., 2., 14.), b = vec3(17., 40., 8.); return join(vec4(bone(q, a, b, 1.5, 1.2), DARKWOOD), vec4(ball(q, b, vec3(5.5, 5., 5.)), CREAM)); }
vec4 logPile(vec3 p) { vec3 q = p - vec3(0., 0., 44.); float x = abs(q.x) - 7.; return vec4(min(length(vec2(length(vec2(x, q.y - 6.)) - 0., max(abs(q.z) - 6., 0.))) - 6.5, length(vec2(length(vec2(q.x, q.y - 17.)), max(abs(q.z) - 6., 0.))) - 6.5), WOOD); }
vec4 pot(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); vec4 d = vec4(bone(q, vec3(40., 0., 0.), vec3(33., 54., 0.), 2.4, 2.), DARKWOOD); d = join(d, vec4(bone(p, vec3(-38., 52., 0.), vec3(38., 52., 0.), 2., 2.), DARKWOOD));
  d = join(d, vec4(max(ball(p, vec3(0., 38., 0.), vec3(13., 11., 13.)), p.y - 42.), vec3(.30, .28, .36))); return join(d, vec4(bone(q, vec3(11., 42., 0.), vec3(0., 52., 0.), .8, .8), vec3(.30, .28, .36)));
}
vec4 model(vec3 p) {
  vec4 d = join(stones(p), embers(p)); for (int i = 0; i < 5; i++) d = join(d, log_(p, float(i) * 1.2566 + .3 + uKind, float(i) * 1.5));
  if (uKind > .5 && uKind < 1.5) d = join(d, pot(p)); if (uKind > 1.5 && uKind < 2.5) d = join(d, treats(p)); if (uKind > 2.5) d = join(d, logPile(p)); return d;
}` };

const bench: PropModel = {
  id: 'bench', name: 'Log bench', frame: 150, centre: 24, box: [128, 62, 18], shade: [54, 12],
  parts: /* glsl */ `
// Kinds: 0 split log, 1 with a back, 2 with a blanket, 3 a short stump seat.
vec3 grain(vec3 p) { return WOOD * mix(.86, 1.14, noise3(vec3(p.x * .05, p.yz * .7))); }
vec4 seat(vec3 p) {
  float l = uKind > 2.5 ? 17. : 50.; vec3 q = p.yxz; float d = max(post(vec3(p.y - 20., p.x, p.z), vec3(0.), 15., l, 2.), p.y - 26.);
  bool end = abs(p.x) > l - 1.; float r = length(vec2(p.y - 20., p.z)); vec3 c = p.y > 25. ? vec3(.86, .66, .42) : DARKWOOD * 1.25;
  if (end) c = vec3(.86, .66, .42) * (fract(r / 4.2) < .3 ? .78 : 1.); return vec4(d, c * mix(.9, 1.08, noise3(vec3(p.x * .05, p.yz * .5))));
}
vec4 legs(vec3 p) { float l = uKind > 2.5 ? 10. : 34.; vec3 q = vec3(abs(p.x), p.y, abs(p.z)); return vec4(bone(q, vec3(l, 14., 5.), vec3(l + 4., 1., 12.), 4., 3.2), DARKWOOD); }
vec4 back(vec3 p) { vec3 q = vec3(abs(p.x), p.yz); vec4 d = vec4(bone(q, vec3(36., 22., -11.), vec3(38., 54., -16.), 3., 2.6), DARKWOOD); return join(d, vec4(min(box3(p, vec3(0., 40., -14.), vec3(49., 4.4, 2.4), 2.), box3(p, vec3(0., 52., -16.), vec3(49., 4.4, 2.4), 2.)), grain(p))); }
vec4 blanket(vec3 p) { float s = step(.5, fract(p.x / 9.)); return vec4(max(post(vec3(p.y - 20., p.x + 16., p.z), vec3(0.), 17.4, 17., 1.), max(p.y - 28.4, 8. - p.y)), mix(RED, CREAM, s)); }
vec4 garland(vec3 p) { float y = 14. + 7. * pow(abs(sin(p.x * .063)), 1.); vec4 d = vec4(max(length(vec2(p.y - y, p.z - 15.)) - 3.2 - .8 * sin(p.x * 1.3), abs(p.x) - (uKind > 2.5 ? 15. : 48.)) * .8, GREEN); float k = floor(p.x / 16. + .5); k = clamp(k, uKind > 2.5 ? 0. : -2., uKind > 2.5 ? 0. : 2.); return join(d, vec4(length(p - vec3(k * 16., 15. + 7. * abs(sin(k * 1.008)), 19.)) - 2.6, RED)); }
vec4 model(vec3 p) { vec4 d = join(seat(p), legs(p)); if (uKind > .5 && uKind < 1.5) d = join(d, back(p)); if ((uKind > 1.5 && uKind < 2.5) || (uOn > .5 && uKind < .5)) d = join(d, blanket(p)); if (uXmas > .5) d = join(d, garland(p)); return d; }` };

const well: PropModel = {
  id: 'well', name: 'Wishing well', frame: 190, centre: 66, box: [136, 146, 24], shade: [44, 16],
  parts: /* glsl */ `
vec4 wall(vec3 p) {
  float r = length(p.xz), a = atan(p.z, p.x), row = floor(p.y / 10.);
  vec3 c = STONE * mix(.80, 1.18, noise3(vec3(floor(a * 3.2 + mod(row, 2.) * .5) * 4.1, row * 6.7, 1.)));
  vec4 d = vec4(max(abs(r - 33.) - 6.5, abs(p.y - 18.) - 18.) - 1.2, c); d = join(d, vec4(max(abs(r - 33.) - 9., abs(p.y - 38.) - 3.) - 1.2, STONE * 1.16));
  return join(d, vec4(post(p, vec3(0., 14., 0.), 28., 10., 1.), vec3(.30, .46, .64)));
}
vec4 frame_(vec3 p) { vec3 q = vec3(abs(p.x), p.yz); vec4 d = vec4(box3(q, vec3(33., 68., 0.), vec3(4., 36., 4.), 1.5), DARKWOOD * 1.15); d = join(d, vec4(bone(p, vec3(-34., 74., 0.), vec3(34., 74., 0.), 4., 4.), WOOD)); return join(d, vec4(min(bone(p, vec3(36., 74., 0.), vec3(47., 74., 0.), 1.8, 1.8), bone(p, vec3(47., 74., 0.), vec3(47., 62., 4.), 1.8, 1.8)), vec3(.30, .28, .36))); }
vec4 bucket(vec3 p) { float up = uOn > .5 ? 0. : -22.; p.y -= up; vec4 d = vec4(bone(p, vec3(0., 74. - up, 0.), vec3(0., 60., 0.), 1., 1.), CREAM * .85); float r = 8.5 + (p.y - 50.) * .14; d = join(d, vec4(post(p, vec3(0., 51., 0.), r, 8., 1.), WOOD)); return join(d, vec4(ring(p, vec3(0., 54., 0.), 9., 1.2), vec3(.45, .47, .56))); }
vec4 roof(vec3 p) {
  vec2 q = vec2(abs(p.z), p.y - 132.), r = vec2(dot(q, vec2(.77, -.64)), dot(q, vec2(.64, .77))); float x = abs(p.x);
  vec3 c = uKind < .5 ? DARKWOOD * 1.2 : uKind < 1.5 ? vec3(.72, .30, .26) : uKind < 2.5 ? vec3(.33, .53, .47) : vec3(.40, .50, .68);
  vec4 d = vec4(box3(vec3(r, x), vec3(24., 0., 0.), vec3(27., 3., 50.), 1.5), c * mix(.86, 1.08, step(.5, fract(p.x / 12.))));
  return uSnow > .05 ? join(d, vec4(box3(vec3(r, x), vec3(21. + 2. * sin(p.x * .19), 3. + 4.5 * uSnow, 0.), vec3(25., 4.5 * uSnow + .5, 49.), 4. * uSnow + .5), SNOW)) : d;
}
vec4 garland(vec3 p) { float a = atan(p.z, p.x), y = 32. - 6. * abs(sin(a * 4.)); vec4 d = vec4(length(vec2(length(p.xz) - 41.5, p.y - y)) - 3.2 - .6 * sin(a * 40.), GREEN); float k = floor(a / .7854 + .5) * .7854; return join(d, vec4(length(p - vec3(cos(k) * 45., 31., sin(k) * 45.)) - 3.4, RED)); }
vec4 model(vec3 p) { vec4 d = join(wall(p), frame_(p)); d = join(d, bucket(p)); d = join(d, roof(p)); if (uXmas > .5) d = join(d, garland(p)); return d; }` };

const sled: PropModel = {
  id: 'sled', name: 'Sled', frame: 170, centre: 36, box: [152, 84, 18], shade: [60, 13],
  parts: /* glsl */ `
// Kinds: 0 firewood, 1 sacks, 2 empty, 3 milk churns. At Christmas, all carry presents.
vec3 paint() { return uKind < .5 ? RED : uKind < 1.5 ? GREEN : uKind < 2.5 ? vec3(.40, .56, .77) : vec3(.90, .64, .26); }
vec4 runners(vec3 p) { vec3 q = vec3(p.xy, abs(p.z)); float d = bone(q, vec3(-52., 4., 21.), vec3(44., 4., 21.), 2.8, 2.8); d = min(d, bone(q, vec3(44., 4., 21.), vec3(61., 14., 21.), 2.8, 2.6)); d = min(d, bone(q, vec3(61., 14., 21.), vec3(60., 29., 21.), 2.6, 2.4)); return vec4(min(d, bone(q, vec3(60., 29., 21.), vec3(51., 32., 21.), 2.4, 2.4)), paint()); }
vec4 struts(vec3 p) { float k = clamp(floor(p.x / 32. + .5), -1., 1.); vec3 q = vec3(p.x - k * 32., p.y, abs(p.z)); return vec4(min(bone(q, vec3(0., 4., 21.), vec3(0., 20., 17.), 2.4, 2.4), box3(q, vec3(0., 19., 0.), vec3(3., 2.5, 20.), 1.)), DARKWOOD); }
vec4 slats(vec3 p) { float k = clamp(floor(p.z / 10. + .5), -2., 2.); return vec4(box3(vec3(p.xy, p.z - k * 10.), vec3(0., 24., 0.), vec3(51., 2.6, 4.), 1.), WOOD * (1.05 + .07 * k)); }
vec4 rope(vec3 p) { return vec4(min(bone(p, vec3(58., 28., 21.), vec3(72., 14., 0.), 1.1, 1.1), bone(p, vec3(58., 28., -21.), vec3(72., 14., 0.), 1.1, 1.1)), CREAM * .9); }
vec4 firewood(vec3 p) { vec4 d = vec4(1e3, WOOD); for (int i = 0; i < 6; i++) { float f = float(i), row = f < 3. ? 0. : f < 5. ? 1. : 2.; float z = f < 3. ? (f - 1.) * 14. : f < 5. ? (f - 3.5) * 14. : 0.; vec3 q = p - vec3(-6., 34. + row * 12.5, z); float e = post(q.yxz, vec3(0.), 7., 33., 1.5); vec3 c = abs(q.x) > 32. ? vec3(.88, .69, .45) * (fract(length(q.yz) / 3.2) < .3 ? .8 : 1.) : DARKWOOD * mix(1., 1.35, hash1(f)); d = join(d, vec4(e, c)); } return d; }
vec4 sack(vec3 p, vec3 c, float s) { vec4 d = vec4(ball(p, c + vec3(0., 13., 0.) * s, vec3(16., 15., 14.) * s), vec3(.80, .66, .46)); d = blend(d, vec4(ball(p, c + vec3(0., 31., 0.) * s, vec3(7., 6., 7.) * s), vec3(.84, .71, .51)), 5.); return join(d, vec4(ring(p, c + vec3(0., 26.5, 0.) * s, 5.6 * s, 1.5), RED)); }
vec4 churn(vec3 p, vec3 c) { vec3 m = vec3(.62, .70, .79); vec4 d = vec4(post(p, c + vec3(0., 15., 0.), 11., 15., 2.), m); d = blend(d, vec4(post(p, c + vec3(0., 34., 0.), 6.5, 6., 1.), m), 5.); return join(d, vec4(post(p, c + vec3(0., 41., 0.), 8., 2., 1.), m * 1.15)); }
vec4 gift(vec3 p, vec3 c, vec3 h, vec3 paper, vec3 tie) {
  vec3 q = p - c - vec3(0., h.y, 0.); vec4 d = vec4(box3(q, vec3(0.), h, 1.5), min(abs(q.x), abs(q.z)) < 2.4 ? tie : paper); q.y -= h.y; q.x = abs(q.x);
  return join(d, vec4(ball(q, vec3(4., 2.6, 0.), vec3(4.6, 3., 2.4)), tie));
}
vec4 load(vec3 p) {
  if (uXmas > .5 && uKind > .5) { if (uKind > 1.5 && uKind < 2.5) p.x = -p.x - 16.; vec4 d = gift(p, vec3(-24., 27., 0.), vec3(18., 9. + 5. * uKind, 16.), uKind > 2.5 ? BRASS : GREEN, uKind > 2.5 ? GREEN : CREAM); d = join(d, gift(p, vec3(13., 27., 0.), vec3(13., 21. - 4. * uKind, 13.), RED, uKind < 1.5 ? BRASS : CREAM)); return uKind > 1.5 ? join(d, gift(p, vec3(-3., 52., 0.), vec3(0.1), RED, RED)) : d; }
  if (uXmas > .5) { vec4 d = gift(p, vec3(-28., 27., 0.), vec3(16., 13., 15.), RED, CREAM); d = join(d, gift(p, vec3(8., 27., 4.), vec3(15., 9., 14.), GREEN, BRASS)); d = join(d, gift(p, vec3(-26., 53., 0.), vec3(11., 8., 10.), BRASS, RED)); return join(d, gift(p, vec3(9., 45., 3.), vec3(9., 10., 9.), vec3(.40, .56, .77), CREAM)); }
  if (uKind < .5) return firewood(p); if (uKind < 1.5) return join(sack(p, vec3(-26., 26., 0.), 1.1), sack(p, vec3(12., 26., 3.), .9)); if (uKind < 2.5) return vec4(box3(p, vec3(-34., 28.5, 0.), vec3(14., 2.4, 19.), 1.5), RED); return join(churn(p, vec3(-28., 26., 0.)), churn(p, vec3(4., 26., 0.)));
}
vec4 model(vec3 p) { vec4 d = join(runners(p), struts(p)); d = join(d, slats(p)); d = join(d, rope(p)); return uOn > .5 ? join(d, load(p)) : d; }` };

const stall: PropModel = {
  id: 'stall', name: 'Market stall', frame: 230, centre: 72, box: [184, 154, 30], shade: [76, 20],
  parts: /* glsl */ `
vec3 cloth() { return uKind < .5 ? RED : uKind < 1.5 ? GREEN : uKind < 2.5 ? vec3(.40, .56, .77) : vec3(.90, .64, .26); }
vec4 posts(vec3 p) { vec3 q = vec3(abs(p.x), p.y, abs(p.z)); float h = p.z > 0. ? 50. : 60.; return vec4(box3(q, vec3(68., h, 26.), vec3(3.6, h, 3.6), 1.), DARKWOOD * 1.15); }
vec4 counter(vec3 p) { float b = abs(fract(p.x / 15.) - .5) * 2.; vec4 d = vec4(box3(p, vec3(0., 21., 22.), vec3(68., 21., 3.), 1.), WOOD * mix(1.05, .72, smoothstep(.84, .95, b))); d = join(d, vec4(box3(vec3(abs(p.x), p.yz), vec3(66., 21., 0.), vec3(3., 21., 22.), 1.), WOOD * .9)); return join(d, vec4(box3(p, vec3(0., 44., 14.), vec3(76., 3.4, 20.), 1.5), vec3(.87, .67, .43))); }
vec4 awning(vec3 p) {
  float s = step(.5, fract(p.x / 27.)); vec3 c = mix(cloth(), CREAM, s); vec2 q = vec2(p.z + 4., p.y - 116.), r = vec2(dot(q, vec2(.92, -.39)), dot(q, vec2(.39, .92)));
  vec4 d = vec4(box3(vec3(p.x, r.y, r.x), vec3(0.), vec3(80., 2.4, 44.), 1.5), c);
  float k = fract(p.x / 13.5) - .5; d = join(d, vec4(max(box3(p, vec3(0., 95., 38.), vec3(80., 9., 1.6), 1.), 88. + 26. * k * k - p.y), c));
  return uSnow > .05 ? join(d, vec4(box3(vec3(p.x, r.y, r.x), vec3(0., 2.5 + 3.5 * uSnow, -6. + 3. * sin(p.x * .13)), vec3(79., 3.5 * uSnow + .5, 36.), 3. * uSnow + .5), SNOW)) : d;
}
vec4 jars(vec3 p) { float k = clamp(floor(p.x / 14. + .5), 1., 4.); vec3 at = vec3(k * 14., 47., 14.); vec4 d = vec4(post(p, at + vec3(0., 7., 0.), 5.2, 7., 2.), k < 1.5 ? RED : k < 2.5 ? BRASS : k < 3.5 ? vec3(.56, .72, .46) : vec3(.80, .52, .30)); return join(d, vec4(post(p, at + vec3(0., 15., 0.), 4.6, 2., 1.), DARKWOOD)); }
vec4 loaves(vec3 p) { float k = clamp(floor((p.x + 34.) / 14. + .5), -1., 1.); vec4 d = vec4(ball(p, vec3(-34. + k * 14., 53., 16.), vec3(6.6, 6., 11.)), vec3(.80, .52, .27)); return join(d, vec4(box3(p, vec3(-34., 48.5, 15.), vec3(24., 3., 15.), 1.5), WOOD * .8)); }
vec4 lamps(vec3 p) { vec3 q = vec3(abs(p.x) - 40., p.y - 82., p.z - 30.); return join(vec4(ball(q, vec3(0.), vec3(5., 6.5, 5.)), lamp(BRASS * .7)), vec4(bone(q, vec3(0., 6., 0.), vec3(0., 16., 0.), .7, .7), INK)); }
vec4 garland(vec3 p) { float y = 38. - 9. * abs(sin(p.x * .0425)); vec4 d = vec4(max(length(vec2(p.y - y, p.z - 27.)) - 3.6 - .8 * sin(p.x * 1.2), abs(p.x) - 72.) * .8, GREEN); float k = clamp(floor(p.x / 18. + .5), -3., 3.); return join(d, vec4(length(p - vec3(k * 18., 36. - 9. * abs(sin(k * .765)), 32.)) - 3., uOn > .5 ? bulbs(k + 5.) : RED)); }
vec4 model(vec3 p) { vec4 d = join(posts(p), counter(p)); d = join(d, awning(p)); if (uOn > .5) { d = join(d, jars(p)); d = join(d, loaves(p)); } d = join(d, lamps(p)); if (uXmas > .5) d = join(d, garland(p)); return d; }` };

const bridge: PropModel = {
  id: 'bridge', name: 'Bridge', frame: 330, centre: 26, box: [316, 74, 46], shade: [0, 0],
  parts: /* glsl */ `
// Kinds: 0 whole, 1 everything but the near rail, 2 only the near rail, so people can cross between them. 3 has lanterns.
vec4 deck(vec3 p) { float b = abs(fract(p.x / 15.) - .5) * 2., k = floor(p.x / 15.); vec4 d = vec4(box3(p, vec3(0., -3., 0.), vec3(146., 4., 62.), 1.5), vec3(.80, .57, .36) * mix(.86, 1.1, hash1(k + 40.)) * mix(1., .6, smoothstep(.86, .95, b))); return join(d, vec4(box3(vec3(p.xy, abs(p.z)), vec3(0., -11., 58.), vec3(142., 6., 5.), 2.), DARKWOOD)); }
vec4 piles(vec3 p) { vec3 q = vec3(abs(p.x), p.y, abs(p.z)); return vec4(bone(q, vec3(56., -30., 56.), vec3(56., -6., 56.), 7., 6.), DARKWOOD * .85); }
vec4 rail(vec3 p, float z) {
  float k = clamp(floor(p.x / 46. + .5), -3., 3.); vec3 q = vec3(p.x - k * 46., p.y, p.z - z);
  vec4 d = vec4(box3(q, vec3(0., 19., 0.), vec3(4.6, 22., 4.6), 1.5), DARKWOOD * 1.15); d = join(d, vec4(min(bone(p, vec3(-142., 32., z), vec3(142., 32., z), 3.4, 3.4), bone(p, vec3(-142., 16., z), vec3(142., 16., z), 2.6, 2.6)), WOOD));
  if (uSnow > .2) d = join(d, vec4(ball(q, vec3(0., 42., 0.), vec3(6.5, 4.5 * uSnow, 6.5)), SNOW));
  if (uXmas > .5) { float s = sin((p.x / 46.) * 3.1416), y = 34. - 9. * abs(cos((p.x / 46.) * 3.1416 + 1.5708)); d = join(d, vec4(max(length(vec2(p.y - y, p.z - z - 4.5)) - 3. - .7 * sin(p.x * 1.4), abs(p.x) - 138.) * .75, GREEN)); d = join(d, vec4(ball(q, vec3(0., 34., 6.), vec3(6., 3.6, 2.6)), RED)); }
  return d;
}
vec4 lanterns(vec3 p) { vec3 q = vec3(abs(p.x) - 138., p.y - 52., abs(p.z) - 58.); return join(vec4(box3(q, vec3(0.), vec3(5., 7., 5.), 1.), lamp(vec3(.42, .50, .60))), vec4(box3(q, vec3(0., 9., 0.), vec3(7., 2.4, 7.), 1.), vec3(.27, .25, .33))); }
vec4 model(vec3 p) {
  if (uKind > 1.5 && uKind < 2.5) return rail(p, 58.);
  vec4 d = join(deck(p), piles(p)); d = join(d, rail(p, -58.)); if (uKind < .5 || uKind > 2.5) d = join(d, rail(p, 58.)); if (uKind > 2.5) d = join(d, lanterns(p)); return d;
}` };

const rock: PropModel = {
  id: 'rock', name: 'Boulder', frame: 134, centre: 22, box: [122, 72, 18], shade: [44, 13], step: 0.7,
  parts: /* glsl */ `
// Kinds: 0 one big, 1 a pair, 2 a low slab, 3 a standing stone. Lit ones have crystals in them.
vec4 lump(vec3 p, vec3 c, vec3 r, float s) {
  float d = ball(p, c, r); vec3 q = (p - c) / r;
  // Flat faces chipped off the round.
  for (int i = 0; i < 9; i++) { float f = float(i) + s * 7.; vec3 n = normalize(vec3(hash1(f) - .5, hash1(f + 3.3) * .8 - .1, hash1(f + 8.1) - .5)); d = max(d, (dot(q, n) - .60) * min(r.x, r.y)); }
  return vec4(d - 1.5, STONE * mix(.86, 1.12, noise3(p * .11 + s)));
}
vec4 crystals(vec3 p) { vec4 d = vec4(1e3, CREAM); for (int i = 0; i < 3; i++) { float f = float(i); vec3 a = vec3(18. + f * 7., 2., 20. - f * 6.), b = a + vec3(4. + f * 3., 24. - f * 6., 5.); d = join(d, vec4(max(bone(p, a, b, 5., 1.2), -p.y), 2. + mix(vec3(.45, .74, .95), vec3(.80, .95, 1.), step(b.x, p.x + 3.)))); } return d; }
vec4 holly(vec3 p) { vec3 q = p - vec3(-20., 14., 30.); vec4 d = vec4(min(ball(q, vec3(-6., 0., 0.), vec3(7.5, 3.4, 2.5)), ball(q, vec3(6., 2., 0.), vec3(7.5, 3.4, 2.5))), GREEN); return join(d, vec4(min(length(q - vec3(-1.5, 0., 3.)) - 2.7, length(q - vec3(2.5, 3., 3.)) - 2.7), RED)); }
vec4 model(vec3 p) {
  vec4 d; if (uKind < .5) d = lump(p, vec3(0., 16., 0.), vec3(40., 34., 32.), 1.); else if (uKind < 1.5) { d = lump(p, vec3(-15., 14., 0.), vec3(30., 28., 26.), 2.); d = join(d, lump(p, vec3(24., 8., 12.), vec3(20., 17., 18.), 3.)); } else if (uKind < 2.5) d = lump(p, vec3(0., 6., 0.), vec3(48., 17., 34.), 4.); else d = lump(p, vec3(0., 26., 0.), vec3(24., 40., 20.), 5.);
  if (uOn > .5) d = join(d, crystals(p)); if (uXmas > .5) d = join(d, holly(p)); return d;
}` };

const peak: PropModel = {
  id: 'peak', name: 'Mountain', frame: 900, centre: 250, dust: false, fixed: 1500, box: [856, 650, 120], shade: [0, 0], step: 0.5,
  parts: /* glsl */ `
// Kinds: 0 to 3 are different mountains. Lit ones catch the last sun.
// Sharp folds run down from the top, so light and shade fall in clean planes.
float fold(float x) { return abs(fract(x) - .5) * 2.; }
float cone(vec2 q, float R, float seed) {
  float r = length(q) / R, a = atan(q.y, q.x) / 6.2832;
  float cut = fold(a * 5. + seed + r * .22) * .30 + fold(a * 11. + seed * 2.3 - r * .5) * .13 + (noise3(vec3(q * .022, seed)) - .5) * .10;
  return 1. - r * (1. + cut * smoothstep(.04, .5, r)) - .10 * fold(r * 3. + a * 2. + seed) * smoothstep(.1, .5, r);
}
float height_(vec2 p) {
  float s = uKind * 2.37 + .4; vec2 o = vec2(uKind < .5 ? 190. : uKind < 1.5 ? -185. : uKind < 2.5 ? 150. : -150., 30.);
  float main_ = 560. * cone(p + vec2(o.x * .35, 0.), 330., s), side = (330. + 45. * fract(uKind * .37)) * cone(p - o, 225., s + 3.1);
  return max(main_, side) - 4.;
}
vec4 model(vec3 p) {
  if (p.y > 600.) return vec4(p.y - 590., SNOW); float r = length(p.xz); if (r > 415.) return vec4(r - 405., SNOW);
  float h = height_(p.xz), d = (p.y - h) * .5, a = atan(p.z, p.x) / 6.2832;
  vec3 rock = vec3(.47, .48, .66) * mix(.88, 1.12, fold(p.y * .011 + noise3(p * .02) * .8));
  // The snow line is jagged and runs lower in the gullies.
  float line = mix(520., 215., min(uSnow, 1.)) - 110. * fold(a * 11. + uKind) - 60. * fold(a * 23. + 1.) + 60. * noise3(p * .03);
  vec3 c = mix(rock, SNOW, smoothstep(line, line + 5., p.y));
  c = mix(c, SNOW * .97, smoothstep(.70, .74, noise3(vec3(p.x * .045, p.y * .013, p.z * .045))) * min(uSnow, 1.));
  if (uOn > .5) c = mix(c, c * vec3(1.1, .84, .78), smoothstep(230., 430., p.y));
  return vec4(max(d, -p.y), c);
}` };

/** Every solid model in the valley. */
export const MODELS = { pine, birch, cottage, tower, lantern, snowman, campfire, bench, well, sled, stall, bridge, rock, peak };
export type ModelId = keyof typeof MODELS;
