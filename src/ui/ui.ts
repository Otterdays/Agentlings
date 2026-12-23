import { crewIn, desksIn, ROOMS } from '../core/rooms';
import { STATUS_META } from '../core/status';
import type { OfficeStore } from '../core/store';
import { STATUSES, type AgentState, type RoomId } from '../core/types';
import { drawAgentSprite } from '../scene/agentSprite';
import { holly, lightString, snowCap } from './trim';

type Props = Record<string, string | ((e: Event) => void)>;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) typeof v === 'string' ? el.setAttribute(k, v) : el.addEventListener(k, v);
  el.append(...kids);
  return el;
}

export interface BrainSwitch { name: string; running: () => boolean; toggle: () => void }
const MOCK = ['Tidy up the README', 'Find the slowest test', 'Check the weather at the North Pole', 'Draft release notes'];

function portrait(a: AgentState) {
  const cv = h('canvas', { width: '112', height: '112', 'aria-hidden': 'true' }), c = cv.getContext('2d')!;
  c.scale(1.6, 1.6); c.translate(35, 83); c.lineJoin = 'round';
  drawAgentSprite(c, a.look, { t: 0, dir: 'down', stride: 0, moving: false, seated: true, typing: false, laptop: false, mug: false, mood: 'calm' });
  return cv;
}

/** Let the glass catch the light where the pointer is. */
export function shine(el: HTMLElement) {
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

export function mountToolbar(root: HTMLElement, store: OfficeStore, brain: BrainSwitch, onZoom: (close: boolean) => void) {
  const rooms = (Object.keys(ROOMS) as RoomId[]).map((id) => h('button', { 'data-room': id, click: () => store.setRoom(id) }, ROOMS[id].label));
  const desks = store.get().cubicles.map((c, i) => h('button', {
    class: 'desk', 'aria-label': c.label, title: `${c.label} on or off`,
    click: () => store.setCubicle(c.id, !store.get().cubicles[i].enabled),
  }, String(i + 1)));
  const xmas = h('button', { class: 'switch', click: () => store.setDecor({ christmas: !store.get().decor.christmas }) }, 'Christmas');
  const demo = h('button', { class: 'switch', title: 'Let the demo brain move the agents around', click: () => { brain.toggle(); sync(); } }, brain.name);
  let close = false;
  const zoom = h('button', { class: 'plain', click: () => onZoom(!close) });
  const mock = h('button', { class: 'go', click: () => {
    const s = store.get(), crew = crewIn(s), agent = crew.find((a) => a.id === s.selectedId) ?? crew[Math.floor(Math.random() * crew.length)];
    store.select(agent.id);
    store.sendCommand(agent.id, MOCK[Math.floor(Math.random() * MOCK.length)]);
  } }, 'Send a mock task');
  root.append(h('div', { class: 'segment', role: 'group', 'aria-label': 'Room' }, ...rooms),
    h('div', { class: 'desks', role: 'group', 'aria-label': 'Desks' }, h('span', {}, 'Desks'), ...desks), xmas, demo, zoom, mock);
  shine(root);
  const sync = () => {
    const s = store.get(), n = desksIn(s).length;
    rooms.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.room === s.room)));
    s.cubicles.forEach((c, i) => { desks[i].setAttribute('aria-pressed', String(c.enabled)); desks[i].hidden = i >= n; });
    xmas.setAttribute('aria-pressed', String(s.decor.christmas));
    demo.setAttribute('aria-pressed', String(brain.running()));
    document.body.classList.toggle('xmas', s.decor.christmas);
  };
  store.subscribe(sync); sync();
  return (f: { close: boolean; canZoom: boolean }) => { close = f.close; zoom.hidden = !f.canZoom; zoom.textContent = !close ? 'Zoom in' : store.get().room === 'valley' ? 'See whole valley' : 'See whole room'; };
}

