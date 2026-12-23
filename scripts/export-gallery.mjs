// Renders everything we have drawn into website/images and lists it in website/images.js.
// Run with: npm run gallery
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { SHOTS } from './shots.mjs';

const OUT = new URL('../website/', import.meta.url);
const server = await createServer({ server: { port: 5198 }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const groups = [];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

await rm(new URL('images/', OUT), { recursive: true, force: true });
async function save(group, pictures) {
  await mkdir(new URL(`images/${group.id}/`, OUT), { recursive: true });
  const items = [];
  for (const [i, p] of pictures.entries()) {
    const src = `images/${group.id}/${String(i + 1).padStart(2, '0')}-${slug(p.label)}.webp`;
    await writeFile(new URL(src, OUT), Buffer.from(p.data.split(',')[1], 'base64'));
    items.push({ src, label: p.label, w: p.w, h: p.h });
  }
  groups.push({ ...group, items });
  console.log(group.title, items.length);
}

try {
  // ---- Rooms: the live app with its controls hidden ----
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const toWebp = (png) => page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const k = Math.min(1, 2400 / img.width), cv = document.createElement('canvas');
    cv.width = img.width * k; cv.height = img.height * k;
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, cv.width, cv.height);
    return { data: cv.toDataURL('image/webp', 0.88), w: cv.width, h: cv.height };
  }, png.toString('base64'));
  const shoot = async (label, clip) => ({ label, ...(await toWebp(await page.screenshot({ clip }))) });
  const open = async (room, width, height, staged = false) => {
    await page.setViewportSize({ width, height });
    await page.goto(base);
    await page.addStyleTag({ content: '#toolbar, #panel { display: none !important; }' });
    await page.evaluate(([r, staged]) => {
      const office = window.agentlings;
      if (staged) { office.setRoom('cabin'); office.get().critters.length = 0; }
      office.setRoom(r);
    }, [room, staged]);
    await page.setViewportSize({ width: width + 1, height }); // Nudge the room to re-frame without its controls.
    await page.waitForTimeout(4000);
    // Repeated, because the demo brain takes over again 20 seconds after the last order.
    if (staged) for (let i = 0; i < 3; i++) {
      await page.evaluate(() => { for (const a of window.agentlings.get().agents) window.agentlings.patchAgent(a.id, { status: 'working' }, 'user'); });
      await page.waitForTimeout(10000);
    }
  };
  const christmas = async (on) => { await page.evaluate((v) => window.agentlings.setDecor({ christmas: v }), on); await page.waitForTimeout(1500); };

  const rooms = [];
  await open('cabin', 1400, 968);
  rooms.push(await shoot('The Cabin at Christmas'));
  await christmas(false);
  rooms.push(await shoot('The Cabin'));
  await open('lodge', 2560, 900);
  rooms.push(await shoot('The Lodge at Christmas'));
  rooms.push(await shoot('The great hall', { x: 720, y: 0, width: 1110, height: 900 }));
  await christmas(false);
  rooms.push(await shoot('The Lodge'));
  // Close-ups are staged: no deer passing through, and everyone at their desk.
  // At these window sizes one room unit is one pixel, so a shot is framed by its place in the room.
  const WINDOW = { cabin: [1292, 900], lodge: [2560, 900] };
  const taken = new Map();
  for (const room of Object.keys(WINDOW)) for (const xmas of [true, false]) {
    const shots = SHOTS.filter((s) => s.room === room && (s.christmas ?? true) === xmas);
    if (!shots.length) continue;
    await open(room, ...WINDOW[room], true);
    await christmas(xmas);
    for (const s of shots) {
      const clip = { x: s.x - s.size / 2 - 6, y: s.y - s.size / 2 - 6, width: s.size, height: s.size };
      if (clip.x < 0 || clip.y < 0 || clip.x + s.size > WINDOW[room][0] || clip.y + s.size > WINDOW[room][1]) throw new Error(`"${s.label}" reaches past the edge of the picture. Move it or make it smaller.`);
      taken.set(s, await shoot(s.label, clip));
    }
  }
  const details = SHOTS.map((s) => taken.get(s) ?? (() => { throw new Error(`"${s.label}" names an unknown room: ${s.room}`); })());
  await save({ id: 'rooms', title: 'Rooms', wall: 'full' }, [...rooms, ...details]);

  // ---- Characters: each drawn alone, then centred on what was drawn ----
  await page.goto(`${base}sheet.html`);
  await page.waitForSelector('figure');
  await page.evaluate(() => document.fonts.load('900 24px "Nunito Variable"'));
  const draw = (what, xmas) => page.evaluate(async ([what, xmas]) => {
    const list = what === 'crew' ? (await import('/src/sheet/crew.ts')).CREW : (await import('/src/sheet/sheets.ts')).SHEETS.find((s) => s.id === what).positions;
    const units = what === 'crew' ? 176 : 138, SIZE = 560, k = SIZE / units;
    return list.map(({ label, draw }) => {
      const big = document.createElement('canvas'); big.width = big.height = SIZE * 2;
      const c = big.getContext('2d', { willReadFrequently: true });
      c.lineJoin = 'round'; c.translate(SIZE, SIZE * 1.4); c.scale(k, k);
      c.save();
      if (what !== 'crew') { c.fillStyle = 'rgba(40,18,10,.2)'; c.beginPath(); c.ellipse(0, 0, 33, 9, 0, 0, 7); c.fill(); }
      draw(c, k, xmas); c.restore();
      const px = c.getImageData(0, 0, big.width, big.height).data;
      let l = big.width, r = 0, t = big.height, b = 0;
      for (let y = 0; y < big.height; y++) for (let x = 0; x < big.width; x++) if (px[(y * big.width + x) * 4 + 3] > 24) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
      const cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
      cv.getContext('2d').drawImage(big, Math.round(SIZE / 2 - (l + r) / 2), Math.round(SIZE / 2 - (t + b) / 2));
      return { label, data: cv.toDataURL('image/webp', 0.92), w: SIZE, h: SIZE };
    });
  }, [what, xmas]);

  await save({ id: 'crew', title: 'The crew', wall: 'wood' }, await draw('crew', true));
  // Every design on the pose sheet goes up by itself, with and without Christmas.
  // Deer v1 is a flat side view. It cannot turn or look round, so those positions would only repeat the same picture.
  const canDo = (id) => (p) => id !== 'deer-v1' || !/front|back|looks/i.test(p.label);
  const sheets = await page.evaluate(async () => (await import('/src/sheet/sheets.ts')).SHEETS.map(({ id, name, wall }) => ({ id, name, wall: wall ?? 'snow' })));
  for (const { id, name, wall } of sheets) {
    await save({ id: `${id}-christmas`, title: `${name} at Christmas`, wall }, (await draw(id, true)).filter(canDo(id)));
    await save({ id, title: name, wall }, (await draw(id, false)).filter(canDo(id)));
  }

  await writeFile(new URL('images.js', OUT), `// Written by npm run gallery. Do not edit by hand.\nwindow.GALLERY = ${JSON.stringify(groups, null, 1)};\n`);
} finally {
  await browser.close();
  await server.close();
}
