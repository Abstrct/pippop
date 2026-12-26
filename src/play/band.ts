/* Sounds are played on the same beat as the moving parts. A background tab never
 * has to catch up, and our only persisted composition is a five-bit mask per step. */
import * as T from 'three';
import { audio } from '../core/audio';
import { cast } from '../world/craft';
import { P, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, clamp, TAU, mix, shade, studs, cord, at as v } from './land-kit';
import { at, orb, disc, ring, star, box, face } from './network-kit';
import type { Activity, PlayContext, Touch } from './types';

const bars = [261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,880];
const paint = [0xff304e,0xff8917,0xffce18,0x30d573,0x03ccdf,0x1371ee,0x8b43ff,0xff5baf];
const {sin,cos,PI} = Math;

export function band(ctx:PlayContext):Activity {
  const s = new Scene(ctx);
  const make = ({25:orchestra,26:tower,28:piano,29:animals,30:musicBox})[ctx.id]!;
  return s.finish(make(s));
}

function note(parent:T.Object3D,x:number,y:number,c:number) {
  const g=at(parent,x,y,.3);
  orb(g,c,-.13,0,0,.23,.16,.13).rotation.z=.36;
  box(g,c,.05,.37,0,.12,.82,.13);
  orb(g,c,.18,.69,0,.24,.105,.11).rotation.z=-.47;
  return g;
}

function orchestra(s:Scene):Activity {
  const {root,ctx}=s;
  const steps = [[0,3,4,6],[1,5],[2,3,6,7],[0,4]];
  const members = [14,11,18,21].map((type,i)=>{
    const x = (i%2 ? 1:-1)*(i<2 ? 2.08 : 1.8), y=i<2 ? .66:2.97;
    const g=at(root,x,0,i<2 ? 1:-1.2,String(i));
    const color=paint[i*2];
    // Tension rods anchor each drum skin between two flanged rims.
    disc(g,0x234ca5,0,y/2,0,1.29,y,1.32);
    for(const h of [.12,y-.1]){
      ring(g,P.sun,0,h,0,1.32,.088).rotation.x=PI/2;
      ring(g,0x166bd1,0,h+.092,0,1.32,.055).rotation.x=PI/2;
    }
    studs(s,g,0x94cbff,14,j=>{
      const a=(j+.5)*TAU/14;
      return [1.309*sin(a),y/2,1.309*cos(a),.053,y*.51,.053];
    });
    const pad=disc(g,color,0,y,0,1.31,.19);
    ring(g,P.cream,0,y+.072,0,1.23,.049).rotation.x=PI/2;
    const badge=at(g,0,y-.362,1.347);
    disc(badge,P.ink,0,0,0,.286,.085).rotation.x=PI/2;
    ring(badge,color,0,0,.041,.245,.042);
    const lamp=star(badge,0,0,.071,.359,P.white);
    shade(g,1.29,0,y+.102,0);
    const toy=s.toy(type,[1.64,1.84,1.75,1.62][i],0,y+.1,0,g);
    toy.root.userData.pick=String(i);
    const symbol=note(g,i%2 ? 1.36:-1.36,y+1.1,color);
    return {g,y,pad,life:0,toy,lamp,symbol,color,on:false};
  });
  let beat=0,elapsed=0;
  function play(i:number) {
    const m=members[i];
    m.life=1; m.toy.squash(.54);
    if (i===0) audio.percussion();
    if (i===1) ctx.sound('duck');
    if (i===2) audio.bell(bars[5+beat%5],.113,.61);
    if (i===3) audio.hum(bars[Math.floor(beat/4)%5]/2);
  }
  function press(p:Touch) {
    const i=p.key!=='' ? Number(p.key) : (p.x>0 ? 1:0)+(p.y>2.58 ? 2:0);
    const m=members[i];
    m.on=!m.on;
    m.pad.material=plastic(m.color,{glow:m.on ? .45:0});
    m.lamp.material=plastic(m.on ? P.sun:P.white,{glow:.3});
    m.toy.look({sleep:!m.on});
    if (m.on) play(i); else audio.chime('boop');
  }
  return {
    down:press,
    tick(_,dt) {
      elapsed+=dt;
      if (elapsed>=.238) {
        elapsed-=.238;
        beat=(beat+1)%40;
        members.forEach((m,i)=>{if(m.on && steps[i].includes(beat%8))play(i);});
      }
      for (const m of members) {
        m.life=Math.max(0,m.life-dt*3.8);
        m.symbol.visible=m.on;
        m.symbol.position.y=m.y+1.32+(reducedMotion()?0:.58*(1-m.life));
        m.symbol.scale.setScalar(.7+.55*m.life);
        m.toy.root.position.y=m.y+.1+(reducedMotion()?0:sin(PI*m.life)*.34);
      }
    },
    hint() {
      const m=members.find(m=>!m.on)??members[0];
      return [{x:m.g.position.x,y:m.y+1}];
    },
  };
}

