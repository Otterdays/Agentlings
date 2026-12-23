import type { AgentLook } from '../core/types';
import { box, INK, oval, path, TAU, type C } from './draw';
import type { Dir } from './layout';

export interface Pose {
  t: number;
  dir: Dir;
  /** Distance walked, drives the step cycle. */
  stride: number;
  moving: boolean;
  seated: boolean;
  typing: boolean;
  laptop: boolean;
  mug: boolean;
  mood: 'calm' | 'asking' | 'upset';
}

/** Draw one character with its feet at 0,0. About 72 units tall. */
export function drawAgentSprite(c: C, look: AgentLook, p: Pose) {
  c.save();
  if (p.dir === 'left') c.scale(-1, 1);
  const side = p.dir === 'left' || p.dir === 'right', back = p.dir === 'up';
  const step = p.moving ? Math.sin(p.stride * 0.19) : 0;
  const bob = p.moving ? Math.abs(step) * -3 : Math.sin(p.t * (p.typing ? 7 : 2.2)) * (p.typing ? 0.7 : 1.2);
  const glance = !p.moving && !p.typing ? Math.round(Math.sin(p.t * 0.7) * 1.4) * 2.4 : 0;

  if (!p.seated) for (const s of [-1, 1]) {
    const lift = Math.max(0, step * s) * 5;
    oval(c, s * (side ? 3 : 7) + (side ? step * s * 6 : 0), -3 - lift, 6, 4.6, '#5a3524');
  }
  c.translate(0, bob);

  const arm = (s: number) => {
    let x = s * 14, y = -19;
    if (p.typing && !p.laptop) { x = s * 9; y = -31 + Math.sin(p.t * 19 + s * 1.6) * 2.2; }
    else if (p.laptop) { x = s * 9; y = -17 + Math.sin(p.t * 19 + s * 1.6) * 1.6; }
    else if (p.mood === 'asking' && s === 1) { x = 20; y = -40 + Math.sin(p.t * 8) * 3; }
    else if (p.mood === 'upset') { x = s * 18; y = -35; }
    else if (p.moving) y += step * s * 3;
    c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 11, -22); c.lineTo(x, y);
    c.strokeStyle = INK; c.lineWidth = 10; c.stroke(); c.strokeStyle = look.shirt; c.lineWidth = 5.5; c.stroke();
    oval(c, x, y, 4.4, 4.4, look.skin, 2);
  };
  // Hands on the keyboard are beyond the body when we see the back.
  if (back) { arm(-1); arm(1); }

  box(c, -13.5, -28, 27, 25, 10, look.shirt);
  c.save(); c.beginPath(); c.roundRect(-12.5, -27, 25, 23, 9); c.clip();
  c.fillStyle = 'rgba(40,12,20,.18)'; c.fillRect(-14, -10, 28, 8);
  c.fillStyle = look.accent; c.fillRect(-14, -15, 28, 3.5); c.restore();

  if (!back) {
    if (p.laptop) {
      arm(-1); arm(1);
      box(c, -14, -20, 28, 16, 3, '#b9b3bb'); oval(c, 0, -12, 2.5, 2.5, '#fff', 0);
    } else if (side) arm(p.mood === 'asking' ? 1 : 0.2);
    else { arm(-1); arm(1); }
    if (p.mug) { box(c, 11, -24, 11, 11, 3, '#f3ead8', 2); }
  }
  // Scarf.
  box(c, -11, -31, 22, 7, 3.5, look.accent, 2);

  c.translate(side ? 2 : 0, -44 + (p.mood === 'upset' ? 1 : 0));
  c.rotate(p.mood === 'asking' ? Math.sin(p.t * 2) * 0.08 : p.moving ? step * 0.03 : 0);
  if (!back && !side) for (const s of [-1, 1]) oval(c, s * 18.5, 2, 4, 5, look.skin, 2.2);
  oval(c, 0, 0, 19, 17, back ? look.hair : look.skin);
  if (!back) {
    if (side) path(c, 'M-18.5 3Q-20 -17 0 -17Q13 -17 16 -8Q4 -9 -3 -4Q-5 6 -9 14Q-16 11 -18.5 3Z', look.hair, 2);
    else path(c, 'M-18.5 0Q-20 -17 0 -17T18.5 0Q14 -3 12 -8Q2 -3 -6 -8Q-13 -2 -18.5 0Z', look.hair, 2);
    face(c, p, side, glance);
  } else { c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(-4, 4, 8, 4, -0.3, 0, TAU); c.fill(); }
  hat(c, look, back, side, p);
  c.restore();
}

