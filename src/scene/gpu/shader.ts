/**
 * The one shader that paints the room. Every box, oval, line, path, light and
 * sprite is an instance of the same quad, in painter's order, in one draw call.
 * Edges are worked out exactly from distance, so they are smooth at any size.
 */

/** What an instance is. Keep in step with the `kind` tests in FRAG. */
export const KIND = { box: 0, oval: 1, line: 2, shape: 3, glow: 4, sprite: 5, picture: 6, model: 7 } as const;
/** Multiplied by the light map. Off for anything drawn after the lighting. */
export const LIT = 1;
/** Adds light instead of covering. */
export const ADD = 2;
/** Line ends are square, not round. */
export const BUTT = 4;

export const VERT = /* glsl */ `#version 300 es
layout(location=0) in vec4 aMatrix;   // a b c d
layout(location=1) in vec4 aPlace;    // e f, half line width, pixels per unit
layout(location=2) in vec4 aBox;      // quad corners, local units
layout(location=3) in vec4 aShape;    // meaning depends on kind
layout(location=4) in vec4 aExtra;    // corner radius, alpha, kind, flags
layout(location=5) in vec4 aFill;
layout(location=6) in vec4 aStroke;
layout(location=7) in vec4 aClip;     // centre and half size, pixels
layout(location=8) in vec2 aClipKind; // radius, 0 none / 1 inside / 2 outside / 3 oval
uniform vec2 uSize;
out vec2 vAt;
flat out vec4 vShape, vFill, vStroke, vClip;
flat out vec4 vMore;                  // half line width, pixels per unit, radius, alpha
flat out vec2 vClipKind;
flat out ivec2 vKind;
void main() {
  vAt = vec2((gl_VertexID & 1) == 0 ? aBox.x : aBox.z, (gl_VertexID & 2) == 0 ? aBox.y : aBox.w);
  vec2 px = mat2(aMatrix.xy, aMatrix.zw) * vAt + aPlace.xy;
  gl_Position = vec4(px.x / uSize.x * 2. - 1., 1. - px.y / uSize.y * 2., 0., 1.);
  vShape = aShape; vClip = aClip; vClipKind = aClipKind;
  vMore = vec4(aPlace.zw, aExtra.xy);
  vFill = vec4(aFill.rgb * aFill.a, aFill.a) * aExtra.y;
  vStroke = vec4(aStroke.rgb * aStroke.a, aStroke.a) * aExtra.y;
  vKind = ivec2(aExtra.zw);
}`;

