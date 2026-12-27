/* My Mat: your toys, read live from the ledger and stood up in 3D. Tapping and turning are
 * local play. Open a nameplate for real commands. `#/mat/<kid>` peeks at another kid's mat (look, no touch). */
import { h, bubble, confirmBox, keepFocus, holdButton, morph } from '../core/dom';
import { icon } from '../ui/icons';
import { portrait } from '../ui/portrait';
import './mat.css';
import { observeRoom, roomSpace } from '../ui/room-space';
import { shout } from '../ui/hud';
import { world } from '../world/world';
import { matStage } from '../world/mat';
import { empire, isDigger, isRig, type OwnedStruct, type PlayerState } from '../game/empire';
import { act, actionBlock, buildBlock, canRetry, findBlock, matToysOn, rigDay, verbsFor } from '../game/actions';
import { available, feedMsgs } from '../game/funds';
import type { Msg } from '../wallet/encode';
import { wallet } from '../wallet/wallet';
import { txq, type TxJob } from '../wallet/queue';
import { claimJob, releaseClaim } from '../core/claims';
import { live } from '../chain/live';
import { num } from '../chain/lcd';
import { typeOf } from '../data/catalogue';
import { audio } from '../core/audio';
import { AMBIT_OF_REALM, REALMS, REALM_COLOR, REALM_NAME, TRICK_ICON, WARD_CRAFT, clubColor, fmtStars, fmtWait, kidName, oops, reachOf, short, toy } from '../lore';
import { pow, type PowTask } from '../pow/pow';
import { owned, raidersAt, realmOf, unitsOf } from '../realm';
import type { Ctx, Screen } from './types';

const LEVEL_ICON: Record<string, string> = { moon: 'moon', sky: 'cloud', grass: 'grass', tub: 'tub' };

// Bears already welcomed back this visit, and when we last started one on our own
const CAME_BACK = new Set<string>((() => { try { return (sessionStorage.getItem('pippop.bearback') || '').split(',').filter(Boolean); } catch { return []; } })());
let autoMake = 0;