// One stroke is one glissando, even when a finger skips whole bars between frames.
function glissando(n:number, index:(p:Touch)=>number, hit:(i:number)=>void) {
  const fingers = new Map<number,number>();
  const play=(p:Touch)=>{
    const i=clamp(index(p),0,n-1), prev=fingers.get(p.id);
    if (prev===i) return;
    if (prev!==undefined) for (let j=prev+Math.sign(i-prev);j!==i;j+=Math.sign(i-prev)) hit(j);
    hit(i); fingers.set(p.id,i);
  };
  return {down:play,move:play,up(p:Touch){ fingers.delete(p.id); }};
}

function tower(s:Scene):Activity {
  const g=s.root;
  disc(g,0x1542c0,0,.245,0,2.28,.44,2.19);
  ring(g,P.sun,0,.42,0,2.17,.135).rotation.x=PI/2;
  ring(g,0x064197,0,.097,0,2.18,.094).rotation.x=PI/2;
  studs(s,g,P.cream,32,i=>[2.22*sin(i*TAU/32),.236,2.22*cos(i*TAU/32),.066]);
  disc(g,P.cream,0,2.94,0,.22,5.1);
  const head=orb(g,P.sun,0,5.46,0,.68);
  face(g,5.5,.622,.76);
  for(const d of [-1,1]){
    orb(g,P.peach,d*.48,5.88,0,.218);
    orb(g,P.cream,d*.48,5.88,.126,.131);
  }
  const rows=paint.map((c,i)=>{
    const y=.8+.58*i, r=1.84-.139*i;
    const hoop=ring(g,c,0,y,0,r,.31);
    hoop.rotation.x=PI/2; hoop.scale.z=.93;
    const stud=at(g,0,y,r+.29);
    disc(stud,0x203573,0,0,0,.212,.07).rotation.x=PI/2;
    const gem=star(stud,0,0,.053,.32,P.cream);
    studs(s,stud,P.white,4,j=>[(j<2?-1:1)*(.36+.183*(j%2)),0,-.051-(j%2)*.068,.069]);
    const sound=note(g,(-1)**i*(r+1),y,c); sound.visible=false;
    return {hoop,y,gem,sound,life:0,c,stud,r};
  });
  let upwards=true;
  return {
    ...glissando(rows.length,p=>Math.round((p.y-.44)/.6),i=>{
      const row=rows[i];
      if (row.life<.91) audio.bell(bars[i+1],.135,.92);
      row.life=1; upwards=i<4;
    }),
    tick(t,dt) {
      head.scale.y=.685+.03*sin(3*t);
      rows.forEach(({hoop,y,gem,sound,c},i)=>{
        const row=rows[i];
        row.life=Math.max(0,row.life-dt*2);
        const k=row.life;
        hoop.material=plastic(c,{glow:k>.52?.35:0});
        hoop.scale.x=hoop.scale.y=1+(reducedMotion()?0:.14*sin(PI*k));
        row.stud.position.z=(row.r+.29)*hoop.scale.x;
        gem.scale.setScalar(.307+.112*k);
        sound.position.y=y+.54*(1-k);
        sound.visible=k>0; sound.scale.setScalar(k);
      });
    },
    hint:()=>[{x:0,y:upwards?.52:4.78},{x:0,y:upwards?4.78:.52}],
    targets:()=>[],
  };
}

