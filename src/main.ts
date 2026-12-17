import '@fontsource-variable/nunito';
import './ui/style.css';
import type { Brain } from './brains/Brain';
import { CritterBrain } from './brains/critters/CritterBrain';
import { DemoBrain } from './brains/demo/DemoBrain';
import { seed } from './core/seed';
import { OfficeStore } from './core/store';
import { Scene } from './scene/Scene';
import { mountPanel, mountToolbar } from './ui/ui';

const store = new OfficeStore(seed());
// Remember which room was open. Storage can be blocked, so never depend on it.
try {
  if (localStorage.getItem('agentlings.room') === 'lodge') store.setRoom('lodge');
  store.subscribe((s) => localStorage.setItem('agentlings.room', s.room));
} catch { /* Opens in the cabin. */ }

// Animals have their own brain, independent of whoever runs the agents.
new CritterBrain().start(store);

// Swap this one line to put a different brain in charge of the agents.
const brain: Brain = new DemoBrain();
let stop: (() => void) | null = brain.start(store);

// With no brain running, commands still show up on the agent.
store.onCommand(({ agentId, text }) => {
  if (!stop) store.patchAgent(agentId, { status: 'working', task: text, message: null }, 'user');
});

const $ = (id: string) => document.getElementById(id)!;
const toolbar = $('toolbar'), panel = $('panel');
let scene: Scene | null = null;

const showFrame = mountToolbar(toolbar, store, {
  name: brain.name,
  running: () => !!stop,
  toggle: () => { if (stop) { stop(); stop = null; } else stop = brain.start(store); },
}, (close) => scene?.setClose(close));
mountPanel(panel, store, () => scene?.refit());

scene = new Scene($('room') as HTMLCanvasElement, store, () => {
  if (innerWidth <= 900) return { right: 0, top: toolbar.offsetHeight + 20, bottom: innerHeight * (panel.classList.contains('folded') ? 0.12 : 0.44) + 24 };
  return { right: panel.classList.contains('folded') ? 0 : panel.offsetWidth + 24, top: 0, bottom: toolbar.offsetHeight + 24 };
});
scene.onFrame = showFrame;
scene.refit();
scene.start();

// Handy for poking at state from the console: agentlings.patchAgent('pip', { status: 'error' }, 'user')
if (import.meta.env.DEV) Object.assign(window, { agentlings: store });
