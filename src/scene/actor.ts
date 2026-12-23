import type { AgentState, CubicleSlot } from '../core/types';
import { newFrame } from './crew-v2/renderer';
import { findPath, seatOf, type Dir, type Layout, type Pt, type Spot } from './layout';

const SPEED = 92;
/** Out in the cold, everyone hurries. */
const OUTDOORS = 165;
const GAIT = 34;
const DIR_YAW: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const POSES = ['walk', 'sit', 'type', 'laptop', 'mug', 'warm', 'ask', 'upset'] as const;

/** The on-screen body of one agent. Turns a backend status into movement. */
export class Actor {
  x: number;
  y: number;
  dir: Dir = 'down';
  yaw = Math.PI / 2;
  stride = 0;
  moving = false;
  /** Where the body is or is heading. Reserved, so two actors never share a spot. */
  spot: Spot;
  private path: Pt[] = [];
  private pause = 0;
  /** Seconds since the status last changed, for entry animations. */
  statusAge = 9;
  private lastStatus: string;
  /** Eased pose weights for the solid model. */
  readonly pose = Object.fromEntries(POSES.map((k) => [k, 0])) as Record<(typeof POSES)[number], number>;
  readonly frame = newFrame();

  constructor(public agent: AgentState, start: Spot, private layout: Layout) {
    this.spot = start;
    this.x = start.x;
    this.y = start.y;
    this.dir = start.dir;
    this.yaw = DIR_YAW[start.dir];
    this.lastStatus = agent.status;
    if (start.sit) this.pose.sit = 1;
    if (agent.status === 'working' && start.id === agent.deskId) this.pose.type = 1;
  }

  get arrived() { return !this.path.length; }
  get atDesk() { return this.arrived && this.spot.id === this.agent.deskId; }
  get seated() { return this.arrived && !!this.spot.sit; }
  get phase() { return this.stride / GAIT; }

  private go(spot: Spot) {
    if (spot.id === this.spot.id) return;
    this.spot = spot;
    this.path = findPath(this, spot);
  }

  update(dt: number, agent: AgentState, cubicles: CubicleSlot[], others: Actor[]) {
    this.agent = agent;
    this.statusAge += dt;
    if (agent.status !== this.lastStatus) { this.lastStatus = agent.status; this.statusAge = 0; this.pause = 0; }

    const desk = cubicles.find((d) => d.id === agent.deskId && d.enabled);
    const taken = new Set(others.filter((o) => o !== this).map((o) => o.spot.id));
    const free = (pred: (s: Spot) => boolean = () => true) => this.layout.spots.filter((s) => !taken.has(s.id) && s.id !== this.spot.id && pred(s));
    const any = (list: Spot[]) => list[Math.floor(Math.random() * list.length)];
    const lostDesk = this.spot.id === agent.deskId && !desk;

    if (agent.status === 'walking') {
      if (this.arrived) {
        this.pause -= dt;
        if (this.pause <= 0) { this.pause = 1.2 + Math.random() * 1.6; this.go(any(free())); }
      }
    } else if (desk && agent.status === 'working') this.go(seatOf(this.layout, desk));
    else if (lostDesk) this.go(any(free((s) => !!s.sit)) ?? any(free()));

    this.moving = !this.arrived;
    let aim = DIR_YAW[this.dir];
    let left = (this.y > 770 ? OUTDOORS : SPEED) * dt;
    while (this.path.length && left > 0) {
      const n = this.path[0], dx = n.x - this.x, dy = n.y - this.y, d = Math.hypot(dx, dy);
      if (d > 0.5) {
        this.dir = Math.abs(dx) > Math.abs(dy) * 0.9 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        aim = Math.atan2(dy, dx);
      }
      const m = Math.min(d, left);
      if (d > 0) { this.x += (dx / d) * m; this.y += (dy / d) * m; }
      this.stride += m; left -= m;
      if (m >= d - 0.001) this.path.shift();
    }
    const working = agent.status === 'working' && this.arrived;
    if (this.arrived) {
      // Face the screen to work. Turn round to the room for everything else.
      const calling = agent.status === 'needs_input' || agent.status === 'error';
      this.dir = calling || (working && !this.atDesk) || (this.atDesk && agent.status !== 'working') ? 'down' : this.spot.dir;
      aim = DIR_YAW[this.dir];
    }

    // Smooth turning and pose blending, like Deer v2 and Cat v2.
    this.yaw += Math.atan2(Math.sin(aim - this.yaw), Math.cos(aim - this.yaw)) * (1 - Math.exp(-dt * 8));
    const k = 1 - Math.exp(-dt * 7);
    const warming = this.arrived && agent.status === 'idle' && (this.spot.id === 'fire' || this.spot.id.startsWith('fire'));
    const targets: Record<(typeof POSES)[number], number> = {
      walk: this.moving ? 1 : 0,
      sit: this.seated ? 1 : 0,
      type: working && this.atDesk ? 1 : 0,
      laptop: working && !this.atDesk ? 1 : 0,
      mug: this.arrived && agent.status === 'idle' && (this.spot.id === 'chairL' || this.spot.id === 'coffee') ? 1 : 0,
      warm: warming ? 1 : 0,
      ask: this.arrived && agent.status === 'needs_input' ? 1 : 0,
      upset: this.arrived && agent.status === 'error' ? 1 : 0,
    };
    for (const name of POSES) this.pose[name] += (targets[name] - this.pose[name]) * k;
  }
}
