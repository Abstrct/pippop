/* This village belongs to the little builder. A pulled brick leaves a real
 * hole. The neighbours fall to close it, and roofs lift for another storey. */
import * as T from 'three';
import { audio } from '../core/audio';
import { P, confetti, geo, part, plastic, reducedMotion, sharedGeometry, sharedMaterial } from '../world/kit';
import { block, cast, joint, oval } from '../world/craft';
import { blocks, carving, friend, pitch, roof, timber } from './block-shapes';
import { clamp, group, shade } from './land-kit';
import type { Activity, PlayContext, Touch } from './types';

const key='pippop.play.village';
const columns=5, rows=4;
const x=(i:number)=>(i-2)*1.522;
const lane=(v:number)=>clamp(Math.round(v/1.522)+2,0,4);
const base=1.055, front=1.615, back=-.354;
const y=(j:number)=>base+pitch*(j+.5);
const home=()=>[[5,6],[0,4],[1,8,2],[],[0,3]];
function load():number[][] {
  try {
    const data=JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(data) && data.length===columns && data.every(col=>Array.isArray(col) &&
      col.length<=rows && col.every((id,i)=>Number.isInteger(id) && id>=0 && id<=8 && (!roof(id)||i===col.length-1)))) return data;
  } catch { /* Storage can be unavailable in a private window. */ }
  return home();
}

function bench(root:T.Group) {
  // Raised shelf at the back, four recessed sample trays at the front.
  const plinth=joint(root,0,0,back);
  plinth.add(part(geo.box(8.18,1.038,1.83,.186),timber(),0,.528));
  plinth.add(cast('village:base',g=>{
    g.add(block(0xe85925,0,.149,0,8.204,.238,1.874,.106),
      block(0x07989c,0,.751,.017,8.212,.499,1.85,.135));
    for(let i=0;i<columns;i++) {
      g.add(block(P.cream,x(i),.965,0,1.46,.158,1.43,.078),
        oval(P.sun,x(i),.804,.932,.227,.097,.027));
    }
    for(const d of [-1,1]) g.add(oval(0xffe1a1,3.86*d,.738,.91,.1,.105,.045));
  }));
  shade(root,2.31,0,.019,back).scale.set(9.47,3.68,1);
  const tray=joint(root,0,.135,front);
  tray.add(part(geo.box(7.64,.261,1.674,.127),timber()));
  tray.add(cast('village:tray',g=>{
    g.add(block(0xef3546,0,-.037,0,7.674,.124,1.7,.058));
    for(let i=0;i<4;i++) {
      const left=(i-1.5)*1.762;
      g.add(block(0xbd591f,left,.124,0,1.588,.081,1.391,.04),
        block(0xffdf95,left,.154,0,1.474,.073,1.262,.035));
      for(let j=-2;j<=2;j++)g.add(oval(P.cream,left+j*.157,-.039,.856,.025,.026,.019,8));
    }
  }));
  return Array.from({length:columns},(_,i) => {
    const ring=part(geo.ring(.589,.063),plastic(P.sun,{glow:.52}),x(i),base+.054,back);
    ring.rotation.x=-Math.PI/2;
    ring.castShadow=false;
    root.add(ring);
    return ring;
  });
}

interface Brick {
  kind:number;
  node:T.Group;
  hit:T.Mesh;
  eyes?:T.Object3D;
  vy:number;
  jolt:number;
  fly:number;
  origin:T.Vector3;
}
interface Hold {
  piece:Brick;
  from:number;
  index:number;
  well:number;
  target:number;
}
// A finger that lands inside an open arch should still get the block.
function target(parent:T.Group) {
  const hit = new T.Mesh(sharedGeometry('village:pick',()=>new T.BoxGeometry(1.447,pitch,1.316)),
    sharedMaterial('village:invisible',()=>new T.MeshBasicMaterial({visible:false})));
  parent.add(hit);
  return hit;
}

