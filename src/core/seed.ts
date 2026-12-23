import type { OfficeState } from './types';

export const seed = (): OfficeState => ({
  agents: [
    { id: 'pip', name: 'Pip', role: 'Builder', deskId: 'd1', status: 'working', task: 'Wrapping up the login page', message: null,
      look: { skin: '#f6cfa8', hair: '#8a4b2a', shirt: '#3f7d58', accent: '#f4ead7', hat: 'santa', cut: 'short' } },
    { id: 'juniper', name: 'Juniper', role: 'Researcher', deskId: 'd3', status: 'idle', task: null, message: null,
      look: { skin: '#c98d62', hair: '#2f2230', shirt: '#e0a03a', accent: '#fff3d6', hat: 'beanie', cut: 'bob' } },
    { id: 'mochi', name: 'Mochi', role: 'Reviewer', deskId: 'd5', status: 'working', task: 'Reading a very long diff', message: null,
      look: { skin: '#fbe0cb', hair: '#e9b7a0', shirt: '#c9788a', accent: '#ffe3e0', hat: 'bear', cut: 'bob' } },
    { id: 'biscuit', name: 'Biscuit', role: 'Fixer', deskId: 'd6', status: 'walking', task: null, message: null,
      look: { skin: '#8d5a3c', hair: '#1f1715', shirt: '#4a76a8', accent: '#f2c14e', hat: 'headphones', cut: 'curls' } },
    // The lodge crew. Their desks only exist in the wide room.
    { id: 'clove', name: 'Clove', role: 'Tester', deskId: 'd7', status: 'working', task: 'Poking the checkout flow', message: null,
      look: { skin: '#f3c39b', hair: '#c9672f', shirt: '#b9463e', accent: '#fff3d6', hat: 'elf', cut: 'braids' } },
    { id: 'maple', name: 'Maple', role: 'Planner', deskId: 'd9', status: 'walking', task: null, message: null,
      look: { skin: '#a86f4a', hair: '#4a2b1c', shirt: '#d9a05b', accent: '#c8403a', hat: 'antlers', cut: 'bob' } },
    { id: 'tofu', name: 'Tofu', role: 'Writer', deskId: 'd10', status: 'idle', task: null, message: null,
      look: { skin: '#fde3cf', hair: '#3a3350', shirt: '#7d6aa8', accent: '#e9e2ff', hat: 'beanie', hatColour: '#8f6fc0', cut: 'short' } },
    { id: 'olive', name: 'Olive', role: 'Designer', deskId: 'd12', status: 'working', task: 'Choosing between two greens', message: null,
      look: { skin: '#7a4a32', hair: '#241815', shirt: '#e3d5bd', accent: '#4d8a58', hat: 'santa', hatColour: '#3f8a5a', cut: 'curls' } },
  ],
  critters: [
    { id: 'reindeer-1', name: 'Deer v1', species: 'reindeer', place: 'roam', model: 'v1', action: 'look', goal: { x: 0.3, y: 0.4 } },
    { id: 'reindeer-2', name: 'Deer v2', species: 'reindeer', place: 'roam', model: 'v2', action: 'look', goal: { x: 0.62, y: 0.8 } },
    { id: 'cat-1', name: 'Cat v2', species: 'cat', model: 'v2', place: 'rug', action: 'sit', goal: { x: 0.3, y: 0.4 } },
  ],
  cubicles: Array.from({ length: 12 }, (_, i) => ({
    id: `d${i + 1}`, label: `Desk ${i + 1}`, // Desks 7 to 12 form a second block to the east.
    col: (i % 3) + (i > 5 ? 3 : 0), row: Math.floor((i % 6) / 3), enabled: i !== 1 && i !== 7,
  })),
  decor: { christmas: true },
  room: 'valley',
  selectedId: null,
});
