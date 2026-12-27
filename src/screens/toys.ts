import { playPhoto } from '../ui/play-photo';
/* The Shelf: every toy you can make, in its cubby. Tap one: it hops out and spins, and its card
 * shows what it is in symbols. Make draws its spot on your mat (MsgStructBuildInitiate); the shake
 * engine then finishes it by itself. */
import './toys.css';
import { h, clear, bubble, keepFocus } from '../core/dom';
import { icon } from '../ui/icons';
import { portrait } from '../ui/portrait';
import { world } from '../world/world';
import { shelfStage } from '../world/rooms';
import { empire, type PlayerState } from '../game/empire';
import { act, buildBlock } from '../game/actions';
import { wallet } from '../wallet/wallet';
import { typeOf, type StructType } from '../data/catalogue';
import { audio } from '../core/audio';
import { REALM_NAME, TRICK_ICON, WARD_CRAFT, fmtJuice, oops, reachOf, short, toy, type Realm } from '../lore';
import { freeSpot, owned } from '../realm';
import { arm } from '../game/war';
import type { Ctx, Screen } from './types';

const ORDER = [14, 15, 20, 21, 22, 18, 16, 17, 19, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const LEVEL_ICON: Record<Realm, string> = { moon: 'moon', sky: 'cloud', grass: 'grass', tub: 'tub' };
const levelsOf = (mask: number): Realm[] => { const o: Realm[] = []; if (mask & 16) o.push('moon'); if (mask & 8) o.push('sky'); if (mask & 4) o.push('grass'); if (mask & 2) o.push('tub'); return o; };

export function toys(ctx: Ctx): Screen {
  let sel: number | null = ctx.param ? Number(ctx.param) || null : null;
  const stage = shelfStage({ pick: (t) => choose(t) });
  world.use(stage);
  const card = h('section', { class: 'card panel right toy-card', 'aria-label': 'Toy', hidden: true });
  const row = h('div', { class: 'toy-row', role: 'listbox', 'aria-label': 'Toys' });
  const strip = h('div', { class: 'panel center card toy-strip' }, row);
  function cycle(direction: number) {
    if (!sel) return;
    choose(ORDER[(ORDER.indexOf(sel) + direction + ORDER.length) % ORDER.length]);
    row.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  const turns = h('div', { class: 'shelf-turns', hidden: true },
    h('button', { type: 'button', class: 'round', 'aria-label': 'Back', onclick: () => cycle(-1) }, icon('back', 38)),
    h('button', { type: 'button', class: 'round', 'aria-label': 'Next', onclick: () => cycle(1) }, icon('go', 38)));
  const opening = h('div', { class: 'cubby-window' }, turns);
  const el = h('div', { class: 'toy-room' }, opening, strip, card);

  function choose(t: number | null) {
    const was = sel;
    const fromStrip = row.contains(document.activeElement);
    sel = t; stage.select(t); card.scrollTop = 0;
    history.replaceState(null,'',t?'#/toys/'+t:'#/toys');
    if (t) audio.chime('squeak'); else audio.chime('boop');
    paint();
    if (!t && was) {
      const key = row.querySelector<HTMLElement>(`[data-key="toy:${was}"]`);
      key?.focus({ preventScroll: true });
      key?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    // Enter on a picture lands on a local action, even for a player who can build.
    if (t && fromStrip) card.querySelector<HTMLElement>('a[href^="#/play/show-"]')?.focus({ preventScroll: true });
  }
  function keys(e:KeyboardEvent) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('.veil,dialog[open]')) return;
    if (!sel && (e.key==='1' || e.key==='2')) {
      stage.wave(e.key==='1' ? 0 : 1);
      return;
    }
    const horizontal = e.key==='ArrowRight' || e.key==='ArrowLeft';
    const delta = e.key==='ArrowRight'||e.key==='ArrowDown' ? 1 : -1;
    if (sel && horizontal) { e.preventDefault(); cycle(delta); }
    else if (!sel && row.contains(e.target as Node) &&
      (horizontal || ['ArrowUp','ArrowDown','Home','End'].includes(e.key))) {
      e.preventDefault();
      const i=Array.from(row.children).indexOf(e.target as HTMLElement);
      const at=e.key==='Home' ? 0 : e.key==='End' ? ORDER.length-1 : (ORDER.length+i+delta)%ORDER.length;
      const next=row.children[at] as HTMLElement;
      next.focus({preventScroll:true});
      next.scrollIntoView({block:'nearest', inline:'nearest'});
    }
  }

  /** Why this kid can't make this toy now, as one word, or null. */
  function why(p: PlayerState | null, t: StructType): { w: string; i: string } | null {
    if (!p) return { w: 'Play', i: 'gift' };
    if (!empire.commands(p.playerId)) return { w: 'No', i: 'no' };
    if (t.buildLimit && owned(p, t.id) >= t.buildLimit) return { w: 'Got', i: 'check' };
    if (t.id === 1 && owned(p, 1)) return { w: 'Got', i: 'check' };
    const b = buildBlock(p, t);
    if (b && !(t.id === 1 && b === 'bear')) return oops(b);
    if (t.id !== 1 && !freeSpot(p, t)) return { w: 'Full', i: 'full' };
    return null;
  }

  function paintCard(p: PlayerState | null) {
    clear(card);
    const t = sel ? typeOf(sel) : undefined;
    card.hidden = !t;
    if (!t) return;
    const T = toy(t.id), isMat = t.category === 'planet';
    const no = why(p, t);
    const w1 = arm(t, 'primaryWeapon'), w2 = arm(t, 'secondaryWeapon');
    const reach = [...new Set([...reachOf(t.primaryWeaponAmbits), ...reachOf(t.secondaryWeaponAmbits)])];
    const dmg = Math.max(w1 ? w1.damage * w1.shots : 0, w2 ? w2.damage * w2.shots : 0);
    const shakes = t.buildDifficulty <= 250 ? 1 : t.buildDifficulty <= 460 ? 2 : 3;
    const have = p ? owned(p, t.id) : 0;
    // Make (or why not) comes first, right under the name: the facts below can scroll
    const go = !p ? h('a', { class: 'pill big red', 'data-key':'show', href: '#/play/show-'+t.id, 'aria-label':'Play Show with '+T.word }, playPhoto(48), 'Play')
      : no ? h('p', { class: 'note' }, icon(no.i, 32), no.w,
        no.w === 'Juice' && p ? h('span', { class: 'state', style: { marginLeft: 'auto' } }, fmtJuice(p.capacity + p.connectionCapacity - p.load - p.structsLoad > 0n ? p.capacity + p.connectionCapacity - p.load - p.structsLoad : 0n), ' / ', short(Math.round(t.buildDraw / 1000))) : null,
        no.w === 'Nap' ? h('a', { class: 'pill small sun', href: '#/', style: { marginLeft: 'auto' } }, icon('bear', 22), icon('wake', 22)) : null)
        : h('button', { type: 'button', class: 'pill huge sun', onclick: () => make(p!, t) }, icon('make', 44), 'Make', h('span', { class: 'cost', title: 'Wind' }, icon('wind', 18), '≥' + t.buildCharge));
    const face = p
      ? h('a',{class:'show-toy', 'data-key':'show', 'aria-label': 'Play Show with '+T.word, href:'#/play/show-'+t.id}, portrait(t.id,60), h('span',{class:'play-mark'}))
      : portrait(t.id,60);
    card.append(
      h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', onclick: () => choose(null) }, icon('close', 34)),
      h('div', { class: 'toy-head' }, face, h('div', { class: 'stack', style: { gap: '6px' } }, h('h2', { class: 'big-word' }, T.word),
        h('span', { class: 'row', style: { gap: '6px' } }, h('span', { class: 'state' }, icon(isMat ? 'mat' : 'wagon', 26), isMat ? 'Mat' : 'Go'), have ? h('span', { class: 'state' }, icon('check', 24), '×' + have) : null))),
      go,
      h('div', { class: 'facts' },
        h('span', { class: 'fact', title: 'Hearts' }, icon('heart', 30), String(t.maxHealth)),
        h('span', { class: 'fact', title: 'Juice' }, icon('juice', 30), short(Math.round(t.buildDraw / 1000))),
        h('span', { class: 'fact', title: 'Wind' }, icon('wind', 30), '≥' + t.buildCharge),
        h('span', { class: 'fact', title: 'Shake' }, ...Array.from({ length: shakes }, () => icon('shake', 26))),
        h('span', { class: 'fact', title: 'Where' }, h('span', { class: 'lv' }, ...levelsOf(t.possibleAmbit).map((r) => icon(LEVEL_ICON[r], 24))), levelsOf(t.possibleAmbit).length === 1 ? REALM_NAME[levelsOf(t.possibleAmbit)[0]] : ''),
        !isMat ? h('span', { class: 'fact', title: 'Bonk' }, icon('bonk', 28), dmg ? '×' + dmg : '—', h('span', { class: 'lv' }, ...(t.id === 1 ? [icon('eye', 22)] : reach.map((r) => icon(LEVEL_ICON[r], 22))))) : null,
        !isMat ? h('span', { class: 'fact', title: 'Trick' }, icon(TRICK_ICON[t.unitDefenses] || 'no', 28), WARD_CRAFT[t.unitDefenses] || '—') : null,
        t.planetaryMining !== 'noPlanetaryMining' ? h('span', { class: 'fact' }, icon('dig', 28), icon('rock', 26)) : null,
        t.planetaryRefinery !== 'noPlanetaryRefinery' ? h('span', { class: 'fact' }, icon('rock', 26), icon('pop', 26), icon('star', 26)) : null,
        t.generatingRate > 0 ? h('span', { class: 'fact' }, icon('star', 26), icon('go', 22), icon('juice', 26)) : null,
        t.planetaryShieldContribution > 0 ? h('span', { class: 'fact' }, icon('fort', 28), '+' + t.planetaryShieldContribution) : null,
        t.id === 18 ? h('span', { class: 'fact' }, icon('rock', 26), icon('lock', 26)) : null));
  }

  function make(p: PlayerState, t: StructType) {
    if (!wallet.unlocked) { bubble('Key', 'key', 'uh'); return; }
    const spot = t.id === 1 ? { ambit: 'land' as const, slot: 0 } : freeSpot(p, t);
    if (!spot) { bubble('Full', 'full', 'uh'); return; }
    try {
      act.build(p, t, spot.ambit, spot.slot);
      audio.chime('make');
      bubble('Make', 'make', 'yay', { toy: toy(t.id).icon });
      setTimeout(() => { if (el.isConnected) ctx.go('#/'); }, 700);
    } catch (e) { const w = oops((e as Error).message); bubble(w.w, w.i, 'uh'); }
  }

  let lastSig = '', lastRow = '';
  function paint() {
    const p = empire.commander;
    stage.idlePacing = wallet.state === 'empty';
    const items = ORDER.map((id) => ({ type: id, can: !p || (!!typeOf(id) && !why(p, typeOf(id)!)), have: !!p && owned(p,id)>0 }));
    const sig = JSON.stringify(items);
    if (sig !== lastSig) { lastSig = sig; stage.set(items); }
    // the strip is rebuilt only when it would look different, and keyboard focus stays where it was
    const rowSig = sig + '|' + sel;
    if (rowSig !== lastRow) {
      lastRow = rowSig;
      keepFocus(row, () => {
        clear(row);
        for (const it of items) {
          const T = toy(it.type);
          row.append(h('button', { type: 'button', role: 'option', 'data-key': 'toy:' + it.type, 'aria-selected': String(sel === it.type), 'aria-label': T.word + (it.have ? ' (got)' : it.can ? '' : ' (locked)'), class: (sel === it.type ? 'on' : '') + (it.can ? '' : ' off'), onclick: () => choose(it.type) },
            portrait(it.type, 40), it.have || !it.can ? h('span', { class: 'mini' }, icon(it.have ? 'check' : 'lock', 22)) : null));
        }
      });
    }
    turns.hidden = !sel;
    keepFocus(card, () => paintCard(p));
    if (el.isConnected) frameShelf();
  }
  const top = document.querySelector('.top')!, dock = document.querySelector('.dock')!;
  function frameShelf() {
    if (!el.isConnected) return;
    el.style.setProperty('--above', Math.ceil(top.getBoundingClientRect().bottom + 10)+'px');
    el.style.setProperty('--below', Math.ceil(innerHeight - dock.getBoundingClientRect().top + 15)+'px');
    strip.hidden = sel!==null && (innerWidth<=760 || innerHeight<=620);
    const r=opening.getBoundingClientRect();
    // If the arrows would cover the toy, put them in their own row.
    const below = sel !== null && r.width < 210;
    turns.classList.toggle('below',below);
    world.frame0(Math.round((innerWidth-r.left-r.right)/2));
    world.frameInset(r.top,innerHeight-r.bottom + (below ? 54 : 0));
    // Fit the cabinet and the close-up to the actual space between controls.
    const width = innerWidth / Math.max(1,r.width);
    if (!sel) {
      const ratio=r.width/Math.max(1,r.height);
      stage.layout(ratio<1.03 ? 4 : ratio<1.92 ? 6 : 8);
      stage.view.fitWidth! *= width;
    } else stage.view.fitWidth = 9.1 * width;
    turns.style.width = Math.min(r.width, Math.max(280,r.height+150))+'px';
    overflow();
  }
  function overflow() {
    card.classList.toggle('more-facts', card.scrollHeight - card.scrollTop > card.clientHeight + 3);
  }
  card.onscroll = overflow;
  let pending=0;
  const resize=()=>{
    if (!pending) pending=requestAnimationFrame(()=>{ pending=0; frameShelf(); });
  };
  const observer = new ResizeObserver(resize);
  for (const part of [opening,strip,card,top,dock]) observer.observe(part);
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', keys);
  const offs = [empire.onChange(paint), wallet.onChange(paint)];
  paint();
  if (sel) stage.select(sel);
  if (sel && ctx.from?.startsWith('#/play/')) queueMicrotask(()=>{
    if (card.isConnected) card.querySelector<HTMLElement>('[data-key="show"]')?.focus({preventScroll:true});
  });
  resize();
  return { el, title: 'Toys', leave: () => {
    observer.disconnect(); cancelAnimationFrame(pending);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', keys);
    offs.forEach((f) => f()); world.frameInset(0,0); world.frame0(0);
  } };
}