function face(c: C, p: Pose, side: boolean, glance: number) {
  const ox = side ? 7 : glance, blink = (p.t + 0.4) % 3.7 < 0.13;
  c.fillStyle = 'rgba(232,96,84,.38)';
  for (const s of side ? [0.5] : [-1, 1]) { c.beginPath(); c.ellipse(ox + s * 11, 7, 3.8, 2.4, 0, 0, TAU); c.fill(); }
  c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 2.2;
  for (const s of side ? [-0.35, 1] : [-1, 1]) {
    const x = ox + s * 6.5;
    if (p.mood === 'upset') { c.beginPath(); c.moveTo(x - 2.5 * s, -1); c.lineTo(x + 2.5 * s, 2); c.lineTo(x - 2.5 * s, 5); c.stroke(); }
    else if (blink) { c.beginPath(); c.moveTo(x - 3, 2.5); c.lineTo(x + 3, 2.5); c.stroke(); }
    else { oval(c, x, 2, 2.9, 3.7, INK, 0); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 1, 0.6, 1.2, 0, TAU); c.fill(); }
  }
  c.lineWidth = 1.9; c.beginPath();
  if (p.mood === 'upset') c.arc(ox, 12.5, 3, Math.PI * 1.15, Math.PI * 1.85);
  else if (p.mood === 'asking') c.ellipse(ox, 9.5, 2, 2.4, 0, 0, TAU);
  else c.arc(ox, 7, 3, 0.25, Math.PI - 0.25);
  c.stroke();
}

function hat(c: C, look: AgentLook, back: boolean, side: boolean, p: Pose) {
  const sway = p.moving ? Math.sin(p.stride * 0.19) * 3 : Math.sin(p.t * 2) * 1;
  switch (look.hat) {
    case 'santa': {
      const s = back ? -1 : 1;
      c.save(); c.scale(s, 1);
      c.beginPath(); c.moveTo(-17, -8); c.bezierCurveTo(-15, -32, 6, -38, 20, -25); c.quadraticCurveTo(25, -18, 24 + sway, -10); c.quadraticCurveTo(18, -20, 12, -19); c.lineTo(17, -8); c.closePath();
      c.fillStyle = look.hatColour ?? '#d0433c'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
      oval(c, 24 + sway, -8, 5, 5, '#fffaf0', 2.2); box(c, -20, -13, 40, 9, 4.5, '#fffaf0', 2.2); c.restore();
      break;
    }
    case 'beanie':
      path(c, 'M-18 -6Q-19 -28 0 -28T18 -6Z', look.hatColour ?? '#3f8f7c');
      c.strokeStyle = 'rgba(20,60,60,.4)'; c.lineWidth = 2; for (const x of [-8, 0, 8]) { c.beginPath(); c.moveTo(x, -13); c.quadraticCurveTo(x * 0.8, -22, x * 0.5, -26); c.stroke(); }
      box(c, -20, -13, 40, 9, 4, look.hatColour ?? '#58b09b', 2.2); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-17, -11, 34, 3); oval(c, sway * 0.4, -31, 6, 6, '#fff3d6', 2.2);
      break;
    case 'bear':
      for (const s of side ? [-0.5, 0.8] : [-1, 1]) { oval(c, s * 14, -16, 6.5, 6.5, '#c9926a'); if (!back) oval(c, s * 14, -15.5, 3, 3, '#f3c4ae', 0); }
      if (back) oval(c, 0, -1, 20, 18, '#c9926a');
      else path(c, 'M-20 6Q-23 -21 0 -21T20 6Q17 -11 0 -11T-20 6Z', '#c9926a', 2.4);
      break;
    case 'elf':
      // Sways, so it is drawn line by line. path() remembers every shape it is given.
      c.beginPath(); c.moveTo(-18, -8); c.quadraticCurveTo(-12, -24, 4 + sway, -43); c.quadraticCurveTo(8, -22, 18, -8); c.closePath();
      c.fillStyle = look.hatColour ?? '#4d9a5c'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
      path(c, 'M-20 -12L20 -12L17 -4L11 -9L6 -3L0 -9L-6 -3L-11 -9L-17 -4Z', '#d8423c', 2.2);
      oval(c, 4 + sway, -43, 4, 4, '#f2c14e', 2);
      break;
    case 'antlers':
      for (const s of [-1, 1]) for (const [col, lw] of [[INK, 7.5], ['#a9743f', 3.6]] as const) {
        c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath();
        c.moveTo(s * 8, -14); c.quadraticCurveTo(s * 10, -24, s * 18, -31); c.moveTo(s * 11, -23); c.lineTo(s * 8, -32); c.moveTo(s * 13, -26); c.lineTo(s * 22, -24); c.stroke();
      }
      box(c, -19, -14, 38, 6, 3, '#c8403a', 2);
      break;
    case 'headphones':
      oval(c, 0, -18, 8, 7, look.hair); // Bun.
      c.beginPath(); c.arc(0, -1, 20, Math.PI * 1.08, Math.PI * 1.92); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 7.5; c.stroke(); c.strokeStyle = look.accent; c.lineWidth = 3.5; c.stroke();
      if (side) oval(c, -3, 1, 6, 7.5, look.accent); else for (const s of [-1, 1]) box(c, s * 20 - 4.5, -6, 9, 15, 4, look.accent);
  }
}
