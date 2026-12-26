/* Renders Pip Pop's share card and app icons from the game itself, with headless Chrome.
 *   GAME_URL=http://localhost:5198/ LAB_GPU=1 node scripts/brand.mjs
 * Writes public/og.png (1200×630 link preview), favicon-32.png, apple-touch-icon.png, icon-192.png,
 * icon-512.png and icon-maskable-512.png. Needs a running game (pnpm dev) for the welcome scene.
 * Pass --card-only to refresh the share card without touching the app icons. */
import { join, dirname } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUB = join(HERE, '..', 'public');
const GAME = process.env.GAME_URL || 'http://localhost:5197/';

const b = await launchChrome({ width: 1200, height: 630 });
try {
  // Keep the wordmark and toys in the game's own composition. A fresh context always starts at Hi.
  const c = await b.newPage({ width: 1200, height: 630, isolated: true });
  await c.setViewport(1200, 630, { scale: 2 });
  await c.emulateMedia({ 'prefers-reduced-motion': 'reduce' });
  await c.goto(new URL('#/hi', GAME).href);
  await c.eval(`
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    while (document.querySelector('#boot') || !document.querySelector('.hello .wordmark')) await frame();
    await document.querySelector('.hello .wordmark').decode();
    if (!document.querySelector('#world')?.getContext('webgl2')) throw Error('No WebGL for the share card');
    const style = document.createElement('style');
    style.textContent = [
      '#hud, .hand, #bubbles, .hello-bottom > * { display: none !important }',
      '.hello { padding: 26px 0 6px }',
      '.wordmark { width: 506px }',
    ].join(' ');
    document.head.append(style);
    // Let the room's ResizeObserver and renderer apply the new framing.
    await frame(); await frame(); await frame();
  `, { timeout: 8000 });
  // Render at double density for smooth toy edges, then capture at the size advertised by the site.
  const { data } = await c.send('Page.captureScreenshot', {
    format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 0.5 },
  });
  const png = Buffer.from(data, 'base64');
  if (png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) throw Error('Unexpected share card size');
  await writeFile(join(PUB, 'og.png'), png);
  await c.close();
  console.log('wrote public/og.png');

  if (!process.argv.includes('--card-only')) await renderIcons();
} finally { await b.close(); }

async function renderIcons() {
  // Transparent where the platform allows it, solid where it doesn't.
  const icon = pathToFileURL(join(HERE, 'brand', 'icon.html')).href;
  for (const [file, size, mask] of [['favicon-32.png', 32], ['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180, true], ['icon-maskable-512.png', 512, true]]) {
    const p = await b.newPage({ width: size, height: size });
    await p.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    await p.goto(icon + (mask ? '#mask' : ''));
    await sleep(300);
    await p.screenshot(join(PUB, file));
    await p.close();
  }
  console.log('wrote the icons');
}
