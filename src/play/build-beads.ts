import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, ease, reducedMotion, heartGeo } from '../world/kit';
import { Scene, clamp, mix, shade, TAU, mark, cord, at as v, handle } from './land-kit';
import { at, orb, box, ring, disc, star } from './network-kit';
import { detail, maple, screw, turned } from './network-finish';
import { beadColours as colors, recall, remember } from './memory';
import type { Activity, PlayContext, Touch } from './types';

const {sin,cos,PI,abs,min,max,hypot}=Math;
const petals=[0,6,0,4,0,5];
const rackX=(i:number)=>(i-2.5)*1.319;
const row=1.153;
const path=(x:number)=>3.52+.517*sin(1.201*x+.273);
const angle=(x:number)=>Math.atan(.621*cos(1.201*x+.273));
const tip=3.742, centre=3.542;
const seat=(i:number)=>-2.049+i*.928;

// Turn each bead around its bore. The interior is bare wood. A few have
// fluted sides, like the petal shapes in a box of wooden lacing beads.
function bead(parent:T.Group,i:number) {
  return detail(parent,'lacing-bead'+i,g=>{
    const radius=i===4?.561:.546;
    const wood=turned(colors[i],[
      [.171,-.317],[.207,-.39],[.269,-.418],[.378,-.396],[.477,-.313],
      [radius,-.174],[radius+.016,0],[radius,.174],[.477,.313],
      [.378,.396],[.269,.418],[.207,.39],[.171,.317],[.171,-.317],
    ],36);
    if(i%2) {
      const p=wood.geometry.getAttribute('position');
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),z=p.getZ(j);
        const f=1+.118*clamp((hypot(x,z)-.22)*4,0,1)*cos(petals[i]*Math.atan2(x,z));
        p.setX(j,x*f); p.setZ(j,z*f);
      }
      wood.geometry.computeVertexNormals();
    }
    g.add(wood);
    g.add(turned(0xffcc82,[[.212,.401],[.151,.338],[.151,-.338],[.212,-.401]],24));
    for(const d of [-1,1])ring(g,P.cream,0,d*.411,0,.212,.024).rotation.x=PI/2;
    for(let j=0;j<12;j++){
      const a=j*TAU/12;
      if(j%2===0)orb(g,P.cream,.352*sin(a),.397,.352*cos(a),.044,.024,.043);
      const r=radius+.013+(i%2?.063*cos(petals[i]*a):0);
      orb(g,i===2?0xff782b:P.cream,r*sin(a),0,r*cos(a),.056,.086,.056);
    }
  });
}

function rack(g:T.Group) {
  const wood=maple(),base=at(g,0,0,.623);
  shade(base,4.283,0,.022,0).scale.y=2.64;
  const rail=part(geo.box(8.453,.643,1.815,.254),wood,0,.374,0);
  rail.castShadow=false;
  base.add(rail);
  detail(base,'thread-tray',b=>{
    box(b,0x00a598,0,.594,0,8.321,.211,1.731,.101);
    for(const d of [-1,1]) {
      screw(b,3.944*d,.327,.908,.102);
      box(b,0xff3d61,4.047*d,.528,0,.327,.842,1.742,.16);
    }
    for(let i=0;i<6;i++){
      const x=rackX(i);
      disc(b,0x086984,x,.721,0,.538,.088);
      ring(b,P.cream,x,.731,0,.497,.064).rotation.x=PI/2;
      star(b,x,.349,.918,.277,colors[i]);
    }
  });
  const stock=colors.map((_,i)=>{
    const node=at(base,rackX(i),row+.135,0,'pick'+i);
    const mesh=bead(node,i);
    handle(node,0,0,0,.61,.637,.449);
    return {node,mesh,pulse:0};
  });
  return {stock,wood};
}

