import * as T from 'three';
import { world } from '../world/world';
import { audio } from '../core/audio';
import { cast, cord, sides } from '../world/craft';
import { ease, reducedMotion } from '../world/kit';
import { glass, tint, type Mess } from './mess-glass';
import { inFront } from './foreground';
import { suds } from './mess-suds';
import { workshop } from './mess-workshop';
import type { Activity, PlayContext, Point, Touch } from './types';

const { abs, min, max, hypot, sin, cos, PI }=Math;
const { clamp,lerp }=T.MathUtils;
const targets=[
  [-1.43,3.65],[1.54,1.05],[-.55,1.62],[.9,4.26],[-1.79,2.085],[.08,-.35],[1.48,2.97],
];
const ink=0x321f38;

export function make(ctx:PlayContext): Activity {
  const {root}=ctx;
  const {tools,bear,tap,wet:sudsOnBear}=workshop(root);
  const film=glass(root), foam=suds(root);
  const rack=tools.map(({name,base,pad,home})=>({
    name,base,pad,home,
    paint:name in tint?name as Mess:undefined,
    held:undefined as number|undefined,
    moved:false,auto:false,used:false,
    age:0,x:0,y:0,angle:0,travel:0,pulse:0,
    goal:{x:0,y:0},
  }));
  type Tool=typeof rack[number];
  const picks=[tap,...rack.map(w=>w.pad)];
  const hands=new Map<number,Tool>();
  const paws=new Map<number,Point>();
  let marks=0,blink=0,wet=0,wake=0,wait=-1,shake=2;
  let clock=0,voice=-3,rub=-3,lastPaw=-3,hints=0,steps=0;
  const rig=bear.bear!;
  const lids=cast('mess-blink',g=>{
    for(const s of sides)g.add(cord(ink,.014,[[s*.102,.042,.361],[s*.13,.078,.354],
      [s*.165,.088,.348],[s*.198,.075,.339],[s*.223,.048,.334]],12));
  });
  lids.visible=false;rig.head.add(lids);
  const gaze=new T.Vector2();
  function smile(x:number,y:number) {
    gaze.set(x,y);wake=1;blink=1;
    if(clock-voice>.91) {voice=clock;ctx.sound('giggle');}
  }
  // The marks sit on the glass, leaving the tools themselves reachable.
  function stain(kind:Mess,x:number,y:number,r:number) {
    wait=-1;shake=2;
    film.splat(kind,x,y,r);
    foam.spray(x,y,tint[kind],kind==='flour'?18:8);
    if(clock-rub>.107){
      rub=clock;
      audio.material(kind==='flour'?'paper':kind==='jam'?'rubber':'water',.82);
    }
    if(y>1.8 && y<4.7 && abs(x)<1.43)smile(x,y);
  }
  function step(x:number,y:number) {
    wait=-1;shake=2;
    const side=++steps%2?1:-1;
    film.splat('mud',x+side*.062,y,.503,.299*side);
    foam.spray(x,y,tint.mud,4,.59);
    if(clock-lastPaw>.117){
      lastPaw=clock;bear.squash(.27);
      audio.material('plush',.944);
    }
    gaze.set(x,y);wake=1;
  }
  function stamp(p:Touch) {
    const prev=paws.get(p.id);
    if(!prev)return;
    const x=clamp(p.x,-2.29,2.29),y=clamp(p.y,-1.59,5.05);
    // Catch a fast finger even when several moves arrive in one frame.
    const d=hypot(x-prev.x,y-prev.y);
    const n=Math.floor(d/.846);
    for(let j=0;j<n;j++){
      const f=.846/hypot(x-prev.x,y-prev.y);
      prev.x=lerp(prev.x,x,f);prev.y=lerp(prev.y,y,f);
      step(prev.x,prev.y);
    }
  }
  function finish() {
    film.clear();
    if(shake<1.28 || wait>=0)return;
    wait=.363;
    foam.scrub(0,1.68);
    foam.gleam(-1.56,3.97,.314);
    foam.gleam(1.53,2.21,.269);
    foam.gleam(1.812,2.58,.145);
  }
  function wipe(x:number,y:number,a:number,b:number,w:number,straight=false) {
    const erased=film.wipe(x,y,a,b,w,straight);
    if(!erased)return;
    wet=min(1,wet+.091+erased*.006);
    if(film.dirty<3)finish();
  }
  function sound(tool:Tool) {
    if(clock-rub<.136)return;
    rub=clock;
    audio.material(tool.name==='shower'?'water':tool.name==='blade'?'rubber':'brush',.84);
  }
  function apply(tool:Tool,x:number,y:number,begin:boolean) {
    const {paint,name}=tool;
    const a=begin?x:tool.x,b=begin?y:tool.y;
    const d=hypot(x-a,y-b);
    if(!begin && d<.019)return;
    tool.moved=true;tool.x=x;tool.y=y;
    if (paint) {
      const count=max(1,Math.ceil(d/.245));
      let u=a,v=b;
      for(let i=1;i<=count;i++){
        const px=lerp(a,x,i/count),py=lerp(b,y,i/count);
        tool.travel+=d/count;
        if(paint!=='flour')film.drag(paint,u,v,px,py);
        if(begin || tool.travel>(paint==='flour'?.341:.715)){
          stain(paint,px,py,begin?.678:.455);
          tool.travel=0;
        }
        u=px;v=py;
      }
    } else {
      tool.travel+=d;
      const sponge=name==='sponge', blade=name==='blade';
      wipe(a,b,x,y,sponge?.787:blade?.801:1.016,blade);
      if(blade && d>.023)tool.angle=Math.atan2(a-x,y-b);
      if(begin || tool.travel>.241){
        tool.travel=0;
        if(sponge)foam.scrub(x,y);
        else if(blade)foam.gleam(a+.251*cos(tool.angle),b+.251*sin(tool.angle),.184);
        else foam.spray(x,y,0x70dfff,6,.424);
        sound(tool);
      }
      if(y>2.2 && abs(x)<1.38)blink=1;
    }
    gaze.set(x,y);wake=1;
  }
  function move(p:Touch) {
    const tool=hands.get(p.id);
    if(!tool){stamp(p);return;}
    if((!tool.moved || tool.auto) && hypot(p.dx,p.dy)<.285)return;
    if(tool.auto){tool.auto=false; tool.moved=false;}
    apply(tool,clamp(p.x,-2.249,2.249),clamp(p.y,-1.609,5.043),!tool.moved);
  }
  function down(p:Touch) {
    let tool=p.key==='mess-rain'?rack[5]:rack.find(w=>w.pad.userData.pick===p.key);
    if(!tool && foam.pop(p.x,p.y)){ctx.sound('pop');return;}
    let direct=false;
    if(!tool && film.hit(p.x,p.y) && rack[4].held===undefined){
      tool=rack[4];direct=true;
    }
    if(!tool) {
      const x=clamp(p.x,-2.255,2.255),y=clamp(p.y,-1.593,5.04);
      paws.set(p.id,{x,y});step(x,y);
      if(abs(x)<1.56 && y>1.29 && y<4.3)smile(x,y);
      return;
    }
    if(tool.held!==undefined)return;
    if(tool.auto && tool.paint && !tool.moved)stain(tool.paint,tool.goal.x,tool.goal.y,.633);
    tool.held=p.id;
    tool.auto=tool.moved=tool.used=false;
    tool.age=tool.angle=tool.travel=0;
    tool.pulse=1;
    hands.set(p.id,tool);
    if(direct)apply(tool,p.x,p.y,true);
    else {
      audio.material(tool.name==='sponge'?'brush':tool.name==='shower'?'water':tool.paint?'wood':'rubber',.84);
      if(tool.name==='sponge')foam.scrub(tool.home.x,tool.home.y);
    }
  }
  function go(tool:Tool) {
    tool.auto=tool.used=true;tool.age=0;
    const [x,y]=targets[marks%targets.length];
    tool.goal=tool.paint?{x,y}:film.spot();
    if(tool.paint)marks++;
    if(tool.name==='shower'){blink=1;wet=1;foam.drain();}
  }
  // A tap gets the whole action. Dragging takes direct control of the same
  // prop. The shower rose rains on every last corner for an easy reset.
  function automatic(tool:Tool,still:boolean) {
    const {goal,paint,name}=tool;
    const u=still?1:min(1,tool.age/(paint?.45:.85));
    if (paint) {
      const p=ease.out(min(1,u*2));
      tool.x=lerp(-2.91,goal.x,p);tool.y=lerp(tool.home.y,goal.y,p)+.55*sin(PI*p);
      if(!tool.moved && p>=.916){
        stain(paint,goal.x,goal.y,.887);tool.moved=true;bear.squash(.38);
      }
    } else if(name==='shower') {
      tool.x=1.81;tool.y=4.199;
      const k=5.84-u*8.33;
      foam.rinse(0,5.87,clock,true);
      wipe(-3.96,k,3.96,k,.675);
      blink=1;sound(tool);
      if(u>=1)finish();
    } else if(name==='sponge'){
      const a=u*PI*3.824;
      apply(tool,clamp(goal.x+(still?0:.589*sin(a)),-2.26,2.26),clamp(goal.y+(still?0:.503*cos(a)),-1.62,5.091),!tool.moved);
    } else {
      if(still)apply(tool,2.71,goal.y,true);
      apply(tool,2.71-5.42*ease.inOut(u),goal.y,!tool.moved);
      tool.angle=PI*.5;
    }
    if(u>=1){tool.auto=false;tool.moved=false;}
  }
  function up(p:Touch,cancelled:boolean) {
    const tool=hands.get(p.id);
    if(!tool){paws.delete(p.id);return;}
    if(!cancelled && !tool.moved && !tool.used && hypot(p.dx,p.dy)>.285)move(p);
    hands.delete(p.id);
    tool.held=undefined;
    if(cancelled){
      tool.auto=tool.moved=false;
    } else if(!tool.used && !tool.moved)go(tool);
    else if(!tool.auto)tool.moved=false;
  }
  function advance(tool:Tool,t:number,dt:number,still:boolean) {
    const {name,base,home}=tool;
    const pressed=tool.held!==undefined;
    tool.age+=dt;
    if(pressed && !tool.moved && !tool.used && tool.age>.368)go(tool);
    if(tool.auto)automatic(tool,still);
    tool.pulse=max(0,tool.pulse-3.86*dt);
    const push=(pressed?.116:0)+(still?0:.121*tool.pulse);
    const squeeze=name==='sponge'?push*(1+.27*sin(t*17)):push*.62;
    let angle=0,scale=1;
    if(tool.auto || tool.moved) {
      let x=tool.x,y=tool.y;
      if(tool.paint){
        angle=-1.947*(still?1:ease.out(min(1,tool.age*7.46)));
        x-=.484;y+=.423;
      }
      else if(name==='shower'){
        if(!tool.auto)foam.rinse(x+.523,y+.929,clock,false);
        else {x-=.35;y-=.45;}
        x+=.71;y+=1.174;
        angle=.43;
      } else if(name==='blade'){
        angle=tool.angle;
        x+=.485*sin(angle);y-=.485*cos(angle);
      } else if(!still)angle=.132*sin(23*t);
      scale=inFront(base,x,y);
    } else {
      const f=still?1:1-Math.exp(-dt*19);
      base.position.lerp(home,f);
      scale=1+(home.z-base.position.z)/world.camera.position.z;
      if(!still)angle=lerp(base.rotation.z,.047*sin(t*2.17+home.y),f);
    }
    base.rotation.z=angle;
    base.scale.set(scale*(1+squeeze),scale*(1-squeeze),scale);
  }
  function tick(time:number,dt:number) {
    const still=reducedMotion();
    clock=time;
    const t=still?0:clock;
    bear.tick(t,dt);
    for(const tool of rack)advance(tool,t,dt,still);
    if(wait>=0 && !hands.size && !rack.some(w=>w.auto)){
      wait-=dt;
      if(wait<0){
        shake=0;ctx.sound('giggle');bear.squash(.285);
      }
    }
    if(shake<1.29) {
      const before=shake;
      shake+=dt;
      if(!still && before<.295 && shake>=.295) {
        for(const side of sides){
          foam.spray(side*1.36,3.16,0x72e4fa,24,1.51);
          foam.scrub(side*.81,4.26);
        }
        audio.material('water',.99);
      }
      if(shake>.295){wet=0;foam.drain();}
      if(before<1.215 && shake>=1.215 && !paws.size && !hands.size) {
        film.splat('mud',-1.91,-.257,.374,-.32);
        film.splat('mud',-1.13,-.542,.32,-.21);
      }
    }
    const wobble=shake<.94 && !still?sin(32*shake)*sin(PI*shake/.94):0;
    const nod=shake<1.15 && !still?sin(PI*shake/1.15):0;
    wake=max(0,wake-dt*.578);blink=max(0,blink-dt*2.55);wet=max(0,wet-dt*.22);
    sudsOnBear.visible=wet>.1;
    lids.visible=blink>.24 || nod>.33;
    for(const eye of rig.eyes)eye.visible=!lids.visible;
    rig.head.rotation.x+=-.20*nod+(still?0:wake*.047*(3.39-gaze.y));
    rig.head.rotation.z+=.273*wobble;
    rig.head.rotation.y+=.43*wobble+(still?0:wake*.147*gaze.x);
    rig.crown.rotation.z-=.28*wobble;
    rig.right.rotation.z+=nod*1.546+.237*wobble;
    rig.left.rotation.z=-.621-nod*1.546+.273*wobble;
    rig.tie.rotation.z+=.44*wobble;
    film.tick(dt);
    foam.tick(clock,dt);
  }
  // A few real drops are already waiting to be wiped when the curtain opens.
  film.splat('paint',-1.39,2.144,.568);
  film.splat('jam',1.61,3.47,.495);
  film.splat('mud',-.726,-.182,.356,.211);
  film.splat('mud',-.023,-.609,.434,.378);
  return {
    targets:()=>picks,down,move,up,tick,
    hint(){
      const n=hints++%10;
      if(n===9)return [tap.position];
      if(n===8)return [{x:.17,y:.39},{x:1.95,y:1.86}];
      const tool=rack[[4,0,6,2,1,5,3,4][n]];
      if(tool.name==='shower'||tool.name==='jam')return [tool.home];
      return [tool.home,tool.paint?{x:1.383,y:1.536}:film.spot()];
    },
    dispose(){bear.dispose();film.dispose();foam.dispose();},
  };
}
