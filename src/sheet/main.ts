import '@fontsource-variable/nunito';
import '../ui/style.css';
import './sheet.css';
import { shadow } from '../scene/draw';
import { SHEETS } from './sheets';

const $ = (id: string) => document.getElementById(id)!;
const grid = $('grid'), xmas = $('xmas'), tabs = $('tabs');
const asked = new URLSearchParams(location.search).get('design');
let sheet = SHEETS.find((s) => s.id === asked) ?? SHEETS[0];
let christmas = true;

/** Room units across one cell, and how far down the feet stand. */
const CELL = 132, FEET = 114;

function render() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  grid.replaceChildren(...sheet.positions.map((p) => {
    const fig = document.createElement('figure'), cv = document.createElement('canvas'), cap = document.createElement('figcaption');
    const size = Math.round(220 * dpr), k = size / CELL, c = cv.getContext('2d');
    cv.width = cv.height = size; cap.textContent = p.label; fig.append(cv, cap);
    if (c) {
      c.scale(k, k); c.translate(CELL / 2, FEET); c.lineJoin = 'round';
      shadow(c, 0, 0, 33, 9, 0.22);
      p.draw(c, k, christmas);
    }
    return fig;
  }));
  document.title = `${sheet.name} pose sheet`;
  $('title').textContent = `${sheet.name}, ${sheet.positions.length} positions`;
  xmas.setAttribute('aria-pressed', String(christmas));
  [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(SHEETS[i] === sheet)));
}

tabs.append(...SHEETS.map((s) => {
  const b = document.createElement('button');
  b.textContent = s.name;
  b.onclick = () => { sheet = s; history.replaceState(null, '', `?design=${s.id}`); render(); };
  return b;
}));
xmas.onclick = () => { christmas = !christmas; render(); };
render();
