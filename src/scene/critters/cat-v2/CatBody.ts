import type { CritterState } from '../../../core/types';
import { oval, seen, shadow, type C } from '../../draw';
import { findPath, freeSpot, seatOf, type Layout, type Pt } from '../../layout';
import { CAT_REST } from './pose';
import { drawCatV2, newFrame } from './renderer';

const SPEED = 48;
const ZOOM = 165;
const POSES = ['walk', 'run', 'sit', 'groom', 'loaf', 'sleep', 'stretch', 'play', 'knead', 'look', 'purr'] as const;

/**
 * The on-screen cat. The critter brain names a place and a thing to do; this finds
 * the way there round the furniture, and does it on arrival.
 */
export class CatBody {
  x: number;
  y: number;
  private path: Pt[] = [];
  private goal = '';
  private stride = 0;
  private yaw = CAT_REST.yaw;
  private heading = 1;
  private pose = Object.fromEntries(POSES.map((k) => [k, 0])) as Record<(typeof POSES)[number], number>;
  private frame = newFrame();
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  /** `desks` are the seats someone works at, so the cat can go and bother them. */
  constructor(public critter: CritterState, private L: Layout, private desks: Parameters<typeof seatOf>[1][]) {
    ({ x: this.x, y: this.y } = this.place());
    this.goal = this.key();
  }

  private key() { const { place, goal } = this.critter; return `${place}:${goal.x}:${goal.y}`; }

  /** Turn the brain's idea of a place into somewhere in this room. */
  private place(): Pt {
    const { L } = this, { place, goal } = this.critter, jx = (goal.x - 0.5) * 60, jy = goal.y * 24;
    const desk = this.desks[Math.floor(goal.x * this.desks.length) % (this.desks.length || 1)];
    const at: Pt =
      place === 'fire' ? { x: L.fire.x + jx * 2, y: 236 + jy } :
      place === 'rug' ? { x: L.table.x + jx * 2.5, y: L.table.y + 56 + jy } :
      place === 'tree' ? { x: L.tree.x - 60 + jx, y: L.tree.y + 70 + jy } :
      place === 'coffee' ? { x: L.coffee.x + jx, y: L.coffee.y + 56 + jy } :
      place === 'desk' && desk ? { x: seatOf(L, desk).x + (goal.y > 0.5 ? 42 : -42), y: seatOf(L, desk).y + 14 } :
      { x: L.l + 60 + goal.x * (L.r - L.l - 120), y: 230 + goal.y * 440 };
    return freeSpot(at);
  }

  update(dt: number, critter: CritterState) {
    this.critter = critter;
    if (this.key() !== this.goal) { this.goal = this.key(); this.path = findPath(this, this.place()); }
    const { action } = critter, run = action === 'run' && !this.calm.matches;
    // A petted cat stops where it is. Otherwise it gets where it was going first.
    const walking = action !== 'purr' && this.path.length > 0;
    const up = this.pose.sit + this.pose.loaf + this.pose.sleep + this.pose.stretch < 0.3;
    let aim = this.heading > 0 ? 0.55 : Math.PI - 0.55;
    if (walking && up) {
      let left = (run ? ZOOM : SPEED) * dt;
      while (left > 0 && this.path.length) {
        const to = this.path[0], dx = to.x - this.x, dy = to.y - this.y, d = Math.hypot(dx, dy);
        const m = Math.min(d, left);
        if (d > 0.01) { this.x += (dx / d) * m; this.y += (dy / d) * m; aim = Math.atan2(dy, dx); if (Math.abs(dx) > 1) this.heading = Math.sign(dx); }
        left -= m || left; this.stride += m;
        if (d - m < 0.5) this.path.shift();
      }
    } else if (action === 'purr' || action === 'look') aim = Math.PI / 2 - this.heading * 0.45;

    const k = 1 - Math.exp(-dt * 4.5);
    for (const name of POSES) {
      const on = walking ? name === 'walk' || (name === 'run' && run) : name === action;
      this.pose[name] += ((on ? 1 : 0) - this.pose[name]) * k;
    }
    this.yaw += Math.atan2(Math.sin(aim - this.yaw), Math.cos(aim - this.yaw)) * (1 - Math.exp(-dt * (run ? 10 : 5)));
  }

  /** Where the name bubble points: just above the ears, or the hat. */
  get top() { return this.y - 56 + this.pose.sleep * 24 + this.pose.loaf * 11 + this.pose.play * 9 - this.pose.sit * 3; }

  hit(x: number, y: number) { return Math.abs(x - this.x) < 26 && y > this.top && y < this.y + 8; }

  draw(c: C, t: number, christmas: boolean, scale: number) {
    if (!seen(this.x, 70)) return;
    shadow(c, this.x, this.y, 20, 6, 0.28);
    c.save(); c.translate(this.x, this.y);
    drawCatV2(c, { ...this.pose, t, stride: this.stride / 0.78, yaw: this.yaw, christmas }, scale, this.frame);
    c.restore();
  }

  /** Hearts while purring, z's while asleep. Drawn after the lighting, clear of the cat. */
  drawSigns(c: C, t: number) {
    const heart = this.pose.purr, sleep = this.pose.sleep;
    if (heart > 0.3) for (let i = 0; i < 3; i++) {
      const p = (t * 0.6 + i / 3) % 1, x = this.x + 42 + Math.sin(t * 3 + i * 2) * 5, y = this.top + 12 - p * 34;
      c.globalAlpha = Math.sin(p * Math.PI) * heart;
      oval(c, x - 2.6, y, 3.4, 3.4, '#c8403a', 0); oval(c, x + 2.6, y, 3.4, 3.4, '#c8403a', 0);
      c.fillStyle = '#c8403a'; c.beginPath(); c.moveTo(x - 5.8, y + 1); c.lineTo(x, y + 8); c.lineTo(x + 5.8, y + 1); c.fill();
    }
    if (sleep > 0.7) {
      c.font = '900 12px "Nunito Variable", system-ui, sans-serif'; c.lineJoin = 'round'; c.strokeStyle = '#2b1a14'; c.lineWidth = 3.5; c.fillStyle = '#dfe8ff';
      for (let i = 0; i < 2; i++) {
        const p = (t * 0.3 + i * 0.5) % 1, x = this.x + 28 + p * 9, y = this.y - 14 - p * 22;
        c.globalAlpha = Math.sin(p * Math.PI); c.strokeText('z', x, y); c.fillText('z', x, y);
      }
    }
    c.globalAlpha = 1;
  }
}
