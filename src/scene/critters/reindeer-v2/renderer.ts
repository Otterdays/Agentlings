import type { C } from '../../draw';
import type { CritterPose } from '../pose';
import { PARTS } from './parts.glsl';
import { solve } from './skeleton';

/** Side of the square the deer is rendered into, in room units, and the height of its centre. */
const FRAME = 128;
const CENTRE = 47;
/** Looking slightly down, like the rest of the room. */
const PITCH = 0.27;

const VERT = `attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `precision highp float;
varying vec2 v; uniform float uYaw;
${PARTS}
// Rotate view to model about the frame centre.
vec3 place(vec3 p) {
  float c = cos(${PITCH}), s = sin(${PITCH});
  p = vec3(p.x, c * p.y + s * p.z, -s * p.y + c * p.z);
  float a = cos(uYaw), b = sin(uYaw); return vec3(a * p.x + b * p.z, p.y, -b * p.x + a * p.z);
}
void main() {
  vec3 ro = place(vec3(v * ${FRAME / 2}., 70.)) + vec3(0., ${CENTRE}., 0.), rd = place(vec3(0., 0., -1.));
  float t = 0., last = 1e3, edge = 1e3; bool hit = false, inked = false; vec4 h;
  for (int i = 0; i < 64; i++) {
    h = deer(ro + rd * t);
    if (h.x < .1) { hit = true; break; }
    // Sliding past a nearer part without touching it means an outline belongs here.
    if (h.x > last && last < 1.25) { inked = true; break; }
    edge = min(edge, h.x); last = h.x;
    t += max(h.x * .92, .2);
    if (t > 140.) break;
  }
  if (inked || (!hit && edge < 1.25)) { gl_FragColor = vec4(INK, 1.); return; }
  if (!hit) { gl_FragColor = vec4(0.); return; }
  vec3 p = ro + rd * t; vec2 e = vec2(.35, -.35);
  vec3 n = normalize(e.xyy * deer(p + e.xyy).x + e.yyx * deer(p + e.yyx).x + e.yxy * deer(p + e.yxy).x + e.xxx * deer(p + e.xxx).x);
  // Light is fixed to the view: above, left and in front.
  vec3 sun = place(normalize(vec3(-.45, .8, .55)));
  float lit = dot(n, sun), shade = smoothstep(-.12, .12, lit), gleam = smoothstep(.80, .92, lit);
  float tuck = clamp(deer(p + n * 4.).x / 4., 0., 1.);
  vec3 base = h.yzw, dark = base * vec3(.66, .58, .68);
  vec3 col = mix(dark, base, shade * mix(.45, 1., smoothstep(.3, .75, tuck)));
  col = mix(col, min(vec3(1.), base * 1.16 + .05), gleam * .75);
  col = mix(col, INK, .45 * smoothstep(.30, .12, dot(n, -rd)));
  gl_FragColor = vec4(col, 1.);
}`;

let gl: WebGLRenderingContext | null | undefined;
let uniform: (name: string) => WebGLUniformLocation | null;

function setup(): WebGLRenderingContext | null {
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!g) return null;
  const program = g.createProgram()!;
  for (const [type, source] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
    const s = g.createShader(type)!;
    g.shaderSource(s, source); g.compileShader(s); g.attachShader(program, s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.error('Reindeer v2 shader:', g.getShaderInfoLog(s)); return null; }
  }
  g.linkProgram(program); g.useProgram(program);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const a = g.getAttribLocation(program, 'a');
  g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  const seen = new Map<string, WebGLUniformLocation | null>();
  uniform = (name) => { if (!seen.has(name)) seen.set(name, g.getUniformLocation(program, name)); return seen.get(name)!; };
  return g;
}

/** One deer's latest picture. Keep one per critter. */
export interface Frame { image: HTMLCanvasElement; at: number; size: number }
export const newFrame = (): Frame => ({ image: document.createElement('canvas'), at: -1, size: 0 });
/** The deer is re-rendered this often. Between renders its picture still glides at full frame rate. */
const INTERVAL = 1 / 30;

/**
 * Render the solid reindeer with its hooves at 0,0. `scale` is screen pixels per
 * room unit. Returns false when WebGL is missing, so the caller can fall back.
 */
export function drawReindeerV2(c: C, p: CritterPose, scale: number, frame: Frame, maxSize = 400): boolean {
  if (gl === undefined || gl?.isContextLost()) gl = setup();
  if (!gl) return false;
  // Oversampled, then smoothed down by drawImage.
  const size = Math.min(maxSize, Math.ceil(FRAME * scale * 1.5));
  if (size !== frame.size || Math.abs(p.t - frame.at) > INTERVAL - 0.004) renderInto(gl, frame, p, size);
  c.save(); c.imageSmoothingQuality = 'high';
  c.drawImage(frame.image, -FRAME / 2, CENTRE * -Math.cos(PITCH) - FRAME / 2, FRAME, FRAME);
  c.restore();
  return true;
}

function renderInto(gl: WebGLRenderingContext, frame: Frame, p: CritterPose, size: number) {
  const s = solve(p);
  if (gl.canvas.width !== size) gl.canvas.width = gl.canvas.height = size;
  gl.viewport(0, 0, size, size);
  gl.uniform1f(uniform('uYaw'), p.yaw); gl.uniform1f(uniform('uHeight'), s.height);
  gl.uniform1f(uniform('uTail'), s.tail); gl.uniform1f(uniform('uEar'), s.ear);
  gl.uniform1f(uniform('uBlink'), s.blink ? 1 : 0); gl.uniform1f(uniform('uXmas'), p.christmas ? 1 : 0);
  gl.uniform3fv(uniform('uHip'), s.hips.flat()); gl.uniform3fv(uniform('uKnee'), s.knees.flat()); gl.uniform3fv(uniform('uFoot'), s.feet.flat());
  gl.uniform3fv(uniform('uNeck'), s.neckBase); gl.uniform3fv(uniform('uSkull'), s.skull);
  gl.uniform3fv(uniform('uForward'), s.forward); gl.uniform3fv(uniform('uCrown'), s.crown);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (frame.size !== size) frame.image.width = frame.image.height = size;
  frame.size = size; frame.at = p.t;
  const ic = frame.image.getContext('2d')!;
  ic.clearRect(0, 0, size, size); ic.drawImage(gl.canvas, 0, 0);
}
