/**
 * What every solid model shares: the basic shapes, and the renderer that marches,
 * lights and inks them. A model is a GLSL function `vec4 name(vec3 p)` returning
 * (distance, colour). Looking down, light and outline are the same for all of them.
 */
import { gpu, type C } from '../draw';
import type { Slot } from '../gpu/painter';

/** Side of the square a model is rendered into, in model units, and the height of its centre. */
const FRAME = 128;
const CENTRE = 47;
/** Looking slightly down, like the rest of the room. */
const PITCH = 0.27;
/** Models are re-rendered this often. Between renders the picture still glides at full frame rate. */
const INTERVAL = 1 / 30;
/** At most this many already-drawn models refresh on one GPU frame, preventing a frame-time spiral when many are on screen. */
const MAX_REFRESH_PER_FRAME = 2;
let refreshAt = 0;
let refreshedThisFrame = 0;

export const SHAPES = /* glsl */ `
const vec3 INK = vec3(.168, .10, .078);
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
// Could a part inside this ball matter here? Parts further off than the surface we already have,
// plus the width of their blend, change nothing at all, so leaving them out is exact.
bool near(vec3 p, vec3 c, float r, float reach) { vec3 q = p - c; r += max(reach, 0.); return dot(q, q) < r * r; }
`;

const VERT = `attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0., 1.); }`;
/**
 * Most of a model's square is empty, and finding that out ray by ray is most of the work.
 * So a tiny `scout` pass feels the way for a whole block of pixels at once, and the `guided`
 * pass starts each ray where its block left off, or skips it. `alone` does without.
 */
type Pass = 'alone' | 'scout' | 'guided';
/** Pixels along one side of a block. */
const BLOCK = 8;
/** Rays are followed this deep. */
const DEEP = 140;
const SCOUT = (model: string) => `
  // Half a block corner to corner, plus the room an outline needs.
  float wide = uReach + 1.6, t = 0.; bool near = false;
  for (int i = 0; i < 64; i++) {
    float d = ${model}(ro + rd * t).x - wide;
    if (d < .6) { near = true; break; }
    t += d * .85;
    if (t > ${DEEP}.) break;
  }
  // Rounded down to what one byte can hold, so it never starts too late.
  gl_FragColor = vec4(near ? floor(t / ${DEEP}. * 255.) / 255. : 0., 0., 0., near ? 1. : 0.); return;`;
const fragment = (parts: string, model: string, pass: Pass) => `precision highp float;
varying vec2 v; uniform float uYaw;
${pass === 'scout' ? 'uniform float uReach;' : pass === 'guided' ? 'uniform sampler2D uScout;' : ''}
${parts}
// Rotate view to model about the frame centre.
vec3 place(vec3 p) {
  float c = cos(${PITCH}), s = sin(${PITCH});
  p = vec3(p.x, c * p.y + s * p.z, -s * p.y + c * p.z);
  float a = cos(uYaw), b = sin(uYaw); return vec3(a * p.x + b * p.z, p.y, -b * p.x + a * p.z);
}
void main() {
  vec3 ro = place(vec3(v * ${FRAME / 2}., 70.)) + vec3(0., ${CENTRE}., 0.), rd = place(vec3(0., 0., -1.));
${pass === 'scout' ? `${SCOUT(model)}\n}` : `
  float t = 0., last = 1e3, edge = 1e3; bool hit = false, inked = false; vec4 h;
${pass === 'guided' ? `  vec4 scout = texture2D(uScout, v * .5 + .5);
  if (scout.a < .5) { gl_FragColor = vec4(0.); return; }
  t = scout.r * ${DEEP}.;` : ''}
  for (int i = 0; i < 64; i++) {
    h = ${model}(ro + rd * t);
    if (h.x < .1) { hit = true; break; }
    // Sliding past a nearer part without touching it means an outline belongs here.
    if (h.x > last && last < 1.25) { inked = true; break; }
    edge = min(edge, h.x); last = h.x;
    t += max(h.x * .92, .2);
    if (t > ${DEEP}.) break;
  }
  if (inked || (!hit && edge < 1.25)) { gl_FragColor = vec4(INK, 1.); return; }
  if (!hit) { gl_FragColor = vec4(0.); return; }
  vec3 p = ro + rd * t, n = vec3(0.);
  // A loop, not a line each: every mention of the model is another copy for the driver to compile.
  for (int i = 0; i < 4; i++) { vec3 e = i == 0 ? vec3(.35, -.35, -.35) : i == 1 ? vec3(-.35, -.35, .35) : i == 2 ? vec3(-.35, .35, -.35) : vec3(.35); n += e * ${model}(p + e).x; }
  n = normalize(n);
  // Light is fixed to the view: above, left and in front.
  vec3 sun = place(normalize(vec3(-.45, .8, .55)));
  float lit = dot(n, sun), shade = smoothstep(-.12, .12, lit), gleam = smoothstep(.80, .92, lit);
  float tuck = clamp(${model}(p + n * 4.).x / 4., 0., 1.);
  vec3 base = h.yzw, dark = base * vec3(.66, .58, .68);
  vec3 col = mix(dark, base, shade * mix(.45, 1., smoothstep(.3, .75, tuck)));
  col = mix(col, min(vec3(1.), base * 1.16 + .05), gleam * .75);
  col = mix(col, INK, .45 * smoothstep(.30, .12, dot(n, -rd)));
  gl_FragColor = vec4(col, 1.);
}`}`;

