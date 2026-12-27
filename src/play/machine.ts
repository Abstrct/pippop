/* The Everything Machine. A single clock winds the apparatus in both
 * directions, including the candy trail, the coil and Duck's little bow.
 * A different middle piece changes both the flight and the finale. */
import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { world } from '../world/world';
import { at, clamp, group, handle, mark, mix, Scene, shade } from './land-kit';
import { recall, remember } from './memory';
import {
  arm, attachment, axle, catapult, helmet, lane, marble, padHeight, padX, padY, pivot,
  platform, radius, ramp, slope, startX, startY,
} from './machine-props';
import type { Activity, PlayContext, Touch } from './types';

const { PI, cos, sin, hypot, max, min, abs }=Math;
const unit=(x:number)=>clamp(x,0,1);
const arc=(k:number)=>4*k*(1-k);
const smooth=(k:number)=>k*k*(3-2*k);
const spareX=(side:number)=>side===1?-.922:.922;
const rollTime=1.037, hit=1.261, release=hit+.213, rest=-.196, rise=.397;
const takeoffX=startX+2.315*cos(slope),takeoffY=startY-2.315*sin(slope);
const rim=padY+padHeight+radius;
const cupX=(a:number)=>pivot-arm*cos(a)-(.302+radius)*sin(a);
const cupY=(a:number)=>axle-arm*sin(a)+(.302+radius)*cos(a);
const modes=[
  {land:release+.69, lift:1.02, jump:.9, height:1.55, squash:.16},
  {land:release+.913, lift:2.76, jump:1.08, height:2.562, squash:.43},
  {land:release+1.438, lift:1.92, jump:1.462, height:1.968, squash:.28},
];
const duration=(i:number)=>modes[i].land+.43+modes[i].jump;
const tip=(age:number,land:number)=>mix(rest,rise,smooth(unit((age-land)/.159)));
const squeeze=(age:number)=>arc(unit((age-hit)/(release-hit)));

// Tangent to the ramp until the edge, then free fall. The spring returns
// the marble at the same point it arrived. Preserve the path on rewind.
function trajectory(out:T.Vector3,i:number,age:number){
  const mode=modes[i];
  if(age<=rollTime){
    const k=unit(age/rollTime);
    const d=k*(.168+.832*k);
    return out.set(mix(startX,takeoffX,d),mix(startY,takeoffY,d),lane);
  }
  if(age<hit){
    const k=(age-rollTime)/(hit-rollTime), d=takeoffY-rim;
    const drop=(padX-takeoffX)*Math.tan(slope);
    return out.set(mix(takeoffX,padX,k),takeoffY-drop*k-(d-drop)*k*k,lane);
  }
  if(age<release)return out.set(padX,rim-mode.squash*squeeze(age)*padHeight,lane);
  if(age<mode.land){
    const k=(age-release)/(mode.land-release);
    const wind=i===2?.208*sin(2*PI*k):0;
    return out.set(mix(padX,cupX(rest),k)-wind,
      mix(rim,cupY(rest),k)+mode.lift*arc(k),lane);
  }
  const angle=tip(age,mode.land);
  return out.set(cupX(angle),cupY(angle),lane);
}

// One draw call for all seven dots. Read positions along the same track in
// either direction so tapping an attachment never leaves a line across space.
function sparkles(s:Scene){
  const trail=s.batch(7,geo.ball(9),plastic(P.white,{glow:.27}));
  const stars=s.batch(14,starGeo(),plastic(0xffffff,{glow:.23}));
  const shape=new T.Object3D(),color=new T.Color();
  const palette=[0xffb71b,0xffffea,0xff5386,0x39b5ff,0xffdd51];
  for(const batch of [trail,stars]) {
    batch.count=0;
    for(let n=0;n<batch.instanceMatrix.count;n++)batch.setColorAt(n,color.setHex(
      batch===trail ? n%2?0xffbd00:0xffedd6 : palette[n%5]));
  }
  return (mode:number,age:number,dir:number,still:boolean)=>{
    const {land,jump}=modes[mode];
    trail.count=0;
    if(!still&&dir!==0&&age>0&&age<land+.348){
      for(let j=0;j<7;j++){
        const seconds=age-dir*(.059+.041*j);
        if(seconds<0||seconds>land)continue;
        trajectory(shape.position,mode,seconds);
        shape.rotation.set(0,0,0);
        shape.scale.setScalar(.145-.016*j);
        shape.updateMatrix();trail.setMatrixAt(trail.count++,shape.matrix);
      }
      trail.instanceMatrix.needsUpdate=true;
    }
    const k=(age-land-.105)/jump;
    stars.count=0;
    if(!still&&k>.146&&k<1){
      const jumpHeight=modes[mode].height;
      for(let n=0;n<14;n++){
        const p=unit((k-.146-(n%3)*.069)/.697);
        if(!p||p===1)continue;
        const a=n*PI*2/14,d=p*(n%2?2.204:1.942);
        shape.position.set(2.3+d*sin(a),2.91+jumpHeight*.495+d*cos(a)+arc(p)*.767-p*p*.652,lane-.211);
        shape.rotation.set(.27,.35,p*5+a);
        shape.scale.setScalar((n%2?.477:.348)*arc(p));
        shape.updateMatrix();stars.setMatrixAt(stars.count++,shape.matrix);
      }
      stars.instanceMatrix.needsUpdate=true;
    }
  };
}