function piano(s:Scene):Activity {
  const g=s.root;
  const base=at(g,0,.92);
  base.rotation.x=.52;
  box(base,0xf74561,0,-.16,0,8.37,.44,3.88,.218);
  box(base,0x253875,0,.079,0,8.29,.423,3.8,.19);
  for(const d of [-1,1]) {
    box(base,0xffc011,d*4.09,.182,0,.237,.58,3.84,.117);
    box(g,0x15458c,d*3.47,.284,-.47,.66,.56,2.3,.22);
  }
  studs(s,base,P.cream,26,i=>[(i-12.5)*.308,-.18,1.926,.056]);
  const keys=paint.map((c,i)=>{
    const key=at(base,i-3.5,.38,0,''+i);
    const pad=box(key,c,0,.12,0,.946,.45,3.54,.17);
    star(key,0,.34,1.01,.41,P.cream).rotation.x=-PI/2;
    disc(key,P.ink,0,.344,-1.31,.125,.022);
    orb(key,P.cream,0,.372,-1.31,.091,.046,.091);
    return {key,pad,c,life:0};
  });
  const walkers=[s.toy(11,1.49),s.toy(1,1.39)];
  // A carry handle supports the transport switch and clears the bouncing walkers.
  cord(g,0x1591dc,.134,[v(-3.91,.31,-1.52),v(-3.64,3.22,-1.52),v(-2.44,5.02,-1.52),
    v(0,5.44,-1.52),v(2.44,5.02,-1.52),v(3.64,3.22,-1.52),v(3.91,.31,-1.52)],40);
  for(const d of [-1,1]){
    orb(g,P.sun,d*3.805,1.923,-1.52,.21,.34,.21);
    orb(g,P.red,d*3.72,2.564,-1.52,.235,.235,.235);
    orb(g,P.mint,d*3.608,3.116,-1.52,.212,.24,.212);
  }
  const slider=at(g,0,5.44,-1.52,'switch');
  box(slider,P.cream,0,0,0,3.14,1.23,.64,.31);
  box(slider,P.ink,0,0,.3,2.84,.93,.49,.24);
  const knob=orb(slider,P.red,-.81,0,.53,.493,.493,.32);
  const mark=note(slider,.84,-.26,P.white);
  mark.position.z=.59; mark.scale.setScalar(.82);
  for (const x of [-.98,-.64]) box(slider,P.white,x,0,.6,.17,.61,.08);
  // Press the switch to lift the keys out of the mat. The walkers turn around
  // at the end, so the next landing always plays the adjacent key.
  let marching=false, phase=0, beat=0, lift=0;
  const step=(n:number)=>7-Math.abs(7-n%14);
  const strike=(i:number)=>{
    const k=keys[i];
    if(k.life<.76) audio.bell(bars[i],.147,1.33);
    k.life=1;
  };
  const keysDown=glissando(8,p=>Math.floor(p.x+4),strike);
  function toggle() {
    marching=!marching;
    knob.material=plastic(marching?P.leaf:P.red);
    knob.position.x=marching?.81:-.81;
    audio.chime('pop');
    if (marching) strike(step(beat));
  }
  return {
    ...keysDown,
    down(p) {
      if (p.key==='switch' || p.key.startsWith('toy') || p.y>2.4) toggle();
      else keysDown.down(p);
    },
    tick(_,dt) {
      if (marching) {
        phase+=dt*2.35;
        if (phase>=1) {
          phase-=1; beat=(beat+1)%14; strike(step(beat));
          strike(step(beat+3));
        }
      }
      lift=mix(lift,marching?1:0,reducedMotion()?1:1-Math.exp(-8*dt));
      base.position.y=.644+lift*.48;
      base.rotation.x=.15+.295*lift;
      keys.forEach((k,i)=>{
        k.life=Math.max(0,k.life-dt*3.3);
        k.key.position.y=.38-.14*k.life+(1-lift)*.085*sin(i*.94);
        k.pad.material=plastic(k.c,{glow:k.life>.1?.5:0});
      });
      walkers.forEach((toy,i)=>{
        const a=step(beat+3*i), b=step(beat+3*i+1);
        const u=reducedMotion()||!marching?0:phase;
        const z=-.62-i*.35, tilt=base.rotation.x;
        const h=mix(keys[a].key.position.y,keys[b].key.position.y,u)+.345;
        toy.root.position.set(mix(a,b,u)-3.5,base.position.y+h/cos(tilt)-z*Math.tan(tilt)+.58*sin(u*PI),z);
        toy.root.rotation.z=.15*sin(2*PI*u);
      });
    },
    hint:()=>marching?[{x:-3.4,y:.62},{x:3.6,y:.62}]:[{x:0,y:5.44}],
  };
}

