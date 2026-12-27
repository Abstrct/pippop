/* The parts of the toy that never leave: the wordmark, your kid chip, the counters (stars, rocks,
 * juice, wind), the round dock buttons, the tray of shakes and rites in flight, and the big shout. */
import { h, clear, morph } from '../core/dom';
import { icon } from './icons';
import { empire } from '../game/empire';
import { available } from '../game/funds';
import { wallet } from '../wallet/wallet';
import { txq } from '../wallet/queue';
import { pow, type PowTask } from '../pow/pow';
import { live } from '../chain/live';
import { audio } from '../core/audio';
import { fmtStars, fmtJuice, juice, kidName, short, toy, verbOf, clubColor, oops } from '../lore';
import { typeOf } from '../data/catalogue';
import { openMe } from './me';
import logo from './wordmark.svg';
import './hud.css';

const DOCK = [
  ['#/', 'Mat', 'd-mat'], ['#/toys', 'Toys', 'd-toys'], ['#/sky', 'Sky', 'd-sky'],
  ['#/bonk', 'Bonk', 'd-bonk'], ['#/fridge', 'Fridge', 'd-fridge'], ['#/book', 'Book', 'd-book'],
];

export function mountHud(root: HTMLElement) {
  /* top */
  const kid = h('button', { type: 'button', class: 'kid-chip', 'aria-label': 'Me', onclick: () => openMe() });
  const meters = h('div', { class: 'meters', role: 'group', 'aria-label': 'Stuff' });
  const sound = h('button', { type: 'button', class: 'meter', 'aria-label': 'Sound', onclick: () => { audio.toggle(); paintSound(); } });
  const top = h('header', { class: 'top' },
    h('div', { class: 'top-l' }, h('a', { class: 'brand', href: '#/', 'aria-label': 'Pip Pop' }, h('img', { src: logo, alt: '', draggable: false })), kid),
    h('div', { class: 'row', style: { gap: '8px', alignItems: 'flex-start', flexWrap: 'nowrap' } }, meters,
      h('a', { class: 'pill red play-launch', 'aria-label': 'Play', href: '#/play/4' }, h('span', { class: 'play-mark' })), sound));
  /* dock */
  const dock = h('nav', { class: 'dock', 'aria-label': 'Rooms' });
  const links = DOCK.map(([href, word, cls], i) => h('a', { href, class: cls, 'aria-label': word, style: { '--room': (i * 100 / 6) + '%' } },
    h('span', { class: 'ic room-art', 'aria-hidden': 'true' }), h('span', null, word)));
  dock.append(...links);
  /* busy tray */
  const busy = h('div', { class: 'busy-list', 'aria-label': 'Busy', role: 'status' });
  const tray = h('div', { class: 'busy' }, busy);
  top.append(tray);
  root.append(top, dock);

  function paintSound() { sound.setAttribute('aria-pressed', String(!audio.quiet)); clear(sound); sound.append(icon(audio.quiet ? 'mute' : 'sound', 30)); }
  paintSound();

  // built fresh and morphed in, so a counter that didn't change keeps its node (and a red throb keeps its beat)
  function paintTop() {
    const k = h('span'), ms = h('span');
    buildTop(k, ms);
    top.classList.toggle('player', !!ms.childElementCount);
    kid.classList.toggle('remind', k.classList.contains('remind'));
    morph(kid, k); morph(meters, ms);
  }
  function buildTop(kid: HTMLElement, meters: HTMLElement) {
    const p = empire.commander;
    const a = wallet.active;
    const face = h('span', { class: 'face', style: { borderColor: p ? clubColor(p.guildId) : '#E4002B' } }, icon(p ? 'kid' : wallet.state === 'locked' ? 'lock' : 'gift', 28));
    // words never kept: a little red dot on the kid chip, until they are
    kid.classList.toggle('remind', !!p && wallet.unlocked && !wallet.backedUp);
    kid.append(face, h('span', { class: 'nm' }, p ? kidName(p) : a?.label && a.label !== 'Commander' && a.label !== 'Warden' ? kidName({ name: a.label, playerId: a.playerId }) : wallet.state === 'locked' ? 'Key' : 'Hi!'));
    if (!p) return;
    const spare = p.capacity + p.connectionCapacity - p.load - p.structsLoad;
    const wind = empire.charge(p);
    const m = (ic: string, label: string, val: string | Node, bad = false, sub?: string) => h('span', { class: 'meter' + (bad ? ' bad' : ''), role: 'img', 'aria-label': `${label} ${typeof val === 'string' ? val : ''}` }, icon(ic, 36), val, sub ? h('span', { class: 'sub' }, sub) : null);
    const pips = h('span', { class: 'pips' }, ...Array.from({ length: 8 }, (_, i) => h('i', { class: i < Math.min(8, wind) ? (wind >= 8 ? 'on full' : 'on') : '' })));
    meters.append(
      m('star', 'Stars', fmtStars(available(p))),
      m('rock', 'Rocks', String(p.ore), p.ore > 0),
      m('juice', 'Juice', fmtJuice(spare > 0n ? spare : 0n), !p.online || spare < 0n, '/' + fmtJuice(p.capacity + p.connectionCapacity)),
      h('span', { class: 'meter', role: 'img', 'aria-label': `Wind ${wind}`, title: 'Wind' }, icon('wind', 36), pips, h('span', null, short(wind))),
    );
    void juice;
  }

  function paintDock() {
    const route = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0];
    const guest=!wallet.active?.playerId && wallet.state!=='locked';
    const first=links[0], label=guest?'Home':'Mat';
    if (first.getAttribute('aria-label')!==label) {
      first.setAttribute('aria-label',label);
      first.href=guest?'#/hi':'#/';
      first.classList.toggle('d-home',guest);
      first.children[1].textContent=label;
    }
    links.forEach((l, i) => {
      const want = DOCK[i][0].replace(/^#\/?/, '');
      const on = i===0 && guest ? route==='hi' : want === route || (want === '' && route === 'mat');
      l.classList.toggle('on', on);
      if (on) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    });
  }

  /* the busy tray: every shake (proof of work) with its progress ring, and every rite in flight */
  const KIND_ICON: Record<PowTask['kind'], string> = { build: 'make', mine: 'dig', refine: 'pop', raid: 'grab' };
  const RING = 2 * Math.PI * 17;
  function ring(pct: number) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 42 42'); svg.classList.add('ring');
    const c = (cls: string) => { const x = document.createElementNS(NS, 'circle'); x.setAttribute('cx', '21'); x.setAttribute('cy', '21'); x.setAttribute('r', '17'); x.setAttribute('fill', 'none'); x.setAttribute('stroke-width', '6'); x.setAttribute('class', cls); return x; };
    const bg = c('bg'), fg = c('fg');
    fg.setAttribute('stroke-dasharray', String(RING)); fg.setAttribute('stroke-linecap', 'round'); fg.setAttribute('transform', 'rotate(-90 21 21)');
    svg.append(bg, fg);
    setRing(svg, pct);
    return svg;
  }
  function setRing(svg: Element | null, pct: number) {
    const fg = svg?.querySelector('circle.fg');
    const v = String(RING * (1 - Math.max(0.04, Math.min(1, pct))));
    if (fg && fg.getAttribute('stroke-dashoffset') !== v) fg.setAttribute('stroke-dashoffset', v);
  }
  function toyOfTask(t: PowTask): number {
    for (const pl of empire.players.values()) { const s = pl.structs.get(t.objectId); if (s) return s.typeId; }
    return 0;
  }
  /* The tray is kept, not redrawn: each chip (one per shake, one per rite in flight) is built once and
   * then only its ring, time and label change. A chip is rebuilt only when what it is changes (its
   * kind, its toy, waiting or not), so nothing re-pops or blinks as the blocks tick by. */
  const chips = new Map<string, { el: HTMLElement; sig: string }>();
  function keep(key: string, sig: string, build: () => HTMLElement, update: (el: HTMLElement) => void, order: string[]) {
    order.push(key);
    let c = chips.get(key);
    if (!c || c.sig !== sig) {
      const el = build();
      if (c) c.el.replaceWith(el);
      c = { el, sig }; chips.set(key, c);
    }
    update(c.el);
  }
  function paintBusy() {
    const mine = new Set(wallet.playerIds());
    const order: string[] = [];
    const tasks = pow.active.filter((t) => t.account >= 0 && mine.has(t.playerId));
    for (const t of tasks.slice(0, 5)) {
      const e = pow.eta(t);
      const tId = toyOfTask(t);
      const label = `${verbWord(t.kind)} ${tId ? toy(tId).word : ''} ${pow.say(t)}`;
      keep('pow:' + t.id, [t.kind, tId, t.waits || ''].join('|'),
        () => h('div', { class: 'chip timer' + (t.waits ? ' wait' : ''), role: 'img' },
          h('span', { class: 'timer-ring' }, ring(e.frac),
            h('span', { class: 'task-icon' }, icon(KIND_ICON[t.kind], 24))),
          tId ? icon(toy(tId).icon, 28) : null,
          t.waits ? icon(t.waits === 'juice' ? 'juice' : t.waits === 'raid' ? 'grab' : 'bear', 24) : h('span', { class: 'eta' }, '')),
        (el) => {
          setRing(el.querySelector('svg.ring'), e.frac);
          const eta = el.querySelector('.eta'); const w = pow.say(t);
          if (eta && eta.textContent !== w) eta.textContent = w;
          if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
        }, order);
    }
    const jobs = txq.active.filter((j) => j.source !== 'pow' && (!j.playerId || mine.has(j.playerId)));
    for (const j of jobs.slice(0, 4)) {
      const m = j.msgs[j.msgs.length - 1];   // the act itself: any collection of stars comes first
      const v = verbOf(m?.typeUrl || '');
      const val = (m?.value || {}) as Record<string, unknown>;
      const tId = Number(val.structTypeId) || (() => { const sid = String(val.structId || val.operatingStructId || val.defenderStructId || ''); for (const pl of empire.players.values()) { const s = pl.structs.get(sid); if (s) return s.typeId; } return 0; })();
      const waitWhy = j.status === 'waiting' && j.waitReason ? oops(j.waitReason) : null;
      const busyNow = j.status === 'pending' || j.status === 'signing';
      keep('tx:' + j.id, [v.w, tId, waitWhy?.i || '', busyNow].join('|'),
        () => h('div', { class: 'chip order' + (waitWhy ? ' wait' : ''), role: 'img', 'aria-label': v.w },
          h('span', { class: 'timer-ring' },
            h('span', { class: 'ring' + (busyNow ? ' spin' : '') }),
            h('span', { class: 'task-icon' }, icon(waitWhy ? waitWhy.i : v.i, 24))),
          tId && typeOf(tId) ? icon(toy(tId).icon, 28) : null, h('span', { class: 'eta' }, v.w)),
        () => {}, order);
    }
    // chips that finished leave; the rest stay where they are (moving a chip would replay its pop-in)
    for (const [k, c] of chips) if (!order.includes(k)) { c.el.remove(); chips.delete(k); }
    // The flower stays put even when the timers need to scroll.
    order.forEach((k, i) => {
      const el = chips.get(k)!.el;
      if (busy.children[i] !== el) busy.insertBefore(el, busy.children[i] || null);
    });
    document.body.toggleAttribute('data-busy', order.length > 0);
  }
  const verbWord = (k: PowTask['kind']) => ({ build: 'Make', mine: 'Dig', refine: 'Pop', raid: 'Grab' })[k];

  const offs: Array<() => void> = [empire.onChange(paintTop), wallet.onChange(() => { paintTop(); paintDock(); paintBusy(); }), live.onBlock(() => { paintTop(); paintBusy(); }), pow.onChange(paintBusy), txq.onChange(paintBusy)];
  window.addEventListener('hashchange', paintDock);
  offs.push(() => window.removeEventListener('hashchange', paintDock));
  paintTop(); paintDock(); paintBusy();
  return { dispose: () => offs.forEach((f) => f()) };
}

