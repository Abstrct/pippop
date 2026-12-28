import * as T from 'three';
import { small } from '../world/small';
import { audio } from '../core/audio';
import { block, cast, cord, oval, sides } from '../world/craft';
import { P, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, group, mark, shade, star } from './land-kit';
import { tank, shower, floor, full } from './flood-water';
import { swimmer } from './water-play';
import type { Activity, PlayContext, Touch } from './types';

const { abs, sin, cos, min, max, exp, PI }=Math;
const {clamp,lerp}=T.MathUtils;
const white=0xfffdf6, navy=0x124595;

function bath(root:T.Group) {
  root.add(cast('tide-pool',g=>{
    g.add(block(0x175dbd,0,.025,0,8.51,.37,3.32,.21),
      block(0x63e5fb,0,.194,0,8.26,.113,3.01,.05),
      block(P.sun,0,.055,0,8.57,.13,3.37,.06));
    for (const s of sides) {
      g.add(cord(0x66dbfb,.057,[[s*3.84,2.975,-1.39],[s*4.05,2.977,-1.18],[s*4.116,2.98,-.49]],9),
        block(0x4cddf9,s*4.119,1.56,0,.18,2.85,1.42,.09),
        block(0xeaffff,s*4.119,1.53,.701,.09,2.64,.078,.036),
        oval(0x167ae6,s*4.119,2.958,0,.181,.176,.728),
        oval(white,s*4.104,2.99,.21,.13,.155,.4));
      for(let i=0;i<4;i++) {
        g.add(oval(0x24e8cc,s*(3.47-.31*i),.54, -1.13,.14,.68-.106*i,.091,10).rotateZ(s*(.45-i*.42)),
          oval([0x9876ec,0xff9263,0xff4a82,0xffdb38][i],s*(3.69-.284*i),.35,-1.04,.197,.16,.18,10));
      }
      for(let i=0;i<3;i++)g.add(oval(white,s*(3.67-.24*i),.065,1.689,.055,.055,.034,8));
    }
    g.add(block(0x64e9ff,0,2.975,-1.39,7.74,.105,.115,.05));
  }));
  const glass = new T.Mesh(new T.PlaneGeometry(8.17,2.73),
    new T.MeshBasicMaterial({color:0xc7feff,transparent:true,opacity:.36,depthWrite:false}));
  glass.position.set(0,1.593,-1.386);root.add(glass);
  const rainbow=cast('tide-rainbow',g=>{
    for(const [j,c] of [0xea2957,0xff8b28,0xffe43e,0x39d692,0x20bcff,0x8957fe].entries()) {
      const r=3.95-j*.157;
      g.add(cord(c,.10,Array.from({length:25},(_,i)=>{
        const a=i*PI/24;
        return [cos(a)*r,sin(a)*r,0];
      }),36));
    }
  });
  rainbow.position.set(0,1.98,-1.77);
  rainbow.castShadow=false; root.add(rainbow);
  return rainbow;
}

function weather(root:T.Group) {
  const cloud=group(root,0,5.05,0,'cloud');
  const fluff=cast('tide-puff',g=>{
    g.add(oval(white,0,0,.04,1.35,.812,.753,32),
      oval(white,.062,.445,-.086,.885,.674,.72,26),
      oval(white,-.76,.24,-.04,.677,.62,.616,22));
    for(const s of sides)g.add(oval(white,1.13*s,-.044,-.04,.69,.543,.585,24),
      oval(0xff8c92,.711*s,-.135,.684,.18,.111,.055,16).rotateY(s*.35));
  },'rubber');
  fluff.castShadow=false;cloud.add(fluff);
  const eyes=sides.map(s=>{
    const eye=group(cloud,s*.427,.074,.746);
    eye.add(oval(0x241743,0,0,0,.115,.169,.084,18),oval(white,-.034,.053,.071,.037));
    return eye;
  });
  const mouth=group(cloud,0,-.105,.793);
  mouth.add(part(geo.smile(),plastic(0x401f45),0,0,0,.154).rotateZ(PI));
  const signs=[-1,0,1].map(n=>{
    const a=group(cloud,n*.66,-1,0);
    const drop=cast('puddle-drop',g=>{
      g.add(oval(0x127af7,0,0,0,.13,.145,.13),
        part(geo.cone(.124,.255,14),plastic(0x127af7),0,.175,0),
        oval(white,-.038,.047,.121,.025,.046,.018,9));
    });
    const snow=cast('puddle-snow',g=>{
      for(let j=0;j<3;j++)g.add(oval(white,0,0,0,.058,.213,.059,10).rotateZ(j*PI/3));
    });
    a.name='weather';
    a.add(drop,snow,star(0,0,0,.38));return a;
  });
  function tick(t:number,squeeze:number,mode:number,still:boolean,full:boolean) {
    cloud.scale.set(1+squeeze*.124,1-squeeze*.22,1);
    cloud.position.y=5.04+(still?0:.074*sin(t*2.5));
    for (const e of eyes)e.scale.y= !still && (t%4.37>4.2||squeeze>.71) ? .12 : 1;
    mouth.scale.y=1+squeeze*.42;
    for(const [i,a] of signs.entries()){
      a.visible=squeeze<.26&&!full;
      a.position.y=-1.06+(i===1?-.26:0)+(still?0:.109*sin(t*5+i*1.67));
      for(let j=0;j<3;j++)a.children[j].visible=j===mode;
    }
  }
  return {cloud,tick};
}

