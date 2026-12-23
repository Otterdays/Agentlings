import type { PropModel } from '../world/solidProp';

/**
 * Indoor furniture built to the Deer v2 standard: solid 3D forms, one function per part,
 * warm cabin wood and wool, three tones and ink. Rendered once per zoom and cached.
 */

const desk: PropModel = {
  id: 'furn-desk', name: 'Desk', frame: 230, centre: 38, box: [194, 114, 52], shade: [90, 26], dust: false,
  parts: /* glsl */ `
// Kinds pick the fabric panel colour (0..5). uOn powers the lamp, panel and LED.
vec3 panelCol() {
  if (uOn < .5) return vec3(.50, .45, .43);
  if (uKind < .5) return vec3(.79, .46, .42);
  if (uKind < 1.5) return vec3(.85, .63, .36);
  if (uKind < 2.5) return vec3(.50, .62, .47);
  if (uKind < 3.5) return vec3(.49, .59, .71);
  if (uKind < 4.5) return vec3(.73, .54, .62);
  return vec3(.79, .60, .42);
}
vec4 partitions(vec3 p) {
  // Back frame + fabric panel.
  vec4 d = vec4(box3(p, vec3(0., 46., -34.), vec3(90., 34., 4.5), 2.), WOOD);
  vec3 pc = panelCol();
  // Pinned sticky notes on the fabric front.
  if (p.z > -31.5 && abs(p.x) > 36. && abs(p.x) < 76. && p.y > 46. && p.y < 68.) {
    float sx = abs(p.x) - 56.;
    if (abs(sx - 10.) < 6.5 && abs(p.y - 59.) < 6.5) pc = p.x < 0. ? vec3(1., .89, .54) : vec3(.81, .90, .77);
    if (abs(sx + 10.) < 6.5 && abs(p.y - 55.) < 6.5) pc = p.x < 0. ? vec3(.97, .77, .74) : vec3(.98, .95, .86);
  }
  d = join(d, vec4(box3(p, vec3(0., 46., -31.2), vec3(82., 28., 2.5), 1.4), pc));
  // Side panels.
  vec3 m = vec3(abs(p.x), p.yz);
  d = join(d, vec4(box3(m, vec3(86., 34., 2.), vec3(4.5, 34., 38.), 2.), vec3(.70, .45, .25)));
  return join(d, vec4(box3(m, vec3(86., 18., 39.), vec3(4.5, 18., 3.), 1.5), DARKWOOD));
}
vec4 deskTop(vec3 p) {
  vec4 d = vec4(box3(p, vec3(0., 30., -7.), vec3(82., 4.2, 26.), 2.), vec3(.85, .63, .39));
  d = join(d, vec4(box3(p, vec3(0., 22., -7.), vec3(80., 5., 24.), 1.5), vec3(.57, .35, .19)));
  // Power LED on front right edge.
  vec3 led = uOn > .5 ? 2. + vec3(.55, .94, .54) : vec3(.42, .29, .24);
  return join(d, vec4(length(p - vec3(66., 26., 18.5)) - 2.4, led));
}
vec4 monitor(vec3 p) {
  vec4 d = vec4(box3(p, vec3(0., 36., -18.), vec3(14., 2., 7.), 1.), vec3(.42, .36, .38));
  d = join(d, vec4(box3(p, vec3(0., 44., -20.), vec3(4.5, 8., 3.), 1.), vec3(.36, .30, .32)));
  d = join(d, vec4(box3(p, vec3(0., 61., -18.), vec3(32., 20., 3.2), 2.5), vec3(.30, .25, .28)));
  vec3 sc = uOn > .5 ? 2. + vec3(.16, .36, .39) : vec3(.14, .11, .15);
  return join(d, vec4(box3(p, vec3(0., 61., -15.4), vec3(28., 16., 1.), .8), sc));
}
vec4 keyboard(vec3 p) {
  vec4 d = vec4(box3(p, vec3(0., 35.2, 5.), vec3(22., 1.8, 6.5), 1.), CREAM);
  float keys = box3(p, vec3(0., 36.8, 5.), vec3(19., .9, 4.5), .4);
  if (keys < .5) d.yzw = mix(CREAM, vec3(.71, .64, .56), step(.4, fract(p.x * .22)) * step(.3, fract(p.z * .35)));
  return d;
}
vec4 deskLamp(vec3 p) {
  vec3 q = p - vec3(-58., 34., -10.);
  vec4 d = vec4(post(q, vec3(0., 1.5, 0.), 9., 1.8, 1.), DARKWOOD);
  d = join(d, vec4(bone(q, vec3(0., 2., 0.), vec3(0., 21., 0.), 2., 1.6), BRASS));
  // Tapered shade.
  float h = clamp((q.y - 19.) / 15., 0., 1.), r = mix(13., 7.5, h);
  float shade = max(length(q.xz) - r, abs(q.y - 26.5) - 7.5) * .85;
  return join(d, vec4(shade, uOn > .5 ? GLOW : vec3(.64, .58, .54)));
}
vec4 mug(vec3 p) {
  vec3 q = p - vec3(52., 34., 2.);
  vec4 d = vec4(post(q, vec3(0., 7., 0.), 6.2, 7., 1.2), uXmas > .5 ? (abs(q.y - 7.) < 1.6 ? vec3(.98, .96, .92) : RED) : CREAM);
  d = join(d, vec4(length(vec2(length(q.xy - vec2(6.5, 7.)) - 3.6, q.z)) - 1.2, uXmas > .5 ? RED : CREAM));
  if (uXmas > .5) {
    float c = min(bone(q, vec3(1., 11., 0.), vec3(1., 24., 0.), 1.6, 1.6), length(vec2(length(q.xy - vec2(5., 24.)) - 4., q.z)) - 1.6);
    c = max(c, 13. - q.y);
    vec3 stripe = sin((q.y + q.x) * 1.6) > 0. ? RED : vec3(.98, .97, .95);
    d = join(d, vec4(c, stripe));
  }
  return d;
}
vec4 model(vec3 p) {
  vec4 d = join(partitions(p), deskTop(p));
  d = join(d, monitor(p));
  d = join(d, keyboard(p));
  d = join(d, deskLamp(p));
  return join(d, mug(p));
}` };

