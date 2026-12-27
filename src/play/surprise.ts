import * as T from 'three';
import { audio } from '../core/audio';
import { paint } from './paint';
import { P, geo, part, plastic, felt, confetti, heartGeo, reducedMotion, ease } from '../world/kit';
import { Scene, clamp, TAU, mix, shade, studs, cord, at as v } from './land-kit';
import { detail } from './network-finish';
import { at, orb, disc, ring, star, box, face } from './network-kit';
import type { Activity, PlayContext, Touch } from './types';
import { cheese, inside } from './secret';
import { garden, treasure } from './visitors';

const {sin,cos,PI,abs,max,min} = Math;
const candy = [0xfb2359,0xff9e11,0x18c983,0x207afb,0x853fdb,0xff699c];

export function surprise(ctx:PlayContext):Activity {
  const s = new Scene(ctx);
  const make = ({9:squish,11:paint,13:clouds,14:hands,15:zip,17:red,18:gifts,19:inside,21:garden,23:treasure,24:cheese})[ctx.id]!;
  return s.finish(make(s));
}

function buzzer(s: Scene, p:T.Group, key:string) {
  const g=at(p,0,0,0,key);
  disc(g,0x152158,0,.075,0,.674,.14,.64);
  ring(g,0x1677cf,0,.094,0,.658,.039).rotation.x=PI/2;
  ring(g,P.sun,0,.164,0,.605,.061).rotation.x=PI/2;
  ring(g,P.cream,0,.184,0,.541,.072).rotation.x=PI/2;
  disc(g,P.ink,0,.177,0,.53,.094);
  studs(s,g,P.cream,24,i=>[.667*sin(i*TAU/24),.058,.667*cos(i*TAU/24),.018]);
  const cap=at(g,0,.18);
  disc(cap,0xc81738,0,.121,0,.45,.25);
  ring(cap,0xff3654,0,.224,0,.437,.037).rotation.x=PI/2;
  orb(cap,P.red,0,.248,0,.456,.165,.456);
  const mark=star(cap,0,.407,0,.319,P.white);
  mark.scale.z=.045;
  mark.rotation.x=-PI/2;
  return cap;
}

// Squash along the contact normal. The plush, rubber, balloon and hard button have
// separate dampers. A quick poke also leaves an impulse after the finger lifts.
function squish(s:Scene):Activity {
  const root=s.root;
  const items=[at(root,-2.7,.024,.05),at(root,0,.024,-.52),at(root,2.84,.72,.1),at(root,0,0,2.51)];
  s.toy(11,2.25,0,0,0,items[0]).root.userData.pick='0';
  s.toy(1,2.56,0,0,0,items[1]).root.userData.pick='1';
  orb(items[2],0xee2860,0,1.65,0,1.18,1.41,1.14);
  face(items[2],1.69,1.08,1.21);
  orb(items[2],P.white,-.56,2.42,.784,.16,.3,.094).rotation.z=-.46;
  items[2].add(part(geo.cone(.27,.43),plastic(P.red),0,.1));
  cord(root,P.cream,.033,[v(2.84,.75,.1),v(2.68,.43,.1),v(2.87,.19,.1)]);
  orb(root,P.sky,2.87,.137,.1,.45,.147,.45);
  ring(root,P.cream,2.87,.14,.1,.39,.049).rotation.x=PI/2;
  for(const item of items) shade(root,1.29,item.position.x,.018,item.position.z);
  const cap=buzzer(s,items[3],'3');
  items[3].scale.setScalar(1.62);
  const springs=items.map((g,i)=>{
    g.userData.pick=String(i);
    return {g,value:0,speed:0,hold:new Set<number>(),press:0};
  });
  const fingers=new Map<number,number>();
  function poke(p:Touch,first=false) {
    const i=first && /^[0-3]$/.test(p.key)?+p.key:p.x<-1.6?0:p.x>1.57?2:p.y<.66?3:1;
    if (fingers.get(p.id)===i) return;
    for (const a of springs) a.hold.delete(p.id);
    fingers.set(p.id,i); springs[i].hold.add(p.id);
    springs[i].speed=7.6;
    springs[i].press=.211;
    if(i===0)s.ctx.sound('duck');
    if(i===1)s.ctx.sound('giggle');
    if(i===2)audio.chime('boing');
    if(i===3) {
      audio.percussion();
      for(const a of springs.slice(0,3))if(!a.hold.size){a.speed=4.57;a.press=.135;}
    }
  }
  return {
    down:p=>poke(p,true),move:p=>{if(Math.hypot(p.dx,p.dy)>.232)poke(p);},
    up(p){for(const a of springs)a.hold.delete(p.id); fingers.delete(p.id);},
    tick(t,dt) {
      springs.forEach((a,i)=>{
        a.press=max(0,a.press-dt);
        const target=a.hold.size?.5:a.press*.519;
        const k=[172,104,208,364][i];
        for(let j=0;j<3;j++) {
          a.speed+=((target-a.value)*k-a.speed*[9,13,6,21][i])*dt/3;
          a.value=clamp(a.value+a.speed*dt/3,-.22,.58);
        }
        const v=reducedMotion()?(a.hold.size||a.press?.198:0):a.value;
        if(i===3) cap.position.y=.18-.39*v;
        else a.g.scale.set(1+.4*v,1-v,1+.4*v);
      });
      items[2].rotation.z=.07*sin(3*t);
    },
    hint:()=>[{x:-2.7,y:1.3}],
  };
}

