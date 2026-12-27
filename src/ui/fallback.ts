/* The picture box lives in the same space as the usual stage. Its three
 * plungers work on a browser with no WebGL, even if the photos fail too. */
import { h } from '../core/dom';
import { audio } from '../core/audio';
import { paintSky } from '../world/clouds';
import { reducedMotion } from '../world/kit';
import { world } from '../world/world';
import { icon } from './icons';
import { fillPicture, portrait } from './portrait';
import './fallback.css';

const friends = [11, 17, 14, 6, 18, 8, 22, 12, 3, 13, 21, 15, 4, 16, 5, 10, 20, 7, 9, 2];
const lead: Record<string,number> = { sky: 2, bonk: 19, fridge: 18, book: 8 };
const sounds = ['pop','boing','squeak'] as const;

// The photos are square, but an aeroplane has a lot more air around
// it than a teddy. Rest the visible feet on the plunger in either case.
const margins = new Map<string,number>();
function seated(art:Element,tile=0) {
  const image = art instanceof HTMLImageElement ? art : art.querySelector('img');
  if (!image || !(art instanceof HTMLElement) || new URL(image.src).origin!==location.origin) return art;
  const key = image.src+':'+tile;
  const fit = () => {
    let margin = margins.get(key);
    if (margin===undefined) {
      const c = document.createElement('canvas');
      c.width=c.height=48;
      const size = image.naturalWidth/(tile?6:1), i=Math.max(0,tile-1);
      // Sample over the plinth, ignoring accessories off to one side.
      let pixels: Uint8ClampedArray;
      try {
        const x = c.getContext('2d');
        if (!x) return;
        x.drawImage(image,i%6*size,Math.floor(i/6)*size,size,size,0,0,48,48);
        pixels=x.getImageData(9,0,30,48).data;
      } catch { return; } // A failed device or privacy setting can disable canvas reads.
      let p=pixels.length-1;
      while (p>3 && pixels[p]<96) p-=4;
      margin=Math.min(30,1+(47-Math.floor(p/(30*4)))*100/48);
      margins.set(key,margin);
    }
    art.style.translate='0 '+margin+'%';
  };
  if (image.complete && image.naturalWidth) fit();
  else image.addEventListener('load',fit,{once:true});
  return art;
}

