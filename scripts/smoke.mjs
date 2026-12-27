#!/usr/bin/env node
/* The smoke test: build the site, serve it the way GitHub Pages does, and open every room in headless
 * Chrome against the live testnet, at desktop and phone sizes.
 *
 *   pnpm smoke                                   # root build (https://pippop.pet layout)
 *   SMOKE_SITE=https://example.github.io/pippop pnpm smoke   # under a project path
 *   SMOKE_QUICK=1  desktop only · SMOKE_NO_BUILD=1  reuse the last build · SMOKE_SHOTS=dir  keep screenshots
 *   SMOKE_BROWSER=firefox  the same rooms in Firefox (its built-in WebDriver BiDi; no geckodriver)
 *   SMOKE_FRAMES=1  measure animation frames after each room settles, without playing
 *
 * Check the welcome buttons, shelf controls and Book tabs in both phone orientations.
 * A room also fails on an uncaught exception or console error, a room that never mounts, sideways
 * scroll, a blank 3D view, or any request outside the configured base path. Without the browser
 * it skips, and with CI set a skip is a failure. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { decodePng, measure } from './lib/png.mjs';
import { siteOf, build, serve } from './lib/pages.mjs';

/* SMOKE_BROWSER=firefox drives Firefox (WebDriver BiDi, built in) instead of Chrome */
const FIREFOX = /^(firefox|ff)$/i.test(process.env.SMOKE_BROWSER || '');
const driver = FIREFOX ? await import('../playtest/lib/bidi.mjs') : await import('../playtest/lib/cdp.mjs');
const { sleep } = driver;
const find = FIREFOX ? driver.findFirefox : driver.findChrome;
const launch = FIREFOX ? () => driver.launchFirefox() : () => driver.launchChrome({ width: 1280, height: 800 });

const { SITE, BASE, OUT } = siteOf(process.env.SMOKE_SITE || 'https://pippop.pet');
const QUICK = !!process.env.SMOKE_QUICK;
const FRAMES = !!process.env.SMOKE_FRAMES;
const SHOTS = process.env.SMOKE_SHOTS ? resolve(process.env.SMOKE_SHOTS) : null;
const CI = !!process.env.CI;

try { find(); } catch {
  console.log(`smoke: no ${FIREFOX ? 'Firefox' : 'Chrome'} here, skipped`);
  process.exit(CI ? 1 : 0);
}

/* ── build, then a Pages-like server ── */
build({ SITE, BASE, OUT }, { reuse: !!process.env.SMOKE_NO_BUILD });
const pages = await serve({ BASE, OUT });
const ORIGIN = pages.origin, outside = pages.outside;

