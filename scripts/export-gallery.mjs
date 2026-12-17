// Renders everything we have drawn into website/images and lists it in website/images.js.
// Run with: npm run gallery
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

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
  // At this size one room unit is one pixel, so details can be framed by their place in the room.
  await open('lodge', 2560, 900);
  const at = (x, y, size) => ({ x: x - size / 2 - 6, y: y - size / 2 - 6, width: size, height: size });
  rooms.push(await shoot('The Lodge at Christmas'));
  rooms.push(await shoot('The great hall', { x: 720, y: 0, width: 1110, height: 900 }));
  await christmas(false);
  rooms.push(await shoot('The Lodge'));
  // Details are staged: no deer passing through, and everyone at their desk.
  await open('lodge', 2560, 900, true);
  const details = [
    await shoot('Tree and toy train', at(930, 290, 330)),
    await shoot('Fireplace and cat', at(1290, 190, 300)),
    await shoot('Armchairs by the fire', at(1274, 400, 400)),
    await shoot('Long table', at(1590, 607, 300)),
    await shoot('A desk at work', at(1930, 260, 250)),
  ];
  await save({ id: 'rooms', title: 'Rooms', wall: 'full' }, [...rooms, ...details]);

  // ---- Characters: each drawn alone, then centred on what was drawn ----
  await page.goto(`${base}sheet.html`);
  await page.waitForSelector('figure');
  await page.evaluate(() => document.fonts.load('900 24px "Nunito Variable"'));
  const draw = (what, xmas) => page.evaluate(async ([what, xmas]) => {
    const list = what === 'crew' ? (await import('/src/sheet/crew.ts')).CREW : (await import('/src/sheet/sheets.ts')).SHEETS.find((s) => s.id === what).positions;
    const units = what === 'crew' ? 148 : 138, SIZE = 560, k = SIZE / units;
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
  await save({ id: 'deer-v2-christmas', title: 'Deer v2 at Christmas', wall: 'snow' }, await draw('deer-v2', true));
  await save({ id: 'deer-v2', title: 'Deer v2', wall: 'snow' }, await draw('deer-v2', false));
  // Deer v1 is a flat side view. It cannot turn or look round, so those positions would only repeat the same picture.
  const canDo = (p) => !/front|back|looks/i.test(p.label);
  await save({ id: 'deer-v1-christmas', title: 'Deer v1 at Christmas', wall: 'snow' }, (await draw('deer-v1', true)).filter(canDo));
  await save({ id: 'deer-v1', title: 'Deer v1', wall: 'snow' }, (await draw('deer-v1', false)).filter(canDo));

  await writeFile(new URL('images.js', OUT), `// Written by npm run gallery. Do not edit by hand.\nwindow.GALLERY = ${JSON.stringify(groups, null, 1)};\n`);
} finally {
  await browser.close();
  await server.close();
}
