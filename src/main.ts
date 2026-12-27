/* One renderer, one public sky. A guest can open the parcel or play
 * before any of the player tools have been downloaded. */
import './styles.css';
import { ROOMS, loadRoom, preparePlay } from './launch';
import { live } from './chain/live';
import { readVault, VAULT_KEY } from './wallet/vault';
import { hud, loadPlayer } from './session';
import { bubble, h } from './core/dom';
import { retryPage } from './core/retry';
import { icon } from './ui/icons';
import { audio, ambience } from './core/audio';
import { world } from './world/world';
import { mountGuide } from './ui/hand';
import { paperStage } from './ui/fallback';
import type { Screen } from './screens/types';

const app = document.getElementById('app')!;
let current: Screen | null = null;
let routing = 0;
let returnHash = '', failedHash = '';
let removePaper: (() => void) | undefined, afterLoss = 0;
function showPaper() {
  if (!world.ok && current && !removePaper) removePaper = paperStage(current.el);
}
function hidePaper() {
  clearTimeout(afterLoss);
  removePaper?.();
  removePaper = undefined;
}

/** A room and its parameter, or where a bad link should land instead. */
function parse(): { name: string; param?: string; fix?: string } {
  const raw = (location.hash || '#/').replace(/^#\/?/, '');
  const [name, p0] = raw.split('/');
  let param: string | undefined;
  try { param = p0 ? decodeURIComponent(p0) : undefined; }
  catch { return { name: '', fix: '#/' }; }
  if (name && !Object.hasOwn(ROOMS, name)) return { name: '', fix: '#/' };
  // only kid ids go to a mat or a fight; only real toys to the shelf
  if ((name === 'mat' || name === 'bonk') && param && !/^1-\d+$/.test(param)) return { name, fix: name === 'mat' ? '#/' : '#/bonk' };
  if (name === 'toys' && param && !/^(?:[1-9]|1[0-9]|2[0-2])$/.test(param)) param = undefined;
  return { name, param };
}

async function route(event?: HashChangeEvent) {
  // A rollback refreshes the dock without rebuilding the room still on screen.
  if (event?.newURL && event.newURL === event.oldURL) return;
  if (current && !returnHash) returnHash = (event?.oldURL ? new URL(event.oldURL).hash : location.hash) || '#/';
  const my = ++routing;
  const r = parse();
  if (r.fix) { history.replaceState(null, '', r.fix); return route(); }
  const hash = location.hash;
  let make;
  try {
    const room = loadRoom(r.name);
    // A direct toy link can be played while a returning pet is restored.
    // Forms and the shared rooms still wait for their normal account checks.
    if (r.name === 'play') {
      if (readVault()) void loadPlayer().catch(() => bubble('Key', 'key', 'uh'));
      make = await room;
    } else if (r.name === 'hi' && !readVault()) make = await room;
    else [make] = await Promise.all([room, loadPlayer()]);
  } catch (e) {
    if (my !== routing || hash !== location.hash) return;
    console.error('[pippop] room download', e);
    if (current) {
      history.replaceState(null, '', returnHash);
      returnHash = '';
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: location.href, newURL: location.href }));
      audio.chime('uh');
      if (hash === failedHash) void retryPage(hash, () => my === routing);
      failedHash = hash;
    } else {
      // A fresh visit may have a stale bundle URL. Reload the same deep link.
      app.querySelector('.room-retry')?.remove();
      const retry = h('button', { type: 'button', class: 'pill huge room-retry', 'aria-label': 'Try again',
        style: { position: 'absolute', inset: '0', margin: 'auto', width: 'fit-content', height: 'fit-content' },
        onclick: () => void retryPage(hash, () => my === routing, false) }, icon('gift', 56), '↻');
      app.append(retry);
      reveal();
      retry.focus({ preventScroll: true });
    }
    return;
  }
  if (my !== routing || hash !== location.hash) return;
  const from = returnHash;
  returnHash = failedHash = '';
  for (const veil of [...document.querySelectorAll('.veil')].reverse()) {
    veil.querySelector<HTMLElement>('[data-dismiss]')?.click();
    veil.remove();
  }
  hidePaper();
  current?.leave();
  const keep = app.querySelector('#hud');
  for (const c of [...app.children]) if (c !== keep) c.remove();
  document.body.dataset.room = r.name || 'mat';
  try {
    current = make({ from, param: r.param, go: (p) => { if (location.hash === p) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = p; } });
    // analytics (only a pippop.pet build carries the tag): every room counts as a page of its own
    (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.('event', 'page_view', { page_title: `Pip Pop · ${current?.title || r.name || 'Mat'}`, page_location: location.href, page_path: location.pathname + location.hash });
  } catch (e) {
    // a room that will not open never strands you: say so, and stay in the sky
    console.error('[pippop] room failed', e);
    current = null;
    reveal();
    bubble('Oops', 'oops', 'uh', { action: { label: 'Mat', icon: 'mat', run: () => { location.hash = '#/'; } } });
    return;
  }
  app.append(current.el);
  showPaper();
  document.title = current.title ? `${current.title} · Pip Pop` : 'Pip Pop';
  if (from) audio.chime('tap');
  reveal();
}

