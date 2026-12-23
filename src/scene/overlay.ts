import { STATUS_META } from '../core/status';
import { INK, oval, TAU, type C } from './draw';
import type { Actor } from './actor';

const FONT = '"Nunito Variable", system-ui, sans-serif';

function bubble(c: C, w: number, h: number, fill: string) {
  c.beginPath(); c.roundRect(-w / 2, -h - 8, w, h, Math.min(11, h / 2)); c.moveTo(6, -9); c.lineTo(0, 0); c.lineTo(-6, -9);
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = fill; c.fill();
}

/** Overhead indicator. Drawn after lighting so it is always fully legible. */
export function drawStatus(c: C, a: Actor, t: number) {
  const status = a.agent.status, pop = Math.min(1, a.statusAge * 5), over = 1 + Math.sin(pop * Math.PI) * 0.25;
  // At a desk, sit beside the head so the live screen stays visible.
  const aside = status === 'working' && a.atDesk;
  c.save(); c.translate(a.x + (aside ? 42 : 0), a.y - (aside ? 62 : a.agent.look.hat === 'bear' ? 73 : 82)); c.scale(pop * over, pop * over);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (status === 'needs_input') {
    const s = 1.08 + Math.sin(t * 5) * 0.1; c.scale(s, s);
    bubble(c, 34, 31, '#ffc94d'); c.fillStyle = INK; c.font = `900 24px ${FONT}`; c.fillText('?', 0, -22.5);
  } else if (status === 'error') {
    c.beginPath(); c.moveTo(0, -36); c.lineTo(19, -4); c.lineTo(-19, -4); c.closePath(); c.lineJoin = 'round';
    c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = c.fillStyle = '#e5433b'; c.lineWidth = 4; c.stroke(); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-2.2, -25, 4.4, 11); c.beginPath(); c.arc(0, -8.5, 2.6, 0, TAU); c.fill();
  } else if (status === 'working') {
    bubble(c, 34, 18, '#f6fff4');
    for (let i = 0; i < 3; i++) oval(c, -9 + i * 9, -17 - Math.max(0, Math.sin(t * 7 - i * 0.9)) * 3.5, 2.8, 2.8, '#3f8f5a', 0);
  } else if (status === 'walking') {
    bubble(c, 24, 18, '#eef7ff'); c.strokeStyle = STATUS_META.walking.ink; c.lineWidth = 3; c.lineCap = 'round';
    const o = Math.sin(t * 6) * 1.5; c.beginPath(); c.moveTo(-5 + o, -17); c.lineTo(5 + o, -17); c.moveTo(1 + o, -21); c.lineTo(5 + o, -17); c.lineTo(1 + o, -13); c.stroke();
  } else {
    c.font = `900 13px ${FONT}`; c.lineJoin = 'round';
    for (let i = 0; i < 2; i++) {
      const p = (t * 0.35 + i * 0.5) % 1; c.globalAlpha = Math.sin(p * Math.PI);
      c.strokeStyle = INK; c.lineWidth = 4; c.fillStyle = '#dfe8ff'; const x = 10 + p * 9, y = 4 - p * 20; c.strokeText('z', x, y); c.fillText('z', x, y);
    }
  }
  c.restore();
}

export function drawNameTag(c: C, a: Actor) {
  c.save(); c.font = `800 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(a.agent.name).width + 18; c.translate(a.x, a.y + 22);
  c.beginPath(); c.roundRect(-w / 2, -10, w, 20, 7); c.fillStyle = '#2b1a14'; c.fill(); c.fillStyle = '#fff3dc'; c.fillText(a.agent.name, 0, 0.5); c.restore();
}

/** Name bubble for animals. Sized to its text, tail pointing at x,y. */
export function drawCritterBubble(c: C, name: string, x: number, y: number) {
  c.save(); c.font = `850 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.translate(x, y); bubble(c, c.measureText(name).width + 20, 22, '#fffdf8');
  c.fillStyle = INK; c.fillText(name, 0, -18.5); c.restore();
}

/** Little glyphs that float off a working keyboard. */
export function drawWorkParticles(c: C, a: Actor, t: number) {
  c.save(); c.font = `800 12px ui-monospace, monospace`; c.textAlign = 'center';
  ['{', '+', '}', ';', '*'].forEach((g, i) => {
    const p = (t * 0.42 + i * 0.2) % 1, s = i % 2 ? 1 : -1;
    c.globalAlpha = Math.sin(p * Math.PI) * 0.95; c.fillStyle = i % 3 ? '#fff0b8' : '#a8f5d0';
    c.fillText(g, a.x + s * (27 + p * 14) + Math.sin(t * 2 + i) * 3, a.y - 26 - p * 46);
  });
  c.restore();
}
