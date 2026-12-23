import { box, INK, oval, path, shadow, type C } from '../draw';
import { MODELS, type ModelId } from './models';
import { drawSolidProp, type PropLook } from './solidProp';

/** Draw one valley object standing at 0,0, on its shadow. */
export function drawProp(c: C, id: ModelId, look: PropLook, scale: number, grounded = true) {
  const m = MODELS[id], [rx, ry] = m.shade;
  // Light comes from the left, so shadows lie to the right.
  if (grounded && rx) { shadow(c, rx * 0.3, 2, rx * 1.15, ry * 1.15, 0.13); shadow(c, rx * 0.12, 1, rx, ry, 0.2); }
  if (!drawSolidProp(c, m, look, scale)) simple(c, id, look);
}

/** Something simpler for a machine without WebGL, never a hole. */
function simple(c: C, id: ModelId, look: PropLook) {
  const wood = '#b07549', snow = '#f4f8ff', lit = look.on ? '#ffd98a' : '#5b6b86';
  if (id === 'pine') {
    box(c, -6, -22, 12, 22, 2, '#7b4a2b');
    for (const [w, y, h] of [[54, -18, 66], [42, -60, 62], [28, -104, 60]]) { path(c, `M${-w} ${y}Q0 ${y + 12} ${w} ${y}L0 ${y - h}Z`, '#3b7860'); path(c, `M${-w * 0.4} ${y - h * 0.55}Q0 ${y - h * 0.4} ${w * 0.4} ${y - h * 0.55}L0 ${y - h}Z`, snow, 0); }
  } else if (id === 'cottage' || id === 'tower') {
    const w = id === 'tower' ? 34 : 72, h = id === 'tower' ? 220 : 82;
    box(c, -w, -h, w * 2, h, 3, wood); path(c, `M${-w - 14} ${-h + 4}L0 ${-h - 74}L${w + 14} ${-h + 4}Z`, snow);
    box(c, -14, -52, 28, 52, 6, '#a4523a'); box(c, -w + 8, -62, 20, 24, 2, lit); box(c, w - 28, -62, 20, 24, 2, lit);
  } else if (id === 'peak') path(c, 'M-420 60L-170 -300L-60 -200L60 -460L240 -200L420 60Z', '#cfdcf2');
  else if (id === 'lantern') { box(c, -2.5, -80, 5, 80, 2, '#453f52'); box(c, -8, -102, 16, 22, 3, lit); }
  else if (id === 'bridge') { if (look.kind !== 2) box(c, -146, -16, 292, 34, 3, '#cc925c'); box(c, -146, look.kind === 2 ? -18 : -46, 292, 7, 3, wood); }
  else if (id === 'snowman') { oval(c, 0, -20, 25, 21, snow); oval(c, 0, -48, 18, 16, snow); oval(c, 0, -70, 14, 13, snow); oval(c, -5, -72, 1.8, 2.4, INK, 0); oval(c, 5, -72, 1.8, 2.4, INK, 0); }
  else if (id === 'birch') { box(c, -5, -150, 10, 150, 4, '#ece6e2'); }
  else if (id === 'rock') oval(c, 0, -16, 38, 24, '#9a929b');
  else { const [w, up] = MODELS[id].box; box(c, -w * 0.38, -up * 0.5, w * 0.76, up * 0.5, 5, wood); box(c, -w * 0.42, -up * 0.6, w * 0.84, 12, 6, snow); }
}
