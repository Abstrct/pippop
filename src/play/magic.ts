/* One spring supports both friends. A single hand can make every discovery.
 * Grab the other end and the little helper mitten gets out of the way. */
import * as T from 'three';
import { audio } from '../core/audio';
import { cast, cord, sides } from '../world/craft';
import { P, part, plastic, heartGeo, reducedMotion } from '../world/kit';
import { world } from '../world/world';
import { Scene, clamp, mix, shade, group } from './land-kit';
import { band, depth, rainbow } from './magic-band';
import { cloudBox, helpingPaw, stars } from './magic-sky';
import type { Activity, PlayContext, Touch, Point } from './types';

const { sin, abs, max, min, PI }=Math;
const smooth=(speed:number,dt:number)=>1-Math.exp(-speed*dt);
const ease=(x:number)=>x*x*(3-2*x);
type Grip={
  mode:'band'|'pal'|'cloud';
  index:number;
  origin:number;
  point:Touch;
};

export function make(ctx:PlayContext) {
  const scene=new Scene(ctx);
  return scene.finish(hands(scene));
}

/** Project from the z=0 touch plane to a real depth. A handle shouldn't
 * slip out from under a small hand on a phone in landscape. */
function reach(p:Point,z:number) {
  const c=world.camera.position;
  const k=c.z>1?z/c.z:0;
  return {x:mix(p.x,c.x,k),y:mix(p.y,c.y,k)};
}

