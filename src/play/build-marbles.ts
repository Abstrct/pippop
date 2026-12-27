/* A little marble arcade. The outer rails, pegs, three rocking switches
 * and the paddle wheel all live in the plane through the centres of the balls. */
import * as T from 'three';
import { audio } from '../core/audio';
import { band, block, cast, oval, sides, turned } from '../world/craft';
import { P, confetti, geo, glass, part, plastic, reducedMotion, sharedGeometry, sharedMaterial } from '../world/kit';
import { Scene, at, clamp, group, handle, mark, shade, star } from './land-kit';
import { marbleColours as palette, recall, remember } from './memory';
import type { Activity, PlayContext, Point, Touch } from './types';

const {sin,cos,PI,abs,max,hypot}=Math;
const cream=0xfff4cd, red=0xf12a4b, gold=0xffb616, aqua=0x00c4af, ink=0x202455, blue=0x1370df;
const shell=[0x52d755,0xff795e,0x35c2f9,0xd678ff];
const R=.218, width=3.84, lane=width/2, dropY=4.681, lip=.686;
const span=.992, tilt=.358, step=1/144, limit=22;
const cartX=(x:number)=>clamp(x,-3.134,3.134);
const bucketX=(i:number)=>(i-1.5)*lane;

function peg(x:number,y:number,r:number){
  return {x,y,r,kick:0};
}
function track(x:number,y:number,d:number){
  return {x,y,angle:d*tilt,target:d*tilt,speed:0,kick:0};
}
function ball(x:number,y:number,vx:number,vy:number,color:number){
  return {x,y,vx,vy,color,stuck:0,spin:0,angle:x,held:false,
    trail:new Float32Array([x,y,x,y,x,y]),sample:0};
}
type Ball=ReturnType<typeof ball>;

// Resolve a circle against a round-ended rail in the rail's moving frame.
// A zero-length rail is a peg. The free paddle returns part of the incoming
// impulse to its axle as torque, so a ball can push its way back through.
interface Paddle {angle:number;speed:number}
function contact(b:Ball,x:number,y:number,dx:number,dy:number,r:number,speed:number,bounce:number,paddle?:Paddle) {
  const px=b.x-x, py=b.y-y;
  const u=dx||dy?clamp((px*dx+py*dy)/(dx*dx+dy*dy),-1,1):0;
  const ox=px-dx*u, oy=py-dy*u;
  const dist2=ox*ox+oy*oy;
  if(dist2>=(R+r)**2)return 0;
  const d=Math.sqrt(dist2), nx=d>1e-6?ox/d:0, ny=d>1e-6?oy/d:1;
  b.x+=nx*(R+r-d); b.y+=ny*(R+r-d);
  const rx=b.x-x, ry=b.y-y;
  const vx=b.vx+speed*ry, vy=b.vy-speed*rx;
  const inward=-nx*vx-ny*vy;
  if(inward<=0)return 0;
  const lever=rx*ny-ry*nx, inertia=paddle ? .119 : Infinity;
  const impulse=inward*(inward<.519?1:1+bounce)/(1+lever*lever/inertia);
  if(paddle)paddle.speed=clamp(paddle.speed-impulse*lever/inertia,-13,13);
  // Rolling friction exchanges surface slip for spin (I = 2mr²/5).
  const slip=-ny*vx+nx*vy-b.spin*R;
  const drag=clamp(slip/3.5,-impulse*.26,impulse*.26);
  b.vx+=impulse*nx+drag*ny;
  b.vy+=impulse*ny-drag*nx;
  b.spin+=drag*2.5/R;
  return inward;
}

function bump(a:Ball,b:Ball){
  const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
  if(d2>=4*R*R||a.held&&b.held)return;
  const d=Math.sqrt(d2), nx=d>1e-6?dx/d:1,ny=d>1e-6?dy/d:0;
  const m=(a.held||b.held)?1:.5;
  const push=(2*R-d)*m;
  const speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  const kick=max(0,speed)*(speed>.4?1.67:1)*m;
  if(!a.held){a.x-=nx*push;a.y-=ny*push;a.vx-=nx*kick;a.vy-=ny*kick;}
  if(!b.held){b.x+=nx*push;b.y+=ny*push;b.vx+=nx*kick;b.vy+=ny*kick;}
}

