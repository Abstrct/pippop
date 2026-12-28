/* The parcel, bells and Play are available immediately. New previews a
 * name and a club. Words brings back a returning pet. */
import { h, clear, bubble } from '../core/dom';
import { icon } from '../ui/icons';
import { world } from '../world/world';
import { preparePlay } from '../launch';
import { recall } from '../play/memory';
import { choice, toys } from '../play/catalog';
import { playPhoto } from '../ui/play-photo';
import { helloStage } from '../world/hello';
import logo from '../ui/wordmark.svg';
import { loadPlayer, player } from '../session';
import { VAULT_KEY } from '../wallet/vault';
import { retryPage } from '../core/retry';
import type { Ctx, Screen } from './types';

export function hi(ctx: Ctx): Screen {
  // The paper toy needs no WebGL, drum texture or working 2D canvas.
  // Retain the real stage on a temporary loss so it can be restored.
  const stage = world.renderer ? helloStage() : null;
  world.use(stage, { instant: !ctx.from });
  const top = h('div', { class: 'hello-top' });
  const bottom = h('div', { class: 'hello-bottom' });
  const parcel = h('div',{class:'parcel-key',role:'button','aria-label':'Surprise',tabIndex:0,
    onclick:()=>stage?.onPick?.('box'),
    onkeydown:(e:KeyboardEvent)=>{
      if (e.key==='Enter'||e.key===' ') { e.preventDefault(); if(!e.repeat) parcel.click(); }
      else if(/^[123]$/.test(e.key)) stage?.onPick?.('key'+(Number(e.key)-1));
    }});
  const el = h('div', { class: 'hello' }, top, parcel, bottom);

  function frame() {
    if (!el.isConnected) return;
    const above = top.offsetTop + top.offsetHeight;
    const split = getComputedStyle(el).getPropertyValue('--split')==='1';
    const edge = bottom.getBoundingClientRect();
    const below = split ? 0 : innerHeight-edge.top;
    // When a phone keyboard leaves only a sliver, keep a tiny drum
    // from showing through the controls. It returns with the open space.
    if (stage) stage.group.visible = split || el.dataset.step === 'start' || edge.top-above >= 64;
    stage?.fit(split ? edge.left-6 : innerWidth);
    world.frame0(split ? Math.round((innerWidth-edge.left)/2) : 0);
    // Leave air between the round bottom of the drum and the buttons.
    world.frameInset(above, below + Math.min(36, innerHeight*.045));
  }
  const observer = new ResizeObserver(frame);
  for (const item of [top, bottom, el]) observer.observe(item);

  function welcome(busy: boolean, begin: () => void, back: () => void, resume = false) {
    top.append(h('img', { class: 'wordmark', src: logo, alt: 'Pip Pop', draggable: false }));
    bottom.append(
      h('div', { class: 'welcome-actions' },
        h('button', { type: 'button', class: 'pill big sun new-btn', disabled: busy, 'aria-label': resume ? 'Continue setup' : 'New', onclick: begin },
          icon('kid', 38), h('span', null, busy ? '…' : resume ? 'Continue' : 'New')),
        h('a', { class: 'pill huge red start-btn', href: '#/play/4' },
          h('span', { class: 'play-mark', 'aria-hidden': 'true' }), 'Play'),
        h('a', { class: 'pill big look-btn', href: '#/sky', 'aria-label': 'Look' },
          h('i',{class:'ic room-art','aria-hidden':'true',style:{'--room':'33.3333%'}}), h('span', null, 'Look'))));
    const last=recall('lastToy');
    if (!resume && typeof last==='string') {
      const {num,lead}=choice(last);
      if (num!==4 && (lead || last===String(num))) {
        const again=h('a',{class:'hello-again', href:'#/play/'+last,
          'aria-label':'Play again · '+toys[num-1][0]},playPhoto(num));
        again.onpointerdown=again.onfocus=()=>preparePlay(num);
        bottom.querySelector('.start-btn')?.after(again);
      }
    }
    if (!resume) bottom.append(h('button', { type: 'button', class: 'pill return-btn', disabled: busy, 'aria-label': 'Words (I have a pet)', onclick: back }, icon('words', 30), 'Words'));
  }

  let detach: (() => void) | undefined;
  let left = false, waiting = false;
  function start() {
    el.dataset.step = 'start';
    if (stage) stage.idlePacing = true;
    clear(top); clear(bottom);
    welcome(waiting, () => void enter('new'), () => void enter('back'));
  }
  // An intent belongs to this screen. Leaving while setup is still
  // downloading must never create an account or open a form later.
  async function enter(intent?: 'new' | 'back') {
    if (waiting || left || detach) return;
    const hash = location.hash;
    waiting = true;
    // Keep the wordmark and controls mounted while the helpers load.
    // Rebuilding them here can feed back into WebKit's resize observer.
    if (!player) for (const button of bottom.querySelectorAll('button')) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }
    try {
      const tools = player ?? await loadPlayer();
      if (!left && hash === location.hash) {
        detach = tools.setup(ctx, {el, top, bottom, parcel, stage, welcome}, intent);
      }
    } catch {
      if (!left && hash === location.hash) {
        bubble('Oops', 'oops', 'uh', {action: {label:'Again', icon:'roll',
          run: () => void retryPage(hash, () => !left)}});
      }
    } finally {
      waiting = false;
      if (!left && !detach) start();
    }
  }
  const follow = (e: StorageEvent) => {
    if (e.key === VAULT_KEY && e.newValue) void enter();
  };
  window.addEventListener('storage', follow);
  if (player) void enter();
  else start();
  // Size the very first frame before the animation loop, including split screens.
  queueMicrotask(frame);
  return { el, title: 'Hi', leave() {
    left = true;
    window.removeEventListener('storage', follow);
    detach?.();
    observer.disconnect();
    world.frameInset(0, 0); world.frame0(0);
  } };
}
