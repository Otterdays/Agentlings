import type { AgentStatus } from '../../core/types';
import type { Brain } from '../Brain';
import { ERRORS, QUESTIONS, TASKS } from './script';

const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const between = (a: number, b: number) => (a + Math.random() * (b - a)) * 1000;

/** How long each state lasts in seconds, and what may follow it. */
const FLOW: Record<AgentStatus, { secs: [number, number]; next: AgentStatus[] }> = {
  idle: { secs: [5, 10], next: ['working', 'working', 'walking'] },
  walking: { secs: [10, 18], next: ['working', 'working', 'idle'] },
  working: { secs: [14, 28], next: ['idle', 'walking', 'working', 'needs_input', 'error'] },
  needs_input: { secs: [14, 20], next: ['working'] },
  error: { secs: [9, 14], next: ['working', 'idle'] },
};
/** After the user sets a state by hand, leave that agent alone this long. */
const HANDS_OFF_MS = 20_000;

/** Self-contained NPC brain. No network, no model. Delete this folder to remove it. */
export class DemoBrain implements Brain {
  readonly id = 'demo-npc';
  readonly name = 'Demo NPCs';

  start: Brain['start'] = (store) => {
    const timers = new Map<string, number>();

    const schedule = (id: string, ms: number) => {
      clearTimeout(timers.get(id));
      timers.set(id, window.setTimeout(() => step(id), ms));
    };

    const enter = (id: string, status: AgentStatus, task?: string) => {
      const agent = store.get().agents.find((a) => a.id === id);
      if (!agent) return;
      const fresh = status === 'working' && agent.status !== 'needs_input' && agent.status !== 'error';
      store.patchAgent(id, {
        status,
        task: task ?? (status === 'idle' || status === 'walking' ? null : fresh ? pick(TASKS) : agent.task ?? pick(TASKS)),
        message: status === 'needs_input' ? pick(QUESTIONS) : status === 'error' ? pick(ERRORS) : null,
      }, 'brain');
      schedule(id, between(...FLOW[status].secs));
    };

    const step = (id: string) => {
      const agent = store.get().agents.find((a) => a.id === id);
      if (agent) enter(id, pick(FLOW[agent.status].next));
    };

    const offCommand = store.onCommand(({ agentId, text }) => enter(agentId, 'working', text));
    const offPatch = store.onAgentPatch((id, patch, source) => {
      if (source === 'user' && patch.status) schedule(id, HANDS_OFF_MS);
    });
    store.get().agents.forEach((a, i) => schedule(a.id, 5000 + i * 3500));

    return () => {
      offCommand();
      offPatch();
      timers.forEach((t) => clearTimeout(t));
    };
  };
}