function stopper(root:T.Group) {
  const plug=group(root,0,-.065,4.335,'plug');
  plug.scale.setScalar(.91);
  const stem=group(plug);
  plug.add(cast('tide-drain',g=>{
    g.add(oval(navy,0,-.078,0,.931,.631,.208,26),
      oval(0x34dceb,0,-.06,.073,.834,.543,.204,26));
  }));
  stem.add(cast('tide-plug',g=>{
    g.add(oval(0xbf1742,0,-.079,.266,.727,.481,.422,24),
      oval(0xff1b48,0,.092,.296,.735,.303,.444,28),
      part(geo.ring(.401,.108,32),plastic(0xffbe00),0,.598,.345),
      star(0,-.073,.72,.47,white));
    for(const s of sides)g.add(oval(0xff7894,.485*s,.095,.612,.105,.043,.04));
  }));
  return {plug,stem};
}

export function make(ctx:PlayContext):Activity {
  const scene=new Scene(ctx), {root}=ctx;
  const rainbow=bath(root), sea=tank(scene), spray=shower(scene);
  const sky=weather(root), {plug,stem}=stopper(root);
  const targets:T.Mesh[]=[];
  const touch=new T.MeshBasicMaterial({visible:false});
  function target(parent:T.Group,key:string,y:number,rx:number,ry:number,z=0) {
    const m=new T.Mesh(geo.ball(12),touch);
    m.name=m.userData.pick=key;
    m.position.set(0,y,z);m.scale.set(rx,ry,.63);
    parent.add(m); targets.push(m);
  }
  target(sky.cloud,'cloud',0,1.98,.975);
  target(plug,'plug',.146,1.017,1.046,.35);
  const friends=[
    {type:11,x:-2.56,s:1.87,draft:.494},
    {type:1,x:0,s:1.46,draft:.73},
    {type:9,x:2.56,s:1.49,draft:4},
  ].map(({type,x,s,draft},i)=>{
    const toy=scene.toy(type,s,x,floor,0);
    // The passengers occupy less than a quarter of a phone screen.
    toy.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry)});
    const half=toy.height*s*.5;
    const name=['raft','sailor','lorry'][i];
    toy.root.name=name;
    target(toy.root,name,half/s,1.14/s,(half+.13)/s);
    const shadow=shade(root,1.16,x,floor+.014,0);
    return {toy,x,y:floor,vx:0,vy:0,half,draft,shadow,angle:0,hand:-1,startX:x,startY:floor,wet:false};
  });
  type Rider=typeof friends[number];
  const fish=swimmer(scene);
  target(fish.root,fish.key,.4,.548,.43,.09);
  const fishTarget=targets[targets.length-1];
  let water=0,goal=0,rain=0,drain=0,mode=0,cycle=0,show=0,press=0,played=false,age=0;
  let pluck=0,sound=0;
  const pearls=scene.batch(22,geo.ball(9),plastic(0xb2fbff,{glow:.26}));
  const pearl=new T.Object3D();
  function bubbles(t:number,still:boolean){
    const truck=friends[2];
    const depth=floor+water-truck.y-.68;
    pearls.visible=depth>.1;
    if(!pearls.visible)return;
    for(let i=0;i<22;i++){
      const k=(t*.57+i*.263)%1;
      const size=(.033+(i%4)*.018)*sin(k*PI);
      pearl.position.set(clamp(truck.x+sin(i*2.4+k*5)*.53,-3.68,3.68),truck.y+.68+depth*k,.86+.31*cos(i*3));
      pearl.scale.setScalar(still?.05:size);
      pearl.updateMatrix();
      pearls.setMatrixAt(i,pearl.matrix);
    }
    pearls.instanceMatrix.needsUpdate=true;
  }
  const squeezing=new Set<number>();
  const ripples=new Map<number,number>();
  function fill(){
    fish.fill();
    goal=min(full,goal+1.18);
    drain=0;rain=.75;press=1;
    audio.material(mode===0?'water':mode===1?'brush':'glass',.93);
    sea.push(sky.cloud.position.x,-2);
  }
  function empty() {
    squeezing.clear();
    if(goal>0){
      fish.send();
      cycle++;mode=cycle%3;played=false;
      audio.chime('pop');
    }
    goal=rain=0;drain=1;pluck=1;
    audio.material('rubber',.8);
  }
  function splash(x:number,force:number) {
    sea.push(x,-force);
    if(!reducedMotion()){
      sea.ripple(x,0);
      spray.splash(x,water+floor,force);
    }
    audio.material('water',min(1,force*.21));
  }
  function pat(f:Rider,p:Touch) {
    if(f.hand>=0)return;
    if(goal>0)played=true;
    f.hand=p.id;f.startX=f.x;f.startY=f.y;f.vx=f.vy=0;
    f.toy.squash(.49);
    if(f.toy.typeId===11)ctx.sound('duck');
    else if(f.toy.typeId===1)ctx.sound('giggle');
    else audio.material('wood',.88);
  }
  function down(p:Touch){
    if(p.key==='plug'){empty();return}
    if(p.key===fish.key){
      if(fish.peeking)fill();
      else if(fish.swimming){
        fish.pat(p);splash(fish.root.position.x,3.2);played=true;
      }
      return;
    }
    const f=friends.find(r=>r.toy.root.name===p.key);
    if(f){pat(f,p);return}
    if(p.key==='cloud'||p.y>3.47 || (!water && !goal)){
      squeezing.add(p.id);fill();return;
    }
    ripples.set(p.id,p.x);
    splash(p.x,4.29);
  }
  function move(p:Touch){
    if(p.key===fish.key){fish.move(p);return;}
    if(squeezing.has(p.id)){
      sky.cloud.position.x=clamp(p.x,-2.18,2.18);
      return;
    }
    const f=friends.find(r=>r.hand===p.id);
    if(f){
      const x=clamp(f.startX+p.dx,-3.16,3.16),y=clamp(f.startY+p.dy,floor,4.51-f.half*1.71);
      f.vx=clamp((x-f.x)*20,-5,5);f.vy=clamp((y-f.y)*19,-8,8);
      f.x=x;f.y=y;
    } else {
      const x=ripples.get(p.id);
      if(x!=null&&abs(x-p.x)>.54){splash(p.x,3.21);ripples.set(p.id,p.x)}
    }
  }
  function up(p:Touch,cancelled:boolean){
    fish.release(p);
    squeezing.delete(p.id);ripples.delete(p.id);
    const f=friends.find(r=>r.hand===p.id);
    if(!f)return;
    f.hand=-1;
    if(cancelled){f.x=f.startX;f.y=f.startY;f.vx=f.vy=0;return}
    if(Math.hypot(p.dx,p.dy)<.43){
      f.vy=water>.52&&f.draft<4?-8:6.5;
      if(water>.17)splash(f.x,4.25);
    }
  }
  function advance(f:Rider,t:number,dt:number,still:boolean) {
    const tide=water+sea.at(f.x);
    const rest=floor+max(0,tide-f.draft);
    if(f.hand<0){
      if(still){f.y=rest;f.vx=f.vy=0}
      else {
        if(f.y>rest+.185)f.vy-=dt*21;
        else f.vy+=(61*(rest-f.y)-7*f.vy)*dt;
        f.x=clamp(f.x+dt*f.vx,-3.16,3.16);
        f.vx*=exp(-dt*4);
        f.y=clamp(f.y+dt*f.vy,floor,4.6-1.68*f.half);
        if(f.y===floor && f.vy<0)f.vy*=-.24;
      }
    }
    const floating=rest>floor+.02,wet=water>.16&&f.y<floor+tide-.15;
    if(wet&&!f.wet&&f.vy<-1.3)splash(f.x,min(5,-f.vy));
    f.wet=wet;
    f.angle=still?0:lerp(f.angle,clamp(-f.vx*.071,-.36,.36)+(floating?.095*sin(t*3+f.x):0),1-exp(-dt*9));
    const a=f.toy.root;
    a.position.set(f.x,f.y+(still||!floating||f.hand>=0?0:.041*sin(t*4+f.x)),f.hand>=0?.36:0);
    a.rotation.set(0,f.toy.typeId===9?-.64:-f.x*.156,f.angle);
    f.shadow.position.x=f.x;f.shadow.scale.setScalar(2.43/(1+.62*(f.y-floor)));
  }
  function tick(t:number,dt:number) {
    const still=reducedMotion();
    age+=dt;
    if(squeezing.size){goal=min(full,goal+dt*1.51);rain=.38}
    rain=max(0,rain-dt);drain=max(0,drain-dt);pluck=max(0,pluck-1.54*dt);
    press=max(0,press-dt*2.31);
    const filling=goal>water;
    water=lerp(water,goal,still?1:1-exp(-dt*(filling?4.8:3.78)));
    if(abs(goal-water)<.008)water=goal;
    const high=water>full-.15;
    sound-=dt;
    if((drain>.15&&water>.01 || rain>.06) && sound<0){
      audio.material('water',filling?.51:.38);
      sound=drain>.15?.084+.09*(1-drain):.16;
    }
    if(rain>0&&!still)sea.push(sky.cloud.position.x+1.3*sin(t*23),-.39);
    sea.draw(t,dt,water,still);
    spray.draw(t,dt,floor+water,sky.cloud.position.x,mode,rain>0,still);
    // Toys nudge one another. Never bury one under another on release.
    for(let i=0;i<friends.length;i++)for(let j=i+1;j<friends.length;j++){
      const a=friends[i], b=friends[j],dx=b.x-a.x;
      if(abs(dx)>2.09||abs(a.y-b.y)>1.36)continue;
      const shove=(2.09-abs(dx))*(dx<0?-1:1)*min(1,dt*14);
      if(a.hand<0)a.x=clamp(a.x-shove,-3.16,3.16);
      if(b.hand<0)b.x=clamp(b.x+shove,-3.16,3.16);
    }
    for(const f of friends)advance(f,t,dt,still);
    if(fish.tick(t,dt,water,still,sky.cloud.position.x))splash(fish.root.position.x,2.5);
    // Let the little swimmer yield to a hand reaching for a heavy toy.
    fishTarget.visible=fish.peeking || (fish.swimming && water>.79 &&
      !friends.some(f=>Math.abs(f.x-fish.root.position.x)<.93 && f.y<.68));
    sea.reflect(still?0:t,dt,water,friends[1].toy.root,friends[0].toy.root);
    bubbles(t,still);
    sky.tick(t,still?0:squeezing.size?.73:press,mode,still,water>1.54);
    stem.position.y=(still?0:.86*sin(pluck*PI))+(high&&!still?.101*(1+sin(t*5.64)):0);
    stem.rotation.z=still?0:drain>0?.23*sin(18*t):high?.124*sin(t*4):0;
    show=lerp(show,high?1:0,still?1:1-exp(-dt*6.47));
    rainbow.visible=show>.02;
    rainbow.scale.y=show;
  }
  tick(0,0);
  return scene.finish({
    tick,down,move,up,targets:()=>targets,
    canExplore:()=>cycle>0&&age>12&&!goal,
    hint(){
      const cloud=mark(sky.cloud);
      if(goal<.1)return [cloud,mark(sky.cloud,0,-1.09)];
      // A slow cloud squeeze fills the whole tank. Let the child try
      // buoyancy before offering to drain it, whichever way they filled it.
      if(!played){
        const lifting=cycle%2===1;
        const f=friends[lifting?2:0];
        return [mark(f.toy.root,0,f.half/f.toy.root.scale.y),
          {x:f.x*.82,y:lifting?3.75:.62}];
      }
      if(goal<full)return [cloud];
      return [mark(plug,0,.46,.35),mark(plug,0,1.66,.35)];
    },
  });
}
