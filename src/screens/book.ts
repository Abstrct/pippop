/* Three pop-up stories and a picture dictionary share a stage with
 * a carousel of all the toys. */
import './book.css';
import { observeRoom, roomSpace } from '../ui/room-space';
import { h } from '../core/dom';
import { icon, hasIcon } from '../ui/icons';
import { portrait, storyPortrait } from '../ui/portrait';
import { world } from '../world/world';
import { carousel } from '../world/book';
import { reducedMotion } from '../world/kit';
import { fromDrawer } from '../play/book-trip';
import { audio } from '../core/audio';
import { wallet } from '../wallet/wallet';
import { TOYS, isMatToy } from '../lore';
import { typeOf } from '../data/catalogue';
import type { Ctx, Screen } from './types';

const PAGE_KEY = 'pippop.book.page';
const PICK_KEY = 'pippop.book.pick';
let lastPage=0, lastPick='';

export function book(ctx: Ctx): Screen {
  const trip=fromDrawer(ctx.from);
  const stage = world.renderer ? carousel((id) => showToy(id)) : null;
  const pace = () => { if (stage) stage.idlePacing = wallet.state === 'empty'; };
  pace();
  const unwatch = wallet.onChange(pace);
  world.use(stage);
  const bit = (e: string, size: number) => (e === '>' ? h('span', { class: 'small-word' }, '›') : hasIcon(e) ? icon(e, size) : h('span', { class: 'small-word' }, e));
  // The actors match the moving stage, and rooms use their dock pictures.
  // Keep the action symbols common to the rest of the toy box.
  const picture = (name:string, size:number) => {
    if (name==='bear') return storyPortrait(1,size);
    if (name==='digger') return storyPortrait(14,size);
    if (name==='popper') return storyPortrait(15,size);
    if (name==='mat'||name==='fridge') return h('span', {
      class:'ic room-art', 'aria-hidden':'true', style:{'--room':name==='mat'?'0%':'66.6667%'},
    });
    return icon(name,size);
  };
  // a card answers a tap: it wiggles, squeaks and says its word (unless the sound is off)
  const w = (ic: string | Node, word: string, ...eq: string[]) => h('button', { type: 'button', class: 'wcard', 'aria-label': word, onclick: (e: MouseEvent) => poke(e.currentTarget as HTMLElement, word, e.detail===0) },
    typeof ic==='string' ? picture(ic,56) : ic, h('b', null, word), eq.length ? h('span', { class: 'eq' }, ...eq.map((e) => bit(e, 22))) : null);
  // a flow reads left to right; "a+b" is two symbols that go together (bonk the Bear, grab rocks)
  const flow = (story:number,...xs: string[]) => h('button', { type: 'button', class: 'flow', 'aria-label': xs.filter((x) => x !== '>').join(' then ').replace(/\+/g, ' '),
    onclick: (e: Event) => {
      // Outgoing buttons can still have focus during the page turn.
      if(at!==0)return;
      const row = e.currentTarget as HTMLElement;
      row.classList.add('explored');
      if(stage && world.ok) {
        stage.tell(story,showBeat);
        return;
      }
      audio.chime('pop');
      if (reducedMotion()) return;
      Array.from(row.children).forEach((item, i) => {
        item.getAnimations().forEach(a => a.cancel());
        item.animate([{ transform: 'none' }, { transform: 'translateY(-4px) scale(1.2)' }, { transform: 'none' }], { duration: 340, delay: i * 125 });
      });
    } },
    ...xs.map((x) => (x === '>' ? h('span', { class: 'arrow', 'aria-hidden': 'true' }, '›') : x.includes('+') ? h('span', { class: 'pair' }, ...x.split('+').map((y) => picture(y,44))) : picture(x,52))));
  const grid = (...kids: Node[]) => h('div', { class: 'words-grid' }, ...kids);
  const toyCards = () => Object.entries(TOYS).map(([id, t]) => {
    const c = w(portrait(+id,56), t.word, t.icon, isMatToy(Number(id)) ? 'mat' : 'wagon');
    c.dataset.toy = id;
    return c;
  });

  /* the pages: one at a time, each behind its own coloured tab */
  const pages: { ic: string; word: string; color: string; body: () => Node[] }[] = [
    { ic: 'star', word: 'Play', color: '#FFE08A', body: () => [
      flow(0,'digger', '>', 'rock', '>', 'popper', '>', 'star'),
      flow(1,'star', '>', 'fridge', '>', 'juice', '>', 'make'),
      flow(2,'wagon', '>', 'roll', '>', 'bonk+bear', '>', 'grab+rock')] },
    { ic: 'kid', word: 'Things', color: '#9ED8F5', body: () => [grid(
      w('kid', 'Pet'), w('club', 'Club'), w('mat', 'Mat'), w('wagon', 'Wagon'), w('fridge', 'Fridge'), w('cup', 'Cup'), w('bear', 'Bear', 'heart', '×' + (typeOf(1)?.maxHealth ?? 6)), w('gift', 'Make'))] },
    { ic: 'rock', word: 'Stuff', color: '#FFC08A', body: () => [grid(
      w('star', 'Star', 'lock'), w('rock', 'Rock', 'grab'), w('juice', 'Juice', 'make'), w('wind', 'Wind', 'tick', '>', 'wind'), w('fort', 'Fort', 'grab', 'no'),
      w('heart', 'Heart'), w('tick', 'Tick'), w('key', 'Key'), w('words', 'Words', 'lock'), w('shake', 'Shake', 'tick', '>', 'check'))] },
    { ic: 'make', word: 'Do', color: '#A8E39A', body: () => [grid(
      w('make', 'Make'), w('dig', 'Dig', 'rock'), w('pop', 'Pop', 'rock', '>', 'star'), w('bonk', 'Bonk!'), w('roll', 'Roll', 'wagon'), w('home', 'Home'),
      w('grab', 'Grab', 'rock'), w('hide', 'Hide'), w('peek', 'Peek'), w('nap', 'Nap'), w('wake', 'Wake'), w('hug', 'Hug'), w('free', 'Free'),
      w('hop', 'Hop', 'bear'), w('feed', 'Feed', 'star', '>', 'juice'), w('toss', 'Toss'), w('find', 'Find', 'mat'), w('fill', 'Fill', 'star'), w('take', 'Take', 'star'))] },
    { ic: 'sky', word: 'Up', color: '#C9B5F0', body: () => [grid(w('moon', 'Moon'), w('cloud', 'Sky'), w('grass', 'Grass'), w('tub', 'Tub'))] },
    { ic: 'bear', word: 'Toys', color: '#FFB3C7', body: () => [grid(...toyCards())] },
  ];
  let at = lastPage, pendingToy = '';
  let flip: Animation | undefined;
  try {
    at=Math.max(0,Math.min(pages.length-1,Math.trunc(Number(sessionStorage.getItem(PAGE_KEY)??lastPage))||0));
    lastPick=sessionStorage.getItem(PICK_KEY)??lastPick;
  } catch { /* use this tab's copy */ }

  const tabs = pages.map((pg, i) => h('button', { type: 'button', class: 'book-tab', role: 'tab', id: 'book-tab-'+i,
    'aria-label': pg.word, 'aria-controls': 'book-page', title: pg.word, style: { '--c': pg.color }, onclick: () => turn(i) }, icon(pg.ic, 32)));
  const title = h('h2', { class: 'book-title' });
  const page = h('div', { class: 'book-page', id: 'book-page', role: 'tabpanel', tabindex: '0' });
  const more = h('button', { type: 'button', class: 'round book-more', 'aria-label': 'More' }, icon('go', 30));
  const prev2 = h('button', { type: 'button', class: 'round turn-prev book-turn2', 'aria-label': 'Back', onclick: () => turn(at - 1) });
  const next2 = h('button', { type: 'button', class: 'round turn-next book-turn2', 'aria-label': 'Next', onclick: () => turn(at + 1) });
  const prev = h('button', { type: 'button', class: 'round turn-prev book-turn', 'aria-label': 'Back', onclick: () => turn(at - 1) });
  const next = h('button', { type: 'button', class: 'round turn-next book-turn', 'aria-label': 'Next', onclick: () => turn(at + 1) });
  const show=h('a',{class:'book-show',hidden:true,draggable:false});
  const body = h('div', { class: 'book-body' }, prev, h('div', { class: 'book-leaf' }, title, page, h('div', { class: 'book-foot' }, prev2, more, show, next2)), next);
  const drawer=trip ? h('button',{class:'round book-return',type:'button','aria-label':'Back to all toys',onclick:()=>ctx.go(trip.link)},
    h('span',{class:'book-grid','aria-hidden':'true'},h('i'),h('i'),h('i'),h('i'))) : null;
  const el = h('div', { class: 'book', role: 'region', 'aria-label': 'Book' }, h('div',{class:'book-spine'},drawer,h('div', { class: 'book-tabs', role: 'tablist' }, ...tabs)), body);

  function showBeat(story:number,n:number,ready:boolean) {
    const rows=page.querySelectorAll('.flow');
    rows.forEach((row,j)=>{
      const playing=j===story;
      row.classList.toggle('telling',playing);
      row.setAttribute('aria-pressed',String(playing));
      row.classList.toggle('invited',ready && j===(story+1)%rows.length);
      [...row.children].forEach((el,i)=>el.classList.toggle('playing',playing&&i===2*n));
      if(playing && n===0)row.scrollIntoView({block:'nearest',behavior:'instant'});
    });
  }

  function fill() {
    const pg = pages[at];
    title.replaceChildren(icon(pg.ic, 40), pg.word);
    page.replaceChildren(...pg.body());
    lastPage=at;
    show.hidden=true;
    page.scrollTop = 0;
    if (pendingToy) { highlight(pendingToy); pendingToy = ''; }
    else if (TOYS[+lastPick]) {
      highlight(lastPick,false);
      if(!show.hidden)page.querySelector('.picked')?.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    el.style.setProperty('--c', pg.color);
    tabs.forEach((t, i) => { t.tabIndex = i === at ? 0 : -1; t.setAttribute('aria-selected', String(i === at)); });
    page.setAttribute('aria-labelledby', tabs[at].id);
    prev.disabled = prev2.disabled = at === 0; next.disabled = next2.disabled = at === pages.length - 1;
    try { sessionStorage.setItem(PAGE_KEY, String(at)); } catch { /* fine */ }
    requestAnimationFrame(hint);
  }
  /** Turn to page i: the leaf flips over like a board book's. */
  function turn(i: number, toy = '') {
    if (i === at) { page.scrollTo({ top: 0, behavior: reducedMotion() ? 'instant' : 'smooth' }); return; }
    if (i < 0 || i >= pages.length) return;
    stage?.close();
    const dir = i > at ? 1 : -1;
    flip?.cancel();
    pendingToy = toy;
    at = i;
    audio.chime('whoosh');
    if (reducedMotion()) { fill(); return; }
    const leaf = body.querySelector('.book-leaf') as HTMLElement;
    flip = leaf.animate([{ transform: 'none', opacity: 1 }, { transform: `perspective(900px) rotateY(${-dir * 75}deg)`, opacity: 0 }], { duration: 160, easing: 'ease-in' });
    flip.onfinish = () => {
      fill();
      flip = leaf.animate([{ transform: `perspective(900px) rotateY(${dir * 75}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.3,1.4,.6,1)' });
    };
  }
  /** Under a long page, a bouncing arrow: down while there is more, up (back to the top) at the end. */
  function hint() {
    const long = page.scrollHeight - page.clientHeight > 12;
    const end = page.scrollHeight - page.clientHeight - page.scrollTop <= 12;
    more.classList.toggle('on', long); more.classList.toggle('up', long && end);
    more.setAttribute('aria-label', end ? 'Top' : 'More');
  }
  page.addEventListener('scroll', hint, { passive: true });
  // a wheel anywhere on the book (its title, its edges, its footer) scrolls the page
  el.addEventListener('wheel', (e) => { if (page.contains(e.target as Node)) return; e.preventDefault(); page.scrollBy({ top: e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? page.clientHeight : 1) }); }, { passive: false });   // Firefox counts a wheel in lines
  more.addEventListener('click', () => {
    const top = more.classList.contains('up') ? 0 : page.scrollTop + page.clientHeight - 4;
    page.scrollTo({ top, behavior: reducedMotion() ? 'instant' : 'smooth' });
    audio.chime('tap');
  });
  // Swipe anywhere across the paper, including on a picture. Ignore a
  // second finger, a cancelled scroll and the click following a swipe.
  let swipe: PointerEvent | undefined;
  let suppressClick = false;
  body.addEventListener('pointerdown', (e) => {
    suppressClick = false;
    swipe = e.button === 0 && e.isPrimary ? e : undefined;
  });
  body.addEventListener('click', (e) => {
    if (suppressClick && e.detail) { e.preventDefault(); e.stopPropagation(); }
    suppressClick = false;
  }, true);
  const up = (e: PointerEvent) => {
    if (swipe?.pointerId !== e.pointerId) return;
    const dx = e.clientX - swipe.clientX, dy = e.clientY - swipe.clientY;
    swipe = undefined;
    if (e.type !== 'pointerup' || Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)*1.45) return;
    suppressClick = true;
    turn(at + (dx < 0 ? 1 : -1));
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  // ← → turn pages from anywhere in the room (not while typing); focus follows to the new tab
  const keys = (e: KeyboardEvent) => {
    if (document.querySelector('.veil') || (e.target as HTMLElement | null)?.closest?.('input, textarea')) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const was = at; turn(at + (e.key === 'ArrowRight' ? 1 : -1));
    if (at !== was && el.contains(document.activeElement) && document.activeElement?.classList.contains('book-tab')) tabs[at].focus({ preventScroll: true });
    e.preventDefault();
  };
  window.addEventListener('keydown', keys);

  /** A card's tap: it wiggles and squeaks, and the Book says its word out loud. */
  function poke(c: HTMLElement, word: string, keyboard:boolean) {
    c.classList.remove('wiggle-once'); void c.offsetWidth; c.classList.add('wiggle-once');
    audio.chime('squeak');
    if (c.dataset.toy) {
      stage?.poke(c.dataset.toy);
      highlight(c.dataset.toy, false);
      if(keyboard)show.focus({preventScroll:true});
    }
    if (audio.quiet || !('speechSynthesis' in window)) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(word.replace(/!$/, '')); u.rate = 0.85; u.pitch = 1.3; speechSynthesis.speak(u); } catch { /* no voice */ }
  }

  /** A toy tapped on the carousel: open the Toys page at its card. */
  function showToy(id: string) {
    const toysAt = pages.findIndex((p) => p.word === 'Toys');
    if (at !== toysAt) { turn(toysAt, id); return; }
    if (!page.querySelector('[data-toy]')) { pendingToy = id; return; }
    highlight(id);
  }
  function highlight(id: string, reveal = true) {
    const c = page.querySelector<HTMLElement>(`[data-toy="${id}"]`);
    if (!c) return;
    if (reveal) c.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' });
    page.querySelectorAll('.wcard.picked').forEach((x) => x !== c && x.classList.remove('picked', 'pulse'));
    c.classList.remove('pulse');
    c.classList.add('picked');
    if (reveal) { void c.offsetWidth; c.classList.add('pulse'); }
    lastPick=id;
    show.href='#/play/show-'+id;
    show.setAttribute('aria-label','Play Show with '+TOYS[+id].word);
    show.replaceChildren(portrait(+id,38),h('i',{class:'play-mark'}));
    show.hidden=false;
    try { sessionStorage.setItem(PICK_KEY, id); } catch { /* fine */ }
  }

  /** The carousel rides in the sky the book leaves open. */
  function frame() {
    if (!el.isConnected) return;
    const {above,below} = roomSpace(el);
    const book = el.getBoundingClientRect();
    // On small landscape screens the tabs can extend past the paper.
    // Let the carousel sit next to the page and below the tabs.
    const side = getComputedStyle(el).transform === 'none';
    const tabs = el.firstElementChild!.getBoundingClientRect();
    const top = side && tabs.left < book.left-1 ? tabs.bottom+4 : above-6;
    const edge = document.querySelector('.top-l')!.getBoundingClientRect().left;
    world.frame0(side ? (innerWidth - book.left - edge) / 2 : 0);
    if (stage) stage.view.fitWidth = side ? 12.8 * innerWidth / Math.max(1,book.left-edge) : 13;
    world.frameInset(top,side ? below+8 : innerHeight - book.top + 8);
    // A sideways phone may fit a single row. Carry the story and its
    // highlighted picture together through a change of orientation.
    const row=page.querySelector('.flow.telling, .wcard.picked');
    if (row) {
      const r=row.getBoundingClientRect(), clip=page.getBoundingClientRect();
      if (r.top < clip.top || r.bottom > clip.bottom)
        row.scrollIntoView({ block:'nearest', behavior:'instant' });
    }
    hint();
  }
  window.addEventListener('resize', frame);
  const observer = observeRoom(frame, el, page);
  fill();
  queueMicrotask(()=>{
    if(!el.isConnected)return;
    frame();
    if (!show.hidden) {
      stage?.poke(lastPick);
      if(ctx.from==='#/play/show-'+lastPick)show.focus({preventScroll:true});
    }
  });
  requestAnimationFrame(frame);
  return { el, title: 'Book', leave() {
    unwatch();
    flip?.cancel(); observer.disconnect();
    window.removeEventListener('resize', frame);
    window.removeEventListener('keydown', keys);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    world.frame0(0); world.frameInset(0, 0);
    try { speechSynthesis.cancel(); } catch { /* none */ }
  } };
}
