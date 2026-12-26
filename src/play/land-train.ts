import * as T from 'three';
import { audio } from '../core/audio';
import { P, confetti, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, colors, group, plate, rim, shade, star } from './land-kit';
import type { Activity, Touch } from './types';

export function train(s: Scene): Activity {
  const {root,ctx}=s;
  const rx=3.43, rz=2.79;
  const track=group(root);
  // Custom rail geometry has an independent draw range as the track unfurls.
  const rails=[-.31,.31].map(offset=>{
    const rail=part(new T.TorusGeometry(1,.019,10,96),plastic(P.ink),0,.19,0,rx+offset,rz+offset,3.61);
    rail.rotation.x=Math.PI/2;
    // Order triangles by sleeper, rather than by the rows around a tube's cross-section.
    const ordered:number[]=[], index=rail.geometry.index!.array;
    for(let i=0;i<96;i++) for(let side=0;side<10;side++){
      const start=(side*96+i)*6;
      for(let k=0;k<6;k++)ordered.push(index[start+k]);
    }
    rail.geometry.setIndex(ordered);
    rail.geometry.setDrawRange(0,0);
    track.add(rail); return rail;
  });
  const sleepers=s.batch(42,geo.box(.21,.126,.95,.04),plastic(0xd17f3c),track);
  const stamp=new T.Object3D();
  for(let i=0;i<42;i++){
    const a=i/42*TAU;
    stamp.position.set(rx*Math.cos(a),.091,rz*Math.sin(a));
    stamp.rotation.y=Math.atan2(rz*Math.cos(a),rx*Math.sin(a));
    stamp.updateMatrix();
    sleepers.setMatrixAt(i,stamp.matrix);
  }
  const station=group(root,0,.025,-.36);
  station.add(part(geo.box(4.32,.33,1.69,.145),plastic(P.sun),0,.16));
  for(const x of [-1.89,1.89]) station.add(part(geo.cyl(.112,.112,2.72),plastic(P.white),x,1.64,-.62));
  station.add(part(geo.box(4.75,.35,1.55,.12),plastic(0xe92548),0,3.03,-.51));
  for(let j=0;j<11;j++)station.add(bead(j%2?P.white:P.red,(j-5)*.41,2.885,.21,.212,.22,.145));
  const whistle=group(station,0,3.57,-.49,'whistle');
  whistle.add(part(geo.ring(.45,.122,32),plastic(P.sun)),star(0,0,0,.51));
  const loco=group(root,0,0,0,'choo');
  const engine=s.toy(8,1.68,0,.01,0,loco);
  const cars=[1,11,18].map((id,i)=>{
    const color=[P.blue,P.red,0x1daa6e][i];
    const cart=group(root,0,0,0,'wagon');
    cart.add(part(geo.box(.82,.37,1.12,.1),plastic(color),0,.36));
    for(const d of [-1,1]) {
      cart.add(part(geo.box(.115,.4,1.13,.05),plastic(color),d*.381,.58));
      cart.add(star(.44*d,.47,0,.39).rotateY(Math.PI/2*d));
      for(const z of [-.33,.33]){
        cart.add(part(geo.cyl(.17,.17,.09,16),plastic(P.ink),.4*d,.156,z).rotateZ(Math.PI/2),
          bead(P.sun,.45*d,.156,z,.04,.083,.083));
      }
    }
    const x=(i-1)*1.21;
    const rider=s.toy(id,i===0?1.06:1.27,x,.37,-.26);
    return {cart,rider,x};
  });
  const steam=s.batch(5,geo.ball(12),plastic(P.white));
  let time=0, angle=1.12, boost=0, board=-1, toots=0;
  function toot() {
    if(toots<=0){
      ctx.sound('train');
      if(time>=1)confetti(root,at(0,3.6,-.5),{n:10,power:1.6,stars:true});
    }
    toots=.21; boost=1;engine.squash();
    if(board<0)board=0;
  }
  return {
    hint:()=>[{x:0,y:3.7}],
    tap:toot,
    move(p){if(Math.abs(p.dx)>.7 && boost<.61)toot();},
    tick(t,dt) {
      time+=dt;toots=Math.max(0,toots-dt);boost=Math.max(0,boost-dt*.56);
      const still=reducedMotion();
      const unfold=still?1:clamp(time/.95,0,1);
      sleepers.count=Math.floor(42*unfold);
      rails.forEach(rail=>rail.geometry.setDrawRange(0,Math.floor(96*unfold)*60));
      if(time>2.6 && board<0)board=0;
      if(board>=0 && unfold>=1)board+=dt;
      if(board>=1.85)angle-=(.52+boost*1.01)*(still?.26:1)*dt;
      const place=(object:T.Object3D,a:number)=>{
        object.position.set(rx*Math.cos(a),.224,rz*Math.sin(a));
        object.rotation.y=Math.atan2(rx*Math.sin(a), -rz*Math.cos(a));
      };
      place(loco,angle);
      whistle.rotation.z=still?0:Math.sin(t*9)*boost*.47;
      cars.forEach(({cart,rider,x},i)=>{
        place(cart,angle+.485+i*.419);
        const progress=clamp((board-i*.49)/.72,0,1);
        const k=T.MathUtils.smoothstep(progress,0,1);
        rider.root.position.set(x,.37,-.26).lerp(cart.position,k);
        rider.root.position.y+=.48*k+(still?0:Math.sin(progress*Math.PI)*1.48);
        rider.root.rotation.y=k*Math.sin(cart.rotation.y)*.47;
      });
      for(let i=0;i<5;i++){
        const f=(t*.7+i/5)%1, a=angle-.128+f*.21;
        stamp.position.set(rx*Math.cos(a)+f*.12*Math.sin(i),1.61+f*(1.8+boost),rz*Math.sin(a));
        stamp.scale.setScalar(.046+(.12+boost*.14)*Math.sin(f*Math.PI));
        stamp.updateMatrix();steam.setMatrixAt(i,stamp.matrix);
      }
      steam.instanceMatrix.needsUpdate=true;
    },
  };
}

