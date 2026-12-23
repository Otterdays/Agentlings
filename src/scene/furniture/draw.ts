import { shadow, still, type C } from '../draw';
import { drawSolidProp, lookKey, PLAIN, type PropLook } from '../world/solidProp';
import { FURNITURE, type FurnitureId } from './models';

/**
 * Draw one piece of solid indoor furniture standing at 0,0.
 * Cached with `still()` when `keep` is true, so each piece renders once per zoom.
 * Returns false if WebGL is missing, so the caller can fall back to the flat drawing.
 */
export function drawFurniture(c: C, id: FurnitureId, look: Partial<PropLook>, scale: number, keep = true): boolean {
  const m = FURNITURE[id], full: PropLook = { ...PLAIN, snow: 0, ...look };
  const [w, up, down] = m.box;
  let ok = true;
  const paint = (g: C) => {
    const [rx, ry] = m.shade;
    if (rx > 0 && id !== 'chair') shadow(g, 0, 2, rx, ry, 0.28);
    if (!drawSolidProp(g, m, full, scale, keep)) ok = false;
  };
  if (keep) still(c, `furn ${lookKey(m, full)}`, -w / 2, -up, w, up + down, paint);
  else paint(c);
  return ok;
}
