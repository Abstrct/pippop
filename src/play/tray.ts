import { h } from '../core/dom';
import { audio } from '../core/audio';
import { icon } from '../ui/icons';
import { fillPicture } from '../ui/portrait';
import { toys, sets } from './catalog';

/** A photograph of the actual plaything, rendered offline. Only the visible
 * tray needs loading. Keep the small vector symbols as a network fallback. */
export function picture(n: number) {
  const [, main, corner] = toys[n-1];
  const art = h('span',{class:'play-art'});
  const photo = h('img',{alt:''});
  photo.draggable=false;
  photo.src = import.meta.env.BASE_URL+'play/'+n+'.webp';
  fillPicture(art,photo,()=>corner ? [icon(main,64),icon(corner,32)] : [icon(main,64)]);
  return art;
}

// The link number is permanent. Travel and daylight follow the actual
// pictures, including the toys added after the first eight on each shelf.
const trays = [
  [1,2,3,4,5,6,7,8,54],
  [9,10,11,12,13,14,15,16,52],
  [17,18,19,20,21,22,23,24,51],
  [25,26,27,28,29,30,31,49,32],
  [33,34,35,36,37,38,39,40,50],
  [41,42,43,44,45,46,47,48,53],
];
// Bear’s bedroom has its own door on every shelf, beside the Book.
const order = trays.flat().flatMap(n=>n===33 ? [33,55] : [n]);

export function trayFor(id: number) {
  if(id===55)return 4;
  return trays.findIndex(ids => ids.includes(id));
}

export function stepToy(id: number, direction: 1 | -1) {
  return order[(order.indexOf(id) + direction + order.length) % order.length];
}

// One invitation, illustrated by the very same photograph as its drawer
// tile. A treasure gets first choice, otherwise follow the current toy.
export function invitation(id:number,kind?:string,aboard?:string) {
  if (aboard && id===35) return 50;
  if (aboard && id===20) return 31;
  if (aboard && id===31) return 38;
  if (aboard && id===38) return 20;
  if (id===18 && kind==='heart')return 33;
  if (kind) {
    if (kind==='cone') return id===35 || id===50 ? 18 : 35;
    if (kind==='flower' || kind==='daisy') return id===20 ? 31 : 20;
    if (kind==='marble' && id===42) return 41;
    if (kind==='marble' || kind==='bead') return id===28 ? 34 : 28;
    if (kind==='key' && id!==19) return 19;
    if (kind==='trumpet' && id!==1) return 1;
    if (kind==='balloon' && id!==16) return 16;
    if (kind==='bowling ball' && id!==34) return 34;
    if (['carrot','radish','turnip'].includes(kind) && id!==44) return 44;
    if (id!==18 && id!==44 && id!==19) return 18;
  }
  const neighbour:Record<number,number>={
    3:33,6:46,10:19,11:48,12:34,13:47,16:31,18:33,19:10,20:31,21:47,22:27,23:34,
    25:30,26:28,27:25,28:42,29:51,30:48,31:49,32:33,33:3,34:42,35:50,36:30,
    38:31,39:40,40:53,41:50,42:28,43:19,44:35,45:51,46:6,47:44,48:51,49:32,
    50:18,51:48,52:31,53:42,54:14,55:33,
  };
  return neighbour[id];
}

export function tray(select: (id: number, invitedBy?:number) => void, dismiss: () => void, book:(page:number)=>void) {
  let current = 0, shelf = 0;
  const tabs = ['Bear','Touch','Surprises','Sounds','Worlds','Make'];
  const pages = h('div',{class:'play-pages'});
  const keys = h('div',{class:'play-keys'});
  const read=h('button',{type:'button',class:'play-round play-book','aria-label':'Book',onclick:()=>book(shelf)},
    h('i',{class:'room-art',style:{'--room':'83.3333%'}}));
  const doors=h('div',{class:'play-doors'},read);
  const drawer = h('div',{class:'play-drawer live',hidden:true,role:'group','aria-label':'All toys'},
    h('div',{class:'play-tray'},pages,keys),doors);
  function page(n: number, direction = 0) {
    shelf = n;
    for (const [i,b] of [...pages.children].entries()) b.setAttribute('aria-pressed',String(i === n));
    const focused = keys.contains(document.activeElement);
    const ids = trays[n];
    keys.replaceChildren(...ids.map(num => {
      const [label] = toys[num-1];
      return h('button',{type:'button',class:'play-key','aria-label':label,'data-toy':num,
        'aria-current':String(current===num),onclick:()=>select(num)},picture(num));
    }));
    if (focused) keys.querySelector('button')?.focus({preventScroll:true});
    keys.style.setProperty('--enter',direction*12+'px');
    if (direction) audio.chime('tap');
  }
  function turn(step: number) {
    page((shelf + step + sets.length) % sets.length,step);
  }
  function open(id: number, pocket?:DOMStringMap, at=trayFor(id), back?:number) {
    current = id;
    doors.replaceChildren(read);
    const visit=back ?? invitation(id,pocket?.contains,pocket?.aboard);
    const door=h('button',{
      type:'button',class:'play-round play-bedroom'+(visit===55?' play-visit':''),
      'aria-label':toys[54][0], 'aria-current':String(id===55),
      onclick:()=>id===55 ? dismiss() : select(55,visit===55?id:undefined),
    },picture(55));
    if (visit===55) door.dataset.visit='55';
    doors.append(door);
    if (visit && visit!==id && visit!==55) doors.append(h('button',{
      type:'button',class:'play-round play-visit','data-visit':visit,'aria-label':toys[visit-1][0],
      onclick:()=>select(visit,id),
    },picture(visit)));
    if (!pages.children.length) sets.forEach((key,i) => pages.append(
      h('button',{type:'button',class:'play-round','aria-label':tabs[i],onclick:()=>page(i,Math.sign(i-shelf))},icon(key,42))));
    page(at);
    drawer.hidden = false;
    (id===55 ? door : keys.querySelector<HTMLElement>('[aria-current=true]') ?? keys.querySelector('button'))?.focus({preventScroll:true});
  }

  // A swipe across the pictures turns the tray. Capture only once the gesture
  // has travelled, so taps and native keyboard button activation still work.
  let start: { id:number; x:number; y:number } | undefined, sliding = false;
  drawer.onpointerdown = e => {
    if (e.isPrimary && e.button===0) {
      sliding = false;
      start = {id:e.pointerId,x:e.clientX,y:e.clientY};
    }
  };
  drawer.onpointermove = e => {
    if (!start || start.id!==e.pointerId || sliding) return;
    const x = Math.abs(e.clientX-start.x);
    if (x>16 && x>Math.abs(e.clientY-start.y)*1.25) {
      drawer.setPointerCapture(e.pointerId);
      sliding = true;
    }
  };
  drawer.onpointerup = e => {
    if (start?.id!==e.pointerId) return;
    const dx = e.clientX-start.x;
    if (sliding && Math.abs(dx)>Math.max(38,Math.abs(e.clientY-start.y))) turn(dx<0?1:-1);
    start = undefined;
  };
  function cancelSwipe() { start=undefined; sliding=false; }
  drawer.onpointercancel = e => { if (start?.id===e.pointerId) cancelSwipe(); };
  drawer.addEventListener('click',e=>{
    if (sliding && e.detail) {
      sliding=false; e.preventDefault(); e.stopPropagation();
    } else if (e.target===drawer) dismiss();
  },true);
  return { drawer, open, turn, cancelSwipe };
}