function cloud(g:T.Group,x:number,y:number,z:number,r:number) {
  const p=at(g,x,y,z); p.scale.setScalar(r);
  detail(p,'pull-cloud',tuft=>{
    for(const dir of [-1,1])orb(tuft,P.white,.79*dir,0,0,.74,.63,.67);
    orb(tuft,P.white,0,.34,0,.85,.88,.75);
  },'plush');
  face(p,.19,.71,.84); return p;
}

function clouds(s:Scene):Activity {
  const g=s.root;
  const cords=candy.slice(0,4).map((c,i)=>{
    const x=(i-1.5)*2.14;
    const top=cloud(g,x,5.06+.27*(i%2),0,.735); top.userData.pick=String(i);
    const handle=at(g,x,2.41,.14,String(i));
    detail(handle,'cloud-pull'+i,h=>{
      ring(h,c,0,0,0,.53,.143);
      disc(h,P.cream,0,0,0,.421,.092).rotation.x=PI/2;
      ring(h,P.sun,0,0,.052,.383,.036);
      if(i===0) {
        orb(h,P.blue,0,-.068,.107,.184,.178,.075);
        h.add(part(geo.cone(.18,.345),plastic(P.blue),0,.079,.109));
      }else if(i===1){
        for(const [j,col] of [P.red,P.sun,P.leaf].entries()) {
          h.add(part(new T.TorusGeometry(.291-j*.078,.045,6,16,PI),plastic(col),0,-.121,.087));
        }
      }else if(i===2){
        orb(h,0xffb300,0,-.067,.114,.259,.147,.093);
        orb(h,P.sun,-.119,.091,.145,.146);
        orb(h,P.ink,-.15,.124,.276,.033);
        orb(h,P.peach,-.263,.062,.159,.091,.042,.091);
      }else{
        orb(h,c,0,.064,.103,.154,.19,.072);
        for(let j=0;j<5;j++)orb(h,candy[j],j*.087-.174,-.136+.009*j,.135,.053,.071,.06);
      }
      disc(h,P.sun,0,.677,0,.16,.211,.19);
      ring(h,P.cream,0,.694,0,.159,.037).rotation.x=PI/2;
    });
    const line=disc(g,c,x,4,.152,.058,1);
    return {top,handle,line,x,dy:0,v:0,level:0,until:0};
  });
  const drops=s.batch(48,geo.ball(8),plastic(0x0e99fa));
  const ripples=s.batch(48,geo.ring(.201,.028,16),plastic(0xdefbff));
  const m=new T.Matrix4(),spot=new T.Object3D();
  spot.rotation.x=-PI/2;
  const arcs=Array.from({length:6},(_,i)=>{
    const arc=part(new T.TorusGeometry(3.81-i*.244,.136,12,50,PI),plastic([P.red,P.peach,P.sun,P.leaf,P.blue,P.plum][i]),0,.045,-1.31);
    arc.castShadow=false; g.add(arc); return arc;
  });
  // Water and sunshine together make a pair of flowers grow.
  const sprouts=[-1,1].map(d=>{
    const sprout=at(g,d*3.19,.03,.22);
    detail(sprout,'rain-flower'+d,flower=>{
      disc(flower,0x06996d,0,.476,0,.067,.94);
      for(const side of [-1,1]) orb(flower,0x60c82b,.159*side,.374,0,.272,.122,.087).rotation.z=.528*side;
      for(let i=0;i<6;i++) {
        const a=i*TAU/6;
        orb(flower,d<0?P.pink:P.cream,.305*sin(a),1.04+.305*cos(a),0,.197,.208,.158);
      }
      orb(flower,P.sun,0,1.04,.122,.295,.295,.162);
    });
    face(sprout,1.049,.278,.275);return sprout;
  });
  const ducks=Array.from({length:5},()=>{
    const toy=s.toy(11,1.22);
    toy.root.traverse(m=>{m.castShadow=false;});
    return {toy,shadow:shade(g,.61,0,.022,1.53),hop:0};
  });
  // Five brightly coloured toe pockets make the silly sock ticklish.
  const foot=at(g,0,7,1.18,'tickle');
  detail(foot,'toe-sock',sock=>{
    disc(sock,0x1886f7,.12,1.19,-.127,.76,2.24,.832);
    disc(sock,0x1b58d1,.12,2.03,-.127,.85,.844);
    for (const y of [1.2,1.42,1.78,2.07]) ring(sock,P.cream,.12,y,-.127,y<1.6?.782:.84,.058).rotation.x=PI/2;
    ring(sock,P.sun,.12,2.36,-.127,.851,.133).rotation.x=PI/2;
    for(const d of [-1,0,1])orb(sock,P.white,.12+d*.571,2.486-.049*d*d,-.119,.52,.377,.69);
    orb(sock,0x0575ec,0,.21,0,1.28,1.39,.754);
    orb(sock,0x21b6ef,0,-.425,.151,1.457,.914,.716);
    orb(sock,0x52ddfa,0,-.129,.391,1.26,.963,.553);
  },'plush');
  face(foot,-.052,.934,1.24);
  const toes=candy.slice(0,5).map((c,i)=>orb(foot,c,(i-2)*.524,-.936,.737,.358-.024*i,.503-.038*i,.392));
  let active=-1,elapsed=0,kick=0,flow=0,grow=0;
  const held=new Map<number,{cord:number;dx:number;dy:number}>();
  function release(i:number) {
    const c=cords[i];
    active=i; c.until=elapsed+4.48;
    c.v=-5.4;
    if(i===2)s.ctx.sound('duck'); else audio.chime((['shake','open','yay','bonk'] as const)[i]);
  }
  return {
    down(p){
      if(p.key==='tickle'){
        kick=1; s.ctx.sound('giggle'); cords[3].until=elapsed+3; return;
      }
      if(p.key.startsWith('toy')) {
        const duck=ducks[+p.key.slice(3)];
        if(duck){duck.hop=1;duck.toy.squash(.79);s.ctx.sound('duck');cords[2].until=elapsed+4.2;}
        return;
      }
      const i=/^[0-3]$/.test(p.key)?+p.key:clamp(Math.floor(p.x/2.14+2),0,3);
      held.set(p.id,{cord:i,dx:0,dy:.471});
      cords[i].v=4.9;
    },
    move(p){
      const h=held.get(p.id);
      if(!h)return;
      h.dx=clamp(p.dx,-.448,.448);h.dy=clamp(.26-p.dy,.104,1.79);
    },
    up(p,cancel){
      const h=held.get(p.id);
      held.delete(p.id);
      if(h&&!cancel)release(h.cord);
    },
    tick(t,dt){
      const still=reducedMotion();
      elapsed+=dt;
      kick=max(0,kick-1.69*dt);
      cords.forEach((c,i)=>{
        const {top,handle,line,x}=c;
        let pull=0,sway=0;
        for(const h of held.values())if(h.cord===i && h.dy>=pull){pull=h.dy;sway=h.dx;}
        if(still){c.dy=pull;c.v=0;}
        else for(let n=0;n<4;n++){
          c.v+=((pull-c.dy)*(pull?529:226)-c.v*(pull?39:11))*dt/4;
          c.dy=clamp(c.dy+c.v*dt/4,-.447,1.8);
        }
        const target=elapsed<c.until?1:0;
        c.level=still?target:clamp(c.level+(target?dt*1.94:-dt*1.68),0,1);
        const k=still?0:sin(PI*c.level);
        const rest=2.61+(still?0:.123*sin(t*2.44+i));
        handle.position.x=mix(handle.position.x,x+sway+(still?0:.112*sin(t*2+i)),still?1:1-Math.exp(-24*dt));
        handle.position.y=rest-c.dy;
        handle.scale.setScalar(1+.098*k-.052*pull);
        top.position.y=5.06+.196*(i%2)-c.dy*.183;
        top.scale.set(.704+.059*k,.735-.063*k+.074*c.dy,.735);
        const dx=handle.position.x-x,dy=top.position.y-handle.position.y;
        const a=handle.rotation.z=line.rotation.z=Math.atan2(dx,dy);
        line.position.set(x+dx/2,top.position.y-dy/2,.139);
        line.scale.y=Math.hypot(dx,dy);
        // The cord terminates in the gold ferrule, even on a diagonal pull.
        const inset=.706*handle.scale.y;
        line.position.x-=sin(a)*inset/2;line.position.y+=cos(a)*inset/2;
        line.scale.y-=inset;
      });
      const rain=cords[0].level;
      drops.visible=rain>0;
      let nr=0,nd=0;
      if(rain>0) {
        for(let i=0;i<48;i++){
          const x=(i*3.779)%7.93-3.965, z=-.373+.473*sin(1.63*i);
          const f=(t*.978+i*.4053+.26*sin(i*19.77))%1;
          if(f<.78){
            const size=rain*(i%3?.79:1);
            drops.setMatrixAt(nd++,m.makeScale(.078*size,.187*size,.078*size).setPosition(x,4.68-4.55*(f/.78)**2,z));
          }else{
            const k=(f-.78)/.22;
            spot.position.set(x,.044,z);spot.scale.setScalar(rain*sin(PI*k));
            spot.updateMatrix();ripples.setMatrixAt(nr++,spot.matrix);
          }
        }
        drops.instanceMatrix.needsUpdate=ripples.instanceMatrix.needsUpdate=true;
      }
      drops.count=nd; ripples.count=nr; ripples.visible=nr>0;
      const bow=cords[1].level;
      arcs.forEach((arc,i)=>{
        const k=clamp((bow-i*.072)*1.563,0,1);
        arc.visible=k>0;arc.scale.y=still?1:max(.002,ease.back(k));
      });
      const blooming=min(rain,bow);
      grow=still?blooming:clamp(grow+(blooming>.58?dt*1.894:-dt*1.2),0,1);
      sprouts.forEach((sprout,i)=>{
        sprout.visible=grow>0;
        sprout.scale.setScalar(ease.back(grow));
        sprout.rotation.z=.129*sin(3*t+i);
      });
      const parade=cords[2].level;
      if(parade)flow+=dt*2.67;
      ducks.forEach((duck,i)=>{
        const d=duck.toy.root;
        const x=still?(i-2)*1.698:(flow+i*1.978)%9.89-4.945;
        const k=parade*clamp((4.772-abs(x))*1.79,0,1);
        d.visible=duck.shadow.visible=k>0;
        if(!d.visible)return;
        duck.hop=max(0,duck.hop-dt*1.52);
        const hop=still?0:sin(duck.hop*PI);
        d.position.set(x,.061+(still?0:.237*abs(sin(t*6+i)))+hop*1.11,1.53);
        duck.shadow.position.x=x;
        duck.shadow.scale.setScalar(k*1.4/(1+d.position.y));
        d.scale.setScalar(max(.01,1.219*k));
        d.rotation.set(0,.54-.29*hop,-.171*hop);
      });
      const sock=cords[3].level;
      foot.visible=sock>0;
      foot.position.set(sin(t*3)*.189,2.1+.98*parade+(still?0:5.18*(1-ease.back(sock))+.38*kick),.972);
      foot.rotation.z=.116*sin(t*2.92)+.149*kick*sin(t*19);
      toes.forEach((toe,i)=>{
        toe.position.y=-1.12+.068*i+(still?0:(.082+.161*kick)*sin(t*10+i*1.39));
      });
    },
    hint:()=>{
      const p=cords[(active+1)%4].handle.position;
      return [p,{x:p.x,y:.84,z:p.z}];
    },
  };
}

