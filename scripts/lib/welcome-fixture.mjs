/* Disposable guest, local, pending and returning profiles for the welcome
 * smoke test. No credentials or services. All real actions stay blocked. */
import { wallet, empire, pow, enlisting } from './player-fixture.mjs';
export * from './player-fixture.mjs';

const mode = new URL(location.href).searchParams.get('profile');
if (mode !== 'player') {
  empire.commander = null;
  pow.active = [];
  wallet.active = mode ? { index: 0, address: 'fixture', label: 'Bumble' } : null;
  wallet.state = !mode ? 'empty' : mode === 'locked' ? 'locked' : 'unlocked';
  wallet.unlocked = wallet.state === 'unlocked';
  wallet.accounts = wallet.active ? [wallet.active] : [];
  wallet.playerIds = () => [];
}
if (mode === 'pending') enlisting.running = true;
if (mode === 'retry') enlisting.current = { status: 'failed', guildId: '0-2', name: 'Bumble' };

const joins = [];
const forgets = new Set(), changes = new Set();
wallet.onForget = fn => { forgets.add(fn); return () => forgets.delete(fn); };
wallet.onChange = fn => { changes.add(fn); return () => changes.delete(fn); };
let offline = false;
export async function guilds() {
  return offline ? [] : Array.from({length: 12}, (_, i) => ({ id: '0-' + (i+1) }));
}
export async function enlist(name, club) {
  joins.push([name, club]);
  if (wallet.state === 'empty') {
    wallet.active = { index:0, address:'fresh-fixture' };
    wallet.accounts = [wallet.active];
  }
  wallet.active.label = name;
  wallet.unlocked = true;
  wallet.state = 'unlocked';
  enlisting.running = true;
}
export function retryEnlist() {
  joins.push(['retry']);
  enlisting.running = true;
}
Object.assign(window.fixture, {
  joins,
  profile: () => wallet.active?.address ?? null,
  forgetListeners: () => forgets.size,
  dropProfile() {
    wallet.active = null;
    wallet.accounts = [];
    wallet.state = 'empty';
    wallet.unlocked = false;
    enlisting.current = null;
    enlisting.running = false;
    for (const fn of forgets) fn();
    for (const fn of changes) fn();
  },
  offline(value) { offline = value; },
});
