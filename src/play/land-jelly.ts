import * as T from 'three';
import { audio } from '../core/audio';
import { cast, turned } from '../world/craft';
import { small } from '../world/small';
import { P, geo, glass, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, bead, clamp, group, handle, mark, mix, plate, rim, shade, star } from './land-kit';
import { remember } from './memory';
import type { PlayContext, Activity } from './types';

function topping(index:number){
  if(index%2)return cast('cream-kiss',g=>{
    // Ridges left by a fluted piping nozzle turn and taper to a little curl.
    const cream=turned(P.cream,[[0,0],[.161,0],[.209,.054],[.213,.093],[.17,.173],[.081,.248],[.036,.313],[0,.362]],36);
    const p=cream.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const r=1+.139*Math.cos(6*Math.atan2(z,x)-11*y);
      p.setXYZ(i,x*r+y*y*.796,y,z*r);
    }
    cream.geometry.computeVertexNormals();
    g.add(cream);
  });
  const berry=index%4===0;
  return cast(berry?'jelly-cherry':'jelly-plum',g=>{
    g.add(bead(berry?0xff1237:0x6627d4,0,.159,0,.216,.204,.224),
      bead(0x13904e,.092,.391,0,.154,.057,.081).rotateZ(.47),
      bead(0x28cb6f,-.043,.37,.041,.116,.041,.074).rotateZ(-.22));
  });
}

const {abs,sin,cos,min,max,sqrt,PI}=Math;
const base=1.29;
const unit=(n:number)=>clamp(n,0,1);