const chair: PropModel = {
  id: 'furn-chair', name: 'Office chair', frame: 84, centre: 22, box: [50, 50, 16], shade: [22, 8], dust: false,
  parts: /* glsl */ `
// Kinds: 0 whole chair, 1 base & seat only, 2 backrest (front), 3 backrest (behind).
vec3 fabric() {
  if (uOn < .5) return vec3(.50, .45, .43);
  if (uKind < .5) return vec3(.79, .46, .42);
  return vec3(.50, .62, .47);
}
vec4 base(vec3 p) {
  vec4 d = vec4(post(p, vec3(0., 8., 0.), 2.8, 7., .6), vec3(.32, .27, .30));
  for (int i = 0; i < 5; i++) {
    float a = float(i) * 1.2566 + .3;
    vec3 tip = vec3(cos(a) * 14., 3., sin(a) * 14.);
    d = join(d, vec4(bone(p, vec3(0., 5., 0.), tip, 2.2, 1.6), vec3(.28, .23, .26)));
    d = join(d, vec4(length(p - tip + vec3(0., 1., 0.)) - 2.6, vec3(.22, .18, .20)));
  }
  return join(d, vec4(box3(p, vec3(0., 16., 0.), vec3(17.5, 4.2, 15.5), 3.6), fabric()));
}
vec4 back(vec3 p, float z) {
  vec4 d = vec4(bone(p, vec3(0., 15., z * .7), vec3(0., 28., z), 2.5, 2.2), vec3(.32, .27, .30));
  return join(d, vec4(box3(p, vec3(0., 34., z), vec3(17., 12., 4.2), 4.2), fabric()));
}
vec4 model(vec3 p) {
  if (uKind > 1.5 && uKind < 2.5) return back(p, 13.);
  if (uKind > 2.5) return back(p, -13.);
  vec4 d = base(p);
  if (uKind < .5) d = join(d, back(p, -13.));
  return d;
}` };