/** One animal's latest picture. Keep one per critter. */
export interface Frame { image: HTMLCanvasElement; at: number; size: number; slot: Slot }
export const newFrame = (): Frame => ({ image: document.createElement('canvas'), at: -1, size: 0, slot: { index: -1, size: 0, made: -1 } });

export type Uniform = (name: string) => WebGLUniformLocation | null;

/**
 * Build a renderer for one model. The returned function draws it standing at 0,0.
 * `scale` is screen pixels per model unit, and `set` writes the pose's uniforms.
 * It returns false when WebGL is missing, so the caller can draw something simpler.
 */
export function solidModel(label: string, parts: string, model: string) {
  interface Ready { uniform: Uniform; go: () => void }

  /** Compile for one graphics context. Returns null if the card refuses. */
  const compile = (g: WebGLRenderingContext, pass: Pass): Ready | null => {
    const program = g.createProgram()!;
    for (const [type, source] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, fragment(parts, model, pass)]] as const) {
      const s = g.createShader(type)!;
      g.shaderSource(s, source); g.compileShader(s); g.attachShader(program, s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.error(`${label} shader:`, g.getShaderInfoLog(s)); return null; }
    }
    g.linkProgram(program);
    const buffer = g.createBuffer(), a = g.getAttribLocation(program, 'a');
    g.bindBuffer(g.ARRAY_BUFFER, buffer);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const seen = new Map<string, WebGLUniformLocation | null>();
    return {
      uniform: (name) => { if (!seen.has(name)) seen.set(name, g.getUniformLocation(program, name)); return seen.get(name)!; },
      go: () => { g.useProgram(program); g.bindBuffer(g.ARRAY_BUFFER, buffer); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); },
    };
  };

  // For plain 2D canvases, such as the pose sheet, the model gets a small context of its own.
  let own: WebGLRenderingContext | null | undefined, ready: Ready | null = null;
  const key = {};

  return (c: C, t: number, scale: number, frame: Frame, maxSize: number, set: (g: WebGLRenderingContext, u: Uniform) => void): boolean => {
    const stale = (size: number) => size !== frame.size || Math.abs(t - frame.at) > INTERVAL - 0.004;
    const top = CENTRE * -Math.cos(PITCH) - FRAME / 2, fast = gpu(c);
    if (fast) {
      const fg = fast.gl as unknown as WebGLRenderingContext;
      if (!fast.programs.has(key)) fast.programs.set(key, [compile(fg, 'scout'), compile(fg, 'guided')]);
      const [scout, guided] = fast.programs.get(key) as [Ready | null, Ready | null];
      if (!scout || !guided) return false;
      // Never coarser than the screen, so models stay sharp however big it is.
      const size = Math.min(1024, Math.ceil(FRAME * scale * 1.5), Math.max(400, Math.ceil(FRAME * scale * 1.2)));
      const must = size !== frame.size || !fast.holds(frame.slot);
      const now = performance.now();
      if (now - refreshAt > 8) { refreshAt = now; refreshedThisFrame = 0; }
      if (must || (stale(size) && refreshedThisFrame < MAX_REFRESH_PER_FRAME)) {
        if (!must) refreshedThisFrame++;
        const first = frame.at < 0, small = Math.ceil(size / BLOCK);
        fast.model(frame.slot, size, small, () => {
          scout.go(); set(fg, scout.uniform); fg.uniform1f(scout.uniform('uReach'), (FRAME / small) * Math.SQRT1_2);
          fg.drawArrays(fg.TRIANGLES, 0, 3);
        }, (unit) => {
          guided.go(); set(fg, guided.uniform); fg.uniform1i(guided.uniform('uScout'), unit);
          fg.drawArrays(fg.TRIANGLES, 0, 3);
        });
        // Take turns, so models never all land on the same frame.
        frame.size = size; frame.at = first && frame.slot.index % 2 ? t - INTERVAL / 2 : t;
      }
      fast.drawModel(frame.slot, -FRAME / 2, top, FRAME, FRAME);
      return true;
    }
    if (own === undefined || own?.isContextLost()) {
      own = document.createElement('canvas').getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      ready = own && compile(own, 'alone'); ready?.go();
    }
    if (!own || !ready) return false;
    // Oversampled, then smoothed down by drawImage.
    const size = Math.min(maxSize, Math.ceil(FRAME * scale * 1.5));
    if (stale(size)) {
      if (own.canvas.width !== size) own.canvas.width = own.canvas.height = size;
      own.viewport(0, 0, size, size);
      set(own, ready.uniform);
      own.drawArrays(own.TRIANGLES, 0, 3);
      if (frame.image.width !== size || frame.size !== size) frame.image.width = frame.image.height = size;
      frame.size = size; frame.at = t;
      const ic = frame.image.getContext('2d')!;
      ic.clearRect(0, 0, size, size); ic.drawImage(own.canvas, 0, 0);
    }
    c.save(); c.imageSmoothingQuality = 'high';
    c.drawImage(frame.image, -FRAME / 2, top, FRAME, FRAME);
    c.restore();
    return true;
  };
}
