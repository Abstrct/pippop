/* The Sky: every pet's mat hangs from a crib mobile. Find and Dice only look. Roll is a
 * separate, deliberate button on the pet's card. */
import './sky.css';
import { observeRoom, roomSpace } from '../ui/room-space';
import { h, bubble, keepFocus, morph } from '../core/dom';
import { icon } from '../ui/icons';
import { playPhoto } from '../ui/play-photo';
import { world } from '../world/world';
import { petAt } from '../world/charms';
import { reducedMotion } from '../world/kit';
import { SKY_CAP, skyStage } from '../world/sky';
import { glanceFromGuild, kids as readKids, kidsFromGuild, sight, skyFull, type Glance, type Kid, type Sight } from '../realm';
import { guilds, type GuildEntry } from '../guild/directory';
import { empire } from '../game/empire';
import { act } from '../game/actions';
import { wallet } from '../wallet/wallet';
import { live } from '../chain/live';
import { audio } from '../core/audio';
import { clubColor, clubName, kidName, oops } from '../lore';
import { alive, wyrmOf } from '../game/war';
import type { Ctx, Screen } from './types';

// Only a species ever goes into a toy link. Keep one return position
// in this tab, so a guest can get back even after a roster reorder.
let lastPet:{id:string; coat:number}|undefined;

