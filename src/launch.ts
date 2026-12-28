/* A small second entry, independent of the renderer and the shared world.
 * Begin the room download while they load. Only the router can mount it. */
import './core/missed';
import { audio } from './core/audio';
import { choice, factories, family } from './play/catalog';
import type { Ctx, Screen } from './screens/types';
import { readVault } from './wallet/vault';

export const ROOMS: Record<string, () => Promise<(ctx: Ctx) => Screen>> = {
  '': () => import('./screens/mat').then((m) => m.mat),
  mat: () => import('./screens/mat').then((m) => m.mat),
  toys: () => import('./screens/toys').then((m) => m.toys),
  sky: () => import('./screens/sky').then((m) => m.sky),
  bonk: () => import('./screens/bonk').then((m) => m.bonk),
  fridge: () => import('./screens/fridge').then((m) => m.fridge),
  book: () => import('./screens/book').then((m) => m.book),
  play: () => import('./screens/play').then((m) => m.play),
  hi: () => import('./screens/hi').then((m) => m.hi),
};

const star = document.querySelector<HTMLButtonElement>('.boot-buddy');
star?.addEventListener('pointerdown', () => audio.chime('tap'));
star?.addEventListener('click', e => { if (!e.detail) audio.chime('tap'); });

// A root visit goes straight to the parcel for guests. The router will
// check again once the app is here, including any intervening hash change.
const [room, param] = location.hash.replace(/^#\/?/, '').split('/');
const first = !room && (!location.hash || location.hash === '#') && !readVault() ? 'hi' : room;
// Share the complete request with the actual visit. Vite marks styles as
// requested even when they fail. A second import could otherwise succeed
// with no CSS, bypassing the normal retry and reload buttons.
function loader<T>(modules: Record<string, () => Promise<T>>) {
  const pending = new Map<string, Promise<T>>();
  return (name: string) => {
    if (!pending.has(name)) pending.set(name, modules[name]());
    return pending.get(name)!;
  };
}
export const loadRoom = loader(ROOMS);
export const loadToy = loader(factories);

if (Object.hasOwn(ROOMS, first)) void loadRoom(first).catch(() => {});
if (first === 'play') {
  const { num } = choice(param);
  void loadToy(family(num)).catch(() => {});
}

/** Warm the red Play button after the parcel appears. Other toys only
 * get a head start once the returning child reaches for their picture. */
export function preparePlay(id=4) {
  const network = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (network?.saveData || document.hidden) return;
  void loadRoom('play').catch(() => {});
  void loadToy(family(id)).catch(() => {});
}
