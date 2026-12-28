/* Three spring pets live in the empty rug. They have no player ids,
 * opponents, timers to beat, points or moves to send. */
import * as T from 'three';
import { audio } from '../core/audio';
import { recall, remember } from '../play/memory';
import { band, cast, joint, oval, sides, tau, turned } from './craft';
import { P, blob, confetti, geo, part, plastic, reducedMotion, starGeo } from './kit';

const {sin,cos,PI,abs} = Math;
const fur = {
  bear:0x1193ff, bunny:0xffbe0a, cat:0xf52457,
  koala:0x9874f8, frog:0x62cb25, fox:0xff6b0b,
  panda:0xfff4da, chick:0xffc822, pig:0xff889e,
};
type Pet = keyof typeof fur;
const casts: Pet[][] = [
  ['bear','bunny','cat'], ['koala','frog','fox'], ['panda','chick','pig'],
];
const berry = 0xff7484;
const peach = 0xffd5b1;
const brown = 0x673226;
const blush = 0xff8993;

// Coordinates are measured from the smile. Each ear has its own pivot
// so the ears can keep moving when the plunger comes to a stop.
function features(name:Pet) {
  const color=fur[name];
  const group=new T.Group();
  const eyes=joint(group,0,name==='frog'?.765:.211);
  const ears=sides.map(d=>{
    const long=name==='bunny',tuft=name==='chick',frog=name==='frog';
    const ear=joint(group,d*(long||frog?.582:tuft?.126:.844),long||tuft?1.043:frog?.765:.764,-.071);
    const paint=name==='panda'?P.ink:color;
    const inner=name==='fox'?P.cream:peach;
    if(!frog) ear.add(cast('peek-ear-'+name,e=>{
      if(long) {
        e.add(oval(paint,0,.604,0,.377,.812,.314,20),
          oval(peach,0,.667,.264,.239,.582,.126,20));
      } else if(name==='cat' || name==='fox' || name==='pig') {
        e.add(turned(paint,[[.266,-.096],[.49,0],[.452,.18],[.254,.624],[.116,.813],[.05,.857],[0,.862]],18),
          oval(inner,0,.302,.366,.231,.308,.155,18).rotateX(-.419));
      } else if(tuft) {
        e.add(oval(0xfa7130,0,.16,0,.139,.294,.151,14));
      } else {
        const r=name==='koala'?.568:.442;
        e.add(oval(paint,0,.169,0,r,r,.379,18),
          oval(name==='koala'?P.cream:inner,0,.184,.273,r*.706,r*.706,.18,20));
        if(name==='koala') for(let i=0;i<7;i++) {
          const a=tau*i/7;
          e.add(oval(paint,.451*sin(a),.161+.451*cos(a),0,.176,.199,.228,10));
        }
      }
    }));
    return ear;
  });
  group.add(cast('peek-face-'+name,f=>{
    f.add(oval(color,0,.098,0,1.294,1.145,1.138,28));
    if(name==='frog') {
      f.add(oval(0xdbf378,0,-.25,.674,1.095,.614,.481,22));
    }
    for(const d of sides){
      const point=d*.487;
      if(name==='frog') {
        f.add(oval(color,point,.765,.537,.464,.461,.455),
          oval(P.cream,point,.774,.873,.357,.374,.233));
      } else if(name==='panda') {
        f.add(oval(P.ink,point,.196,1.019,.347,.427,.094).rotateY(.42*d).rotateZ(.446*d),
          oval(P.cream,point,.211,1.142,.168,.214,.082,20).rotateY(.252*d));
      } else if(name==='fox') {
        f.add(oval(P.cream,d*.522,-.314,.889,.498,.343,.202).rotateY(.431*d).rotateZ(d*.391));
      }
      if(name==='cat') {
        for(let i=0;i<2;i++) f.add(oval(0x91133c,d*1.013,-.128-.154*i,.788,.292,.038,.043,10)
          .rotateY(d*.808).rotateZ(d*(.17-i*.318)));
      }
      if(name==='pig') f.add(oval(0xc83c67,d*.119,-.051,1.343,.042,.073,.031,10));
      f.add(oval(name==='pig'?0xf45578:blush,.744*d,-.083,name==='frog'?1.01:.947,.184,.096,.048,12).rotateY(d*.48));
    }
    if(name==='chick') {
      f.add(oval(0xf05315,0,-.184,1.103,.226,.12,.167),
        oval(0xff8b17,0,-.077,1.154,.271,.105,.216));
    } else {
      if(['bear','panda','bunny','koala','fox'].includes(name)) {
        f.add(oval(P.cream,0,-.196,1.016,.464,.349,.208,22));
      }
      if(name==='pig') f.add(oval(0xfe6896,0,-.033,1.131,.344,.224,.23));
      else if(name!=='frog') {
        const koala=name==='koala';
        f.add(oval(name==='bunny'?berry:name==='bear'?brown:P.ink,0,-.03,1.195,
          koala?.205:.156,koala?.202:.103,.116),
          oval(0xffffff, -.041,.009,1.303,.034,.017,.011,8));
      }
      const z=name==='cat'?1.146:name==='pig'?1.083:1.227;
      const width=name==='frog'?.28:.135;
      const smile=part(geo.smile(),plastic(P.ink),0,name==='pig'?-.312:-.192,z,width);
      smile.rotation.z=PI;
      if(name==='frog') smile.position.z=1.17;
      f.add(smile);
    }
    if(name!=='frog' && name!=='chick') {
      const crown=part(starGeo(),plastic(name==='panda'?P.sun:P.cream),0,.837,.888,.414,.414,.291);
      crown.rotation.x=-.681;
      f.add(crown);
    }
  }));
  eyes.add(cast('peek-eyes-'+name,g=>{
    for(const d of sides){
      const z=name==='frog'?1.108:name==='panda'?1.218:1.061;
      g.add(oval(P.ink,d*.487,0,z,.122,.177,.096,16).rotateY(d*.252),
        oval(P.white,d*.487-.023,.066,z+.088,.04,.044,.023,9));
    }
  }));
  return {group,ears,eyes};
}

