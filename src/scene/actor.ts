import type { AgentState, CubicleSlot } from '../core/types';
import { findPath, seatOf, type Dir, type Layout, type Pt, type Spot } from './layout';

const SPEED = 92;
/** Out in the cold, everyone hurries. */
const OUTDOORS = 165;

/** The on-screen body of one agent. Turns a backend status into movement. */
export class Actor {
  x: number;
  y: number;
  dir: Dir = 'down';
  stride = 0;
  moving = false;
  /** Where the body is or is heading. Reserved, so two actors never share a spot. */
  spot: Spot;
  private path: Pt[] = [];
  private pause = 0;
  /** Seconds since the status last changed, for entry animations. */
  statusAge = 9;
  private lastStatus: string;

  constructor(public agent: AgentState, start: Spot, private layout: Layout) {
    this.spot = start;
    this.x = start.x;
    this.y = start.y;
    this.lastStatus = agent.status;
  }

  get arrived() { return !this.path.length; }
  get atDesk() { return this.arrived && this.spot.id === this.agent.deskId; }
  get seated() { return this.arrived && !!this.spot.sit; }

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
    let left = (this.y > 770 ? OUTDOORS : SPEED) * dt;
    while (this.path.length && left > 0) {
      const n = this.path[0], dx = n.x - this.x, dy = n.y - this.y, d = Math.hypot(dx, dy);
      if (d > 0.5) this.dir = Math.abs(dx) > Math.abs(dy) * 0.9 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      const m = Math.min(d, left);
      if (d > 0) { this.x += (dx / d) * m; this.y += (dy / d) * m; }
      this.stride += m; left -= m;
      if (m >= d - 0.001) this.path.shift();
    }
    if (this.arrived) {
      // Face the screen to work. Turn round to the room for everything else.
      const calling = agent.status === 'needs_input' || agent.status === 'error';
      this.dir = calling || (this.atDesk && agent.status !== 'working') ? 'down' : this.spot.dir;
    }
  }
}