export function parade(s:Scene): Activity {
  const {root,ctx}=s;
  const flag=group(root,2.03,3.72,.3,'flag');
  flag.add(part(geo.capsule(.062,2.26),plastic(P.white),0,-.52),bead(P.sun,0,.71,0,.157));
  const cloth=part(new T.PlaneGeometry(1.54,1.04,20,4),plastic(0xee2454),-.76,0,0);
  flag.add(cloth,star(-.8,.01,.18,.64));
  const position=cloth.geometry.getAttribute('position');
  for(const dir of [-1,1]){
    const mast=group(root,3.48*dir,0,-1.27);
    mast.add(part(geo.capsule(.07,3.78),plastic(P.white),0,1.88),star(0,3.93,0,.59));
  }
  for(let i=0;i<15;i++){
    const x=(i-7)*.44;
    root.add(part(geo.cone(.235,.54,3),plastic(colors[i%6]),x,3.03+x*x*.068,-1.29).rotateZ(Math.PI));
  }
  const walkers=[9,11,1,18,2].map((type,i)=>{
    const size=[1.23,1.46,1.61,1.31,1.13][i];
    const toy=s.toy(type,size,0,0,0);
    if(toy.bear)toy.bear.crown.visible=false;
    const hat=group(toy.root,0,type===1?1.36:toy.height,0);
    hat.add(plate(P.red,.22,.29,.08),rim(P.sun,.225,.034,.035),
      bead(P.ink,0,-.07,.172,.222,.038,.138),star(0,.13,.213,.147),
      bead(P.white,.079,.351,0,.083,.187,.09).rotateZ(-.42));
    const shadow=shade(root,.84,0,.022,0);
    return {toy,hat,shadow};
  });
  // A drum with crossed sticks for Bear and a brass horn for Duck.
  const drum=group(walkers[2].toy.root,0,.29,.55);
  drum.add(plate(P.red,.302,.34,0),plate(P.white,.298,.042,.179),rim(P.sun,.298,.03,.17),rim(P.sun,.298,.032,-.164));
  const sticks=[-1,1].map(d=>{
    const club=group(drum,.34*d,.38,-.14);
    club.add(part(geo.capsule(.019,.37),plastic(P.tan),-.122*d,0,.087).rotateZ(d*1.07),
      bead(P.sun,-.275*d,.08,.109,.058));return club;
  });
  const horn=group(walkers[1].toy.root,0,.64,.36);
  horn.add(part(geo.cyl(.19,.037,.37),plastic(P.sun),0,0,.19).rotateX(Math.PI/2),
    part(geo.ring(.18,.034),plastic(P.peach),0,0,.372),part(geo.disc(.152),plastic(0x853c0b),0,0,.379));
  let x=1.86,y=3.83,lead=0,phase=0,burst=0,march=0;
  function steer(p:Touch){
    x=clamp(p.x,-2.11,3.48);y=clamp(p.y,2.45,4.5);lead=3.1;
  }
  return {
    hint:()=>[{x:flag.position.x-.67,y:flag.position.y},{x:-1.57,y:4.09}],
    down(p){steer(p);if(march<=0)march=16;audio.chime('tap');},
    move:steer,
    tap(p){steer(p);ctx.sound('giggle');walkers.forEach(w=>w.toy.squash(.62));},
    tick(t,dt){
      const still=reducedMotion();
      march=Math.max(0,march-dt);
      const parade=lead>0 || march>0 || t%12>7.4;
      phase+=dt*(parade?Math.PI*2:4.2);
      if(parade && burst<=0){confetti(root,at(0,3.9,-1),{n:32,power:2,stars:true});burst=2.9;}
      burst-=dt;lead=Math.max(0,lead-dt);
      if(!lead){x=Math.sin(t*.66)*2.1+.65;y=3.85+Math.sin(t*2)*.09;}
      flag.position.x=T.MathUtils.damp(flag.position.x,x,11,dt);
      flag.position.y=T.MathUtils.damp(flag.position.y,y+.38,11,dt);
      flag.rotation.z=still?0:(flag.position.x-x)*.12+Math.sin(phase)*.085;
      for(let i=0;i<position.count;i++){
        const u=position.getX(i)-.77;
        position.setZ(i,.12*Math.sin(u*5+t*6)*u);
      }
      position.needsUpdate=true; cloth.geometry.computeVertexNormals();
      walkers.forEach(({toy,hat,shadow},i)=>{
        const a=still?0:phase*(1+.05*i)+i*3.3;
        const hop=still?0:Math.abs(Math.sin(a))*(parade?.49:.135);
        const center=(i-2)*1.53;
        const lateral=clamp(flag.position.x*.21,-.44,.53);
        const pos=toy.root.position;
        pos.x=center+lateral+Math.cos(a)*.083;
        pos.z=1.33-Math.abs(i-2)*.47+.28*Math.sin(t*1.4+i);
        pos.y=hop*(i===4?2.15:i===0?.52:1)+(i===4?.18:0);
        toy.root.rotation.y=lateral+.19*Math.sin(a);
        toy.root.rotation.z=[.32,-.28,.16,.36,-.42][i]*Math.sin(a);
        if (i===3 || i===0)toy.root.rotation.x=.24*Math.cos(a*2);
        hat.rotation.z=.23*Math.sin(a*2);
        shadow.position.set(pos.x,.024,pos.z);
        shadow.scale.setScalar(1.52-pos.y*.57);
      });
      if(!still)sticks.forEach((club,i)=>{club.rotation.z=(i?-1:1)*(.33+.58*Math.sin(phase*2+i*Math.PI));});
    },
  };
}