/* Mobile browsers zoom on a pinch or a quick double tap; zoomed in, the game's fixed controls no longer
 * sit under the finger. The page never zooms (the 3D mat has its own pinch); text fields still can. */
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => { if (!(e.target as HTMLElement | null)?.closest?.('input, textarea')) e.preventDefault(); }, { passive: false });

/* Escape closes the top box, with its safe answer. */
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented) return;
  const veils = document.querySelectorAll('.veil');
  const veil = veils[veils.length - 1] as HTMLElement | undefined;
  // a box on top keeps the keyboard inside it
  if (e.key === 'Tab' && veil) {
    const f = [...veil.querySelectorAll<HTMLElement>('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((x) => !(x as HTMLButtonElement).disabled && x.offsetParent);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    return;
  }
  if (e.key !== 'Escape') return;
  if (veil) { e.preventDefault(); const btn = veil.querySelector<HTMLElement>('[data-dismiss]'); if (btn) btn.click(); else veil.remove(); return; }
  // no box: Escape closes an open card
  const x = [...document.querySelectorAll<HTMLElement>('section.card .x')].find((b) => b.offsetParent);
  x?.click();
});

async function boot() {
  // Keep the loading toy and its retry button usable until the game can
  // appear with all its controls in place, even on a slow connection.
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[data-entry-style]')) {
    if (link.hasAttribute('data-failed')) return;
    if (!link.sheet && !await new Promise<boolean>(resolve => {
      link.addEventListener('load', () => resolve(true), {once:true});
      link.addEventListener('error', () => resolve(false), {once:true});
    })) return;
    link.media = 'all';
  }
  const canvas = document.getElementById('world') as HTMLCanvasElement;
  world.mount(canvas);
  // Only a renderer that finished mounting can take over from the
  // picture toy. Some browsers lose the context during construction.
  if (world.renderer) {
    canvas.addEventListener('webglcontextlost', () => { afterLoss = window.setTimeout(showPaper, 600); });
    canvas.addEventListener('webglcontextrestored', hidePaper);
  }
  live.start();
  app.append(hud.root);
  window.addEventListener('storage', e => {
    if ((e.key === VAULT_KEY || !e.key) && readVault()) void loadPlayer().catch(() => bubble('Key', 'key', 'uh'));
  });
  window.addEventListener('hashchange', route);
  if (!location.hash || location.hash === '#') {
    if (!readVault()) history.replaceState(null, '', '#/hi');
  }
  await route().catch((e) => console.error('[pippop] route', e));
}

// A newer hash may have superseded the first download. Only the room
// that actually mounted (or its retry control) should dismiss the star.
let revealed = false;
function reveal() {
  if (revealed) return;
  revealed = true;
  mountGuide();
  const b = document.getElementById('boot');
  if (b) {
    b.inert = true;
    b.classList.add('gone');
    setTimeout(() => b.remove(), 150);
  }
  // Let the compositor present the toy before any optional downloads.
  requestAnimationFrame(() => setTimeout(() => {
    if (world.ok && document.querySelector('.hello .start-btn')) preparePlay();
    window.dispatchEvent(new Event('pippop:ready'));
    if (import.meta.env.PROD && isSecureContext && 'serviceWorker' in navigator) {
      setTimeout(() => void keepToys(), 1200);
    }
  }, 0));
  document.addEventListener('pointerdown', e => {
    if (e.target instanceof Element && e.target.closest('button[aria-label=Sound]')) return;
    audio.firstTap();
    ambience.start();
  }, { once: true });
}

async function keepToys() {
  try {
    const workers = navigator.serviceWorker;
    const scope = import.meta.env.BASE_URL;
    const registration = await workers.register(scope+'sw.js', {scope, updateViaCache:'none'});
    function share(entries: PerformanceEntry[]) {
      // During an update the old page may still be open in another tab.
      // Give this page's files to the replacement, even while it waits.
      const loaded = entries.map(entry => entry.name)
        .filter(name => name.startsWith(registration.scope) && !name.includes('?'));
      if (!loaded.length) return;
      for (const w of [registration.installing,registration.waiting,registration.active]) {
        if (w && w.state !== 'redundant') w.postMessage({loaded});
      }
    }
    const warm = () => share(performance.getEntriesByType('resource'));
    registration.addEventListener('updatefound',warm);
    warm();
    // A request started before the worker took control may finish
    // afterwards. Only watch the handoff, never monitor ongoing play.
    if (!workers.controller || registration.installing || registration.waiting) {
      let cutoff = Infinity;
      workers.addEventListener('controllerchange', () => { cutoff = performance.now(); }, {once:true});
      const late = new PerformanceObserver(list => share(list.getEntries().filter(e => e.startTime < cutoff)));
      late.observe({entryTypes:['resource']});
      setTimeout(() => late.disconnect(),30000);
    }
  } catch { /* Private browsing and embedded WebKit can decline storage. */ }
}

void boot();
