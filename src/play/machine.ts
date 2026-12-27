/* The Everything Machine. A single clock winds the apparatus in both
 * directions, including the candy trail, the coil and Duck's little bow.
 * A different middle piece changes both the flight and the finale. */
import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { small } from '../world/small';
import { world } from '../world/world';
import { at, clamp, group, handle, mark, mix, Scene, shade } from './land-kit';
import { recall, remember } from './memory';
import {
  arm, attachment, axle, catapult, helmet, lane, marble, padHeight, padX, padY, pivot,
  platform, rack, radius, ramp, slope, spareX, startX, startY,
} from './machine-props';
import type { Activity, PlayContext, Touch } from './types';

const { PI, cos, sin, hypot, max, min, abs }=Math;
const unit=(x:number)=>clamp(x,0,1);
const arc=(k:number)=>4*k*(1-k);
const smooth=(k:number)=>k*k*(3-2*k);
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
const contact=(i:number,step:number)=>step===0?0:step===1?hit:modes[i].land;
const tip=(age:number,land:number)=>mix(rest,rise,smooth(unit((age-land)/.159)));
const squeeze=(age:number)=>arc(unit((age-hit)/(release-hit)));

// Tangent to the ramp until the edge, then free fall. The spring returns
// the marble at the same point it arrived. Preserve the path on rewind.
function trajectory(out:T.Vector3,i:number,age:number,still=false){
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
  if(age<release)return out.set(padX,rim-(still?.08:mode.squash)*squeeze(age)*padHeight,lane);
  if(age<mode.land){
    const k=(age-release)/(mode.land-release);
    const wind=i===2?.208*sin(2*PI*k):0;
    return out.set(mix(padX,cupX(rest),k)-wind,
      mix(rim,cupY(rest),k)+(still?.244:mode.lift)*arc(k),lane);
  }
  const angle=tip(age,mode.land);
  return out.set(cupX(angle),cupY(angle),lane);
}

const startCup=cupX(rest), endOfTravel=startCup+1.967;
// Follow the candy's actual speed on the ramp. Past the cup, winding
// towards Duck controls the jump, even though the candy stays seated.
function timeAt(x:number,i:number) {
  if(x<takeoffX){
    const d=unit((x-startX)/(takeoffX-startX));
    return (Math.sqrt(.168**2+4*.832*d)-.168)/(2*.832)*rollTime;
  }
  if(x<padX)return mix(rollTime,hit,(x-takeoffX)/(padX-takeoffX));
  const {land}=modes[i];
  if(x>=startCup)return mix(land,duration(i),unit((x-startCup)/(endOfTravel-startCup)));
  let k=(x-padX)/(startCup-padX);
  // The bubble drifts in a breeze. Solve its horizontal position so
  // holding it still or turning around cannot put it ahead of a finger.
  if(i===2){
    const breeze=.208/(startCup-padX),goal=k;
    for(let j=0;j<3;j++)k-=(k-breeze*sin(2*PI*k)-goal)/(1-2*PI*breeze*cos(2*PI*k));
  }
  return mix(release,land,unit(k));
}

