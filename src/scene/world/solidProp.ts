/**
 * Solid models for things that stand still: trees, houses, lanterns. The same shapes,
 * light and ink as Deer v2 (`critters/solid.ts`), but rendered once and kept, so
 * a whole forest costs no more than a few pictures. All of them share one WebGL context.
 */
import type { C } from '../draw';
import { SHAPES } from '../critters/solid';

/** The same tilt as Deer v2. */
const PITCH = 0.27;

export interface PropLook {
  /** Which way it faces. 0 is toward the viewer. */
  yaw: number;
  /** Lit or dark, in use or not. */
  on: boolean;
  /** How much snow has settled, 0 to 1. */
  snow: number;
  /** Which version, 0 to 3. Each model decides what that means. */
  kind: number;
  christmas: boolean;
}
export const PLAIN: PropLook = { yaw: 0, on: true, snow: 1, kind: 0, christmas: false };

export interface PropModel {
  id: string;
  name: string;
  /** GLSL parts, ending in `vec4 model(vec3 p)`. */
  parts: string;
  /** Side of the square it is rendered in, and the height of that square's middle, in room units. */
  frame: number;
  centre: number;
  /** What is really used of the square: width, height above the ground point and below it. */
  box: [w: number, up: number, down: number];
  /** Half width and height of its shadow. */
  shade: [number, number];
  /** Rays need shorter steps on rough shapes. */
  step?: number;
  /** False when the model places its own snow. */
  dust?: boolean;
  /** Render at this many pixels whatever the zoom, and keep it. For huge things. */
  fixed?: number;
}

const HELP = /* glsl */ `
uniform float uOn, uSnow, uKind, uXmas;
const vec3 WOOD = vec3(.69, .45, .27), DARKWOOD = vec3(.48, .29, .17), SNOW = vec3(.95, .975, 1.), STONE = vec3(.60, .57, .60);
const vec3 RED = vec3(.785, .25, .23), GREEN = vec3(.25, .54, .35), BRASS = vec3(.95, .76, .31), CREAM = vec3(.96, .89, .76), PINE = vec3(.23, .47, .37);
// Colours from 2 up glow: they skip the shading.
const vec3 GLOW = vec3(3., 2.83, 2.46);
vec3 lamp(vec3 off) { return uOn > .5 ? GLOW : off; }
float box3(vec3 p, vec3 c, vec3 h, float r) { vec3 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float post(vec3 p, vec3 c, float r, float h, float k) { p -= c; vec2 d = vec2(length(p.xz) - r + k, abs(p.y) - h + k); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - k; }
float ring(vec3 p, vec3 c, float R, float r) { p -= c; return length(vec2(length(p.xz) - R, p.y)) - r; }
float hash1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float hash3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 bulbs(float n) { n = mod(n, 4.); return 2. + (n < 1. ? vec3(1., .42, .36) : n < 2. ? vec3(1., .82, .4) : n < 3. ? vec3(.5, .9, .58) : vec3(.52, .77, 1.)); }
`;

const VERT = `attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0., 1.); }`;
const frag = (m: PropModel) => `precision highp float;
varying vec2 v; uniform float uYaw;
${SHAPES}
${HELP}
${m.parts}
vec3 place(vec3 p) {
  float c = cos(${PITCH}), s = sin(${PITCH});
  p = vec3(p.x, c * p.y + s * p.z, -s * p.y + c * p.z);
  float a = cos(uYaw), b = sin(uYaw); return vec3(a * p.x + b * p.z, p.y, -b * p.x + a * p.z);
}
void main() {
  const float DEEP = ${(m.frame * 2).toFixed(1)};
  vec3 ro = place(vec3(v * ${(m.frame / 2).toFixed(1)}, ${m.frame.toFixed(1)})) + vec3(0., ${m.centre.toFixed(1)}, 0.), rd = place(vec3(0., 0., -1.));
  float t = 0., last = 1e3, edge = 1e3; bool hit = false, inked = false; vec4 h;
  for (int i = 0; i < 190; i++) {
    h = model(ro + rd * t);
    if (h.x < .08) { hit = true; break; }
    if (h.x > last && last < 1.2) { inked = true; break; }
    edge = min(edge, h.x); last = h.x;
    t += max(h.x * ${(m.step ?? 0.88).toFixed(2)}, .16);
    if (t > DEEP) break;
  }
  if (inked || (!hit && edge < 1.2)) { gl_FragColor = vec4(INK, 1.); return; }
  if (!hit) { gl_FragColor = vec4(0.); return; }
  if (h.y >= 2.) { gl_FragColor = vec4(h.yzw - 2., 1.); return; }
  vec3 p = ro + rd * t, n = vec3(0.);
  // Loops, not a line each: every mention of the model is another copy for the driver to compile.
  for (int i = 0; i < 4; i++) { vec3 e = i == 0 ? vec3(.4, -.4, -.4) : i == 1 ? vec3(-.4, -.4, .4) : i == 2 ? vec3(-.4, .4, -.4) : vec3(.4); n += e * model(p + e).x; }
  n = normalize(n);
  // Snow settles on whatever faces up, with a ragged edge.
  float settle = smoothstep(.0, .12, n.y - mix(1.15, .56, uSnow) + (noise3(p * .22) - .5) * .4);
  vec3 base = mix(h.yzw, SNOW, settle${m.dust === false ? ' * 0.' : ''});
  vec3 sun = place(normalize(vec3(-.45, .8, .55)));
  float lit = dot(n, sun), shade = smoothstep(-.12, .14, lit), gleam = smoothstep(.80, .92, lit);
  float tuck = 1.; for (int i = 0; i < 2; i++) { float far = i == 0 ? 4. : 11.5; tuck = min(tuck, model(p + n * far).x / far); }
  tuck = max(tuck, 0.);
  // Snow shades to blue, everything else to purple-brown.
  bool white = base.b > .9 && base.r > .85;
  vec3 dark = base * (white ? vec3(.70, .78, .95) : vec3(.62, .54, .68));
  vec3 col = mix(dark, base, shade * mix(.35, 1., smoothstep(.2, .75, tuck)));
  col = mix(col, min(vec3(1.), base * 1.16 + .05), gleam * .7);
  col = mix(col, INK, (white ? .16 : .42) * smoothstep(.30, .10, dot(n, -rd)));
  gl_FragColor = vec4(col, 1.);
}`;

