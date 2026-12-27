import * as T from 'three';
import { audio } from '../core/audio';
import { block, cast, oval, sides } from '../world/craft';
import { small } from '../world/small';
import { P, confetti, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, handle, mark, mix, shade, star } from './land-kit';
import type { Activity, Touch } from './types';

const gold=0xffc400, orange=0xff7314;
const arch=3.25, dock=2.68;

// One mould and two draws for the entire flock, including the rain.
function flock(s:Scene, portal:T.Group) {
  const chick=cast('rain-duckling',g=>{
    g.add(oval(gold,0,-.121,0,.37,.283,.388),
      oval(0xffd221,0,.195,.098,.306,.307,.271),
      oval(orange,0,.12,.377,.162,.071,.135),
      oval(gold,0,-.036,-.32,.18,.17,.23).rotateX(.66));
    for(const d of sides)g.add(
      oval(P.ink,d*.128,.227,.339,.044,.058,.041,10),
      oval(0xffad00,d*.323,-.05,-.051,.082,.16,.227,10).rotateX(.41));
  });
  const drops=Array.from({length:15},()=>({age:1,x:0,y:0,v:0}));
  const mould=small(chick.geometry), paint=chick.material as T.Material;
  const ring=s.batch(6,mould,paint,portal);
  const rain=s.batch(drops.length,mould,paint);
  rain.name='duck-rain'; rain.count=0;
  const pin=new T.Object3D();
  let cursor=0;
  return {
    pour(x:number,y:number,count=5) {
      for(let i=0;i<count;i++){
        const drop=drops[cursor++%drops.length];
        drop.age=-.088*i;drop.x=x+Math.sin(i*2.39)*.37;drop.y=y;
        drop.v=(i%2?-1:1)*(.44+i*.18)-x*.24;
      }
    },
    tick(dt:number,spin:number,still:boolean){
      if(portal.visible) {
        for(let i=0;i<6;i++){
          const a=(i+.5)*TAU/6;
          pin.position.set(Math.sin(a)*1.88,Math.cos(a)*1.88,.236);
          pin.rotation.set(0,Math.sin(a-spin)*-.53,-spin+.23*Math.sin(2*a+spin),'ZXY');
          pin.scale.setScalar(.81);pin.updateMatrix();ring.setMatrixAt(i,pin.matrix);
        }
        ring.instanceMatrix.needsUpdate=true;
      }
      rain.count=0;
      for(const drop of drops){
        if(drop.age>=1)continue;
        const u=drop.age+=dt*.727;
        if(u<0||u>=1)continue;
        const hop=Math.max(0,Math.sin((u-.62)*Math.PI/.38));
        const y=mix(drop.y,.285,Math.min(1,(u/.62)**2))+hop*.614;
        pin.position.set(drop.x+drop.v*u,still?drop.y-.45:y,still ? .43 : 1.62*u);
        pin.rotation.set(0,-drop.v*.56,still?0:drop.v*Math.sin(u*7)*.28);
        pin.scale.setScalar(.8*Math.min(1,(1-u)*6));
        pin.updateMatrix();rain.setMatrixAt(rain.count++,pin.matrix);
      }
      rain.visible=!!rain.count;
      if(rain.count)rain.instanceMatrix.needsUpdate=true;
    },
  };
}