function hands(s:Scene):Activity {
  const g=s.root,bear=s.toy(1,3.04,0,.041,-.48),rig=bear.bear!;
  shade(g,2,0,.022,-.48);
  const high=1.48, edge=2.78;
  const chain=Array.from({length:7},(_,i)=>{
    const side=i===0?-1:i===6?1:0;
    const x=side?side*edge:(i-3)*.693;
    const h=at(g,x,high,1.31,side?side<0?'left':'right':'bead'+i);
    if(side) {
      ring(h,side<0?P.red:P.blue,0,0,0,.54,.16);
      disc(h,P.cream,0,0,0,.416,.112).rotation.x=PI/2;
      star(h,0,0,.095,.546);
      studs(s,h,P.cream,12,j=>[.54*sin(j*TAU/12),.54*cos(j*TAU/12),.15,.045]);
      box(h,P.sun,-side*.706,0,0,.239,.392,.323,.094);
    } else if(i===3) {
      h.add(part(heartGeo(),plastic(0xff1756),0,0,0,.849,.849,1.63));
      face(h,.053,.211,.456);
    } else {
      const color=[P.peach,P.sun,0,0x13cb96,0x8142ee][i-1];
      orb(h,color,0,0,0,.266,.318,.318);
      ring(h,P.cream,0,0,0,.303,.022).rotation.y=PI/2;
    }
    return {h,p:h.position,side,r:side?.714:i===3?.45:.289,held:false,aim:new T.Vector2(),v:new T.Vector2()};
  });
  const elastic=chain.slice(1).map(()=>{
    const band=at(g,0,0,1.254);
    disc(band,0xff4577,0,0,0,.103,1).rotation.z=PI/2;
    disc(band,0xffe5c4,0,.024,.087,.029,1).rotation.z=PI/2;
    return band;
  });
  const hearts=[-1,1].map(d=>part(heartGeo(),plastic(d<0?P.pink:0xff174b),d*2,3,0));
  g.add(...hearts);
  const fingers=new Map<number,typeof chain[number]>();
  let bouncy=0,pats=0,last=-1,elapsed=0,laugh=0;
  const pluck=(p:Touch)=>{
    const a=fingers.get(p.id);
    if(!a)return;
    a.aim.set(clamp(p.x,-3.58,3.58),clamp(p.y+.31,a.side?.73:.41,4.77));
    if(a.side && a.aim.x*a.side<.782)a.aim.x=.782*a.side;
  };
  function giggle(){
    if(elapsed-last<.38)return;
    last=elapsed; laugh=1;
    s.ctx.sound('giggle'); bear.squash(.59);
  }
  // The beads have fixed radii. Springs between their centres carry the pull
  // around corners. A short pluck sends a travelling wave along the elastic.
  function step(dt:number) {
    for(const a of chain) {
      if(a.held) {
        a.p.x=mix(a.p.x,a.aim.x,1-Math.exp(-dt*36));
        a.p.y=mix(a.p.y,a.aim.y,1-Math.exp(-dt*36));
        a.v.set(0,0);
      } else if(a.side) {
        a.v.x+=dt*((a.side*edge-a.p.x)*182-14*a.v.x);
        a.v.y+=dt*((high-a.p.y)*182-14*a.v.y);
      } else {
        a.v.multiplyScalar(Math.exp(-dt*6.4));
        a.v.y-=dt*16;
      }
    }
    for(let i=0;i<6;i++) {
      const a=chain[i],b=chain[i+1],dx=b.p.x-a.p.x,dy=b.p.y-a.p.y;
      const length=Math.hypot(dx,dy);
      if(length<.001)continue;
      const rest=a.side||b.side?.946:i===2||i===3?.603:.477;
      const f=clamp(397*(length-rest),-256,740)*dt/length;
      if(!a.side && !a.held){a.v.x+=dx*f;a.v.y+=dy*f;}
      if(!b.side && !b.held){b.v.x-=dx*f;b.v.y-=dy*f;}
    }
    for(const a of chain) if(!a.held) {
      a.p.x=clamp(a.p.x+dt*a.v.x,-3.63,3.63);
      a.p.y=clamp(a.p.y+dt*a.v.y,a.side?.73:.42,4.95);
    }
    // The two ends of a folded string can touch. Keep the beads from passing
    // through each other even when the handles are pinched together.
    for(let i=0;i<6;i++)for(let j=i+1;j<7;j++) {
      const a=chain[i],b=chain[j],lockA=a.side||a.held,lockB=b.side||b.held;
      if(lockA && lockB)continue;
      const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,length=Math.hypot(dx,dy);
      if(length>=a.r+b.r || length<.001)continue;
      const nx=dx/length,ny=dy/length,m=lockA||lockB?1:.5;
      const gap=m*(a.r+b.r-length),v=m*max(0,(a.v.x-b.v.x)*nx+(a.v.y-b.v.y)*ny);
      if(!lockA){a.p.x-=nx*gap;a.p.y=max(.42,a.p.y-ny*gap);a.v.x-=nx*v;a.v.y-=ny*v;}
      if(!lockB){b.p.x+=nx*gap;b.p.y=max(.42,b.p.y+ny*gap);b.v.x+=nx*v;b.v.y+=ny*v;}
    }
  }
  return {
    down(p) {
      const i=p.key==='left'?0:p.key==='right'?6:p.key.startsWith('bead')?+p.key.slice(-1)
        :abs(p.x)<1.67?3:p.x<0?0:6;
      const a=chain[i];
      if(!a.held && p.key!=='toy0'){
        fingers.set(p.id,a); a.held=true; pluck(p);
      }
      if(!a.side || fingers.size>=2)giggle();
      else audio.chime('tap');
      if(++pats%4===0 || p.count>=4){bouncy=1;audio.chime('boing');}
    },
    move:pluck,
    up(p,cancel) {
      const a=fingers.get(p.id);
      if(!a)return;
      a.held=false; fingers.delete(p.id);
      if(!cancel) {
        a.v.y+=a.p.y>2.3?-7:7;
        if(a.side || abs(p.dy)>.48)audio.chime('boing');
        if(abs(p.dy)>1.45 || abs(p.dx)>1.89)giggle();
      }
    },
    tick(t,dt){
      const still=reducedMotion();
      elapsed+=dt; bouncy=max(0,bouncy-dt*.83);laugh=max(0,laugh-dt*1.14);
      if(still) {
        // Lay out the cord directly between each pair of held beads.
        let prev=0;
        for(const [i,a] of chain.entries()) {
          a.v.set(0,0);
          if(!a.held && !a.side)continue;
          a.p.x=a.held?a.aim.x:a.side*edge; a.p.y=a.held?a.aim.y:high;
          for(let j=prev+1;j<i;j++)chain[j].p.lerpVectors(chain[prev].p,a.p,(j-prev)/(i-prev));
          prev=i;
        }
      } else for(let j=0;j<7;j++)step(dt/7);
      const jump=still?0:abs(sin(bouncy*TAU))*bouncy;
      bear.root.position.y=.041+.94*jump;
      rig.head.rotation.z=.119*sin(t*20)*laugh+.077*(chain[0].p.y-chain[6].p.y);
      rig.head.rotation.y=.167*chain[3].p.x;
      const both=chain[0].held && chain[6].held;
      for(const [i,arm] of [rig.left,rig.right].entries()){
        const h=chain[i*6];
        if(h.held || laugh>0) arm.rotation.z=h.side*(1.51+.27*(h.p.y-high)+laugh*.46*sin(t*13));
        else if(!i) arm.rotation.z=-.6;
        const heart=hearts[i], k=both?1:laugh;
        heart.visible=k>0;
        heart.position.set(h.side*(2.07+.14*sin(t*5)),3.64+(still?0:1-k),.24);
        heart.scale.setScalar(still?.671:min(.753,2*k));
      }
      elastic.forEach((band,i)=>{
        const a=chain[i].p,b=chain[i+1].p;
        band.position.x=(a.x+b.x)/2;band.position.y=(a.y+b.y)/2;
        band.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);
        band.scale.x=max(.002,a.distanceTo(b));
        band.scale.y=clamp(1.19-.168*band.scale.x,.51,1);
        if(!i)chain[0].h.rotation.z=band.rotation.z;
        if(i===5)chain[6].h.rotation.z=band.rotation.z;
      });
      for(let i=1;i<=5;i++) {
        const a=chain[i-1].p,b=chain[i+1].p;
        chain[i].h.rotation.z=clamp(Math.atan2(b.y-a.y,b.x-a.x),-1.37,1.37)*(i===3?.29:1);
      }
    },
    hint:()=>[chain[0].p,{x:-3.52,y:3.8,z:1.31}],
  };
}

