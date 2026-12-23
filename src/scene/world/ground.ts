/**
 * The land: snow, river, pond, paths, cobbles and the sky behind the mountains.
 * One shader paints any rectangle of it. It is baked in tiles, never drawn per frame.
 */
import { oval, type C } from '../draw';
import { FOOT, HOUSE, PATH_HALF, PATHS, POND, RIVER, RIVER_HALF, SQUARES, type Line } from './map';
import { sharedGL, sharedProgram } from './solidProp';

const f = (n: number) => n.toFixed(1);
/** Every bent line, end to end, as x, y and how far along. A loop over these compiles far faster than writing them out. */
const LINES = [RIVER, ...PATHS], POINTS = LINES.flatMap((line) => { let along = 0; return line.map(([x, y], i) => { if (i) along += Math.hypot(x - line[i - 1][0], y - line[i - 1][1]); return [x, y, along]; }); });
const lineGLSL = (name: string, which: number) => {
  const line = LINES[which], from = LINES.slice(0, which).reduce((n, l) => n + l.length, 0), xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
  return `vec2 ${name}(vec2 p) { vec2 away = max(vec2(${f(Math.min(...xs))}, ${f(Math.min(...ys))}) - p, p - vec2(${f(Math.max(...xs))}, ${f(Math.max(...ys))})); float far = length(max(away, 0.)); vec2 b = vec2(far, 0.); if (far < 260.) { b.x = 1e4; for (int i = ${from}; i < ${from + line.length - 1}; i++) b = part(b, p, uLine[i], uLine[i + 1]); } return b; }`;
};

