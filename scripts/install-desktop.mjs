// Puts Agentlings in the app menu and on the desktop (Linux). Run with: npm run desktop
// The icon is Cat v2, rendered from the code, and is kept outside the project.
import { execFileSync } from 'node:child_process';
import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const data = process.env.XDG_DATA_HOME || `${homedir()}/.local/share`;
const icon = `${data}/icons/hicolor/512x512/apps/agentlings.png`;
const script = fileURLToPath(new URL('launch.sh', import.meta.url));

const server = await createServer({ server: { port: 5196 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage();
  await page.goto(`${server.resolvedUrls.local[0]}sheet.html`);
  const png = await page.evaluate(async () => {
    const { CAT_POSITIONS } = await import('/src/sheet/cat.ts');
    const big = document.createElement('canvas'); big.width = big.height = 1024;
    const c = big.getContext('2d', { willReadFrequently: true });
    c.lineJoin = 'round'; c.translate(512, 800); c.scale(8, 8);
    CAT_POSITIONS.find((p) => p.label === 'Sitting, front').draw(c, 8, true);
    // Crop to what was drawn and centre it.
    const px = c.getImageData(0, 0, 1024, 1024).data;
    let l = 1024, r = 0, t = 1024, b = 0;
    for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) if (px[(y * 1024 + x) * 4 + 3] > 24) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    const side = Math.max(r - l, b - t) * 1.06, out = document.createElement('canvas'); out.width = out.height = 512;
    out.getContext('2d').drawImage(big, (l + r - side) / 2, (t + b - side) / 2, side, side, 0, 0, 512, 512);
    return out.toDataURL('image/png');
  });
  await mkdir(icon.slice(0, icon.lastIndexOf('/')), { recursive: true });
  await writeFile(icon, Buffer.from(png.split(',')[1], 'base64'));
} finally {
  await browser.close();
  await server.close();
}

const entry = `[Desktop Entry]
Type=Application
Name=Agentlings
Comment=Your cozy office of little agents
Exec="${script}"
Icon=${icon}
Terminal=false
Categories=Game;
StartupWMClass=Agentlings
`;
let desktop = `${homedir()}/Desktop`;
try { desktop = execFileSync('xdg-user-dir', ['DESKTOP']).toString().trim(); } catch { /* The usual place. */ }
await chmod(script, 0o755);
await mkdir(`${data}/applications`, { recursive: true });
for (const file of [`${data}/applications/agentlings.desktop`, `${desktop}/Agentlings.desktop`]) {
  await writeFile(file, entry);
  await chmod(file, 0o755);
}
// GNOME will not run a desktop icon until it is marked trusted.
try { execFileSync('gio', ['set', `${desktop}/Agentlings.desktop`, 'metadata::trusted', 'true']); } catch { console.log('Right-click the desktop icon and choose Allow Launching.'); }
console.log('Agentlings is on your desktop and in the app menu.');