function run(caught:(lane:number,color:number)=>void, tick:(force:number)=>void) {
  const balls:Ball[]=[];
  const tracks=[track(0,3.821,-1),track(-1.96,2.47,-1),track(1.96,2.47,1)];
  const wheel={angle:.061,speed:0};
  const pins=sides.flatMap(d=>[
    peg(d*1.851,4.097,.151),peg(d*3.209,3.789,.177),
    peg(d*2.371,3.426,.126),
    peg(d*2.035,1.452,.133),peg(d*3.184,1.406,.139),
  ]);
  const walls=[-lane,0,lane];
  function advance(h:number){
    for(const t of tracks){
      t.speed=clamp(21*(t.target-t.angle),-5.37,5.37);
      t.angle+=t.speed*h;
    }
    wheel.angle+=wheel.speed*h;
    wheel.speed*=Math.exp(-1.45*h);
    const px=.433*cos(wheel.angle),py=.433*sin(wheel.angle);
    for(let i=balls.length-1;i>=0;i--){
      const b=balls[i];
      if(b.held)continue;
      b.vy=clamp(b.vy-13.83*h,-12,11);
      b.vx=clamp(b.vx,-9,9);
      b.spin=clamp(b.spin,-39,39);
      b.x+=b.vx*h;b.y+=b.vy*h;
      b.angle+=b.spin*h;
      if(b.y>dropY+.136){b.y=dropY+.136;b.vy=-abs(b.vy)*.6;}
      for(const t of tracks){
        if(abs(b.y-t.y)>.77||abs(b.x-t.x)>1.33)continue;
        const impact=contact(b,t.x,t.y,span*cos(t.angle),span*sin(t.angle),.104,t.speed,.234);
        if(impact>.93){t.kick=1;tick(impact);}
      }
      for(const p of pins){
        const impact=contact(b,p.x,p.y,0,0,p.r,0,.671);
        if(impact>.62){p.kick=1;tick(impact);}
      }
      if(abs(b.x)<.82&&abs(b.y-2.273)<.82){
        const impact=contact(b,0,2.273,px,py,.095,wheel.speed,.47,wheel)+
          contact(b,0,2.273,-py,px,.095,wheel.speed,.47,wheel);
        if(impact>1)tick(impact);
      }
      if(b.y<1.45)for(const x of walls)contact(b,x,.71,0,.359,.084,0,.37);
      for(let j=0;j<balls.length;j++)if(j<i||balls[j].held)bump(b,balls[j]);
      if(abs(b.x)>width-R){
        b.x=Math.sign(b.x)*(width-R);
        b.vx=-Math.sign(b.x)*abs(b.vx)*.668;
      }
      if(b.y<=lip){
        caught(clamp(Math.floor((b.x+width)/lane),0,3),b.color);
        balls.splice(i,1);
      }else{
        // A crowd can balance on a pin. Give it a nudge when it stops.
        b.stuck=b.vx*b.vx+b.vy*b.vy<.24?b.stuck+h:0;
        if(b.stuck>.32){
          const d=b.x<0?-1:1;
          if(abs(b.x)<.87&&b.y<3.266)wheel.speed=-6.3*d;
          b.vx=d*(abs(b.x)<2.3?2.52:-2.52); b.vy=2.196; b.stuck=0;
        }
      }
    }
  }
  return {balls,tracks,pins,wheel,advance};
}

type Run=ReturnType<typeof run>;