const armchair: PropModel = {
  id: 'furn-armchair', name: 'Armchair', frame: 116, centre: 28, box: [84, 64, 20], shade: [40, 12], dust: false,
  parts: /* glsl */ `
// Kinds: 0 pine green, 1 berry red, 2 warm ochre, 3 slate blue.
vec3 cloth() {
  if (uKind < .5) return vec3(.31, .50, .42);
  if (uKind < 1.5) return vec3(.72, .29, .26);
  if (uKind < 2.5) return vec3(.80, .57, .31);
  return vec3(.39, .50, .63);
}
vec4 legs(vec3 p) {
  vec3 m = vec3(abs(p.x), p.y, abs(p.z));
  return vec4(bone(m, vec3(26., 0., 18.), vec3(24., 10., 16.), 3., 3.6), DARKWOOD);
}
vec4 body(vec3 p) {
  vec3 col = cloth(), light = min(vec3(1.), col * 1.2 + .04);
  vec4 d = vec4(box3(p, vec3(0., 34., -16.), vec3(31., 24., 10.), 8.), col);
  // Seat cushion.
  d = blend(d, vec4(box3(p, vec3(0., 16., 3.), vec3(26., 8.5, 21.), 5.5), light), 2.);
  // Rolled armrests.
  vec3 m = vec3(abs(p.x), p.yz);
  d = blend(d, vec4(box3(m, vec3(30., 22., 2.), vec3(8.5, 13., 23.), 6.5), col), 2.5);
  return d;
}
vec4 pillow(vec3 p) {
  vec3 q = p - vec3(-12., 29., -4.);
  q = vec3(q.x * .92 - q.y * .38, q.x * .38 + q.y * .92, q.z);
  vec3 col = uXmas > .5 ? (abs(q.x) < 2. || abs(q.y) < 2. ? CREAM : RED) : CREAM;
  return vec4(ball(q, vec3(0.), vec3(10., 9.5, 5.5)), col);
}
vec4 model(vec3 p) {
  vec4 d = join(legs(p), body(p));
  if (uOn > .5) d = join(d, pillow(p));
  return d;
}` };

const table: PropModel = {
  id: 'furn-table', name: 'Coffee table', frame: 120, centre: 16, box: [96, 38, 22], shade: [44, 12], dust: false,
  parts: /* glsl */ `
// Oval cabin coffee table with books, mug and Christmas cookies.
vec4 legs(vec3 p) {
  vec3 m = vec3(abs(p.x), p.y, abs(p.z));
  float l = bone(m, vec3(28., 0., 10.), vec3(26., 18., 9.), 3., 3.6);
  l = min(l, bone(p, vec3(-27., 6., 0.), vec3(27., 6., 0.), 2., 2.));
  return vec4(l, DARKWOOD);
}
vec4 topSlab(vec3 p) {
  vec3 q = p - vec3(0., 20., 0.);
  float d = max(length(q.xz / vec2(43., 21.)) - 1., abs(q.y) / 3.8 - 1.) * 3.8;
  d = max(ball(q, vec3(0.), vec3(44., 5.2, 22.)), abs(q.y) - 3.6);
  vec3 c = q.y > .5 ? vec3(.85, .63, .39) : vec3(.56, .34, .18);
  return vec4(d, c);
}
vec4 books(vec3 p) {
  vec4 d = vec4(box3(p, vec3(-16., 25.5, -2.), vec3(11., 2.4, 7.5), .8), vec3(.36, .48, .65));
  vec3 q = p - vec3(-14., 30., -1.); q = vec3(q.x * .97 + q.z * .24, q.y, -q.x * .24 + q.z * .97);
  return join(d, vec4(box3(q, vec3(0.), vec3(10., 2.2, 6.8), .8), uKind > 1.5 ? GREEN : CREAM));
}
vec4 mug(vec3 p) {
  vec3 q = p - vec3(12., 23.6, -2.);
  vec4 d = vec4(post(q, vec3(0., 5.2, 0.), 5.2, 5.2, 1.), CREAM);
  if (q.y > 9.4 && length(q.xz) < 4.2) d.yzw = uOn > .5 ? vec3(.38, .21, .14) : CREAM * .85;
  return join(d, vec4(length(vec2(length(q.xy - vec2(5.4, 5.2)) - 2.8, q.z)) - 1., CREAM));
}
vec4 cookies(vec3 p) {
  vec3 q = p - vec3(28., 24.4, 5.);
  vec4 d = vec4(post(q, vec3(0., .8, 0.), 8.5, 1., .6), vec3(.98, .97, .94));
  d = join(d, vec4(ball(q, vec3(-2.5, 2.5, 0.), vec3(3.4, 1.8, 3.4)), vec3(.79, .53, .27)));
  return join(d, vec4(ball(q, vec3(3., 2.5, 1.5), vec3(3.2, 1.8, 3.2)), vec3(.72, .45, .22)));
}
vec4 model(vec3 p) {
  vec4 d = join(legs(p), topSlab(p));
  if (uOn > .5) { d = join(d, books(p)); d = join(d, mug(p)); }
  if (uXmas > .5) d = join(d, cookies(p));
  return d;
}` };

