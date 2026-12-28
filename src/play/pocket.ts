/* Carry a miniature from one toy to another. The pocket itself is in the
 * safe area with the controls, its contents live under the stage lights. */
import * as T from 'three';
import { h } from '../core/dom';
import { audio } from '../core/audio';
import { confetti, reducedMotion } from '../world/kit';
import { remember } from './memory';
import { copyOf, miniature, savedTreasure, type Treasure } from './souvenir';
import type { Activity, Point, Touch } from './types';

const {sin,PI}=Math;
const clamp=(x:number)=>T.MathUtils.clamp(x,0,1);
const smooth=(x:number)=>x*x*(3-2*x);
const v=()=>new T.Vector3();
type Catch = ReturnType<NonNullable<Activity['receive']>>;
type Rider = {
  toy: Treasure;
  item: ReturnType<typeof miniature>;
  path: NonNullable<Catch>;
};

// The shape, brass studs and stitching echo the real pocket in Bear's lap.
const patch=`<svg viewBox="0 0 70 74" aria-hidden="true">
 <defs><linearGradient id="pocket-seam" x2="0" y2="1"><stop stop-color="#319aff"/><stop offset="1" stop-color="#0555cd"/></linearGradient></defs>
 <path d="M6 23H64L61 56Q60 62 35 69Q10 62 9 56Z" stroke="#187ec3" stroke-width="5" fill="#006adb" stroke-linejoin="round"/>
 <path d="M6 22H64L61 54Q60 60 35 66Q10 60 9 54Z" stroke="white" stroke-width="4" fill="url(#pocket-seam)" stroke-linejoin="round"/>
 <path d="M13 32L15 52Q16 56 35 61Q54 56 55 52L57 32" stroke="#fffada" stroke-width="1.9" stroke-dasharray="3 4" stroke-linecap="round" fill="none"/>
 <rect x="3" y="17" rx="6" width="64" height="14" fill="#37d1ff" stroke="white" stroke-width="3"/>
 <path stroke="#108ae9" stroke-width="3" stroke-linecap="round" d="M8 28H62"/>
 <circle cx="12" cy="23" r="3.6" fill="#ffb000"/><circle cx="58" cy="23" r="3.6" fill="#ffb000"/>
 <path fill="#ff2456" stroke="#fff7d9" stroke-width="2.8" d="M35 38C25 28 14 44 35 55C56 44 45 28 35 38Z"/>
 <path d="M27 41Q27 38 30 38" stroke="#ffafb7" stroke-width="2.5" stroke-linecap="round" fill="none"/>
</svg>`;

