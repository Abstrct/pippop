/* The helping hand: learning by example, the way a baby learns a toy. Whenever the player hesitates, a
 * big friendly hand floats to the next thing worth touching and taps it, again and again, with a ripple.
 * Touch anything and it goes away. The first time on a mat it shows by doing: it drags across the mat
 * (and the mat really spins), then pats the Bear (and the Bear really wiggles). It never speaks, and it
 * only ever points at things that are really there to press. */
import { world } from '../world/world';
import type { MatStage } from '../world/mat';
import { player } from '../session';

const IDLE_FIRST = 2600;   // a room never seen before: help comes quickly
const IDLE = 7000;         // after that: only when someone is really stuck
const SEEN = 'pippop.guide.seen';
const DEMO = 'pippop.guide.demo';

const store = { get(k: string) { try { return localStorage.getItem(k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* fine */ } } };

interface Spot { x: number; y: number; key?: string }

export function mountGuide() {
  const NS = 'http://www.w3.org/2000/svg';
  const hand = document.createElement('div');
  hand.className = 'hand'; hand.setAttribute('aria-hidden', 'true');
  hand.innerHTML = `<span class="hand-ring"></span><svg class="hand-img" viewBox="0 0 24 24" width="84" height="84" xmlns="${NS}"><path d="M9 3a2 2 0 0 1 2 2v6h1V9.5a1.5 1.5 0 0 1 3 0V11h1v-.5a1.5 1.5 0 0 1 3 0V12h.5a1.5 1.5 0 0 1 1.5 1.5V17c0 3-2.5 5-5.5 5H12c-2 0-3.5-1-4.5-2.5L4.6 15a1.6 1.6 0 0 1 2.6-1.8L7 13.4V5a2 2 0 0 1 2-2z" fill="#FFFFFF" stroke="#1D2A5C" stroke-width="1.4" stroke-linejoin="round"/><path d="M11 11v3M14.5 11.2v2.8M18 12.2v2" stroke="#1D2A5C" stroke-width="1.1" stroke-linecap="round" fill="none"/></svg>`;
  document.body.append(hand);
  // the fingertip, in the hand's own pixels: that is the point that touches the target
  const TIP = { x: (9 / 24) * 84, y: (3.2 / 24) * 84 };

  let shownAt = 0, shownKey = '', lastInput = Date.now(), showing = false, demoing = false;
  let endDemo: (()=>void) | undefined;
  const seen = new Set((store.get(SEEN) || '').split(',').filter(Boolean));

  const place = (p: Spot) => { hand.style.transform = `translate(${Math.round(p.x - TIP.x)}px, ${Math.round(p.y - TIP.y)}px)`; };
  function show(p: Spot) {
    place(p);
    if (!showing) {
      // Begin at the toy, then glide with it. Never sweep across the page from the corner.
      hand.getBoundingClientRect();
      shownAt = Date.now(); hand.classList.add('on'); showing = true;
    }
    hand.classList.add('tap');
  }
  function hide() {
    if (!showing && !demoing) return;
    hand.classList.remove('on', 'tap'); showing = false;
    endDemo?.(); endDemo=undefined; demoing = false;
  }

  /* any touch, click or key is the player playing: the hand steps back */
  const wake = () => { lastInput = Date.now(); hide(); };
  const fingers=new Set<number>();
  window.addEventListener('pointerdown', e=>{fingers.add(e.pointerId); wake();}, {capture:true,passive:true});
  for (const ev of ['pointerup','pointercancel'] as const)
    window.addEventListener(ev,e=>{fingers.delete(e.pointerId); wake();},{capture:true,passive:true});
  for (const ev of ['keydown', 'wheel', 'hashchange', 'resize']) window.addEventListener(ev, wake, { capture: true, passive: true });
  const reset = () => { fingers.clear(); wake(); };
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange', reset);

  const visible = (el: Element | null): el is HTMLElement => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    const button = el.closest('button,a') ?? el;
    return !(button as HTMLButtonElement).disabled && !button.closest('[hidden],[inert]') &&
      button.contains(document.elementFromPoint(r.left + .5*r.width,r.top + .55*r.height));
  };
  const centre = (el: HTMLElement): Spot => { const r = el.getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.55, key: (el.getAttribute('aria-label') || el.textContent || el.className).trim().slice(0, 40) }; };
  const first = (...sel: string[]): Spot | null => { for (const s of sel) for (const el of document.querySelectorAll(s)) if (visible(el)) return centre(el as HTMLElement); return null; };
  const onScreen = (p: { x: number; y: number; behind?: boolean } | null) =>
    p && !p.behind && p.x>20 && p.x<innerWidth-20 && p.y>20 && p.y<innerHeight-40 &&
    document.elementFromPoint(p.x,p.y)?.id==='world' ? p : null;

  /** The one thing worth touching next, from what is really on screen and in the game. */
  function target(): Spot | null {
    const room = document.body.dataset.room || '';
    // Only local play, previews and navigation belong here. Never infer a
    // safe action from a button's size, colour or position in a group.
    if (document.querySelector('.veil,#boot') || document.activeElement?.matches('input,textarea,select')) return null;
    const p = player?.empire.commander;
    if (room==='book' && !document.querySelector('.book-page .flow.explored')) {
      const story=first('.book-page .flow');
      if (story) return story;
    }
    if (world.ok && (room === 'bonk' || room === 'book' || room === 'fridge')) {
      const toy = world.current?.guide?.();
      const spot = toy && onScreen(world.toScreen(toy));
      if (spot && world.hit(spot.x,spot.y,true)) return { ...spot, key: 'toy' };
    }
    switch (room) {
      case 'hi':
        return first('.welcome-actions .start-btn .play-mark');
      case 'mat': {
        if (document.querySelector('.mat-grid[open]')) return first('.mat-grid .toy-row button');
        if (document.querySelector('.mat-room.unfolded')) return null;
        const chosen=document.querySelector('.mat-room .toybox button.on');
        const key=chosen?'pat':'winder';
        if (!seen.has('mat:'+key) || (showing && shownKey==='mat:'+key)) {
          const model=world.current?.guide?.();
          const spot=model && onScreen(world.toScreen(model));
          if (spot && world.hit(spot.x,spot.y,true)===(chosen?.getAttribute('data-key') || 'deco:wind'))
            return {...spot,key};
        }
        if (chosen) return first('.mat-room .more-toy');
        if (p && (!player?.owned(p,14) || !player?.owned(p,15))) return first('.mat-room a.fab[href="#/toys"]');
        return first('.mat-room .mat-all','.mat-room .toybox button[data-key]');
      }
      case 'toys': {
        if (document.querySelector('.toy-room .toy-card:not([hidden])'))
          return first('.toy-room .toy-card a[href^="#/play/show-"]');
        if (p) for (const id of [14, 15, 20]) if (!player?.owned(p, id)) { const b = first(`[data-key="toy:${id}"]:not(.off)`); if (b) return b; }
        return first('.toy-room .toy-strip button[data-key]:not(.off)');
      }
      case 'sky': {
        const act = first('.sky-pet .acts a[href^="#/mat/"]', '.sky-pet .acts a[href="#/"]');
        if (act) return act;
        const at = world.current?.guide?.();
        const sp = at ? onScreen(world.toScreen(at)) : null;
        return sp ? { x: sp.x, y: sp.y, key: 'sky-mat' } : first('.sky-dice');
      }
      case 'bonk': return first('.arena-room .strike a[href="#/sky"]', '.arena-room .strike a[href="#/play/39"]');
      case 'fridge': return first('.fridge-room .hatch-button[aria-label="Eggs"]');
      default: return null;
    }
  }

  // Give Play the first turn. If the child stays to watch, show the
  // back-and-forth motion across the wrapping without opening it for them.
  let suggestedPlay=false, suggestedShake=false;
  function parcelDemo() {
    if (!suggestedPlay || suggestedShake || !world.ok || !world.current?.idlePacing ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const anchor=world.current.guide?.();
    const centre=anchor && onScreen(world.toScreen(anchor));
    if (!centre || world.hit(centre.x,centre.y,true)!=='box') return false;
    const span=Math.min(76,innerWidth*.16,centre.x-24,innerWidth-centre.x-24);
    if (span<35 || ![-1,1].every(s=>onScreen({x:centre.x+s*span,y:centre.y}))) return false;
    const start={x:centre.x-span,y:centre.y};
    place(start);
    suggestedShake=demoing=true;
    hand.classList.add('on','drag','tap');
    const travel=hand.animate([0,0,2,0,2,0,0].map(k=>({
      transform:'translate('+(start.x-TIP.x+span*k)+'px,'+(start.y-TIP.y)+'px)', easing:'ease-in-out'
    })),{duration:2040});
    travel.onfinish=wake;
    endDemo=()=>{travel.cancel();hand.classList.remove('drag');};
    return true;
  }

  /** First time on a mat: drag across it (it spins), then pat the Bear (it wiggles). */
  function matDemo(): boolean {
    if (!world.ok || matchMedia('(prefers-reduced-motion: reduce)').matches || store.get(DEMO) || document.body.dataset.room !== 'mat' ||
      document.querySelector('.veil,#boot,.mat-room .toy-card:not([hidden])') || location.hash.startsWith('#/mat/')) return false;
    const p = player?.empire.commander;
    const bear = p ? [...p.structs.values()].find((s) => s.typeId === 1 && !s.destroyed && s.built) : undefined;
    const st=world.current as MatStage | null;
    if (!bear || !st?.anchor) return false;
    const face=()=>{
      const pos=st.anchor(bear.id);
      if (!pos) return null;
      // anchor is the label over the crown. Point at Bear's face.
      pos.y-=.837;
      return onScreen(world.toScreen(pos));
    };
    const bp=face();
    if (!bp || world.hit(bp.x,bp.y,true)!==bear.id) return false;
    const y=[bp.y+52,bp.y,bp.y-52].find(y=>
      [.3,.4,.5,.6,.7].every(x=>onScreen({x:innerWidth*x,y})));
    if (y==null) return false;
    const from={x:innerWidth*.3,y}, to={x:innerWidth*.7,y};
    const at=(a:Spot,b:Spot,t:number)=>{
      const k=t*t*(3-2*t);
      place({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});
    };
    store.set(DEMO,'1');
    demoing=true;
    place(from);
    hand.classList.add('on','drag');
    const start=performance.now();
    let spun=false, pat=false, frame=0;
    const step=(now:number)=>{
      const t=now-start;
      if (world.current!==st || document.querySelector('.veil') || t>4860 ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) { wake(); return; }
      if (t>480 && !spun) { world.nudge(.048); spun=true; }
      if (t<1610) at(from,to,Math.min(1,Math.max(0,(t-380)/1140)));
      else {
        // The mat has moved since the start of the drag.
        const target=face();
        if(!target){ wake(); return; }
        at(to,target,Math.min(1,(t-1610)/743));
        if(t>=2353 && !pat) {
          if(world.hit(target.x,target.y,true)!==bear.id) { wake(); return; }
          hand.classList.add('tap');
          st.hover(bear.id);
          pat=true;
        }
      }
      frame=requestAnimationFrame(step);
    };
    endDemo=()=>{
      cancelAnimationFrame(frame);
      hand.classList.remove('drag');
      if(pat && world.current===st) st.hover(null);
    };
    frame=requestAnimationFrame(step);
    return true;
  }

  setInterval(() => {
    if (document.hidden || demoing || fingers.size) return;
    const room = document.body.dataset.room || '';
    const idle = Date.now() - lastInput;
    if (!showing && idle<IDLE_FIRST) return;
    // something new to touch gets a quick hint; something already shown waits until the player is stuck
    const t = target();
    const key = t ? `${room}:${t.key || ''}` : room;
    // Let the hint step back after two taps, so it never permanently covers a control.
    if (showing && Date.now() - shownAt > 3000) { hide(); lastInput = Date.now(); return; }
    if (showing && t && key === shownKey) { show(t); return; }
    const wait = seen.has(key) ? IDLE : IDLE_FIRST;
    if (idle < wait) { if (showing) hide(); return; }
    if (!showing && !seen.has('demo') && matDemo()) { seen.add('demo'); return; }
    if (!t) { if (showing) hide(); return; }
    if (!showing && room==='hi') {
      if (parcelDemo()) return;
      suggestedPlay=true;
    }
    if (!seen.has(key)) { seen.add(key); store.set(SEEN, [...seen].slice(-80).join(',')); }
    shownKey = key;
    show(t);
  }, 400);
}