/* ── the rooms ── */
const ROOMS = ['#/hi', '#/play/4', '#/', '#/toys', '#/toys/14', '#/sky', '#/bonk', '#/fridge', '#/book', '#/bonk/abc', '#/nowhere'];
const CONTROLS = ['#/hi', '#/play/4', '#/toys/14', '#/book'];
const DEVICES = [['desktop', 1280, 800, false, ROOMS]];
if (!QUICK) DEVICES.push(['phone', 390, 844, true, ROOMS], ['landscape', 844, 390, true, CONTROLS]);
// third parties a visitor's browser may be refused by (guild servers without CORS, a chain hiccup):
// the game says so in its own words; they are not the page's errors
const ALLOW = [/blocked by CORS policy/i, /paste\.c-net\.org/i, /net::ERR_(FAILED|NAME_NOT_RESOLVED|CONNECTION_REFUSED|TIMED_OUT)/i, /cosmos\/tx\/v1beta1\/txs\/[0-9A-F]+/, /status of 404.*\/structs\/(player|planet|fleet|struct)\//i, /WebSocket connection to 'wss:/i, /GL Driver Message \(OpenGL, Performance/i];

// Runs inside either browser. Only click shelf navigation and a Book tab. Never start setup or play.
function checkControls(room) {
  const fails = [];
  const find = (selector) => document.querySelector(selector);
  function target(selector) {
    const el = find(selector);
    if (!el) { fails.push('missing ' + selector); return; }
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
      fails.push('outside viewport or hidden ' + selector);
    else if (el instanceof HTMLImageElement) {
      if (!el.complete || !el.naturalWidth) fails.push('broken image ' + selector);
    } else if (el.disabled || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
      fails.push('cannot tap ' + selector);
    return el;
  }
  if (room === '#/hi') {
    target('.hello .start-btn');
    target('.hello img[alt="Pip Pop"]');
    target('.hello [aria-label="New"]');
    target('.hello a[href="#/sky"]');
    target('.hello .return-btn');
  }
  if (room === '#/play/4') {
    target('.play-head button');
    target('.play-prev');
    target('.play-next');
    target('.play-choose');
    target('.play-dice');
    target('button[aria-label="Sound"]');
    if (!find('.play-surface:not([aria-busy])')) fails.push('playroom did not load');
  }
  if (room === '#/toys/14') {
    const selected = (name) => {
      const card = find('.toy-room .toy-card:not([hidden]) h2');
      const option = find('.toy-row [aria-selected="true"]');
      if (card?.textContent !== name || option?.getAttribute('aria-label') !== name) fails.push('expected ' + name + ' on the shelf and card');
    };
    selected('Digger');
    target('.toy-room .toy-card a[href="#/play/show-14"]');
    target('.shelf-turns [aria-label="Next"]')?.click();
    selected('Popper');
    target('.shelf-turns [aria-label="Back"]')?.click();
    selected('Digger');
    target('.toy-room .toy-card [aria-label="Close"]')?.click();
    if (find('.toy-room .toy-card:not([hidden]), .shelf-turns:not([hidden])')) fails.push('toy card did not close');
    if (document.activeElement !== target('.toy-row [data-key="toy:14"]')) fails.push('focus did not return to Digger');
  }
  if (room === '#/book') {
    for (const name of ['Play', 'Things', 'Stuff', 'Do', 'Up', 'Toys']) {
      const tab = target('.book [role="tab"][aria-label="' + name + '"]');
      if (name === 'Toys') tab?.click();
    }
  }
  return fails;
}

// Optional, informational only. Do not turn a busy CI machine into a layout failure.
function sampleFrames() {
  return new Promise((resolve) => {
    const times = [];
    const frame = (now) => {
      times.push(now);
      const elapsed = now - times[0];
      if (elapsed < 3000) return requestAnimationFrame(frame);
      const gaps = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
      resolve({ fps: +((times.length - 1) * 1000 / elapsed).toFixed(1), p95ms: +gaps[Math.floor(gaps.length * .95)].toFixed(1) });
    };
    requestAnimationFrame(frame);
  });
}

const results = [];
const b = await launch();
console.log(`smoke: ${b.version || ''}`);
try {
  if (SHOTS) await mkdir(SHOTS, { recursive: true });
  for (const [dev, w, h, mobile, rooms] of DEVICES) {
    const page = await b.newPage({ width: w, height: h, isolated: true });
    if (mobile) await page.setViewport(w, h, { mobile: true });
    for (const room of rooms) {
      const fails = [];
      const url = `${ORIGIN}${BASE}${room}`;
      try {
        await page.goto(url);
        // the boot splash leaves once the first room has mounted
        await page.waitFor(`!document.getElementById('boot') && !!document.body.dataset.room`, { timeout: 25000, what: 'the room to mount' }).catch((e) => fails.push('never mounted: ' + e.message.split(' (last')[0]));
        await sleep(2500);
        const m = await page.eval(`({ room: document.body.dataset.room, title: document.title, over: document.documentElement.scrollWidth - innerWidth, app: document.getElementById('app')?.children.length || 0, lab: (window.__lab && window.__lab.errors) || [] })`);
        if (m.over > 1) fails.push(`sideways scroll: ${m.over}px`);
        if (!/Pip Pop/.test(m.title)) fails.push(`title "${m.title}"`);
        const frames = FRAMES && !['#/', '#/bonk/abc', '#/nowhere'].includes(room)
          ? await page.eval(`(${sampleFrames})()`, { timeout: 10000 }) : undefined;
        const png = await page.screenshot(SHOTS ? join(SHOTS, `${dev}-${room.replace(/\W+/g, '_') || 'root'}.png`) : null);
        const img = decodePng(png);
        const sky = measure(img, { x: Math.floor(w * 0.2), y: Math.floor(h * 0.25), w: Math.floor(w * 0.6), h: Math.floor(h * 0.4) });
        if (sky.dark > 0.85 || sky.mean < 20) fails.push(`blank 3D view (mean ${sky.mean.toFixed(0)}, dark ${(sky.dark * 100).toFixed(0)}%)`);
        if (CONTROLS.includes(room)) {
          fails.push(...await page.eval(`(${checkControls})(${JSON.stringify(room)})`));
          if (room === '#/book' && !fails.length) {
            await page.waitFor(`document.querySelector('.book [role="tab"][aria-label="Toys"][aria-selected="true"]') &&
              document.querySelectorAll('.book [role="tabpanel"] [data-toy]').length === 22 &&
              [...document.querySelectorAll('.book .toy-portrait img')].filter(i=>i.complete && i.naturalWidth>0).length===22`, { timeout: 5000, what: 'all 22 toy portraits in the Book' });
          }
        }
        for (const e of page.errors(ALLOW)) fails.push(`${e.kind}: ${e.text.split('\n')[0].slice(0, 180)}`);
        results.push({ dev, room, ok: !fails.length, fails, landed: m.room, frames });
      } catch (e) {
        results.push({ dev, room, ok: false, fails: [e.message] });
      }
    }
    await page.close();
  }
} finally { await b.close(); pages.close(); }

if (outside.length) results.push({ dev: '-', room: 'base path', ok: false, fails: [...new Set(outside)].map((p) => 'request outside the base: ' + p) });
const bad = results.filter((r) => !r.ok);
for (const r of results) {
  const timing = r.frames ? ` · ${r.frames.fps} fps · p95 ${r.frames.p95ms} ms` : '';
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.dev.padEnd(9)} ${r.room.padEnd(12)}${r.landed ? ' → ' + r.landed : ''}${timing}${r.fails.length ? '\n       ' + r.fails.join('\n       ') : ''}`);
}
console.log(`\nsmoke: ${results.length - bad.length}/${results.length} passed (${SITE}, ${FIREFOX ? 'Firefox' : 'Chrome'})`);
if (SHOTS) await writeFile(join(SHOTS, 'smoke.json'), JSON.stringify(results, null, 2));
process.exit(bad.length ? 1 : 0);