const board: PropModel = {
  id: 'furn-board', name: 'Planning board', frame: 148, centre: 44, box: [122, 92, 18], shade: [56, 10], dust: false,
  parts: /* glsl */ `
// Standing whiteboard with flowchart notes and marker tray.
vec4 stand(vec3 p) {
  vec3 m = vec3(abs(p.x), p.yz);
  float d = box3(m, vec3(46., 12., 0.), vec3(3.5, 13., 3.5), 1.);
  d = min(d, box3(m, vec3(46., 2.5, 0.), vec3(6., 2.5, 11.), 1.5));
  return vec4(d, DARKWOOD);
}
vec4 frame(vec3 p) {
  vec4 d = vec4(box3(p, vec3(0., 54., 0.), vec3(56., 33., 3.6), 2.), WOOD);
  vec3 face = vec3(.99, .98, .95);
  if (p.z > 1.5 && abs(p.x) < 48. && abs(p.y - 54.) < 26.) {
    // Three flowchart boxes when on.
    if (uOn > .5) {
      if (abs(abs(p.x + 30.) - 10.) < 1.2 && abs(p.y - 66.) < 7. || abs(p.x + 30.) < 10. && abs(abs(p.y - 66.) - 6.5) < 1.2) face = RED;
      if (abs(abs(p.x) - 10.) < 1.2 && abs(p.y - 48.) < 7. || abs(p.x) < 10. && abs(abs(p.y - 48.) - 6.5) < 1.2) face = GREEN;
      if (abs(abs(p.x - 30.) - 10.) < 1.2 && abs(p.y - 66.) < 7. || abs(p.x - 30.) < 10. && abs(abs(p.y - 66.) - 6.5) < 1.2) face = vec3(.29, .46, .66);
      if (abs(p.y - 40.) < 1.2 && p.x > -40. && p.x < -16.) face = vec3(.70, .64, .56);
    }
  }
  d = join(d, vec4(box3(p, vec3(0., 54., 1.8), vec3(50., 27., 2.), 1.), face));
  // Marker tray and two markers.
  d = join(d, vec4(box3(p, vec3(0., 22., 6.5), vec3(24., 2.5, 4.), 1.), BRASS));
  d = join(d, vec4(bone(p, vec3(-13., 25.5, 6.5), vec3(-3., 25.5, 6.5), 1.6, 1.6), RED));
  return join(d, vec4(bone(p, vec3(3., 25.5, 6.5), vec3(13., 25.5, 6.5), 1.6, 1.6), vec3(.29, .46, .66)));
}
vec4 holly(vec3 p) {
  vec3 m = vec3(abs(p.x), p.yz) - vec3(48., 87., 3.);
  vec4 d = vec4(min(ball(m, vec3(-5., 0., 0.), vec3(6., 3., 2.5)), ball(m, vec3(4., -2., 0.), vec3(5.5, 3., 2.5))), GREEN);
  return join(d, vec4(length(m - vec3(0., -1., 2.)) - 2.2, RED));
}
vec4 model(vec3 p) {
  vec4 d = join(stand(p), frame(p));
  if (uXmas > .5) d = join(d, holly(p));
  return d;
}` };

