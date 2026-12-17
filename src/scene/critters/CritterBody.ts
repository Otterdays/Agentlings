import type { CritterState } from '../../core/types';
import { oval, seen, shadow, type C } from '../draw';
import type { Rect } from '../layout';
import type { CritterPose } from './pose';
import { drawReindeer } from './reindeer-v1/rig';
import { drawReindeerV2, newFrame } from './reindeer-v2/renderer';

const SPEED = 44;
/** Its finer build reads small beside v1, so it stands a little larger. */
const V2_SIZE = 1.14;
const PRINT_GAP = 15;
const PRINT_LIFE = 14;

/** The on-screen body of one critter. Acts out whatever the critter brain decided. */
export class CritterBody {
  x: number;
  y: number;
  private stride = 0;
  private heading = 1;
  private turn = 1;
  private yaw = 0.3;
  private frame = newFrame();
  private pose = { walk: 0, graze: 0, look: 0, rest: 0 };
  private prints: { x: number; y: number; age: number }[] = [];
  private sincePrint = 0;

  constructor(public critter: CritterState, private yard: Rect) {
    ({ x: this.x, y: this.y } = this.goal());
  }

  /** Goals are 0..1 across the yard, so the brain needs no knowledge of any room. */
  private goal() {
    const { goal } = this.critter, { x, y, w, h } = this.yard;
    return { x: x + goal.x * w, y: y + goal.y * h };
  }

  update(dt: number, critter: CritterState) {
    this.critter = critter;
    const g = this.goal(), dx = g.x - this.x, dy = g.y - this.y, d = Math.hypot(dx, dy);
    // Get up before setting off.
    const walking = critter.action === 'walk' && d > 2;
    if (walking && this.pose.rest < 0.15) {
      const m = Math.min(d, SPEED * dt);
      this.x += (dx / d) * m; this.y += (dy / d) * m;
      this.stride += m; this.sincePrint += m;
      if (Math.abs(dx) > 4) this.heading = Math.sign(dx);
      if (this.sincePrint > PRINT_GAP) { this.sincePrint = 0; this.prints.push({ x: this.x - this.heading * 16, y: this.y + (this.prints.length % 2 ? 3 : -3), age: 0 }); }
    }
    const k = 1 - Math.exp(-dt * 4.5), to = (v: number, on: boolean) => v + ((on ? 1 : 0) - v) * k;
    this.pose.walk = to(this.pose.walk, walking);
    this.pose.graze = to(this.pose.graze, critter.action === 'graze');
    this.pose.look = to(this.pose.look, critter.action === 'look');
    this.pose.rest = to(this.pose.rest, critter.action === 'rest');
    this.turn += (this.heading - this.turn) * (1 - Math.exp(-dt * 9));
    // Turn the short way round. Standing still, angle a little toward the viewer.
    const aim = walking ? Math.atan2(dy, dx) : this.heading > 0 ? 0.42 : Math.PI - 0.42;
    this.yaw += Math.atan2(Math.sin(aim - this.yaw), Math.cos(aim - this.yaw)) * (1 - Math.exp(-dt * 4));
    this.prints.forEach((p) => (p.age += dt));
    this.prints = this.prints.filter((p) => p.age < PRINT_LIFE);
  }

  /** Where the name bubble points: just above the antlers. */
  get top() { return this.y - (this.critter.model === 'v2' ? 116 : 106) + this.pose.rest * 20 + this.pose.graze * 34; }

  draw(c: C, t: number, christmas: boolean, scale: number) {
    for (const p of this.prints) oval(c, p.x, p.y, 3.2, 2.2, `rgba(84,108,160,${0.5 * (1 - p.age / PRINT_LIFE)})`, 0);
    if (!seen(this.x, 70)) return;
    shadow(c, this.x, this.y, 33, 8, 0.26);
    const pose: CritterPose = { t, stride: this.critter.model === 'v2' ? this.stride / V2_SIZE : this.stride, turn: this.turn, yaw: this.yaw, christmas, ...this.pose };
    c.save(); c.translate(this.x, this.y);
    if (this.critter.model === 'v2') c.scale(V2_SIZE, V2_SIZE);
    // v2 needs WebGL. Without it, that deer borrows the v1 drawing.
    if (this.critter.model === 'v1' || !drawReindeerV2(c, pose, scale * V2_SIZE, this.frame)) {
      // Turning squashes through the side view. Never reach zero width.
      c.scale(Math.sign(this.turn || 1) * Math.max(0.2, Math.abs(this.turn)), 1);
      drawReindeer(c, pose);
    }
    c.restore();
  }
}
