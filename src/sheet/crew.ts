import { seed } from '../core/seed';
import { STATUS_META } from '../core/status';
import { STATUSES, type AgentStatus } from '../core/types';
import type { Actor } from '../scene/actor';
import { drawAgentSprite, type Pose } from '../scene/agentSprite';
import { shadow, type C } from '../scene/draw';
import { drawStatus } from '../scene/overlay';

const STANDING: Pose = { t: 1.2, dir: 'down', stride: 0, moving: false, seated: false, typing: false, laptop: false, mug: false, mood: 'calm' };
const POSES: Record<AgentStatus, Partial<Pose>> = {
  idle: {},
  working: { typing: true, laptop: true },
  walking: { moving: true, dir: 'right', stride: 7 },
  needs_input: { mood: 'asking' },
  error: { mood: 'upset' },
};

/** Every crew member in every status, for the website gallery. */
export const CREW = seed().agents.flatMap((agent) => STATUSES.map((status) => ({
  label: `${agent.name}, ${STATUS_META[status].label.toLowerCase()}`,
  draw: (c: C) => {
    shadow(c, 0, 0, 19, 7, 0.3);
    drawAgentSprite(c, agent.look, { ...STANDING, ...POSES[status] });
    drawStatus(c, { agent: { ...agent, status }, x: 0, y: 0, statusAge: 9, atDesk: false } as unknown as Actor, 1.2);
  },
})));