const coffee: PropModel = {
  id: 'furn-coffee', name: 'Coffee bar', frame: 196, centre: 42, box: [168, 96, 26], shade: [78, 14], dust: false,
  parts: /* glsl */ `
// Timber cabinet, stone counter, espresso machine, mugs and bean jar.
vec4 cabinet(vec3 p) {
  vec4 d = vec4(box3(p, vec3(0., 22., 0.), vec3(75., 22., 20.), 2.5), vec3(.57, .35, .19));
  for (int i = -1; i <= 1; i++) {
    float x = float(i) * 48.;
    d = join(d, vec4(box3(p, vec3(x, 22., 19.5), vec3(21., 15., 1.8), 1.4), vec3(.66, .42, .22)));
    d = join(d, vec4(length(p - vec3(x, 23., 22.5)) - 2.4, BRASS));
  }
  // Stone countertop.
  return join(d, vec4(box3(p, vec3(0., 46., 0.), vec3(80., 4.2, 23.), 2.), vec3(.89, .81, .67)));
}
vec4 machine(vec3 p) {
  vec3 q = p - vec3(-18., 50., -2.);
  vec3 bodyCol = uKind > 1.5 ? vec3(.31, .50, .42) : vec3(.73, .27, .24);
  float body = max(box3(q, vec3(0., 21., 0.), vec3(21., 21., 15.), 3.5), -box3(q, vec3(0., 11., 9.), vec3(14., 10., 10.), 1.5));
  vec4 d = vec4(body, bodyCol);
  // Cup under the spout.
  d = join(d, vec4(post(q, vec3(0., 7., 8.), 5.5, 5.5, 1.), CREAM));
  // Power lights.
  vec3 l1 = uOn > .5 ? 2. + vec3(.55, .94, .54) : vec3(.35, .28, .28);
  vec3 l2 = uOn > .5 ? 2. + vec3(.95, .76, .31) : vec3(.35, .28, .28);
  d = join(d, vec4(length(q - vec3(-9., 31., 15.2)) - 2.6, l1));
  return join(d, vec4(length(q - vec3(2., 31., 15.2)) - 2.6, l2));
}
vec4 jarsAndMugs(vec3 p) {
  // Ceramic bean jar on left.
  vec3 j = p - vec3(-58., 50., 2.);
  vec4 d = vec4(post(j, vec3(0., 11., 0.), 8.5, 11., 2.), CREAM);
  d = join(d, vec4(post(j, vec3(0., 23., 0.), 9.2, 2.5, 1.2), DARKWOOD));
  // Three mugs on right.
  for (int i = 0; i < 3; i++) {
    vec3 m = p - vec3(18. + float(i) * 18., 50., 4.);
    vec3 col = i == 0 ? RED : i == 1 ? (uXmas > .5 ? GREEN : vec3(.88, .63, .23)) : vec3(.36, .48, .65);
    d = join(d, vec4(post(m, vec3(0., 6., 0.), 5.8, 6., 1.2), col));
  }
  return d;
}
vec4 model(vec3 p) { return join(join(cabinet(p), machine(p)), jarsAndMugs(p)); }` };

