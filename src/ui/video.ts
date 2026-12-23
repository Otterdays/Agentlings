import { BEST, type Video, type VideoSettings } from '../core/video';
import { h, shine } from './ui';

/** One row of choices. The first is always the best looking. */
interface Row { key: keyof Video; label: string; choices: [label: string, value: Video[keyof Video]][] }
const ROWS: Row[] = [
  { key: 'style', label: 'Style', choices: [['Solid', 'solid'], ['Flat', 'flat']] },
  { key: 'sharpness', label: 'Sharpness', choices: [['Full', 1], ['75%', 0.75], ['50%', 0.5]] },
  { key: 'fps', label: 'Frames a second', choices: [['Most', 0], ['30', 30], ['15', 15]] },
  { key: 'snow', label: 'Snowfall', choices: [['Full', 'full'], ['Light', 'light']] },
  { key: 'engine', label: 'Drawing', choices: [['New', 'fast'], ['Old', 'classic']] },
];
const SWITCHES: [key: 'glass' | 'rest' | 'meter', label: string][] = [
  ['glass', 'Frosted glass'],
  ['rest', 'Slow down behind other windows'],
  ['meter', 'Show frame rate'],
];

/** What the panel needs to know about the scene. */
export interface Stats { frames: () => number; fast: () => boolean }

/** The video settings panel. Returns the button that opens it. */
export function mountVideo(root: HTMLElement, meter: HTMLElement, video: VideoSettings, stats: Stats): HTMLButtonElement {
  const set = (key: keyof Video, value: Video[keyof Video]) => video.set({ [key]: value });
  const rows = ROWS.map((r) => ({ ...r, buttons: r.choices.map(([label, value]) => h('button', { click: () => set(r.key, value) }, label)) }));
  const switches = SWITCHES.map(([key, label]) => ({ key, button: h('button', { class: 'switch', click: () => set(key, !video.get()[key]) }, label) }));
  const note = h('p', { class: 'hint' }, 'This browser cannot use the new drawing, so the old one is running.');
  const best = h('button', { class: 'plain', click: () => video.set({ ...BEST, meter: video.get().meter }) }, 'Best look');
  const close = h('button', { class: 'plain', click: () => show(false) }, 'Close');
  root.append(h('header', {}, h('h2', {}, 'Video'), best, close),
    ...rows.map((r) => h('div', { class: 'row' }, h('span', { id: `video-${r.key}` }, r.label), h('div', { class: 'segment', role: 'group', 'aria-labelledby': `video-${r.key}` }, ...r.buttons))),
    note, h('div', { class: 'switches' }, ...switches.map((s) => s.button)));
  shine(root);

  const open = h('button', { class: 'plain', 'aria-controls': root.id, click: () => show(!!root.hidden) }, 'Video');
  const show = (on: boolean) => { root.hidden = !on; open.setAttribute('aria-expanded', String(on)); if (on) sync(); else if (root.contains(document.activeElement)) open.focus(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });

  let timer = 0;
  const sync = () => {
    const v = video.get();
    for (const r of rows) r.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(r.choices[i][1] === v[r.key])));
    for (const s of switches) s.button.setAttribute('aria-pressed', String(v[s.key]));
    best.disabled = (Object.keys(BEST) as (keyof Video)[]).every((k) => k === 'meter' || v[k] === BEST[k]);
    note.hidden = v.engine !== 'fast' || stats.fast();
    document.body.classList.toggle('clear', !v.glass);
    meter.hidden = !v.meter;
    if (v.meter && !timer) {
      let from = stats.frames(), at = performance.now();
      meter.textContent = '… fps';
      timer = window.setInterval(() => {
        const n = stats.frames(), now = performance.now();
        meter.textContent = `${Math.round(((n - from) * 1000) / (now - at))} fps`; from = n; at = now;
      }, 1000);
    } else if (!v.meter) { clearInterval(timer); timer = 0; }
  };
  video.subscribe(sync); show(false); sync();
  return open;
}
