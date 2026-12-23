// Holds the app to the baseline in PERFORMANCE.md. Run with: npm run perf
// It needs a real graphics card and a quiet machine. Exits 1 if anything is over budget.
import { loadavg, cpus, platform } from 'node:os';
import { chromium } from 'playwright';
import { createServer } from 'vite';

/** Change a number here only with a reason, and change PERFORMANCE.md with it. */
const BUDGET = {
  fps: 55,       // frames a second, at least
  js: 3,         // milliseconds of script per frame, median, at most
  shapes: { cabin: 1200, lodge: 1800, valley: 1800 }, // things drawn per frame, at most
  lines: 3000,   // line pieces per frame, at most
  sprites: 15,   // new kept pictures in 5 seconds once settled, at most
  paths: 120,    // remembered path() shapes, at most
  parity: 0.5,   // percent of pixels that may differ clearly from the old drawing
};

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({
  channel: 'chromium',
  ignoreDefaultArgs: ['--disable-gpu'],
  args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(platform() === 'linux' ? ['--use-angle=gl', '--ozone-platform=headless'] : [])],
});

let failed = 0;
const check = (name, value, limit, atLeast = false) => {
  const ok = atLeast ? value >= limit : value <= limit;
  if (!ok) failed++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(28)} ${String(value).padStart(7)}   ${atLeast ? 'min' : 'max'} ${limit}`);
};

try {
  if (loadavg()[0] > cpus().length / 4) console.log('Warning: this machine is busy, so the timings may be unfair.');
  for (const room of ['cabin', 'lodge', 'valley']) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.6 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript((room) => {
      localStorage.setItem('agentlings.room', room);
      const raf = window.requestAnimationFrame.bind(window);
      window.frames_ = [];
      window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); window.frames_.push(performance.now() - a); });
    }, room);
    await page.goto(server.resolvedUrls.local[0]);
    // The same scene every run: demo brain off, everyone at work.
    await page.getByRole('button', { name: 'Demo NPCs' }).click();
    await page.evaluate(() => { for (const a of agentlings.get().agents) agentlings.patchAgent(a.id, { status: 'working' }, 'user'); });
    await page.waitForTimeout(8000);
    console.log(room);
    if (!(await page.evaluate(() => scene.fast))) throw new Error('No graphics card available, so there is nothing fair to measure.');

    const m = await page.evaluate(async () => {
      const g = scene.gpu, kept = g.sprites.size, from = scene.frames, at = performance.now();
      window.frames_.length = 0;
      await new Promise((r) => setTimeout(r, 5000));
      const js = [...window.frames_].sort((a, b) => a - b);
      return {
        fps: +(((scene.frames - from) * 1000) / (performance.now() - at)).toFixed(1),
        js: +js[js.length >> 1].toFixed(2),
        shapes: g.room.n, lines: g.lineCount, sprites: g.sprites.size - kept, paths: g.svgs.size,
      };
    });
    check('frames a second', m.fps, BUDGET.fps, true);
    check('script ms per frame', m.js, BUDGET.js);
    check('shapes per frame', m.shapes, BUDGET.shapes[room]);
    check('line pieces per frame', m.lines, BUDGET.lines);
    check('new kept pictures in 5 s', m.sprites, BUDGET.sprites);
    check('remembered paths', m.paths, BUDGET.paths);

    // One frozen moment, drawn both ways.
    const differ = await page.evaluate(async () => {
      window.requestAnimationFrame = () => 0;
      await new Promise((r) => setTimeout(r, 200));
      scene.refit();
      const t = performance.now() / 1000;
      const grab = () => {
        scene.render(t);
        const cv = document.createElement('canvas');
        cv.width = scene.canvas.width; cv.height = scene.canvas.height;
        const c = cv.getContext('2d', { willReadFrequently: true });
        c.drawImage(scene.canvas, 0, 0);
        return c.getImageData(0, 0, cv.width, cv.height).data;
      };
      const a = grab();
      video.set({ engine: 'classic' });
      const b = grab();
      video.set({ engine: 'fast' });
      let n = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 32) n++;
      return +((n * 100) / (a.length / 4)).toFixed(3);
    });
    check('% unlike the old drawing', differ, BUDGET.parity);
    check('errors', errors.length, 0);
    errors.forEach((e) => console.log('       ' + e));
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(failed ? `${failed} over budget. See PERFORMANCE.md.` : 'Within the baseline.');
process.exit(failed ? 1 : 0);
