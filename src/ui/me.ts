/* The lunchbox: you. Your kid, your club, your magic words, and the key. */
import { h, clear, bubble, holdButton } from '../core/dom';
import { icon } from './icons';
import { wallet } from '../wallet/wallet';
import { empire } from '../game/empire';
import { available } from '../game/funds';
import { guilds, guildsNow } from '../guild/directory';
import { clubColor, clubName, kidName, fmtStars } from '../lore';

let open: HTMLElement | null = null;

export function openMe() {
  if (!wallet.active?.playerId && wallet.state !== 'locked') { location.hash = '#/hi'; return; }
  if (open) return;
  const opener = document.activeElement as HTMLElement | null;
  const address = wallet.active?.address, state = wallet.state;
  const body = h('div', { class: 'stack' });
  const profile = h('div', { class: 'row nowrap', style: { paddingRight: '60px' } });
  const dismiss = h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', 'data-dismiss': '', onclick: close }, icon('close', 40));
  const veil = h('div', { class: 'veil', onclick: (e: Event) => { if (e.target === veil) close(); } },
    h('section', { class: 'card', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Me', style: { position: 'relative' } }, dismiss, body));
  open = veil;
  document.body.append(veil);
  function close() {
    if (open !== veil) return;
    open = null;
    observer.disconnect();
    offWallet(); offEmpire(); offForget();
    document.removeEventListener('visibilitychange', cover);
    window.removeEventListener('pagehide', close);
    veil.remove(); clear(body);
    if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    else document.querySelector<HTMLElement>('.kid-chip')?.focus({ preventScroll: true });
  }
  function cover() { if (document.hidden) close(); }

  // Live updates only change the profile. Leave ongoing holds, typing and focus alone.
  function paintProfile() {
    if (!profile.isConnected) return;
    const p = empire.commander;
    const gid = p?.guildId || '';
    const club = guildsNow() ? clubName(gid, guildsNow()?.find((g) => g.id === gid)?.meta?.name) : '…';
    profile.replaceChildren(
      h('span', { style: { display: 'grid', placeItems: 'center', flex: 'none', width: 'clamp(56px,16vw,88px)', aspectRatio: '1', borderRadius: '50%', background: '#FFC72C', border: `6px solid ${clubColor(gid)}` } }, icon('kid', 44)),
      h('div', { class: 'stack', style: { gap: '4px', minWidth: '0' } },
        h('h2', { class: 'big-word', style: { overflowWrap: 'anywhere' } }, p ? kidName(p) : 'Me'),
        h('span', { class: 'row', style: { gap: '6px' } }, h('span', { class: 'flag', style: { minHeight: '40px' } }, h('span', { class: 'sw', style: { background: clubColor(gid) } }), club),
          p ? h('span', { class: 'state' }, icon('star', 26), fmtStars(available(p))) : null)));
  }

  function showPet(back = false) {
    const kept = wallet.backedUp;
    const words = holdButton(kept ? 'big sun' : 'big red', 'words', 'Words', () => {
      if (!wallet.deviceSealed) showKey(true);
      else void reveal().catch(() => bubble('Key', 'key', 'uh'));
    });
    body.replaceChildren(profile,
      h('div', { class: 'row' }, words,
        h('span', { class: 'state', role: 'img', 'aria-label': kept ? 'Words kept' : 'Words bring your kid back' },
          icon(kept ? 'check' : 'lock', 24), icon('words', 24), icon('go', 18), icon('kid', 24))),
      h('div', { class: 'row between', style: { marginTop: '8px' } },
        h('a', { class: 'pill blue', href: '#/', onclick: close }, icon('mat', 28), 'Mat'),
        holdButton('small', 'toss', 'Bye', () => { close(); wallet.forget(); location.hash = '#/hi'; }, kept ? 1400 : 2600)));
    paintProfile();
    (back ? words : dismiss).focus();
  }

  async function reveal(passphrase = '') {
    const phrase = await wallet.revealPhrase(passphrase);
    if (!veil.isConnected || document.hidden || !wallet.unlocked || wallet.active?.address !== address) return;
    const title = h('h2', { class: 'row mid-word', tabIndex: -1, style: { minHeight: '64px' } }, icon('lock', 40), 'Words');
    const copy = async () => {
      try { await navigator.clipboard.writeText(phrase); bubble('Copy', 'check', 'yay'); }
      catch { bubble('No', 'no', 'uh'); }
    };
    body.replaceChildren(title,
      h('div', { class: 'tiles' }, ...phrase.split(' ').map((w, i) => h('span', { class: 'tile' }, h('i', null, String(i + 1)), w))),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'pill', onclick: () => showPet(true) }, icon('hide', 26), 'Hide'),
        h('button', { type: 'button', class: 'pill sun', onclick: copy }, icon('words', 26), 'Copy'),
        wallet.backedUp ? null : h('button', { type: 'button', class: 'pill leaf', onclick: () => { wallet.markBackedUp(); showPet(true); } }, icon('check', 26), 'Kept')));
    // Held Enter can still be repeating. Land on the title, away from Copy and Kept.
    title.focus();
  }

  function showKey(forWords = false) {
    const inp = h('input', { id: 'me-key', type: 'password', autocomplete: 'current-password', 'aria-label': 'Key' });
    const go = h('button', { type: 'button', class: 'pill big leaf', onclick: submit }, icon('key', 30), 'Open');
    async function submit() {
      if (go.disabled) return;
      go.disabled = true;
      try {
        if (forWords) await reveal(inp.value);
        else { await wallet.unlock(inp.value); bubble('Open', 'key', 'yay'); close(); }
      } catch { bubble('No', 'no', 'uh'); inp.focus(); }
      finally { inp.value = ''; go.disabled = false; }
    }
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat) void submit(); });
    body.replaceChildren(h('div', { class: 'row' }, icon('lock', 64), h('h2', { class: 'big-word' }, 'Key')), h('div', { class: 'field' }, inp), go);
    inp.focus();
  }

  // A room can remove its overlays on navigation before the close button runs.
  const observer = new MutationObserver(() => { if (!veil.isConnected) close(); });
  observer.observe(document.body, { childList: true });
  document.addEventListener('visibilitychange', cover);
  window.addEventListener('pagehide', close);
  const offForget = wallet.onForget(close);
  const offWallet = wallet.onChange(() => { if (wallet.state !== state || wallet.active?.address !== address) close(); });
  const offEmpire = empire.onChange(paintProfile);
  if (!guildsNow()) void guilds().then(paintProfile).catch(() => {});
  if (state === 'locked') showKey();
  else showPet();
}