// Two flexible fabric panels meet along the line of teeth. Only the vertices
// behind the slider part, with a curved lip that follows the pull tab.
function zip(s:Scene):Activity {
  const g=s.root, width=7.35;
  box(g,0x3034af,0,2.53,-1.17,7.96,5.02,.78,.38);
  box(g,0x232975,0,2.53,-.74,7.45,4.56,.34,.16);
  cord(g,0xffb214,.142,[v(-1.25,4.76),v(-1.04,5.56),v(0,5.749),v(1.04,5.56),v(1.25,4.76)],28);
  for(const d of [-1,1])box(g,P.ink,1.208*d,5.039,0,.46,.236,.43,.115);
  studs(s,g,P.cream,58,i=>[(i%29-14)*.241,2.51+(i<29?-2.319:2.319),1.347,.072,.021,.022]);
  const show=at(g);
  const troupe=[-1,0,1].map(d=>{
    const x=d*2.117,y=d?1.404:1.02;
    const toy=s.toy(d?11:1,d?1.56:1.92,x,y,d?0:-.176,show);
    const stand=at(show,x,y);
    detail(stand,'zip-stage',b=>{
      box(b,0x087bc7,0,-.372,0,1.827,.69,1.38,.18);
      box(b,P.sun,0,-.113,0,1.881,.201,1.44,.1);
      for(let j=-2;j<=2;j++)orb(b,P.cream,j*.281,-.374,.695,.047);
    });
    shade(stand,.948,0,.009,0);
    const heart=part(heartGeo(),plastic(d?P.pink:P.red),x,3.6,.503,.43);
    show.add(heart);
    return {toy,heart,y,bounce:0};
  });
  const tab=at(g,-3.55,2.51,1.52,'pull');
  box(tab,0xffb015,0,0,0,.87,.89,.39,.17);
  ring(tab,0xbf6400,0,-.04,.217,.271,.054);
  orb(tab,P.cream,0,-.04,.235,.231);
  const pull=at(tab,0,0,.34);
  box(pull,P.sun,0,-.48,0,.36,.99,.19,.09);
  const loop=ring(pull,P.sun,0,-1.1,0,.5,.193);
  studs(s,pull,P.cream,12,i=>[.5*cos(TAU*i/12),-1.1+.5*sin(TAU*i/12),.174,.044]);
  const cloth=[-1,1].map(dir=>{
    const sheet = new T.PlaneGeometry(width,2.21,64,8);
    const mesh=part(sheet,felt(dir===1?0x127ff0:0x00c9b1),0,2.51,1.04);
    const pos=sheet.getAttribute('position');
    g.add(mesh);
    const teeth=s.batch(27,geo.box(.165,.279,.15,.042),plastic(P.cream));
    const badges=Array.from({length:7},(_,i)=>star(g,i-3,2.51+dir*1.42,1.08,.49,i%2?P.cream:P.sun));
    const stitches=s.batch(39,geo.ball(8),plastic(P.cream));
    const tape=s.batch(64,new T.BoxGeometry(1,1,1),felt(0x172c69));
    return {dir,pos,teeth,sheet,badges,stitches,tape};
  });
  for(const d of [-1,1]){
    box(g,P.red,d*3.75,2.5,.49,.44,4.76,1.62,.21);
    box(g,P.red,0,2.5+d*2.31,.48,7.74,.46,1.74,.22);
    for(const side of [-1,1])orb(g,P.sun,d*3.67,2.5+side*2.27,1.26,.21);
  }
  let fraction=0,target=0,start=0,ticks=-1,prev=-1,finger:number|undefined;
  const gap=(x:number)=>1.77*ease.inOut(clamp((tab.position.x+.202-x)*.741,0,1));
  const picks=[tab,...troupe.map(a=>a.toy.root)];
  const pin=new T.Object3D();
  function sew() {
    tab.position.x=mix(-3.48,3.48,fraction);
    show.visible=fraction>.01;
    for(const {dir,pos,teeth,sheet,badges,stitches,tape} of cloth) {
      for (let i=0;i<pos.count;i++) {
        const x=pos.getX(i), v=1-Math.floor(i/65)/8, edge=dir===1?v:1-v;
        const drape=gap(x);
        pos.setY(i,dir*mix(.059+drape,2.28,edge));
        pos.setZ(i,(.044+.032*sin(x*9.33))*sin(edge*PI)*drape);
      }
      pos.needsUpdate=true; sheet.computeVertexNormals();
      for(const row of [stitches,tape]){
        const dx=width/row.count, line=row===stitches;
        // Feed the two offset rows from the still-fastened end. Even on the
        // steep curve into the slider, the pitch is measured along the tape.
        let distance=0,next=.18-dir*.086,n=0;
        for(let i=row.count-1;i>=0;i--){
          const x=dx*(i+.5)-width/2, left=gap(x-dx/2), right=gap(x+dx/2);
          const length=Math.hypot(right-left,dx);
          pin.position.set(x,2.51+dir*((left+right)/2+(line?.283:.121)),line?1.163:1.092);
          pin.rotation.z=Math.atan2(dir*(right-left),dx);
          pin.scale.set(length*(line?.35:1.35),line?.024:.257,line?.026:.038);
          pin.updateMatrix();row.setMatrixAt(i,pin.matrix);
          if(!line && next<=distance+length){
            const u=(next-distance)/length;
            pin.position.set(x+dx*(.5-u),2.51+dir*(mix(right,left,u)+.06),1.158);
            pin.scale.setScalar(1);pin.updateMatrix();teeth.setMatrixAt(n++,pin.matrix);
            next+=.348;
          }
          distance+=length;
        }
        if(!line){teeth.count=n;teeth.instanceMatrix.needsUpdate=true;}
        row.instanceMatrix.needsUpdate=true;
      }
      for(const m of badges) {
        const k=gap(m.position.x);
        m.position.y=2.51+dir*(1.4+k*.38);m.scale.setScalar(max(.001,.48-k*.274));
        m.visible=k<1.56;
        m.position.z=1.11+k*.06;
      }
    }
  }
  return {
    down(p){
      if(p.key.startsWith('toy') && gap(p.x)>.96) {
        const i=+p.key.slice(-1),a=troupe[i];
        a.bounce=1; a.toy.squash(.79);
        s.ctx.sound(i===1?'giggle':'duck');
      }
      if(finger!=null)return;
      finger=p.id;start=fraction;
    },
    move(p){if(finger===p.id)target=clamp(start+p.dx/7.52,0,1);},
    up(p,cancel){
      if(finger!==p.id)return;
      finger=undefined;
      if(cancel){target=+(start>.5);return;}
      if(abs(p.dx)<.37){
        if(!p.key.startsWith('toy') || start<.8 || gap(p.x)<.96)target=+(start<.5);
      }else target=+(p.dx>0);
    },
    tick(t,dt){
      const still=reducedMotion();
      fraction=mix(fraction,target,still?1:1-Math.exp(-dt*(finger!=null?34:10)));
      if(abs(fraction-prev)>.0004){sew();prev=fraction;}
      const n=Math.floor(fraction*11);
      if(ticks!==n){if(ticks!==-1)audio.bell(180+n*43,.077,.14);ticks=n;}
      pull.rotation.z=.1*sin(t*3.2)+(target-fraction)*.68;
      pull.rotation.x=finger!=null?-.29:0;
      troupe.forEach((a,i)=>{
        a.bounce=max(0,a.bounce-dt*1.58);
        const jump=still?0:sin(PI*a.bounce);
        a.toy.root.visible=show.visible && gap(a.toy.root.position.x-1)>.05;
        a.toy.root.position.y=a.y+.291*jump;
        a.toy.root.rotation.z=.103*sin(3*t+i)+.17*jump;
        a.heart.visible=a.bounce>0;
        a.heart.position.y=(i===1?4.046:3.443)+.368*jump;
        a.heart.scale.setScalar(still?.502:max(.001,.574*jump));
      });
    },
    targets:()=>picks,
    hint:()=>{
      const ring=loop.getWorldPosition(new T.Vector3());
      return [ring,{x:target>.5?-3.48:3.48,y:ring.y,z:ring.z}];
    },
  };
}