// Two lined moulds use the same topology in both shapes. At rest their
// straight sides meet. Pulling the seam apart rounds each half into a
// separate pudding, down to the last curl of the fluted edge.
function mould(parent:T.Group,side:number) {
  const cols=16,rows=28;
  const rest:number[]=[],dye:number[]=[],index:number[]=[];
  const low=new T.Color(0xaa0648),high=new T.Color(0xff548e),glow=new T.Color();
  function point(u:number,v:number,r:number,y:number){
    const a=2*u-1;
    const w=sqrt(1-.5*v*v);
    const x=u*w,z=v*sqrt(1-.5*u*u);
    const f=r*(1+.044*cos(12*Math.atan2(x,z))*(x*x+z*z));
    const b=a*w,c=v*sqrt(1-.5*a*a);
    const g=r*(1+.052*cos(8*Math.atan2(b,c))*(b*b+c*c));
    // x/z at rest and split, then height and its response to pressure.
    rest.push(side*x*f,z*f,side*(2.24+.455*b*g),.658*c*g,y,unit((y+.35)/(base+.35)));
    glow.copy(low).lerp(high,unit((y+.39)/1.68));
    dye.push(glow.r,glow.g,glow.b);
    return dye.length/3-1;
  }
  function quad(a:number,b:number,c:number,d:number){
    if(side>0)index.push(a,b,c,c,d,a);
    else index.push(a,d,c,c,b,a);
  }
  const edge:number[]=[];
  for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
    const k=point(i/cols,j*2/rows-1,3.72,base);
    if(i&&j)quad(k-rows-2,k-rows-1,k,k-1);
  }
  for(let j=0;j<rows;j++)edge.push(j);
  for(let i=0;i<cols;i++)edge.push(i*(rows+1)+rows);
  for(let j=rows;j>0;j--)edge.push(cols*(rows+1)+j);
  for(let i=cols;i>0;i--)edge.push(i*(rows+1));
  const faces:number[]=[edge[0],edge[rows]];
  let prev=edge;
  for(const [r,y] of [[3.96,1.23],[4.12,1.05],[4.29,-.034],[4.21,-.28],[4.07,-.374]]){
    const loop=edge.map(k=>point(Math.floor(k/(rows+1))/cols,(k%(rows+1))*2/rows-1,r,y));
    for(let j=0;j<loop.length;j++){
      const n=(j+1)%loop.length;
      quad(prev[j],loop[j],loop[n],prev[n]);
    }
    faces.push(loop[0],loop[rows]);
    prev=loop;
  }
  const points=new T.BufferAttribute(new Float32Array(dye.length),3).setUsage(T.DynamicDrawUsage);
  const colours=new T.BufferAttribute(new Float32Array(dye),3).setUsage(T.DynamicDrawUsage);
  const geometry=new T.BufferGeometry().setAttribute('position',points)
    .setAttribute('color',colours).setIndex(index);
  const filling=plastic(P.white).clone();filling.vertexColors=true;
  const centre=part(geometry,filling,0,-.039,0,.945);
  const glaze=glass(0xff589c,.46).clone();
  const skin=part(geometry,glaze);
  const mould=group(parent);
  mould.name=side<0?'jelly-left':'jelly-right';
  mould.add(centre,skin);
  centre.frustumCulled=skin.frustumCulled=skin.castShadow=false;
  const berry=new T.Color(0x993fff),pink=new T.Color(0xff589c);
  return (split:number,height:(x:number,z:number)=>number)=>{
    centre.position.x=side*.123*split;
    for(let i=0,n=0;i<points.count;i++,n+=6){
      const x=mix(rest[n],rest[n+2],split),z=mix(rest[n+1],rest[n+3],split);
      const rise=height(x,z)*rest[n+5];
      const bulge=rise*.043;
      // A lighter band on the crest lets a small ripple read from the front.
      const light=clamp(rise,-.47,.58);
      colours.setXYZ(i,dye[3*i]*(1+.31*light),dye[3*i+1]+.49*max(0,light),
        dye[3*i+2]+.34*light);
      points.setXYZ(i,x-(x-side*2.24*split)*bulge,rest[n+4]+rise,z*(1-bulge));
    }
    points.needsUpdate=colours.needsUpdate=true;
    geometry.computeVertexNormals();
    // The inside walls meet when joined. Blend their normals to carry
    // the highlights across the seam, including the fluted front edge.
    if(!split){
      const normal=geometry.getAttribute('normal');
      for(let j=1;j<rows;j++){
        const dx=(points.getY(rows+1+j)-points.getY(j))*side;
        const dz=(points.getY(j+1)-points.getY(j-1))*.5;
        const n=1/sqrt(1+17*(dx*dx+dz*dz));
        normal.setXYZ(j,-4.12*dx*n,n,-4.12*dz*n);
      }
      for(const k of faces)normal.setX(k,0);
    }
    if(side<0)glaze.color.copy(pink).lerp(berry,split);
  };
}

type Grip={x:number;y:number;time:number;rise:number;hold:number;startX:number;startY:number;index:number;sweet:number;
  grouped:boolean;vx:number;vy:number};

export function make(ctx: PlayContext): Activity {
  const scene = new Scene(ctx);
  return scene.finish(jelly(scene));
}