export function pocket(id:number, root:T.Group, layer:T.Group, head:HTMLElement,
    camera:T.PerspectiveCamera, activity:Activity, wake:()=>void, invite:()=>void, fromTrain:boolean) {
  const button=h('button',{type:'button',class:'play-pocket'});
  button.innerHTML=patch;
  head.append(button);
  const start=v(), goal=v(), finger=v(), pos=v(), lip=v(), sample=v();
  let stored=savedTreasure(), item:ReturnType<typeof miniature>|undefined;
  // A rider belongs to the train or to Duck until picked up. The same
  // passenger boards Express. At the gift table it hops into a free pocket.
  const rail=id===35, duck=id===20 || id===31 || id===38;
  const seat=rail?'passenger':duck?'duckling':undefined;
  if (id===18 && (!stored || fromTrain)) {
    // Coming straight from the train, offer the passenger we just saw.
    // If the pocket is full, its other treasure gets the vacated seat.
    const arrived=savedTreasure('passenger');
    if (arrived) {
      remember('passenger',stored??null);
      stored=arrived; remember('keepsake',stored);
    }
  }
  let rider:Rider|undefined;
  let phase:'empty'|'store'|'peek'|'held'|'flight'|'land' = stored?'peek':'empty';
  let t=0, time=0, beat=0, size=.95, firstSize=0;
  let delivery:Catch|undefined;
  let cleanup:(()=>void)|undefined;
  let grip:{id:number; x:number; y:number; moved:boolean}|undefined;
  let frame:DOMRect|undefined;
  let learned=false;
  let returning:number|undefined;
  let liftingRider:number|undefined;
  function label() {
    if (stored) button.dataset.contains=stored.kind;
    else delete button.dataset.contains;
    if (rider) button.dataset.aboard=rider.toy.kind;
    else delete button.dataset.aboard;
    button.setAttribute('aria-label',stored?'Take out '+stored.kind:rider?'Bring back '+rider.toy.kind:'Keep a little toy');
  }
  function receive(kind:string) {
    return activity.receive?.(kind==='daisy'?'flower':kind==='pink feather'?'feather':kind);
  }
  function ensure() {
    if (!stored || item) return;
    item=miniature(stored);
    layer.add(item.root);
  }
  if (seat) {
    const toy=savedTreasure(seat), path=toy && receive(toy.kind);
    if (toy && path?.action==='ride') {
      rider={toy,item:miniature(toy),path};
      layer.add(rider.item.root);
    }
  }
  label();
  function rect(){return frame ??=button.getBoundingClientRect();}
  // Exact pixel alignment even with a shifted or cropped view.
  function under(out:T.Vector3,x:number,y:number,z=3.65) {
    out.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(camera).sub(camera.position);
    return out.multiplyScalar((z-camera.position.z)/out.z).add(camera.position);
  }
  function opening() {
    const r=rect();
    under(lip,r.x+r.width*.5,r.y+r.height*.148);
    const scale=stored?.topping==null ? .516 : .405;
    return under(sample,r.x+r.width*(.5+scale),r.y+r.height*.148).distanceTo(lip);
  }
  // A thumb often rolls a few pixels as it lifts. Once the seam has
  // lit up, give that same finger a little extra room for the release.
  let nearUntil=0, nearFinger:number|undefined;
  function clearTracking(){
    nearFinger=undefined;
    button.classList.remove('hungry');
  }
  function over(x:number,y:number,grace=0) {
    const r=rect(), d=Math.max(39,r.width*.84)+grace;
    return Math.hypot(x-(r.x+r.width/2),y-(r.y+r.height/2))<d;
  }
  function pulse() {
    if (reducedMotion()) return;
    button.getAnimations().forEach(a=>a.cancel());
    button.animate([{transform:'scale(1)'},{transform:'scale(1.22,.82) rotate(6deg)',offset:.27},
      {transform:'scale(.91,1.13) rotate(-6deg)',offset:.56},{transform:'scale(1)'}],{duration:410});
  }
  function gift(p?:Touch) {
    const key=activity.pocketKey?.(p?.id ?? -1) ?? p?.key ?? '';
    const toy=copyOf(id,key,root);
    toy.tint=activity.pocketTint?.(p?.id) ?? toy.tint;
    return toy;
  }
  function reclaim() {
    if (!rider || !seat) return;
    stored=rider.toy; item=rider.item;
    pos.copy(item.root.position); size=item.root.scale.x;
    rider=undefined; delivery=undefined;
    remember('keepsake',stored); remember(seat,null); label();
    start.copy(pos); firstSize=size; phase='store'; t=0;
    audio.material('rattle',.71);
  }
  function take(p?:Touch,from?:Point) {
    if (grip) return;
    if (rider && !p) { reclaim(); return; }
    if (item) { item.dispose();item=undefined; }
    stored=gift(p);
    remember('keepsake',stored);
    label(); ensure(); rect();
    delivery=undefined;
    if (from) under(start,from.x,from.y);
    else start.set(0,2.35,2.32);
    firstSize=1.29;
    phase='store';t=0;learned=true;
    audio.material('rattle',.77);
    pulse();
  }

  function drop(at?:Point, fromLap=false) {
    if (!stored) { take(); return; }
    ensure();
    opening();
    if (fromLap) { start.set(0,1.31,1.06);firstSize=.29; }
    else if (at) { start.copy(finger);firstSize=1.23; }
    else { start.copy(lip); firstSize=opening(); }
    const kind=stored.kind;
    const dest=at?under(v(),at.x,at.y,2.5):v().set(0,2.25,2.5);
    dest.x=T.MathUtils.clamp(dest.x,-3.29,3.29);
    dest.y=T.MathUtils.clamp(dest.y,.45,3.85);
    delivery=receive(kind)??{
      action:'bounce',beats:3,returnToPocket:true,
      to(p,i) {
        p.set(T.MathUtils.clamp(dest.x+(i-1)*.91,-3,3),Math.max(.32,dest.y-i*.95),dest.z);
      },
      onLand(step) {
        if (step===0) audio.chime(kind==='duck'?'squeak':kind==='heart'?'hug':'boing');
        else audio.material(kind==='marble'?'glass':kind==='bear'?'plush':'rubber',.85-step*.23);
      },
    };
    beat=0;t=0;phase='flight'; learned=true;
    audio.material('plush',.68); pulse();
  }
  function enabled() {
    return liftingRider===undefined && !head.inert && !button.disabled && !button.hidden;
  }
  function cancel() {
    liftingRider=undefined;
    returning=undefined;
    if (grip&&phase==='held') phase=stored?'peek':'empty';
    grip=undefined;
    clearTracking();
    frame=undefined;
  }
  button.onpointerdown=e=>{
    if (!enabled()||e.button!==0||!e.isPrimary||grip) return;
    wake();
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    button.setPointerCapture(e.pointerId);
  };
  button.onpointermove=e=>{
    if (!grip || e.pointerId!==grip.id) return;
    if (!grip.moved && Math.hypot(e.clientX-grip.x,e.clientY-grip.y)<10) return;
    if (!grip.moved) {
      if (!stored && !rider) {
        item?.dispose();item=undefined;
        stored=gift();remember('keepsake',stored);label();
      }
      ensure(); opening(); pos.copy(lip);
      phase='held';t=0;grip.moved=true;
      audio.material('paper');
    }
    under(finger,e.clientX,e.clientY-17);
  };
  button.onpointerup=e=>{
    if (grip?.id!==e.pointerId) return;
    const moved=grip.moved;
    grip=undefined;
    // A passenger stays on its seat if the browser cancels this drag.
    if (moved && rider && !stored) reclaim();
    if (moved&&over(e.clientX,e.clientY)) {phase='peek';pulse();}
    else { if(moved)under(finger,e.clientX,e.clientY-17);drop(moved?{x:e.clientX,y:e.clientY}:undefined); }
    wake();
  };
  // An assistive click has no corresponding pointer sequence.
  button.onclick=e=>{if (e.detail===0&&enabled()){wake();drop();}};
  button.onlostpointercapture=button.onpointercancel=e=>{if (grip?.id===e.pointerId) cancel();};
  function land() {
    const path=delivery!;
    path.onLand?.(beat);
    if (beat++===0) {
      if (path.exchangeForCone) {
        // Commit the recipe at contact. The next touch may already be
        // changing flavours, or the train may leave before the return arc.
        stored=gift();remember('keepsake',stored);label();
        item?.dispose();item=undefined;ensure();
        returnHome();
        return;
      }
      cleanup?.();
      cleanup=confetti(layer,pos.clone(),{n:10,power:1.96,stars:true});
      if (!path.returnToPocket) {
        if (seat && path.action==='ride' && stored && item) {
          // One seat, one pocket. The previous passenger comes home along
          // the same arc, even if we came in carrying something else.
          const before=rider;
          rider={toy:stored,item,path};
          remember(seat,stored);
          stored=before?.toy; item=before?.item;
          remember('keepsake',stored??null);label();
          if (before) {
            pos.copy(before.item.root.position);size=before.item.root.scale.x;
            returnHome();
          } else { phase='empty'; delivery=undefined; }
          invite();
          return;
        }
        stored=undefined;remember('keepsake',null);label();
        if(id===18) invite();
      }
    }
    if (beat<(path.beats??1)) {
      start.copy(pos);firstSize=size; t=0;
    } else { phase='land'; t=0; }
  }
  function returnHome(){
    if(!item)return;
    start.copy(pos);firstSize=size;
    item.root.position.copy(pos);item.root.scale.setScalar(size);
    phase='store';delivery=undefined;t=0;
  }
  function tick(dt:number) {
    if (phase==='empty' && !rider) return;
    const still=reducedMotion();
    t+=dt;time+=dt;
    const lifting=phase==='held' && !stored;
    if (rider && !lifting) {
      const {root}=rider.item, {path}=rider;
      path.to(root.position,0);
      const r=path.size??1.18;
      if(liftingRider===undefined)root.scale.setScalar(r);
      else root.scale.set(r*1.11,r*.89,r);
      root.rotation.set(.025,still?-.28:-.3+.26*sin(time*3.1),still?0:.14*sin(time*6));
      path.orient?.(root.rotation);
    }
    if (phase==='empty') return;
    ensure();
    const obj=lifting?rider?.item.root:item?.root;
    if (!obj) return;
    let tilt=-.19, squash=0;
    if (phase==='peek' || phase==='store') {
      const fit=opening(), progress=phase==='peek'||still?1:clamp(t/.58);
      const k=smooth(progress);
      pos.lerpVectors(start,lip,k);pos.y+=sin(progress*PI)*.92;
      size=T.MathUtils.lerp(firstSize,fit,k)+sin(PI*k)*.33;
      tilt+=still?0:.15*sin(time*3.6)+.58*sin(k*PI*2);
      if (k===1 && phase==='store') {phase='peek';pulse();audio.material('plush');invite();}
    } else if (phase==='held') {
      pos.lerp(finger,still?1:1-Math.exp(-dt*34)); size=1.23;
    } else if (delivery) {
      size=delivery.size??1.18;
      if (phase==='flight') {
        const u=still?1:clamp(t/(beat?.32:.48)), k=beat?u:smooth(u);
        delivery.to(goal,beat);
        pos.lerpVectors(start,goal,k);pos.y+=sin(u*PI)*(beat?1.27:.84);
        size=T.MathUtils.lerp(firstSize,size,k)+.31*sin(PI*u);
        tilt+=still?0:.42*sin(PI*2*k);
        if (u===1) land();
      } else {
        const ride=delivery.action==='ride', bite=delivery.action==='bite';
        const delay=delivery.returnDelay;
        const duration=delivery.returnToPocket ? (typeof delay==='function'?delay():delay??.24)
          : ride?Infinity:bite?.26:delivery.action==='drop'?.12:1.1;
        if (delivery.returnToPocket && t>=duration) {
          returnHome();return;
        }
        if (t>=duration) { item?.dispose();item=delivery=undefined;phase='empty';return; }
        delivery.to(pos,beat-1);
        if (ride) tilt=still?0:.14*sin(time*6);
        squash=still?0:.32*sin(PI*clamp(t/.23));
        if (!ride && !delivery.returnToPocket) size*=1-smooth(clamp((t/duration-.55)/.45));
      }
    }
    obj.position.copy(pos);
    obj.scale.set(size*(1+squash),size*(1-squash),size);
    obj.rotation.set(.025,still?-.28:-.3+.26*sin(time*3.1),tilt);
    if (phase==='land') delivery?.orient?.(obj.rotation);
  }
  return {
    button,tick,cancel,
    fit() {
      // The stage can be paused behind the tray when the phone turns.
      // Reproject the lip without advancing or completing a delivery.
      frame=undefined;
      if(phase==='peek'||phase==='store')tick(0);
    },
    get full() { return !!stored; },
    get busy() { return !!grip || liftingRider!==undefined || phase==='flight' || phase==='store'; },
    hint() {
      if (learned || !enabled()) return;
      const r=rect();
      return {x:r.x+r.width*.5,y:r.y+r.height*.54};
    },
    lap(p:Touch) {
      // Project from the prop to the same z=0 touch plane as the toy.
      returning=undefined;
      const passenger=rider?.item.root;
      if (!grip && (passenger || delivery?.returnToPocket && phase==='land')) {
        const c=camera.position, at=passenger?.position??pos, k=c.z/(c.z-at.z);
        if (Math.hypot(p.x-c.x-(at.x-c.x)*k,p.y-c.y-(at.y-c.y)*k)<.67*(passenger?.scale.x??size)*k) {
          if(passenger) {
            // Squish on contact. Wait for release before moving either
            // treasure so an interrupted tap never empties the seat.
            if (liftingRider===undefined && phase!=='flight') liftingRider=p.id;
            return true;
          }
          // The child can still wind the key or pull the zip. Remember
          // this hand only if it completes a drag to the stitching.
          returning=p.id;
        }
      }
      if (id!==8||!stored||grip||p.key!=='pocket'||phase!=='peek') return false;
      drop(undefined,true);return true;
    },
    release(p:Touch,cancelled:boolean) {
      if (p.id!==liftingRider) return;
      liftingRider=undefined;
      if (cancelled || !rider) return;
      if (stored) drop(); else reclaim();
    },
    clearTracking,
    tracking(id:number,x:number,y:number) {
      const inside=over(x,y), now=performance.now();
      if(inside){nearFinger=id;nearUntil=now+115;}
      button.classList.toggle('hungry',inside || (nearFinger===id && now<nearUntil && over(x,y,14)));
    },
    tuck(p:Touch,x:number,y:number,sx:number,sy:number) {
      const grace=nearFinger===p.id && performance.now()<nearUntil ? 14 : 0;
      clearTracking();
      if (grip || liftingRider!==undefined || !over(x,y,grace)) return false;
      if(returning===p.id && stored) {
        if(phase!=='peek')returnHome();
        returning=undefined;
      } else take(p,{x:sx,y:sy});
      return true;
    },
    dispose() { cancel();cleanup?.();item?.dispose();rider?.item.dispose();button.remove(); },
  };
}