/** The pad in the toy machine uses the very same face and ear pivots.
 * Only a local animal kind can cross over from the empty rug. */
export function lastPopUp() {
  const choice=recall('spring');
  const name=casts.flat().find(n=>n===choice);
  if (!name) return;
  const pet=features(name);
  pet.group.name='spring-'+name;
  return {...pet, hands:paws()};
}

function paws() {
  return cast('plunger-paws',g=>{
    for(const d of sides){
      g.add(oval(P.cream,d*.926,.847,1.137,.332,.238,.363,16).rotateY(.37*d));
      for(const j of [-1,0,1])
        g.add(oval(0xffbb95,d*.926+.113*j,.924,1.478-.041*abs(j),.038,.066,.022,9));
    }
  });
}

function plunger(i:number, color:number) {
  const base = cast('plunger-'+i,g=>{
    g.add(turned(color,[[0,.042],[1.826,.042],[1.9,.135],[1.874,.296],
      [1.774,.571],[1.655,.625],[1.32,.614],[1.32,.059],[0,.059]],44),
      band(P.ink,.125,1.863,.057,44),band(P.sun,.566,1.756,.074,44),
      band(P.cream,.647,1.534,.188,44),band(0x3f2555,.612,1.343,.036,36),
      part(geo.cyl(1.405,1.405,.094,40),plastic(P.ink),0,.514));
    for(let j=0;j<16;j++){
      const a=tau*j/16;
      g.add(oval(P.cream,1.843*sin(a),.353,1.843*cos(a),.076,.073,.074,8));
    }
  });
  const stem=cast('plunger-spring-'+i,g=>{
    g.add(turned(color,[[1.002,0],[1.068,.049],[1.063,1.493],[.967,1.679],[0,1.679]],36),
      band(P.cream,.419,1.062,.049),band(P.sun,.299,1.042,.073),
      band(P.cream,.837,1.064,.087),band(P.red,.842,1.152,.039));
  });
  const collar=cast('plunger-collar-'+i,g=>{
    const fabric=[0x04c6c8,0xff3f5e,0x7046d4][i];
    g.add(band(P.cream,.068,1.051,.094),band(fabric,0,1.061,.105));
    for(const d of sides) {
      g.add(oval(fabric,d*.241,-.031,1.133,.241,.192,.119,12).rotateZ(d*.177),
        oval(P.cream,d*.349,.004,1.238,.038,.04,.033,8));
    }
    g.add(oval(P.sun,0,-.04,1.213,.136,.143,.116,14));
  });
  return {base,stem,hands:paws(),collar};
}