// One draw call for all seven dots. Read positions along the same track in
// either direction so tapping an attachment never leaves a line across space.
function sparkles(s:Scene){
  const trail=s.batch(7,geo.ball(10),plastic(P.white,{glow:.27}));
  const stars=s.batch(14,starGeo(),plastic(0xffffff,{glow:.23}));
  const rings=s.batch(14,geo.ring(.44,.052,16),plastic(P.white,{glow:.33}));
  trail.name='candy-trail';stars.name='launch-stars';rings.name='launch-bubbles';
  const shape=new T.Object3D(),color=new T.Color();
  const palette=[0xffb71b,0xffffea,0xff5386,0x39b5ff,0xffdd51];
  for(const batch of [trail,stars,rings]) {
    batch.count=0;
    for(let n=0;n<batch.instanceMatrix.count;n++)batch.setColorAt(n,color.setHex(
      batch===trail ? n%2?0x32cde5:0x1786e9 : palette[n%5]));
  }
  return (mode:number,age:number,dir:number,still:boolean,t:number)=>{
    const {land,jump}=modes[mode];
    trail.count=0;
    if(age===0&&dir===0){
      // A string of tiny candy beads bridges the two gaps. The real
      // marble follows exactly this path with the installed booster.
      for(let i=0;i<7;i++){
        const seconds=i<2?mix(rollTime,hit,.29+i*.421):mix(release,land,(i-1)/6);
        trajectory(shape.position,mode,seconds,still);
        const u=still?0:(t*.398+1-i/12)%1;
        shape.scale.setScalar(.097+.059*arc(unit(u*5)));
        shape.updateMatrix();trail.setMatrixAt(trail.count++,shape.matrix);
      }
      trail.instanceMatrix.needsUpdate=true;
    }else if(!still&&dir!==0&&age>0&&age<land+.348){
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
    // Both bursts use the same clock, so reversing gathers every star.
    const burst=mode===2?rings:stars;
    stars.count=rings.count=0;
    if(!still&&age>hit&&age<hit+.471){
      const p=(age-hit)/.471;
      for(let n=0;n<6;n++){
        const side=n%2?1:-1, j=n>>1;
        shape.position.set(padX+side*(.761+p*(.874-.215*j)),
          rim-radius+.588*arc(p)+(.826*j-.277)*p,lane+.177);
        shape.rotation.set(.062,.118,side*p*3);
        shape.scale.setScalar((j===1?.41:.293)*arc(p));
        shape.updateMatrix();burst.setMatrixAt(burst.count++,shape.matrix);
      }
      burst.instanceMatrix.needsUpdate=true;
    }
    const k=(age-land-.105)/jump;
    if(!still&&k>.146&&k<1){
      const jumpHeight=modes[mode].height;
      for(let n=0;n<14;n++){
        const p=unit((k-.146-(n%3)*.069)/.697);
        if(!p||p===1)continue;
        const a=n*PI*2/14+(mode===1?p*3.79:0),d=p*(n%2?2.204:1.942);
        shape.position.set(2.3+d*sin(a),2.91+jumpHeight*.495+d*cos(a)+arc(p)*.767-p*p*.652,lane-.211);
        shape.rotation.set(.27,.35,p*5+a);
        shape.scale.setScalar((n%2?.477:.348)*arc(p));
        shape.updateMatrix();burst.setMatrixAt(burst.count++,shape.matrix);
      }
      burst.instanceMatrix.needsUpdate=true;
    }
  };
}

interface Swap {id:number; slot:number; dragged:boolean; near:boolean; x:number; y:number}
interface Scrub {
  id:number; previous:number; direction:number; returning:boolean; held:boolean;
  started:boolean; origin:number; last:number;
}
export function make(ctx:PlayContext):Activity {
  const s=new Scene(ctx);
  const [blue,green]=platform(ctx.root);
  const turn=ramp(ctx.root);
  const lever=catapult(ctx.root);
  const {ball,spin,face}=marble(ctx.root);
  const duck=s.toy(11,1.807);
  duck.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry);});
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
  pick(ball,'candy',0,.086,.198,1.087,1.006,.874);
  pick(blue.cap,'back',0,0,.033,.858,.857,.447);
  pick(green.cap,'play',0,0,.033,.858,.857,.447);
  for(const i of [1,2])pick(ctx.root,'part'+i,spareX(i),.672,rack,.828,.777,.674);

  const saved=recall('machine');
  const parts:number[]=Array.isArray(saved)&&saved.length===3&&new Set(saved).size===3&&
    saved.every(n=>[0,1,2].includes(n))?saved:[0,1,2];
  let age=0, direction=0, presses=0, push=0, clicked=0;
  const tried=new Set([parts[0]]);
  let swap:Swap|undefined, changed=0, changedSide=0, forward=0, reverse=0;
  let scrub:Scrub|undefined, scrubbed=false;
  let holding:number|undefined;
  const from=at(0,0), destination=at(padX,padY,lane);
  let highlight=0,invite=0,returnTrip=false;
  let winding=0, impulse=0;
  function swapIn(slot:number){
    from.copy(pads[parts[slot]].position);
    [parts[slot],parts[0]]=[parts[0],parts[slot]];
    changed=.349;changedSide=slot;
    tried.add(parts[0]);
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
    age=contact(parts[0],step);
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
    highlight=invite=0;
    if(swap||scrub?.started||scrub?.held||holding!=null)return;
    scrub=undefined;
    const key=p.key;
    if(key==='part1'||key==='part2'){
      const slot=key==='part1'?1:2;
      swap={id:p.id,slot,dragged:false,near:false,x:0,y:0};
      audio.material('rubber',.41);return;
    }
    if(key==='back'){back();return;}
    if(key==='ramp'||key==='candy'||key==='gear'){
      // Catch it anywhere, even in midair. Leaving it in the cup still
      // allows one pat to replay or a slow pull to unwind the whole leap.
      const held=key==='candy';
      const {land}=modes[parts[0]];
      const camera=world.camera.position;
      const origin=!held ? mix(p.x,camera.x,lane/camera.z) : age<land ? ball.position.x :
        mix(startCup,endOfTravel,(age-land)/(duration(parts[0])-land));
      scrub={id:p.id,previous:age,direction,returning:returnTrip,started:false,held,origin,last:origin};
      if(held){audio.material('glass',.57);return;}
    }
    if(key==='gear')winding=.37;
    const step=key==='link'?1:key==='launch'||key==='duck'?2:0;
    // Even slow, wandering pats should get Duck off the ground. A pat
    // ahead of the candy can jump forward, one behind gives it a boost.
    const mode=modes[parts[0]];
    if(direction===1 && age>=contact(parts[0],step) && age<mode.land+.116+mode.jump*.4){
      impulse=.269;winding=.37;
      if(step===0){audio.material('glass',.519);push=.185;clicked=1;}
      else if(step===1)thump();
      else{audio.material('rubber',.52);duck.squash(.53);}
    }else {
      start(step);
      if(step===1)holding=p.id;
    }
  }
  function move(p:Touch){
    if(scrub?.id===p.id){
      if(!scrub.started&&abs(p.dx)<.237)return;
      scrub.started=true;returnTrip=false;
      // Resist a pull on the seated candy until Duck's leap has
      // rewound. The finger reaches the ramp just as the candy does.
      const i=parts[0], mode=modes[i];
      const camera=world.camera.position;
      let x=mix(p.x,camera.x,lane/camera.z);
      if(scrub.held) {
        const dx=p.dx*(1-lane/camera.z);
        const stretch=dx<0 && scrub.previous>=mode.land
          ? (scrub.origin-startX)/max(.1,x-dx-startX) : 1;
        x=scrub.origin+dx*stretch;
      }
      const prev=age;
      age=timeAt(x,i);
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
    const cam=world.camera.position, k=rack/cam.z;
    swap.x=mix(clamp(p.x,-4.55,4.55),cam.x,k);
    swap.y=mix(clamp(p.y,-1.1,5.9),cam.y,k);
    swap.near=hypot(p.x-padX,p.y-1.416)<1.633||p.dy>.764;
  }
  function up(p:Touch,cancelled:boolean){
    if(holding===p.id)holding=undefined;
    if(scrub?.id===p.id){
      if(!cancelled)move(p);
      if (!scrub.started && !cancelled && scrub.held &&
          (scrub.previous===0 || scrub.previous===duration(parts[0]))) start(0);
      if(scrub.started&&!cancelled)scrubbed=true;
      if(scrub.started&&cancelled){
        age=scrub.previous;direction=scrub.direction;returnTrip=scrub.returning;impulse=0;
      }
      scrub=undefined;
    }
    if(!swap||swap.id!==p.id)return;
    if(!cancelled)move(p);
    if(!cancelled&&(!swap.dragged||swap.near))swapIn(swap.slot);
    swap=undefined;
  }

  function nextSpare(){
    return !tried.has(parts[1])?1:!tried.has(parts[2])?2:changedSide===1?2:1;
  }
  function layout(still:boolean){
    const k=still?0:smooth(changed/.349);
    const lift=arc(k);
    // A single answering hop from the next untried part. Keep all
    // targets steady once a finger or the demonstration is on screen.
    const offer=!still && invite>0 && !ctx.guiding?.() && !swap && !scrub;
    const mode=parts[0];
    const compression=(still?.08:modes[mode].squash)*squeeze(age);
    for(let i=0;i<parts.length;i++){
      const body=pads[parts[i]], hot=swap?.slot===i;
      let scale=i===0?1:hot?.864:.723;
      body.rotation.z=0;
      if(hot&&swap?.dragged){
        body.position.set(swap.x,swap.y-.533,rack);
        body.rotation.z=still?0:.083;
      }else if(i===0){
        body.position.lerpVectors(destination,from,k);
        body.position.y+=.996*lift;
        body.rotation.z=.187*lift;
        scale-=.251*k;
      }else{
        body.position.set(spareX(i),.228+(hot?.092:0),rack);
        if(offer && i===nextSpare()){
          const bounce=arc(invite/.682);
          body.position.y+=.197*bounce;
          body.rotation.z=.098*bounce;
        }
        if(i===changedSide&&k>0){
          body.position.lerp(destination,k);
          body.position.x-=.677*lift;
          scale+=.277*k-.23*lift;
        }
      }
      const squash=i===0?compression:0;
      body.scale.set(scale+.139*squash,scale-squash,scale+.139*squash);
    }
    glow.visible=!!swap || highlight>0 || offer;
    if(glow.visible)glow.scale.setScalar(swap?.near?1.098:!still&&highlight>0?1+.056*sin(highlight*8):1);
  }

  function advance(dt:number,still:boolean){
    if(!direction||scrub?.started||scrub?.held)return;
    const old=age, i=parts[0], end=duration(i), mode=modes[i];
    const rate=direction>0?1+(still?0:impulse*2.8):-1.618;
    age=clamp(age+rate*dt*(still?.782:1),0,end);
    // The top of a held drum, spring or puffer sinks under a finger.
    // Lifting releases the stored bounce. A pat takes no extra time.
    if(holding!=null)age=min(age,(hit+release)/2);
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
    }else if(direction===1?age===end:age===0){
      if(age===end && (!changedSide || (reverse&&scrubbed&&tried.size<3)))invite=.682;
      direction=0;
    }
  }
  function pose(t:number,still:boolean){
    const i=parts[0],mode=modes[i];
    const angle=tip(age,mode.land);
    const bounced=unit((age-mode.land-.116)/mode.jump), jump=arc(bounced);
    const launch=still?.235*jump:mode.height*jump;
    const squash=still?0:arc(unit((age-mode.land-.116-mode.jump)/.244));
    lever.rotation.z=angle;
    turn(still?0:age*2.7+.122*sin(t*1.4)+winding*.533);
    trajectory(ball.position,i,age,still);
    const press=clicked===1&&age<.24?push/.203:0;
    const squashCandy=still?0:squeeze(age)*.129+press*.139;
    const sizeCandy=1+(scrub?.held ? .079 : 0)+(still?0:.102*arc(impulse/.269));
    ball.scale.set(sizeCandy+squashCandy*.55,sizeCandy-squashCandy,sizeCandy);
    ball.position.y-=radius*squashCandy;
    spin.rotation.z=still?-.62:-(ball.position.x-startX)/radius-.62;
    ball.rotation.y=-.072*ball.position.x;
    ball.rotation.x=clamp((ball.position.y-4)*.1,-.26,.075);
    face.rotation.z=still?0:.134*cos(t*2.8)-.232*squeeze(age);
    foot.scale.setScalar(1.17-.763*jump);
    const anchor=pivot+arm*cos(angle)-.287*sin(angle);
    const drift=still?0:(i===2?1.854:1.079)*jump;
    duck.root.position.set(anchor-drift,axle+arm*sin(angle)+.287*cos(angle)+launch,lane+.469*jump);
    const size=1.807;
    duck.root.scale.set(size*(1+.172*squash),size*(1-.26*squash),size);
    const flip=i===1?2*PI*smooth(bounced):0;
    const watch=arc(unit(age/mode.land));
    duck.root.rotation.set(0,still?-.54:-.54-.275*watch+.262*jump+.101*sin(t*2.5)+flip,
      still?0:angle*.433*(1-jump)+jump*.356*sin(bounced*PI*3));
    bubble.visible=i===2&&(age>release&&age<mode.land||jump>.017);
    if(bubble.visible){
      if(age<mode.land){
        const p=unit((age-release)/(mode.land-release));
        bubble.position.copy(ball.position);
        bubble.scale.setScalar(.632+.227*arc(p));
      }else{
        bubble.position.copy(duck.root.position);bubble.position.y+=.861;
        bubble.scale.setScalar(1.283*min(1,jump*3));
      }
    }
    glitter(i,age,direction,still,t);
    layout(still);
    blue.cap.position.z=clicked===-1?-push*.722:0;
    green.cap.position.z=clicked===1?-push*.722:0;
    blue.light.visible=direction<0||returnTrip;
    green.light.visible=direction>0&&!returnTrip;
  }

  pose(0,reducedMotion());
  return s.finish({
    down,move,up,targets:()=>targets,
    canExplore:()=>tried.size===3&&!!reverse&&scrubbed&&direction===0,
    hint(){
      if(direction!==0)return null;
      if(!forward)return [mark(ball)];
      if(reverse && !scrubbed && age===0){
        const end=at(0,0);
        trajectory(end,parts[0],rollTime*.81);
        return [mark(ball),end];
      }
      if(!changedSide || (reverse&&scrubbed&&(tried.size<3||presses%4===0))){
        highlight=3;
        return [mark(pads[parts[nextSpare()]],0,.682),at(padX,1.449,lane)];
      }
      if(!reverse||!scrubbed||presses%4===2)return [mark(blue.cap,0,0,.247)];
      if(presses%4===3)return [mark(duck.root,0,.584,0)];
      return [mark(green.cap,0,0,.235)];
    },
    tick(t,dt){
      const still=reducedMotion();
      highlight=max(0,highlight-dt);
      invite=max(0,invite-dt);
      push=max(0,push-dt);
      changed=max(0,changed-dt);
      winding=max(0,winding-dt);
      impulse=max(0,impulse-dt);
      advance(dt,still);
      pose(t,still);
    },
  });
}