export function paperStage(screen: HTMLElement) {
  const room = document.body.dataset.room;
  const surface = screen.querySelector<HTMLElement>('.play-surface');
  const parcel = screen.querySelector<HTMLElement>('.parcel-key');
  // The paper box temporarily owns the gift's space and its keyboard action.
  if (parcel) parcel.inert=true;
  const sky = h('canvas',{class:'paper-sky','aria-hidden':'true'});
  const figures = ['heart','star','flower'].map(symbol => {
    const puppet = h('div',{class:'paper-puppet'});
    const spring = h('div',{class:'paper-spring'}, ...Array.from({length:5},()=>h('i')));
    const key = h('div',{class:'paper-key'}, icon(symbol,44));
    return {puppet,spring,key,slot:h('div',{class:'paper-slot'},spring,puppet,key)};
  });
  const box = h('div',{class:'paper-box'},h('div',{class:'paper-case'}),...figures.map(f=>f.slot));
  const layer = h('div',{class:'paper-space'},box);
  const burst = h('div',{class:'paper-sparks','aria-hidden':'true'});
  document.body.append(sky,layer,burst);
  world.fitPaper(layer);
  const controller = new AbortController();
  const {signal} = controller;
  function backdrop() {
    if (!innerWidth || !innerHeight) return;
    const scale = Math.min(devicePixelRatio || 1, 2, 2048 / Math.max(innerWidth,innerHeight));
    const w = Math.round(innerWidth*scale), height = Math.round(innerHeight*scale);
    if (sky.width===w && sky.height===height) return;
    let c;
    try { c = sky.getContext('2d',{alpha:false}); } catch { return; }
    if (!c) return;
    paintSky(c,w,height);
    c.fillStyle = '#ffffffc4';
    for (let i=1;i<=55;i++) {
      const x=w*((i*.618+.147)%1), y=height*((i*.376249+.222)%1);
      const r=scale*(i%5===0 ? 4.5 : .95);
      c.beginPath();
      c.moveTo(x-r,y);
      c.quadraticCurveTo(x,y,x,y-r); c.quadraticCurveTo(x,y,x+r,y);
      c.quadraticCurveTo(x,y,x,y+r); c.quadraticCurveTo(x,y,x-r,y);
      c.fill();
    }
  }
  backdrop();
  window.addEventListener('resize',backdrop,{signal});

  // A change of picture in the tray brings two different friends with it.
  let buddy = 0, lit = 0, next = 1, shown = '';
  const last = [-Infinity,-Infinity,-Infinity];
  const friend = () => {
    const id = friends[buddy++ % friends.length];
    return seated(portrait(id,144),id);
  };
  const held = new Map<number,number>();
  function settle() {
    held.clear();
    box.classList.remove('teach');
    for (const zone of [box,burst]) zone.getAnimations({subtree:true}).forEach(a=>a.cancel());
    burst.replaceChildren();
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{ if (e.matches) settle(); },{signal});
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) settle(); },{signal});
  function fill() {
    const key = room==='toys' ? location.hash : screen.dataset.toy ?? 'hello';
    if (shown===key) return;
    shown=key;
    settle();
    next = 1;
    last.fill(-Infinity);
    box.classList.toggle('teach',!!surface);
    const id = Number(screen.dataset.toy);
    buddy = (id || 0) * 3;
    lit = 0;
    for (const f of figures) f.key.classList.remove('lit');
    const toyId = Number(location.hash.split('/')[2]);
    const detail = room==='toys' && Number.isInteger(toyId) && toyId>=1 && toyId<=22;
    layer.classList.toggle('paper-detail',detail);
    const hero = detail ? toyId : lead[room || ''] || 1;
    const centre = figures[1].puppet;
    if ((surface && id) || room==='hi') {
      const img = h('img',{alt:''});
      img.draggable=false;
      img.src = import.meta.env.BASE_URL+'play/'+(id || 1)+'.webp';
      seated(img);
      fillPicture(centre,img,()=>[surface ? icon(screen.dataset.toyIcon || 'bear',144) : seated(portrait(1,144),1)]);
    } else centre.replaceChildren(seated(portrait(hero,144),hero));
    for (const i of [0,2]) figures[i].puppet.replaceChildren(friend());
  }
  const observer = new MutationObserver(fill);
  observer.observe(screen,room==='toys'
    ? {subtree:true,childList:true,attributes:true,attributeFilter:['aria-selected']}
    : {attributes:true,attributeFilter:['data-toy']});
  fill();

  function spray(x:number,y:number,all:boolean) {
    if (reducedMotion()) return;
    const n = all ? 15 : 5;
    for (let i=0;i<n;i++) {
      if (burst.childElementCount>=30) {
        const old=burst.firstElementChild!;
        old.getAnimations().forEach(a=>a.cancel());
        old.remove();
      }
      const spark = h('i',{style:{left:x+'px',top:y+'px'}});
      burst.append(spark);
      const a = .4 + (Math.PI-.8)*i/(n-1), r = (all?160:88)*(.6+Math.random()*.7);
      const vx = Math.cos(a)*r, vy = (1+Math.sin(a))*r;
      const arc = Array.from({length:9},(_,j)=>{
        const t=j/8;
        return {transform:'translate('+vx*t+'px,'+(t*(1.64*r*t-vy))+'px) rotate('+t*285+'deg)',
          opacity:Math.min(1,(1-t)*3)};
      });
      spark.animate(arc, (all?865:555)*(.87+Math.random()*.26)).onfinish=()=>spark.remove();
    }
  }
  function press(i:number,x:number,y:number) {
    const now=performance.now();
    if (now-last[i]<70) return;
    last[i]=now;
    box.classList.remove('teach');
    if (lit===7) lit=0;
    lit |= 1<<i;
    const all = lit===7, still = reducedMotion();
    audio.chime(sounds[i]);
    if (still && i===1) figures[0].puppet.replaceChildren(friend());
    for (const [j,{puppet,spring,key}] of figures.entries()) {
      key.classList.toggle('lit',!!(lit & (1<<j)));
      if (i!==j && !all) continue;
      if (j!==1 && i===j) puppet.replaceChildren(friend());
      if (still) continue;
      for (const el of [puppet,spring,key]) el.getAnimations().forEach(a=>a.cancel());
      key.animate([{transform:'translateY(8%) scale(.94)'},{transform:'none'}],{duration:250,easing:'ease-out'});
      const bounce = {duration:480,easing:'ease-out'};
      spring.animate([{transform:'scaleY(.86)'},{transform:'scaleY(1.68)'},{transform:'scaleY(.93)'},{transform:'none'}],bounce);
      puppet.animate([
        {transform:'scale(1.08,.87)'}, {transform:'translateY(-5.4cqw) rotate('+(j===2?9:-9)+'deg)'},
        {transform:'scale(1.07,.92)'}, {transform:'none'},
      ],bounce);
    }
    spray(x,y,all);
  }

  // Use the playroom's existing focus target and leave its navigation,
  // volume and tray buttons above this toy.
  const input = surface ?? box;
  if (!surface) {
    box.setAttribute('role','button');
    box.setAttribute('aria-label','Pop the toys');
    box.tabIndex=0;
    box.onkeydown=e=>{
      if (e.key===' ' || e.key==='Enter') { e.preventDefault(); if (!e.repeat) box.click(); }
    };
  }
  const move = (e:PointerEvent) => {
    if (surface?.inert || document.hidden) { held.clear(); return; }
    const prev=held.get(e.pointerId);
    if (prev==null) return;
    const r=box.getBoundingClientRect();
    if (!r.width) return;
    const x = (e.clientX-r.left)/r.width;
    const i = x<.28 ? 0 : x>.72 ? 2 : 1;
    if (i===prev) return;
    held.set(e.pointerId,i);
    if (prev>=0 && Math.abs(i-prev)===2) press(1,r.left+r.width/2,e.clientY);
    press(i,e.clientX,e.clientY);
  };
  input.addEventListener('pointerdown',e=>{
    if (e.button!==0 || held.size>=10) return;
    input.setPointerCapture(e.pointerId);
    held.set(e.pointerId,-1);
    move(e);
  },{signal});
  input.addEventListener('pointermove',move,{signal});
  for (const type of ['pointerup','pointercancel','lostpointercapture'] as const)
    input.addEventListener(type,e=>held.delete(e.pointerId),{signal});
  window.addEventListener('blur',()=>held.clear(),{signal});
  input.addEventListener('click',e=>{
    if (e.detail) return;
    const r=figures[next].puppet.getBoundingClientRect();
    press(next,r.left+r.width/2,r.top+r.height/2);
    next=(next+1)%3;
  },{signal});
  return () => {
    controller.abort(); observer.disconnect();
    if (parcel) {
      parcel.inert=false;
      if (document.activeElement===box) parcel.focus({preventScroll:true});
    }
    settle();
    world.fitPaper(null);
    sky.remove(); layer.remove(); burst.remove();
  };
}
