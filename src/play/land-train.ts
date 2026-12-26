import * as T from 'three';
import { audio } from '../core/audio';
import { cast } from '../world/craft';
import { P, confetti, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, colors, group, plate, rim, shade, star, studs, cord } from './land-kit';
import type { Activity, Touch } from './types';

export function train(s: Scene): Activity {
  const {root,ctx}=s;
  const rx=3.43, rz=2.79;
  const track=group(root);
  // Custom rail geometry has an independent draw range as the track unfurls.
  const rails=[-.347,.347].map(offset=>{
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
  const sleepers=s.batch(42,new T.BoxGeometry(.21,.126,.95),plastic(0xd17f3c),track);
  const stamp=new T.Object3D();
  for(let i=0;i<42;i++){
    const a=i/42*TAU;
    stamp.position.set(rx*Math.cos(a),.091,rz*Math.sin(a));
    stamp.rotation.y=Math.atan2(rz*Math.cos(a),rx*Math.sin(a));
    stamp.updateMatrix();
    sleepers.setMatrixAt(i,stamp.matrix);
  }
  const station=group(root,0,.025,-.36);
  station.add(part(geo.box(4.32,.74,1.69,.139),plastic(0x0873c9),0,.36),
    part(geo.box(4.43,.184,1.79,.091),plastic(P.sun),0,.751));
  for(const x of [-1.89,1.89]){
    const pillar=group(station,x,.837,-.62);
    pillar.add(part(geo.cyl(.097,.114,2.41),plastic(P.cream),0,1.177),plate(0x1786d5,.181,.401,.174),
      rim(P.sun,.152,.043,.386),plate(0x1786d5,.168,.276,2.131));
  }
  station.add(part(geo.box(4.76,.225,1.641,.111),plastic(0xde163a),0,3.261,-.519));
  station.add(cast('station-awning',g=>{
    for(let j=0;j<11;j++){
      const material=plastic(j%2?P.white:P.red);
      g.add(part(geo.cyl(.212,.212,1.637,12),material,(j-5)*.41,3.366,-.506).rotateX(Math.PI/2),
        part(geo.ball(12),material,(j-5)*.41,3.211,.278,.212,.252,.116));
    }
  }));
  const whistle=group(station,0,3.765,.41,'whistle');
  whistle.add(part(geo.cyl(.57,.57,.194),plastic(P.cream)).rotateX(Math.PI/2),
    part(geo.ring(.54,.085,32),plastic(P.sun),0,0,.098),
    bead(P.red,0,0,.176,.083));
  studs(s,whistle,P.blue,12,i=>[.394*Math.sin(i*TAU/12),.394*Math.cos(i*TAU/12),.113,.039]);
  const hands=[.143,.177].map((r,i)=>{
    const pivot=group(whistle,0,0,.128+i*.035);
    pivot.add(part(geo.box(.067,r*2,.046,.022),plastic(P.ink),0,r));
    return pivot;
  });
  const loco=group(root,0,0,0,'choo');
  const engine=s.toy(8,1.68,0,.01,0,loco);
  const cars=[1,11,18].map((id,i)=>{
    const color=[P.blue,P.red,0x1daa6e][i];
    const cart=group(root,0,0,0,'wagon');
    cart.add(part(geo.box(.81,.296,1.113,.091),plastic(color),0,.356),
      part(geo.box(.84,.092,1.12,.043),plastic(P.sun),0,.238));
    cart.add(cast('station-bogie',g=>{
      for(const d of [-1,1]) {
        g.add(star(.44*d,.535,0,.345).rotateY(Math.PI/2*d));
        for(const z of [-.33,.33]){
          g.add(part(geo.cyl(.175,.175,.133,16),plastic(P.ink),.351*d,.179,z).rotateZ(Math.PI/2),
            part(geo.ball(10),plastic(P.sun),.426*d,.179,z,.04,.083,.083));
        }
      }
    }));
    for(const d of [-1,1])cart.add(part(geo.box(.115,.4,1.13,.05),plastic(color),d*.381,.58));
    const x=(i-1)*1.21;
    const rider=s.toy(id,i===0?1.06:1.27,x,.869,-.26);
    const joint=part(geo.cyl(.067,.067,1,10),plastic(P.ink));
    root.add(joint);
    return {cart,rider,x,joint};
  });
  const axis=at(0,1), segment=at(0,0);
  const steam=s.batch(5,geo.ball(12),plastic(P.white));
  let time=0, angle=.793, boost=0, board=-1, toots=0;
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
        object.position.set(rx*Math.cos(a),.252,rz*Math.sin(a));
        object.rotation.y=Math.atan2(rx*Math.sin(a), -rz*Math.cos(a));
      };
      place(loco,angle);
      whistle.rotation.z=still?0:Math.sin(t*9)*boost*.184;
      hands[0].rotation.z=.901-t*.04;
      hands[1].rotation.z=-.65-t*.48;
      cars.forEach(({cart,rider,x,joint},i)=>{
        place(cart,angle+.535+i*.453);
        const prev=i?cars[i-1].cart:loco;
        segment.subVectors(prev.position,cart.position);
        joint.scale.y=segment.length();
        joint.position.lerpVectors(prev.position,cart.position,.5);
        joint.position.y+=.27;
        joint.quaternion.setFromUnitVectors(axis,segment.normalize());
        const progress=clamp((board-i*.49)/.72,0,1);
        const k=T.MathUtils.smoothstep(progress,0,1);
        rider.root.position.set(x,.869,-.26).lerp(cart.position,k);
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
  const badge=star(-.8,.01,.064,.64);
  flag.add(cloth,badge,part(geo.capsule(.108,.398),plastic(P.red),0,-1.516),bead(P.sun,0,-1.749,0,.113));
  const position=cloth.geometry.getAttribute('position');
  for(const dir of [-1,1]){
    const mast=group(root,3.48*dir,0,-1.27);
    mast.add(part(geo.capsule(.07,4.097),plastic(P.white),0,2.082),star(0,4.13,0,.59),
      plate(P.red,.255,.297,.149),rim(P.sun,.193,.058,.285));
  }
  cord(root,0x935124,.035,Array.from({length:11},(_,i)=>{
    const x=(i-5)*.698;
    return at(x,3.298+x*x*.068,-1.29);
  }),32);
  root.add(cast('parade-bunting',g=>{
    for(let i=0;i<15;i++){
      const x=(i-7)*.44;
      g.add(part(geo.cone(.234,.54,3),plastic(colors[i%6]),x,3.03+x*x*.068,-1.29).rotateZ(Math.PI+x*.13));
    }
  }));
  const walkers=[9,11,1,18,2].map((type,i)=>{
    const size=[1.23,1.46,1.61,1.31,1.13][i];
    const toy=s.toy(type,size,0,0,0);
    if(toy.bear)toy.bear.crown.visible=false;
    const hat=group(type===1?toy.bear!.head:toy.body,0,[.723,.986,.357,.844,1.351][i],type===11?.102:0);
    hat.add(cast('parade-shako',g=>{
      g.add(part(geo.cyl(.24,.22,.29,24),plastic(P.red),0,.08),
        part(geo.ring(.225,.034,24),plastic(P.sun),0,.035).rotateX(Math.PI/2),
        bead(P.ink,0,-.07,.172,.222,.038,.138),star(0,.13,.213,.147),
        bead(P.white,.079,.351,0,.083,.187,.09).rotateZ(-.42));
    }));
    const shadow=shade(root,.84,0,.022,0);
    return {toy,hat,shadow};
  });
  // A drum with crossed sticks for Bear and a brass horn for Duck.
  const drum=group(walkers[2].toy.root,0,.29,.55);
  drum.add(plate(P.red,.302,.34,0),plate(P.white,.298,.042,.179),rim(P.sun,.298,.03,.17),rim(P.sun,.298,.032,-.164));
  for(const d of [-1,1]){
    cord(drum,P.blue,.037,[at(.258*d,.128,-.11),at(.273*d,.216,-.249),at(.179*d,.37,-.396)]);
  }
  studs(s,drum,P.cream,12,i=>[.308*Math.sin(i*TAU/12),0,.308*Math.cos(i*TAU/12),.018,.164,.018]);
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
      badge.position.z=.064-.096*Math.sin(t*6-4);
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