// Printed behind the pegs. Dotted arcs trace the actual travel of the toggles.
function fairground(tracks:Run['tracks']) {
  return sharedMaterial('marble:print',()=>{
    const c=document.createElement('canvas');
    c.width=1024;c.height=576;
    const g=c.getContext('2d')!;
    g.scale(c.width/7.68,-c.height/4.32);g.translate(3.84,-4.78);
    const sky=g.createLinearGradient(0,.46,0,4.78);
    sky.addColorStop(0,'#edfff6');sky.addColorStop(.42,'#b6f2f5');sky.addColorStop(1,'#61cbe7');
    g.fillStyle=sky;g.fillRect(-4,0,8,5);
    g.lineWidth=.097;g.globalAlpha=.54;
    ['#f999b8','#ffdd8c','#fcffaa','#a7f9ad','#91daff'].forEach((col,i)=>{
      g.beginPath();g.arc(0,.984,3.119-i*.095,0,PI);
      g.strokeStyle=col;g.stroke();
    });
    for(const d of sides){
      g.fillStyle='#f9ffff';g.globalAlpha=.78;
      for(let j=0;j<6;j++){
        const x=d*(3.704-.3*j);
        g.beginPath();g.ellipse(x,1.971-.049*j,.522,.371+.186*cos(3*j),0,0,PI*2);g.fill();
      }
      for(const [x,y,r] of [[3.351,4.499,.107],[2.581,4.148,.126],[3.444,3.065,.14],[1.246,4.415,.106],[.668,2.879,.099]]){
        g.beginPath();
        for(let i=0;i<8;i++){
          const a=PI*i/4,l=i%2?r*.347:r;
          g.lineTo(x*d+l*sin(a)*.81,y+l*cos(a));
        }
        g.fill();
      }
    }
    g.globalAlpha=.875;g.lineCap='round';g.strokeStyle='#ffffff';g.lineWidth=.068;
    g.setLineDash([.008,.14]);
    for(const t of tracks)for(const a of [0,PI]){
      g.beginPath();g.arc(t.x,t.y,span,a-tilt,a+tilt);g.stroke();
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x95a2b1,roughness:.73});
  });
}

function cabinet(s:Scene,tracks:Run['tracks']) {
  shade(s.root,2.1,0,.011,0).scale.set(10,3.173,1);
  const print=part(sharedGeometry('marble:paper',()=>new T.PlaneGeometry(7.68,4.32)),fairground(tracks),0,2.62,-.228);
  print.castShadow=false;
  s.root.add(print);
  s.root.add(cast('marble:frame',g=>{
    g.add(block(0x1470b7,0,2.536,-.523,8.371,4.972,.526,.264),
      block(gold,0,2.536,-.445,8.224,4.865,.385,.194),
      block(0xffe59e,0,2.614,-.331,7.722,4.465,.193,.038),
      block(0x143781,0,.153,0,8.371,.303,1.293,.139),
      block(0x149cd4,0,.28,0,8.211,.158,1.217,.078),
      block(blue,0,4.956,-.417,7.996,.223,.34,.069),
      block(0x41c5ff,0,4.938,-.242,7.933,.051,.038,.018));
    for(const x of [-lane,0,lane]){
      g.add(block(P.cream,x,.706,0,.168,.887,.459,.072));
    }
    for(const d of sides){
      g.add(block(gold,3.962*d,2.685,-.024,.239,4.526,.502,.118),
        oval(red,d*3.962,4.881,0,.239,.24,.267),
        block(cream,d*3.962,.415,-.047,.332,.395,.677,.134));
      for(let i=0;i<12;i++)g.add(oval(cream,d*3.962,.831+.326*i,.221,.055,.055,.028,8));
    }
  }));
}

function hopper(s:Scene){
  const cart=group(s.root,0,5.535,0,'drop');
  handle(cart,0,0,0,.894,.899,.617);
  cart.add(cast('marble:cart',g=>{
    g.add(turned(red,[[0,-.777],[.426,-.777],[.477,-.738],[.451,-.637],[.612,-.462],[.6,-.393],[0,-.393]],30),
      band(gold,-.438,.584,.059),band(cream,-.698,.426,.029),
      oval(gold,0,.563,0,.331,.099,.331),oval(red,0,.689,0,.154,.138,.154));
    for(const d of sides){
      g.add(oval(ink,.541*d,-.472,-.297,.149,.149,.094),oval(gold,.541*d,-.472,-.217,.082,.082,.044));
    }
  }));
  const dome=part(geo.ball(32),glass(0xa9ecff,.254),0,0,0,.689,.649,.686);
  dome.castShadow=false;
  cart.add(dome,
    oval(P.white,-.391,.276,.479,.151,.061,.023).rotateY(-.674).rotateZ(.688),
    oval(P.white,-.527,.095,.427,.048,.056,.024).rotateY(-.757));
  const stock=group(cart,0,-.051,0);
  stock.add(cast('marble:stock',g=>{
    for(let i=0;i<12;i++){
      const a=i*.4*PI+(i<5?0:.628), d=i<10 ? .331 : 0;
      const y=i<5 ? -.194 : i<10 ? .154 : i===10 ? .347 : .017;
      g.add(oval(palette[i%6],d*sin(a),y,d*cos(a),.193,.193,.193,14));
    }
  }));
  return {cart,stock};
}