function animals(s:Scene):Activity {
  const g=s.root;
  const pals=[s.toy(11,2.03,-2.9,.19,.54),s.toy(1,2.8,0,.19,-.6),s.toy(9,1.93,2.9,.19,.54)];
  pals.forEach(({root},i)=>{
    const {x,z}=root.position;
    const r=i===1?1.52:1.21;
    disc(g,paint[i*2],x,.089,z,r,.17);
    ring(g,P.cream,x,.146,z,r-.037,.068).rotation.x=PI/2;
    shade(g,r,x,.178,z);
  });
  pals[2].root.rotation.y=-.42;
  let silly=false,which=0;
  const slider=at(g,0,.84,2.29,'switch');
  box(slider,0x034ea4,0,-.643,0,3.42,.376,1.02,.18);
  box(slider,P.white,0,0,0,3.66,1.34,.86,.43);
  box(slider,P.ink,0,0,.36,3.35,1.07,.48,.24);
  const knob=orb(slider,P.sun,-1,0,.61,.55,.55,.352);
  for(const d of [-1,1]) star(slider,1.02*d,0,.61,.6,d>0 ? P.pink:P.mint);
  studs(s,slider,P.cream,3,j=>[0,(j-1)*.235,.595,.061]);
  // Each silly voice has a little portrait. They double as buttons with sound off.
  const badges=pals.map((toy,i)=>{
    const tag=at(g,toy.root.position.x,i===1?5.47:3.47,.02,'toy'+i);
    orb(tag,P.white,0,0,0,.87,.8,.32);
    ring(tag,paint[i*2],0,0,-.056,.79,.123).scale.y=.934;
    orb(tag,P.white,-.42,-.788,-.033,.17);
    orb(tag,P.white,-.55,-1.037,-.033,.086);
    const faceplate=at(tag,0,0,.31);
    const color=[0x82e068,P.peach,P.cream][i];
    if(i===0) for(let j=-2;j<=2;j++) orb(faceplate,0xffac21,j*.29,.52-.08*j*j,0,.15,.27,.13);
    if(i===1) for(const d of [-1,1]) faceplate.add(part(geo.cone(.26,.55),plastic(color),d*.42,.51).rotateZ(-.25*d));
    if(i===2) for(const d of [-1,1]) orb(faceplate,P.ink,.56*d,.32,0,.24,.14,.12);
    orb(faceplate,color,0,0,0,.69,.59,.3);
    face(faceplate,.1,.28,.65,i!==2);
    if(i===2) {
      orb(faceplate,P.pink,0,-.19,.36,.38,.19,.12);
      for(const d of [-1,1]) orb(faceplate,P.ink,.13*d,-.18,.47,.036);
    }
    const tune=note(tag,-.1,-.24,paint[i*2]);
    tune.position.z=.5;
    return {faceplate,tag,tune,life:0};
  });
  function sing(i:number) {
    badges[i].life=1;
    pals[i].squash(.93);
    if(silly) s.ctx.sound((['roar','cat','moo'] as const)[i]);
    else s.ctx.sound((['duck','giggle','train'] as const)[i]);
  }
  return {
    down(p) {
      if (p.key==='switch'||(!p.key&&p.y<.7)) {
        silly=!silly; knob.position.x=silly ? 1:-1;
        knob.material=plastic(silly?P.pink:P.sun);
        sing(which); which=(which+1)%3;
      } else sing(p.key.startsWith('toy') ? Number(p.key.slice(3)) : p.x<-1.48 ? 0 : p.x>1.48 ? 2:1);
    },
    tick(t,dt) {
      badges.forEach(({tag,faceplate,tune},i)=>{
        const k=badges[i].life=Math.max(0,badges[i].life-dt*1.2);
        faceplate.visible=silly; tune.visible=!silly;
        tag.scale.setScalar(.86+(reducedMotion()?0:.32*sin(k*PI)));
        tag.rotation.z=.078*sin(i+t*2);
      });
    },
    hint:()=>silly?[{x:pals[which].root.position.x,y:2.35}]:[{x:0,y:.48}],
  };
}