export const FRAG = /* glsl */ `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 vAt;
flat in vec4 vShape, vFill, vStroke, vClip, vMore;
flat in vec2 vClipKind;
flat in ivec2 vKind;
uniform vec2 uSize;
uniform sampler2D uSprites, uPicture, uModels, uLight, uLines;
out vec4 colour;

float box(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
// Closest point on an ellipse by walking round its curvature. Three steps is plenty.
float oval(vec2 p, vec2 r) {
  if (r.x == r.y) return length(p) - r.x;
  p = abs(p); vec2 t = vec2(.70710678);
  for (int i = 0; i < 3; i++) {
    vec2 e = (r.x * r.x - r.y * r.y) * vec2(t.x * t.x * t.x, -t.y * t.y * t.y) / r, a = r * t - e, b = p - e;
    t = clamp((b * length(a) / max(length(b), 1e-6) + e) / r, 0., 1.); t /= max(length(t), 1e-6);
  }
  float d = length(p - r * t); return dot(p / r, p / r) < 1. ? -d : d;
}
float line(vec2 p, vec2 a, vec2 b, bool butt) {
  vec2 ab = b - a, ap = p - a; float l = dot(ab, ab), u = l > 0. ? dot(ap, ab) / l : 0.;
  if (!butt) return length(ap - ab * clamp(u, 0., 1.));
  float n = sqrt(l); return max(abs(ap.x * ab.y - ap.y * ab.x) / n, (max(-u, u - 1.) * n) + vMore.x);
}
/** Distance to a run of short lines held in a texture. Negative inside when it is filled. */
float shape(vec2 p) {
  int first = int(vShape.x), count = int(vShape.y), drawn = int(vShape.z); bool butt = (vKind.y & ${BUTT}) != 0;
  float best = 1e12; int wind = 0;
  for (int i = 0; i < count; i++) {
    int k = first + i; vec4 s = texelFetch(uLines, ivec2(k & 1023, k >> 10), 0);
    vec2 ab = s.zw - s.xy, ap = p - s.xy;
    float l = dot(ab, ab), u = l > 0. ? dot(ap, ab) / l : 0.;
    if (vFill.a > 0. || i < drawn) {
      bool past = butt && ((i == 0 && u < 0.) || (i == drawn - 1 && u > 1.));
      if (!past) { vec2 o = ap - ab * clamp(u, 0., 1.); best = min(best, dot(o, o)); }
    }
    if ((s.y <= p.y) != (s.w <= p.y)) { float side = ab.x * ap.y - ab.y * ap.x; if (s.w > s.y) { if (side > 0.) wind++; } else if (side < 0.) wind--; }
  }
  float d = sqrt(best); return vFill.a > 0. && wind != 0 ? -d : d;
}
void main() {
  int kind = vKind.x, flags = vKind.y;
  vec4 c;
  if (kind == ${KIND.picture}) c = texture(uPicture, (vShape.xy + vAt) / vec2(textureSize(uPicture, 0))) * vFill;
  else if (kind == ${KIND.sprite}) c = texture(uSprites, (vShape.xy + vAt) / vec2(textureSize(uSprites, 0))) * vFill;
  else if (kind == ${KIND.model}) {
    // Solid models are rendered oversized. Average down to one screen pixel.
    vec2 k = 1. / vec2(textureSize(uModels, 0)), at = (vShape.xy + vAt) * k, o = vec2(dFdx(vAt.x), dFdy(vAt.y)) * k * .25;
    c = .25 * (texture(uModels, at + o) + texture(uModels, at - o) + texture(uModels, at + vec2(o.x, -o.y)) + texture(uModels, at + vec2(-o.x, o.y))) * vFill;
  } else if (kind == ${KIND.glow}) {
    float r = length(vAt);
    c = vFill * (r < .35 ? mix(1., .45, r / .35) : r < .7 ? mix(.45, .1, (r - .35) / .35) : max(0., mix(.1, 0., (r - .7) / .3)));
  } else {
    float d = kind == ${KIND.box} ? box(vAt - vShape.xy, vShape.zw, vMore.z) : kind == ${KIND.oval} ? oval(vAt - vShape.xy, vShape.zw)
      : kind == ${KIND.line} ? line(vAt, vShape.xy, vShape.zw, (flags & ${BUTT}) != 0) : shape(vAt);
    c = vFill * clamp(.5 - d * vMore.y, 0., 1.);
    if (vStroke.a > 0.) { vec4 s = vStroke * clamp(.5 - (abs(d) - vMore.x) * vMore.y, 0., 1.); c = s + c * (1. - s.a); }
  }
  if (vClipKind.y > 0.) {
    vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) - vClip.xy;
    float d = vClipKind.y > 2.5 ? oval(p, vClip.zw) : box(p, vClip.zw, vClipKind.x);
    c *= clamp(.5 + (vClipKind.y > 1.5 && vClipKind.y < 2.5 ? d : -d), 0., 1.);
  }
  if ((flags & ${LIT}) != 0) c.rgb *= texture(uLight, gl_FragCoord.xy / uSize).rgb;
  if ((flags & ${ADD}) != 0) c.a = 0.;
  colour = c;
}`;

/** The still room. `uAt` is where this tile starts and its size, in pixels. */
export const BACK_VERT = /* glsl */ `#version 300 es
uniform vec2 uSize;
uniform vec4 uAt;
void main() {
  vec2 at = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  gl_Position = vec4((uAt.x + at.x * uAt.z) / uSize.x * 2. - 1., 1. - (uAt.y + at.y * uAt.w) / uSize.y * 2., 0., 1.);
}`;
export const BACK_FRAG = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 uSize;
uniform vec4 uAt;
uniform sampler2D uPicture, uLight;
out vec4 colour;
void main() {
  ivec2 p = ivec2(gl_FragCoord.x - uAt.x, uSize.y - gl_FragCoord.y - uAt.y);
  colour = vec4(texelFetch(uPicture, p, 0).rgb * texture(uLight, gl_FragCoord.xy / uSize).rgb, 1.);
}`;