function paddles(s:Scene,run:Run){
  const bars=run.tracks.map((t,i)=>{
    const arm=group(s.root,t.x,t.y,0,'flip'+i);
    const color=[red,blue,0x8846c8][i];
    handle(arm,0,0,0,1.263,.471,.429);
    arm.add(cast('marble:bar'+i,g=>{
      g.add(block(color,0,0,0,2*(span+.104),.208,.441,.103),
        block(cream,0,-.036,.217,1.995,.037,.034,.015),
        oval(gold,0,0,.227,.287,.287,.131),star(0,0,.389,.294,P.white));
      for(const d of sides){
        g.add(oval(color,d*.932,0,.187,.138,.138,.112),oval(cream,d*.932,0,.275,.062,.062,.034,10));
      }
    }));
    arm.rotation.z=t.angle;
    return arm;
  });
  const flower=group(s.root,0,2.273,0,'flower');
  handle(flower,0,0,0,.582,.582,.378);
  flower.add(cast('marble:paddle',g=>{
    for(let i=0;i<4;i++){
      const leaf=group(g);
      leaf.rotation.z=i*PI/2;
      leaf.add(block(aqua,0,.199,0,.19,.631,.398,.038),
        oval([P.sun,red,blue,0xff72dd][i],0,.326,.218,.121,.199,.105,12));
    }
    g.add(oval(cream,0,0,.259,.184,.184,.118),oval(gold,0,0,.357,.114,.114,.051));
  }));
  const pin=cast('marble:pin',g=>{
    g.add(part(geo.cyl(.938,.938,1.718,12),plastic(0x067fac),0,0,-.14).rotateX(PI/2),
      oval(cream,0,0,.729,1,1,.463,10),oval(0xff800e,0,0,1.072,.682,.682,.285,10));
  });
  const pins=s.batch(run.pins.length,pin.geometry,pin.material as T.Material);
  pins.castShadow=true;
  return {bars,flower,pins};
}

function catcher(s:Scene,i:number){
  const frog=group(s.root,bucketX(i),.238,.102,'frog'+i);
  handle(frog,0,.448,.074,.969,.553,.496);
  const color=shell[i];
  frog.add(cast('marble:frog'+i,g=>{
    g.add(oval(color,0,.343,-.024,.909,.438,.187,24),
      oval(0x621844,0,.381,.049,.736,.333,.187,24),
      oval(0xff6591,0,.232,.229,.416,.157,.071),
      oval(color,0,.156,.071,.839,.177,.382,20),
      oval(gold,0,.126,.46,.163,.163,.074,16));
    for(const d of sides){
      g.add(oval(color,.501*d,.661,.126,.299,.286,.226),
        oval(color,.69*d,.398,.12,.195,.215,.169),
        oval(0xff8b81,.707*d,.374,.276,.096,.064,.043,10));
      for(let k=-1;k<=1;k++){
        g.add(oval(color,.588*d+k*.115,.097,.349,.091,.091,.15,10));
      }
    }
  }));
  const eyes=group(frog,0,.687,.279);
  eyes.add(cast('marble:eyes',g=>{
    for(const d of sides){
      g.add(oval(P.white,.501*d,0,0,.219,.214,.124));
    }
  }));
  const pupils=group(eyes);
  pupils.add(cast('marble:pupils',g=>{
    for(const d of sides){
      g.add(oval(ink,.484*d,.021,.112,.098,.111,.061,12),
        oval(P.white,.484*d-.035,.067,.164,.034,.034,.018,8));
    }
  }));
  const lip=oval(color,0,.211,.336,.632,.132,.091,20);
  const pearl=oval(P.cream,0,.126,.501,.117,.117,.076);
  eyes.traverse(o=>{o.castShadow=false;});
  lip.castShadow=pearl.castShadow=false;
  frog.add(lip,pearl);
  return {frog,eyes,pupils,lip,pearl,kick:0,stored:-1};
}