function red(s:Scene):Activity {
  const {root:g,ctx}=s;
  const bear=s.toy(1,2.84,0,.029,-1.12);
  const rig=bear.bear!;
  const big=at(g,0,.012,1.63,'press');big.scale.setScalar(3.03);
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
  const held=new Set<number>(),bag:number[]=[];
  let trick=-1,age=6,stop:ReturnType<typeof confetti>[]=[];
  function press(p:Touch){
    held.add(p.id);
    if(age<.116)return;
    // A full round gives every surprise once, including the two costumes.
    if(!bag.length)bag.push(0,1,2,3,4);
    let i=Math.floor(Math.random()*bag.length);
    if(bag[i]===trick)i=(i+1)%bag.length;
    age=0; trick=bag.splice(i,1)[0];
    audio.chime('bonk');bear.squash(.8);
    for(const clear of stop)clear();
    stop=[-1,1].map(d=>confetti(g,v(2.56*d,.991,1.42),{stars:true,n:13,power:2.71}));
  }
  return {
    down:press,
    up(p){held.delete(p.id);},
    tick(t,dt){
      age+=dt;
      const still=reducedMotion();
      const k=still?+(age<4):min(ease.back(min(1,age*3.79)),max(0,4-age)*2);
      cap.position.y=.18-.188*(held.size?1:max(0,1-age*2.75));
      rig.head.rotation.y=age<.46?.232*sin(t*20):.161*sin(t*3)*k;
      rig.head.rotation.x=.056*max(0,1-age/2.82);
      glasses.visible=trick===1&&k>0; whiskers.visible=trick===3&&k>0;
      glasses.scale.setScalar(max(.001,k));whiskers.scale.setScalar(max(.001,k));
      bear.root.rotation.z=trick===4?sin(t*3)*.212*k:0;
      rig.head.scale.setScalar(1+(trick===4?.74*k:0));
      flock.forEach((d,i)=>{
        d.root.visible=trick===0&&k>0;
        const a=(i-2)*.853+.32*sin(2.94*t);
        d.root.position.set(3.43*sin(a),1.97+2.72*cos(a)+.142*sin(t*7+i),.34);
        d.root.scale.setScalar(max(.01,k));d.root.rotation.z=-.36*sin(a);
      });
      caper.visible=rocket.root.visible=trick===2&&k>0;
      const a=t*3.61+1.08;
      caper.position.set(3.26*sin(a),1.48+2.77*abs(cos(a)),.79);
      caper.rotation.z=-1.14*cos(a);
      caper.scale.setScalar(max(.001,k));
      flare.scale.y=.946+.243*sin(t*23);
      if(age-dt<.46&&age>=.46) ctx.sound((['duck','giggle','train','sneeze','boing'] as const)[trick]);
    },
    targets:()=>[],hint:()=>[cap.getWorldPosition(new T.Vector3()).add(v(0,1.204))],
    dispose(){for(const clear of stop)clear();},
  };
}

