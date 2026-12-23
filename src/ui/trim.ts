/** Christmas trim for the glass panels. Inline SVG, hidden by CSS when the decor is off. */

/** Snow settled along a top edge `w` wide, with a few drips. */
export function snowCap(w: number) {
  let d = `M8 20Q2 12 12 8`;
  for (let x = 12, i = 0; x < w - 14; i++) { const nx = Math.min(w - 14, x + 34 + ((i * 17) % 26)); d += `Q${(x + nx) / 2} ${(i * 5) % 4} ${nx} 8`; x = nx; }
  d += `Q${w - 2} 12 ${w - 8} 20`;
  for (let x = w - 8, i = 0; x > 8; i++) { const nx = Math.max(8, x - 20 - ((i * 13) % 22)); d += `Q${(x + nx) / 2} ${20 + ((i * 7) % 11)} ${nx} ${18 + (i % 2) * 2}`; x = nx; }
  return `<svg class="trim cap" width="${w}" height="34" viewBox="0 0 ${w} 34" aria-hidden="true"><path d="${d}Z" fill="#fff"/><path d="M16 12Q${w / 2} 5 ${w - 16} 12" fill="none" stroke="#dbe9fa" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>`;
}

const COLOURS = ['#e2504a', '#f3b23f', '#4fae72', '#4d9fe0', '#e87fb0'];

/** Bulbs take turns in this many groups. */
const TURNS = 7;

/**
 * A drooping string of lights. Each group of bulbs has a second, glowing copy on top,
 * and only that copy's opacity moves. The browser can do that without redrawing anything.
 */
export function lightString(w: number, swags: number) {
  const s = w / swags, bulbs: string[] = [], lit: string[][] = Array.from({ length: TURNS }, () => []);
  let d = `M0 4`;
  for (let i = 0; i < swags; i++) {
    d += `Q${(i + 0.5) * s} 28 ${(i + 1) * s} 4`;
    for (let j = 1; j < 5; j++) {
      const u = j / 5, n = i * 4 + j, x = (i + u) * s, y = 4 + 48 * u * (1 - u);
      const bulb = `<g class="bulb" style="color:${COLOURS[n % 5]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-2" y="-1" width="4" height="4" rx="1" fill="#2f5a45"/><path d="M0 2C5 5 4 12 0 14C-4 12 -5 5 0 2Z" fill="currentColor"/><path d="M-1 5Q-2.4 8 -1 10" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>`;
      bulbs.push(bulb); lit[n % TURNS].push(bulb);
    }
  }
  return `<svg class="trim lights" width="${w}" height="34" viewBox="0 0 ${w} 34" aria-hidden="true"><path d="${d}" fill="none" stroke="#2f5a45" stroke-width="2"/>${bulbs.join('')}</svg>`
    + lit.map((b, i) => `<svg class="trim lights lit" style="--i:${i}" width="${w}" height="34" viewBox="0 0 ${w} 34" aria-hidden="true">${b.join('')}</svg>`).join('');
}

const LEAF = 'M0 0Q5 -3 6 -9Q11 -8 14 -13Q18 -9 24 -11Q23 -5 27 0Q23 5 24 11Q18 9 14 13Q11 8 6 9Q5 3 0 0Z';
export const holly = `<svg class="trim holly" width="46" height="34" viewBox="0 0 46 34" aria-hidden="true"><g transform="translate(23 22) rotate(-28) scale(.85)"><path d="${LEAF}" fill="#2f8556"/><path d="M2 0H23" stroke="#9fd8ae" stroke-width="1.4"/></g><g transform="translate(23 22) rotate(208) scale(.85)"><path d="${LEAF}" fill="#3c9a66"/><path d="M2 0H23" stroke="#b5e4c0" stroke-width="1.4"/></g><g fill="#d63c42"><circle cx="19" cy="21" r="4.6"/><circle cx="27" cy="21" r="4.6"/><circle cx="23" cy="27" r="4.6"/></g><g fill="#fff" opacity=".8"><circle cx="17.6" cy="19.5" r="1.2"/><circle cx="25.6" cy="19.5" r="1.2"/><circle cx="21.6" cy="25.5" r="1.2"/></g></svg>`;