const GROUND = () => `precision highp float;
varying vec2 v; uniform vec2 uAt, uSpan; uniform float uPx; uniform vec3 uLine[${POINTS.length}];
const vec3 INK = vec3(.168, .10, .078), BLUEINK = vec3(.20, .26, .44);
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.; a *= .5; } return s; }
vec2 part(vec2 best, vec2 p, vec3 a, vec3 b) { vec2 ab = b.xy - a.xy, q = p - a.xy; float u = clamp(dot(q, ab) / dot(ab, ab), 0., 1.), d = length(q - ab * u); return d < best.x ? vec2(d, mix(a.z, b.z, u)) : best; }
${lineGLSL('riverLine', 0)}
${PATHS.map((_, i) => lineGLSL(`path${i}`, i + 1)).join('\n')}
float pathLine(vec2 p) { float d = 1e4; ${PATHS.map((_, i) => `d = min(d, path${i}(p).x);`).join(' ')} return d; }
float roundel(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; float k = length(q); return (k - 1.) * k / max(length(q / r), 1e-5); }
float squares(vec2 p) { return ${SQUARES.reduce((s, o) => `min(${s}, roundel(p, vec2(${f(o.x)}, ${f(o.y)}), vec2(${f(o.rx)}, ${f(o.ry)})))`, '1e4')}; }
float pond(vec2 p) { return roundel(p, vec2(${f(POND.x)}, ${f(POND.y)}), vec2(${f(POND.rx)}, ${f(POND.ry)})) + (noise(p * .0085) - .5) * 44.; }
// Long soft drifts, blown from the left.
float drift(vec2 p) { vec2 w = p + 60. * vec2(noise(p * .004), noise(p * .004 + 9.)); return fbm(w * vec2(.0042, .0098)) * 90. + noise(w * vec2(.016, .034)) * 9.; }
vec3 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 id = i; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = g + .5 + .36 * (vec2(hash(i + g), hash(i + g + 41.)) * 2. - 1.) - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; } return vec3(sqrt(b) - sqrt(a), hash(id + 7.), hash(id + 19.)); }
float ink(float d, float w) { return 1. - smoothstep(w * .5 - uPx * .6, w * .5 + uPx * .6, abs(d)); }
float in_(float d) { return 1. - smoothstep(-uPx * .7, uPx * .7, d); }

vec3 sky(vec2 p) {
  float h = clamp((${f(FOOT - 40)} - p.y) / 560., 0., 1.4);
  vec3 c = mix(vec3(1., .80, .74), vec3(.80, .66, .92), smoothstep(.12, .42, h)); c = mix(c, vec3(.34, .38, .78), smoothstep(.36, .8, h)); c = mix(c, vec3(.15, .18, .48), smoothstep(.75, 1.25, h));
  // Northern lights: hanging curtains, bright at the hem.
  for (int i = 0; i < 3; i++) {
    float k = float(i), x = p.x * .0016 + k * 2.1, hem = .60 + k * .15 + .11 * sin(x * 2.1 + k) + .05 * sin(x * 5.3 + k * 3.), up = h - hem;
    float ray = .55 + .45 * noise(vec2(p.x * .035 + 30. * hem, k * 8.)), glow = smoothstep(-.025, .02, up) * exp(-max(up, 0.) * 6.5) * ray * smoothstep(.25, .6, noise(vec2(x * 1.3, k * 5. + 2.)));
    c += glow * mix(vec3(.30, 1., .66), vec3(.62, .40, 1.), clamp(up * 4., 0., 1.)) * .75;
  }
  vec2 g = floor(p / 26.); float s = hash(g + 3.); vec2 at = (g + .25 + .5 * vec2(hash(g + 11.), hash(g + 23.))) * 26.;
  if (s > .72) c = mix(c, vec3(1., .98, .9), smoothstep(.5, .9, h) * (1. - smoothstep(1.1 * s, 1.1 * s + 1. + uPx, length(p - at))));
  return c;
}
vec3 snow(vec2 p, float river, float ice, float path, float cobble) {
  float e = 7., h = drift(p); vec2 g = vec2(drift(p + vec2(e, 0.)) - h, drift(p + vec2(0., e)) - h) / e;
  float slope = dot(g, vec2(-.55, -.83)) * -1.;
  // Banks beside water and worn ground dip toward it.
  float water = min(river, ice), worn = min(path, cobble);
  vec3 c = mix(vec3(.80, .87, .985), vec3(.945, .97, 1.), smoothstep(-.16, .10, slope)); c = mix(c, vec3(1.), smoothstep(.13, .30, slope) * .9); c = mix(c, vec3(.70, .79, .96), smoothstep(-.17, -.34, slope) * .75);
  // A few hand-drawn lines where the drifts fold.
  float crest = abs(fract(h * .055) - .5); c = mix(c, vec3(.66, .75, .94), (1. - smoothstep(.0, .012 + uPx * .01, crest)) * smoothstep(.5, .75, noise(p * .011 + 5.)) * .55);
  vec2 k = floor(p / 9.); float gl = hash(k + 1.); c = mix(c, vec3(1.), step(.975, gl) * (1. - smoothstep(.9, 1.5 + uPx, length(p - (k + .5) * 9.))));
  // Shade under the Lodge walls.
  vec2 q = abs(p - vec2(${f(HOUSE.x + HOUSE.w / 2 + 12)}, ${f(HOUSE.y + HOUSE.h / 2 + 16)})) - vec2(${f(HOUSE.w / 2)}, ${f(HOUSE.h / 2)}); float house = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  c *= mix(vec3(.60, .66, .84), vec3(1.), smoothstep(-10., 46., house));
  return c;
}
void main() {
  vec2 p = uAt + vec2(v.x * .5 + .5, .5 - v.y * .5) * uSpan;
  // Past the foot of the mountains there is only sky.
  float foot = ${f(FOOT - 30)} + 22. * noise(vec2(p.x * .01, 3.));
  if (p.y < foot) { gl_FragColor = vec4(sky(p), 1.); return; }
  float wob = (noise(p * .021) - .5) * 26.; vec2 rl = riverLine(p);
  float river = rl.x - ${f(RIVER_HALF)} + wob * .8 + 62. * (1. - smoothstep(${f(FOOT + 20)}, ${f(FOOT + 330)}, p.y)), ice = pond(p), path = pathLine(p) - ${f(PATH_HALF)} + wob * .7, cobble = squares(p) + wob * .5;
  vec3 c = snow(p, river, ice, path, cobble);

  // Trodden snow, with stones showing through.
  float worn = in_(path);
  if (path < 14.) {
    vec3 t = mix(vec3(.80, .79, .87), vec3(.88, .88, .95), noise(p * .06)); vec3 s = cells(p * vec2(.030, .046));
    if (s.y > .40) { float st = smoothstep(.10, .17, s.x); vec3 stone = mix(vec3(.60, .57, .64), vec3(.74, .70, .74), s.z); stone = mix(stone, stone * 1.14, smoothstep(.2, .45, s.x)); t = mix(t, mix(vec3(.42, .36, .46), stone, smoothstep(.12, .20, s.x)), st * smoothstep(-3., -12., path)); }
    t *= mix(vec3(.80, .82, .93), vec3(1.), smoothstep(-1., -12., path));
    c = mix(mix(c, vec3(1.), smoothstep(14., 5., path) * .8), t, worn);
  }
  // Cobbled squares, swept clean in the middle.
  if (cobble < 16.) {
    vec3 s = cells(p * vec2(.036, .056)); vec3 stone = mix(vec3(.60, .54, .60), vec3(.79, .72, .72), s.y); stone *= mix(.86, 1.10, smoothstep(.14, .5, s.x));
    vec3 t = mix(vec3(.36, .29, .37), stone, smoothstep(.07, .13, s.x)); float cover = smoothstep(.0, .22, fbm(p * .024) * 1.15 - .60 + smoothstep(-70., 0., cobble) * .42);
    t = mix(t, vec3(.93, .955, 1.), cover * .95); c = mix(c, t, in_(cobble));
  }
  // River.
  if (river < 34.) {
    float lit = dot(normalize(vec2(river - (riverLine(p + vec2(3., 0.)).x - ${f(RIVER_HALF)} + wob * .8), river - (riverLine(p + vec2(0., 3.)).x - ${f(RIVER_HALF)} + wob * .8)) + 1e-4), vec2(.55, .83));
    // Snow bank: a bright lip, shaded on the side away from the light.
    c = mix(c, mix(vec3(.72, .80, .96), vec3(1.), smoothstep(-.3, .5, lit)), smoothstep(30., 8., river) * .9);
    vec3 w = mix(vec3(.36, .62, .84), vec3(.20, .42, .70), smoothstep(-8., -52., river + (noise(p * .02) - .5) * 18.));
    float flow = noise(vec2(rl.y * .012, river * .11 + noise(vec2(rl.y * .01, 1.)) * 3.)); w = mix(w, vec3(.60, .83, .95), smoothstep(.70, .74, flow) * .7); w = mix(w, vec3(.15, .33, .60), smoothstep(.27, .22, flow) * .5);
    w *= mix(vec3(.62, .66, .82), vec3(1.), smoothstep(-1., -15., river + 7. * lit));
    // Ice along the edges.
    float shelf = river + 9. + (noise(p * .05) - .5) * 20.; w = mix(w, mix(vec3(.66, .84, .96), vec3(.82, .93, 1.), noise(p * .08)), in_(-shelf)); w = mix(w, vec3(.42, .60, .82), ink(shelf, 2.) * .7);
    c = mix(c, w, in_(river)); c = mix(c, BLUEINK, ink(river, 2.4) * .8);
  }
  // Frozen pond.
  if (ice < 34.) {
    c = mix(c, vec3(1.), smoothstep(30., 6., ice) * .85);
    vec3 w = mix(vec3(.66, .85, .97), vec3(.48, .71, .92), smoothstep(-20., -130., ice + (noise(p * .012) - .5) * 80.));
    float sheen = fract((p.x + p.y * 1.7) * .0021 + noise(p * .003) * .2); w = mix(w, vec3(.88, .96, 1.), smoothstep(.40, .42, sheen) * smoothstep(.52, .50, sheen) * .55); w = mix(w, vec3(.88, .96, 1.), smoothstep(.55, .56, sheen) * smoothstep(.59, .58, sheen) * .55);
    vec3 s = cells(p * vec2(.0058, .0105) + .25 * vec2(noise(p * .03), noise(p * .03 + 5.))); w = mix(w, vec3(.92, .98, 1.), (1. - smoothstep(.004, .014 + uPx * .004, s.x)) * step(.35, noise(p * .008 + 3.)) * .85);
    // Loops left by skates.
    for (int i = 0; i < 7; i++) { float k = float(i); vec2 o = vec2(${f(POND.x)}, ${f(POND.y)}) + vec2(sin(k * 2.4) * 210., cos(k * 1.7) * 70.); float d = roundel(p, o, vec2(56. + 16. * sin(k * 3.), 25. + 7. * cos(k * 5.))); w = mix(w, vec3(.96, .99, 1.), ink(d, 1.5) * smoothstep(.36, .6, noise(p * .02 + k * 4.)) * .8); }
    float dust = noise(p * vec2(.014, .03) + 8.) * .75 + noise(p * .07) * .25; w = mix(w, vec3(.95, .98, 1.), smoothstep(.60, .74, dust + smoothstep(-34., 0., ice) * .25));
    w *= mix(vec3(.70, .77, .92), vec3(1.), smoothstep(-1., -12., ice + 5. * sign(p.y - ${f(POND.y)})));
    c = mix(c, w, in_(ice)); c = mix(c, BLUEINK, ink(ice, 2.6));
  }
  gl_FragColor = vec4(c, 1.);
}`;

