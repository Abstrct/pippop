import * as T from 'three';
import { audio } from '../core/audio';
import { recall, remember } from './memory';
import { block, cast, oval, sheet } from '../world/craft';
import { confetti, geo, P, part, plastic, reducedMotion, sharedGeometry } from '../world/kit';
import { Scene, TAU, at, clamp, group, handle, mark, mix, shade, star } from './land-kit';
import type { Activity, PlayContext, Touch } from './types';

const red=0xe71742, blue=0x0976cd, aqua=0x03ba97, grape=0x8948ce;
const brass=0xffb222, cream=0xfff2cb;
const halfPi=Math.PI/2, moduleSize=.18, driver=20, axle=2.45, orbit=1.12, reach=.731;
const radius=(n:number)=>n*moduleSize/2;

// Involute spur teeth. The flanks roll through the pitch circle together. Leave
// room at each contact for the bevels and a hair of backlash, as on a toy cog.
function gear(n:number) {
  return sharedGeometry('play-cog-'+n,()=>{
    const shape=new T.Shape();
    const r=radius(n), pressure=25*Math.PI/180, base=r*Math.cos(pressure);
    const bevel=.014, root=r-1.25*moduleSize-bevel, tip=r+.911*moduleSize-bevel;
    const inv=(a:number)=>Math.tan(a)-a;
    const halfWidth=(d:number)=>Math.PI/(2*n)+inv(pressure)-inv(Math.acos(Math.min(1,base/d)))-.021/r;
    for(let i=0;i<n;i++){
      const a=TAU*i/n;
      const point=(d:number,b:number,first=false)=>{
        const x=d*Math.cos(a+b),y=d*Math.sin(a+b);
        if(first)shape.moveTo(x,y);else shape.lineTo(x,y);
      };
      point(root,-halfWidth(root),!i);
      for(let j=0;j<=4;j++){
        const d=mix(base,tip,j/4);
        point(d,-halfWidth(d));
      }
      point(tip,0);
      for(let j=4;j>=0;j--){
        const d=mix(base,tip,j/4);
        point(d,halfWidth(d));
      }
      point(root,halfWidth(root));
      point(root,Math.PI/n);
    }
    const holes=n===14?7:6;
    for(let i=0;i<holes;i++){
      const a=i*TAU/holes, d=n===20 ? 1 : n===14 ? .695 : .55;
      const hole=new T.Path();
      const size=n===20 ? .383 : n===14 ? .209 : .148;
      hole.absarc(d*Math.cos(a),d*Math.sin(a),size,0,TAU,true);
      shape.holes.push(hole);
    }
    return new T.ExtrudeGeometry(shape,{
      depth:.286,bevelSegments:2,bevelThickness:.017,bevelSize:bevel,curveSegments:7,
    }).translate(0,0,-.143);
  });
}

const disc=(color:number,r:number,h:number,z:number,x=0,y=0)=>
  part(geo.cyl(r,r,h,24),plastic(color),x,y,z).rotateX(halfPi);
const band=(color:number,r:number,w:number,z:number)=>
  part(geo.ring(r,w,r>1?56:24),plastic(color),0,0,z);

function pinwheel(side:number) {
  return cast('cog-pinwheel'+side,g=>{
    const colors=side<0?[P.white,red,P.sun,0x008acd]:[P.sun,0x14d598,P.white,0xff5196];
    // A square slit towards the pin. One corner of each flap curls back
    // to the centre. Keep the tips tucked inside the gear's root circle.
    colors.forEach((color,i)=>{
      const blade=group(g,0,0,.217);
      blade.rotation.z=i*halfPi;
      blade.add(sheet(color,14,9,(u,v)=>{
        const bend=u*Math.PI, fold=Math.sin(bend), edge=1-v;
        return [side*(.51*v-edge*(.431*fold+.039*u)),.56*v+edge*(.602*fold+.051*u),
          edge*(.231*u+.149*fold+.152*Math.sin(2*bend))];
      }));
    });
  },'paper');
}

