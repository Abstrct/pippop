/* The Fridge: where stars turn into juice. Every club keeps a jar (a reactor); put stars in (Fill,
 * MsgReactorInfuse) and your cup gets more juice; take them back out (Take, MsgReactorDefuse) slowly.
 * Since v0.22 the stars come from, and stakes belong to, the kid's vault (game/funds). */
import { h, clear, bubble, confirmBox } from '../core/dom';
import { icon } from '../ui/icons';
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
  let page = 0;
  // Keep the hatchlings visible if the child starts playing while the
  // jars are still loading. Switching trays never opens an action card.
  const stage = fridgeStage({ pick: choose, page: turn, eggs: () => { page = -1; } });
  world.use(stage);
  const card = h('section', { class: 'card panel right toy-card', 'aria-label': 'Jar', hidden: true });
  const cupCard = h('section', { class: 'card panel left stack', 'aria-label': 'Cup' });
  const prev = h('button',{type:'button',class:'round','aria-label':'Back',onclick:()=>turn(-1)},icon('back',36));
  const next = h('button',{type:'button',class:'round','aria-label':'Next',onclick:()=>turn(1)},icon('go',36));
  const tray = h('button',{type:'button',class:'pill sun hatch-button','aria-label':'Eggs',onclick:()=>{
    if(empire.commander || !wells.length)return;
    switchShelf(page===-1?0:-1);
  }});
  const play = h('a',{class:'pill big red',href:'#/play/44'},h('span',{class:'play-mark'}),'Play');
  const turns = h('div',{class:'fridge-turns'},prev,tray,next);
  const el = h('div', { class: 'fridge-room' }, cupCard, card);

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

  const wide = () => matchMedia('(orientation: landscape) and (min-width: 540px)').matches;
  function switchShelf(index:number) {
    page=index;
    sel=null;
    stage.select(null);
    audio.chime('whoosh');
    paint();
  }
  function turn(dir:-1|1) {
    if (document.querySelector('.veil')) return;
    const n=Math.ceil(wells.length/perPage);
    if (!n) return;
    const start=empire.commander?0:-1;
    if(n-start>1) switchShelf(page+dir<start ? n-1 : page+dir>=n ? start : page+dir);
  }
  const keys = (e:KeyboardEvent) => {
    if (e.key==='ArrowRight'||e.key==='ArrowLeft') turn(e.key==='ArrowRight'?1:-1);
  };
  window.addEventListener('keydown',keys);
  // the cup card sits on the left: the fridge stands right of it, or between both cards
  function choose(id: string | null) { sel = id; stage.select(id); audio.chime(id ? 'squeak' : 'boop'); paint(); }
  function frame() {
    if (!el.isConnected) return;
    cupCard.hidden = !card.hidden && (!wide() || innerWidth < 1080);
    const top = document.querySelector('.top')!.getBoundingClientRect().bottom;
    const low = (wide() ? document.querySelector('.dock')! : card.hidden ? cupCard : card).getBoundingClientRect().top;
    world.frameInset(top+8,innerHeight-low+10);
    const inset = card.hidden ? -cupCard.getBoundingClientRect().right :
      cupCard.hidden ? innerWidth-card.getBoundingClientRect().left : 0;
    world.frame0(wide()?inset*.5:0);
  }
  const observer = new ResizeObserver(frame);
  for (const part of [cupCard,card,document.querySelector('.top')!]) observer.observe(part);
  window.addEventListener('resize', frame);

  function paint() {
    const p = empire.commander;
    const ourWell = p ? clubs.get(p.guildId)?.chain?.primaryReactorId : undefined;
    const maxFuel = wells.reduce((m, w) => (big(w.grid.fuel) > m ? big(w.grid.fuel) : m), 1n);
    const cap = p ? p.capacity + p.connectionCapacity : 0n, load = p ? p.load + p.structsLoad : 0n;
    const chosen = wells.findIndex(w=>w.r.id===sel);
    const count = Math.ceil(wells.length/perPage);
    if (chosen>=0) page=Math.floor(chosen/perPage);
    else if (page>=count || p && page<0) page=0;
    const eggs=!p && (!count || page===-1);
    const visible=eggs?[]:wells.slice(page*perPage,(page+1)*perPage);
    stage.set(visible.map((w) => ({ id: w.r.id, color: clubColor(w.r.guildId), fill: Number((big(w.grid.fuel) * 1000n) / maxFuel) / 1000, ours: w.r.id === ourWell, mine: fills.has(w.r.id), label: name(w.r.guildId) })), cap > 0n ? Number(((cap - (load > cap ? cap : load)) * 100n) / cap) / 100 : 0, {guest:!p,eggs});
    turns.hidden = p ? count<2 : !count;
    prev.hidden = next.hidden = count<2;
    tray.hidden = !!p;
    tray.setAttribute('aria-label',eggs?'Jars':'Eggs');
    tray.replaceChildren(icon(eggs?'fridge':'hatch',40));
    cupCard.classList.toggle('guest',!p);
    // my cup
    if (!p) {
      if (!cupCard.contains(play)) cupCard.replaceChildren(turns,play);
    }
    else {
      clear(cupCard);
      cupCard.append(turns);
      const mineIn = [...fills.values()].reduce((a, t) => a + t.total, 0n);
      cupCard.append(h('div', { class: 'row' }, icon('cup', 56), h('h2', { class: 'big-word' }, 'Me')),
        h('div', { class: 'facts' },
          h('span', { class: 'fact', title: 'Juice' }, icon('juice', 30), fmtJuice(cap - load > 0n ? cap - load : 0n)),
          h('span', { class: 'fact', title: 'All' }, icon('cup', 30), fmtJuice(cap)),
          h('span', { class: 'fact', title: 'Stars' }, icon('star', 30), fmtStars(available(p))),
          h('span', { class: 'fact', title: 'In' }, icon('fridge', 30), fmtStars(mineIn))),
        ourWell ? h('button', { type: 'button', class: 'pill big sun wiggle', 'aria-label': 'Fill', onclick: () => choose(ourWell) }, icon('star', 30), icon('go', 26), icon('fridge', 30)) : '');
    }
    // the chosen jar
    clear(card);
    const w = wells.find((x) => x.r.id === sel);
    card.hidden = !w;
    cupCard.hidden = !!w && (!wide() || innerWidth < 1080);
    if (!w) return;
    const myFill = fills.get(w.r.id)?.total ?? 0n;
    card.append(
      h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', onclick: () => choose(null), style: { width: '52px', height: '52px' } }, icon('close', 34)),
      h('div', { class: 'toy-head' }, h('span', { class:'jar-mark', style: { background: clubColor(w.r.guildId) } }, icon('fridge', 52)),
        h('div', { class: 'stack', style: { gap: '6px' } }, h('h2', { class: 'big-word' }, name(w.r.guildId)), w.r.id === ourWell ? h('span', { class: 'state' }, icon('star', 24), icon('club', 24)) : null)),
      h('div', { class: 'facts' },
        h('span', { class: 'fact', title: 'Stars' }, icon('star', 30), fmtStars(big(w.grid.fuel))),
        h('span', { class: 'fact', title: 'Juice' }, icon('juice', 30), fmtJuice(big(w.grid.capacity) || big(w.grid.power))),
        h('span', { class: 'fact', title: 'Mine' }, icon('kid', 30), fmtStars(myFill)),
        h('span', { class: 'fact', title: 'Cut' }, icon('pop', 28), `${Math.round(w.cut * 100)}`)),
      p ? h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'pill big sun', onclick: () => stepper(w, false) }, icon('star', 30), 'Fill'),
        myFill > 0n ? h('button', { type: 'button', class: 'pill big', onclick: () => stepper(w, true) }, icon('take', 30), 'Take') : null) : '');
  }

  function stepper(w: Well, out: boolean) {
    const p = empire.commander; if (!p) return;
    if (!wallet.unlocked) { bubble('Key', 'key', 'uh'); return; }
    const max = out ? fills.get(w.r.id)?.total ?? 0n : available(p);
    if (max <= 0n) { bubble('Stars', 'star', 'uh', { action: { label: 'Mat', icon: 'mat', run: () => { location.hash = '#/'; } } }); return; }
    const maxN = Number(max) / 1e6;
    let n = Math.min(1, maxN);
    const val = h('span', { class: 'big-word', style: { minWidth: '120px', textAlign: 'center' } }, String(n));
    // what it does to your cup: each star is about a thousand juice, less the club's cut
    const gain = h('b', null, '');
    const set = (x: number) => { n = Math.max(0.000001, Math.min(maxN, Math.round(x * 1e6) / 1e6)); val.textContent = String(Math.round(n * 1000) / 1000); gain.textContent = (out ? '-' : '+') + short(Math.round(n * 1000 * (1 - w.cut))); };
    const v = h('div', { class: 'veil', onclick: (e: Event) => { if (e.target === v) v.remove(); } },
      h('section', { class: 'card stack', role: 'dialog', 'aria-modal': 'true', 'aria-label': out ? 'Take' : 'Fill', style: { position: 'relative', justifyItems: 'center' } },
        h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', 'data-dismiss': '', onclick: () => v.remove() }, icon('close', 40)),
        h('div', { class: 'row' }, icon(out ? 'take' : 'fill', 64), h('h2', { class: 'big-word' }, out ? 'Take' : 'Fill')),
        h('div', { class: 'row center nowrap' },
          h('button', { type: 'button', class: 'round', 'aria-label': 'Less', onclick: () => set(n >= 2 ? n - 1 : n / 2) }, icon('minus', 44)),
          h('span', { class: 'row nowrap', style: { gap: '4px' } }, icon('star', 44), val),
          h('button', { type: 'button', class: 'round', 'aria-label': 'More', onclick: () => set(n >= 1 ? n + 1 : n * 2) }, icon('plus', 44))),
        h('span', { class: 'state', role: 'img', 'aria-label': 'Juice' }, icon('juice', 26), gain),
        h('button', { type: 'button', class: 'pill small', onclick: () => set(maxN) }, icon('star', 22), 'All'),
        h('button', { type: 'button', class: 'pill huge ' + (out ? 'peach' : 'sun'), onclick: async () => {
          const u = BigInt(Math.round(n * 1e6)); if (u <= 0n || u > max) return;
          if (out && !(await confirmBox('Take?', '', 'Take', 'enemy', { icon: 'juice', okIcon: 'take', stay: 'Keep' }))) return;
          v.remove();
          try {
            // read fresh, right before queueing: the vault first, the key's own address for any shortfall
            const msgs = out ? takeMsgs(p, w.r.validator, await stakeIn(p, w.r.id), u) : await fillMsgs(p, w.r.validator, u);
            const job = txq.enqueue(msgs, { account: p.account, playerId: p.playerId, label: out ? 'Take' : 'Fill', source: 'you' });
            stage.pour(w.r.id, out); audio.chime(out ? 'boop' : 'pop');
            const off = txq.onSettled((j) => { if (j.id !== job.id || j.status === 'failed') return; off(); if (j.status === 'success' && !left) setTimeout(() => { if (!left) void load(); }, 1200); });
            offs.push(off);
          } catch (e) { const ww = oops((e as Error).message); bubble(ww.w, ww.i, 'uh'); }
        } }, icon(out ? 'take' : 'star', 44), out ? 'Take' : 'Fill')));
    set(n);
    document.body.append(v);
  }

  let retry = 0;
  const offs: (() => unknown)[] = [empire.onChange(paint), () => clearTimeout(retry)];
  const read = () => { if (left) return; load().catch(() => { if (!left) { bubble('Slow', 'slow', 'uh'); retry = window.setTimeout(read, 8000); } }); };
  read();
  paint();
  return { el, title: 'Fridge', leave: () => { left = true; observer.disconnect(); window.removeEventListener('resize', frame); window.removeEventListener('keydown',keys); world.frameInset(0,0); offs.forEach((f) => f()); world.frame0(0); document.querySelectorAll('.veil').forEach((v) => v.remove()); } };
}
