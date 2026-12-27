import { audio } from './core/audio';
import { h } from './core/dom';
import { icon } from './ui/icons';

// Keep the same sound switch under the finger even if a player session
// opens in another tab while the child is playing.
const sound = h('button', { type: 'button', class: 'meter', 'aria-label': 'Sound',
  onclick: () => { audio.toggle(); paintSound(); } });
function paintSound() {
  sound.setAttribute('aria-pressed', String(!audio.quiet));
  sound.replaceChildren(icon(audio.quiet ? 'mute' : 'sound', 30));
}
paintSound();
const row = h('div', { class: 'row', style: { gap: '8px', alignItems: 'flex-start', flexWrap: 'nowrap' } }, sound);
const top = h('header', { class: 'top' }, row);
export const hud = { root: h('div', { id: 'hud' }, top), top, row };
export type Hud = typeof hud;

type Player = typeof import('./player');
export let player: Player | undefined;
let opening: Promise<Player> | undefined;

/** A room change, setup and a storage event can all arrive together. */
export function loadPlayer() {
  return opening ??= import('./player').then(async module => {
    await module.start(hud);
    player = module;
    return module;
  });
}
