/* Account forms share the welcome stage. Only a returning player, New
 * or Words needs this code. */
import { h, clear, bubble, holdButton } from '../core/dom';
import { icon } from '../ui/icons';
import { world } from '../world/world';
import type { HelloStage } from '../world/hello';
import { wallet } from '../wallet/wallet';
import { enlist, enlisting, retryEnlist } from '../game/enlist';
import { explore } from '../game/onboard';
import { guilds, DEFAULT_GUILD, type GuildEntry } from '../guild/directory';
import { empire } from '../game/empire';
import { txq } from '../wallet/queue';
import { audio } from '../core/audio';
import { clubColor, clubName, rollName } from '../lore';
import type { Ctx } from './types';
import './setup.css';

type Step = 'start' | 'back' | 'name' | 'club' | 'wait' | 'done' | 'key';

interface Welcome {
  el: HTMLElement;
  top: HTMLElement;
  bottom: HTMLElement;
  parcel: HTMLElement;
  stage: HelloStage | null;
  welcome(busy: boolean, begin: () => void, back: () => void, resume?: boolean): void;
}

export function setup(ctx: Ctx, {el, top, bottom, parcel, stage, welcome}: Welcome, intent?: 'new' | 'back') {
  const room = location.hash;
  let step: Step = 'start';
  let name = enlisting.current?.name ?? '', club = enlisting.current?.guildId ?? '', clubs: GuildEntry[] | null = null, spoken = '', pass = '', busy = false, err = '';
  let opened = false, loading = false, left = false, dismissed = false;
  function decide() {
    const a = wallet.active;
    if (wallet.state === 'locked') step = 'key';
    else if (wallet.state === 'empty') {
      if (step !== 'back' && step !== 'name' && step !== 'club') step = 'start';
    }
    else if (empire.commander?.planetId) step = 'done';
    else if (a?.playerId || enlisting.running) step = 'wait';
    else if (!dismissed && enlisting.current?.status === 'failed' && step !== 'name') step = 'club';
    else if (step === 'key' || step === 'back') step = 'name';
  }

  // A curious pat on New is reversible. A local profile left by an older
  // visit can continue here too, without overwriting its existing words.
  function begin(page: 'name' | 'back') {
    if (busy || left || location.hash !== room || (page === 'back' && wallet.state !== 'empty')) return;
    // Give browser Back a way to dismiss the form as well. The entry
    // contains only the panel ID, never any of the fields.
    try {
      // Reload closes the panel but keeps its history entry. Reuse it
      // for the panel actually opened so Forward follows the last choice.
      if (history.state?.welcomePage) history.replaceState({ welcomePage: page }, '');
      else history.pushState({ welcomePage: page }, '');
    }
    catch { /* Embedded browsers can disallow pushState. */ }
    step = page; err = ''; dismissed = false;
    if (page === 'name') { stage?.wiggle(); audio.chime('boop'); }
    paint();
  }
  function home() {
    if (busy || left) return;
    if (location.hash === room && history.state?.welcomePage) history.back();
    const focus = step === 'back' ? '.return-btn' : '.new-btn';
    spoken = ''; err = ''; step = 'start'; dismissed = true; paint();
    bottom.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }
  function back() {
    if (busy || left) return;
    if (step === 'club') { step = 'name'; err = ''; paint(); }
    else home();
  }
  function key(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || e.repeat || document.querySelector('.veil')) return;
    if (step === 'name' || step === 'back' || step === 'club') { e.preventDefault(); back(); }
  }
  function pop(e: PopStateEvent) {
    if (location.hash !== room || busy || left) return;
    const page = e.state?.welcomePage;
    if (step === 'start' && (page === 'name' || page === 'back')) begin(page);
    else if (!page && (step === 'name' || step === 'back' || step === 'club')) home();
  }
  // Play or Look replaces this temporary entry. One Back then lands
  // directly on the parcel, without an extra copy of the same room.
  function openRoom(e: MouseEvent) {
    if (!history.state?.welcomePage || location.hash !== room || e.defaultPrevented ||
      e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target instanceof Element && e.target.closest<HTMLAnchorElement>('a.play-launch, a.name-look');
    if (link) { e.preventDefault(); location.replace(link.href); }
  }

  function loadClubs(fresh = false) {
    if (loading || (clubs && !fresh)) return;
    loading = true;
    if (fresh) { clubs = null; paint(); }
    guilds({ fresh }).then((g) => {
      clubs = [...g].filter((x) => !x.error || x.services?.guild_api).sort((a, b) => (b.id === DEFAULT_GUILD ? 1 : 0) - (a.id === DEFAULT_GUILD ? 1 : 0));
      if (!clubs.length) clubs = [...g];
      if (!clubs.some((c) => c.id === club)) club = clubs[0]?.id ?? '';
    }).catch(() => { clubs = []; club = ''; }).finally(() => { loading = false; if (step === 'club') paint(); });
  }

  const steps = (at: number) => h('div', { class: 'steps', 'aria-label': 'Steps' },
    ...['kid', 'club', 'mat'].map((ic, i) => h('span', { class: 'st ' + (i < at ? 'done' : i === at ? 'now' : '') }, icon(i < at ? 'check' : ic, 32))));
  const house = () => h('button', { type: 'button', class: 'round setup-home', disabled: busy, 'aria-label': 'Home', onclick: home }, icon('home', 34));

  function paint() {
    if (left) return;
    decide();
    if (stage) stage.idlePacing = step === 'start' && !busy;
    if (el.dataset.step !== step) { stage?.tuck(); world.resetZoom(); }
    el.dataset.step = step;
    parcel.hidden=step!=='start';
    // The directory can answer after someone has already tabbed on.
    // Keep keyboard focus in their chosen part of the form.
    const active=document.activeElement;
    const restore=active instanceof HTMLElement && el.contains(active) && active.matches(':focus-visible');
    clear(top); clear(bottom);
    const say = (w: string) => h('h1', { class: 'hello-word' }, w);
    switch (step) {
      case 'start': {
        welcome(busy, () => begin('name'), () => begin('back'), wallet.state !== 'empty');
        break;
      }
      case 'back': {
        top.append(say('Back!'));
        const ta = h('textarea', { id: 'words-in', 'aria-label': 'Words', autocomplete: 'off', value: spoken, oninput: (e: Event) => { spoken = (e.target as HTMLTextAreaElement).value; } }) as HTMLTextAreaElement;
        ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocorrect', 'off');
        bottom.append(h('section', { class: 'card hello-card stack' },
          h('div', { class: 'row setup-title' }, icon('words', 56), h('h2', { class: 'big-word' }, 'Words')),
          h('div', { class: 'field' }, ta),
          err ? h('p', { class: 'note' }, icon('oops', 30), err) : null,
          h('div', { class: 'row between' },
            h('button', { type: 'button', class: 'pill', disabled: busy, onclick: back }, icon('back', 30), 'Back'),
            h('button', { type: 'button', class: 'pill big leaf', disabled: busy, onclick: async () => {
              if (!spoken.trim()) { err = 'Words'; paint(); return; }
              busy = true; err = ''; paint();
              try { await wallet.createInstant(ta.value.trim().toLowerCase().replace(/\s+/g, ' ')); spoken = ''; wallet.markBackedUp(); await wallet.resolvePlayers(); audio.chime('yay'); step = 'name'; }
              catch { err = 'No'; }
              busy = false; paint();
              if (wallet.active?.playerId) setTimeout(() => { if (!left) ctx.go('#/'); }, 400);
            } }, busy ? '...' : 'Go', icon('go', 32)))));
        if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => ta.focus(), 60);
        break;
      }
      case 'name': {
        top.append(house(), steps(0));
        // a name is letters and numbers; a space shows as _ right away, instead of vanishing later
        const inp = h('input', { id: 'kid-name', 'aria-label': 'Name', value: name, maxLength: 20, autocomplete: 'nickname', oninput: (e: Event) => { const t = e.target as HTMLInputElement; const at = t.selectionStart; t.value = t.value.replace(/\s/g, '_').replace(/[^A-Za-z0-9_-]/g, ''); try { t.setSelectionRange(at, at); } catch { /* fine */ } name = t.value; go.disabled = name.length < 3; },
          onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.repeat && !e.isComposing && name.length >= 3) go.click(); } }) as HTMLInputElement;
        const go = h('button', { type: 'button', class: 'pill big leaf', disabled: name.length < 3, onclick: () => { step = 'club'; paint(); } }, 'Next', icon('go', 32)) as HTMLButtonElement;
        bottom.append(h('section', { class: 'card hello-card stack' },
          h('div', { class: 'row setup-title' }, icon('kid', 56), h('h2', { class: 'big-word' }, 'Name')),
          h('div', { class: 'row nowrap' }, h('div', { class: 'field', style: { flex: '1' } }, inp),
            h('button', { type: 'button', class: 'round', 'aria-label': 'Dice', onclick: () => { name = rollName(); inp.value = name; go.disabled = false; audio.chime('boing'); } }, icon('dice', 40))),
          h('div', { class: 'row between nowrap' },
            h('a', { class: 'pill name-look', href: '#/sky' }, icon('eye', 28), 'Look'), go)));
        // A name is already rolled. Leave the keyboard out of the way until someone wants to type.
        if (!name) { name = rollName(); inp.value = name; go.disabled = false; }
        if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => inp.focus(), 60);
        break;
      }
      case 'club': {
        top.append(house(), steps(1));
        loadClubs();
        const list = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Club',
          tabIndex:-1, 'aria-busy': String(!clubs) });
        if (!clubs) list.append(h('span', { class: 'state' }, h('span', { class: 'spin' }, icon('tick', 26)), '...'));
        else if (!clubs.length) list.append(h('button', { type: 'button', class: 'pill sun', onclick: () => loadClubs(true) }, icon('roll', 30), 'Again'));
        else {
          const group = clubs;
          function choose(index:number) {
            club=group[index].id;
            audio.chime('tap');
            for(const [i,flag] of [...list.children].entries()) {
              flag.setAttribute('aria-checked',String(i===index));
              (flag as HTMLElement).tabIndex=i===index?0:-1;
            }
          }
          for(const [i,g] of group.entries()) list.append(h('button',{
            type:'button',class:'flag',role:'radio','aria-checked':String(club===g.id),tabIndex:club===g.id?0:-1,
            onclick:()=>choose(i),
            onkeydown:(e:KeyboardEvent)=>{
              const dir=['ArrowRight','ArrowDown'].includes(e.key)?1:['ArrowLeft','ArrowUp'].includes(e.key)?-1:0;
              if(!dir)return;
              e.preventDefault();
              const j=(i+group.length+dir)%group.length;
              choose(j);
              (list.children[j] as HTMLElement).focus();
            },
          },h('span',{class:'sw',style:{background:clubColor(g.id)}}),
          clubName(g.id,g.meta?.name),g.id===DEFAULT_GUILD?icon('star',22):null));
        }
        const failed = enlisting.current?.status === 'failed';
        // Only the completed hold can enlist. The normal enlist path creates
        // the local profile if needed. Opening either preview does not.
        const join = holdButton('big leaf setup-join', 'club', 'Hold to join', async () => {
          const g = clubs?.find(c => c.id === club);
          if (!g || busy || left || step !== 'club' || location.hash !== room) return;
          busy = true; err = ''; paint();
          try {
            if (failed && enlisting.current?.guildId === g.id && enlisting.current.name === name) retryEnlist();
            else await enlist(name || rollName(), g.id, clubName(g.id, g.meta?.name));
            audio.chime('make');
          } catch { err = 'Oops'; }
          busy = false; paint();
        });
        join.disabled = busy || !club || !clubs?.length;
        join.setAttribute('aria-label', 'Hold to join');
        bottom.append(h('section', { class: 'card hello-card stack' },
          h('div', { class: 'row setup-title' }, icon('club', 56), h('h2', { class: 'big-word' }, 'Club')),
          list,
          failed || err ? h('p', { class: 'note' }, icon('oops', 30), err || 'Oops') : null,
          h('div', { class: 'row between nowrap' },
            h('button', { type: 'button', class: 'pill setup-back', disabled: busy, 'aria-label': 'Back', onclick: back }, icon('back', 30)), join)));
        const selected = list.querySelector<HTMLElement>('[aria-checked=true]');
        if(restore && !busy) {
          const same=active.matches('.setup-home,.setup-back,.setup-join')
            ? el.querySelector<HTMLElement>('[aria-label="'+active.getAttribute('aria-label')+'"]') : null;
          (same ?? selected ?? list.querySelector('button') ?? list).focus({preventScroll:true});
        }
        if (selected) requestAnimationFrame(() => selected.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }));
        break;
      }
      case 'wait': {
        const pid = wallet.active?.playerId;
        const seek = pid ? txq.jobs.filter((j) => j.playerId === pid && j.msgs.some((m) => /MsgPlanetExplore$/.test(m.typeUrl))).pop() : undefined;
        top.append(steps(pid ? 2 : 1));
        bottom.append(h('section', { class: 'card hello-card stack', style: { justifyItems: 'center', textAlign: 'center' } },
          h('div', { class: 'row center' }, h('span', { class: 'spin' }, icon('wind', 64)), h('h2', { class: 'big-word' }, pid ? 'Mat...' : 'Club...')),
          enlisting.current?.status === 'failed' ? h('button', { type: 'button', class: 'pill big red', onclick: () => retryEnlist() }, icon('oops', 30), 'Again') : null,
          seek?.status === 'failed' && pid ? h('button', { type: 'button', class: 'pill big red', onclick: () => { const a = wallet.active; if (a?.playerId) explore(a.index, a.playerId); } }, icon('find', 30), 'Find') : null,
          h('a', { class: 'pill small sky', href: '#/sky' }, icon('eye', 24), 'Look')));
        stage?.wiggle();
        break;
      }
      case 'done': {
        if (!opened) { opened = true; stage?.open(); audio.chime('open'); }
        top.append(say('Yay!'));
        bottom.append(h('button', { type: 'button', class: 'pill huge leaf wiggle', onclick: () => { try { sessionStorage.setItem('pippop.hatch', '1'); } catch { /* fine */ } ctx.go('#/'); } }, icon('mat', 52), 'Play!'));
        break;
      }
      case 'key': {
        top.append(say('Key'));
        const inp = h('input', { id: 'hi-key', type: 'password', autocomplete: 'current-password', 'aria-label': 'Key', value: pass, oninput: (e: Event) => { pass = (e.target as HTMLInputElement).value; } }) as HTMLInputElement;
        bottom.append(h('section', { class: 'card hello-card stack' },
          h('div', { class: 'row' }, icon('lock', 56), h('div', { class: 'field', style: { flex: '1' } }, inp)),
          h('button', { type: 'button', class: 'pill big leaf', onclick: async () => { try { await wallet.unlock(inp.value); pass = ''; } catch { bubble('No', 'no', 'uh'); } } }, icon('key', 30), 'Open')));
        break;
      }
    }
  }
  function forget() {
    // A different tab can remove the profile while Continue is open.
    // The following wallet change repaints and detaches any held button.
    step = 'start';
    name = spoken = pass = err = '';
    club = clubs?.[0]?.id ?? '';
    opened = dismissed = false;
  }
  const offs = [wallet.onForget(forget), wallet.onChange(paint), enlisting.onChange(paint), empire.onChange(paint), txq.onChange(() => { if (step === 'wait') paint(); })];
  window.addEventListener('keydown', key);
  window.addEventListener('popstate', pop);
  document.addEventListener('click', openRoom);
  if (intent && wallet.state === 'empty') begin(intent === 'new' ? 'name' : 'back');
  else paint();
  return () => {
    left = true;
    window.removeEventListener('keydown', key);
    window.removeEventListener('popstate', pop);
    document.removeEventListener('click', openRoom);
    offs.forEach(f => f());
  };
}