export function mountPanel(root: HTMLElement, store: OfficeStore, onResize: () => void, ...tools: HTMLElement[]) {
  const rows = store.get().agents.map((a) => {
    const line = h('span', { class: 'line' }), badge = h('span', { class: 'badge' });
    const btn = h('button', { class: 'agent', click: () => store.select(store.get().selectedId === a.id ? null : a.id) },
      portrait(a), h('span', { class: 'who' }, h('strong', {}, a.name), line), badge);
    return { id: a.id, btn, line, badge };
  });

  const title = h('h2'), task = h('p', { class: 'task' }), note = h('p', { class: 'note', role: 'status' });
  const states = STATUSES.map((s) => h('button', {
    class: 'state', style: `--c:${STATUS_META[s].colour};--k:${STATUS_META[s].ink}`,
    click: () => { const id = store.get().selectedId; if (id) store.patchAgent(id, { status: s, message: null }, 'user'); },
  }, STATUS_META[s].label));
  const input = h('textarea', { rows: '2', id: 'command' }), label = h('label', { for: 'command' }), send = h('button', { class: 'go', type: 'submit' }, 'Send');
  const form = h('form', { submit: (e) => {
    e.preventDefault();
    const id = store.get().selectedId, text = input.value.trim();
    if (id && text) { store.sendCommand(id, text); input.value = ''; }
  } }, label, input, send);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  const detail = h('section', { class: 'detail' }, title, task, note, form, h('h3', {}, 'Set state'), h('div', { class: 'states' }, ...states));
  const hint = h('p', { class: 'hint' }, 'Click anyone in the room to give them a job.');
  const body = h('div', { class: 'body', id: 'panel-body' }, h('div', { class: 'crew' }, ...rows.map((r) => r.btn)), hint, detail);
  const fold = h('button', { class: 'plain', 'aria-controls': 'panel-body', 'aria-expanded': 'true', click: () => {
    body.hidden = !body.hidden;
    fold.textContent = body.hidden ? 'Show' : 'Hide'; fold.setAttribute('aria-expanded', String(!body.hidden));
    root.classList.toggle('folded', body.hidden); onResize();
  } }, 'Hide');
  const name = h('h1', {}, 'Agentlings');
  name.insertAdjacentHTML('beforeend', holly);
  root.insertAdjacentHTML('beforeend', snowCap(336) + lightString(312, 3));
  root.append(h('header', {}, name, h('div', { class: 'tools' }, ...tools, fold)), body);
  shine(root);

  let shown: string | null = null;
  const sync = () => {
    const s = store.get(), crew = new Set(crewIn(s).map((a) => a.id));
    for (const r of rows) {
      const a = s.agents.find((x) => x.id === r.id)!, m = STATUS_META[a.status];
      r.btn.hidden = !crew.has(a.id);
      r.line.textContent = a.message ?? a.task ?? a.role; r.badge.textContent = m.label;
      r.badge.style.setProperty('--c', m.colour); r.badge.style.setProperty('--k', m.ink);
      r.btn.setAttribute('aria-pressed', String(a.id === s.selectedId));
    }
    const a = s.agents.find((x) => x.id === s.selectedId);
    detail.hidden = !a; hint.hidden = !!a;
    if (!a) { shown = null; return; }
    title.textContent = `${a.name}, ${a.role.toLowerCase()}`;
    task.textContent = a.task ?? 'No task right now';
    note.textContent = a.message ?? ''; note.hidden = !a.message; note.style.setProperty('--c', STATUS_META[a.status].colour);
    label.textContent = a.status === 'needs_input' ? `Answer ${a.name}` : `Give ${a.name} a task`;
    states.forEach((b, i) => b.setAttribute('aria-pressed', String(STATUSES[i] === a.status)));
    if (shown !== a.id) {
      shown = a.id; input.value = '';
      // Eight rows can push the form out of sight.
      if (!body.hidden) body.scrollTo({ top: body.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  };
  store.subscribe(sync); sync();
  addEventListener('keydown', (e) => { if (e.key === 'Escape') store.select(null); });
}
