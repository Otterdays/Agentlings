/**
 * Close-up pictures of the rooms for the website. One line per picture.
 *
 * x and y are the middle of the subject in room units, the same numbers used in
 * src/scene/layout.ts. `size` is the width of the square around it. Things stand
 * on their y, so the middle of something tall is above that. Before the picture is
 * taken, the deer leave and every agent sits down to work.
 * Christmas is on unless a line says christmas: false.
 */
export const SHOTS = [
  { label: 'Tree and toy train', room: 'lodge', x: 930, y: 290, size: 330 },
  { label: 'Fireplace and cat', room: 'lodge', x: 1290, y: 190, size: 300 },
  { label: 'Armchairs and rug', room: 'lodge', x: 1274, y: 400, size: 400 },
  { label: 'Long table', room: 'lodge', x: 1590, y: 607, size: 300 },
  { label: 'A desk at work', room: 'lodge', x: 1930, y: 260, size: 250 },

  { label: 'Coffee bar', room: 'lodge', x: 1650, y: 344, size: 230 },
  { label: 'Planning board', room: 'lodge', x: 900, y: 550, size: 200 },
  { label: 'Front door', room: 'lodge', x: 1274, y: 718, size: 230 },
  { label: 'Bookshelf', room: 'lodge', x: 784, y: 141, size: 200 },
  { label: 'Snow at the window', room: 'lodge', x: 1070, y: 100, size: 180 },
];