function friend(s:Scene,side:number) {
  const teddy=side<0;
  const perch=group(s.root,side*dock,.022,.43);
  const pad=group(perch,0,1,.03,teddy?'cub':'truck');
  pad.name='duck-'+pad.userData.pick;
  handle(pad,0,0,0,1.16,1.37,.99);
  const shadow=shade(s.root,1.36,side*dock,.017,.43);
  const old=s.toy(teddy?1:9,teddy?1.73:2.16,0,0,0,perch);
  const next=s.toy(11,teddy?2.11:1.82,0,teddy?0:.576,0,perch);
  next.root.name=teddy?'duck-bear':'duck-wagon';
  if(teddy) {
    const rig=old.bear!;
    const crown=rig.crown.clone(), tie=rig.tie.clone();
    crown.position.set(-.04,.933,.105);crown.rotation.z=.14;
    tie.position.set(0,.39,.409);
    next.body.add(crown,tie);
    next.body.add(cast('duck-ears',g=>{
      for(const d of sides)g.add(
        oval(0xc47b43,d*.247,.872,.075,.141,.137,.092),
        oval(0xffc886,d*.252,.875,.137,.103,.098,.051));
    }));
  }else{
    next.body.add(cast('duck-wagon',g=>{
      g.add(block(P.red,0,.04,.086,.935,.383,.814,.093),
        block(0xe51a39,0,.235,.144,.988,.082,.777,.04),
        block(P.ink,0,.124,.497,.731,.187,.042),
        block(0x23bffe,0,.129,.518,.678,.134,.026),
        block(P.red,0,.129,.531,.046,.15,.022),
        block(0x164ebb,0,-.109,.493,1.019,.112,.18,.056),
        block(P.sun,0,.13,-.483,.901,.422,.476,.06),
        block(orange,0,.352,-.517,.981,.087,.526,.039),
        block(0x204680,0,.978,.105,.206,.068,.158),
        oval(P.red,0,1.038,.107,.08,.098,.08));
      for(const d of sides){
        g.add(oval(P.sun,d*.362,-.041,.49,.067,.059,.052),
          block(P.white,d*.18,.137,.533,.025,.095,.014,.006).rotateZ(-.57),
          block(0x23bffe,d*.469,.115,.264,.027,.142,.231));
        for(const z of [-.442,.343]) {
          g.add(part(geo.cyl(.205,.205,.148,20),plastic(P.ink),.458*d,-.106,z).rotateZ(Math.PI/2),
            oval(0x198dff,.541*d,-.106,z,.033,.124,.124),
            oval(P.cream,.562*d,-.106,z,.026,.061,.061));
        }
      }
    }));
  }
  for(const c of [old,next])c.body.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry);});
  next.root.visible=false;
  return {perch,shadow,pad,old,next,side,duck:false,flip:1,owner:-1,dx:0,dy:0,inside:false};
}
type Friend=ReturnType<typeof friend>;
type Grip={p:Touch;age:number;bird?:Friend;cloud?:number;start:number;last:number;paired:boolean;dragged:boolean};