export function popUps() {
  const group=new T.Group();
  const hitMat=new T.MeshBasicMaterial({visible:false});
  const switches=[0x1d89f7,0xffb10e,0xff3256].map((color,i)=>{
    // A slightly larger centre plunger keeps the far toy equally easy to
    // press, even when the stage is seen from the foot of a short screen.
    const root=joint(group,(i-1)*4.276,.071,i===1?-3.029:2.176);
    root.scale.setScalar(i===1 ? 1.238 : 1.056);
    const {base,stem,hands,collar}=plunger(i,color);
    stem.position.y=.523;
    const shadow=blob(2.693);
    shadow.position.set(.094,.001,-.09);
    root.add(base,stem,hands,collar,shadow);
    const head=joint(root);
    const face=features(casts[0][i]);
    head.add(face.group);
    const lamp=part(starGeo(),plastic(P.sun,{glow:.3}),0,.414,1.904,.628);
    lamp.rotation.x=-.352;
    root.add(lamp);
    const hit=part(geo.ball(12),hitMat,0,1.92,0,2.072,i===1?3.484:2.517,1.969);
    hit.userData.pick=String(i);root.add(hit);
    return {root,stem,hands,head,face,collar,lamp,hit,down:false,lift:1,speed:0,kick:0,delay:0};
  });
  let round=0, reset=0,hover=-1;
  function change() {
    round=(round+1)%casts.length;
    switches.forEach((b,i)=>{
      b.head.remove(b.face.group);
      b.face=features(casts[round][i]);
      b.head.add(b.face.group);
      b.down=false;
      b.delay=i*.111;
      b.lift=0;
      b.speed=0;
    });
  }
  function press(i:number) {
    const b=switches[i];
    if(!b)return;
    remember('spring',casts[round][i]);
    b.kick=1;
    if(b.down) {
      b.speed=4.95;
      audio.chime('squeak');
      return;
    }
    b.down=true;
    b.speed=-3.66;
    const all=switches.every(s=>s.down);
    audio.chime(all?'yay':'boing');
    if(all)reset=.824;
    const point=b.root.position.clone();
    point.y=2.673;
    confetti(group,point,{n:all?42:12,stars:true,power:all?4.62:2.61});
  }
  return {
    group,press,
    touch(id:string){ press(Number(id)); },
    hits:switches.map(b=>b.hit),
    hover(i:number){hover=i;},
    guide(){
      const b=switches.find(b=>!b.down);
      return b?b.head.localToWorld(new T.Vector3(0,.16,1.096)):null;
    },
    tick(t:number,dt:number) {
      const still=reducedMotion();
      if(reset>0 && (reset-=dt)<=0) change();
      switches.forEach((b,i)=>{
        b.delay=Math.max(0,b.delay-dt);
        b.kick=Math.max(0,b.kick-dt*2.47);
        const rest=b.down || b.delay ? 0 : 1;
        // The rim stops a downward stroke. The spring can overshoot on
        // the way back. Small steps keep a long frame from launching it.
        if(still) { b.lift=rest; b.speed=0; }
        else for(let left=dt; left>0; left-=1/120) {
          const h=Math.min(left,1/120);
          b.speed+=((rest-b.lift)*(b.down?314:193)-b.speed*(b.down?23:13))*h;
          b.lift+=b.speed*h;
          if(b.lift<0){b.lift=0;b.speed=Math.abs(b.speed)*.22;}
        }
        const lift=b.lift;
        const wave=still?0:sin(t*2.816+i*2)*.072;
        const hit=still?0:sin(b.kick*PI);
        const lean=hover===i && !still ? .121 : 0;
        b.head.position.y=.818+lift*(1.92+wave+lean);
        b.head.scale.set(1-.058*hit,.793+.207*lift-.096*hit,1);
        b.head.rotation.set(-.181-.19*(1-lift),.218*(1-i)+(still?0:sin(t*1.723+i)*.093),-.009*b.speed);
        b.stem.scale.y=Math.max(.004,lift*(1+wave*.44));
        b.stem.visible=lift>.12;
        b.collar.visible=lift>.173;
        b.collar.position.y=.623+lift*(1.249+wave+lean);
        b.hands.position.y=.14*hit;
        b.lamp.position.y=.438+.306*(1-lift);
        b.lamp.rotation.z=hit*1.24;
        b.lamp.scale.setScalar(.423+.352*(1-lift)+.58*hit);
        b.face.eyes.scale.y=still?1:Math.max(.074,Math.min(1,21*abs((t+i*1.181)%3.686-1.843)));
        b.face.ears.forEach((ear,j)=>{
          ear.rotation.z=(j?-1:1)*(.32+.019*b.speed+wave*.917+.12*(1-lift));
          ear.rotation.x=.031*b.speed;
        });
      });
    },
  };
}