const SAVE='pippop.music.pegs';
function musicBox(s:Scene):Activity {
  const root=s.root;
  const length=12;
  let score=[1,0,4,2,0,8,0,4,16,0,2,0];
  try {
    const saved=JSON.parse(localStorage.getItem(SAVE) || 'null');
    if (Array.isArray(saved) && saved.length===length && saved.every(n=>Number.isInteger(n)&&n>=0&&n<32)) score=saved;
  } catch { /* play without storage */ }
  const hub=at(root,0,2.57);
  const drum=disc(hub,0xffe6ad,0,0,0,1.95,6.24); drum.rotation.z=PI/2;
  for(let i=0;i<=5;i++) ring(hub,0xe69d53,(i-2.5)*1.18,0,0,1.947,.026).rotation.y=PI/2;
  // The crossbar supports the hanging bells, with a separate hinge for each clapper.
  cord(root,0x0755b0,.122,[v(-3.56,2.63),v(-3.56,5.34),v(-3.17,5.87),v(0,5.91),
    v(3.17,5.87),v(3.56,5.34),v(3.56,2.63)],36);
  for(const d of [-1,1]) {
    disc(hub,0x1459bd,d*3.23,0,0,2.1,.28).rotation.z=PI/2;
    ring(hub,P.sun,d*3.09,0,0,2.01,.086).rotation.y=PI/2;
    box(root,0xdd1744,d*3.57,1.48,0,.59,2.93,2.37,.29);
    orb(root,P.sun,d*3.57,2.55,0,.4);
    star(root,d*3.57,1.26,1.193,.426,P.white);
    ring(root,P.sun,d*3.57,2.52,1.19,.157,.058);
    orb(root,P.ink,d*3.57,2.52,1.18,.119);
    orb(root,P.sun,d*3.55,5.27,.006,.2);
    box(root,0x17477a,d*3.485,2.244,1.52,.377,.49,.932,.143);
    root.add(part(geo.cone(.223,.525,4),plastic(P.red),d*3.155,2.244,2.011).rotateZ(d*PI/2));
  }
  box(root,0x0868dd,0,.21,0,7.7,.42,2.84,.21);
  studs(s,root,P.cream,22,i=>[(i-10.5)*.321,.229,1.403,.064]);
  const keys=Array.from({length:5},(_,i)=>{
    const c=paint[(i*7+1)%8],x=(i-2)*1.18;
    const pivot=at(root,x,5.91,0,'bell'+i);
    ring(pivot,P.sun,0,-.127,0,.149,.054);
    disc(pivot,P.ink,0,-.335,0,.075,.236);
    const bell=at(pivot,0,-.719);
    orb(bell,P.sun,0,-.38,0,.16);
    disc(bell,c,0,-.06,0,.31,.52,.48);
    orb(bell,c,0,.16,0,.326,.27,.33);
    ring(bell,P.sun,0,-.3,0,.45,.064).rotation.x=PI/2;
    ring(bell,P.cream,0,.06,0,.348,.025).rotation.x=PI/2;
    const pegs=Array.from({length},(_,j)=>{
      const axis=at(hub,x,0,0,'peg'+(j*5+i)); axis.rotation.x=-j*TAU/length;
      const plug=orb(axis,c,0,0,1.94,.4,.41,.26);
      const socket=cast('peg-hole-'+i,g=>{
        g.add(part(geo.ring(.33,.057,20),plastic(0xb87036)),
          part(geo.disc(.31,20),plastic(0xffd396),0,0,.024));
        orb(g,c,0,0,.026,.114,.114,.036);
      });
      socket.position.z=1.931;
      socket.castShadow=false;
      axis.add(socket);
      return {plug,socket};
    });
    return {bell,pivot,life:0,pegs,c};
  });
  function strike(i:number){
    audio.bell(bars[i+2],.14,1.65);
    keys[i].life=1;
  }
  let phase=0;
  function press(p:Touch) {
    const peg=p.key.startsWith('peg') ? Number(p.key.slice(3)):-1;
    const i=peg>=0?peg%5:p.key.startsWith('bell')?Number(p.key.slice(4)):clamp(Math.round(p.x/1.18)+2,0,4);
    const j=peg>=0?Math.floor(peg/5):Math.round(phase)%length;
    score[j]^=1<<i;
    if(score[j]&(1<<i)) strike(i); else audio.chime('pop');
    try {localStorage.setItem(SAVE,JSON.stringify(score));} catch { /* ephemeral */ }
  }
  return {
    down:press,
    tick(_,dt) {
      const before=Math.floor(phase);
      phase+=dt*1.53;
      if(Math.floor(phase)!==before) {
        phase%=length;
        for (let i=0;i<5;i++) if(score[Math.floor(phase)]&(1<<i)) strike(i);
      }
      hub.rotation.x=(reducedMotion()?Math.floor(phase):phase)*TAU/length-.12;
      keys.forEach((k,i)=>{
        k.life=Math.max(0,k.life-2.8*dt);
        k.pivot.rotation.z=reducedMotion()?0:.332*sin(k.life*TAU)*k.life;
        k.bell.scale.setScalar(1+.102*k.life);
        k.pegs.forEach(({plug,socket},j)=>{
          const angle=j*TAU/length-hub.rotation.x;
          const front=cos(angle-.2)>0;
          const on=!!(score[j]&(1<<i));
          plug.visible=front && on; socket.visible=front && !on;
        });
      });
    },
    hint:()=>[{x:1.2,y:2.05}],
  };
}
