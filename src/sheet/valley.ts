import { MODELS, type ModelId } from '../scene/world/models';
import { drawProp } from '../scene/world/prop';
import { PLAIN, type PropLook } from '../scene/world/solidProp';
import type { Position, Sheet } from './sheets';

const TURNS = ['Front', 'Front right', 'Right', 'Back right', 'Back', 'Back left', 'Left', 'Front left'];
/** What lit and dark, and the four kinds, are called for each model. */
const WORDS: Record<ModelId, { on: string; off: string; kinds: [string, string, string, string] }> = {
  pine: { on: 'Trimmed', off: 'Wild', kinds: ['Full', 'Tall', 'Young', 'Leaning'] },
  birch: { on: 'Trimmed', off: 'Wild', kinds: ['Single', 'Twin', 'Crooked', 'Wide'] },
  cottage: { on: 'Lit', off: 'Dark', kinds: ['Logs', 'Red', 'Green', 'Cream'] },
  tower: { on: 'Lit', off: 'Dark', kinds: ['Logs', 'Red', 'Green', 'Cream'] },
  lantern: { on: 'Lit', off: 'Dark', kinds: ['Post', 'Post', 'Post', 'Post'] },
  snowman: { on: 'Built', off: 'Built', kinds: ['Top hat', 'Bobble hat', 'Bucket', 'Earmuffs'] },
  campfire: { on: 'Burning', off: 'Cold', kinds: ['Open', 'With a pot', 'Turned logs', 'Crossed logs'] },
  bench: { on: 'With blanket', off: 'Plain', kinds: ['Split log', 'With a back', 'Red blanket', 'Stump'] },
  well: { on: 'Bucket up', off: 'Bucket down', kinds: ['Wood roof', 'Red roof', 'Green roof', 'Blue roof'] },
  sled: { on: 'Loaded', off: 'Empty', kinds: ['Firewood', 'Sacks', 'Cushion', 'Churns'] },
  stall: { on: 'Open', off: 'Closed', kinds: ['Red', 'Green', 'Blue', 'Gold'] },
  bridge: { on: 'Lit', off: 'Dark', kinds: ['Whole', 'Far side', 'Near rail', 'Lanterns'] },
  rock: { on: 'Crystals', off: 'Plain', kinds: ['Boulder', 'Pair', 'Slab', 'Standing stone'] },
  peak: { on: 'Last sun', off: 'In shade', kinds: ['First', 'Second', 'Third', 'Fourth'] },
};

/** Eight directions lit, eight dark, four kinds from two sides, then under more and less snow. */
function positions(id: ModelId): Position[] {
  const m = MODELS[id], w = WORDS[id], fit = 112 / Math.max(m.box[0], m.box[1] + m.box[2]);
  const at = (label: string, look: Partial<PropLook>): Position => ({ label, draw: (c, scale, christmas) => {
    c.save(); c.translate(0, -Math.min(m.box[2] * fit, 26)); c.scale(fit, fit);
    drawProp(c, id, { ...PLAIN, ...look, christmas }, scale * fit, false); c.restore();
  } });
  const turn = (i: number) => (-i * Math.PI) / 4;
  return [
    ...TURNS.map((t, i) => at(`${w.on}, ${t.toLowerCase()}`, { yaw: turn(i) })),
    ...TURNS.map((t, i) => at(`${w.off}, ${t.toLowerCase()}`, { yaw: turn(i) + 0.3, on: false, kind: w.on === w.off || w.kinds[0] === w.kinds[1] ? 1 : 0 })),
    ...w.kinds.map((k, i) => at(k, { kind: i, yaw: -0.45 })),
    ...w.kinds.map((k, i) => at(`${k}, dark side`, { kind: i, yaw: 0.75, on: false, snow: 0.6 })),
    at('No snow', { snow: 0, yaw: -0.45 }), at('First dusting', { snow: 0.35, yaw: -0.45 }), at('Half covered', { snow: 0.65, yaw: 0.45 }),
    at('Deep winter', { snow: 1.3, yaw: 0.45 }), at('No snow, back', { snow: 0, yaw: 2.6 }), at('No snow, dark', { snow: 0, yaw: 0.45, on: false }),
  ];
}

export const VALLEY_SHEETS: Sheet[] = (Object.keys(MODELS) as ModelId[]).map((id) => ({ id: `valley-${id}`, name: MODELS[id].name, wall: 'snow', positions: positions(id) }));