interface Swap {id:number; slot:number; dragged:boolean; near:boolean; x:number; y:number}
interface Scrub {id:number; previous:number; direction:number; started:boolean; last:number}
export function make(ctx:PlayContext):Activity {
  const s=new Scene(ctx);
  const [rewind,play]=platform(ctx.root);
  const turn=ramp(ctx.root);
  const lever=catapult(ctx.root);
  const {ball,spin}=marble(ctx.root);
  const duck=s.toy(11,1.807);
  helmet(duck.body);
  const foot=shade(lever,.716,arm,.388,0);
  const pads=[0,1,2].map(i=>attachment(ctx.root,i));
  const glow=part(geo.ring(1.11,.077,32),plastic(P.sun,{glow:.63}),padX,1.392,lane-.084);
  glow.name='socket';glow.visible=false;
  ctx.root.add(glow);
  const bubble=s.bubble(ctx.root,1);
  bubble.visible=false;
  const glitter=sparkles(s);

  // Raycast only these low-poly shapes. Even the holes between the turns
  // of a spring are easy to tap, and the duck can be caught in flight.
  const targets:T.Group[]=[];
  function pick(owner:T.Group,key:string,x:number,y:number,z:number,w:number,h:number,d:number){
    const slot=group(owner,x,y,z,key);handle(slot,0,0,0,w,h,d);targets.push(slot);
    return slot;
  }
  const first=pick(ctx.root,'ramp',-2.752,4.355,lane,1.862,1.064,.578);
  first.rotation.z=-slope;
  pick(ctx.root,'gear',-3.07,2.112,lane+.684,1.032,1.781,.421);
  pick(ctx.root,'link',padX,1.417,lane,1.083,1.034,.9);
  pick(ctx.root,'launch',pivot,axle,lane,1.702,1.187,.731);
  pick(duck.root,'duck',0,.484,0,.52,.644,.466);
  pick(ball,'candy',0,0,0,.551,.55,.55);
  pick(rewind,'back',0,0,.033,.858,.857,.447);
  pick(play,'play',0,0,.033,.858,.857,.447);
  for(const i of [1,2])pick(ctx.root,'part'+i,spareX(i),.672,2.498,.828,.777,.674);

  const saved=recall('machine');
  const parts:number[]=Array.isArray(saved)&&saved.length===3&&new Set(saved).size===3&&
    saved.every(n=>[0,1,2].includes(n))?saved:[0,1,2];
  let age=0, direction=0, presses=0, push=0, clicked=0;
  let swap:Swap|undefined, changed=0, changedSide=0, forward=0, reverse=0;
  let scrub:Scrub|undefined, scrubbed=false;
  const from=at(0,0), destination=at(padX,padY,lane);
  let highlight=0,returnTrip=false;
  let winding=0, impulse=0, pat=0, lastPart=-1;
  function swapIn(slot:number){
    from.copy(pads[parts[slot]].position);
    [parts[slot],parts[0]]=[parts[0],parts[slot]];
    changed=.349;changedSide=slot;
    remember('machine',parts);
    audio.material('wood',.87);
    start(0);
  }
  function thump(){
    if(parts[0]===0)audio.percussion();
    else if(parts[0]===1)ctx.sound('boing');
    else audio.material('water',.97);
  }
  function start(step:number){
    forward++;presses++;
    direction=1;impulse=0;returnTrip=false;
    const mode=modes[parts[0]];
    age=step===0?0:step===1?hit:mode.land;
    if(step===0){
      clicked=1;push=.203;
      audio.material('glass',.672);
    }else if(step===1)thump();
    else audio.material('wood',.83);
  }
  function back(){
    // At the beginning, show a complete there-and-back trip instead
    // of teleporting the candy straight to the other end.
    returnTrip=age===0;
    direction=returnTrip?1:-1;clicked=-1;push=.213;impulse=0;
    reverse++;presses++;
    audio.chime('whoosh');
  }
  function down(p:Touch){
    highlight=0;
    if(swap||scrub?.started)return;
    scrub=undefined;
    const key=p.key;
    if(key==='part1'||key==='part2'){
      const slot=key==='part1'?1:2;
      swap={id:p.id,slot,dragged:false,near:false,x:0,y:0};
      audio.material('rubber',.41);return;
    }
    if(key==='back'){back();return;}
    if(key==='ramp'||key==='candy'||key==='gear'){
      scrub={id:p.id,previous:age,direction,started:false,last:p.x};
      // Catching the candy in the cup holds it there. A tap replays
      // on release, while a pull can roll it back without a first jump.
      if(key==='candy'&&age===duration(parts[0])){
        audio.material('glass',.57);return;
      }
    }
    if(key==='gear')winding=.37;
    const step=key==='link'?1:key==='launch'||key==='duck'?2:0;
    // A rapid series of pats on the same mechanism should help it along.
    // Resetting every few tenths of a second would keep Duck grounded.
    if(direction===1&&(pat>0&&step===lastPart||key==='candy')){
      impulse=.269;winding=.37;
      if(step===0){audio.material('glass',.519);push=.185;clicked=1;}
      else if(step===1)thump();
      else{audio.material('rubber',.52);duck.squash(.53);}
    }else start(step);
    lastPart=step;pat=.611;
  }
  function move(p:Touch){
    if(scrub?.id===p.id){
      if(!scrub.started&&abs(p.dx)<.237)return;
      scrub.started=true;returnTrip=false;
      // A finger can wind the whole contraption either way. Invert the
      // rolling acceleration to keep the candy at the finger on the ramp.
      const i=parts[0], mode=modes[i];
      const x=mix(p.x,world.camera.position.x,lane/world.camera.position.z);
      const dx=unit((x-startX)/(takeoffX-startX));
      const t=(Math.sqrt(.168**2+4*.832*dx)-.168)/(2*.832);
      const prev=age;
      if(x<takeoffX)age=t*rollTime;
      else if(x<padX)age=mix(rollTime,hit,(x-takeoffX)/(padX-takeoffX));
      else if(x<cupX(rest))age=mix(release,mode.land,(x-padX)/(cupX(rest)-padX));
      else age=mix(mode.land,duration(i),unit((x-cupX(rest))/1.967));
      if(abs(x-scrub.last)>.033){
        direction=x<scrub.last?-1:1;
        scrub.last=x;
      }
      if(age>=mode.land&&prev<mode.land)ctx.sound('duck');
      else if(age>=hit&&prev<hit)thump();
      else if(age<hit&&prev>=hit)audio.material('metal',.49);
      return;
    }
    if(!swap||swap.id!==p.id)return;
    if(!swap.dragged&&hypot(p.dx,p.dy)<.247)return;
    swap.dragged=true;
    // Intersect the finger with the front of the rack. Using the stage
    // plane directly would overshoot on a wide, close-up lens.
    const cam=world.camera.position, k=2.566/cam.z;
    swap.x=mix(clamp(p.x,-4.55,4.55),cam.x,k);
    swap.y=mix(clamp(p.y,-1.1,5.9),cam.y,k);
    swap.near=hypot(p.x-padX,p.y-1.416)<1.633;
  }
  function up(p:Touch,cancelled:boolean){
    if(scrub?.id===p.id){
      if(!cancelled)move(p);
      if(!scrub.started&&!cancelled&&p.key==='candy'&&scrub.previous===duration(parts[0]))start(0);
      if(scrub.started&&!cancelled)scrubbed=true;
      if(scrub.started&&cancelled){
        age=scrub.previous;direction=scrub.direction;impulse=0;
      }
      scrub=undefined;
    }
    if(!swap||swap.id!==p.id)return;
    if(!cancelled)move(p);
    if(!cancelled&&(!swap.dragged||swap.near||p.dy>.764))swapIn(swap.slot);
    swap=undefined;
  }

  function layout(still:boolean){
    const k=still?0:smooth(changed/.349);
    const lift=arc(k);
    const mode=parts[0];
    const compression=(still?.08:modes[mode].squash)*squeeze(age);
    for(let i=0;i<parts.length;i++){
      const body=pads[parts[i]], hot=swap?.slot===i;
      let scale=i===0?1:hot?.864:.723;
      body.rotation.z=0;
      if(hot&&swap?.dragged){
        body.position.set(swap.x,swap.y-.533,2.566);
        body.rotation.z=still?0:.083;
      }else if(i===0){
        body.position.lerpVectors(destination,from,k);
        body.position.y+=.996*lift;
        body.rotation.z=.187*lift;
        scale-=.251*k;
      }else{
        body.position.set(spareX(i),.228+(hot?.092:0),2.498);
        if(i===changedSide&&k>0){
          body.position.lerp(destination,k);
          body.position.x-=.677*lift;
          scale+=.277*k-.23*lift;
        }
      }
      const squash=i===0?compression:0;
      body.scale.set(scale+.139*squash,scale-squash,scale+.139*squash);
    }
    glow.visible=!!swap || highlight>0;
    if(glow.visible)glow.scale.setScalar(swap?.near?1.098:!still&&highlight>0?1+.056*sin(highlight*8):1);
  }

  function advance(dt:number,still:boolean){
    if(!direction||scrub?.started)return;
    const old=age, i=parts[0], end=duration(i), mode=modes[i];
    const rate=direction>0?1+(still?0:impulse*2.8):-1.618;
    age=clamp(age+rate*dt*(still?.782:1),0,end);
    if(direction>0){
      if(old<hit&&age>=hit)thump();
      if(old<mode.land&&age>=mode.land)audio.material('wood',.837);
      if(old<mode.land+.116&&age>=mode.land+.116){
        ctx.sound('duck');duck.squash(.6);
      }
      if(old<mode.land+.103+mode.jump&&age>=mode.land+.103+mode.jump){
        audio.material(i===2?'water':'rubber',.627);
      }
    }else{
      if(old>mode.land&&age<=mode.land)audio.material('metal',.54);
      if(old>hit&&age<=hit)audio.material('rubber',.65);
      if(age===0)audio.material('glass',.77);
    }
    if(direction>0 && age===end && returnTrip){
      direction=-1;returnTrip=false;audio.chime('whoosh');
    }else if(direction===1?age===end:age===0)direction=0;
  }
  function pose(t:number,still:boolean){
    const i=parts[0],mode=modes[i];
    const angle=tip(age,mode.land);
    const bounced=unit((age-mode.land-.116)/mode.jump), jump=arc(bounced);
    const launch=still?.235*jump:mode.height*jump;
    const squash=still?0:arc(unit((age-mode.land-.116-mode.jump)/.244));
    lever.rotation.z=angle;
    turn(still?0:age*2.7+.122*sin(t*1.4)+winding*.533);
    trajectory(ball.position,i,age);
    ball.scale.setScalar(1+(still?0:.138*arc(impulse/.269)));
    spin.rotation.z=still?-.62:-(ball.position.x-startX)/radius-.62;
    if(still&&age>hit&&age<release)ball.position.y=rim-.08*squeeze(age)*padHeight;
    if(still&&age>release&&age<mode.land){
      const k=(age-release)/(mode.land-release);
      ball.position.y=mix(rim,cupY(rest),k)+.244*arc(k);
    }
    foot.scale.setScalar(1.17-.763*jump);
    const anchor=pivot+arm*cos(angle)-.287*sin(angle);
    const drift=still?0:(i===2?1.854:1.079)*jump;
    duck.root.position.set(anchor-drift,axle+arm*sin(angle)+.287*cos(angle)+launch,lane+.469*jump);
    const size=1.807;
    duck.root.scale.set(size*(1+.172*squash),size*(1-.26*squash),size);
    const flip=i===1?2*PI*smooth(bounced):0;
    duck.root.rotation.set(0,still?-.54:-.54+.262*jump+.101*sin(t*2.5)+flip,
      still?0:angle*.433*(1-jump)+jump*.356*sin(bounced*PI*3));
    bubble.visible=i===2&&(age>release&&age<mode.land||jump>.017);
    if(bubble.visible){
      if(age<mode.land){
        const p=unit((age-release)/(mode.land-release));
        bubble.position.copy(ball.position);
        bubble.scale.setScalar(.463+.228*arc(p));
      }else{
        bubble.position.copy(duck.root.position);bubble.position.y+=.861;
        bubble.scale.setScalar(1.283*min(1,jump*3));
      }
    }
    glitter(i,age,direction,still);
    layout(still);
    rewind.position.z=clicked===-1?-push*.722:0;
    play.position.z=clicked===1?-push*.722:0;
  }

  pose(0,reducedMotion());
  return s.finish({
    down,move,up,targets:()=>targets,
    canExplore:()=>!!changedSide&&!!reverse&&scrubbed&&direction===0,
    hint(){
      if(direction!==0)return null;
      if(!forward)return [mark(ball)];
      if(reverse && !scrubbed && age===0){
        const end=at(0,0);
        trajectory(end,parts[0],rollTime*.81);
        return [mark(ball),end];
      }
      if(!changedSide||presses%4===0){
        highlight=3;
        const slot=changedSide===1?2:1;
        return [mark(pads[parts[slot]],0,.682),at(padX,1.449,lane)];
      }
      if(!reverse||presses%4===2)return [mark(rewind,0,0,.247)];
      if(presses%4===3)return [mark(duck.root,0,.584,0)];
      return [mark(play,0,0,.235)];
    },
    tick(t,dt){
      const still=reducedMotion();
      highlight=max(0,highlight-dt);
      push=max(0,push-dt);
      changed=max(0,changed-dt);
      winding=max(0,winding-dt);
      impulse=max(0,impulse-dt);
      pat=max(0,pat-dt);
      advance(dt,still);
      pose(t,still);
    },
  });
}