function marbles(s:Scene){
  const cores=s.batch(limit,geo.ball(18),plastic(0xffffff,{rough:.132}));
  const stripes=s.batch(limit,geo.ring(.993,.077,18),plastic(P.white));
  const glints=s.batch(limit,geo.ball(8),plastic(P.white,{glow:.24}));
  // A milky rim separates the moving glass from the pegs and star
  // pivots. Tiny trailing beads trace actual bounces, including reversals.
  const rims=s.batch(limit,geo.ring(1.015,.108,18),plastic(P.cream,{glow:.23}));
  const trail=s.batch(limit*3,geo.ball(8),plastic(P.white,{glow:.18}));
  rims.name='marble-rims'; trail.name='marble-trail';
  const m=new T.Object3D(), color=new T.Color();
  const groups=[cores,stripes,glints,rims];
  for(const group of groups)group.count=0;
  return (balls:Ball[],dt:number,still:boolean)=>{
    let traces=0;
    balls.forEach((b,i)=>{
      const r=b.held?R*1.147:R, z=b.held ? .534 : .214;
      m.position.set(b.x,b.y,z);m.scale.setScalar(r);
      m.rotation.set(0,0,0);m.updateMatrix();
      cores.setMatrixAt(i,m.matrix);cores.setColorAt(i,color.setHex(b.color));
      m.rotation.x=-.183; m.updateMatrix();
      rims.setMatrixAt(i,m.matrix);
      m.rotation.set(1.276,0,b.angle,'ZXY');m.updateMatrix();
      stripes.setMatrixAt(i,m.matrix);
      m.position.set(b.x-r*.38,b.y+r*.46,z+.802*r);
      m.rotation.set(-.447,-.491,0);m.scale.set(.192*r,.131*r,.065*r);m.updateMatrix();
      glints.setMatrixAt(i,m.matrix);
      const path=b.trail;
      b.sample+=dt;
      if(b.sample>=.034){
        path.copyWithin(2,0,4);path[0]=b.x;path[1]=b.y;
        b.sample%=.034;
      }
      if(still||b.held)return;
      for(let k=0;k<6;k+=2){
        if(hypot(b.x-path[k],b.y-path[k+1])<R*1.17)continue;
        m.position.set(path[k],path[k+1],.093);m.scale.setScalar(.095-k*.013);
        m.updateMatrix();trail.setMatrixAt(traces++,m.matrix);
      }
    });
    trail.count=traces;
    if(traces)trail.instanceMatrix.needsUpdate=true;
    for(const group of groups){
      group.count=balls.length;
      if(balls.length)group.instanceMatrix.needsUpdate=true;
    }
    if(cores.instanceColor)cores.instanceColor.needsUpdate=true;
  };
}

interface Hand {
  x:number;lastX:number;bar:number;side:number;ball?:Ball;lastMove:number;
  next:number;offset:number;slider:boolean;wheel:boolean;touched:Set<number>;
}