function caterpillar(g:T.Group) {
  const head=at(g,-3.168,path(-3.168),.008,'friend');
  detail(head,'lace-caterpillar',h=>{
    orb(h,0x83db23,0,0,0,.904,.899,.804);
    for(const d of [-1,1]) {
      orb(h,0xff7084,d*.531,-.141,.632,.2,.105,.074);
      cord(h,0x167355,.055,[v(.319*d,.741),v(.412*d,1.027),v(.614*d,1.137)],9);
      orb(h,d<0?0xff3664:0xffb713,d*.612,1.161,0,.179);
      orb(h,P.cream,d*.612-.052,1.229,.126,.041);
    }
    h.add(part(geo.smile(),plastic(P.ink),0,-.159,.812,.141).rotateZ(PI));
  });
  const eyes=at(head,0,.139,.749);
  for(const d of [-1,1]) {
    orb(eyes,P.ink,d*.312,0,0,.123,.172,.093);
    orb(eyes,P.cream,d*.312-.037,.06,.08,.039);
  }
  const lace=at(g,0,0,0,'thread');
  detail(lace,'thread-cord',c=>{
    const points=Array.from({length:43},(_,j)=>{
      const x=mix(-2.668,tip,j/42);
      return v(x,path(x));
    });
    cord(c,0xe9295a,.086,points,57);
    cord(c,0xffb3bb,.022,points.map(p=>p.add(v(0,.033,.062))),57);
  });
  const needle=at(lace,tip,path(tip),0,'needle');
  needle.rotation.z=angle(tip);
  detail(needle,'lace-point',end=>{
    disc(end,0xffb014,-.132,0,0,.138,1.03).rotation.z=PI/2;
    orb(end,0xffbd25,.343,0,0,.225,.139,.139);
    for(const x of [-.553,-.439])ring(end,P.cream,x,0,0,.143,.033).rotation.y=PI/2;
  });
  handle(needle,0,0,0,.591,.49,.53);
  return {head,eyes,lace,needle};
}

function butterfly(g:T.Group) {
  return [-1,1].map(d=>{
    const wing=at(g,0,centre,-.192,'wing');
    detail(wing,'lace-wings'+d,b=>{
      for(const j of [0,1]) {
        const lobe=at(b,d*(j?1.22:1.384),j?-.618:.589,j?-.136:0);
        lobe.rotation.z=d*(j?-.431:.624);
        const [w,h]=j?[1.17,.89]:[1.696,1.069];
        const color=j?0x7141e1:0xf72767;
        orb(lobe,color,0,0,0,w,h,.184);
        orb(lobe,j?0x24cde7:0xff9942,0,0,.049,w*.868,h*.84,.154);
        orb(lobe,j?0x4de8c5:0xffd64c,-.134*d,0,.11,w*.654,h*.66,.124);
        for(let i=-2;i<=2;i++) {
          const a=i*.393;
          orb(lobe,P.cream,.813*w*d*cos(a),.813*h*sin(a),.135,.069,.069,.039);
        }
      }
    });
    const heart=part(heartGeo(),plastic(P.red),d*1.615,.748,.324,.764);
    const badge=star(wing,d*1.481,-.735,.195,.591,P.plum);
    wing.add(heart,part(heartGeo(),plastic(P.cream),d*1.615,.748,.225,.912));
    star(wing,d*1.481,-.735,.101,.766,P.cream);
    return {wing,heart,badge};
  });
}