export function mat(ctx: Ctx): Screen {
  const watching = ctx.param && !wallet.byPlayer(ctx.param) ? ctx.param : null;
  if (watching) empire.watch(watching);
  const player = (): PlayerState | null => (watching ? empire.players.get(watching) ?? null : empire.commander);
  const mine = () => { const p = player(); return !!p && empire.commands(p.playerId); };

  let sel: string | null = null;
  let unfolded = false;
  let note: { sid: string; w: string; i: string } | null = null;
  let raiders: { fleetId: string; owner: string }[] = [];
  let raidAt = 0;
  const stage = world.renderer ? matStage({ pick: (id) => pick(id) }) : null;
  world.use(stage);

  const card = h('section', { class: 'card panel right toy-card', 'aria-label': 'Toy', hidden: true });
  const signs = h('div', { class: 'signs', 'aria-live': 'polite' });
  const fab = h('a', { class: 'fab', href: '#/toys', 'aria-label': 'Make' }, icon('make', 48));
  const peek = h('div',{class:'mat-owner'});
  // the toy box: every toy on this mat as a button (a way in for keyboards, screen readers and small fingers)
  const strip = h('section', { class: 'card panel toybox', 'aria-label': 'Toys here' });
  // On a small screen a full mat can be ten swipes long. The four-colour
  // count button unfolds the same portraits into a single sheet.
  const squares = () => h('span', { class:'mat-squares', 'aria-hidden':'true' }, h('i'), h('i'), h('i'), h('i'));
  const count = h('span');
  const tiles = h('div', { class:'toy-row', role:'group', 'aria-label':'Toys' });
  const close = h('button', { type:'button', class:'round', 'aria-label':'Close', onclick:()=>closeGrid() }, icon('close',34));
  const grid = h('dialog', { class:'mat-grid', id:'mat-grid', 'aria-label':'All toys' },
    h('div', { class:'mat-case' },
      h('div', { class:'mat-lid' }, squares(), 'Toys', count, close),
      tiles));
  // Native modality keeps even the controls under transparent corners
  // inert. Escape closes this sheet without also dismissing a toy card.
  grid.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key==='Escape') { e.preventDefault(); closeGrid(); }
  });
  grid.addEventListener('cancel', e => { e.preventDefault(); closeGrid(); });
  grid.addEventListener('click', e => { if (e.target===grid) closeGrid(); });
  if (stage) stage.paused = () => grid.open;
  const opening = h('div',{class:'mat-window'});
  // The same local action is available by switch or keyboard. The glass
  // itself handles pointer gestures, including two-finger zoom.
  const pat = h('button', {type:'button',class:'mat-pat',onclick:()=>stage?.play()});
  if (stage) opening.append(pat);
  const el = h('div', { class: 'mat-room' }, signs, opening, strip, card, fab, peek, grid);
  // The box and the camera use the same rectangle. In landscape the strip
  // runs up the side and the cards live beside the mat, even on a phone.
  function frame() {
    if (!el.isConnected) return;
    roomSpace(el);
    updatePages();
    const rect=opening.getBoundingClientRect();
    stage?.fit(rect.width);
    world.frameInset(rect.top,innerHeight-rect.bottom);
    world.frame0(Math.round((innerWidth-rect.left-rect.right)/2));
  }
  const observer = observeRoom(frame, strip, signs, card, peek);
  const openedAt = Date.now();
  let left = false;
  const timeout = watching ? setTimeout(() => { if (!player()) paint(); }, 8200) : undefined;

  // A live update can move another button under a resting finger. Some
  // browsers send the click to that replacement after touchend. Keep the
  // original toy ID, so a badge change is fine but a neighbour can't open.
  function control(target: EventTarget | null) {
    const button = target instanceof Element ? target.closest<HTMLElement>('button,a') : null;
    return button?.dataset.key || button || target;
  }
  let pressed: { area: HTMLElement; key: ReturnType<typeof control> } | undefined;
  function remember(e: PointerEvent) {
    if (!e.isPrimary) return;
    const area = grid.open ? grid : [strip,card,signs].find(a=>e.target instanceof Node && a.contains(e.target));
    pressed = area ? { area, key:control(e.target) } : undefined;
  }
  function guard(e: MouseEvent) {
    if (!pressed || !e.detail) return; // keyboard activation has no pointer
    const { area, key } = pressed;
    pressed = undefined;
    if (e.target instanceof Node && area.contains(e.target) && control(e.target)===key) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  window.addEventListener('pointerdown',remember,true);
  window.addEventListener('click',guard,true);

  function openGrid() {
    const p = player();
    if (!p || grid.open || !el.isConnected) return;
    grid.showModal();
    paintStrip(p);
    close.focus({preventScroll:true});
    tiles.scrollTop=0;
    audio.chime('open');
  }

  function closeGrid(id?: string) {
    if (!grid.open) return;
    grid.close();
    tiles.replaceChildren();
    const opener = strip.querySelector<HTMLButtonElement>('.mat-all');
    opener?.setAttribute('aria-expanded','false');
    const item = id ? player()?.structs.get(id) : undefined;
    if (id && item?.type && !item.destroyed) {
      pick(id);
      card.querySelector<HTMLElement>('.x')?.focus({preventScroll:true});
    } else {
      opener?.focus({preventScroll:true});
      audio.chime('boop');
    }
  }

  function pick(id: string | null) {
    if (grid.open) return;
    if (id===sel) { stage?.play(); return; }
    if (id && id.startsWith('deco:')) { stage?.boing(id); audio.chime(id.startsWith('deco:suds:') ? 'pop' : id === 'deco:wagon' ? 'squeak' : 'boing'); return; }

    const was = sel;
    unfolded = false;
    sel = id; note = null;
    if (id) audio.chime('squeak'); else audio.chime('boop');
    // Sync first so that even an away toy has a model ready to lift.
    paint();
    stage?.select(id);
    if (id && id!==was) {
      card.scrollTop=0;
      card.querySelector<HTMLElement>('.x')?.focus({preventScroll:true});
    } else if (!id && was) {
      const button=strip.querySelector<HTMLElement>(`[data-key="${was}"]`);
      button?.focus({preventScroll:true});
      button?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }

  function updatePages() {
    const scroll=card.querySelector<HTMLElement>('.mat-tools');
    const more=card.querySelector<HTMLButtonElement>('.mat-page');
    if (!scroll || !more) return;
    const end=scroll.scrollHeight-scroll.clientHeight;
    more.hidden=end<2;
    const last=scroll.scrollTop>=end-2;
    card.classList.toggle('clipped-top',scroll.scrollTop>2);
    card.classList.toggle('clipped-bottom',!last);
    more.classList.toggle('up',last);
    more.setAttribute('aria-label',last ? 'Back to top' : 'More tools');
  }

  function pageTools() {
    const scroll=card.querySelector<HTMLElement>('.mat-tools');
    if (!scroll) return;
    scroll.scrollTop=scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-2 ? 0 :
      scroll.scrollTop+Math.max(44,scroll.clientHeight-44);
    updatePages();
    audio.chime('tap');
  }

  function showDetails(show:boolean) {
    unfolded=show;
    paintCard(player());
    card.scrollTop=0;
    card.querySelector<HTMLElement>('.more-toy')?.focus({preventScroll:true});
    audio.chime(show ? 'open' : 'boop');
  }

  // Read the order actually on the shelf. A toy can finish, disappear
  // or arrive between two presses. Turning never runs an action.
  function turn(step:1|-1) {
    const ids = [...strip.querySelectorAll<HTMLElement>('.toy-row [data-key]')].map(el=>el.dataset.key!);
    const i = sel ? ids.indexOf(sel) : -1;
    if (i<0 || ids.length<2 || unfolded) return;
    pick(ids[(i+step+ids.length)%ids.length]);
    const btn = card.querySelector<HTMLElement>(step<0 ? '.turn-prev' : '.turn-next');
    btn?.focus({preventScroll:true});
    strip.querySelector<HTMLElement>('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function keys(e:KeyboardEvent) {
    if (!sel || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey ||
        document.querySelector('dialog[open],.veil') || document.body.dataset.room!=='mat') return;
    if (e.key==='Escape' && unfolded) {
      e.preventDefault();
      showDetails(false);
    } else if(!unfolded && (e.key==='ArrowLeft' || e.key==='ArrowRight')) {
      e.preventDefault();
      if(!e.repeat) turn(e.key==='ArrowLeft' ? -1 : 1);
    }
  }

  /** The shake (proof of work) a toy is waiting on, and what it is: being made, digging, popping. */
  const KIND: Record<PowTask['kind'], [string, string]> = { build: ['make', '#43B02A'], mine: ['dig', '#B07A42'], refine: ['pop', '#FFC72C'], raid: ['grab', '#FF8F1C'] };
  function shakeOf(sid: string): PowTask | undefined { return pow.active.find((t) => t.objectId === sid && t.kind !== 'raid'); }

  /** Run a rite from the card; trouble comes back to the card as one word. */
  const claims = new Set<string>();
  const offs: (() => unknown)[] = [];
  function rite(p: PlayerState, run: () => TxJob | null | undefined, needsJuice = true, sid?: string) {
    if (!empire.commands(p.playerId)) { bubble('No', 'no', 'uh'); return; }
    if (!wallet.unlocked) { bubble('Key', 'key', 'uh', { action: { label: 'Key', icon: 'key', run: () => import('../ui/me').then((m) => m.openMe()) } }); return; }
    const why = needsJuice ? actionBlock(p) : null;
    if (why) { const w = oops(why); if (sid) { note = { sid, ...w }; paint(); } else bubble(w.w, w.i, 'uh'); return; }
    try {
      const job = run();
      if (!job) return;
      audio.chime('tap');
      if (sid) {
        claimJob(job.id); claims.add(job.id);
        const off = txq.onSettled((j) => {
          if (j.id !== job.id) return;
          off(); claims.delete(j.id);
          if (j.status === 'failed') {
            const w = oops(j.error);
            if (sel === sid) { note = { sid, ...w }; paint(); } else bubble(w.w, w.i, 'uh', canRetry(j) ? { action: { label: 'Again', icon: 'roll', run: () => txq.retry(j.id) } } : undefined);
          }
        });
        offs.push(off);
      }
    } catch (e) { const w = oops((e as Error).message); bubble(w.w, w.i, 'uh'); }
  }

  /* ── the signs: what needs you ── */
  /* each painter builds a fresh copy and morphs it in: only what changed is touched, so nothing that
   * stayed the same blinks or loses a tap that is already under a finger */
  const signsBox = signs, cardBox = card, stripBox = strip;
  function paintSigns(p: PlayerState | null) { const t = h('div'); buildSigns(t, p); morph(signsBox, t); }
  function paintCard(p: PlayerState | null) { const t = h('div'); buildCard(t, p); morph(cardBox, t); cardBox.hidden = t.hidden; if (unfolded) updatePages(); }
  function paintStrip(p: PlayerState | null) { const t = h('div'); buildStrip(t, p); morph(stripBox, t); stripBox.hidden = t.hidden; }
  function buildSigns(signs: HTMLElement, p: PlayerState | null) {
    const out: HTMLElement[] = [];
    const sign = (tone: 'uh' | 'yay' | '', ic: string, w: string, action?: [string, string, () => void, string?], extra?: Node) => out.push(h('div', { class: 'sign ' + tone, role: 'status' }, icon(ic, 36), h('span', { class: 'w' }, w), extra || null,
      action ? h('button', { type: 'button', class: 'pill small ' + (tone === 'uh' ? 'red' : 'sun'), 'data-key':['sign',p?.playerId,p?.planetId,action[0],action[3]].join(':'), onclick: action[2] }, icon(action[1], 22), action[0]) : null));
    if (!p) {
      if (watching && Date.now() - openedAt > 8000) sign('uh', 'gone', '?', ['Sky', 'sky', () => ctx.go('#/sky')]);
      else if (watching) { sign('', 'eye', '...'); }
      else if (wallet.active?.playerId) sign('', 'tick', '...');
      return void signs.append(...out);
    }
    const me = mine();
    const bear = [...p.structs.values()].find((s) => s.typeId === 1 && !s.destroyed);
    const ground = num(p.planet?.gridAttributes?.ore);
    for (const r of raiders) {
      const who = empire.players.get(r.owner);
      if (me) sign('uh', 'grab', 'Raid!', ['Bonk', 'bonk', () => ctx.go(`#/bonk/${r.owner}`), r.owner], who ? h('span', { class: 'state' }, icon('kid', 24), kidName(who)) : undefined);
    }
    if (!bear && p.planetId) {
      if (me) sign('uh', 'bear', 'Bear', ['Make', 'make', () => { const t = typeOf(1); if (t) rite(p, () => act.build(p, t, 'land', 0), false); }]);
      else if (p.ore > 0) sign('yay', 'bear', 'Gone', ['Bonk', 'bonk', () => ctx.go(`#/bonk/${p.playerId}`)]);
    }
    // no juice: nothing can finish until there is more (fill stars into the club's Fridge, or nap a toy)
    if (!p.online) sign('uh', 'juice', 'Juice', ['Fridge', 'fridge', () => ctx.go('#/fridge')]);
    // a Digger or a Popper asleep with a step to do today: one tap starts it
    const rig = (typeId: number) => [...p.structs.values()].find((x) => x.typeId === typeId && !x.destroyed && x.built && x.locationId === p.planetId);
    const start = (x: OwnedStruct) => () => rite(p, () => act.activate(p, x), true, x.id);
    if (p.ore > 0) {
      if (me) {
        const popper = rig(15), day = popper && rigDay(p, popper);
        // The counter, rock pile and active Popper already show work
        // in progress. Save the signs for the next decision.
        if (day?.block === 'done') sign('', 'rock', String(p.ore), undefined, icon('check', 30));
        else if (!popper?.online || !p.online) sign('uh', 'rock', String(p.ore), popper && !popper.online && !day?.block ? ['Pop', 'pop', start(popper),popper.id] : owned(p, 15) ? undefined : ['Popper', 'popper', () => ctx.go('#/toys/15')]);
      } else sign('yay', 'rock', String(p.ore), ['Bonk', 'bonk', () => ctx.go(`#/bonk/${p.playerId}`)]);
    }
    if (p.fleet?.status === 'away' && me) sign('', 'wagon', 'Away', ['Home', 'home', () => rite(p, () => act.fleetMove(p, p.planetId), false)]);
    if (me && (!p.planetId || (p.planet && ground <= 0 && p.ore === 0))) sign('', 'find', p.planetId ? 'Empty' : 'Mat', ['Find', 'find', () => findMat(p)]);
    else if (me && ground > 0 && !owned(p, 14) && bear) sign('', 'dig', String(ground), ['Digger', 'digger', () => ctx.go('#/toys/14')], icon('rock', 30));
    const digger = me && ground > 0 ? rig(14) : undefined;
    if (digger && !digger.online && !rigDay(p, digger).block) sign('', 'digger', String(ground), ['Dig', 'dig', start(digger),digger.id], icon('rock', 30));
    signs.append(...out.slice(0, 3));
  }

  async function findMat(p: PlayerState) {
    if (!p.planetId) { rite(p, () => act.explore(p), false); return; }
    const why = findBlock(p);
    if (why) { const w = oops(why); bubble(w.w, w.i, 'uh'); return; }
    const lost = matToysOn(p);
    if (!(await confirmBox('New mat?', '', 'Find', 'enemy', { icon: 'find', okIcon: 'find', stay: 'Stay', icons: lost.map((t) => toy(t).icon) }))) return;
    rite(p, () => act.explore(p), false);
  }

  /* ── the toy card ── */
  function buildCard(panel: HTMLElement, p: PlayerState | null) {
    const s = p && sel ? p.structs.get(sel) : undefined;
    panel.hidden = !s || !s.type || s.destroyed;
    el.classList.toggle('inspecting', !panel.hidden);
    el.classList.toggle('unfolded', !panel.hidden && unfolded);
    pat.hidden = !p;
    pat.setAttribute('aria-label',s ? 'Pat '+toy(s.typeId).word : 'Spin the mat');
    if (!p || !s || !s.type || s.destroyed) return;
    const t = s.type, T = toy(s.typeId), me = mine();
    // a Digger or a Popper: how far along its rock or star is, and whether today's step is done
    const day = s.built && isRig(t) ? rigDay(p, s) : null;
    const realm = realmOf(s), isMat = t.category === 'planet';
    const state: [string, string] = !s.built ? ['make', 'Make'] : !s.online ? (day?.block === 'done' ? ['check', 'Done'] : ['nap', 'Nap']) : s.hidden ? ['hide', 'Hide'] : s.protectedStructIndex ? ['hug', 'Hug'] : ['wake', 'On'];
    const hearts = h('span', { class: 'hearts', role: 'img', 'aria-label': `${s.health} of ${t.maxHealth}` }, ...Array.from({ length: t.maxHealth }, (_, i) => icon(i < s.health ? 'heart' : 'heart0', 26)));
    const many=[...p.structs.values()].some(t=>t.id!==s.id && t.type && !t.destroyed);
    const flip=(step:1|-1)=>h('button',{type:'button',class:'round '+(step===1?'turn-next':'turn-prev'),
      'aria-label':step===1?'Next toy':'Previous toy',onclick:()=>turn(step)});
    const head=h('button',{type:'button',class:'toy-head more-toy','aria-expanded':String(unfolded),
      'aria-label':T.word+' details',onclick:()=>showDetails(!unfolded)},
      portrait(s.typeId,56),h('span',{class:'stack'},h('span',{class:'big-word'},T.word, !isMat && p.fleet?.status==='away' ? icon('wagon',18) : null),hearts),
      h('span',{class:'mat-fold','aria-hidden':'true'},h('i'),h('i'),h('i')));
    panel.append(h('div',{class:'mat-browse'},
      !unfolded && many && flip(-1),head,!unfolded && many && flip(1),
      unfolded && h('button',{type:'button',class:'round mat-page',onclick:pageTools}),
      h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', onclick: () => pick(null) }, icon('close', 34))));
    // A first pat only puts this friend on the turntable. Keep the
    // real commands off the glass until someone opens the nameplate.
    if (!unfolded) return;
    const card=h('div',{class:'mat-tools',onscroll:updatePages,'data-key':'details-'+s.id});
    panel.append(card);
    card.append(
      h('div', { class: 'row', style: { gap: '8px' } },
        h('span', { class: 'state' }, icon(state[0], 26), state[1]),
        h('span', { class: 'state', style: { background: REALM_COLOR[realm], color: '#fff' } }, icon(LEVEL_ICON[realm], 26), REALM_NAME[realm]),
        h('span', { class: 'state' }, icon(isMat ? 'mat' : 'wagon', 26)),
        h('span', { class: 'state', title: 'Juice' }, icon('juice', 24), String(Math.round(t.passiveDraw / 1000)))));
    if (!isMat) {
      const reach = [...new Set([...reachOf(t.primaryWeaponAmbits), ...reachOf(t.secondaryWeaponAmbits)])];
      card.append(h('div', { class: 'facts' },
        h('span', { class: 'fact', title: 'Bonk' }, icon('bonk', 30), h('span', { class: 'lv' }, ...(s.typeId === 1 ? [icon(LEVEL_ICON[realm], 24)] : reach.map((r) => icon(LEVEL_ICON[r], 24))))),
        h('span', { class: 'fact', title: 'Trick' }, icon(TRICK_ICON[t.unitDefenses] || 'no', 30), WARD_CRAFT[t.unitDefenses] || '—')));
    }
    // what it is busy with: being made, digging the next rock, popping the next star (time left)
    if (day) card.append(h('div', { class: 'progress steps', role: 'img', 'aria-label': `${isDigger(t) ? 'Dig' : 'Pop'} ${day.done} of ${day.of}` },
      icon(isDigger(t) ? 'dig' : 'pop', 28), h('span', { class: 'dots' }, ...Array.from({ length: day.of }, (_, i) => h('i', { class: i < day.done ? 'on' : '' }))), icon('go', 22), icon(isDigger(t) ? 'rock' : 'star', 28)));
    const shake = shakeOf(s.id);
    if (shake) {
      const e = pow.eta(shake), [kic, kcol] = KIND[shake.kind];
      card.append(h('div', { class: 'progress', role: 'progressbar', 'aria-label': kic, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(e.frac * 100)) },
        icon(kic, 28), h('span', { class: 'bar' }, h('i', { style: { width: `${Math.round(e.frac * 100)}%`, background: kcol } })), icon(shake.waits === 'juice' ? 'juice' : shake.waits === 'raid' ? 'grab' : 'tick', 24), h('b', null, pow.say(shake))));
    } else if (day?.block === 'done') card.append(h('div', { class: 'progress' }, icon('nap', 28), icon('tick', 24), h('b', null, fmtWait(day.left))));
    else if (day && (s.online || day.block === 'empty')) card.append(h('div', { class: 'progress' }, icon(day.block === 'empty' ? 'empty' : 'tick', 24), h('b', null, day.block === 'empty' ? 'Empty' : '…')));
    if (!me) { card.append(h('span', { class: 'state', style: { justifySelf: 'start' } }, icon('eye', 26), 'Peek')); return; }
    const acts = h('div', { class: 'acts', 'data-key': s.id });
    const need = (n: number) => (n ? h('span', { class: 'cost', title: 'Wind' }, icon('wind', 18), '≥' + n) : null);
    const btn = (cls: string, ic: string, word: string, cost: number, run: () => void, wide = false) => h('button', { type: 'button', class: `pill ${cls}${wide ? ' wide' : ''}`, 'data-key':s.id+':'+ic+':'+word, onclick: run }, icon(ic, 28), word, need(cost));
    const COLORS: Record<string, string> = { on: 'sun', off: 'blue', stealth: 'plum', unstealth: 'plum', undefend: 'sky', cancel: '' };
    // a napping toy can only be woken (the chain refuses everything else until it is awake), or tossed
    // when it is one that naps every day
    const napping = s.built && !s.online;
    for (const v of verbsFor(p, s)) {
      if (napping && v.id !== 'on') continue;
      if (v.id === 'cancel') { acts.append(holdButton('wide', 'no', 'Stop', () => rite(p, v.run, false, s.id))); continue; }
      acts.append(btn(COLORS[v.id] ?? '', v.icon, v.label, v.cost, () => rite(p, v.run, v.id !== 'off', s.id), napping));
    }
    if (!napping) {
      if (s.built && t.generatingRate > 0) acts.append(btn('peach', 'feed', 'Feed', 0, () => feedBox(p, s)));
      if (s.built && !isMat && s.typeId !== 1 && !s.protectedStructIndex) acts.append(btn('sky', 'hug', 'Hug', t.defendChangeCharge, () => hugBox(p, s)));
      if (!isMat && s.built) acts.append(h('a', { class: 'pill red', href: '#/bonk' }, icon('bonk', 28), 'Bonk'));
    }
    if (!napping || day) {
      if (s.built && s.typeId !== 1) acts.append(holdButton('', 'toss', 'Toss', () => rite(p, () => act.trash(p, s), true, s.id)));
    }
    card.append(acts);
    if (napping && !day?.block) card.append(h('p', { class: 'note' }, icon('nap', 30), icon('go', 22), icon(day ? (isDigger(t) ? 'dig' : 'pop') : 'wake', 30)));
    if (s.typeId === 1 && s.built && !napping) {
      card.append(h('div', { class: 'stack', style: { gap: '6px' } },
        h('span', { class: 'state', style: { justifySelf: 'start' } }, icon('hop', 26), 'Hop', h('span', { class: 'cost' }, icon('wind', 18), '≥' + t.moveCharge)),
        h('div', { class: 'levels', role: 'group', 'aria-label': 'Hop' }, ...REALMS.map((r) => {
          const here = realm === r;
          return h('button', { type: 'button', class: 'pill ' + (here ? 'here sun' : ''), 'aria-pressed': String(here), 'aria-label': REALM_NAME[r], onclick: () => { if (!here) rite(p, () => act.move(p, s, 'fleet', AMBIT_OF_REALM[r], 0), true, s.id); } }, icon(LEVEL_ICON[r], 28), REALM_NAME[r]);
        }))));
    }
    if (note && note.sid === s.id) card.append(h('p', { class: 'note', role: 'alert' }, icon(note.i, 32), note.w));
  }

  function veil(title: string, ic: string, ...kids: Node[]) {
    const v = h('div', { class: 'veil', onclick: (e: Event) => { if (e.target === v) v.remove(); } },
      h('section', { class: 'card stack', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, style: { position: 'relative' } },
        h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', 'data-dismiss': '', onclick: () => v.remove() }, icon('close', 40)),
        h('div', { class: 'row' }, icon(ic, 64), h('h2', { class: 'big-word' }, title)), ...kids));
    document.body.append(v);
    return v;
  }
  function hugBox(p: PlayerState, s: OwnedStruct) {
    const pals = [...p.structs.values()].filter((x) => x.id !== s.id && !x.destroyed && x.built);
    const v = veil('Hug', 'hug', h('div', { class: 'toy-row', style: { flexWrap: 'wrap' } }, ...pals.map((x) => h('button', { type: 'button', 'aria-label': toy(x.typeId).word, onclick: () => { v.remove(); rite(p, () => act.defend(p, s, x.id), true, s.id); audio.chime('hug'); } }, icon(toy(x.typeId).icon, 40), x.typeId === 1 ? h('span', { class: 'mini' }, icon('star', 22)) : null))));
  }
  function feedBox(p: PlayerState, s: OwnedStruct) {
    let n = 1;
    const max = Math.floor(Number(available(p)) / 1e6 * 1000) / 1000;
    const val = h('span', { class: 'big-word', style: { minWidth: '120px', textAlign: 'center' } }, '1');
    // what feeding it does: each star becomes juice at this toy's own rate
    const gain = h('b', null, '');
    const rate = s.type?.generatingRate || 0;
    const set = (x: number) => { n = Math.max(0.001, Math.min(max, Math.round(x * 1000) / 1000)); val.textContent = String(n); gain.textContent = '+' + short(Math.round(n * 1000 * rate)); };
    const v = veil('Feed', 'feed',
      h('div', { class: 'row center' }, h('span', { class: 'state' }, icon('star', 26), fmtStars(available(p))), h('span', { class: 'state', role: 'img', 'aria-label': 'Juice' }, icon('juice', 26), gain)),
      h('div', { class: 'row center nowrap' },
        h('button', { type: 'button', class: 'round', 'aria-label': 'Less', onclick: () => set(n >= 2 ? n - 1 : n / 2) }, icon('minus', 44)),
        h('span', { class: 'row nowrap', style: { gap: '4px' } }, icon('star', 44), val),
        h('button', { type: 'button', class: 'round', 'aria-label': 'More', onclick: () => set(n >= 1 ? n + 1 : n * 2) }, icon('plus', 44))),
      h('div', { class: 'row center' }, h('button', { type: 'button', class: 'pill big peach', disabled: max <= 0, onclick: async (e: Event) => {
        const u = BigInt(Math.round(n * 1e6)); if (u <= 0n || u > available(p)) { bubble('Stars', 'star', 'uh'); return; }
        // the vault pays; stars still on the key's own address top it up in the same tx
        const btn = e.currentTarget as HTMLButtonElement;
        btn.disabled = true;
        let msgs: Msg[];
        try { msgs = await feedMsgs(p, s.id, u); } catch (err) { btn.disabled = false; const w = oops((err as Error).message); bubble(w.w, w.i, 'uh'); return; }
        v.remove(); rite(p, () => act.infuseGenerator(p, s, msgs), false, s.id);
      } }, icon('feed', 34), 'Feed')));
    set(max <= 0 ? 0 : 1);
  }

  /* ── the peek banner (someone else's mat) ── */
  function paintPeek(p: PlayerState | null) {
    if (!watching) return;
    const next = h('div');
    el.classList.toggle('visiting',!!p);
    next.append(h('div', { class: 'panel center row peekbar' },
      h('span', { class: 'sign' }, icon('eye', 32), h('span', { class: 'w' }, p ? kidName(p) : '...'), p ? h('span', { class: 'flag', style: { minHeight: '40px' } }, h('span', { class: 'sw', style: { background: clubColor(p.guildId) } })) : null),
      p ? h('span',{class:'state',title:'Rocks'},icon('rock',24),String(p.ore)) : null,
      h('a', { class: 'pill red', href: `#/bonk/${watching}` }, icon('bonk', 28), 'Bonk'),
      h('a', { class: 'pill', href: '#/' }, icon('home', 28), 'Me')));
    morph(peek, next);
    fab.hidden = true;
  }

  function buildStrip(strip: HTMLElement, p: PlayerState | null) {
    strip.hidden = !p;
    if (!p) return;
    const shield = num(p.planet?.planetAttributes?.planetaryShield);
    const toys = [...p.structs.values()].filter((s) => !s.destroyed && s.type).sort((a, b) => (a.typeId === 1 ? -1 : b.typeId === 1 ? 1 : 0) || (a.type!.category === 'planet' ? 1 : 0) - (b.type!.category === 'planet' ? 1 : 0) || a.typeId - b.typeId);
    const tile = (s: OwnedStruct, expanded=false) => {
      const shake = shakeOf(s.id);
      const mini = p.fleet?.status==='away' && s.type?.category==='fleet' ? 'wagon' : !s.built ? 'gift' : !s.online ? (s.type && isRig(s.type) && rigDay(p, s).block === 'done' ? 'check' : 'nap') : s.hidden ? 'hide' : shake ? KIND[shake.kind][0] : null;
      return h('button', { type:'button', 'aria-pressed':String(sel===s.id), class:sel===s.id ? 'on' : '', 'data-key':s.id,
        'aria-label':toy(s.typeId).word + (mini ? ' ' + mini : ''), onclick:()=>expanded ? closeGrid(s.id) : pick(sel===s.id ? null : s.id) },
        portrait(s.typeId,44), mini ? h('span', { class:'mini' }, icon(mini,22)) : null);
    };
    if (grid.open && !toys.length) closeGrid();
    strip.append(h('div', { class:'row nowrap' },
      h('span', { class: 'state', role: 'img', 'aria-label': `Fort ${shield}`, title: 'Fort' }, icon('fort', 26), String(shield)),
      h('button', { type:'button', class:'mat-all', 'aria-haspopup':'dialog', 'aria-controls':'mat-grid', 'aria-expanded':String(grid.open),
        'aria-label':`All toys, ${toys.length}`, disabled:!toys.length, onclick:openGrid }, squares(), String(toys.length))),
      h('div', { class:'toy-row', role:'group', 'aria-label':'Toys' }, ...toys.map(s=>tile(s))));
    if (grid.open) {
      count.textContent=String(toys.length);
      keepFocus(grid, () => morph(tiles, h('div',null,...toys.map(s=>tile(s,true)))));
      if (!grid.contains(document.activeElement)) close.focus({preventScroll:true});
    }
  }
  /** Each block, the open card's progress moves on in place: the bar slides and the time ticks, and
   * nothing else on the card is rebuilt (so nothing blinks under a finger). */
  function tickCard() {
    const bar = card.querySelector<HTMLElement>('.progress[role=progressbar]');
    if (!sel || !bar) return;
    const shake = shakeOf(sel);
    if (!shake) { keepFocus(card, () => paintCard(player())); return; }
    const e = pow.eta(shake), pct = String(Math.round(e.frac * 100));
    const fill = bar.querySelector<HTMLElement>('.bar i'), time = bar.querySelector('b');
    if (fill && fill.style.width !== pct + '%') fill.style.width = pct + '%';
    if (time && time.textContent !== pow.say(shake)) time.textContent = pow.say(shake);
    if (bar.getAttribute('aria-valuenow') !== pct) bar.setAttribute('aria-valuenow', pct);
  }
  function paintProgress(p: PlayerState | null) {
    if (!p) return;
    for (const s of p.structs.values()) {
      if (s.destroyed) continue;
      const shake = shakeOf(s.id);
      if (!shake) { stage?.progress(s.id, null); continue; }
      const e = pow.eta(shake);
      stage?.progress(s.id, e.frac, shake.waits === 'juice' ? '#FF8FB1' : KIND[shake.kind][1], pow.say(shake));
    }
  }

  /** No Bear? On your own mat it comes back by itself: the Make starts on its own, and while the new
   * Bear is in its gift box a glowing Bear and a swirl of stars float down into it. */
  function bearBack(p: PlayerState) {
    if (!mine()) return;
    const bear = [...p.structs.values()].find((s) => s.typeId === 1 && !s.destroyed);
    if (bear && !bear.built && !CAME_BACK.has(bear.id)) {
      CAME_BACK.add(bear.id);
      try { sessionStorage.setItem('pippop.bearback', [...CAME_BACK].join(',')); } catch { /* fine */ }
      setTimeout(() => { if (!el.isConnected) return; stage?.comeback(bear.id); audio.chime('whoosh'); setTimeout(() => { if (left) return; audio.chime('yay'); shout('Bear!', 'bear'); }, 2600); }, 700);
    }
    const making = txq.active.some((j) => j.msgs.some((m) => m.typeUrl.endsWith('MsgStructBuildInitiate') && Number((m.value as Record<string, unknown>).structTypeId) === 1));
    if (!bear && !making && p.planetId && wallet.unlocked && !buildBlock(p, typeOf(1)) && Date.now() - autoMake > 60_000) {
      autoMake = Date.now();
      setTimeout(() => {
        const q = player();
        if (!el.isConnected || !q || [...q.structs.values()].some((s) => s.typeId === 1 && !s.destroyed)) return;
        const t = typeOf(1); if (t) rite(q, () => act.build(q, t, 'land', 0), false);
      }, 1200);
    }
  }
  let shownFor: string | null = null, hatchDone = false;
  function paint() {
    if (left) return;
    const p = player();
    if (!watching && !p && !wallet.active?.playerId && wallet.state !== 'locked') { ctx.go('#/hi'); return; }
    const changed = (p?.playerId ?? null) !== shownFor;
    const chosen = sel && p ? p.structs.get(sel) : undefined;
    if (sel && (changed || !chosen?.type || chosen.destroyed)) {
      stage?.select(null);
      sel = null;
      unfolded = false;
      note = null;
    }
    if (changed) { closeGrid(); shownFor = p?.playerId ?? null; raiders = []; raidAt = 0; }
    if (p?.planet && Date.now() - raidAt > 5000) { raidAt = Date.now(); void raidersAt(p.planet).then((r) => { if (JSON.stringify(r) !== JSON.stringify(raiders)) { raiders = r; paint(); } }); }
    keepFocus(el, () => { paintSigns(p); paintCard(p); paintStrip(p); paintPeek(p); });
    fab.hidden = !!watching || !mine() || !card.hidden;
    if (p) {
      const units = unitsOf(p,sel);
      const shield = num(p.planet?.planetAttributes?.planetaryShield);
      bearBack(p);
      stage?.sync(units, { playerId: p.playerId, ground: num(p.planet?.gridAttributes?.ore), rocks: p.ore, fort: Math.min(1, shield / 120), wagonHome: p.fleet?.status !== 'away', name: kidName(p), club: clubColor(p.guildId), empty: !p.planetId });
      paintProgress(p);
      if (!hatchDone && !watching) {
        hatchDone = true;
        let hatch = false; try { hatch = sessionStorage.getItem('pippop.hatch') === '1'; sessionStorage.removeItem('pippop.hatch'); } catch { /* none */ }
        if (hatch) setTimeout(() => { if (!left) shout('Bear!', 'bear'); }, 900);
      }
    }
  }

  // when a rite of this mat lands, the mat answers
  offs.push(txq.onSettled((j) => {
    const p = player();
    if (j.status !== 'success' || !p || j.playerId !== p.playerId) return;
    const urls = j.msgs.map((m) => m.typeUrl).join();
    const v = (j.msgs[j.msgs.length - 1]?.value || {}) as Record<string, unknown>;   // the act, after any collection
    const sid = String(v.structId || v.defenderStructId || '');
    // a day's step; the last one of a rock or a star pays out
    const paid = (type: string) => !!j.events?.some((e) => e.type === type);
    const step = () => { const d = j.events?.find((e) => e.type === 'EventProduction')?.data as { creditedStep?: number; production?: { required?: number } } | undefined; return d?.creditedStep ? `${d.creditedStep}/${d.production?.required ?? '?'}` : null; };
    if (/OreMinerComplete/.test(urls)) { stage?.rite('dig', sid); audio.chime('dig'); if (paid('EventOreMine')) shout('+1', 'rock'); else bubble(step() ?? 'Dig', 'dig', 'yay', { toy: 'digger' }); }
    if (/OreRefineryComplete/.test(urls)) {
      stage?.rite('pop', sid); audio.chime('pop');
      if (paid('EventAlphaRefine')) { setTimeout(() => audio.chime('pop'), 140); setTimeout(() => audio.chime('pop'), 300); shout('Pop!', 'star'); }
      else bubble(step() ?? 'Pop', 'pop', 'yay', { toy: 'popper' });
    }
    if (/GeneratorInfuse/.test(urls)) { stage?.rite('feed', sid); audio.chime('yay'); }
    if (/PlanetExplore/.test(urls)) { stage?.rite('find'); audio.chime('whoosh'); shout('New mat!', 'mat'); }
    if (/DefenseSet/.test(urls)) { stage?.rite('hug', sid); audio.chime('hug'); }
    if (/StructBuildComplete/.test(urls)) { stage?.rite('make', sid); audio.chime('make'); const s = p.structs.get(sid); if (s) shout(toy(s.typeId).word + '!', toy(s.typeId).icon); }
    if (/StructActivate$/.test(urls)) audio.chime('wake');
    if (/StructDeactivate$/.test(urls)) audio.chime('nap');
  }));
  offs.push(live.onTx((tx) => {
    const p = player(); if (!p) return;
    const raid = tx.events.find((e) => e.type === 'EventRaid');
    if (raid && JSON.stringify(raid.data).includes(p.planetId)) stage?.rite('grab');
  }));
  offs.push(empire.onChange(paint), wallet.onChange(paint), live.onBlock(() => { const p = player(); paintProgress(p); tickCard(); }));
  // Refresh a tile's little badge when work starts or ends, never for
  // each progress tick. The expanded sheet shares the same live list.
  let work = '';
  offs.push(pow.onChange(() => {
    const current = pow.active.map(t=>t.objectId+':'+t.kind).join(',');
    if (work===current) return;
    work = current;
    if (el.isConnected && !left) keepFocus(strip, () => paintStrip(player()));
  }));
  window.addEventListener('resize', paint);
  window.addEventListener('resize', frame);
  window.addEventListener('keydown',keys,true);
  paint();

  return {
    el, title: watching ? 'Peek' : 'Mat',
    leave: () => {
      left = true;
      if (grid.open) grid.close();
      window.removeEventListener('pointerdown',remember,true);
      window.removeEventListener('click',guard,true);
      window.removeEventListener('keydown',keys,true);
      clearTimeout(timeout);
      observer.disconnect();
      world.frameInset(0,0);
      window.removeEventListener('resize', frame);
      window.removeEventListener('resize', paint); offs.forEach((f) => f()); claims.forEach(releaseClaim); world.frame0(0); if (watching) empire.unwatch(watching); document.querySelectorAll('.veil').forEach((v) => v.remove()); },
  };
}