function wheel(s:Scene,n:number,y:number,side:number,color:number){
  const d=radius(driver)+radius(n);
  const x=side*Math.sqrt(d*d-(y-axle)**2);
  const theta=Math.atan2(y-axle,x);
  // The two contact angles in tooth units must add up to a half pitch. Drive
  // all five from one phase so reversing cannot introduce drift or slippage.
  const offset=side?theta+Math.PI+(driver*theta-Math.PI)/n:0;
  const ratio=side?-driver/n:1;
  const key='gear'+side+'-'+n;
  const hub=group(s.root,x,y,0,key);
  const pick=group(hub);
  handle(pick,0,0,0,radius(n)+.108,radius(n)+.108,.209);
  hub.add(part(gear(n),plastic(color)));
  const trim=cast(key,g=>{
    g.add(band(n===12?color:cream,radius(n)-.277,.024,.157),
      disc(brass,n===20 ? .462 : .353,.121,.194),
      disc(cream,n===20 ? .38 : .294,.079,.267));
    if(n===12){
      g.add(oval(red,0,0,.468,.158,.158,.097),oval(cream,0,0,.554,.066,.066,.022));
      return;
    }
    g.add(disc(P.ink,n===20 ? .307 : .23,.076,.315),
      star(0,0,.381,n===20 ? .222 : .155));
    for(let i=0;i<n;i++){
      const a=TAU*i/n, r=radius(n)-.126;
      g.add(oval(cream,r*Math.cos(a),r*Math.sin(a),.162,.046,.046,.018,8));
    }
    if(n===driver)return;
    // The grip lands on a spoke, halfway between two holes.
    g.add(disc(cream,.262,.066,.183,-reach),
      disc(brass,.167,.307,.33,-reach),
      disc(P.ink,.219,.091,.451,-reach),
      oval(red,-reach,0,.635,.307,.307,.282,22),
      oval(0xff7441,-reach,0,.876,.14,.14,.058));
  });
  trim.castShadow=n===14; // Only the two handles project beyond the front face.
  hub.add(trim);
  if(n===12){
    const fan=pinwheel(side);
    fan.castShadow=false;
    hub.add(fan);
  }
  if(n===14)handle(pick,-reach,0,.687,.36,.36,.31);
  return {hub,pick,key,n,ratio,offset,x,y};
}

function seat(s:Scene,hub:T.Group,i:number){
  const a=halfPi+i*TAU/3;
  const basket=group(hub,orbit*Math.cos(a),orbit*Math.sin(a),.678,'rider'+i);
  const color=[blue,aqua,grape][i];
  const pick=group(basket);
  handle(pick,0,.136,.048,.581,.622,.542);
  basket.add(cast('cog-seat'+i,g=>{
    g.add(disc(brass,.111,.405,-.332),
      block(color,0,-.213,0,1.078,.352,.774,.16),
      block(cream,0,-.082,0,1.091,.089,.782,.042),
      star(0,-.229,.407,.119));
    for(const side of [-1,1]){
      g.add(block(color,side*.455,-.041,0,.137,.38,.481,.059),
        oval(brass,side*.519,.037,0,.043,.082,.082,10));
    }
  }));
  const friend=s.toy([1,11,18][i],[.688,.829,.88][i],0,-.241,0,basket);
  return {basket,pick,a,friend,swing:0,speed:0};
}

function frame(s:Scene,wheels:ReturnType<typeof wheel>[]) {
  s.root.add(cast('cog-frame',g=>{
    g.add(block(0x164089,0,.16,0,7.24,.32,1.394,.148),
      block(brass,0,.292,0,7.101,.091,1.281,.045),
      block(0x236dc3,0,.134,.674,6.977,.146,.095,.032),
      block(P.ink,0,3.14,-.668,.189,1.865,.197,.066));
    for(let i=-9;i<=9;i++){
      g.add(oval(brass,i*.371,.137,.716,.057,.057,.026,8));
    }
    for(const w of wheels){
      const post=group(g,w.x,w.y,-.571);
      const angle=w.n===20 ? 0 : w.n===14 ? .395 : -.154;
      const h=(w.y-.28)/Math.cos(angle);
      const dx=Math.sign(w.x)*Math.sin(angle)*h;
      post.add(block(0x1252ab,dx/2,-(w.y-.28)/2,0,.397,h,.292,.061)
        .rotateZ(Math.sign(w.x)*angle),
        disc(0x1252ab,.239,.282,0),disc(brass,.116,.328,.265));
    }
  }));
  for(const x of [-2,0,2]){
    const sh=shade(s.root,1.97,x,.012,0);
    sh.scale.y*=.478;
  }
}