const longtable: PropModel = {
  id: 'furn-longtable', name: 'Long table', frame: 310, centre: 22, box: [292, 68, 30], shade: [142, 14], dust: false,
  parts: /* glsl */ `
// Heavy Lodge trestle table with mugs, festive runner and gingerbread house.
vec4 trestle(vec3 p) {
  vec3 m = vec3(abs(p.x), p.yz);
  float d = box3(m, vec3(118., 12., 0.), vec3(6.5, 13., 16.), 1.5);
  d = min(d, box3(p, vec3(0., 8., 0.), vec3(118., 3., 4.), 1.));
  return vec4(d, DARKWOOD);
}
vec4 plank(vec3 p) {
  vec4 d = vec4(box3(p, vec3(0., 24., 0.), vec3(138., 4., 22.), 2.), vec3(.85, .63, .39));
  return join(d, vec4(box3(p, vec3(0., 18., 0.), vec3(134., 4., 19.), 1.5), vec3(.57, .35, .19)));
}
vec4 mugs(vec3 p) {
  vec3 m = vec3(abs(p.x) - 102., p.y - 28., p.z - 2.);
  return vec4(post(m, vec3(0., 5.5, 0.), 5.4, 5.5, 1.), CREAM);
}
vec4 gingerbread(vec3 p) {
  // Draped red runner.
  vec3 rc = abs(abs(p.x) - 18.) < 2.2 ? CREAM : RED;
  vec4 d = vec4(box3(p, vec3(0., 28.4, 0.), vec3(24., .9, 23.), .6), rc);
  d = join(d, vec4(box3(p, vec3(0., 21., 22.8), vec3(24., 7.5, 1.), .6), rc));
  // Gingerbread walls.
  vec3 q = p - vec3(0., 29., 0.);
  vec3 wc = vec3(.72, .45, .22);
  if (abs(q.x) < 4.5 && q.y < 11. && q.z > 8.) wc = uOn > .5 ? GLOW : DARKWOOD;
  float wall = box3(q, vec3(0., 9.5, 0.), vec3(13., 9.5, 10.), 1.);
  d = join(d, vec4(wall, wc));
  // Snow-icing pitched roof.
  vec2 rp = vec2(abs(q.x), q.y - 26.);
  float roof = max(abs(dot(rp, vec2(.707, .707)) + 1.5) - 2.2, max(abs(q.x) - 18., abs(q.z) - 12.));
  return join(d, vec4(max(roof, 15. - q.y), vec3(.99, .97, .93)));
}
vec4 model(vec3 p) {
  vec4 d = join(trestle(p), plank(p));
  if (uOn > .5) d = join(d, mugs(p));
  if (uXmas > .5) d = join(d, gingerbread(p));
  return d;
}` };

const stool: PropModel = {
  id: 'furn-stool', name: 'Stool', frame: 56, centre: 12, box: [38, 28, 12], shade: [17, 6], dust: false,
  parts: /* glsl */ `
// Cushioned wooden stool for the Lodge long table.
vec4 legs(vec3 p) {
  vec3 m = vec3(abs(p.x), p.y, abs(p.z));
  float d = bone(m, vec3(11., 0., 10.), vec3(8., 16., 7.), 2.2, 2.4);
  return vec4(min(d, ring(p, vec3(0., 6., 0.), 9.5, 1.5)), DARKWOOD);
}
vec4 seat(vec3 p) {
  vec3 col = uKind < .5 ? vec3(.73, .34, .29) : uKind < 1.5 ? vec3(.31, .50, .42) : uKind < 2.5 ? vec3(.80, .57, .31) : vec3(.39, .50, .63);
  return vec4(post(p, vec3(0., 18., 0.), 14., 4.5, 3.2), col);
}
vec4 model(vec3 p) { return join(legs(p), seat(p)); }` };

