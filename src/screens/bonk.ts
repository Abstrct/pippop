import { playPhoto } from '../ui/play-photo';
/* Bonk! Your wagon toys against a real kid's toys. Roll your wagon to their mat, bonk their Bear
 * until it is out of hearts, and the shake engine grabs their rocks by itself (MsgPlanetRaidComplete).
 * When someone rolls onto your mat, this is where you bonk them back. Every bonk is MsgStructAttack;
 * the odds come from the ledger's own rules (game/war.ts). */
import { h, bubble, keepFocus, morph } from '../core/dom';
import { icon } from '../ui/icons';
import { portrait } from '../ui/portrait';
import './bonk.css';
import { observeRoom, roomSpace } from '../ui/room-space';
import { shout } from '../ui/hud';
import { world } from '../world/world';
import { bonkStage, type BonkUnit } from '../world/bonk';
import { bonkBubble } from '../world/replay';
import { empire, type OwnedStruct, type PlayerState } from '../game/empire';
import { act, actionBlock } from '../game/actions';
import { wallet } from '../wallet/wallet';
import { txq, type TxJob } from '../wallet/queue';
import { claimJob, releaseClaim } from '../core/claims';
import { live } from '../chain/live';
import { pow } from '../pow/pow';
import { typeOf, type Ambit } from '../data/catalogue';
import { audio } from '../core/audio';
import { REALM_OF_AMBIT, kidName, oops, toy } from '../lore';
import { luckyKid, raidersAt, realmOf, skyFull } from '../realm';
import { alive, forecast, isWyrm, moves, reach, readBlow, wardKeeper, wisest, wyrmOf, type Blow, type Move } from '../game/war';
import type { Ctx, Screen } from './types';

const LEVEL_ICON: Record<string, string> = { space: 'moon', air: 'cloud', land: 'grass', water: 'tub' };
// the verdict always wears one of four faces, so it can be learned
const FACE: Record<string, [string, string]> = { good: ['check', 'Yes'], fair: ['check', 'Ok'], risky: ['oops', 'Eek'], deadly: ['no', 'No'], futile: ['no', 'No'] };