export function make(ctx:PlayContext):Activity {
  const s=new Scene(ctx);
  const wheels=[wheel(s,driver,axle,0,red),
    wheel(s,14,1.697,-1,blue),wheel(s,14,1.697,1,aqua),
    wheel(s,12,4.385,-1,0xffa01b),wheel(s,12,4.385,1,grape)];
  const riders=[0,1,2].map(i=>seat(s,wheels[0].hub,i));
  frame(s,wheels);
  const sun=s.toy(22,1.036,0,3.868,-.613);
  sun.body.getObjectByName('stand')!.visible=false;
  sun.root.add(part(geo.cyl(.059,.059,.991,12),plastic(brass),0,.062,-.057));
  // Keep the broad silhouettes of the cogs and seats in the shadow map.
  // Tiny paws, stitches and eyes are already shaded by their gondola.
  for(const toy of s.toys)toy.root.traverse(o=>{o.castShadow=false;});
  const sunPick=group(sun.root,0,.95,0,'sun');
  handle(sunPick,0,0,0,.682,.68,.308);
  const targets=[sunPick,...wheels.map(w=>w.pick),...riders.map(r=>r.pick)];
  let phase=0, speed=0, clock=0, travelled=0, click=0, lastClick=0;
  // 21 turns of the driver bring both sizes of driven gears back to
  // their original orientation. Only remember the angle, never momentum.
  const cycle=21*TAU;
  const parked=recall('gears');
  if(typeof parked==='number' && Number.isFinite(parked) && Math.abs(parked)<cycle)phase=parked;
  let moved=false;
  function save(){
    if(!moved)return;
    remember('gears',phase%cycle);
    moved=false;
  }
  let shine=0, lastSpeed=0, lastMotion=0, burst:ReturnType<typeof confetti>|undefined;
  type Grip={wheel:typeof wheels[number];x:number;y:number;cx:number;cy:number;autoAt:number};
  const grips=new Map<number,Grip>();
  function choose(p:Touch){
    if(p.key.startsWith('rider'))return wheels[0];
    const match=wheels.find(w=>w.key===p.key);
    if(match)return match;
    const gap=(w:typeof wheels[number])=>Math.hypot(p.x-w.x,p.y-w.y)-radius(w.n);
    return wheels.reduce((best,w)=>gap(w)<gap(best)?w:best);
  }
  function sunrise(){
    shine=1;
    sun.squash(.51);
    riders.forEach(r=>r.friend.squash(.43));
    burst?.();
    burst=confetti(ctx.root,at(0,4.944,-1.231),{stars:true,n:21,power:2.39});
    ctx.sound('giggle');
  }
  function turn(delta:number){
    phase+=delta;
    moved=true;
    click+=Math.abs(delta);
    travelled+=Math.abs(delta);
    if(travelled>TAU/3&&shine<.13){
      travelled=0; sunrise();
    } else if(click>TAU/driver&&clock-lastClick>.203){
      click=0; lastClick=clock;
      audio.material('wood',clamp(Math.abs(speed)*.21,.26,.86));
    }
  }
  function pose(dt:number){
    const still=reducedMotion();
    for(const w of wheels)w.hub.rotation.z=w.offset+w.ratio*phase;
    const accel=clamp((speed-lastSpeed)/dt,-22,22);
    lastSpeed=speed;
    for(const r of riders){
      // Gravity keeps the car level while the pivot travels. A change of speed
      // or a sharp stop gives the passengers a little pendulum swing.
      const a=r.a+phase;
      const force=orbit*(accel*Math.sin(a)+speed**2*Math.cos(a));
      if(still){r.swing=0;r.speed=0;}
      else {
        r.speed+=(clamp(force*1.31,-18,18)-54*r.swing-6.8*r.speed)*dt;
        r.swing+=r.speed*dt;
      }
      r.basket.rotation.z=-phase+r.swing;
      const bear=r.friend.bear;
      if(bear)bear.right.rotation.z=1.16+Math.sin(phase*5)*.59;
    }
  }
  pose(.016);
  return s.finish({
    receive:kind=>({
      action:'ride',size:.84,
      to(out){riders[1].basket.localToWorld(out.set(.17,.74,.33));},
      onLand(){if(!grips.size)speed=kind==='gear'?3.4:1.63;sunrise();},
    }),
    targets:()=>targets,
    hint(){
      const crank=wheels[1].hub;
      return [mark(crank,-reach,0,.746),mark(crank,0,reach,.746)];
    },
    down(p){
      const w=choose(p);
      let cx=w.x,cy=w.y;
      // Keep the initial contact offset on the projecting crank grip. The
      // touch plane sits behind its red knob, especially on narrow screens.
      if(w.n===14){
        const dx=p.x+reach*Math.cos(w.hub.rotation.z);
        const dy=p.y+reach*Math.sin(w.hub.rotation.z);
        if(Math.hypot(dx-cx,dy-cy)<.418){cx=dx;cy=dy;}
      }
      grips.set(p.id,{wheel:w,x:p.x-cx,y:p.y-cy,cx,cy,autoAt:clock+.396});
      speed=0;
      const rider=riders.find(r=>r.basket.userData.pick===p.key);
      if(rider){
        rider.friend.squash(.743);
        ctx.sound(rider.friend.typeId===11?'duck':'boing');
      }
      if(p.key==='sun')sunrise();
    },
    move(p){
      const held=grips.get(p.id);
      if(!held)return;
      if(Math.hypot(p.dx,p.dy)>.155)held.autoAt=Infinity;
      const w=held.wheel, x=p.x-held.cx, y=p.y-held.cy;
      // Wrap at ±π, and treat swiping across the axle itself as a push.
      const r0=Math.hypot(held.x,held.y),r1=Math.hypot(x,y);
      const dot=x*held.x+y*held.y, cross=held.x*y-held.y*x;
      const dx=x-held.x, dy=y-held.y;
      const push=Math.abs(dx)>Math.abs(dy)?-dx:dy;
      const arc=Math.atan2(cross,dot);
      const radial=Math.abs(arc)<.176*Math.abs(r1-r0);
      const d=r0<.296||r1<.296||dot<0||radial ? push*.927 : arc;
      const delta=clamp(d/w.ratio,-.578,.578);
      turn(delta);
      const dt=clamp(clock-lastMotion,.015,.115);
      speed=mix(speed,clamp(delta/dt,-4,4),.54);
      lastMotion=clock;
      held.x=x;held.y=y;
    },
    up(p,cancelled){
      grips.delete(p.id);
      if(cancelled||clock-lastMotion>.111||reducedMotion())speed=0;
      if(!cancelled)save();
    },
    tap(p){
      const direction=Math.sign(choose(p).ratio);
      if(reducedMotion())turn(direction*Math.PI/4);
      else speed=direction*3.96;
      if(!p.key.startsWith('rider')&&p.key!=='sun')audio.material('metal',.47);
    },
    tick(_t,dt){
      clock+=dt;
      const still=reducedMotion();
      if(still||Math.abs(speed)<.036||(grips.size&&clock-lastMotion>.094))speed=0;
      if(!grips.size && !speed)save();
      const held=grips.size===1?grips.values().next().value:undefined;
      if(held&&held.autoAt<clock&&!still){
        speed=mix(speed,Math.sign(held.wheel.ratio)*1.84,1-Math.exp(-6*dt));
        lastMotion=clock;
        turn(speed*dt);
      }else if(!grips.size&&speed){
        turn(speed*dt);
        speed*=Math.exp(-1.12*dt);
      }
      shine=Math.max(0,shine-dt*.719);
      sun.root.position.y=3.868+(still?0:.416*Math.sin(Math.PI*shine));
      sun.body.rotation.z=still?0:Math.sin(TAU*shine)*.18;
      pose(Math.max(dt,.001));
    },
    dispose(){save();burst?.();},
  });
}
