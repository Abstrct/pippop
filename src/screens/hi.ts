/* The parcel, bells and Play are available immediately. New starts setup
 * with a local key, a name and a club. Words brings back a returning pet. */
import { h, clear, bubble } from '../core/dom';
import { icon } from '../ui/icons';
import { world } from '../world/world';
import { helloStage } from '../world/hello';
import logo from '../ui/wordmark.svg';
import { wallet } from '../wallet/wallet';
import { enlist, enlisting, retryEnlist } from '../game/enlist';
import { explore } from '../game/onboard';
import { guilds, DEFAULT_GUILD, type GuildEntry } from '../guild/directory';
import { empire } from '../game/empire';
import { txq } from '../wallet/queue';
import { audio } from '../core/audio';
import { clubColor, clubName, rollName } from '../lore';
import type { Ctx, Screen } from './types';

type Step = 'start' | 'back' | 'name' | 'club' | 'wait' | 'done' | 'key';

export function hi(ctx: Ctx): Screen {
  // The paper toy needs no WebGL, drum texture or working 2D canvas.
  // Retain the real stage on a temporary loss so it can be restored.
  const stage = world.renderer ? helloStage() : null;
  world.use(stage);
  const top = h('div', { class: 'hello-top' });
  const bottom = h('div', { class: 'hello-bottom' });
  const parcel = h('div',{class:'parcel-key',role:'button','aria-label':'Surprise',tabIndex:0,
    onclick:()=>stage?.onPick?.('box'),
    onkeydown:(e:KeyboardEvent)=>{
      if (e.key==='Enter'||e.key===' ') { e.preventDefault(); if(!e.repeat) parcel.click(); }
      else if(/^[123]$/.test(e.key)) stage?.onPick?.('key'+(Number(e.key)-1));
    }});
  const el = h('div', { class: 'hello' }, top, parcel, bottom);

  let step: Step = 'start';
  let name = enlisting.current?.name ?? '', club = enlisting.current?.guildId ?? '', clubs: GuildEntry[] | null = null, spoken = '', pass = '', busy = false, err = '';
  let opened = false, loading = false, left = false;
  function frame() {
    if (!el.isConnected) return;
    const above = top.offsetTop + top.offsetHeight;
    const split = getComputedStyle(el).getPropertyValue('--split')==='1';
    const edge = bottom.getBoundingClientRect();
    const below = split ? 0 : innerHeight-edge.top;
    stage?.fit(split ? edge.left-6 : innerWidth);
    world.frame0(split ? Math.round((innerWidth-edge.left)/2) : 0);
    // Leave air between the round bottom of the drum and the buttons.
    world.frameInset(above, below + Math.min(36, innerHeight*.045));
  }
  const observer = new ResizeObserver(frame);
  for (const item of [top, bottom, el]) observer.observe(item);

  function decide() {
    const a = wallet.active;
    if (wallet.state === 'locked') step = 'key';
    else if (wallet.state === 'empty') { if (step !== 'back') step = 'start'; }
    else if (empire.commander?.planetId) step = 'done';
    else if (a?.playerId || enlisting.running) step = 'wait';
    else if (enlisting.current?.status === 'failed' && step !== 'name') step = 'club';
    else if (step === 'start' || step === 'key' || step === 'back') step = 'name';
  }

  async function makeNew() {
    if (busy || wallet.state !== 'empty') return;
    busy = true; paint();
    try {
      // the magic words wait in Me (the kid chip) for later: setup goes straight to a name
      await wallet.createInstant();
      stage?.wiggle(); audio.chime('make');
      step = 'name';
    } catch { bubble('Oops', 'oops', 'uh'); }
    busy = false; paint();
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

  const steps = (at: number) => h('div', { class: 'steps', 'aria-label': 'Steps' }, ...['key', 'kid', 'club', 'mat'].map((ic, i) => h('span', { class: 'st ' + (i < at ? 'done' : i === at ? 'now' : '') }, icon(i < at ? 'check' : ic, 32))));

  function paint() {
    if (left) return;
    decide();
    if (stage) stage.idlePacing = step === 'start' && !busy;
    if (el.dataset.step !== step) { stage?.tuck(); world.resetZoom(); }
    el.dataset.step = step;
    parcel.hidden=step!=='start';
    clear(top); clear(bottom);
    const say = (w: string) => h('h1', { class: 'hello-word' }, w);
    switch (step) {
      case 'start': {
        top.append(h('img', { class: 'wordmark', src: logo, alt: 'Pip Pop', draggable: false }));
        bottom.append(
          h('div', { class: 'welcome-actions' },
            h('button', { type: 'button', class: 'pill big sun new-btn', disabled: busy, 'aria-label': 'New', onclick: () => void makeNew() },
              icon('kid', 38), h('span', null, busy ? '…' : 'New')),
            h('a', { class: 'pill huge red start-btn', href: '#/play/4' },
              h('span', { class: 'play-mark', 'aria-hidden': 'true' }), 'Play'),
            h('a', { class: 'pill big look-btn', href: '#/sky', 'aria-label': 'Look' },
              h('i',{class:'ic room-art','aria-hidden':'true',style:{'--room':'33.3333%'}}), h('span', null, 'Look'))),
          h('button', { type: 'button', class: 'pill return-btn', disabled: busy, 'aria-label': 'Words (I have a pet)', onclick: () => { step = 'back'; err = ''; paint(); } }, icon('words', 30), 'Words'));
        break;
      }
      case 'back': {
        top.append(say('Back!'));
        const ta = h('textarea', { id: 'words-in', 'aria-label': 'Words', autocomplete: 'off', value: spoken, oninput: (e: Event) => { spoken = (e.target as HTMLTextAreaElement).value; } }) as HTMLTextAreaElement;
        ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocorrect', 'off');
        bottom.append(h('section', { class: 'card hello-card stack' },
          h('div', { class: 'row' }, icon('words', 56), h('h2', { class: 'big-word' }, 'Words')),
          h('div', { class: 'field' }, ta),
          err ? h('p', { class: 'note' }, icon('oops', 30), err) : null,
          h('div', { class: 'row between' },
            h('button', { type: 'button', class: 'pill', disabled: busy, onclick: () => { spoken = ''; step = 'start'; paint(); } }, icon('back', 30), 'Back'),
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
        top.append(steps(1));
        // a name is letters and numbers; a space shows as _ right away, instead of vanishing later
        const inp = h('input', { id: 'kid-name', 'aria-label': 'Name', value: name, maxLength: 20, autocomplete: 'nickname', oninput: (e: Event) => { const t = e.target as HTMLInputElement; const at = t.selectionStart; t.value = t.value.replace(/\s/g, '_').replace(/[^A-Za-z0-9_-]/g, ''); try { t.setSelectionRange(at, at); } catch { /* fine */ } name = t.value; go.disabled = name.length < 3; },
          onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && name.length >= 3) { step = 'club'; paint(); } } }) as HTMLInputElement;
        const go = h('button', { type: 'button', class: 'pill big leaf', disabled: name.length < 3, onclick: () => { step = 'club'; paint(); } }, 'Next', icon('go', 32)) as HTMLButtonElement;
        bottom.append(h('section', { class: 'card hello-card stack' },
          h('div', { class: 'row' }, icon('kid', 56), h('h2', { class: 'big-word' }, 'Name')),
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
        top.append(steps(2));
        loadClubs();
        const list = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Club' });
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
        bottom.append(h('section', { class: 'card hello-card stack' },
          h('div', { class: 'row' }, icon('club', 56), h('h2', { class: 'big-word' }, 'Club')),
          list,
          failed || err ? h('p', { class: 'note' }, icon('oops', 30), err || 'Oops') : null,
          h('div', { class: 'row between' },
            h('button', { type: 'button', class: 'pill', 'aria-label': 'Back', onclick: () => { step = 'name'; paint(); } }, icon('back', 30)),
            h('button', { type: 'button', class: 'pill huge red', disabled: !club || busy, onclick: async () => {
              const g = clubs?.find((c) => c.id === club); if (!g) return;
              busy = true; err = ''; paint();
              try { if (failed && enlisting.current?.guildId === g.id && enlisting.current.name === name) retryEnlist(); else await enlist(name || rollName(), g.id, clubName(g.id, g.meta?.name)); audio.chime('make'); }
              catch { err = 'Oops'; }
              busy = false; paint();
            } }, 'Go!', icon('go', 48)))));
        break;
      }
      case 'wait': {
        const pid = wallet.active?.playerId;
        const seek = pid ? txq.jobs.filter((j) => j.playerId === pid && j.msgs.some((m) => /MsgPlanetExplore$/.test(m.typeUrl))).pop() : undefined;
        top.append(steps(pid ? 3 : 2));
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
  const offs = [wallet.onChange(paint), enlisting.onChange(paint), empire.onChange(paint), txq.onChange(() => { if (step === 'wait') paint(); })];
  paint();
  return { el, title: 'Hi', leave: () => { left = true; observer.disconnect(); world.frameInset(0, 0); world.frame0(0); offs.forEach((f) => f()); } };
}
