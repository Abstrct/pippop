/* One moving finger, one path. A demonstration is purely visual. Only a real
 * input (including keyboard activation) can pull the levers in the scene. */
import { h } from '../core/dom';
import { reducedMotion } from '../world/kit';
import type { Point } from './types';

const gold = '#ffbe14';
const drops = ['#ff526e',gold,'#38debd','#57b7ff','#ad79ff'];

function at(p: Point) {
  return { left:p.x+'px', top:p.y+'px' };
}

export function showGesture(layer: HTMLElement, a: Point, b?: Point, path?: Point[]) {
  const original = document.querySelector('body > .hand');
  if (!original) return;
  const hand = original.cloneNode(true) as HTMLElement;
  const moving = b && (path || Math.hypot(a.x-b.x,a.y-b.y)>28);
  hand.className = 'hand on play-hand'+(moving?' sliding':' tap');
  const demo = h('div',{class:'play-demo','aria-hidden':'true'});
  const tip = (p:Point) => 'translate('+(p.x-31)+'px,'+(p.y-11)+'px)';
  const from = tip(a);
  hand.style.transform=from;
  if (moving) {
    const end = path?.at(-1) ?? b, lead = path?.at(-2) ?? a;
    const dx = end.x-lead.x, dy = end.y-lead.y;
    const count = path ? path.length-1 : Math.min(16, Math.floor(Math.hypot(dx,dy)/20));
    for(let i=1;i<count;i++) {
      const atPoint = path?.[i] ?? {x:a.x+dx*i/count, y:a.y+dy*i/count};
      demo.append(h('i',{class:'play-drop',style:{...at(atPoint), background:drops[(i-1)%drops.length]}}));
    }
    const stop = h('i',{class:'play-stop',style:{...at(end),rotate:Math.atan2(dy,dx)+'rad'}});
    demo.append(stop);
    if (!reducedMotion()) {
      const to = tip(end);
      // A loop travels through the coloured dots. A straight pull still
      // has one smooth acceleration between its two endpoints.
      const via = path?.slice(1,-1).map((p,i)=>({
        transform:tip(p),opacity:1,offset:.25+.51*(i+1)/count,
      })) ?? [];
      hand.animate([
        {transform:from,opacity:0},{transform:from,opacity:1,offset:.14},
        {transform:from,opacity:1,offset:.25,easing:path?'linear':'ease-in-out'},
        ...via,
        {transform:to,opacity:1,offset:.76},{transform:to,opacity:1,offset:.88},{transform:to,opacity:0},
      ], {duration:1500,iterations:2,fill:'both'});
    }
  }
  demo.append(hand);
  layer.append(demo);
  return demo;
}

/** Leave short coloured trails when dragging. Bounded for ten fingers, even
 * on a high sampling-rate screen. No canvas, readbacks or game hit tests. */
export function touchFeedback(surface: HTMLElement) {
  let serial=0;
  const tips = new Map<number,Point>();
  function show(el: HTMLElement) {
    if (surface.childElementCount>=20) surface.firstElementChild?.remove();
    surface.append(el);
    el.onanimationend = () => el.remove();
  }
  function begin(id: number, x: number, y: number) {
    if (reducedMotion()) return;
    tips.set(id,{x,y});
    show(h('span',{class:'play-pip',style:at({x,y})}));
  }
  function drag(id: number, x: number, y: number) {
    const prev = tips.get(id);
    if (!prev || reducedMotion()) return;
    const dx=x-prev.x, dy=y-prev.y;
    const steps = Math.min(3,Math.floor(Math.hypot(dx,dy)/20));
    if (!steps) return;
    for (let i=0;i<steps;i++) {
      const style = at({x:prev.x+dx*i/steps,y:prev.y+dy*i/steps});
      show(h('i',{class:'play-drop trail', style:{...style,background:drops[serial++ % drops.length]}}));
    }
    prev.x=x; prev.y=y;
  }
  return {
    begin, drag, end:(id:number)=>tips.delete(id),
    clear() { tips.clear(); surface.replaceChildren(); },
  };
}