function hands(s:Scene):Activity {
  const g=s.root;
  const bear=s.toy(1,2.26,-1.086,.794,-.083),rig=bear.bear!;
  const duck=s.toy(11,2.13,1.412,.834,-.015);
  rig.right.rotation.order='YXZ';
  const closed=cast('trampoline:smile',g=>{
    for(const side of sides)g.add(cord(0x391831,.014,
      [[side*.096,.061,.365],[side*.136,.087,.355],[side*.171,.09,.347],[side*.210,.064,.322]],10));
  },'rubber');
  closed.visible=false;
  rig.head.add(closed);
  const blink=cast('trampoline:duck',g=>{
    for(const side of sides)g.add(cord(0x391831,.013,
      [[side*.068,.751,.453],[side*.114,.722,.429],[side*.138,.722,.418],[side*.174,.744,.394]],10));
  },'rubber');
  blink.visible=false;
  duck.body.add(blink);
  const pals=[bear,duck].map((toy,i)=>({
    toy,ground:shade(g,i?1.249:1.554,toy.root.position.x,.027,-.02),
    x:toy.root.position.x,y:toy.root.position.y,v:0,lean:0,squash:0,
  }));
  const love=group(g,0,0,1.34);
  love.name='friendship-hearts';
  const hearts=[-1,0,1].map(i=>{
    const heart=part(heartGeo(),plastic(i?P.pink:0xff144f),i*.53,i?-.238:.075,0);
    heart.rotation.z=-i*.284;
    love.add(heart);
    return heart;
  });
  const sky=cloudBox(g),strings=band(s),drops=stars(g),mitten=helpingPaw(g);
  const {chain}=strings;
  const arc=rainbow(g);
  const tips=[new T.Vector3(),new T.Vector3()];
  const centres=chain.map(a=>a.p);
  const grips=new Map<number,Grip>();
  const actors:(Grip|undefined)[]=[undefined,undefined];
  let elapsed=0, last=-10, laugh=0, pats=0, catching=0;
  let hug=0, together=0, cuddling=false, opening=false, strum=0, shower=0, hint=0;
  // Respond on the press, then let the spring store a little energy
  // during the pull. A brief pat gets a bounce without a perfect drag.
  function giggle() {
    if(elapsed-last<.41)return;
    last=elapsed;laugh=1;
    bear.squash(.328);
    s.ctx.sound('giggle');
  }
  function jump(index:number,power:number) {
    const pal=pals[index];
    pal.v=max(pal.v,power);
    pal.squash=1;
    const bead=strings.tension(pal.x,pal.y);
    if(!bead.held)bead.v.y-=2.57;
  }
  function cuddle() {
    together=1.391;
    if(!cuddling) {
      cuddling=true;
      audio.chime('hug');
      bear.squash(.337);duck.squash(.417);
    }
  }
  function rain(n:number,side=0) {drops.drop(n,side);shower=2.314;}
  function reveal(){
    sky.open();
    audio.chime('open');
    rain(4);
  }
  function any(mode:Grip['mode']) {
    for(const grip of grips.values())if(grip.mode===mode)return true;
    return false;
  }
  function move(p:Touch) {
    const grip=grips.get(p.id);
    if(!grip)return;
    grip.point=p;
    if(grip.mode==='pal') {
      const other=actors[1-grip.index];
      const near=other?abs(p.x-other.point.x)<2.04
        :grip.index===1?p.x<.71:p.x>-.381;
      if(near && (abs(p.dx)>.34 || other))cuddle();
      else if(other && abs(p.x-other.point.x)>2.421)together=0;
      return;
    }
    if(grip.mode==='cloud') {
      let span=0;
      for(const hand of grips.values())if(hand.mode==='cloud'){
        const amount=sides[hand.index]*hand.point.dx;
        span=max(span,hand.origin+amount/1.417);
      }
      sky.pull(span);
      if(span>.59 && !opening) {
        opening=true;
        audio.chime('open');
        rain(4);
      }
      return;
    }
    const a=chain[grip.index];
    const target=reach(p,depth);
    // The mat resists just before it would fold through a face. Let
    // the rainbow carry on towards the finger beyond this soft limit.
    const x=a.side?a.side*clamp(a.side*target.x,1.88,3.39):clamp(target.x,-2.81,2.81);
    const top=a.side?min(2.741,1.248+1.397*(abs(x)-1.88)):1.764;
    const y=target.y<top?target.y:top+.214*Math.tanh((target.y-top)*3.81);
    a.aim.set(x,max(y,a.side?.716:.423));
    if(chain[0].held && chain[6].held && chain[6].aim.x-chain[0].aim.x<4.17)cuddle();
    if(!a.side && abs(p.dy)>.52 && !shower)rain(2);
  }
  function down(p:Touch) {
    if(p.key.startsWith('star')) {
      drops.catchStar(Number(p.key.slice(4)),reducedMotion());
      jump(p.x<0?0:1,4.12);
      return;
    }
    if(p.key==='mill') {reveal();return;}
    const skyHand=p.key==='cloudL'||p.key==='cloudR'||(!p.key&&p.y>4.26);
    const pal=p.key==='toy0'?0:p.key==='toy1'?1:-1;
    if(skyHand){
      const index=p.key==='cloudL'?0:p.key==='cloudR'?1:Number(p.x>0);
      if(!any('cloud'))opening=sky.spread>.59;
      grips.set(p.id,{mode:'cloud',index,point:p,origin:sky.spread});
      move(p);
      audio.material('plush',.79);
      return;
    }
    if(pal>=0 && !actors[pal]) {
      const grip:Grip={mode:'pal',index:pal,point:p,origin:p.x};
      actors[pal]=grip;grips.set(p.id,grip);
      if(pal) {duck.squash(.434);s.ctx.sound('duck');}
      else giggle();
      if(actors[0]&&actors[1])move(p);
      return;
    }
    let i=p.key==='left'?0:p.key==='right'?6:p.key.startsWith('bead')?+p.key.slice(-1)
      :abs(p.x)<1.364?3:p.x<0?0:6;
    if(chain[i].held) {
      i=chain.findIndex(a=>!a.held && a.side!==0);
      if(i<0)i=chain.findIndex(a=>!a.held);
      if(i<0)return;
    }
    const a=chain[i];
    a.held=true;
    grips.set(p.id,{mode:'band',index:i,point:p,origin:p.x});
    move(p);
    strum=.72;
    audio.material(a.side?'wood':'rubber',.79);
    if(a.side && !shower)rain(3,-a.side);
    if(i===3 || grips.size>=2)giggle();
    if(++pats%4===0 || grips.size===2) {jump(0,4.25);jump(1,4.57);}
  }
  function up(p:Touch,cancelled:boolean) {
    const grip=grips.get(p.id);
    if(!grip)return;
    const i=grip.index;
    grips.delete(p.id);
    if(grip.mode==='cloud') {
      if(any('cloud'))return;
      if(cancelled)sky.close();
      else if(abs(p.dx)<.272 && grip.origin<.5)reveal();
      else if(sides[i]*p.dx>.418 || (abs(p.dx)>.272 && sky.spread>.56)) {
        if(!opening)reveal();else sky.open();
      } else { sky.close();audio.material('plush',.9); }
      return;
    }
    if(grip.mode==='pal') {
      actors[i]=undefined;
      if(!cancelled && !together) {
        jump(i,5.116+min(2,abs(p.dy)));
        if(i===0)audio.chime('boing');
      }
      return;
    }
    const a=chain[i];
    a.held=false;
    if(cancelled)return;
    const power=4.1+min(2.5,1.2*abs(p.dy)+.47*abs(p.dx));
    a.v.y=a.p.y>2.3?-4.76:6.341;
    if(i<=3 || grips.size)jump(0,power);
    if(i>=3 || grips.size)jump(1,power+.41);
    if(a.side || abs(p.dy)>.48)audio.chime('boing');
    if(abs(p.dy)>1.45 || abs(p.dx)>1.89)giggle();
    if(i===3 && !shower)rain(3);
    strum=.47;
  }
  function players(t:number,dt:number,still:boolean) {
    together=max(0,together-dt);
    hug=mix(hug,together?1:0,still?1:smooth(together?11:6,dt));
    if(hug<.04 && !together)cuddling=false;
    love.visible=hug>.04;
    const centre=mix(-.01,.053,hug);
    for(let i=0;i<2;i++) {
      const pal=pals[i],p=actors[i]?.point;
      const b=chain[1+i*4],side=sides[i];
      const z=i?.096:-.032;
      const move=still?1:smooth(14,dt);
      const along=p?clamp(p.x*side,.811,2.73)*side
        :side*clamp(.357+abs(b.p.x)*.63,.943,1.862);
      const target=mix(along,centre+side*.827,hug);
      pal.x=mix(pal.x,target,move);
      // Let the bead lift its passenger, but keep faces below the clouds.
      const floor=clamp(b.p.y-(i?.126:.111),.462,1.439);
      const height=mix(floor,max(.755,min(floor,1.143)),hug);
      const post=p?clamp(p.dy,-.19,.63):0;
      pal.squash=max(0,pal.squash-dt*4.449);
      if(still||p||hug>.271){
        pal.y=mix(pal.y,height+post*(1-hug),move);pal.v=0;
      }else{
        pal.v-=dt*20.3;pal.y+=pal.v*dt;
        if(pal.y<=height) {
          if(pal.v<-1.786) {
            pal.squash=1;
            b.v.y-=.477*min(6,-pal.v);
            pal.v*=-.307;
          } else pal.v=0;
          pal.y=height;
        }
      }
      const squish=still?0:sin(PI*pal.squash);
      const tilt=clamp(chain[2+i*2].p.y-b.p.y,-1,1);
      const lean=clamp(side*(.115*tilt+.083*hug+.023*pal.v),-.399,.399);
      pal.lean=mix(pal.lean,lean,move);
      pal.toy.root.position.set(pal.x,pal.y,z);
      pal.toy.root.rotation.set(0,-side*(.266-.116*hug),pal.lean);
      pal.toy.body.scale.y*=1-.096*squish;
      pal.toy.body.scale.x*=1+.062*squish;
      pal.ground.position.x=pal.x;
      pal.ground.scale.setScalar((i?2.6:3.3)/(1+.27*pal.y));
    }
    const breath=still?0:sin(t*3.546)*.056;
    rig.head.rotation.z=breath+.085*sin(t*21)*laugh-.226*hug;
    rig.head.rotation.y=.131*(chain[3].p.x-pals[0].x)-.086*hug;
    rig.head.rotation.x+=.115*hug-.129*laugh;
    const wave=still?0:.411*sin(t*14)*laugh;
    const lift=abs(pals[0].v)*.18;
    rig.left.rotation.z=-.72-lift-wave-.64*(+chain[0].held);
    rig.right.rotation.z=.68+lift+wave+.826*(+chain[6].held)*(1-hug)+.419*hug;
    rig.right.rotation.x=-.315*hug;
    rig.right.rotation.y=-.856*hug;
    rig.right.scale.set(1,1+.64*hug,1);
    rig.tie.rotation.z+=.14*wave;
    closed.visible=hug>.68;
    for(const eye of rig.eyes)eye.visible=!closed.visible;
    blink.visible=closed.visible;
    for(const eye of duck.eyes)eye.visible=!blink.visible;
    if(love.visible){
      love.position.set(.471,max(pals[0].y,pals[1].y)+3.231,.832);
      hearts.forEach((heart,i)=>{
        const size=(i===1?.558:.292)*ease(hug);
        heart.scale.setScalar(size*(1+breath));
        heart.position.y=(i===1?.09:-.202)+.087*sin(t*5.1+i);
      });
    }
  }
  return {
    down,move,up,
    tick(t,dt){
      const still=reducedMotion();
      elapsed+=dt;
      laugh=max(0,laugh-dt*1.14);
      shower=max(0,shower-dt);
      if(!shower && !still && chain[0].held && chain[6].held)rain(2);
      catching=max(0,catching-dt);
      strum=max(0,strum-dt);
      const held=any('cloud');
      sky.tick(t,dt,held,still);
      strings.tick(t,dt,!!strum||!!grips.size||!!catching,still);

      const solo=grips.size===1?grips.values().next().value:undefined;
      let hand:Point|undefined,side=1;
      if(solo?.mode==='cloud'){
        const other=1-solo.index;
        side=sides[other];hand=sky.pair[other].position;
      }else if(solo?.mode==='band'){
        side=solo.index<3?1:-1;
        hand=chain[side<0?0:6].p;
      }
      mitten(hand,side,held?0:depth,dt,still);
      let n=0;
      for(const grip of grips.values()){
        if(n===2)break;
        const p=reach(grip.point,depth);
        // The end caps track the finger through a squeeze, even after
        // the two hard handles have run out of space between them.
        tips[n++].set(clamp(p.x,-4.271,4.271),clamp(p.y,-1,5.929),depth);
      }
      if(n===1&&hand)tips[n++].set(hand.x,hand.y,held?-.37:depth);
      if(n===2)arc(t,dt,still,tips[0],tips[1]);
      else arc(t,dt,still);
      drops.tick(t,dt,still,centres,n===2?tips:undefined,(x,y)=>{
        const bead=strings.tension(x,y);
        if(!bead.held)bead.v.y-=4.366;
        catching=.392;
        if(!together)jump(x<0?0:1,3.797);
      });
      players(t,dt,still);
    },
    hint(){
      const index=hint++%4;
      if(index===1)return [sky.pair[1].position,{x:2.53,y:5.041,z:-.37}];
      if(index===2)return [{x:pals[1].x,y:pals[1].y+1.46,z:.47},{x:-.239,y:2.21,z:.47}];
      if(index===3)return [chain[3].p,{x:.49,y:2.437,z:depth}];
      return [chain[0].p,{x:-3.29,y:3.03,z:depth}];
    },
    cheekHint:()=>sky.spread<.1?[sky.pair[0].position,sky.pair[1].position]:undefined,
  };
}