let gl: WebGLRenderingContext | null | undefined;
const programs = new Map<string, WebGLProgram | null>();

/** The shared context, or null without WebGL. Also paints the ground. */
export function sharedGL() {
  if (gl === undefined || gl?.isContextLost()) {
    gl = document.createElement('canvas').getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    programs.clear(); checked.clear(); settled.clear();
    if (gl) {
      gl.canvas.width = gl.canvas.height = 2048;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    }
  }
  return gl;
}
const checked = new Set<string>();
function startProgram(g: WebGLRenderingContext, id: string, source: () => string) {
  if (programs.has(id)) return;
  const program = g.createProgram()!;
  for (const [type, text] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, source()]] as const) {
    const s = g.createShader(type)!;
    g.shaderSource(s, text); g.compileShader(s); g.attachShader(program, s);
  }
  g.bindAttribLocation(program, 0, 'a'); g.linkProgram(program);
  programs.set(id, program);
}
const settled = new Set<string>();
let settledAt = 0;
/**
 * Compile at most one more model, and say which can be drawn. Called once a frame, so the first
 * visit fills in over a second or two instead of freezing. Afterwards the driver remembers them.
 */
export function settle(models: PropModel[], frame: number): Set<string> {
  const next = frame === settledAt ? undefined : models.find((m) => !settled.has(m.id));
  if (next) { sharedProgram(next.id, () => frag(next)); settled.add(next.id); settledAt = frame; }
  return settled;
}
/** The program under `id`, compiling it if need be. Leaves it in use. */
export function sharedProgram(id: string, source: () => string): WebGLProgram | null {
  const g = sharedGL();
  if (!g) return null;
  startProgram(g, id, source);
  let program = programs.get(id) ?? null;
  if (program && !checked.has(id)) {
    checked.add(id);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) {
      console.error(`${id} shader:`, g.getProgramInfoLog(program), ...(g.getAttachedShaders(program) ?? []).map((s) => g.getShaderInfoLog(s)));
      programs.set(id, (program = null));
    }
  }
  if (program) { g.useProgram(program); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); }
  return program;
}

const pictures = new Map<string, HTMLCanvasElement>();
/** Forget every picture, for a new zoom. */
export const dropPictures = () => { for (const k of pictures.keys()) if (!k.startsWith('peak')) pictures.delete(k); };

export const lookKey = (m: PropModel, l: PropLook) => `${m.id} ${l.yaw.toFixed(2)} ${+l.on} ${l.snow} ${l.kind} ${+l.christmas}`;

/**
 * Draw a model standing at 0,0. `scale` is screen pixels per room unit.
 * Returns false when WebGL is missing, so the caller can draw something simpler.
 */
export function drawSolidProp(c: C, m: PropModel, look: PropLook, scale: number, keep = true): boolean {
  // Oversampled, then smoothed down by drawImage.
  const size = Math.min(2048, m.fixed && scale > 0.5 ? m.fixed : Math.ceil(m.frame * scale * 2)), key = `${lookKey(m, look)} ${size}`;
  let image = pictures.get(key);
  if (!image) {
    const program = sharedProgram(m.id, () => frag(m)), g = gl;
    if (!program || !g) return false;
    if (g.canvas.width < size || g.canvas.height < size) { g.canvas.width = Math.max(size, g.canvas.width); g.canvas.height = Math.max(size, g.canvas.height); }
    g.viewport(0, g.canvas.height - size, size, size); g.enable(g.SCISSOR_TEST); g.scissor(0, g.canvas.height - size, size, size); g.disable(g.BLEND);
    const set = (n: string, x: number) => g.uniform1f(g.getUniformLocation(program, n), x);
    set('uYaw', look.yaw); set('uOn', +look.on); set('uSnow', look.snow); set('uKind', look.kind); set('uXmas', +look.christmas);
    g.drawArrays(g.TRIANGLES, 0, 3);
    image = document.createElement('canvas'); image.width = image.height = size;
    image.getContext('2d')!.drawImage(g.canvas as HTMLCanvasElement, 0, 0, size, size, 0, 0, size, size);
    if (keep) pictures.set(key, image);
  }
  c.save(); c.imageSmoothingQuality = 'high';
  c.drawImage(image, -m.frame / 2, m.centre * -Math.cos(PITCH) - m.frame / 2, m.frame, m.frame);
  c.restore();
  return true;
}
