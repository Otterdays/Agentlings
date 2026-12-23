import { drawFurniture } from '../scene/furniture/draw';
import { FURNITURE, type FurnitureId } from '../scene/furniture/models';
import type { PropLook } from '../scene/world/solidProp';
import type { Position, Sheet } from './sheets';

const TURNS = ['Front', 'Front right', 'Right', 'Back right', 'Back', 'Back left', 'Left', 'Front left'];

const WORDS: Record<FurnitureId, { on: string; off: string; kinds: [string, string, string, string] }> = {
  desk: { on: 'Powered on', off: 'Vacant', kinds: ['Coral panel', 'Amber panel', 'Sage panel', 'Slate panel'] },
  chair: { on: 'In use', off: 'Vacant', kinds: ['Whole', 'Base only', 'Front back', 'Rear back'] },
  armchair: { on: 'With pillow', off: 'Plain', kinds: ['Pine green', 'Berry red', 'Ochre', 'Slate blue'] },
  table: { on: 'Set', off: 'Bare', kinds: ['Cream book', 'Cream book', 'Green book', 'Green book'] },
  board: { on: 'Notes on', off: 'Blank', kinds: ['Wood', 'Wood', 'Wood', 'Wood'] },
  coffee: { on: 'Brewing', off: 'Off', kinds: ['Red machine', 'Red machine', 'Green machine', 'Green machine'] },
  longtable: { on: 'Mugs out', off: 'Cleared', kinds: ['Oak', 'Oak', 'Oak', 'Oak'] },
  stool: { on: 'Ready', off: 'Ready', kinds: ['Berry red', 'Pine green', 'Ochre', 'Slate blue'] },
  tree: { on: 'Lit star', off: 'Unlit', kinds: ['Classic', 'Classic', 'Classic', 'Classic'] },
};

/** 30 positions per piece: 8 directions on, 8 off, 4 kinds from 2 sides, plus 6 extra views/Christmas states. */
function positions(id: FurnitureId): Position[] {
  const m = FURNITURE[id], w = WORDS[id], fit = 112 / Math.max(m.box[0], m.box[1] + m.box[2]);
  const at = (label: string, look: Partial<PropLook>): Position => ({ label, draw: (c, scale, christmas) => {
    c.save(); c.translate(0, -Math.max(0, m.box[2] * fit - 16)); c.scale(fit, fit);
    drawFurniture(c, id, { ...look, christmas: look.christmas ?? christmas }, scale * fit, false); c.restore();
  } });
  const turn = (i: number) => (-i * Math.PI) / 4;
  return [
    ...TURNS.map((t, i) => at(`${w.on}, ${t.toLowerCase()}`, { yaw: turn(i), on: true })),
    ...TURNS.map((t, i) => at(`${w.off}, ${t.toLowerCase()}`, { yaw: turn(i) + 0.25, on: false, kind: id === 'stool' ? 1 : 0 })),
    ...w.kinds.map((k, i) => at(k, { kind: i, yaw: -0.4, on: true })),
    ...w.kinds.map((k, i) => at(`${k}, side`, { kind: i, yaw: 0.75, on: false })),
    at('Everyday, front', { yaw: 0, on: true, christmas: false }),
    at('Everyday, angle', { yaw: -0.55, on: true, christmas: false }),
    at('Everyday, back', { yaw: Math.PI, on: true, christmas: false }),
    at('Festive, front', { yaw: 0, on: true, christmas: true }),
    at('Festive, angle', { yaw: 0.55, on: true, christmas: true }),
    at('Festive, off', { yaw: -0.35, on: false, christmas: true }),
  ];
}

export const FURNITURE_SHEETS: Sheet[] = (Object.keys(FURNITURE) as FurnitureId[]).map((id) => ({
  id: `furn-${id}`, name: FURNITURE[id].name, wall: 'wood', positions: positions(id),
}));