const tree: PropModel = {
  id: 'furn-tree', name: 'Christmas tree', frame: 220, centre: 76, box: [148, 178, 28], shade: [64, 16], step: 0.78, dust: false,
  parts: /* glsl */ `
// Sculpted pine tree in a red pot with golden garland, baubles, star and wrapped gifts.
vec4 pot(vec3 p) {
  vec4 d = vec4(post(p, vec3(0., 14., 0.), 8., 14., 1.), DARKWOOD);
  float base = max(length(p.xz) - mix(15., 20., clamp(p.y / 18., 0., 1.)), abs(p.y - 9.) - 9.) * .9;
  d = join(d, vec4(base, RED));
  return join(d, vec4(post(p, vec3(0., 18., 0.), 21.5, 3.5, 1.6), vec3(.85, .35, .30)));
}
vec4 boughs(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < 4; i++) {
    float f = float(i), y0 = 20. + f * 33., h = 58. - f * 7., w = 62. - f * 12.;
    float u = clamp((p.y - y0) / h, 0., 1.), a = atan(p.x, p.z);
    float r = mix(w, 4., u) + (1. - u) * 4.5 * sin(a * 7. + f * 1.6);
    float cone = max((length(p.xz) - r) * .72, max(y0 - p.y, p.y - (y0 + h)));
    d = min(d, cone);
  }
  return vec4(d, mix(PINE, GREEN, smoothstep(30., 140., p.y)));
}
vec4 trimmings(vec3 p) {
  vec4 d = vec4(1e3, BRASS);
  // Golden garland rings + colourful baubles on each tier.
  for (int i = 0; i < 4; i++) {
    float f = float(i), y = 34. + f * 31., r = 50. - f * 11.;
    float a = atan(p.x, p.z), sag = sin(a * 5. + f) * 4.;
    d = join(d, vec4(length(vec2(length(p.xz) - r, p.y - y - sag)) - 2., BRASS));
    for (int j = 0; j < 4; j++) {
      float ba = float(j) * 1.57 + f * .7 + .3;
      vec3 at = vec3(cos(ba) * (r + 1.), y - 3. + sin(ba * 2.) * 4., sin(ba) * (r + 1.));
      vec3 col = mod(float(i + j), 3.) < .5 ? RED : mod(float(i + j), 3.) < 1.5 ? BRASS : vec3(.36, .56, .77);
      d = join(d, vec4(length(p - at) - 4.8, col));
    }
  }
  // Golden star at the top.
  vec3 s = p - vec3(0., 162., 0.);
  float sa = atan(s.y, s.x), sr = 9. + 4.5 * cos(sa * 5. - 1.57);
  float star = max(length(s.xy) - sr, abs(s.z) - 3.5) * .65;
  return join(d, vec4(star, uOn > .5 ? 2. + vec3(1., .86, .42) : BRASS));
}
vec4 gifts(vec3 p) {
  vec4 d = vec4(1e3, RED);
  for (int i = 0; i < 4; i++) {
    vec3 at = i == 0 ? vec3(-44., 11., 12.) : i == 1 ? vec3(-22., 8., 28.) : i == 2 ? vec3(40., 14., 8.) : vec3(20., 8., 28.);
    vec3 sz = i == 0 ? vec3(14., 11., 11.) : i == 1 ? vec3(10., 8., 9.) : i == 2 ? vec3(12., 14., 10.) : vec3(11., 8., 9.);
    vec3 col = i == 0 ? RED : i == 1 ? vec3(.36, .56, .77) : i == 2 ? vec3(.88, .63, .23) : GREEN;
    vec3 rib = i == 2 ? RED : CREAM;
    vec3 q = p - at;
    vec3 c = (abs(q.x) < 2.2 || abs(q.z) < 2.2 || abs(q.y) < 2.) ? rib : col;
    d = join(d, vec4(box3(q, vec3(0.), sz, 1.2), c));
  }
  return d;
}
vec4 model(vec3 p) {
  vec4 d = join(pot(p), boughs(p));
  if (uOn > .5 || uXmas > .5) d = join(d, trimmings(p));
  if (uXmas > .5) d = join(d, gifts(p));
  return d;
}` };

export const FURNITURE = { desk, chair, armchair, table, board, coffee, longtable, stool, tree } as const;
export type FurnitureId = keyof typeof FURNITURE;
export const FURNITURE_LIST: PropModel[] = Object.values(FURNITURE);
