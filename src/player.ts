/* Load the player controls, account and pending jobs together. Free play
 * listens to the public sky but needs none of these to open a toy. */
import { live } from './chain/live';
import { wallet } from './wallet/wallet';
import { empire } from './game/empire';
import { pow } from './pow/pow';
import { txq } from './wallet/queue';
import { resumeEnlist } from './game/enlist';
import { canRetry } from './game/actions';
import { takeClaim } from './core/claims';
import { bubble } from './core/dom';
import { audio } from './core/audio';
import { mountHud, shout } from './ui/hud';
import { mountBusyBox } from './ui/busybox';
import { kidName, oops, verbOf, toy, toyOfLedgerName } from './lore';
import type { Hud } from './session';

export { wallet, empire };
export { owned } from './realm';
export { setup } from './screens/setup';

export async function start(hud: Hud) {
  await Promise.race([wallet.restore(), new Promise((r) => setTimeout(r, 5000))]).catch(() => bubble('Key', 'key', 'uh'));
  wallet.onChange(resumeEnlist); resumeEnlist();
  void pow;
  mountHud(hud);
  mountBusyBox();
}

/* Rites that land or fail: one bubble each, wherever you are. */
const toyIn = (j: { msgs: { value: unknown }[] }) => {
  const v = (j.msgs[j.msgs.length - 1]?.value || {}) as Record<string, unknown>;
  if (v.structTypeId) return toy(Number(v.structTypeId)).icon;
  const sid = String(v.structId || v.operatingStructId || v.defenderStructId || '');
  for (const p of empire.players.values()) { const s = p.structs.get(sid); if (s) return toy(s.typeId).icon; }
  return undefined;
};
txq.onSettled((j) => {
  const url = j.msgs[j.msgs.length - 1]?.typeUrl || '';   // the act itself, after any collection of stars
  const v = verbOf(url);
  if (j.status === 'success') {
    if (/PlanetRaidComplete$/.test(url)) return; // the shout tells it
    if (j.source === 'pow' && /OreMinerComplete|OreRefineryComplete/.test(url) && document.body.dataset.room === 'mat') return; // the mat tells it
    if (/StructAttack$/.test(url) && document.body.dataset.room === 'bonk') return;
    bubble(v.w, v.i, 'yay', { toy: toyIn(j) });
    return;
  }
  if (j.status !== 'failed' || takeClaim(j.id)) return;
  if (j.source === 'pow' && (/PlanetRaidComplete$/.test(url) || j.code === 1800)) return;   // the engine keeps the proof and tries again
  const w = oops(j.error);
  bubble(w.w, w.i, 'uh', { toy: v.i, ms: 6000, action: canRetry(j) ? { label: 'Again', icon: 'roll', run: () => { if (canRetry(j)) txq.retry(j.id); } } : undefined });
});

/* Grabs and bonks out in the sky. */
const seen = new Set<string>();
const un = (d: unknown, k: string) => (d && typeof d === 'object' && k in (d as object) ? (d as Record<string, unknown>)[k] : d) as Record<string, unknown>;
let lastStruck = 0;
live.onTx((tx) => {
  const ids = new Set(wallet.playerIds());
  const planets = new Set<string>(), fleets = new Set<string>();
  for (const p of empire.players.values()) if (ids.has(p.playerId)) { if (p.planetId) planets.add(p.planetId); if (p.fleetId) fleets.add(p.fleetId); }
  for (const e of tx.events) {
    if (e.type === 'EventRaid') {
      const d = un(e.data, 'eventRaidDetail');
      const key = `${d.fleetId}|${d.planetId}|${d.status}|${tx.height}`;
      if (seen.has(key)) continue; seen.add(key);
      const theft = tx.events.find((x) => x.type === 'EventOreTheft');
      const seized = Number(d.seized_ore ?? d.seizedOre ?? (theft ? un(theft.data, 'eventOreTheftDetail').amount : 0) ?? 0) || 0;
      if (d.status === 'raidSuccessful' && fleets.has(String(d.fleetId))) {
        audio.chime('grab');
        if (seized > 0) shout('+' + seized, 'rock'); else shout('Empty', 'empty', 'uh');
      } else if (d.status === 'raidSuccessful' && planets.has(String(d.planetId))) {
        shout(seized > 0 ? '-' + seized : 'Uh oh!', seized > 0 ? 'rock' : 'grab', 'uh');
        const thief = theft ? String(un(theft.data, 'eventOreTheftDetail').thiefPlayerId || '') : '';
        const who = thief ? empire.players.get(thief) : undefined;
        bubble(who ? kidName(who) : thief ? thief.split('-')[1] : 'Grab', 'grab', 'uh', { toy: 'rock', ms: 9000 });
      }
      else if (planets.has(String(d.planetId)) && d.status === 'initiated') bubble('Raid!', 'grab', 'uh', { ms: 8000, action: { label: 'Bonk', icon: 'bonk', run: () => { location.hash = '#/bonk'; } } });
      else if (planets.has(String(d.planetId)) && d.status === 'attackerDefeated') shout('Yay!', 'bear');
    }
    if (e.type === 'EventAttack') {
      const d = un(e.data, 'eventAttackDetail') as { attackerPlayerId?: string; eventAttackShotDetail?: { targetPlayerId?: string; targetStructType?: string; targetDestroyed?: boolean | string }[] };
      const shot = (d.eventAttackShotDetail || []).find((s) => s.targetPlayerId && ids.has(s.targetPlayerId));
      if (!shot || !d.attackerPlayerId || ids.has(d.attackerPlayerId)) continue;
      // whoever was bonked is read again now, so no screen keeps showing a toy that is gone
      void empire.refresh(shot.targetPlayerId);
      const t = toyOfLedgerName(shot.targetStructType);
      const who = empire.players.get(d.attackerPlayerId);
      const name = who ? kidName(who) : d.attackerPlayerId.split('-')[1];
      const felled = shot.targetDestroyed === true || shot.targetDestroyed === 'true';
      if (felled && t === 1) { shout('Uh oh!', 'bear', 'uh'); bubble(name, 'bonk', 'uh', { toy: 'bear', ms: 10000, action: { label: 'Bonk', icon: 'bonk', run: () => { location.hash = `#/bonk/${d.attackerPlayerId}`; } } }); continue; }
      if (document.body.dataset.room === 'bonk' || Date.now() - lastStruck < 15000) continue;
      lastStruck = Date.now();
      bubble(name, felled ? 'gone' : 'bonk', 'uh', { toy: t ? toy(t).icon : undefined, ms: 8000, action: { label: 'Bonk', icon: 'bonk', run: () => { location.hash = `#/bonk/${d.attackerPlayerId}`; } } });
    }
  }
});
