/* This village belongs to the little builder. A pulled brick leaves a real
 * hole. The neighbours fall to close it, and roofs lift for another storey. */
import * as T from 'three';
import { audio } from '../core/audio';
import { P, confetti, geo, heartGeo, part, plastic, reducedMotion, sharedGeometry, sharedMaterial } from '../world/kit';
import { block, cast, joint, oval } from '../world/craft';
import { blocks, carving, columns, rows, friend, pitch, roof, timber, village } from './block-shapes';
import { clamp, group, shade } from './land-kit';
import { blockColours, favouriteColour, recall, remember } from './memory';
import type { Activity, PlayContext, Touch } from './types';

const x=(i:number)=>(i-2)*1.522;
const lane=(v:number)=>clamp(Math.round(v/1.522)+2,0,4);
const base=1.055, front=1.615, back=-.354;
const y=(j:number)=>base+pitch*(j+.5);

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
  well:number;
  grip:'free'|'pressed'|'lifted';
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
  const colour=favouriteColour(P.red);
  const hearts=rings.map(()=>{
    const node=part(heartGeo(),plastic(P.cream));
    node.add(part(heartGeo(),plastic(colour),0,0,.105,.81));
    node.visible=false;
    root.add(node);
    return {node,life:0};
  });
  const all=new Map<string,Brick>();
  let seq=0, next=0, lastLand=-1, clock=0, tunnel=0;
  const held=new Map<number,Hold>();
  function spawn(kind:number) {
    const id='brick'+seq++;
    const node=carving(kind);
    node.userData.pick=id;
    root.add(node);
    const well=blocks.findIndex(ids=>ids.includes(kind));
    const piece:Brick={kind,well,grip:'free',node,hit:target(node),eyes:node.getObjectByName('eyes'),vy:0,jolt:0,fly:0,origin:new T.Vector3()};
    all.set(id,piece);
    return piece;
  }
  function remove(b:Brick) {
    // All geometries and materials come from the shared kit.
    root.remove(b.node); all.delete(b.node.userData.pick);
  }
  const piles:Brick[][] = village().map((ids,i)=>ids.map((id,j)=>{
    const b=spawn(id);
    b.node.position.set(x(i),y(j),back);
    return b;
  }));
  const stock=recall('village.tray');
  const wells=blocks.map((choices,i)=>{
    const slot=group(root,(i-1.5)*1.762,.876,front,'well'+i);
    shade(root,.939,slot.position.x,.345,front);
    const pieces=choices.map(id=>{
      const b=carving(id);
      b.visible=false;
      slot.add(b);
      return b;
    });
    const choice=Array.isArray(stock) && Number.isInteger(stock[i]) && stock[i]>=0 && stock[i]<choices.length?stock[i]:0;
    pieces[choice].visible=true;
    return {slot,pieces,hit:target(slot),at:choice,press:0};
  });
  function save() {
    remember('village',piles.map(pile=>pile.map(b=>b.kind)),true);
    remember('village.tray',wells.map(w=>w.at));
  }
  function show(i:number,at:number) {
    const well=wells[i];
    well.pieces[well.at].visible=false;
    well.at=at;
    well.pieces[at].visible=true;
  }
  function retire(piece:Brick) {
    // A returned block is the next one available in its well.
    show(piece.well,blocks[piece.well].indexOf(piece.kind));
    if(reducedMotion()) { remove(piece); return; }
    piece.origin.copy(piece.node.position);
    piece.fly=1;
  }
  function pat(piece:Brick,i:number) {
    piece.jolt=1;
    // Repeated pats should never push an airborne tower out of reach.
    if(piece.node.position.y<=y(piles[i].indexOf(piece))+.01)piece.vy=3.8;
    hearts[i].life=1;
    if(friend(piece.kind))ctx.sound(piece.kind===4?'duck':'giggle');
    else audio.material('wood',.54);
  }
  function replacement(i:number,kind:number) {
    const pile=piles[i];
    const cap=pile.at(-1);
    if (cap && roof(kind) && roof(cap.kind)) return cap;
    if (pile.length>=rows) return pile[0];
  }
  function place(piece:Brick, i:number) {
    const pile=piles[i];
    // A new room slips beneath the roof.
    let index=pile.length;
    if (index && roof(pile[index-1].kind)) index--;
    pile.splice(index,0,piece);
    piece.vy=0;
    piece.node.scale.setScalar(1);
    piece.jolt=1;
    piece.node.position.y=Math.max(piece.node.position.y,y(index)+.39);
    if (pile.length===rows && !reducedMotion()) {
      confetti(root,new T.Vector3(x(i),y(index)+.75,back),{n:11,power:2.1,stars:true});
    }
    ctx.sound(friend(piece.kind)?piece.kind===4?'duck':'giggle':'pop');
  }
  function fromWell(i:number) {
    const well=wells[i];
    const b=spawn(blocks[i][well.at]);
    b.node.position.copy(well.slot.position);
    well.press=1;
    return b;
  }
  function nearest(i:number,kind?:number) {
    const score=(j:number)=>kind!=null && replacement(j,kind)?Infinity:piles[j].length*2+Math.abs(j-i)*.6;
    let best=i;
    for(let j=0;j<columns;j++) if(score(j)<score(best))best=j;
    return best;
  }
  const drag=(p:Touch)=>Math.hypot(p.dx,p.dy)>.42;
  const toTray=(p:Touch)=>p.dy<-.71 && p.y<1 && Math.abs(p.x)<4.5;
  function down(p:Touch) {
    const b=all.get(p.key);
    if(b) {
      // Keep the committed order until drop. Only a moving hand opens
      // a gap, so any number of fingers can pat one tower or let go.
      const from=piles.findIndex(col=>col.includes(b));
      if(from===-1 || b.grip!=='free')return;
      held.set(p.id,{piece:b,from,target:from});
      b.grip='pressed';
      b.jolt=1;
      return;
    }
    const tray=p.key.startsWith('well');
    const piece=fromWell(tray?Number(p.key.slice(4)):next++%4);
    const target=tray?nearest(lane(p.x),piece.kind):lane(p.x);
    held.set(p.id,{piece,from:-1,target});
    piece.grip='lifted';
    piece.node.position.z=1.023;
    piece.node.rotation.z=reducedMotion()?0:.109;
    audio.chime('grab');
  }
  function move(p:Touch) {
    const hand=held.get(p.id);
    if(!hand)return;
    if(hand.piece.grip==='pressed') {
      if(!drag(p))return;
      hand.piece.grip='lifted';
      hand.piece.vy=0;
      audio.chime('grab');
    }
    const n=hand.piece.node;
    const still=reducedMotion();
    const horiz=clamp(p.x*.934,-3.7,3.7);
    n.rotation.z=still?0:clamp((n.position.x-horiz)*.196,-.34,.34);
    n.position.set(horiz,clamp(p.y+.566,1.04,6.02),1.2);
    if(drag(p))hand.target=hand.from>=0 && toTray(p)?-1:lane(horiz);
  }
  function up(p:Touch,cancelled:boolean) {
    const hand=held.get(p.id);
    if(!hand)return;
    const {piece,from}=hand;
    held.delete(p.id);
    piece.grip='free';
    if(cancelled) {
      if(from<0)remove(piece);
      return;
    }
    const moved=drag(p);
    if(from>=0 && !moved)return pat(piece,from);
    const returning=from>=0 && toTray(p);
    let i=moved?lane(p.x*.934):hand.target;
    // Another tap may have filled this spot. Never evict a brick on
    // a tap, or exchange a brick that another hand is still holding.
    if(!moved && replacement(i,piece.kind))i=nearest(i,piece.kind);
    const swap=returning || i===from?undefined:replacement(i,piece.kind);
    if(swap && (!moved || swap.grip!=='free')) {
      if(from<0)remove(piece);
      if(swap.grip==='free')pat(swap,i);
      return;
    }
    if(from>=0)piles[from].splice(piles[from].indexOf(piece),1);
    else show(piece.well,(wells[piece.well].at+1)%blocks[piece.well].length);
    if(returning){
      retire(piece);
      audio.chime('whoosh');
    } else {
      if(swap) {
        piles[i].splice(piles[i].indexOf(swap),1);
        retire(swap);
      }
      place(piece,i);
    }
    save();
  }
  return {
    receive(kind){
      if(kind==='marble' || kind==='bead'){
        // The blue arch really is open. Roll from behind the cutout to
        // the near edge of its shelf. Follow the brick if a second hand
        // lifts it. Never rearrange the child's building for the trick.
        const arches=piles.flat().filter(b=>b.kind===0 && b.grip==='free');
        if(arches.length){
          const arch=arches[tunnel++%arches.length];
          let start=Infinity;
          const progress=()=>reducedMotion()?1:clamp((clock-start)/.88,0,1);
          return {
            action:'ride',size:.736,returnToPocket:true,returnDelay:1.17,
            to(out){
              const f=progress();
              out.copy(arch.node.position);
              out.y-=.311;
              out.z+=-1.27+2.108*(f*f*(3-2*f));
            },
            orient(r){r.x=6.79*progress();},
            onLand(){start=clock;arch.jolt=1;audio.material('glass');},
          };
        }
        // Even a flat bench or a town with no arches doubles as a run.
        return {action:'bounce',beats:columns,size:.84,returnToPocket:true,
          to(out,i){out.set(x(i),y(piles[i].length)-.219,back);},
          onLand(i){const top=piles[i].at(-1);if(top)top.jolt=1;audio.material('wood');}};
      }
      const i=nearest(2);
      return {action:'ride',size:.92,
        to(out){out.set(x(i),y(piles[i].length)-.081,back);},
        onLand(){const roof=piles[i].at(-1);if(roof)roof.jolt=1;audio.material('wood');}};
    },
    down,move,up,
    pocketTint(finger) {
      const kind=finger===undefined?undefined:held.get(finger)?.piece.kind;
      return blockColours[kind??blocks[0][wells[0].at]];
    },
    targets:()=>[...wells.map(w=>w.hit),...piles.flat().filter(b=>b.grip==='free').map(b=>b.hit)],
    hint:()=>{
      const i=nearest(2),pile=piles[i];
      if (pile.length===rows) return [pile[1].node.position.clone(),wells[pile[1].well].slot.position.clone()];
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
        if(hand.piece.grip!=='lifted')continue;
        if(hand.target<0){wells[hand.piece.well].press=1;continue;}
        const ring=rings[hand.target];
        let height=0;
        for(const piece of piles[hand.target])if(piece.grip!=='lifted')height++;
        ring.visible=true;
        ring.position.y=base+Math.min(rows-1,height)*pitch+.086;
        ring.scale.setScalar(still?1:1+.108*Math.sin(t*9));
      }
      for(let i=0;i<columns;i++){
        const pile=piles[i];
        let floor=base;
        for(let j=0;j<pile.length;j++){
          const b=pile[j],n=b.node,v=n.position;
          if(b.grip==='lifted')continue;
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
                if(clock-lastLand>.097) {audio.material('wood',Math.min(1,b.vy*.53));lastLand=clock;}
              } else b.vy=0;
            }
          }
          b.jolt=Math.max(0,b.jolt-4.4*dt);
          const k=still?0:Math.sin(Math.PI*b.jolt);
          n.scale.set(1+.05*k,(friend(b.kind)?1.032:1)-.092*k,1);
          if(b.eyes)b.eyes.scale.y=still?1:Math.min(1,.103+Math.abs((t+i*.839+j*.67)%4.18-.11)*12);
          floor=v.y+pitch/2;
        }
        const heart=hearts[i];
        heart.life=Math.max(0,heart.life-1.5*dt);
        heart.node.visible=heart.life>0;
        if(heart.node.visible) {
          const u=still?.5:1-heart.life;
          // The tallest towers reach the top of a short landscape screen.
          if(pile.length===rows)heart.node.position.set(x(i)+(i>2?-.4:.4),y(rows-1)+.14+.32*u,.604);
          else heart.node.position.set(x(i),floor+.231+.813*u,back);
          heart.node.scale.setScalar(.57*Math.sin(u*Math.PI)**.5);
          heart.node.rotation.z=.213*Math.sin(2*u*Math.PI);
        }
      }
      for(const b of all.values())if(b.fly>0){
        b.fly=Math.max(0,b.fly-2.26*dt);
        if(!b.fly || still) { wells[b.well].press=1;remove(b);continue; }
        const u=1-b.fly, v=b.node.position;
        v.lerpVectors(b.origin,wells[b.well].slot.position,u);
        v.y+=.938*Math.sin(u*Math.PI);
        b.node.rotation.z=.482*Math.sin(u*Math.PI)*(v.x<0?-1:1);
        b.node.scale.setScalar(1-u*u);
      }
    },
  };
}