export function ducks(s: Scene): Activity {
  const {root,ctx}=s;
  const duck=s.toy(11,3.28,0,.09,.45);
  const belly=group(duck.root,0,.51,.11,'quack');
  belly.name='duck-squeeze';
  handle(belly,0,0,0,.41,.55,.47);
  shade(root,1.82,0,.017,.43);
  const pair=sides.map(d=>friend(s,d));
  const portal=group(root,0,arch,-1.23);
  portal.name='duck-portal';
  portal.add(part(geo.disc(1.86),plastic(0x5327b0)),part(geo.ring(1.84,.196,64),plastic(gold)),
    part(geo.ring(1.66,.064,60),plastic(orange),0,0,.09));
  // Off-centre candy rings read as a deep turning funnel as the gate spins.
  for(let i=0;i<4;i++){
    const angle=i*.96;
    portal.add(part(geo.ring(1.409-i*.339,.088,44),plastic([P.pink,P.sky,P.white,gold][i]),
      .16*Math.cos(angle),.16*Math.sin(angle),.034));
  }
  const babies=flock(s,portal);
  const clouds=sides.map((d,i)=>{
    const g=group(root,d*3.39,4.11,-.841);
    g.add(bead(P.white,0,0,0,.936,.475,.48),bead(P.white,-d*.38,.315,0,.536),
      bead(P.white,d*.55,.14,0,.51,.36,.384));
    const pad=group(g,0,.145,0,'rain'+i);
    pad.name='duck-cloud'+i;
    handle(pad,0,0,0,1.19,.764,.65);
    const bill=group(g,-d*.346,.272,.527);
    bill.add(bead(P.ink,-d*.183,.128,.032,.065),bead(P.ink,d*.181,.125,.052,.065),
      bead(orange,-d*.023,-.027,.114,.232,.099,.212),
      bead(P.pink,d*.324,.022,.062,.108,.049,.046));
    return {g,pad,bill,d,pulse:0};
  });
  const sockets=group(root,0,4.54,.046);
  const off=plastic(P.white,{glow:.31}),on=plastic(gold,{glow:.38});
  const pips=[-1,0,1].map(i=>{
    const x=i*.97,y=-Math.abs(i)*.191;
    sockets.add(bead(0x287ed7,x,y,-.052,.431,.431,.136),
      part(geo.ring(.406,.044,24),plastic(P.mint),x,y));
    const pip=star(x,y,.112,.542);
    sockets.add(pip);return pip;
  });

  const hands=new Map<number,Grip>();
  let pending:boolean|undefined;
  let power=0,open=0,world=false,spin=0,boost=0,echo=1,start=0;
  let stretch=0,distance=0,swallow=1,sound=0,glitter=0,width=1,guide=0;
  let shower:ReturnType<typeof confetti>|undefined;
  function quack(side:number,velocity=side||1) {
    if(!sound){ctx.sound('duck');sound=.135;}
    duck.squash(.68);
    start=side;echo=0;boost=clamp(boost+velocity*2.13,-4,4);
  }
  function rain(i:number,count=5) {
    const cloud=clouds[i];
    cloud.pulse=1;
    babies.pour(cloud.g.position.x,cloud.g.position.y-.23,count);
    if(!sound){audio.material('water',.85);sound=.13;}
  }
  function stars(x:number,y:number){
    if(glitter>0)return;
    glitter=.32;
    shower?.();shower=confetti(root,at(x,y),{n:23,stars:true,power:2.67,colors:[gold,P.white,P.peach]});
  }
  function flip(f:Friend,value=!f.duck) {
    if(f.duck===value)return;
    f.duck=value;f.flip=0;
    (value?f.next:f.old).squash(.57);
  }
  function theme(on:boolean) {
    if(on===world)return;
    world=on;s.style('land-ducks',on);ctx.sky(on?0x89dfff:undefined);
  }
  function all(on:boolean,through=false){
    power=on?3:0;
    theme(on);
    // Let the original toys slip behind the rim before the new ones emerge.
    pending=through?on:undefined;
    if(!through)for(const f of pair)flip(f,on);
    if(through){
      swallow=0;boost=on?5:-5;
      audio.material('rubber',.71);
    }else stars(0,arch);
    if(on){rain(0,4);rain(1,4);}
    guide=1;
  }
  function pump(amount:number) {
    if(power===3)return;
    power=Math.min(3,power+amount);
    if(power===3)all(true);
  }
  function span(){
    const [a,b]=hands.values();
    return Math.hypot(b.p.x-a.p.x,b.p.y-a.p.y);
  }
  function park(f:Friend){
    f.owner=-1;f.inside=false;
  }
  function transform(f:Friend) {
    pending=undefined;power=3;
    flip(f);theme(pair.some(b=>b.duck));
    if(!world)power=0;
    stars(f.perch.position.x,arch);quack(f.side,-f.side);
    audio.material(f.duck?'rubber':'wood',.72);
    guide=f.side<0?2:3;
  }
  const targets=[belly,...pair.map(f=>f.pad),...clouds.map(c=>c.pad)];
  return {
    targets:()=>targets,
    receive(kind) {
      const flower=kind==='flower'||kind==='feather'||kind==='trumpet';
      return {
        action:'ride',size:flower?1.16:.88,
        to(out){duck.body.localToWorld(flower?out.set(.208,.569,.649):out.set(0,1.052,.099));},
        onLand(){
          quack(0);
          if(kind==='duck'||kind==='heart')all(true);
        },
      };
    },
    hint(){
      if(!guide&&!power)return [mark(belly)];
      if(guide===3)return [mark(clouds[0].pad)];
      if(guide===4)return [mark(belly),mark(belly,0,world?-.71:.88)];
      const f=pair[guide===2?1:0];
      return [mark(f.pad),at(0,arch)];
    },
    cheekHint:()=>power>0?[at(-.88,arch),at(.88,arch)]:undefined,
    down(p) {
      if(pending!==undefined){
        for(const f of pair)flip(f,pending);
        pending=undefined;swallow=1;
      }
      const bird=pair.find(f=>p.key===f.pad.userData.pick&&f.owner<0);
      const cloud=clouds.findIndex(c=>c.pad.userData.pick===p.key);
      const grip:Grip={p,bird,age:0,start:power,last:0,paired:false,dragged:false};
      hands.set(p.id,grip);
      if(hands.size===2){
        distance=span();
        for(const hand of hands.values()){
          hand.paired=true;
          if(hand.bird)park(hand.bird);
        }
        quack(0);return;
      }
      if(hands.size>2){grip.paired=true;rain(p.x<0?0:1,2);return;}
      if(cloud>=0){
        grip.cloud=cloud;rain(cloud);guide=4;
      }else{
        if(bird){
          bird.owner=p.id;bird.dx=bird.perch.position.x;bird.dy=bird.perch.position.y;
          (bird.duck?bird.next:bird.old).squash(.53);
        }
        quack(bird?.side??0);
        if(world&&!bird){rain(p.x<0?0:1,3);stars(clamp(p.x,-2.4,2.4),arch);}
        else if(!bird)pump(1);
      }
    },
    move(p) {
      const hand=hands.get(p.id);
      if(!hand)return;
      if(hand.paired) {
        if(hands.size!==2||!Number.isFinite(distance))return;
        stretch=clamp((span()-distance)/1.94,-1,1);
        if(Math.abs(stretch)===1){
          distance=Infinity;
          all(stretch>0,true);
          stretch=0;
        }
        return;
      }
      const {bird:f,cloud}=hand;
      if(f){
        if(Math.hypot(p.dx,p.dy)>.39)hand.dragged=true;
        // Test the whole segment so even a fast swipe through the gate lands.
        const a=f.dx,b=f.dy+1-arch;
        f.dx=clamp(f.dx+p.dx-hand.last,-3.53,3.53);
        hand.last=p.dx;
        f.dy=clamp(.02+p.dy,.02,4.02);
        const dx=f.dx-a,dy=f.dy+1-arch-b;
        const u=clamp(-(a*dx+b*dy)/(dx*dx+dy*dy||1),0,1);
        if(!f.inside&&Math.hypot(a+u*dx,b+u*dy)<1.46){
          f.inside=true;transform(f);
        }else if(f.inside&&Math.hypot(f.dx,f.dy+1-arch)>1.84)f.inside=false;
      }else if(cloud!==undefined){
        if(Math.abs(p.dx-hand.last)>.82){rain(cloud,3);hand.last=p.dx;}
      }else if(p.dy< -1.19&&power>0){
        all(false,true);hand.paired=true;
      }else if(p.dy>1.57&&swallow===1){
        all(true,true);hand.paired=true;
      }else if(Math.abs(p.dx-hand.last)>1.27){
        quack(0,Math.sign(p.dx-hand.last));pump(1);hand.last=p.dx;
      }
    },
    up(p,cancelled) {
      const hand=hands.get(p.id);
      if(!hand)return;
      hands.delete(p.id);stretch=0;
      if(hand.paired)return;
      const f=hand.bird;
      if(f){
        park(f);
        if(!cancelled&&!hand.dragged&&Math.hypot(p.dx,p.dy)<.48){
          if(world)transform(f);
          else pump(1);
        }
      }
    },
    tick(t,dt) {
      const still=reducedMotion();
      const ease=still?1:1-Math.exp(-dt*13);
      let squeeze=0,drag=false;
      for(const hand of hands.values()){
        hand.age+=dt;
        if(hand.paired)continue;
        const {p,cloud,bird}=hand;
        if(bird)drag=true;
        else if(cloud!==undefined){
          const c=clouds[cloud];
          c.g.position.x=clamp(c.d*3.39+p.dx,-3.61,3.61);
          if(hand.age>.54){rain(cloud,3);hand.age=0;}
        }else{
          squeeze=1;
          if(hand.age>.22&&hand.start<3)pump(2.7*dt);
        }
      }
      echo+=dt;sound=Math.max(0,sound-dt);glitter=Math.max(0,glitter-dt);
      const before=swallow;
      swallow=still?1:Math.min(1,swallow+dt*1.27);
      if(before<.5&&swallow>=.5&&pending!==undefined){
        for(const f of pair)flip(f,pending);
        pending=undefined;
        if(world)stars(0,arch);
      }
      const vortex=swallow===1?0:Math.sin(Math.PI*swallow)**2;
      open+=(Math.max(power/3,drag?1:0,stretch>0 ? .86 : 0,vortex)-open)*ease;
      width+=(1+stretch*.5+vortex*.42-width)*ease;
      boost*=Math.exp(-1.53*dt);
      if(!still)spin+=dt*(.56+boost);
      portal.visible=open>.01;
      portal.scale.setScalar((.36+.64*open)*width);
      portal.rotation.z=spin;
      babies.tick(dt,spin,still);
      sockets.visible=power<3&&!drag&&swallow===1;
      pips.forEach((m,i)=>{
        m.material=power>=i+1?on:off;
        m.scale.setScalar(.542+.101*clamp(power-i,0,1));
      });
      clouds.forEach(({g,d,pulse,bill},i)=>{
        let held=false;
        for(const h of hands.values())if(!h.paired&&h.cloud===i)held=true;
        if(!held)g.position.x+=(3.39*d*(1-vortex)-g.position.x)*ease;
        g.position.y=4.16+Math.sin(t*1.63+i*3)*.163-vortex*.69;
        g.rotation.z=Math.sin(t*2.6+i)*.115*open;
        g.scale.set(1+.17*pulse,1-.24*pulse,1).multiplyScalar(1-vortex*.91);
        bill.scale.setScalar(.79+.22*Math.max(pulse,open));
        clouds[i].pulse=Math.max(0,pulse-3*dt);
      });
      const bounce=(i:number)=>{
        const u=clamp((echo-Math.abs(i-start)*.132)/.49,0,1);
        return still?0:4*u*(1-u);
      };
      const jump=bounce(0);
      duck.root.position.y=.086+open*.26*jump+vortex*2.96;
      duck.root.rotation.y=still?0:boost*.123;
      duck.root.rotation.z=world?vortex:-vortex;
      const size=(3.28-open*.92)*(drag ? .73 : 1)*(1-.94*vortex);
      duck.root.scale.set(1+.094*squeeze,1-.211*squeeze,1).multiplyScalar(size);
      for(const f of pair){
        const {perch,old,next,side,shadow}=f;
        const held=f.owner>=0;
        const leap=bounce(side);
        const change=still?0:Math.sin(Math.PI*f.flip);
        f.flip=Math.min(1,f.flip+dt*3.24);
        const toX=held?f.dx:side*dock;
        const toY=held?f.dy:.022+leap*.52+change*.34;
        perch.position.x+=(mix(toX,0,vortex)-perch.position.x)*ease;
        perch.position.y+=(mix(toY,arch,vortex)-perch.position.y)*ease;
        perch.position.z=held?1.25:.43;
        perch.rotation.y=-side*(side>0&&f.duck ? .62 : .416)+change*side*.61;
        perch.rotation.z=side*((held ? .157 : 0)+leap*.206+vortex*.97);
        perch.scale.setScalar((held ? .865 : 1)*(1-.36*change)*(1-.93*vortex));
        shadow.position.x=perch.position.x;
        shadow.scale.setScalar(1/(1+.8*perch.position.y));
        old.root.visible=!f.duck;next.root.visible=f.duck;
      }
    },
    dispose(){shower?.();},
  };
}