export function make(ctx:PlayContext):Activity{
  const s=new Scene(ctx);
  const frogs=shell.map((_,i)=>catcher(s,i));
  const {cart,stock}=hopper(s);
  const render=marbles(s);
  let elapsed=0,remain=0,noise=0,seq=0,bonus=0,rumble=0,moveTo=0;
  let clear:ReturnType<typeof confetti>|undefined;
  const game=run((i,color)=>{
    const f=frogs[i];f.kick=1;f.stored=color;
    f.pearl.material=plastic(color);
    if(noise<.06){ctx.sound('pop');noise=.213;}
    if(frogs.every(f=>f.stored!==-1)){
      bonus=1.47;
      clear?.();clear=confetti(s.root,at(0,4.953,.397),{stars:true,n:27,power:2.33});
      ctx.sound('giggle');
      for(const f of frogs)f.stored=-1;
    }
    save();
  },force=>{
    if(!noise&&force>1.44){
      audio.material('glass',clamp(force*.117,.29,.92));noise=.123;
    }
  });
  const {balls,pins,tracks,wheel}=game;
  // Settled switches, hopper and the four frogs' catches. Never resume a
  // shower of moving balls or launch a held one on a later visit.
  function save(){
    remember('marbles',[Math.round(moveTo*1000),...tracks.map(t=>t.target<0?-1:1),
      ...frogs.map(f=>palette.indexOf(f.stored))]);
  }
  const saved=recall('marbles');
  if(Array.isArray(saved) && saved.length===8 && saved.every(Number.isInteger) &&
    abs(saved[0])<=3134 && saved.slice(1,4).every(n=>abs(n)===1) &&
    saved.slice(4).every(i=>i>=-1 && i<palette.length)){
    cart.position.x=moveTo=saved[0]/1000;
    tracks.forEach((track,i)=>{ track.angle=track.target=tilt*saved[i+1]; });
    frogs.forEach((frog,i)=>{
      const colour=palette[saved[4+i]];
      if(colour!=null) {
        frog.stored=colour;
        frog.pearl.material=plastic(colour);
      }
    });
  }
  cabinet(s,tracks);
  const {bars,flower,pins:pegs}=paddles(s,game);
  const matrix=new T.Matrix4();
  const targets=[cart,...bars,flower,...frogs.map(f=>f.frog)];
  const hands=new Map<number,Hand>();
  const queue:number[]=[];

  function drop(x:number){
    if(balls.length+queue.length>=limit||queue.length>=4)return;
    moveTo=cartX(x);queue.push(moveTo);
  }
  function release(x:number){
    const n=seq++;
    // The first marble rolls across a red bar. Lead with green glass.
    balls.push(ball(x,dropY,.431*sin(n*2.409+.434),-.347,palette[(n+1)%palette.length]));
    rumble=1;
    if(!noise){audio.chime('pop');noise=.155;}
  }
  function launch(i:number){
    if(balls.length+queue.length>=limit)return;
    const f=frogs[i];
    const color=f.stored!==-1?f.stored:palette[(seq++)%palette.length];
    balls.push(ball(bucketX(i),lip+.19,(1.5-i)*.88,10.53,color));
    f.kick=1;f.stored=-1;f.pearl.material=plastic(P.cream);
    save();
    ctx.sound('boing');
  }
  function flip(i:number){
    const t=tracks[i];
    t.target=t.target<0?tilt:-tilt;t.kick=1;
    audio.material('wood',.67);
  }
  function touchBar(p:Point){
    return tracks.findIndex(t=>abs(p.x-t.x)<1.208&&abs(p.y-t.y-(p.x-t.x)*Math.tan(t.angle))<.454);
  }
  function down(p:Touch){
    const frog=frogs.findIndex(f=>f.frog.userData.pick===p.key);
    if(frog!==-1){launch(frog);return;}
    const slider=p.key==='drop';
    const grabbed=slider?undefined:balls.find(b=>!b.held&&hypot(b.x-p.x,b.y-p.y)<.379);
    const bar=p.key?bars.findIndex(b=>b.userData.pick===p.key):touchBar(p);
    const dx=bar===-1?0:p.x-tracks[bar].x;
    const h:Hand={bar,x:p.x,lastX:p.x,ball:grabbed,lastMove:elapsed,next:elapsed+.315,
      side:abs(dx)<.174?0:Math.sign(dx),offset:slider?cart.position.x-p.x:0,slider,
      wheel:p.key==='flower',touched:new Set()};
    hands.set(p.id,h);
    if(grabbed){
      grabbed.held=true;grabbed.vx=0;grabbed.vy=0;audio.chime('boop');
    }else if(bar!==-1){
      h.touched.add(bar);flip(bar);drop(tracks[bar].x);
    }else if(h.wheel){
      wheel.speed=wheel.speed>0?-10:10;
      drop(0);audio.chime('boop');
    }else drop(p.x+h.offset);
  }
  function move(p:Touch){
    const h=hands.get(p.id);
    if(!h)return;
    if(h.ball){
      const b=h.ball;
      const x=clamp(p.x,R-width,width-R), y=clamp(p.y,lip+.126,dropY);
      const dt=clamp(elapsed-h.lastMove,.018,.087);
      b.vx=clamp((x-b.x)/dt,-8,8);
      b.vy=clamp((y-b.y)/dt,-8,8);
      b.x=x;b.y=y;b.stuck=0;
      h.lastMove=elapsed;
    }else if(h.bar!==-1){
      if(hypot(p.dx,p.dy)>.254){
        const t=tracks[h.bar];
        if(!h.side)h.side=p.x<t.x?-1:1;
        t.target=clamp((p.y-t.y)*h.side*1.12,-tilt,tilt);
      }
    }else if(h.wheel){
      wheel.speed=clamp((p.x-h.x)*-34+p.dy*3.15,-11,11);
    }else{
      if(!h.slider){
        const i=touchBar(p);
        if(i!==-1&&!h.touched.has(i)){flip(i);h.touched.add(i);}
      }
      moveTo=cartX(p.x+h.offset);
      if(abs(p.x-h.lastX)>.954&&elapsed+.171>h.next){
        drop(moveTo);h.next=elapsed+.23;h.lastX=p.x;
      }
    }
    h.x=p.x;
  }
  function up(p:Touch,cancelled:boolean){
    const h=hands.get(p.id);
    if(!h)return;
    if(h.bar!==-1&&!h.ball){
      const t=tracks[h.bar];
      t.target=t.target<0?-tilt:tilt;
    }
    if(h.ball){
      const b=h.ball;b.held=false;
      if(cancelled||reducedMotion()||elapsed-h.lastMove>.091){b.vx=0;b.vy=0;}
      if(!cancelled&&!reducedMotion()&&p.age<.36&&hypot(p.dx,p.dy)<.25){
        b.vy=7.851;audio.chime('boing');
      }
    }
    hands.delete(p.id);
    if(!cancelled)save();
  }
  return s.finish({
    pocketTint(finger) {
      const ball=finger===undefined?undefined:hands.get(finger)?.ball;
      return ball?.color ?? balls.at(-1)?.color ?? palette[(seq+1)%palette.length];
    },
    receive:kind=>({
      action:'drop',size:.683,
      to(out){cart.localToWorld(out.set(0,.19,.22));},
      onLand() {
        drop(cart.position.x);
        if (kind==='marble'||kind==='bead'){drop(-2.43);drop(2.43);}
      },
    }),
    targets:()=>targets,down,move,up,
    hint(){
      if(!seq||seq%3===2){
        const a=mark(cart);
        return [a,at(a.x>0?-2.456:2.456,a.y,0)];
      }
      const arm=bars[seq%3];
      return [mark(arm,0,0,.282)];
    },
    tick(t,dt){
      elapsed+=dt;noise=max(0,noise-dt);
      const still=reducedMotion();
      for(const h of hands.values()){
        if(h.ball||elapsed<h.next||still)continue;
        drop(h.bar!==-1?tracks[h.bar].x:h.wheel?0:h.x+h.offset);
        h.next=elapsed+.272;
      }
      const goal=queue[0]??moveTo;
      const range=goal-cart.position.x;
      if(still||abs(range)<dt*37){
        cart.position.x=goal;
        if(queue.length)release(queue.shift()!);
      }else cart.position.x+=Math.sign(range)*dt*37;
      remain+=dt*(still ? .735 : 1);
      while(remain>=step){game.advance(step);remain-=step;}
      bonus=max(0,bonus-dt);rumble=max(0,rumble-4*dt);
      stock.rotation.y=cart.position.x*.768;
      stock.position.y=-.051+(still?0:.079*sin(PI*rumble));
      tracks.forEach((track,i)=>{
        track.kick=max(0,track.kick-4*dt);
        bars[i].rotation.z=track.angle;
        bars[i].scale.y=1+(still?0:.184*sin(PI*track.kick));
      });
      flower.rotation.z=wheel.angle;
      pins.forEach((pin,i)=>{
        pin.kick=max(0,pin.kick-3*dt);
        const r=pin.r*(1+(still?0:.38*sin(PI*pin.kick)));
        pegs.setMatrixAt(i,matrix.makeScale(r,r,.231).setPosition(pin.x,pin.y,0));
      });
      pegs.instanceMatrix.needsUpdate=true;
      frogs.forEach((f,i)=>{
        f.kick=max(0,f.kick-dt*2.684);
        const chomp=still?0:sin(PI*f.kick);
        f.frog.scale.y=1+.126*chomp;
        f.lip.position.y=.211+chomp*.396;
        const blink=still?0:max(0,1-abs(((t+i*.649)%5.23)-2.51)/.108);
        f.eyes.scale.y=1-.81*max(chomp,blink);
        const x=bucketX(i);
        let distance=Infinity,fx=cart.position.x;
        for(const b of balls){
          const d=(b.x-x)**2+(b.y-.976)**2;
          if(d<distance){distance=d;fx=b.x;}
        }
        f.pupils.position.x=.061*clamp(fx-x,-1,1);
        f.frog.position.y=.238+(bonus&&!still ? .147*abs(sin(t*9+i)) : 0);
        if(!bonus&&f.stored===-1)f.pearl.material=plastic(P.cream);
      });
      render(balls,dt,still);
    },
    dispose(){clear?.();},
  });
}
