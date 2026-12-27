/* The Fridge: where stars turn into juice. Every club keeps a jar (a reactor); put stars in (Fill,
 * MsgReactorInfuse) and your cup gets more juice; take them back out (Take, MsgReactorDefuse) slowly.
 * Since v0.22 the stars come from, and stakes belong to, the kid's vault (game/funds). */
import { h, keepFocus, morph, bubble, confirmBox } from '../core/dom';
import { icon } from '../ui/icons';
import { playPhoto } from '../ui/play-photo';
import { world } from '../world/world';
import { fridgeStage } from '../world/rooms';
import { lcd, big, type Grid, type RawReactor } from '../chain/lcd';
import { guilds, type GuildEntry } from '../guild/directory';
import { empire } from '../game/empire';
import { wallet } from '../wallet/wallet';
import { txq } from '../wallet/queue';
import { available, fillMsgs, stakeIn, takeMsgs, type Stake } from '../game/funds';
import { audio } from '../core/audio';
import { clubColor, clubName, fmtJuice, fmtStars, oops, short } from '../lore';
import type { Ctx, Screen } from './types';
import './fridge.css';

interface Well { r: RawReactor; grid: Grid; cut: number }

export function fridge(_ctx: Ctx): Screen {
  const perPage = 9;
  const guest = () => !wallet.active?.playerId && wallet.state !== 'locked';
  // Guests start on the eggs. A late roster must never swap out a toy under
  // a finger, even for a returning player who taps an egg while jars load.
  let page = guest() ? -1 : 0;
  const stage = fridgeStage({ pick: choose, page: turn, eggs: () => { page = -1; } });
  world.use(stage);
  const card = h('section', { class: 'card panel right toy-card', 'aria-label': 'Jar', hidden: true });
  const cupCard = h('section', { class: 'card panel left stack', 'aria-label': 'Cup' });
  const prev = h('button',{type:'button',class:'round','aria-label':'Back',onclick:()=>turn(-1)},icon('back',36));
  const next = h('button',{type:'button',class:'round','aria-label':'Next',onclick:()=>turn(1)},icon('go',36));
  const tray = h('button',{type:'button',class:'pill sun hatch-button','aria-label':'Eggs',onclick:()=>{
    if(!wells.length)return;
    switchShelf(page===-1?0:-1);
  }});
  const play = h('a',{class:'pill big red',href:'#/play/44','aria-label':'Play Ice cream'},playPhoto(44),'Play');
  const turns = h('div',{class:'fridge-turns'},prev,tray,next);
  const cupInfo = h('div', { class:'cup-info' });
  const opening = h('div', { class:'cold-window', 'aria-hidden':true });
  const el = h('div', { class: 'fridge-room' }, cupCard, opening, card);

  let wells: Well[] = [], fills = new Map<string, Stake>(), clubs = new Map<string, GuildEntry>(), sel: string | null = null, left = false;
  const name = (gid: string) => clubName(gid, clubs.get(gid)?.meta?.name);

  async function load() {
    const p = empire.commander;
    const [rs, gs] = await Promise.all([lcd.list<RawReactor>('reactor', 'Reactor'), guilds().catch(() => [] as GuildEntry[])]);
    if (left) return;
    const [grids, stakes] = await Promise.all([
      Promise.all(rs.map((r) => lcd.entity<{ gridAttributes?: Grid }>('reactor', r.id).then((x) => x.gridAttributes || {}).catch(() => ({} as Grid)))),
      // what's mine in each jar: the vault's position and the key's own, two small reads a jar
      p ? Promise.all(rs.map((r) => stakeIn(p, r.id).catch(() => null))) : Promise.resolve([] as (Stake | null)[]),
    ]);
    if (left) return;
    clubs = new Map(gs.map((c) => [c.id, c]));
    wells = rs.map((r, i) => ({ r, grid: grids[i], cut: Number(r.defaultCommission || 0) })).sort((a, b) => Number(big(b.grid.fuel) - big(a.grid.fuel)));
    // a jar that wouldn't answer keeps what we knew of it
    const prev = fills;
    fills = new Map();
    if (p) rs.forEach((r, i) => { const st = stakes[i] ?? prev.get(r.id); if (st && st.total > 0n) fills.set(r.id, st); });
    paint();
  }

  const wide = () => matchMedia('(orientation: landscape) and (min-width: 460px)').matches;
  function switchShelf(index:number) {
    page=index;
    sel=null;
    stage.select(null);
    audio.chime('whoosh');
    paint();
  }
  function turn(dir:-1|1) {
    if (document.querySelector('.veil,dialog[open]')) return;
    const n=Math.ceil(wells.length/perPage);
    if (!n) return;
    const start=-1;
    if(n-start>1) switchShelf(page+dir<start ? n-1 : page+dir>=n ? start : page+dir);
  }
  const keys = (e:KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches('input,textarea,select'))) return;
    if (e.key==='ArrowRight'||e.key==='ArrowLeft') turn(e.key==='ArrowRight'?1:-1);
    if (e.repeat || !/^[1-9]$/.test(e.key) || !guest() || !world.ok || document.querySelector('.veil,dialog[open]')) return;
    // Number keys follow the same nine spots across every shelf.
    const i = Number(e.key) - 1;
    const id = page === -1 ? 'egg-' + i : wells[page * perPage + i]?.r.id;
    if (id && stage.pickables().length) stage.onPick?.(id);
  };
  window.addEventListener('keydown',keys);
  function choose(id: string | null) {
    if (id && !wells.some(w=>w.r.id===id)) return;
    sel = id;
    stage.select(id);
    audio.chime(id ? 'squeak' : 'boop');
    paint();
    if (id) {
      card.scrollTop = 0;
      card.querySelector<HTMLElement>('.x')?.focus({ preventScroll:true });
    }
  }
  const top = document.querySelector('.top')!, dock = document.querySelector('.dock')!;
  function frame() {
    if (!el.isConnected) return;
    cupCard.hidden = !card.hidden && (!wide() || innerWidth < 1080);
    el.style.setProperty('--above',Math.ceil(top.getBoundingClientRect().bottom+10)+'px');
    el.style.setProperty('--below',Math.ceil(innerHeight-dock.getBoundingClientRect().top+12)+'px');
    const r = opening.getBoundingClientRect();
    world.frameInset(r.top,innerHeight-r.bottom);
    world.frame0(Math.round((innerWidth-r.left-r.right)/2));
    stage.fit(r.width,r.height);
  }
  // The insets change the size of the opening we observe. Apply them on
  // the next frame so WebKit never has to resize it mid-notification.
  let reframe = 0;
  const resize = () => {
    if (!reframe) reframe = requestAnimationFrame(() => { reframe = 0; frame(); });
  };
  const observer = new ResizeObserver(resize);
  for (const part of [cupCard,card,opening,top,dock]) observer.observe(part);
  window.addEventListener('resize', resize);
  resize();

  function paint() {
    if (left) return;
    const fromJar = card.contains(document.activeElement) && guest();
    keepFocus(el,paintShelves);
    if (fromJar && card.hidden) tray.focus({ preventScroll: true });
  }
  function jarFace(color: string) {
    return h('span', { class:'jar-face', 'aria-hidden':true, style:{'--juice':color} },
      h('i', { class:'liquid' }), h('i', { class:'jar-smile' }));
  }

  function paintShelves() {
    const p = empire.commander;
    const ourWell = p ? clubs.get(p.guildId)?.chain?.primaryReactorId : undefined;
    const maxFuel = wells.reduce((m, w) => (big(w.grid.fuel) > m ? big(w.grid.fuel) : m), 1n);
    const cap = p ? p.capacity + p.connectionCapacity : 0n, load = p ? p.load + p.structsLoad : 0n;
    const chosen = wells.findIndex(w=>w.r.id===sel);
    const count = Math.ceil(wells.length/perPage);
    if (chosen>=0) page=Math.floor(chosen/perPage);
    else if (page>=count) page=0;
    const eggs=!count || page===-1;
    const visible=eggs?[]:wells.slice(page*perPage,(page+1)*perPage);
    stage.set(visible.map((w) => ({ id: w.r.id, color: clubColor(w.r.guildId), fill: Number((big(w.grid.fuel) * 1000n) / maxFuel) / 1000, ours: w.r.id === ourWell, mine: fills.has(w.r.id), label: name(w.r.guildId) })), cap > 0n ? Number(((cap - (load > cap ? cap : load)) * 100n) / cap) / 100 : 0, {guest:!p,eggs});
    turns.hidden = !count;
    prev.hidden = next.hidden = count<2;
    const label = eggs?'Jars':'Eggs';
    if (!tray.firstChild || tray.getAttribute('aria-label') !== label) {
      tray.setAttribute('aria-label', label);
      tray.replaceChildren(eggs && guest()
        ? h('span', { class: 'tray-jar' }, jarFace('var(--sky)'))
        : icon(eggs?'fridge':'hatch',40));
    }
    cupCard.classList.toggle('guest',!p);
    // my cup
    if (!p) {
      if (!cupCard.contains(play)) cupCard.replaceChildren(turns,play);
    }
    else {
      if (!cupCard.contains(cupInfo)) cupCard.replaceChildren(turns,cupInfo);
      const details = h('div');
      const mineIn = [...fills.values()].reduce((a, t) => a + t.total, 0n);
      details.append(h('div', { class: 'row cup-title' }, icon('cup', 56), h('h2', { class: 'big-word' }, 'Me')),
        h('div', { class: 'facts' },
          h('span', { class: 'fact', title: 'Juice' }, icon('juice', 30), fmtJuice(cap - load > 0n ? cap - load : 0n)),
          h('span', { class: 'fact', title: 'All' }, icon('cup', 30), fmtJuice(cap)),
          h('span', { class: 'fact', title: 'Stars' }, icon('star', 30), fmtStars(available(p))),
          h('span', { class: 'fact', title: 'In' }, icon('fridge', 30), fmtStars(mineIn))),
        ourWell ? h('button', { type: 'button', class: 'pill big sun cup-fill', 'aria-label': 'Fill', onclick: () => choose(ourWell) }, icon('star', 30), icon('go', 26), icon('fridge', 30)) : '');
      morph(cupInfo,details);
    }
    // Keep controls under a finger stable during a live refresh.
    const inside = h('div');
    const w = wells.find((x) => x.r.id === sel);
    card.hidden = !w;
    cupCard.hidden = !!w && (!wide() || innerWidth < 1080);
    if (!w) {
      if (sel) { sel = null; stage.select(null); }
      if (card.childElementCount) card.replaceChildren();
      return;
    }
    const myFill = fills.get(w.r.id)?.total ?? 0n;
    inside.append(
      h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', onclick: () => choose(null), }, icon('close', 34)),
      h('div', { class: 'toy-head' }, h('span', { class:'jar-mark' }, jarFace(clubColor(w.r.guildId))),
        h('div', { class: 'stack', style: { gap: '6px' } }, h('h2', { class: 'big-word' }, name(w.r.guildId)), w.r.id === ourWell ? h('span', { class: 'state' }, icon('star', 24), icon('club', 24)) : null)),
      h('div', { class: 'facts' },
        h('span', { class: 'fact', title: 'Stars' }, icon('star', 30), fmtStars(big(w.grid.fuel))),
        h('span', { class: 'fact', title: 'Juice' }, icon('juice', 30), fmtJuice(big(w.grid.capacity) || big(w.grid.power))),
        h('span', { class: 'fact', title: 'Mine' }, icon('kid', 30), fmtStars(myFill)),
        h('span', { class: 'fact', title: 'Cut' }, icon('pop', 28), `${Math.round(w.cut * 100)}`)),
      p ? h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'pill big sun', onclick: () => stepper(w, false) }, icon('star', 30), 'Fill'),
        myFill > 0n ? h('button', { type: 'button', class: 'pill big', onclick: () => stepper(w, true) }, icon('take', 30), 'Take') : null) : '');
    morph(card,inside);
  }

  function stepper(w: Well, out: boolean) {
    const p = empire.commander; if (!p) return;
    if (!wallet.unlocked) { bubble('Key', 'key', 'uh'); return; }
    const max = out ? fills.get(w.r.id)?.total ?? 0n : available(p);
    if (max <= 0n) { bubble('Stars', 'star', 'uh', { action: { label: 'Mat', icon: 'mat', run: () => { location.hash = '#/'; } } }); return; }
    // One star is a million units. Keep the value exact, including when
    // halving a small fraction or selecting the whole balance.
    const one = 1_000_000n;
    let n = max < one ? max : one;
    const val = h('output', { 'aria-label':'Stars', 'aria-live':'polite' });
    const gain = h('b', null);
    const face = jarFace(clubColor(w.r.guildId));
    const set = (x: bigint) => {
      n = x < 1n ? 1n : x > max ? max : x;
      const decimal = String(n % one).padStart(6,'0').replace(/0+$/, '');
      const text = String(n / one) + (decimal ? '.' + decimal : '');
      val.textContent = text;
      val.classList.toggle('fine',text.length>5);
      // The juice count is an estimate, after the club's cut.
      gain.textContent = (out ? '-' : '+') + short(Math.round(Number(n) / 1000 * (1 - w.cut)));
      const pct = Number(n * 1000n / max) / 10;
      face.style.setProperty('--fill', (out ? 100-pct : pct) + '%');
    };
    const opener = document.activeElement;
    const close = () => {
      v.remove();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({preventScroll:true});
    };
    const v = h('div', { class: 'veil jar-veil', onclick: (e: Event) => { if (e.target === v) close(); } },
      h('section', { class: 'card jar-amount', role: 'dialog', 'aria-modal': 'true', 'aria-label': out ? 'Take' : 'Fill' },
        h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', 'data-dismiss': '', onclick: close }, icon('close', 36)),
        h('h2', { class:'big-word' }, face, name(w.r.guildId)),
        h('div', { class:'jar-counter' },
          h('button', { type: 'button', class: 'round', 'aria-label': 'Less', onclick: () => set(n >= 2n*one ? n - one : (n+1n)/2n) }, icon('minus', 44)),
          h('span', { class:'jar-count' }, icon('star', 40), val),
          h('button', { type: 'button', class: 'round', 'aria-label': 'More', onclick: () => set(n >= one ? n + one : n * 2n) }, icon('plus', 44))),
        h('div', { class:'jar-total' },
          h('button', { type: 'button', class: 'pill small', onclick: () => set(max) }, icon('star', 22), 'All'),
          h('span', { class:'state', 'aria-label':'Juice' }, icon('juice', 28), gain)),
        h('button', { type: 'button', class: 'pill huge ' + (out ? 'peach' : 'sun'), onclick: async () => {
          const u = n;
          if (out && !(await confirmBox('Take?', '', 'Take', 'enemy', { icon: 'juice', okIcon: 'take', stay: 'Keep' }))) return;
          if (!v.isConnected || left || empire.commander?.playerId !== p.playerId) return;
          close();
          try {
            // read fresh, right before queueing: the vault first, the key's own address for any shortfall
            const msgs = out ? takeMsgs(p, w.r.validator, await stakeIn(p, w.r.id), u) : await fillMsgs(p, w.r.validator, u);
            const job = txq.enqueue(msgs, { account: p.account, playerId: p.playerId, label: out ? 'Take' : 'Fill', source: 'you' });
            stage.pour(w.r.id, out); audio.chime(out ? 'boop' : 'pop');
            const off = txq.onSettled((j) => { if (j.id !== job.id) return; off(); if (j.status === 'success' && !left) setTimeout(() => { if (!left) void load(); }, 1200); });
            offs.push(off);
          } catch (e) { const ww = oops((e as Error).message); bubble(ww.w, ww.i, 'uh'); }
        } }, icon(out ? 'take' : 'star', 44), out ? 'Take' : 'Fill')));
    set(n);
    document.body.append(v);
    v.querySelector<HTMLElement>('.x')?.focus({ preventScroll:true });
  }

  let retry = 0;
  const offs: (() => unknown)[] = [empire.onChange(paint), () => clearTimeout(retry)];
  function read() {
    if (left) return;
    load().catch(() => {
      if (left) return;
      // Eggs work offline. Quietly bring the jar controls back when available.
      if (!guest()) bubble('Slow', 'slow', 'uh');
      retry = window.setTimeout(read, 8000);
    });
  }
  read();
  paint();
  return { el, title: 'Fridge', leave: () => { left = true; observer.disconnect(); cancelAnimationFrame(reframe); window.removeEventListener('resize', resize); window.removeEventListener('keydown',keys); world.frameInset(0,0); offs.forEach((f) => f()); world.frame0(0); document.querySelectorAll('.veil').forEach((v) => v.remove()); } };
}