function jelly(s: Scene): Activity {
  const {ctx,root}=s;
  ctx.sky(0xffb5ec);ctx.drum.visible=false;
  s.style('land-jelly');
  const pivot=group(root,0,2.42);
  pivot.name='jelly-flip';
  const plateTop=group(pivot,0,-2.42);
  const moulds=[mould(plateTop,-1),mould(plateTop,1)];
  plateTop.add(plate(P.cream,4.49,.226,-.459),rim(P.sun,4.438,.127,-.416),
    rim(0xef5636,4.414,.075,-.546));
  const button=cast('jelly-star-button',g=>{
    g.add(bead(0x9d1355,0,0,-.048,.358,.36,.114),
      bead(0x1861d4,0,0,.042,.295,.295,.092),
      part(geo.ring(.297,.046,24),plastic(P.cream),0,0,.064));
  });
  const toys=[1,11,18].map((id,i)=>{
    const size=[2.04,1.89,1.92][i],home=[0,-2.48,2.47][i];
    const podium=group(plateTop,home,base,.18);
    podium.name='seat'+i;
    const toy=s.toy(id,size,0,0,0,podium);
    if(i)toy.body.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry);});
    const h=toy.height*size;
    const shell=s.bubble(podium,1);
    shell.position.y=h*.47;
    shell.scale.set(size*.58,h*.551,size*.55);
    const grip=group(podium,0,h*.48,0,'toy'+i);
    grip.name='jelly'+i;
    handle(grip,0,0,0,1.14,h*.54,.96);
    const x=home*.84;
    const badge=group(plateTop,x,.334,Math.sqrt(4.42**2-x*x));
    badge.rotation.y=.48*x/2.07;
    const glow=star(0,0,.144,.45,P.sun);
    glow.name='bounce'+i;
    badge.add(button.clone(),glow);
    const pad=group(badge,0,0,.063,'badge'+i);
    handle(pad,0,0,0,.53,.466,.18);
    const shadow=shade(plateTop,1.12,home,base,.18);
    return {id,home,toy,podium,grip,glow,badge,pad,shadow,x:home,offset:0,lift:0,vy:0,vx:0,press:0,held:false,
      energy:0,flash:0,lit:false};
  });
  const bright=plastic(0xffc918,{glow:.51}),pale=plastic(0xfff4ec);
  const icing=[0,1,2].map(i=>{
    const piece=topping(i);
    return s.batch(i===1?10:5,small(piece.geometry),piece.material as T.Material,plateTop);
  });
  const fruit=Array.from({length:20},(_,i)=>{
    const a=(i+.5)*TAU/20;
    const x=sin(a)*3.58,z=cos(a)*3.58;
    const mount=group(plateTop,x,base,z);
    const decoration=icing[i%2?1:i%4];
    const grip=group(mount,0,.189,0,'fruit'+i);
    grip.name='berry'+i;
    handle(grip,0,.084,0,.462,.456,.462);
    const side=i<10?1:-1;
    return {mount,grip,decoration,slot:i%2?i>>1:i>>2,x,z,dx:side*(2.24-1.51*cos(a*2)),dz:side*2.16*sin(a*2),under:0,held:false};
  });
  // A single reusable splash per rider, including simultaneous landings.
  const spray=s.batch(24,geo.ball(8),plastic(0xff5295,{rough:.14}),plateTop);
  const drop=new T.Object3D();
  const splashes=toys.map(c=>({x:c.home,age:1,power:0}));
  function drops(dt:number,still:boolean){
    spray.count=0;
    for(const splash of splashes){
      const k=splash.age+=dt*2.15;
      if(k>=1||still)continue;
      const jump=k*(1-k)*4;
      for(let j=0;j<8;j++){
        const a=j*TAU/8,r=.52+k*.98;
        drop.position.set(splash.x+r*sin(a),base-.15+jump*splash.power*(j%2 ? .84 : 1.24),r*cos(a)+.19);
        drop.scale.set(.088,.14,.088).multiplyScalar(jump);
        drop.rotation.z=.64*sin(a)*(2*k-1);
        drop.updateMatrix();
        spray.setMatrixAt(spray.count++,drop.matrix);
      }
    }
    spray.visible=spray.count>0;
    if(spray.visible)spray.instanceMatrix.needsUpdate=true;
  }
  const bare=[...toys.map(c=>c.grip),...fruit.map(f=>f.grip)];
  const targets=[...bare,...toys.map(c=>c.pad)];
  // One spring line runs across the whole dish. Cutting the middle link
  // lets a pat rock one half while the other rests. Two substeps on a
  // typical phone frame also keep a long frame from exploding the springs.
  const nodes=40;
  const height=new Float32Array(nodes+1),speed=height.slice();
  const hands=new Map<number,Grip>();
  let age=3,first=0,spin=3,dirty=true,next=0,click=0,pose=0;
  let split=0,goal=0,hill=0,squeeze=0,span=0,paired=false;
  let duet=0,rounds=0;
  let impact=0,weight=0,dent=0;
  // Follow the same spot in front of Duck as the two moulds separate.
  const landingX=()=>mix(-1.21,-2.24,split),landingZ=()=>mix(2.17,1.38,split);
  const tint=new T.Color(), strawberry=new T.Color(0xffb5ec), grape=new T.Color(0xb998ff);
  function wave(x:number,power:number){
    const site=clamp(Math.round(20+x*4.22),0,nodes);
    for(let i=max(0,site-4);i<=min(site+4,nodes);i++){
      if(split>.6&&(i>=20)!==(site>=20))continue;
      speed[i]=clamp(speed[i]+power*(1-.181*abs(i-site)),-14,14);
    }
    age=0;dirty=true;
  }
  function spring(dt:number){
    const half=nodes/2;
    for(let left=dt;left>0;left-=1/120){
      const step=min(1/120,left);
      for(let i=0;i<=nodes;i++){
        const a=i===0||split>.6&&i===half?i:i-1;
        const b=i===nodes||split>.6&&i===half-1?i:i+1;
        speed[i]+=step*((height[a]+height[b]-2*height[i])*1420-57*height[i]-4.8*speed[i]);
      }
      for(let i=0;i<=nodes;i++)height[i]=clamp(height[i]+step*speed[i],-.57,.71);
    }
  }
  function sample(x:number,z:number) {
    const n=clamp(20+4.22*x,0,nodes-.001),i=Math.floor(n);
    let y=mix(height[i],height[i+1],n-i);
    if(hill)y+=hill*1.48/(1+.72*x*x+.49*z*z);
    for(const c of toys)if(c.press){
      if(split>.6&&x*c.x<0)continue;
      const r=x-c.x;
      y-=c.press/(1+.86*(r*r+z*z));
    }
    if(dent && (split<.6||x<0)){
      const dx=x-landingX(),dz=z-landingZ();
      y-=dent/(1+1.46*(dx*dx+dz*dz));
    }
    return clamp(y,-.99,1.64);
  }
  function sound(force:number) {
    if(click)return;
    click=.118;
    audio.material('rubber',force);
  }
  function ripple(x:number){
    wave(x,-8.2);
    sound(.64);
    s.style('land-wobble',true);
  }
  function launch(i:number,force:number){
    const c=toys[i];
    if(c.held)return;
    const impulse=force*(i?9.06:7.29);
    // Catching a rising friend must not add an unbounded second jump.
    const top=i?2.48:1.66;
    c.vy=Math.min(sqrt(max(0,36*(top-c.lift))),max(impulse,c.vy));
    c.energy=max(c.energy,force);c.flash=1;
    if(force>.73&&!pose&&!goal&&split<.11)c.lit=true;
    if(force>.56)c.toy.squash(.34);
  }
  function pass(i:number,power:number){
    // A deep push winds up a game of catch. Each landing returns the
    // same little parcel of energy until a hand interrupts the pair.
    const rally=duet&&(i===0||i===duet);
    if(rally)power=.82;
    if(power<.275)return;
    const other=i===0?(duet||(toys[1].held||goal?2:1)):0;
    if(goal&&i===1)return;
    const friend=toys[other];
    if(friend.held||friend.lift>.18)return;
    if(rally)rounds++;
    launch(other,power);
  }
  const touchDistance=()=>{
    const [a,b]=hands.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  function shape(apart:boolean){
    goal=+apart;
    wave(-1.8,7.1);wave(1.8,apart?-7.1:7.1);
    squeeze=0;first=0;spin=0;
    for(const c of toys)c.lit=false;
    ctx.sound(apart?'pop':'boing');
  }
  function stretch(){
    const delta=touchDistance()-span;
    if(!paired&&((!goal&&delta>1.57)||(goal&&delta< -1.28))){
      paired=true;shape(!goal);
    }
    if(!paired)squeeze=unit(.31-delta*.47);
  }
  return {
    receive(kind){
      // The pocket throws a real weight onto the spring surface. A feather
      // barely tickles it. A bowling ball sinks deep enough to launch Duck.
      const force=kind==='bowling ball'?1:
        kind==='feather'||kind==='balloon'?.32:kind==='marble'||kind==='bead'?.84:.68;
      return {
        action:'bounce',returnToPocket:true,returnDelay:.54,size:1.17,
        to(out){
          const x=landingX(),z=landingZ();
          plateTop.localToWorld(out.set(x,base+sample(x,z)+.44,z));
        },
        onLand(){
          impact=.45;weight=force;
          wave(landingX(),-7.5*weight);
          audio.material('water',weight);
        },
      };
    },
    targets:()=>split<.11?targets:bare,
    hint(){
      if(pose)return null;
      if(goal)return [mark(plateTop,-2.33,.45,3.47),mark(plateTop,0,.45,4.38)];
      if(duet||next%5===1)return [mark(toys[0].pad),mark(toys[0].pad,0,1.49)];
      if(next%5===2)return [mark(fruit[0].grip),mark(fruit[0].grip,0,-.83)];
      if(next%5===3)return [mark(toys[1].grip),mark(toys[1].grip,.39,1.42)];
      if(next%5===4)return [mark(toys[0].pad),mark(toys[2].pad)];
      return [mark(toys[0].grip),mark(toys[0].grip,0,-1.43)];
    },
    cheekHint:()=>goal?undefined:[mark(plateTop,-.77,.51,4.35),mark(plateTop,.77,.51,4.35)],
    down(p){
      duet=rounds=0;
      if(pose){
        pose=0;wave(0,8.24);
      }
      const index=toys.findIndex(c=>!c.held&&p.key===c.grip.userData.pick);
      const sweet=fruit.findIndex(b=>!b.held&&p.key===b.grip.userData.pick);
      const c=toys[index];
      const hand:Grip={x:p.x,y:p.y,time:0,rise:p.key==='badge0'?0:-1,hold:0,startX:c?.offset??0,startY:c?.lift??0,index,sweet,
        grouped:false,vx:0,vy:0};
      hands.set(p.id,hand);
      if(hands.size===2){
        for(const h of hands.values())h.grouped=true;
        span=touchDistance();paired=false;stretch();
      }
      next++;
      ripple(c?.x??p.x);
      if(c){
        c.held=true;c.vx=c.vy=c.energy=0;
        c.press=c.lift>.3?0:.44;
        c.toy.squash(.42);
        if(c.lift<.3)pass(index,.794);
        else audio.material('plush',.61);
      }else if(sweet>=0){
        const b=fruit[sweet];
        b.under=.84;b.held=true;
        first=sweet;spin=0;
        audio.material('water',.74);
      }else if(goal&&abs(p.x)<.79&&hands.size===1){
        shape(false);hand.grouped=true;
      }else{
        const badge=toys.findIndex(c=>c.pad.userData.pick===p.key);
        launch(badge>=0?badge:p.x< -1.3?1:p.x>1.3?2:0,.97);
      }
    },
    move(p){
      const h=hands.get(p.id);if(!h)return;
      const dx=p.x-h.x,dy=p.y-h.y;
      const dt=clamp(p.age-h.time,.012,.113);
      h.vx=clamp(dx/dt,-9,9);h.vy=clamp(dy/dt,-9,9);
      h.x=p.x;h.y=p.y;h.time=p.age;
      if(hands.size===2){stretch();return;}
      if(h.grouped)return;
      const c=toys[h.index];
      if(c){
        c.offset=clamp(h.startX+p.dx,-3.39-c.x,3.39-c.x);
        c.lift=clamp(h.startY+p.dy,0,h.index?2.51:1.8);
        c.press=clamp(.44-.79*(p.dy+h.startY),-.23,.93);
      }else if(abs(p.dx)>1.97&&abs(p.dx)>abs(p.dy)*1.25){
        shape(!goal);h.grouped=true;
      }else if(h.rise>=0)h.rise=unit(p.dy*.81);
      if(age>.059&&Math.hypot(dx,dy)>.027)ripple(p.x);
    },
    up(p,cancelled){
      const h=hands.get(p.id);if(!h)return;
      hands.delete(p.id);
      if(h.sweet>=0)fruit[h.sweet].held=false;
      if(hands.size<2){
        if(!cancelled&&squeeze>.67&&!goal)launch(0,1);
        squeeze=0;
      }
      const c=toys[h.index];if(!c)return;
      c.held=false;
      const push=unit(c.press+.21);
      c.press=0;
      if(cancelled||h.grouped&&paired){
        c.lift=c.offset=0;
        return;
      }
      if(!h.grouped&&!goal&&!reducedMotion()&&push>.93)duet=h.index||1;
      c.vx=p.age-h.time<.114?h.vx:0;
      const flick=p.age-h.time<.114?abs(h.vy)/9:0;
      // Only a child's own big spring or toss sends a bubble to the
      // snow globe. A rally or the idle demonstration never posts one.
      if(!h.grouped && (push>.93 || p.dy>1.12)){
        remember('snowGuest',c.id);
        ctx.invite?.(32);
      }
      launch(h.index,max(.61,push,flick));
    },
    tick(t,dt){
      const still=reducedMotion(),ease=still?1:1-Math.exp(-dt*13);
      age+=dt;spin+=dt;click=max(0,click-dt);
      if(impact){
        impact=max(0,impact-dt);
        dent=(still?.24:.68*sin(PI*impact/.45))*weight;
        if(!impact){
          dent=0;wave(landingX(),12*weight);
          launch(1,weight);sound(weight);
        }
      }
      if(still)duet=0;
      if(age>.72&&age-dt<=.72)s.style('land-wobble',false);
      if(!still&&age<2.36)spring(dt);
      else if(dirty){height.fill(0);speed.fill(0);}
      if(hands.size===1)for(const hand of hands.values()){
        if(hand.rise<0||hand.grouped)continue;
        hand.hold+=dt;
        squeeze=max(hand.rise,unit((hand.hold-.25)*1.56));
      }
      split+=(goal-split)*ease;hill+=(squeeze-hill)*ease;
      if(abs(goal-split)<.001)split=goal;
      if(abs(squeeze-hill)<.001)hill=squeeze;
      for(const [i,c] of toys.entries()){
        c.x=mix(c.home,i===0?1.196:i===1?-2.24:3.26,split);
        c.flash=max(0,c.flash-dt*2.3);
        if(c.held){
          if(c.press>0&&(!paired||hands.size===1)){
            const old=c.press;
            c.press=min(.89,c.press+dt*.76);
            if(old<.73&&c.press>=.73)pass(i,1);
          }
        }else if(still){
          c.lift=c.offset=c.vx=c.vy=c.energy=0;
        }else{
          if(c.lift||c.vy||c.energy){
            c.vy-=dt*18;
            c.lift+=dt*c.vy;
            if(c.lift<=0){
              c.lift=c.vy=0;
              const energy=c.energy;
              c.energy=0;
              c.toy.squash(.49*energy);
              // Keep the rally going, letting the surface and droplets
              // settle after a long idle spell. A touch wakes them up.
              if(rounds<16)wave(c.x,-11*energy);
              if(energy>.53&&rounds<16){
                splashes[i].power=energy;
                splashes[i].age=0;
              }
              if(energy>.32&&rounds<7)sound(.88*energy);
              pass(i,energy*.805);
            }
          }
          c.vx-=(48*c.offset+10*c.vx)*dt;
          c.offset=clamp(c.offset+dt*c.vx,-3.51-c.x,3.51-c.x);
        }
      }
      drops(dt,still);
      if(!pose&&!goal&&!hands.size&&toys.every(c=>c.lit)){
        pose=.001;duet=0;
        ctx.sound('giggle');
        for(const [i,c] of toys.entries()){launch(i,1);c.lit=false;}
      }
      if(pose){
        pose=min(1,pose+dt*(still?1.8:.515));
        if(pose===1){pose=0;spin=0;wave(0,-12);sound(.96);}
      }
      const tip=still?0:unit((.5-abs(pose-.5))/.34);
      const blend=tip*tip*(3-2*tip);
      pivot.rotation.z=!still&&pose>.5?TAU-PI*blend:PI*blend;
      pivot.rotation.x=-.43*blend;
      pivot.scale.setScalar(1-.273*sin(PI*blend)**2-.139*blend);
      const active=(!still&&age<2.39)||!!impact||hands.size>0||split!==goal||hill!==squeeze;
      // Leave the instanced icing on the GPU once the last cherry floats up.
      const ice=active||dirty||spin<1.36||fruit.some(b=>b.under>0);
      if(active||dirty){
        dirty=active;
        ctx.sky(tint.copy(strawberry).lerp(grape,still?split*.6:unit(abs(sample(0,0))*.76+split*.6)).getHex());
        for(const draw of moulds)draw(split,sample);
      }
      const lastStar=!still&&!goal&&!pose&&Number(toys[0].lit)+Number(toys[1].lit)+Number(toys[2].lit)===2;
      if(ice)fruit.forEach((b,i)=>{
        const {mount,x,z,dx,dz}=b;
        const px=mix(x,dx,split),pz=mix(z,dz,split);
        const d=sample(px,pz);
        const gap=abs(first-i),distance=min(gap,fruit.length-gap);
        const u=unit((spin-.065*distance)/.56);
        const hop=still||!distance?0:sin(u*PI);
        if(!b.held)b.under=max(0,b.under-dt*.91);
        const sink=still?b.under*.26:.71*b.under**2;
        mount.position.set(px,base+d+hop*.689-sink,pz);
        mount.rotation.z=-d*.58+(i%2?1:-1)*hop*.51;
        mount.updateMatrix();
        b.decoration.setMatrixAt(b.slot,mount.matrix);
      });
      if(ice)for(const mesh of icing)mesh.instanceMatrix.needsUpdate=true;
      for(const [i,c] of toys.entries()){
        const {podium,x}=c;
        const d=sample(x,.18);
        const squeeze=clamp(-d*(1-unit(c.lift*1.9))+(c.held ? .093 : 0),-.41,1);
        const stretch=still?0:c.held ? .13*unit(c.lift) : .016*abs(c.vy);
        podium.position.set(x+c.offset,base+max(d,d*(1-unit(c.lift*2))+c.lift),.18);
        podium.scale.set(1+squeeze*.214-stretch,1-squeeze*.32+stretch,1+squeeze*.133).multiplyScalar(i===1?1:1-.076*split);
        podium.rotation.z=squeeze*.14+(still?0:.021*sin(t*2+x))-c.offset*.157;
        c.shadow.position.set(x,base+d+.033,.18);
        c.shadow.scale.setScalar(2.45/(1+c.lift));
        c.badge.visible=split<.11;
        c.badge.position.y=.324+d*.24;
        c.glow.material=c.lit||pose?bright:pale;
        const blink=lastStar&&!c.lit?.114*max(0,sin(t*4.27)):0;
        c.glow.scale.setScalar(.439+c.flash*.097+blink);
        if(i===0){
          const rig=c.toy.bear!;
          const up=min(1,c.lift+blend+.16*hill);
          rig.left.rotation.z=-.6-1.69*up;
          rig.right.rotation.z=.6+1.69*up;
        }
      }
    },
  };
}