export function make(ctx:PlayContext):Activity {
  const s=new Scene(ctx),g=s.root;
  const {stock,wood}=rack(g);
  const {head,eyes,lace,needle}=caterpillar(g),wings=butterfly(g);
  const picks=[...stock.map(a=>a.node),head,lace,...wings.map(a=>a.wing)];
  // Six beads on the lace and space for the last string to tumble home.
  const pieces=Array.from({length:12},(_,id)=>{
    const node=at(g,0,0,0,'strung'+id),mesh=stock[0].mesh.clone();
    node.add(mesh); node.visible=false; picks.push(node);
    const feet=at(node);
    for(const d of [-1,1])orb(feet,0xff9814,d*.193,-.493,.097,.148,.181,.141);
    return {node,mesh,feet,from:v(0,0),i:0,age:0,returning:false,x:tip,finger:-1};
  });
  type Bead=typeof pieces[number];
  const line:Bead[]=[];
  const held=new Map<number,{color:number;item?:Bead;visited:Set<number>}>();
  const flights=new Map<number,T.Vector2>();
  let next=2,unfold=0,arrived=false,flying=0,flutter=0,clock=0,last=-1,wingbeat=0,glint=0;
  function paint(first:number,last:number,glow=0) {
    for(const {heart,badge} of wings){
      heart.material=plastic(colors[first],{glow});
      badge.material=plastic(colors[last],{glow});
    }
  }
  function tryColor(i:number) {
    glint=.86;
    paint(i,i,.24);
    flutter=stock[i].pulse=1;
    if(clock-last>.084){last=clock;audio.material('wood',.43);}
  }
  function lift(i:number) {
    const p=pieces.find(a=>!a.node.visible)??pieces.find(a=>a.returning)!;
    p.mesh.geometry=stock[i].mesh.geometry;
    p.mesh.rotation.set(1.413,0,0,'ZXY');
    p.node.position.copy(mark(stock[i].node));
    p.node.scale.setScalar(1);
    p.node.visible=true;
    p.feet.visible=p.returning=false;
    p.i=i; p.age=0; p.x=tip;
    stock[i].pulse=1;
    return p;
  }
  function string(p:Bead) {
    p.age=0; p.from.copy(p.node.position);
    line.push(p); next=(p.i+1)%colors.length;
    save();
    flutter=.531;
    if(clock-last>.084){last=clock;audio.material('wood',.84);}
  }
  function putBack(p:Bead) {
    p.returning=true; p.age=0;p.from.copy(p.node.position);
    p.feet.visible=false;
  }
  function save() {
    remember('beads',line.map(p => p.i));
    // Keep the last butterfly's colours even while making a new one.
    if (line.length===6) remember('wings',[colors[line[0].i],colors[line[5].i]]);
  }
  // Start with a little example, then return to the exact string the
  // child made. A finished butterfly is ready to fly on the first frame.
  const saved=recall('beads');
  const pattern=Array.isArray(saved) && saved.length<=6 &&
    saved.every(i=>Number.isInteger(i) && i>=0 && i<colors.length) ? saved : [0,1];
  for(const i of pattern){
    const p=lift(i);p.age=2;p.x=seat(line.length);line.push(p);
    stock[i].pulse=0;
  }
  next=line.length?(line[line.length-1].i+1)%colors.length:0;
  if(line.length===6){
    arrived=true;unfold=1;
    paint(line[0].i,line[5].i);
  }
  function down(p:Touch) {
    const picked=p.key.startsWith('pick');
    const onRack=picked || (p.y<1.903 && (!arrived || (!p.key && p.y>0 && abs(p.x)<4.38)));
    const i=picked?+p.key.slice(-1):onRack?clamp(Math.round(p.x/1.319+2.5),0,5):next;
    if(arrived) {
      if(!onRack) {
        flights.set(p.id,new T.Vector2(p.x,p.y));
        flutter=1; ctx.sound('giggle'); return;
      }
      // Let the butterfly try on each colour. Only carrying a bead
      // up to the butterfly and letting go starts another string.
      tryColor(i);
      if(held.size<6)held.set(p.id,{color:i,visited:new Set()});
      return;
    }
    if(!onRack && p.key.startsWith('strung')){
      const item=pieces[+p.key.slice(6)];
      if(line.includes(item)){
        if(item.finger<0)item.finger=p.id;
        flutter=.6;audio.chime('boop');return;
      }
    }
    if(line.length+held.size>=6)return;
    if(!onRack)return string(lift(i));
    audio.material('wood',.41);
    const item=lift(i);
    item.node.position.y+=.336;
    held.set(p.id,{color:i,item,visited:new Set([i])});
  }
  function carry(item:Bead,p:Touch) {
    item.node.position.set(clamp(p.x,-3.737,3.737),clamp(p.y+.381,1.047,5.23),1.365);
    item.mesh.rotation.set(clamp(1.54-(p.y-1.18)*.547,0,1.54),0,0);
  }
  function move(p:Touch) {
    const fly=flights.get(p.id);
    if(fly){fly.set(p.x,p.y);return;}
    const tug=pieces.find(a=>a.finger===p.id);
    if(tug){
      if(hypot(p.dx,p.dy)>.24)carry(tug,p);
      return;
    }
    const f=held.get(p.id);
    if(!f)return;
    const i=clamp(Math.round(p.x/1.319+2.5),0,5);
    if(!f.item) {
      if(p.y<1.9 || p.dy<.42){
        // A diagonal lift from an outside well passes over its neighbour.
        // Change the selection only when brushing across the rack.
        if(abs(p.dy)<.24 && f.color!==i){f.color=i;tryColor(i);}
        return;
      }
      f.item=lift(f.color);
    }
    // A sweep through the tray works too. Thread each colour once per stroke.
    if(!arrived && p.y<1.719 && abs(p.dy)<.468 && !f.visited.has(i)){
      // One fast swipe can cross several wells between touch events.
      const step=Math.sign(i-f.item.i);
      for(let j=f.item.i+step;j!==i+step && line.length+held.size<6;j+=step){
        if(f.visited.has(j))continue;
        string(f.item); f.item=lift(j); f.visited.add(j);
      }
    }
    carry(f.item,p);
  }
  return s.finish({
    targets:()=>picks,down,move,
    up(p,cancelled){
      if(flights.delete(p.id))return;
      const tug=pieces.find(a=>a.finger===p.id);
      if(tug){
        tug.finger=-1;
        if(!cancelled && p.dy<-.78 && p.y<2.1){
          line.splice(line.indexOf(tug),1);putBack(tug);
          next=tug.i;save();audio.material('rattle',.52);
        }
        return;
      }
      const f=held.get(p.id); if(!f)return;
      if(!cancelled)move(p);
      held.delete(p.id);
      if(!f.item)return;
      if(cancelled || (arrived && (p.dy<1.24 || p.y<2.55 || abs(p.x-flying)>3.8)))return putBack(f.item);
      if(arrived) {
        for(const item of line)putBack(item);
        for(const hand of held.values())if(hand.item)putBack(hand.item);
        line.length=0; held.clear(); flights.clear(); arrived=false; glint=0;
      }
      string(f.item);
    },
    hint:()=>[mark(stock[next].node),mark(arrived?wings[0].wing:needle)],
    dispose(){wood.map?.dispose();},
    tick(t,dt){
      clock+=dt;
      const still=reducedMotion();
      if(!arrived && line.length===6 && line.every(a=>a.finger<0 && a.age>.766)) {
        // The colours at the head and tail turn into the four wing patches.
        paint(line[0].i,line[5].i);
        arrived=true; flutter=1; ctx.sound('giggle');audio.chime('whoosh');
      }
      if(glint>0) {
        glint=max(0,glint-dt);
        if(!glint)paint(line[0].i,line[5].i);
      }
      unfold=still?+arrived:clamp(unfold+(arrived?1.473:-3.486)*dt,0,1);
      flutter=max(0,flutter-dt*1.24);
      const k=ease.inOut(unfold);
      const finger=flights.values().next().value;
      const target=finger?clamp(finger.x,-1.326,1.326):.438*sin(t*1.67);
      flying=mix(flying,target,still?1:1-Math.exp(-dt*7.5));
      const x=flying*k,y=centre+k*(finger?clamp(finger.y-centre,-.218,.303):.167*sin(2.451*t));
      const pulse=still?0:flutter*sin(t*17);
      wingbeat=still?0:wingbeat+dt*(4.73+10*flutter);
      wings.forEach(({wing},i)=>{
        const d=i?1:-1;
        wing.visible=k>.054;
        wing.position.set(x,y,-.413);
        wing.scale.setScalar(max(.001,k));
        wing.rotation.y=d*((1-k)*1.46+.436*sin(wingbeat)+.123*pulse);
        wing.rotation.z=d*.069*sin(3.91*t);
      });
      lace.visible=k<.985;lace.scale.setScalar(max(.001,1-k));
      lace.position.y=k*y;
      head.position.set(mix(-3.168,x,k),mix(path(-3.168),y+1.374,k)+.141*pulse,.014);
      head.scale.setScalar(1-.174*k);
      head.rotation.z=.09*sin(t*2.122)+.107*pulse;
      eyes.scale.y=.114+.886*min(1,abs((t+.3)%3.79-.522)*12);
      stock.forEach(({node,mesh,pulse},i)=>{
        stock[i].pulse=max(0,pulse-dt*2.63);
        const hop=still?0:pulse*sin(PI*pulse);
        node.scale.setScalar(1-.18*hop);
        mesh.rotation.x=1.358+.056*sin(t*1.85+i)+.371*hop;
      });
      for(const p of pieces) {
        if(!p.node.visible)continue;
        p.age=still?3:p.age+dt;
        const i=line.indexOf(p);
        if(p.returning) {
          const u=min(1,p.age*2.366);
          p.node.position.lerpVectors(p.from,mark(stock[p.i].node),ease.inOut(u));
          p.node.position.y+=.573*sin(u*PI);
          p.node.position.z+=sin(u*PI);
          p.mesh.rotation.set(u*1.358,0,-PI*(1-u)/2);
          p.node.scale.setScalar(max(.001,1-u**4));
          if(u===1){p.node.visible=p.returning=false;stock[p.i].pulse=1;}
        }else if(i>=0 && p.finger<0){
          const u=min(1,p.age/.316),slide=clamp((p.age-.316)/.474,0,1);
          const to=seat(i);
          p.x=slide<1?mix(tip,to,ease.inOut(slide)):mix(p.x,to,still?1:1-Math.exp(-17*dt));
          const pos=p.node.position;
          pos.set(mix(p.x,x,k),mix(path(p.x),y+.641-i*.411,k),.044);
          if(u<1){
            pos.lerp(p.from,1-ease.inOut(u));
            pos.y+=.639*sin(PI*u);
            pos.z+=.543*sin(PI*u);
          }
          p.mesh.rotation.set((1-u)*1.381,0,u*mix(angle(p.x)-PI/2,-PI,k));
          p.feet.visible=u===1 && k<.27;
          p.feet.rotation.z=.219*sin(t*4.7+i*1.273);
          p.node.scale.setScalar(1-k*.456);
        }
      }
    },
  });
}