export function bonk(ctx: Ctx): Screen {
  const stage = world.renderer ? bonkStage({ pick: (id) => { if (!id) return; if (id === 'die') { void lucky(); return; } const p = me(); if (p?.structs.has(id)) chooseA(id); else chooseT(id); } }) : null;
  world.use(stage);
  const bar = h('div', { class: 'war', role: 'group', 'aria-label': 'Steps' });
  const side = h('section', { class: 'teams', 'aria-label': 'Toys' });
  const strike = h('section', { class: 'card panel center strike', 'aria-label': 'Bonk' });
  // the live sections; each paint builds a fresh copy and morphs these to match, so only what changed changes
  const barBox = bar, sideBox = side, strikeBox = strike;
  const opening = h('div', { class:'rug-window', 'aria-hidden':true });
  const el = h('div', { class:'arena-room' }, bar, opening, side, strike);

  let target: string | null = ctx.param || null;
  let atk: string | null = null, mark: string | null = null, chose = false;
  let won = false, grabbed = 0;
  let say: { w: string; i: string } | null = null;
  const watched = new Set<string>();
  const claims = new Set<string>();
  const offs: (() => unknown)[] = [];

  const me = () => empire.commander;
  const foe = (): PlayerState | null => (target ? empire.players.get(target) ?? null : null);
  const abroad = () => { const p = me(), f = foe(); return !!(p && f && p.fleet?.status === 'away' && p.fleet.locationId === f.planetId); };
  const defending = () => { const p = me(), f = foe(); return !!(p && f && f.fleet?.status === 'away' && f.fleet.locationId === p.planetId && p.fleet?.status !== 'away'); };
  const inFight = () => abroad() || defending();
  const ours = (p: PlayerState | null) => (p ? [...p.structs.values()].filter((s) => alive(s) && s.type!.category === 'fleet') : []);
  function theirs(f: PlayerState | null) {
    if (!f) return [];
    if (defending()) return [...f.structs.values()].filter((s) => alive(s) && s.type!.category === 'fleet');
    const home = f.fleet?.status !== 'away';
    return [...f.structs.values()].filter((s) => alive(s) && (s.type!.category === 'planet' || home));
  }
  const wardOpen = () => abroad() && !wardKeeper(foe());
  const allMoves = (): Move[] => moves(ours(me()), theirs(foe()), me(), foe());

  let looked = 0;
  async function findTarget() {
    const p = me();
    if (!target && p?.fleet?.status === 'away' && p.target) target = p.target.Planet.owner;
    if (!target && p?.planet && Date.now() - looked > 5000) {
      looked = Date.now();
      const r = await raidersAt(p.planet).catch(() => []);
      if (r.length && !target) { target = r[0].owner; paint(); return; }
    }
    if (target && !watched.has(target) && !wallet.byPlayer(target)) { watched.add(target); empire.watch(target); }
  }

  function settle() {
    const p = me(), f = foe();
    const a = p?.structs.get(atk || ''), t = f?.structs.get(mark || '');
    if (atk && (!a || !alive(a))) { atk = null; chose = false; }
    if (mark && (!t || !alive(t) || !theirs(f).some((s) => s.id === mark))) { mark = null; chose = false; }
    if (!chose || !atk || !mark) {
      const list = allMoves();
      const best = wisest(wardOpen() ? list.filter((m) => m.t.type?.category === 'fleet') : list);
      if (best) { atk = best.a.id; mark = best.t.id; return; }
      const ow = wyrmOf(p), tw = wyrmOf(f);
      if (!atk && ow && alive(ow)) atk = ow.id;
      if (!mark && tw && alive(tw) && theirs(f).some((s) => s.id === tw.id)) mark = tw.id;
      else if (!mark) mark = theirs(f)[0]?.id || null;
    }
  }
  function chooseA(id: string) { atk = id; chose = true; say = null; const a = me()?.structs.get(id), t = foe()?.structs.get(mark || ''); if (a && (!t || !reach(a, t).weapon)) { const m = allMoves().find((x) => x.a.id === id); if (m) mark = m.t.id; } audio.chime('squeak'); paint(); }
  function chooseT(id: string) { mark = id; chose = true; say = null; const list = allMoves().filter((m) => m.t.id === id); if (list[0] && !list.some((m) => m.a.id === atk)) atk = list[0].a.id; audio.chime('squeak'); paint(); }

  const pending = (): TxJob | undefined => { const p = me(); return p ? txq.active.find((j) => j.playerId === p.playerId && j.msgs.some((m) => /MsgStructAttack$/.test(m.typeUrl))) : undefined; };
  function guard(p: PlayerState): boolean {
    if (!wallet.unlocked) { say = { w: 'Key', i: 'key' }; paint(); return false; }
    const b = actionBlock(p); if (b) { say = oops(b); paint(); return false; }
    return true;
  }
  function rollThere() {
    const p = me(), f = foe(); if (!p || !f || !guard(p)) return;
    if (skyFull(f.planet, p)) { say = { w: 'Full', i: 'full' }; paint(); return; }
    const b = wyrmOf(p);
    if (!b || !alive(b)) { say = { w: 'Bear', i: 'bear' }; paint(); return; }
    if (!b.online) { say = { w: 'Nap', i: 'nap' }; paint(); return; }
    try { act.fleetMove(p, f.planetId); audio.chime('whoosh'); bubble('Roll', 'roll', 'yay', { toy: 'wagon' }); } catch (e) { say = oops((e as Error).message); paint(); }
  }
  function goHome() { const p = me(); if (!p) return; try { act.fleetMove(p, p.planetId); audio.chime('whoosh'); } catch (e) { say = oops((e as Error).message); paint(); } }
  function hop(a: OwnedStruct, to: Ambit) { const p = me(); if (!p || !guard(p)) return; try { act.move(p, a, 'fleet', to, 0); audio.chime('boing'); } catch (e) { say = oops((e as Error).message); paint(); } }
  function hit() {
    const p = me(), f = foe();
    const a = p?.structs.get(atk || ''), t = f?.structs.get(mark || '');
    if (!p || !a || !t || !guard(p)) return;
    if (!a.online) { say = { w: 'Nap', i: 'nap' }; paint(); return; }
    const r = reach(a, t);
    if (!r.weapon) { if (r.soar) hop(a, r.soar); else { say = { w: 'Far', i: 'far' }; paint(); } return; }
    const job0 = pending();
    if (job0 && ['queued', 'waiting'].includes(job0.status)) { txq.cancel(job0.id); paint(); return; }
    say = null;
    try {
      const job = act.attack(p, a, [t.id], r.weapon);
      claimJob(job.id); claims.add(job.id);
      audio.chime('tap');
      const off = txq.onSettled((j) => {
        if (j.id !== job.id) return;
        off(); claims.delete(j.id);
        if (j.status === 'success') hear(j.events || [], j.hash || j.id, j.height);
        else if (j.status === 'failed') { say = oops(j.error); paint(); }
      });
      offs.push(off);
      chose = true; paint();
    } catch (e) { say = oops((e as Error).message); paint(); }
  }

  /* ── every blow, shown ── */
  const told = new Set<string>();
  function applyBlow(bw: Blow, height?: number) {
    const find = (id: string) => { for (const pl of empire.players.values()) { const st = pl.structs.get(id); if (st) return st; } return null; };
    const set = (id: string | undefined, hp: number | undefined, felled: boolean) => { const s = id ? find(id) : null; if (!s) return; if (hp != null && Number.isFinite(hp)) s.health = hp; if (felled) { s.health = 0; s.destroyed = true; } };
    for (const sh of bw.shots) { set(sh.targetId, sh.targetHpAfter, sh.targetFelled); if (sh.blockerId) set(sh.blockerId, sh.blockerHpAfter, sh.blockerFelled); }
    set(bw.attackerId, bw.attackerHpAfter, bw.attackerFelled);
    const owner = bw.attackerOwner ? empire.players.get(bw.attackerOwner) : null;
    if (owner && height && height > owner.lastAction) owner.lastAction = height;
  }
  function hear(events: { type: string; data: unknown }[], key: string, height?: number) {
    events.forEach((e, i) => {
      if (e.type !== 'EventAttack') return;
      const bw = readBlow(e.data, `${key}:${i}`, (id) => typeOf(id));
      if (!bw) return;
      const sig = `${height || key}:${bw.attackerId}>${bw.shots.map((s) => `${s.targetId}:${s.targetHpAfter}:${s.evaded}:${s.damage}`).join(',')}:${bw.attackerHpAfter}`;
      if (told.has(sig)) return;
      const p = me(), f = foe();
      const party = new Set([p?.playerId, f?.playerId].filter(Boolean) as string[]);
      if (!party.has(bw.attackerOwner) && !bw.shots.some((s) => party.has(s.targetOwner))) return;
      told.add(sig);
      if (told.size > 96) told.delete(told.values().next().value!);
      const mine = !!p && bw.attackerOwner === p.playerId;
      const sh = bw.shots[0];
      applyBlow(bw, height);
      if (!sh) return;
      const onId = sh.blockerId || sh.targetId;
      // the same bonk again, up close, in a bubble
      bonkBubble.play({ a: bw.attackerType, b: sh.targetType, g: sh.blockerId ? sh.blockerType : undefined, mine, miss: sh.evaded,
        dmg: sh.damage, felled: sh.blockerId ? sh.blockerFelled : sh.targetFelled, backs: [...sh.counters.filter((c) => c.dmg > 0).map((c) => ({ type: c.type, dmg: c.dmg })), ...(sh.back ? [{ type: sh.targetType, dmg: sh.back }] : [])], aFelled: bw.attackerFelled });
      // the bonk, a hugging pal jumping in to take it, then every bonk back: defenders' counters and
      // the target's own, each a ball of its own; knock-outs wait until the last one has landed
      const departing: string[] = [];
      if (sh.targetFelled) departing.push(sh.targetId);
      if (sh.blockerFelled && sh.blockerId) departing.push(sh.blockerId);
      if (bw.attackerFelled) departing.push(bw.attackerId);
      if (stage) stage.strike(bw.attackerId, sh.targetId, { miss: sh.evaded, mine, departing, blocker: sh.blockerId, done: () => {
        if (!el.isConnected) return;
        if (sh.evaded) { stage.pop(sh.targetId, 'Boing!', 'miss'); audio.chime('boing'); }
        else if (sh.blockerId) { stage.pop(sh.blockerId, sh.damage ? `-${sh.damage}` : 'Hug!', 'guard'); audio.chime('hug'); }
        else { stage.pop(onId, sh.damage ? `-${sh.damage}` : 'Bonk!', 'hit'); audio.chime('bonk'); }
        const backs = [...sh.counters.filter((c) => c.dmg > 0).map((c) => ({ by: c.by, dmg: c.dmg })), ...(sh.back ? [{ by: sh.targetId, dmg: sh.back }] : [])];
        backs.forEach((c, i) => setTimeout(() => {
          if (!el.isConnected) return;
          stage.counter(c.by, bw.attackerId, () => { stage.pop(bw.attackerId, `-${c.dmg}`, 'hit'); audio.chime('bonk'); });
        }, 420 + i * 380));
        const settled = 420 + backs.length * 380 + (backs.length ? 450 : 0);
        const gone = (id: string, extra = 0) => setTimeout(() => { if (!el.isConnected) return; stage.pop(id, 'Poof!', 'fell'); stage.fell(id); audio.chime('pop'); }, 500 + extra);
        if (sh.targetFelled) gone(sh.targetId);
        if (sh.blockerFelled && sh.blockerId) gone(sh.blockerId, 350);
        if (bw.attackerFelled) gone(bw.attackerId, settled);
        if (sh.targetFelled && isWyrm(empire.ownerOf(sh.targetId)?.structs.get(sh.targetId))) setTimeout(() => { if (el.isConnected) shout(mine ? 'Bonk!' : 'Uh oh!', 'bear', mine ? 'yay' : 'uh'); }, 900);
      } });
      if (!mine) bubble('Bonk', 'bonk', 'uh', { toy: toy(bw.attackerType).icon });
      // our Bear is out of hearts: this round is over, home to the mat (where it comes back)
      const bearOut = !!p && ((sh.targetFelled && sh.targetType === 1 && sh.targetOwner === p.playerId) || (sh.blockerFelled && sh.blockerType === 1 && sh.targetOwner === p.playerId) || (bw.attackerFelled && bw.attackerType === 1 && mine));
      if (bearOut) setTimeout(() => { if (el.isConnected) ctx.go('#/'); }, 4200);
    });
    paint();
  }
  offs.push(live.onTx((tx) => { if (tx.events.some((e) => e.type === 'EventAttack')) hear(tx.events, tx.hash || String(tx.height), tx.height); }));
  offs.push(live.onTx((tx) => {
    const r = tx.events.find((e) => e.type === 'EventRaid'); if (!r) return;
    const d = (r.data && typeof r.data === 'object' && 'eventRaidDetail' in (r.data as object) ? (r.data as Record<string, unknown>).eventRaidDetail : r.data) as Record<string, string>;
    const p = me(), f = foe();
    if (d?.status === 'raidSuccessful' && p && d.fleetId === p.fleetId && f && d.planetId === f.planetId) {
      const th = tx.events.find((x) => x.type === 'EventOreTheft');
      const td = (th && th.data && typeof th.data === 'object' && 'eventOreTheftDetail' in (th.data as object) ? (th.data as Record<string, unknown>).eventOreTheftDetail : th?.data) as Record<string, unknown> | undefined;
      grabbed = Number(d.seized_ore ?? d.seizedOre ?? td?.amount ?? 0) || 0;
      won = true; paint();
    }
  }));

  /* ── paint ── */
  let sceneSig = '', popUp = false;
  const unit = (s: OwnedStruct): BonkUnit => ({ id: s.id, type: s.typeId, realm: realmOf(s), mat: s.type!.category === 'planet', health: s.health, max: s.type!.maxHealth, sleep: s.built && !s.online, hidden: s.hidden });
  function paintScene() {
    const p = me(), f = foe();
    const a = ours(p).map(unit), b = theirs(f).map(unit);
    const names = { oursName: p ? kidName(p) : undefined, theirsName: f ? kidName(f) : undefined };
    const sig = JSON.stringify([a,b,names]);
    if (sig !== sceneSig) {
      sceneSig = sig;
      stage?.set(a, b, names);
      popUp = stage ? !!stage.sweep : !p && !f;
      el.classList.toggle('match', !popUp);
      el.classList.toggle('pop-up', popUp);
      el.classList.toggle('solo', !f || !p);
    }
    stage?.mark('a', atk); stage?.mark('t', mark);
  }
  function paintBar() { const t = h('div'); buildBar(t); morph(barBox, t); barBox.hidden = t.hidden; }
  function buildBar(bar: HTMLElement) {
    const f = foe();
    const theirBear = wyrmOf(f);
    const bearDown = !theirBear || !alive(theirBear) || !wardKeeper(f);
    const steps: [string, string, boolean, boolean][] = defending()
      ? [['bonk', 'Bonk', true, false], ['bear', 'Bear', !!theirBear && !alive(theirBear), !!theirBear && alive(theirBear)]]
      : [['roll', 'Roll', abroad(), !abroad()], ['bear', 'Bear', abroad() && bearDown, abroad() && !bearDown], ['grab', 'Grab', won, abroad() && bearDown && !won]];
    if (won) for (const st of steps) { st[2] = true; st[3] = false; }
    steps.forEach(([ic, w, done, now], i) => { if (i) bar.append(h('span', { class: 'arrow', 'aria-hidden': 'true' }, '›')); bar.append(h('span', { class: 'st ' + (done ? 'done' : now ? 'now' : '') }, icon(done ? 'check' : ic, 32), w)); });
    // their fort: how hard their mat is to grab from
    const fort = Number(f?.planet?.planetAttributes?.planetaryShield || 0);
    if (f && fort) bar.append(h('span', { class: 'st done', role: 'img', 'aria-label': `Fort ${fort}`, title: 'Fort' }, icon('fort', 30), String(fort)));
    bar.hidden = !f;
  }
  let lineup = '', centreTeams = true;
  // Keep both rows reachable even when twenty-two toys are sharing a
  // phone. Only scroll to a new choice, never on a routine refresh.
  function paintSide() {
    const next = [sceneSig,atk,mark].join(':');
    if (lineup === next) return;
    lineup = next;
    const p = me(), f = foe(), tray = h('div');
    const row = (title: string, team: string, list: OwnedStruct[], pick: (id: string) => void, on: string | null) => {
      if (!list.length) return;
      const chosen = list.find(s=>s.id===on);
      const hearts = chosen && h('span', {class:'hearts', role:'img','aria-label':chosen.health+' of '+chosen.type!.maxHealth},
        ...Array.from({ length:chosen.type!.maxHealth }, (_, i) => icon(i < chosen.health ? 'heart' : 'heart0', 18)));
      tray.append(h('div', { class: 'squad '+team, role:'group', 'aria-label':title },
        h('h3', {class:'leader'},
          chosen ? portrait(chosen.typeId,58) : null, h('span', {class:'team-label'},h('span',null,title),hearts || null)),
        h('div', { class: 'toy-row' }, ...list.map((s) => h('button', {
            type: 'button', 'aria-label': toy(s.typeId).word + ' ' + s.health + ' of ' + s.type!.maxHealth,
            'data-key':s.id, 'aria-pressed':String(on===s.id),
            class: (on === s.id ? 'on' : '') + (s.online ? '' : ' off'), onclick: () => pick(s.id)
          }, portrait(s.typeId, 44), h('span', { class:'mini' }, icon(LEVEL_ICON[s.ambit] || 'grass', 22)))))));
    };
    if (p) row(kidName(p), 'ours', ours(p), chooseA, atk);
    if (f) row(kidName(f), 'theirs', theirs(f), chooseT, mark);
    const was = [sideBox.querySelector('.ours .on'),sideBox.querySelector('.theirs .on')];
    morph(sideBox,tray);
    for (const e of sideBox.querySelectorAll('.on')) {
      if (!was.includes(e)) e.scrollIntoView({block:'nearest',inline:'center'});
    }
  }
  /** The dice: somebody at random to bonk (see luckyKid), then their bonk page. */
  let dicing = false;
  async function lucky() {
    const p = me();
    if (!p || dicing) return;
    dicing = true; stage?.roll(); paintStrike(); audio.chime('shake');
    const t0 = Date.now();
    try {
      const id = await luckyKid(p);
      await new Promise((r) => setTimeout(r, Math.max(0, 900 - (Date.now() - t0))));   // let the dice tumble a moment
      if (!el.isConnected) return;
      if (!id) { bubble('Empty', 'empty', 'uh'); return; }
      audio.chime('boing');
      ctx.go(`#/bonk/${id}`);
    } catch { if (el.isConnected) bubble('Slow', 'slow', 'uh', { action: { label: 'Again', icon: 'dice', run: () => void lucky() } }); }
    finally { dicing = false; if (el.isConnected) paintStrike(); }
  }
  function paintStrike() { const t = h('div'); buildStrike(t); morph(strikeBox, t); }
  function buildStrike(strike: HTMLElement) {
    const p = me(), f = foe();
    if (!p) { strike.append(h('a', { class: 'pill huge red', href: '#/play/39', 'aria-label':'Play Bonk machine' }, playPhoto(39), 'Play')); return; }
    if (!f) {
      // nobody yet: go pick somebody in the Sky, or roll the dice for anybody
      strike.append(h('div', { class: 'row center' }, icon('bonk', 56), h('span', { class: 'big-word' }, '?')),
        h('div', { class: 'row center nowrap' },
          h('a', { class: 'pill huge blue', href: '#/sky' }, icon('sky', 44), 'Sky'),
          h('button', { type: 'button', class: 'pill huge peach dice-btn' + (dicing ? ' rolling' : ' wiggle'), disabled: dicing, 'aria-label': 'Dice', onclick: lucky }, icon('dice', 44), 'Dice')));
      if (target) strike.prepend(h('span', { class: 'state' }, h('span', { class: 'spin' }, icon('tick', 26)), '...'));
      return;
    }
    if (won) {
      strike.append(h('div', { class: 'row center' }, icon('grab', 64), icon(grabbed ? 'rock' : 'empty', 56), h('span', { class: 'big-word' }, grabbed ? '+' + grabbed : 'Empty')),
        h('button', { type: 'button', class: 'pill huge sun', onclick: goHome }, icon('wagon-home', 44), 'Home'));
      return;
    }
    const odds = h('div', { class: 'odds' });
    const btns = h('div', { class: 'row center moves' });
    strike.append(odds, btns);
    if (!inFight()) {
      const away = p.fleet?.status === 'away';
      if (away) odds.append(h('span', { class: 'odd' }, icon('wagon', 32), 'Away'));
      btns.append(h('button', { type: 'button', class: 'pill huge blue bonk-btn', onclick: rollThere }, icon('roll', 48), 'Roll'));
      if (away) btns.append(h('button', { type: 'button', class: 'pill big sun', 'aria-label':'Home', onclick: goHome }, icon('wagon-home', 34), 'Home'));
    } else {
      const a = p.structs.get(atk || ''), t = f.structs.get(mark || '');
      const r = a && t ? reach(a, t) : null;
      const fc = a && t && r?.weapon ? forecast(a, t, r.weapon, f) : null;
      if (a && t) odds.append(h('span', { class: 'odd pair', 'aria-label': toy(a.typeId).word+' to '+toy(t.typeId).word }, portrait(a.typeId,34), h('span', { class: 'arrow' }, '›'), portrait(t.typeId,34)));
      if (fc) {
        const dots = (k: number, risk = false) => h('span', { class: 'dots' + (risk ? ' risk' : '') }, ...Array.from({ length: 5 }, (_, i) => h('i', { class: i < Math.round(k * 5) ? 'on' : '' })));
        const [fi, fw] = FACE[fc.verdict.tone];
        odds.append(...[
          h('span', { class: 'odd', title: 'Hit', 'aria-label': `Hit ${Math.round(fc.land * 100)}` }, icon('bonk', 30), dots(fc.land)),
          h('span', { class: 'odd', title: 'Them', 'aria-label': `${toy((fc.guard || t!).typeId).word} -${fc.dmg.max}` }, icon(toy((fc.guard || t!).typeId).icon, 30), icon('heart', 22), fc.dmg.max ? `-${fc.dmg.min === fc.dmg.max ? fc.dmg.max : fc.dmg.min + '-' + fc.dmg.max}` : '0'),
          fc.guard ? h('span', { class: 'odd', title: 'Hug' }, icon('hug', 30), icon(toy(fc.guard.typeId).icon, 30)) : null,
          fc.fell > 0 ? h('span', { class: 'odd', title: 'Poof' }, icon('gone', 30), dots(fc.fell)) : null,
          fc.backMax ? h('span', { class: 'odd', title: 'Me', 'aria-label': `${toy(a!.typeId).word} -${fc.backMax}` }, icon(toy(a!.typeId).icon, 30), icon('heart', 22), `-${fc.backMax}`) : null,
          fc.lost > 0 ? h('span', { class: 'odd', title: 'Risk' }, icon(toy(a!.typeId).icon, 30), dots(fc.lost, true)) : null,
          h('span', { class: `odd face-${fc.verdict.tone}` }, icon(fi, 30), fw)].filter((x): x is HTMLSpanElement => !!x));
      } else if (r?.soar) odds.append(h('span', { class: 'odd' }, icon('hop', 30), icon(LEVEL_ICON[r.soar], 30)));
      else if (a && t) odds.append(h('span', { class: 'odd' }, icon('far', 30), 'Far'));
      if (wardOpen()) {
        const task = pow.active.find((x) => x.kind === 'raid' && x.playerId === p.playerId);
        odds.prepend(h('span', { class: 'odd face-good' }, h('span', { class: 'spin' }, icon('shake', 30)), icon('grab', 30), task ? pow.say(task) : '…'));
      }
      const job = pending();
      const cost = fc?.arm.charge ?? 0;
      const label = job ? (['queued', 'waiting'].includes(job.status) ? 'Stop' : '...') : r && !r.weapon && r.soar ? 'Hop' : 'Bonk!';
      btns.append(h('button', { type: 'button', class: 'pill huge red bonk-btn', disabled: !a || !t || job?.status === 'pending' || job?.status === 'signing', onclick: hit },
        icon(label === 'Hop' ? 'hop' : label === 'Stop' ? 'no' : 'bonk', 48), label, cost && !job ? h('span', { class: 'cost' }, icon('wind', 18), '≥' + cost) : null));
      if (abroad()) btns.append(h('button', { type: 'button', class: 'pill big sun', 'aria-label':'Home', onclick: goHome }, icon('wagon-home', 34)));
      if (a && cost > empire.charge(p)) odds.prepend(h('span', { class:'odd charge' }, icon('wind', 26), `${empire.charge(p)}/${cost}`));
    }
    if (say) strike.append(h('p', { class: 'note', role: 'alert' }, icon(say.i, 32), say.w));
  }
  function paint() {
    void findTarget();
    settle();
    paintScene();
    keepFocus(el, () => { paintBar(); paintSide(); paintStrike(); });
    if (!framing) framing = requestAnimationFrame(() => {
      framing = 0;
      frameArena();
    });
  }
  /** The arena sits in the space the step bar, the side list and the Bonk panel leave open, so the
   * bonking is always in view. */
  function orient() { centreTeams = true; frameArena(); }
  function frameArena() {
    if (!el.isConnected) return;
    const {above,below,right} = roomSpace(el,11);
    if (popUp) {
      const aside = matchMedia('(orientation: landscape) and (max-height: 620px)').matches;
      const play = strikeBox.getBoundingClientRect();
      const left = aside ? play.right + 10 : 0;
      world.frameInset(above - 4,aside ? below : innerHeight - play.top + 6);
      world.frame0((right - left) / 2);
      if (stage) stage.view.fitWidth = (right ? 17.8 : 16) * innerWidth / Math.max(1,innerWidth - left - right);
      return;
    }
    const r = opening.getBoundingClientRect();
    // The front lip projects below the centre of a wide, shallow rug.
    const lip = r.width > r.height * 1.35 ? r.height * .11 : 0;
    world.frameInset(r.top,innerHeight-r.bottom + lip);
    world.frame0(Math.round((innerWidth-r.left-r.right)/2));
    stage?.fit(r.width, !sideBox.querySelector<HTMLElement>('h3')?.offsetWidth);
    bonkBubble.frame(r);
    if (centreTeams) {
      centreTeams = false;
      for (const e of sideBox.querySelectorAll('.on')) e.scrollIntoView({block:'center',inline:'center'});
    }
  }
  const resize = observeRoom(frameArena, opening, bar, strike);
  offs.push(() => resize.disconnect());
  const playKey = (e:KeyboardEvent) => {
    if(!stage?.sweep || !world.ok || e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.veil')) return;
    if(e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches('input,textarea,select'))) return;
    if(/^[123]$/.test(e.key)) stage.sweep(String(Number(e.key)-1));
  };
  window.addEventListener('keydown',playKey);
  offs.push(()=>window.removeEventListener('keydown',playKey));
  window.addEventListener('resize', orient);
  offs.push(() => window.removeEventListener('resize', orient), () => { world.frameInset(0, 0); world.frame0(0); });
  let soon = 0, framing = 0;
  offs.push(empire.onChange(paint), wallet.onChange(paint), live.onBlock(paint), txq.onChange(() => paintStrikeSoon()));
  function paintStrikeSoon() { if (soon) return; soon = requestAnimationFrame(() => { soon = 0; keepFocus(el, paintStrike); frameArena(); }); }
  paint();
  void REALM_OF_AMBIT;
  return {
    el, title: 'Bonk',
    leave: () => { cancelAnimationFrame(soon); cancelAnimationFrame(framing); bonkBubble.stop(); offs.forEach((f) => f()); claims.forEach(releaseClaim); for (const w of watched) empire.unwatch(w); },
  };
}