function gifts(s:Scene):Activity {
  const g=s.root;
  const shadow=shade(g,2.66,0,.02,0);
  const boxes=candy.slice(0,5).map((color,i)=>{
    const gift=at(g),top=at(gift,0,2.81);
    box(gift,color,0,1.36,0,3.75,2.69,2.72,.25);
    box(gift,P.sun,0,1.36,0,.59,2.7,2.8,.08);
    box(gift,P.sun,0,1.36,0,3.81,2.7,.56,.053);
    studs(s,gift,0xffddd9,24,j=>[(j%6-2.5)*.531,.38+Math.floor(j/6)*.611,1.36,.069,.069,.032]);
    box(top,0xa51646,0,-.331,0,3.876,.132,2.909,.062);
    box(top,color,0,0,0,4.04,.68,3.04,.19);
    box(top,P.sun,0,0,0,.62,.735,3.15,.088);
    box(top,P.sun,0,.025,0,4.103,.731,.594,.069);
    for(const d of [-1,1]) {
      const bow=ring(top,P.sun,.613*d,.888,0,.426,.105);
      bow.scale.set(1.53,.874,2.78); bow.rotation.z=.44*d;
      box(top,P.sun,d*.442,.422,.661,.361,.094,1.442,.041).rotation.y=.642*d;
      box(top,P.cream,d*.198,-.01,1.589,.042,.665,.018,.008);
      box(gift,P.cream,d*.198,1.25,1.411,.042,2.406,.018,.008);
      star(gift,d*1.013,1.3,1.39,.64);
    }
    box(top,0xffaf12,0,.652,.063,.59,.622,.755,.216);
    return {gift,top,size:1.17-i*.185};
  });
  const bird=at(g),head=at(bird,0,4.03),eyes=at(head);
  detail(bird,'squeaker-belly',b=>{
    orb(b,P.sun,0,1.55,0,1.38,1.343,1.122);
    orb(b,0xffec88,0,1.36,.725,.997,.939,.528);
    for(const d of [-1,1]) {
      disc(b,P.peach,d*.592,.48,0,.131,.57);
      for(const j of [-1,0,1])orb(b,0xff7422,d*.611+j*.215,.182,.308,.199,.181,.62-.12*j*j).rotation.y=j*.31;
    }
    ring(b,P.red,0,2.77,0,.577,.128).rotation.x=PI/2;
    ring(b,P.peach,0,2.624,.754,.151,.031);
    orb(b,0xff9617,0,2.44,.889,.204);
    orb(b,P.sun,0,2.46,.919,.199,.19,.198);
    orb(b,P.ink,0,2.397,1.112,.042,.061,.018);
    orb(b,P.cream,-.067,2.534,1.086,.061,.031,.016).rotation.z=.361;
  },'rubber');
  const neck=disc(bird,P.sun,0,3.04,0,.493,1);
  const wings=[-1,1].map(d=>{
    const wing=at(bird,d*1.091,2.079,.297);
    detail(wing,'squeaker-wing'+d,b=>{
      orb(b,0xffad13,d*.129,-.304,0,.497,.713,.39);
      for(let i=0;i<3;i++){
        orb(b,0xffbd1e,d*(i*.23-.083),-.687+i*.121,.104,.207,.573-i*.049,.27);
        orb(b,0xffed82,d*(i*.23-.083),-.721+i*.121,.357,.061,.129,.057);
      }
    });
    return wing;
  });
  detail(head,'squeaker-head',b=>{
    orb(b,P.sun,0,0,0,1.198,1.083,1.027);
    for(let i=-1;i<=1;i++)orb(b,P.red,i*.341,.994,0,.233,.521-.14*i*i,.237).rotation.z=-i*.46;
    for(const d of [-1,1]){
      orb(b,0xff7e67,d*.801,-.185,.77,.222,.136,.069);
      orb(b,P.red,d*.136,-.883,.608,.191,.432,.178);
    }
    orb(b,0xff7214,0,-.293,1.036,.481,.226,.552).rotation.x=.094;
    for(const d of [-1,1])orb(b,0x8e3714,d*.152,-.121,1.31,.047,.029,.061);
  });
  for(const d of [-1,1]) {
    orb(eyes,P.white,d*.426,.213,.848,.371,.447,.271);
    orb(eyes,P.ink,d*.392,.184,1.076,.161,.208,.093);
    orb(eyes,P.white,d*.392-.045,.267,1.154,.051);
  }
  const beak=at(head,0,-.33,.888);
  orb(beak,0xa0232f,0,-.034,.233,.481,.077,.404);
  orb(beak,P.peach,0,-.115,.228,.509,.122,.412);
  orb(beak,P.pink,0,-.02,.436,.241,.056,.157);
  let index=0,age=10,reset=0,squeeze=0,speed=0,stop:ReturnType<typeof confetti>|undefined;
  let finger:number|undefined;
  return {
    down(p){
      if(finger!=null || age<.089)return;
      if(index===5) {
        finger=p.id; speed=7; reset=0; audio.chime('squeak'); return;
      }
      index++; age=0;
      if(index===5){s.ctx.sound('duck');audio.chime('yay');}
      else audio.bell(392+index*170,.2,.71);
      stop?.();stop=confetti(g,new T.Vector3(0,index===5?2.75:1.53,0),{n:index===5?48:14,stars:true,power:2.2});
    },
    up(p,cancelled) {
      if(p.id!==finger)return;
      finger=undefined;
      if(!cancelled) {reset=1.29;audio.chime('boing');}
    },
    tick(t,dt){
      age+=dt;
      const still=reducedMotion();
      if(reset>0 && (reset=max(0,reset-dt))===0){index=0;age=0;}
      const k=still?1:min(1,age*2.15);
      boxes.forEach(({gift,top,size},i)=>{
        const opening=i===index-1;
        gift.visible=i===index||(opening&&k<1);
        if(!gift.visible)return;
        gift.scale.setScalar(max(.001,size*(opening?1-k*k:ease.back(k))));
        gift.position.y=opening?0:.026+1.72*sin(k*PI);
        if(!opening) shadow.scale.set(6.33*size,4.11*size,1);
        gift.rotation.y=sin(t*1.98)*.19;
        top.position.x=opening?(i%2?-1:1)*k*5:0;
        top.position.y=2.81+(opening?2.85*k:.084*abs(sin(t*4)));
        top.rotation.z=opening?(i%2?1:-1)*k*1.53:0;
      });
      bird.visible=index===5;
      if(!bird.visible)return;
      for(let i=0;i<3;i++){
        speed+=dt*((finger!=null?.926:0)*161-squeeze*161-speed*8)/3;
        squeeze=clamp(squeeze+speed*dt/3,-.28,1);
      }
      const q=still?+(finger!=null)*.594:squeeze;
      shadow.scale.set(3.8,2.92,1);
      bird.scale.setScalar(max(.001,ease.back(k)*(still?1:min(1,(reset||1)*3))));
      head.position.y=4.064+.109*sin(5*t)-.928*q;
      head.rotation.z=.139*sin(t*4.89)+.19*q;
      neck.position.y=(2.58+head.position.y)/2;
      neck.scale.y=head.position.y-2.58;
      eyes.scale.y=.12+.88*min(1,abs((t+1)%3.92-.273)*12);
      beak.rotation.x=.432+.28*sin(t*9.51)+.39*q;
      wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.485+.17*sin(t*6.28)+1.48*q+.738*(1-k)));
    },
    targets:()=>[],hint:()=>[{x:0,y:index===5?3.74:1.85*boxes[index].size+.14}],
    dispose(){stop?.();},
  };
}