export function sky(ctx: Ctx): Screen {
  const guest = !wallet.active?.playerId && wallet.state !== 'locked';
  const stage = world.renderer ? skyStage({ pick: (i) => choose(i), turn }, guest) : null;
  world.use(stage);
  const returning=guest && ctx.from?.startsWith('#/play/') ? lastPet : undefined;
  lastPet=undefined;
  function mobile(coat?:number) {
    const species=coat===undefined ? undefined : petAt(coat);
    const kind=species==='bear'?'cub':species;
    return h('a', { class: 'pill red sky-play', href: '#/play/'+(kind?'mobile-'+kind:37),
      'aria-label':kind?'Play Sky mobile with '+kind:'Play Sky mobile' }, playPhoto(37), 'Play');
  }
  // Keep the local mobile playable while the guest waits for pets, including during a retry.
  const play = guest ? mobile() : null;
  const find = h('button', { type: 'button', class: 'pill sky-find', 'aria-label': 'Find', 'aria-controls': 'sky-clubs', 'aria-expanded': 'false', onclick: () => openSearch(!!left.hidden) }, icon('find', 36), h('span', null, 'Find'));
  const dice = h('button', { type: 'button', class: 'pill sun sky-dice', 'aria-label': 'Dice', title: 'Dice', onclick: lucky }, icon('dice', 46));
  const prev = h('button', { type: 'button', class: 'round turn-prev sky-prev', 'aria-label': 'Previous pets', hidden: true, onclick: () => turn(-1) });
  const next = h('button', { type: 'button', class: 'round turn-next sky-next', 'aria-label': 'Next pets', hidden: true, onclick: () => turn(1) });
  const scale = h('button', { type: 'button', class: 'round sky-scale', 'aria-label': 'Whole sky', 'aria-pressed': 'false', hidden: true,
    onclick: () => {
      whole = !whole;
      if (sel != null) choose(null);
      else { audio.chime('boop'); frame(); }
    } }, icon('sky', 38));
  const status = h('div', { class: 'row center nowrap', role: 'status' });
  const tools = h('div', { class: 'panel row center nowrap sky-tools' }, prev, find, scale, dice, play, status, next);
  const filters = h('div', { class: 'chips' });
  const results = h('div', { class: 'chips sky-results' });
  const search = h('input', { id: 'kid-find', type: 'search', 'aria-label': 'Name', placeholder: 'Name', autocomplete: 'off', enterKeyHint: 'search',
    oninput: () => apply(), onkeydown: (e: KeyboardEvent) => { if (!e.isComposing && e.key === 'Enter' && shown.length) { e.preventDefault(); choose(0, true); } } });
  const left = h('section', { id: 'sky-clubs', class: 'card panel left stack sky-search', 'aria-label': 'Clubs', hidden: true },
    h('div', { class: 'row nowrap' }, h('div', { class: 'field' }, search),
      h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', onclick: () => openSearch(false) }, icon('close', 34))), results, filters);
  const card = h('section', { class: 'card panel right toy-card sky-pet', 'aria-label': 'Pet', hidden: true });
  const el = h('div', { class: 'sky-room' }, tools, left, card);

  let all: Kid[] = [], shown: Kid[] = [], page = 0;
  let whole = false, start = 0, per = 9;
  const coats = new Map<string, number>();
  let clubs: Map<string, GuildEntry> | null = null;
  let seen = new Map<string, Sight>();
  let club: string | null = null, rich = false, sel: number | null = null;
  let scouted: string | null = null, scoutTimer = 0;
  const glances = new Map<string, { at: number; data: Glance | null }>();
  let offClock: (() => void) | undefined;
  let viaGuild = false, leftRoom = false;
  const myId = () => wallet.active?.playerId;
  const clubLabel = (gid: string) => clubs ? clubName(gid, clubs.get(gid)?.meta?.name) : '…';
  const clubDot = (gid: string) => h('span', { class: 'sw', style: { background: clubColor(gid) } });

  function openSearch(show: boolean) {
    if (show && sel != null) choose(null);
    left.hidden = !show;
    find.setAttribute('aria-expanded', String(show));
    if (show) {
      left.scrollTop = 0;
      // Opening the clubs with a finger shouldn't summon the phone keyboard.
      if (matchMedia('(pointer: fine)').matches || find.matches(':focus-visible')) search.focus();
    } else find.focus({ preventScroll: true });
    frame();
  }

  function apply(at = 0, retainPlace = false) {
    const q = search.value.trim().toLowerCase();
    const me = myId(), previous = sel == null ? null : shown[sel]?.id;
    const matches = all.filter((k) => (!club || k.guildId === club) &&
      (!rich || (seen.get(k.id)?.ore ?? 0) > 0 || k.id === me) &&
      (!q || (k.name || '').toLowerCase().includes(q) || k.id.endsWith(q)));
    // A busy club may have more pets than fit on the mobile. Every page is searchable.
    const pages = Math.ceil(matches.length / SKY_CAP);
    page = Math.max(0, Math.min(pages - 1, at));
    shown = matches.slice(page * SKY_CAP, (page + 1) * SKY_CAP);
    stage?.set(shown.map((k) => {
      const sight = seen.get(k.id);
      return {
        id: k.id, color: clubColor(k.guildId), coat: coats.get(k.id)!, name: kidName(k), me: k.id === me,
        rich: k.id !== me && (sight?.ore ?? 0) > 0,
        sleepy: k.id !== me && !!sight?.lastAction && live.height - sight.lastAction > 600,
      };
    }));
    const keep = previous ? shown.findIndex((k) => k.id === previous) : -1;
    if (previous && keep < 0) stopScouting();
    sel = keep < 0 ? null : keep;
    start = sel ?? (retainPlace && start < shown.length ? start : 0);
    stage?.select(sel);
    paintCard();
    find.classList.toggle('active', !!(q || club || rich || page));
    dice.hidden = !shown.length;
    status.hidden = !!shown.length;
    if (!shown.length) status.replaceChildren(icon('empty', 30), h('button', { type: 'button', class: 'pill sun', onclick: reset }, 'All'));
    keepFocus(results, () => {
      results.replaceChildren();
      if (q) for (const [i, k] of shown.slice(0, 3).entries()) {
        results.append(h('button', { type: 'button', class: 'flag', onclick: () => choose(i, true) }, clubDot(k.guildId), kidName(k)));
      }
      if (pages > 1) results.append(h('div', { class: 'row center nowrap' },
        h('button', { type: 'button', class: 'round turn-prev', 'aria-label': 'Back', onclick: () => apply((page + pages - 1) % pages) }),
        h('b', null, `${page + 1} / ${pages}`),
        h('button', { type: 'button', class: 'round turn-next', 'aria-label': 'Next', onclick: () => apply((page + 1) % pages) })));
      results.hidden = !results.childElementCount;
    });
    paintFilters();
    frame();
  }
  function reset() {
    search.value = ''; club = null; rich = false;
    apply();
    if (left.hidden) dice.focus({ preventScroll: true });
  }
  function paintFilters() {
    const counts = new Map<string, number>();
    let richN = 0;
    for (const k of all) {
      counts.set(k.guildId, (counts.get(k.guildId) || 0) + 1);
      if ((seen.get(k.id)?.ore ?? 0) > 0) richN++;
    }
    const fresh = h('div', null,
      h('button', { type: 'button', class: 'flag', 'aria-pressed': String(!find.classList.contains('active')), onclick: reset }, icon('sky', 28), 'All'),
      h('button', { type: 'button', class: 'flag', 'aria-pressed': String(rich), 'aria-label': `Rocks ${richN}`, title: 'Rocks', onclick: () => { rich = !rich; apply(); } }, icon('rock', 30), String(richN)));
    for (const [gid, n] of [...counts].sort((a, b) => b[1] - a[1])) {
      fresh.append(h('button', { type: 'button', class: 'flag', 'data-key': gid, 'aria-pressed': String(club === gid), onclick: () => { club = club === gid ? null : gid; apply(); } },
        clubDot(gid), clubLabel(gid), h('span', { class: 'small-word' }, String(n))));
    }
    keepFocus(filters, () => morph(filters, fresh));
  }

  /** Keep tapping Dice to meet someone else. */
  function lucky() {
    if (!shown.length) return;
    const { n, me } = stage?.count() ?? { n: shown.length, me: shown.findIndex(k => k.id === myId()) };
    const pool: number[] = [];
    for (let i = 0; i < n; i++) if (i !== me && i !== sel) pool.push(i);
    if (!reducedMotion()) dice.firstElementChild?.animate(
      [{ transform: 'rotate(0)' }, { transform: 'rotate(245deg) scale(1.18)' }, { transform: 'rotate(360deg)' }],
      { duration: 420, easing: 'ease-out' });
    choose(pool.length ? pool[Math.floor(Math.random() * pool.length)] : sel ?? 0);
  }
  function turn(dir: number) {
    if (!shown.length || whole) return;
    if (sel != null) {
      if (shown.length > 1) choose((sel + dir + shown.length) % shown.length);
      return;
    }
    const pages = Math.ceil(shown.length / per);
    if (pages <= 1) return;
    start = ((Math.floor(start / per) + dir + pages) % pages) * per;
    audio.chime('boop');
    frame();
  }
  function choose(i: number | null, focus = false) {
    if (i != null && !shown[i]) return;
    if (!left.hidden) openSearch(false);
    const wasInCard = card.contains(document.activeElement);
    if (i != null) { whole = false; start = i; }
    sel = i;
    stage?.select(i);
    audio.chime(i == null ? 'boop' : 'squeak');
    const k = i == null ? null : shown[i];
    stopScouting();
    if (k && !wallet.byPlayer(k.id)) {
      // A quick run through the pets should only need details for the one we stop on.
      scoutTimer = window.setTimeout(() => scout(k.id), 180);
    }
    paintCard();
    card.scrollTop = 0;
    frame();
    if (k && focus) card.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    else if (!k && wasInCard) dice.focus({ preventScroll: true });
  }

  function stopScouting() {
    clearTimeout(scoutTimer);
    if (scouted) { empire.unwatch(scouted); scouted = null; }
  }
  function scout(id: string) {
    const cached = glances.get(id);
    if (cached && (!cached.data || Date.now() - cached.at < 30_000)) return;
    if (!viaGuild) { scouted = id; empire.watch(id); return; }
    glances.set(id, { at: Date.now(), data: null });
    void glanceFromGuild(id).catch(() => null).then((data) => {
      if (leftRoom) return;
      if (data) glances.set(id, { at: Date.now(), data });
      else glances.delete(id);
      if (sel == null || shown[sel]?.id !== id) return;
      if (!data && scouted !== id) { scouted = id; empire.watch(id); }
      paintCard();
    });
  }

  function paintCard() {
    const k = sel == null ? null : shown[sel];
    card.hidden = !k;
    if (!k) { card.replaceChildren(); return; }
    const me = empire.commander;
    const isMe = k.id === myId();
    const s = seen.get(k.id);
    const them = empire.players.get(k.id);
    const gl = glances.get(k.id)?.data;
    const bear = wyrmOf(them ?? null);
    const bearNow = gl ? gl.bear : them ? (bear && alive(bear) ? { health: bear.health, max: bear.type!.maxHealth } : 'gone') : null;
    const awayNow = gl ? gl.away : them?.fleet?.status === 'away';
    const oreNow = gl?.ore ?? them?.ore ?? s?.ore ?? 0;
    const away = me?.fleet?.status === 'away';
    const thereNow = away && me?.fleet?.locationId === k.planetId;
    const sleepy = s?.lastAction && live.height ? live.height - s.lastAction > 600 : false;
    const name = isMe ? 'Me' : kidName(k);
    const fresh = h('div', null,
      h('button', { type: 'button', class: 'round x', 'aria-label': 'Close', onclick: () => choose(null) }, icon('close', 34)),
      h('div', { class: 'toy-head' }, h('span', { class: 'sky-face', style: { borderColor: clubColor(k.guildId) } }, icon('kid', 42)),
        h('div', { class: 'sky-name' }, h('h2', { class: 'big-word' + (name.length > 11 ? ' long' : ''), tabIndex: -1, 'aria-live': 'polite' }, name),
          h('span', { class: 'flag' }, clubDot(k.guildId), clubLabel(k.guildId)))),
      h('div', { class: 'facts' },
        h('span', { class: 'fact', title: 'Rocks' }, icon('rock', 30), String(oreNow)),
        h('span', { class: 'fact', title: 'Bear' }, icon('bear', 30), bearNow === 'gone' ? icon('gone', 26) : bearNow ? h('span', { class: 'hearts', 'aria-label': `${bearNow.health} / ${bearNow.max}` }, ...Array.from({ length: bearNow.max }, (_, i) => icon(i < bearNow.health ? 'heart' : 'heart0', 18))) : h('span', { class: 'spin' }, icon('tick', 22))),
        sleepy ? h('span', { class: 'fact' }, icon('nap', 30), 'Zzz') : null,
        awayNow ? h('span', { class: 'fact' }, icon('wagon', 30), 'Away') : null),
      h('div', { class: 'acts', 'data-key': k.id },
        h('a', { class: 'pill sky', href: isMe ? '#/' : `#/mat/${k.id}` }, icon(isMe ? 'mat' : 'eye', 28), isMe ? 'Mat' : 'Peek'),
        !isMe && me && !thereNow ? h('button', { type: 'button', class: 'pill blue', onclick: () => roll(k) }, icon('roll', 28), 'Roll') : null,
        !isMe && me ? h('a', { class: 'pill red' + (thereNow ? '' : ' wide'), href: `#/bonk/${k.id}` }, icon('bonk', 28), 'Bonk') : null,
        isMe && away ? h('button', { type: 'button', class: 'pill sun', onclick: () => { if (me) { try { act.fleetMove(me, me.planetId); audio.chime('whoosh'); } catch (e) { const w = oops((e as Error).message); bubble(w.w, w.i, 'uh'); } } } }, icon('home', 28), 'Home') : null,
        !me && !isMe ? mobile(coats.get(k.id)) : null));
    keepFocus(card, () => morph(card, fresh));
  }

  function roll(k: Kid) {
    const me = empire.commander; if (!me) return;
    if (!wallet.unlocked) { bubble('Key', 'key', 'uh'); return; }
    const full = skyFull(empire.players.get(k.id)?.planet, me);
    if (full) { bubble('Full', 'full', 'uh'); return; }
    const bear = wyrmOf(me);
    if (!bear || !alive(bear)) { bubble('Bear', 'bear', 'uh'); return; }
    if (!bear.online) { bubble('Nap', 'nap', 'uh'); return; }
    try {
      act.fleetMove(me, k.planetId);
      const from = shown.findIndex((x) => x.id === me.playerId), to = shown.findIndex((x) => x.id === k.id);
      whole = true;
      frame();
      stage?.roll(from, to);
      audio.chime('whoosh');
      bubble('Roll', 'roll', 'yay', { toy: 'wagon' });
    } catch (e) { const w = oops((e as Error).message); bubble(w.w, w.i, 'uh'); }
  }

  async function load() {
    find.hidden = dice.hidden = true;
    status.hidden = false;
    let restoreFocus = guest && status.contains(document.activeElement);
    status.replaceChildren(h('span', { class: 'state', 'aria-label': 'Sky' }, h('span', { class: 'spin' }, icon('wind', 36)), '…'));
    try {
      const fast = await kidsFromGuild().catch(() => null);
      if (leftRoom) return;
      viaGuild = !!fast;
      // A slow club name shouldn't hold the whole mobile back.
      void guilds().then((g) => {
        if (leftRoom) return;
        clubs = new Map(g.map((x) => [x.id, x]));
        paintFilters(); paintCard();
      }).catch(() => { if (!leftRoom) { clubs = new Map(); paintFilters(); paintCard(); } });
      const list = fast ? fast.list : await readKids();
      if (leftRoom) return;
      all = [...list];
      if (fast) seen = fast.seen;
      const me = empire.commander;
      if (me && !all.some((x) => x.id === me.playerId)) all.unshift({ id: me.playerId, name: me.name, guildId: me.guildId, planetId: me.planetId, fleetId: me.fleetId, address: me.address });
      if (!all.length) { again('Empty', 'empty'); return; }
      const own = myId();
      all.sort((a, b) => Number(b.id === own) - Number(a.id === own) || a.guildId.localeCompare(b.guildId) || Number(a.id.split('-')[1]) - Number(b.id.split('-')[1]));
      // Assign species once in roster order. A pet keeps its face through searches and filters.
      all.forEach((k, i) => coats.set(k.id, i));
      const spot=returning ? coats.get(returning.id) : undefined;
      if (returning && spot!=null && spot!==returning.coat) {
        // A new arrival may have shifted the roster while we played.
        // Trade places so the returning pet keeps its face and bead.
        const neighbour=all[returning.coat];
        if (neighbour) coats.set(neighbour.id,spot);
        coats.set(returning.id,returning.coat);
      }
      find.hidden = false;
      restoreFocus ||= guest && play === document.activeElement;
      play?.remove();
      apply(spot==null ? 0 : Math.floor(spot/SKY_CAP));
      if (spot!=null) {
        choose(spot%SKY_CAP);
        if (document.activeElement===document.body) card.querySelector<HTMLElement>('.sky-play')?.focus({preventScroll:true});
      }
      // The roster may have arrived before the first live clock update.
      if (!live.height) {
        offClock = live.onBlock(() => { offClock?.(); apply(page, true); });
      }
      if (!fast) void sight().then((m) => { if (!leftRoom) { seen = m; apply(page, true); } }).catch(() => {});
    } catch { if (!leftRoom) again('Slow', 'slow'); }
    finally {
      if (restoreFocus && !leftRoom && document.activeElement === document.body) {
        const next = dice.hidden ? status.querySelector('button') : dice;
        next?.focus({ preventScroll: true });
      }
    }
  }
  function again(word: string, ic: string) {
    status.replaceChildren(play ? h('span', { class: 'sr' }, word) : h('span', { class: 'state' }, icon(ic, 32), word),
      h('button', { type: 'button', class: 'pill sun', onclick: () => void load() }, icon(play ? ic : 'roll', 30), 'Again'));
  }

  function keys(e: KeyboardEvent) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !left.hidden || document.querySelector('.veil,dialog[open]') || (e.target as Element)?.closest?.('input, textarea, [role=slider]')) return;
    if (!shown.length) {
      // Opening Sky through the dock leaves keyboard focus on that link.
      if (guest && world.ok && !e.repeat && e.key === ' ' &&
          (e.target === document.body || (e.target as Element)?.matches?.('.d-sky'))) {
        e.preventDefault();
        stage?.onPick?.('star');
      }
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const dir = e.key === 'ArrowLeft' ? -1 : 1;
    choose(((sel ?? (dir < 0 ? 0 : -1)) + dir + shown.length) % shown.length, true);
  }
  function frame() {
    if (!el.isConnected) return;
    const {above} = roomSpace(el);
    const panel = !left.hidden ? left : !card.hidden ? card : null;
    const sheet = matchMedia('(max-width: 760px) and (min-height: 481px)').matches;
    const bottom = (sheet && panel ? panel : tools).getBoundingClientRect().top;
    const compact = matchMedia('(max-height:480px)').matches;
    const bounds = el.getBoundingClientRect();
    const space = compact ? bounds.width : innerWidth;
    const offset = compact ? innerWidth - bounds.right - bounds.left : 0;
    const side = panel && !sheet ? (compact ? panel.offsetWidth + 10
      : (panel.getBoundingClientRect().left < space * .33 ? -1 : 1) * (panel.offsetWidth + 24)) : 0;
    const width = Math.max(1, space - Math.abs(side));
    const height = Math.max(1, bottom - above - 10);
    const rows = height < 265 ? 1 : height / width > 1.16 && height >= 440 ? 3 : 2;
    const cols = width < 335 ? 2 : width / height > 1.4 ? 4 : 3;
    per = rows * cols;
    scale.hidden = !shown.length;
    if (scale.getAttribute('aria-pressed') !== String(whole)) {
      scale.setAttribute('aria-pressed', String(whole));
      scale.replaceChildren(icon(whole ? 'bear' : 'sky', 38));
    }
    prev.hidden = next.hidden = whole || shown.length <= (sel == null ? per : 1);
    world.frame0((side + offset) / 2);
    world.frameInset(above, innerHeight - bottom + 10);
    stage?.frame(whole, {
      start: Math.floor(start / per) * per, cols, rows,
      widthFraction: width / innerWidth, compact: height < 214 || width < 270,
    });
  }
  // Set the side tray inset before observing the width it controls.
  roomSpace(el);
  const resize = observeRoom(frame, el, tools, left, card);
  window.addEventListener('keydown', keys);
  window.addEventListener('resize', frame);
  const off = empire.onChange(() => { if (sel != null) paintCard(); });
  void load();
  return { el, title: 'Sky', leave: () => {
    const pet = sel==null ? undefined : shown[sel];
    if (guest && pet && location.hash.startsWith('#/play/mobile-')) lastPet={id:pet.id,coat:coats.get(pet.id)!};
    leftRoom = true; off(); offClock?.(); stopScouting(); resize.disconnect();
    window.removeEventListener('keydown', keys); window.removeEventListener('resize', frame);
    world.frame0(0); world.frameInset(0, 0);
  } };
}