/* ── the big shout ── */
const queue: [string, string, 'yay' | 'uh'][] = [];
let showing = false;
/** A huge bouncy word across the whole sky, with a symbol and a shower of paper confetti. */
export function shout(word: string, ic: string, tone: 'yay' | 'uh' = 'yay') {
  queue.push([word, ic, tone]);
  if (!showing) next();
}
function next() {
  const s = queue.shift();
  if (!s) { showing = false; return; }
  showing = true;
  const [word, ic, tone] = s;
  const el = h('div', { class: `shout ${tone}`, role: 'status', 'aria-live': 'assertive' }, h('div', { class: 'shout-in' }, icon(ic, 140), h('div', { class: 'shout-word' }, word)));
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('on'));
  audio.chime(tone === 'yay' ? 'open' : 'grab');
  if (tone === 'yay') paperConfetti();
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => { el.remove(); next(); }, 500); }, 2300);
}
function paperConfetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#E4002B', '#FFC72C', '#0077C8', '#43B02A', '#FF8F1C', '#8246AF', '#FF8FB1'];
  for (let i = 0; i < 70; i++) {
    const c = h('i', { class: 'confetto', style: { left: '50vw', top: '45vh', background: cols[i % cols.length] } });
    document.body.append(c);
    const a = Math.random() * Math.PI * 2, d = 200 + Math.random() * 380;
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.6 - 120;
    c.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 720}deg)`, offset: 0.5 }, { transform: `translate(${dx * 1.2}px, ${dy + 500}px) rotate(${Math.random() * 1440}deg)`, opacity: 0 }], { duration: 1800 + Math.random() * 800, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => c.remove();
  }
}
