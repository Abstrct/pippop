import * as T from 'three';
import { audio } from '../core/audio';
import { P, confetti, reducedMotion, ease } from '../world/kit';
import { small } from '../world/small';
import { world } from '../world/world';
import { Scene, clamp, shade, at as v, handle, mark } from './land-kit';
import { buzzer } from './buzzer';
import { detail } from './network-finish';
import { at, orb, disc, ring, star, box } from './network-kit';
import type { PlayContext, Activity, Touch } from './types';

const {sin,PI}=Math;

export function make(ctx: PlayContext): Activity {
  const scene = new Scene(ctx);
  return scene.finish(red(scene));
}

function red(s:Scene):Activity {
  const {root:g,ctx}=s;
  const bear=s.toy(1,2.84,0,.029,-1.12);
  const rig=bear.bear!;
  const big=at(g,0,.012,1.41,'press');big.scale.setScalar(2.974);
  const cap=buzzer(s,big,'press');
  const glasses=at(rig.head,0,.056,.387);
  box(glasses,0xffa41b,0,.025,0,.129,.057,.065,.027);
  for(const d of [-1,1]) {
    ring(glasses,P.red,d*.19,0,0,.166,.042);
    orb(glasses,0x282852,d*.19,0,.01,.15,.15,.04);
    orb(glasses,0x98eaff,d*.19-.035,.05,.052,.07,.017,.016).rotation.z=.5;
    star(glasses,d*.19+.058,-.047,.052,.071,P.sun);
  }
  const flock=Array.from({length:5},()=>{
    const duck=s.toy(11,.97);
    duck.root.traverse(m=>{m.castShadow=false;});
    return duck;
  });
  const whiskers=at(rig.head,0,-.139,.429);
  for(const d of [-1,1]) {
    orb(whiskers,P.ink,.16*d,0,0,.2,.077,.047).rotation.z=-.26*d;
    orb(whiskers,P.ink,.345*d,-.008,0,.086,.042,.046).rotation.z=.53*d;
  }
  const caper=at(g);
  const rocket=s.toy(2,1.55,0,0,0,caper);
  const flare=at(caper);
  orb(flare,P.peach,0,-.124,0,.227,.546,.22);
  orb(flare,P.sun,0,-.099,.096,.168,.357,.173);
  // Everything on stage is reachable, even through a loop of the glasses.
  const hits:T.Object3D[]=[];
  function grip(parent:T.Object3D,key:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    const target=at(parent,x,y,z,key);
    target.name='bonk-'+key;
    if(key.startsWith('duck'))target.userData.keepsake='duck';
    if(key==='rocket')target.userData.keepsake='rocket';
    handle(target,0,0,0,w,h,d);hits.push(target);
    return target;
  }
  const button=grip(big,'press',0,.279,0,.708,.339,.688);
  const cuddle=grip(bear.root,'hug',0,.799,.157,.577,.73,.311);
  // Orient the thumb pad towards the camera. Boots hide in the plinth.
  const boots=[-1,1].map(d=>{
    const boot=at(big,d*.334,-.048,.107);
    detail(boot,'buzzer-boot',b=>{
      orb(b,0x083688,0,-.104,.028,.18,.057,.242);
      orb(b,P.sky,0,-.062,.04,.178,.096,.227);
      orb(b,P.cream,0,-.035,.155,.133,.058,.096);
      disc(b,P.sun,0,.019,0,.086,.147);
    });
    return boot;
  });
  const shadow=shade(g,2.42,0,.026,1.45);
  const little=at(g,2.42,.33,.19);
  const mini=buzzer(s,little,'tiny');
  cap.name='big-cap';mini.name='tiny-cap';
  const smallKey=grip(little,'tiny',0,.31,0,.83,.61,.77);
  const plinth=at(g,2.42,.01,.19);
  detail(plinth,'cubby-drum',p=>{
    disc(p,0x154dc0,0,.192,0,.748,.368);
    ring(p,P.sun,0,.048,0,.715,.064).rotateX(PI/2);
    for(let i=-1;i<2;i++)star(p,.422*i,.22,.761-.131*Math.abs(i),.207,P.white);
  });

  const pieces=[
    ...flock.map((d,i)=>grip(d.root,'duck'+i,0,.54,.114,.559,.604,.5)),
    grip(caper,'rocket',0,.976,0,.816,1.24,.686),
    grip(glasses,'specs',0,0,.014,.437,.25,.122),
    grip(whiskers,'moustache',0,0,.024,.452,.123,.091),
  ];
  for(const toy of [...flock,rocket])toy.body.traverse(o=>{
    if(o instanceof T.Mesh)o.geometry=small(o.geometry);
  });
  const hands=new Set<number>(), hugs=new Set<number>();
  type Grab={who:number;item:T.Object3D;rest:T.Vector3;home:T.Vector3;x:number;y:number;z:number;spin:number};
  let grab:Grab|undefined;
  const bag:number[]=[];
  let trick=-1,age=10,air=0,heldFor=0,compress=0,kick=0,dip=0,pats=0;
  let rise=0,inviteTiny=false;
  let race=0,answer=false,showTiny=false,miniPress=0,running=2,side=1,won=1;
  let burst:ReturnType<typeof confetti>|undefined;
  const aim=v(0,0), down=v(0,-1);
  function playTrick(bigPop:boolean,guest=-1) {
    if(grab)return;
    if(guest>=0)trick=guest;
    else{
      if(!bag.length)bag.push(0,1,2,3,4);
      let i=Math.floor(Math.random()*bag.length);
      if(bag[i]===trick)i=(i+1)%bag.length;
      trick=bag.splice(i,1)[0];
    }
    age=0;
    bear.squash(bigPop ? .98 : .49);
    ctx.sound((['duck','giggle','train','sneeze','boing'] as const)[trick]);
    burst?.();
    burst=confetti(g,v(-side*2.62,bigPop?2.84:1.49,.08),{n:bigPop?28:12,stars:true,power:bigPop?3.3:2.34});
  }
  function deflate() {
    air=0;compress=1;kick=1;
    ctx.sound('boing');
  }
  function release(guest=-1) {
    pats++;race=0;answer=true;
    if(pats===2)inviteTiny=true;
    if(pats>=2)showTiny=true;
    const full=air>.82;
    playTrick(full,guest);
    if(full){air=.16;kick=1;}
    if(pats%3===0){running=0;side=-side;}
  }
  function catchPiece(p:Touch,item:T.Object3D) {
    const prop=item.parent!;
    const home=prop.getWorldPosition(v(0,0));
    grab={who:p.id,item:prop,rest:prop.position.clone(),home,x:home.x,y:home.y,z:home.z,spin:0};
    audio.material('rubber',.69);
  }
  function letGo() {
    if(!grab)return;
    grab.item.position.copy(grab.rest);
    grab=undefined;
  }
  const sleeves=[-1,1].map(()=>orb(bear.body,0xc9793b,0,0,0,.106));
  const shoulders=[rig.left.position.clone(),rig.right.position.clone()];
  function reach(paw:T.Group,target:T.Object3D,amount:number) {
    if(!amount)return;
    // Follow the cap in Bear's own space, including the puffed-up pose.
    target.localToWorld(aim.set(0,.364,0));
    bear.body.worldToLocal(aim).sub(paw.position);
    const distance=aim.length();
    const sleeve=sleeves[Number(paw===rig.right)];
    // Slide a round padded paw down the extending sleeve. Stitches and
    // toe pads keep their original proportions even at full extension.
    const slide=amount*Math.max(0,distance-.206);
    destination.setFromUnitVectors(down,aim.normalize());
    sleeve.visible=slide>.045;
    sleeve.position.copy(paw.position).addScaledVector(aim,slide*.5);
    sleeve.scale.y=.088+slide*.5;
    sleeve.quaternion.copy(destination);
    paw.position.addScaledVector(aim,slide);
    paw.quaternion.slerp(destination,amount);
  }
  const destination=new T.Quaternion();
  const unit=(x:number)=>clamp(x,0,1);
  return {
    receive(kind){
      // Let the visitor take a turn. Some guests can ask for a favourite
      // trick without using up any of the five surprises in Bear's bag.
      const trick=['duck','marble','rocket','feather','balloon'].indexOf(kind);
      return {
        action:'bounce',size:1.06,returnToPocket:true,returnDelay:.36,
        to(out){cap.localToWorld(out.set(0,.564,0));},
        onLand(){
          dip=1;audio.material('rubber',.6);
          if(!hands.size&&!hugs.size&&!grab)release(trick);
        },
      };
    },
    targets:()=>hits,
    hint(){
      if(inviteTiny&&little.visible)return [mark(smallKey)];
      if(air>.05)return [mark(cuddle),mark(cuddle,0,-.36)];
      if(pats%2)return [mark(button),mark(button,.058,-.031),mark(button)];
      return [mark(button)];
    },
    down(p) {
      const item=pieces.find(h=>h.userData.pick===p.key);
      if(item&&!grab){catchPiece(p,item);return;}
      if(p.key==='hug'){
        hugs.add(p.id);deflate();
        if(!pats){showTiny=true;answer=true;race=.85;}
        return;
      }
      if(p.key==='tiny'){
        inviteTiny=false;miniPress=1;deflate();playTrick(false);return;
      }
      if(answer&&race>1.16)won=0;
      answer=false;
      if(!hands.size){heldFor=0;dip=1;audio.chime('bonk');}
      hands.add(p.id);air=unit(air+.206);
    },
    move(p){
      if(grab?.who!==p.id)return;
      const c=grab;
      const factor=1-c.z/world.camera.position.z;
      c.x=clamp(c.home.x+p.dx*factor,-3.45,3.45);
      c.y=clamp(c.home.y+p.dy*factor,.36,4.88);
      c.spin=clamp(p.dx*.26,-.65,.65);
    },
    up(p,cancelled){
      if(grab?.who===p.id){
        letGo();
        if(!cancelled){audio.chime('pop');bear.squash(.59);}
        return;
      }
      hugs.delete(p.id);
      if(!hands.delete(p.id)||hands.size)return;
      if(!cancelled)release();
      else {air=0;dip=0;}
    },
    tick(t,dt){
      const still=reducedMotion(),held=hands.size>0;
      if(!grab)age+=dt;
      if(held){
        heldFor+=dt;
        if(!hugs.size&&heldFor>.17){
          const old=air;
          air=unit(air+dt*.67);
          if(Math.floor(old*5)!==Math.floor(air*5))audio.material('rubber',.44+.43*air);
        }
      }else air=Math.max(0,air-dt*.097);
      if(hugs.size)compress=1;
      else compress=Math.max(0,compress-dt*3.52);
      kick=Math.max(0,kick-dt*1.61);dip=Math.max(0,dip-dt*4);
      miniPress=Math.max(0,miniPress-dt*3.8);
      won=unit(won+dt*1.7);

      // One answer per invitation. Bear checks the child, hesitates, then
      // presses. A faster finger can always beat him to it.
      let arm=0,look=0;
      if(answer&&!grab&&!hugs.size&&!ctx.guiding?.()){
        const old=race;
        race+=dt;
        const shy=unit((race-.73)/.73)*unit((2.23-race)*3.4);
        const push=unit((race-2.06)*4.35)*unit((2.86-race)*2.94);
        const glance=unit((race-1.26)*5)*unit((2.07-race)*5);
        arm=still?0:.5*shy+push;
        look=still?0:shy*(1-glance);
        if(old<2.29&&race>=2.29){
          if(showTiny){miniPress=1;kick=1;}else dip=1;
          audio.material('wood',.56);
          playTrick(false);
        }
        if(race>2.94)answer=false;
      }
      const pop=still?0:Math.sin(kick*PI);
      if(!held)running=Math.min(2,running+dt);
      const step=still?0:Math.sin(PI*running*.5);
      const stride=step*Math.sin(running*16);
      big.position.x=side*step*1.68;
      big.position.y=.06+.56*step+.127*Math.abs(stride)+pop*.43;
      big.rotation.z=.109*stride;
      shadow.position.x=big.position.x;
      boots.forEach((b,i)=>{
        b.visible=step>.16;
        b.position.y=-.06+stride*(i?1:-1)*.063;
        b.rotation.x=stride*(i ? .52 : -.52);
      });
      // Two little tugs against the child's finger build to the big pop.
      const pulling=held&&!hugs.size?unit((heldFor-.32)*3):0;
      const tug=still?0:pulling*Math.pow(Math.max(0,sin((heldFor-.5)*10)),2);
      const press=held?1-.44*tug:dip;
      cap.position.y=.18-.179*press+pop*.183;
      cap.scale.set(1+.045*press,1-.057*press,1+.045*press);
      mini.position.y=.18-miniPress*.178;
      little.visible=plinth.visible=showTiny&&big.position.x<.54;
      if(showTiny)rise=still?1:unit(rise+dt*4.6);
      little.scale.setScalar(1.12*Math.max(.01,rise));
      plinth.scale.y=Math.max(.01,rise);
      const nerves=still?0:Math.sin(t*23)*air;
      const laugh=still?0:Math.sin(PI*won);
      const k=still?+(age<4):Math.min(ease.back(unit(age*4.92)),unit(4-age)*2);
      const swell=trick===4?k:0;
      bear.root.scale.set(2.84+air*1.47+compress*.53,2.84+air*.73-compress*.89,2.84+air*.92);
      bear.root.rotation.z=.025*nerves+laugh*.152;
      rig.head.scale.setScalar(1+.162*air+swell*(.576-.34*air));
      rig.head.rotation.y=.12*Math.sin(2.62*t)*k*(1-unit(arm*2))+.31*look*(showTiny?1:-1);
      rig.head.rotation.x=.291*look+.153*arm*look-.113*air+.204*(pulling-tug);
      rig.head.rotation.z+=.136*look-.126*compress;
      sleeves[0].visible=sleeves[1].visible=false;
      rig.left.position.copy(shoulders[0]);
      rig.right.position.copy(shoulders[1]);
      rig.left.rotation.set(0,0,-.6-1.36*air-.84*compress);
      rig.right.rotation.set(0,0,.6+1.36*air+.84*compress);
      if(showTiny)reach(rig.right,mini,arm);else reach(rig.left,cap,arm);
      if(pulling)reach(rig.right,cap,pulling*.93);
      rig.tie.rotation.z+=nerves*.12;
      glasses.visible=trick===1&&k>0;whiskers.visible=trick===3&&k>0;
      glasses.scale.setScalar(Math.max(.001,k));whiskers.scale.setScalar(Math.max(.001,k));
      glasses.position.set(0,.056,.387);whiskers.position.set(0,-.139,.429);
      glasses.rotation.z=whiskers.rotation.z=0;
      flock.forEach((d,i)=>{
        d.root.visible=trick===0&&k>0;
        const a=(i-2)*.953+.23*Math.sin(2.94*t);
        d.root.position.set(3.16*Math.sin(a),2.24+2.36*Math.cos(a),.34);
        d.root.scale.setScalar(Math.max(.01,k));d.root.rotation.z=-.36*Math.sin(a);
      });
      caper.visible=rocket.root.visible=trick===2&&k>0;
      const a=t*1.79+1.08;
      caper.position.set(3.08*Math.sin(a),1.21+3.06*Math.abs(Math.cos(a)),.79);
      caper.rotation.z=-1.28*Math.cos(a);
      caper.scale.setScalar(.88*Math.max(.001,k));
      flare.scale.y=.946+.243*Math.sin(t*23);
      if(grab){
        const c=grab;
        c.item.position.copy(c.item.parent!.worldToLocal(aim.set(c.x,c.y,c.z)));
        c.item.rotation.z=c.spin;
      }
    },
    dispose(){burst?.();},
  };
}