export function make(ctx:PlayContext):Activity {
  const {root}=ctx;
  const rings=bench(root);
  const all=new Map<string,Brick>();
  let seq=0, next=0, lastLand=-1, clock=0;
  const held=new Map<number,Hold>();
  function spawn(kind:number) {
    const id='brick'+seq++;
    const node=carving(kind);
    node.userData.pick=id;
    root.add(node);
    const piece={kind,node,hit:target(node),eyes:node.getObjectByName('eyes'),vy:0,jolt:0,fly:0,origin:new T.Vector3()};
    all.set(id,piece);
    return piece;
  }
  function remove(b:Brick) {
    // All geometries and materials come from the shared kit.
    root.remove(b.node); all.delete(b.node.userData.pick);
  }
  const piles:Brick[][] = load().map((ids,i)=>ids.map((id,j)=>{
    const b=spawn(id);
    b.node.position.set(x(i),y(j),back);
    return b;
  }));
  const wells=blocks.map((choices,i)=>{
    const slot=group(root,(i-1.5)*1.762,.876,front,'well'+i);
    shade(root,.939,slot.position.x,.345,front);
    const pieces=choices.map(id=>{
      const b=carving(id);
      b.visible=false;
      slot.add(b);
      return b;
    });
    pieces[0].visible=true;
    return {slot,pieces,hit:target(slot),at:0,press:0};
  });
  function save() {
    if(held.size) return;
    try { localStorage.setItem(key,JSON.stringify(piles.map(pile=>pile.map(b=>b.kind)))); } catch { /* keep playing */ }
  }
  function retire(piece:Brick) {
    if(reducedMotion()) { remove(piece); return; }
    piece.origin.copy(piece.node.position);
    piece.fly=1;
  }
  function place(piece:Brick, i:number, restore?:number) {
    const pile=piles[i];
    const cap=pile.at(-1);
    // Towers keep their roofs. Exchange a roof in place, or slip a new
    // room beneath it. Even a full tower can always accept another block.
    if (cap && roof(piece.kind) && roof(cap.kind)) retire(pile.pop()!);
    if (pile.length>=rows) retire(pile.shift()!);
    let index=pile.length;
    if (!roof(piece.kind)) {
      if (pile.length && roof(pile[pile.length-1].kind)) index--;
      if (restore!=null) index=Math.min(restore,index);
    }
    pile.splice(index,0,piece);
    piece.vy=0;
    piece.node.scale.setScalar(1);
    piece.jolt=1;
    if (restore==null) {
      piece.node.position.y=Math.max(piece.node.position.y,y(index)+.39);
      if (pile.length===rows && !reducedMotion()) {
        confetti(root,new T.Vector3(x(i),y(index)+.75,back),{n:11,power:2.1,stars:true});
      }
      ctx.sound(friend(piece.kind)?piece.kind===4?'duck':'giggle':'pop');
    }
  }
  function fromWell(i:number) {
    const well=wells[i];
    const b=spawn(blocks[i][well.at]);
    b.node.position.copy(well.slot.position);
    well.press=1;
    return b;
  }
  function turn(i:number) {
    const well=wells[i];
    well.pieces[well.at].visible=false;
    well.at=(well.at+1)%well.pieces.length;
    well.pieces[well.at].visible=true;
  }
  function nearest(i:number) {
    let best=i;
    for(let j=0;j<columns;j++)
      if (piles[j].length*2+Math.abs(j-i)*.6 < piles[best].length*2+Math.abs(best-i)*.6) best=j;
    return best;
  }
  function down(p:Touch) {
    const b=all.get(p.key);
    const w=p.key.startsWith('well')?Number(p.key.slice(4)):-1;
    let from=-1, index=-1, well=w, piece:Brick;
    if(b && !b.fly) {
      from=piles.findIndex(col=>col.includes(b));
      if(from===-1)return;
      index=piles[from].indexOf(b);
      piece=piles[from].splice(index,1)[0];
      // Count the gaps left by earlier fingers in this tower. Until a
      // drop is confirmed each lifted brick still owns its old slot.
      if(held.size) {
        const gaps=[...held.values()].filter(h=>h.from===from).sort((a,b)=>a.index-b.index);
        for(const gap of gaps) if(gap.index<=index) index++;
      }
    } else {
      if(well===-1) well=next++%4;
      piece=fromWell(well);
    }
    const target=w!==-1 ? nearest(lane(p.x)) : lane(p.x);
    held.set(p.id,{piece,from,index,well,target});
    piece.vy=0;
    piece.node.position.z=1.023;
    piece.node.rotation.z=reducedMotion()?0:.109;
    audio.chime('grab');
  }
  function move(p:Touch) {
    const hand=held.get(p.id);
    if(!hand)return;
    const n=hand.piece.node;
    const still=reducedMotion();
    const horiz=clamp(p.x*.934,-3.7,3.7);
    n.rotation.z=still?0:clamp((n.position.x-horiz)*.196,-.34,.34);
    n.position.set(horiz,clamp(p.y+.566,1.04,6.02),1.2);
    if(Math.hypot(p.dx,p.dy)>.258) hand.target=lane(horiz);
  }
  function up(p:Touch,cancelled:boolean) {
    const hand=held.get(p.id);
    if(!hand)return;
    const {piece,from,index,well,target}=hand;
    held.delete(p.id);
    if(cancelled) {
      if(from>=0) {
        let slot=index;
        for(const h of held.values()) if(h.from===from && h.index<index) slot--;
        place(piece,from,slot);
      } else remove(piece);
    } else {
      if(from>=0) for(const h of held.values()) if(h.from===from && h.index>index) h.index--;
      const drag=Math.hypot(p.dx,p.dy)>.267;
      if(from>=0 && (!drag || p.y<.486 || p.dy<-1.47 && p.y<1.05)){
        retire(piece);
        audio.chime('whoosh');
      } else {
        if(well!==-1)turn(well);
        place(piece,drag?lane(p.x*.934):target);
      }
    }
    save();
  }
  return {
    down,move,up,
    targets:()=>[...wells.map(w=>w.hit),...piles.flat().map(b=>b.hit)],
    hint:()=>{
      const i=nearest(2),pile=piles[i];
      if (pile.length===rows) return [pile[1].node.position.clone()];
      const j=!pile.length?0:friend(pile.at(-1)!.kind)?2:pile.length>1?3:1;
      return [wells[j].slot.position.clone(),new T.Vector3(x(i),y(pile.length),back)];
    },
    tick(t,dt){
      clock+=dt;
      const still=reducedMotion();
      for(const [i,well] of wells.entries()){
        well.press=Math.max(0,well.press-dt*3.4);
        well.slot.scale.setScalar(.867-(still?0:well.press*.172));
        well.slot.rotation.y=still?0:Math.sin(t*1.5+i*1.29)*.115;
      }
      for(const ring of rings)ring.visible=false;
      for(const hand of held.values()){
        const ring=rings[hand.target];
        ring.visible=true;
        ring.position.y=base+Math.min(rows-1,piles[hand.target].length)*pitch+.086;
        ring.scale.setScalar(still?1:1+.108*Math.sin(t*9));
      }
      for(let i=0;i<columns;i++){
        const pile=piles[i];
        let floor=base;
        for(let j=0;j<pile.length;j++){
          const b=pile[j],n=b.node,v=n.position;
          const target=floor+pitch/2;
          const follow=still?1:1-Math.exp(-dt*17);
          v.x+=(x(i)-v.x)*follow;
          v.z+=(back-v.z)*follow;
          n.rotation.z*=1-follow;
          if(still) {v.y=target;b.vy=0;}
          else {
            b.vy-=dt*29;
            v.y+=b.vy*dt;
            if(v.y<=target) {
              v.y=target;
              if(b.vy<-2.1) {
                b.vy*=-.216;
                b.jolt=1;
                if(clock-lastLand>.097) {audio.chime('boop');lastLand=clock;}
              } else b.vy=0;
            }
          }
          b.jolt=Math.max(0,b.jolt-4.4*dt);
          const k=still?0:Math.sin(Math.PI*b.jolt);
          n.scale.set(1+.05*k,(friend(b.kind)?1.032:1)-.092*k,1);
          if(b.eyes)b.eyes.scale.y=still?1:Math.min(1,.103+Math.abs((t+i*.839+j*.67)%4.18-.11)*12);
          floor=v.y+pitch/2;
        }
      }
      for(const b of all.values())if(b.fly>0){
        b.fly=Math.max(0,b.fly-2.26*dt);
        if(!b.fly || still) { remove(b);continue; }
        const u=1-b.fly, v=b.node.position;
        v.set(b.origin.x*(1-.179*u),b.origin.y*b.fly+1.3*Math.sin(u*Math.PI),b.origin.z*b.fly+2.276*u);
        b.node.rotation.z=2.61*u*(v.x<0?-1:1);
        b.node.scale.setScalar(1-u*u);
      }
    },
  };
}