/** Paint the land from world point x,y into a canvas `w` by `h` pixels. `c` must have no transform. */
export function paintGround(c: C, x: number, y: number, w: number, h: number, scale: number) {
  const g = sharedGL(), program = sharedProgram('ground', GROUND);
  if (!g || !program) { simpleGround(c, x, y, w, h, scale); return; }
  if (g.canvas.width < w || g.canvas.height < h) { g.canvas.width = Math.max(w, g.canvas.width); g.canvas.height = Math.max(h, g.canvas.height); }
  g.viewport(0, g.canvas.height - h, w, h); g.enable(g.SCISSOR_TEST); g.scissor(0, g.canvas.height - h, w, h); g.disable(g.BLEND);
  g.uniform2f(g.getUniformLocation(program, 'uAt'), x, y); g.uniform2f(g.getUniformLocation(program, 'uSpan'), w / scale, h / scale); g.uniform1f(g.getUniformLocation(program, 'uPx'), 1 / scale);
  g.uniform3fv(g.getUniformLocation(program, 'uLine'), POINTS.flat());
  g.drawArrays(g.TRIANGLES, 0, 3);
  c.drawImage(g.canvas as HTMLCanvasElement, 0, 0, w, h, 0, 0, w, h);
}

/** Flat colours for a machine without WebGL. */
function simpleGround(c: C, x: number, y: number, w: number, h: number, scale: number) {
  c.save(); c.fillStyle = '#eef4ff'; c.fillRect(0, 0, w, h); c.scale(scale, scale); c.translate(-x, -y); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = '#b9a5dc'; c.fillRect(-9000, -9000, 20000, 9000 + FOOT - 20);
  const stroke = (l: Line, width: number, colour: string) => { c.beginPath(); l.forEach(([a, b]) => c.lineTo(a, b)); c.lineWidth = width; c.strokeStyle = colour; c.stroke(); };
  PATHS.forEach((l) => stroke(l, PATH_HALF * 2, '#cfcddd')); SQUARES.forEach((o) => oval(c, o.x, o.y, o.rx, o.ry, '#b8aab2', 0));
  stroke(RIVER, RIVER_HALF * 2 + 5, '#334270'); stroke(RIVER, RIVER_HALF * 2, '#4f8fc4'); oval(c, POND.x, POND.y, POND.rx, POND.ry, '#a3d0ee');
  c.restore();
}
