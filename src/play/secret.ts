import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, felt, heartGeo, reducedMotion, ease } from '../world/kit';
import { Scene, TAU, clamp, shade } from './land-kit';
import { at, box, disc, orb, ring, star } from './network-kit';
import type { Activity, Touch } from './types';

const { sin, cos, PI, abs, min, max } = Math;

function hole(shape: T.Shape, x: number, y: number, r: number) {
  const path = new T.Path();
  path.absarc(x,y,r,0,TAU,true);
  shape.holes.push(path);
}

// The face and the teeth are a single solid. All three wheels share the same pitch.
function gear(teeth: number) {
  const shape = new T.Shape(), pitch = TAU / teeth, r = teeth * .077;
  for (let i=0; i<teeth; i++) {
    for (const [shift, radius] of [[-.33,r-.09],[-.17,r+.07],[.17,r+.07],[.33,r-.09]]) {
      const a = (i+shift)*pitch;
      if (!i && shift===-.33) shape.moveTo(radius*cos(a), radius*sin(a));
      else shape.lineTo(radius*cos(a), radius*sin(a));
    }
  }
  shape.closePath();
  for (let i=0; i<5; i++) hole(shape, .56*r*cos(i*TAU/5), .56*r*sin(i*TAU/5), .16*r);
  return new T.ExtrudeGeometry(shape, {depth:.16, bevelSize:.024, bevelThickness:.03, bevelSegments:2, curveSegments:6});
}

function helper(g: T.Group, i: number) {
  const c = [0xff5b92,0x37deb0,0xa378ff][i];
  const head = at(g), hat = at(head,0,.35);
  orb(head,c,0,0,0,.54,.52,.42);
  orb(hat,P.peach,0,.02,0,.52,.33,.44);
  orb(hat,P.sun,0,-.01,.11,.61,.09,.49);
  orb(hat,P.sun,0,.16,.17,.09,.21,.27);
  star(hat,0,.13,.44,.21,P.cream);
  const eyes = at(head,0,.05,.41);
  for (const side of [-1,1]) {
    orb(eyes,P.ink,.205*side,0,-.015,.075,.118,.064);
    orb(eyes,P.white,.205*side-.013,.041,.033,.026);
    orb(head,0xff9788,.33*side,-.09,.323,.104,.06,.055);
  }
  const mouth = orb(head,P.ink,0,-.14,.414,.064,.082,.041);
  const paws = [-1,1].map(side=>orb(g,P.cream,.35*side,-.5,.91,.145,.16,.13));
  return {head,hat,eyes,mouth,paws};
}

export function inside(s: Scene): Activity {
  const mat = at(s.root,0,2.88,0,'flip');
  const front = at(mat,0,0,.24), back = at(mat,0,0,-.24);
  back.rotation.x = PI;
  shade(s.root,3.1,0,.02,0);
  disc(mat,P.red,0,0,0,2.67,.43).rotation.x = PI/2;
  ring(mat,P.sun,0,0,0,2.66,.08);
  for (const panel of [front,back]) {
    const rightSide = panel===front;
    panel.add(part(geo.cyl(2.58,2.58,.12,80),felt(rightSide ? 0x29c6a4 : P.ink)).rotateX(PI/2));
    ring(panel,P.cream,0,0,.005,2.58,.09);
  }

  // Stitching around a big Bear patch and two soft pull loops sewn to the edges.
  const stitches = s.batch(52,geo.ball(8),felt(P.cream),front);
  const pin = new T.Object3D();
  for (let i=0; i<52; i++) {
    const a=i*TAU/52;
    pin.position.set(2.35*cos(a),2.35*sin(a),.064); pin.rotation.z=a;
    pin.scale.set(.03,.094,.027); pin.updateMatrix(); stitches.setMatrixAt(i,pin.matrix);
  }
  const loops = [-1,1].map(side=>{
    const handle = at(mat,side*2.92);
    ring(handle,P.red,0,0,0,.52,.19);
    ring(handle,P.sun,0,0,0,.49,.135);
    box(handle,P.red,-.33*side,0,0,.32,1.27,.36,.14);
    return handle;
  });
  const bear = at(front,0,.08,.11);
  const fur = 0xce722f;
  for (const side of [-1,1]) {
    orb(bear,fur,side*.99,.75,.02,.57,.57,.2);
    orb(bear,P.tan,side*.99,.75,.2,.36,.36,.08);
    star(front,side*1.63,-.89,.14,.61,side===1?P.sun:P.pink).rotation.z=-.22*side;
  }
  orb(bear,fur,0,0,.1,1.37,1.25,.28);
  const eyes = at(bear,0,.12,.37);
  for (const side of [-1,1]) {
    orb(eyes,P.ink,.57*side,0,0,.12,.17,.07);
    orb(eyes,P.cream,.57*side-.022,.048,.051,.04);
    orb(bear,0xff9485,.88*side,-.23,.326,.191,.106,.065);
  }
  orb(bear,P.tan,0,-.4,.37,.636,.478,.131);
  orb(bear,P.ink,0,-.242,.495,.237,.15,.092);
  bear.add(part(geo.smile(),plastic(P.ink),0,-.49,.5,.173).rotateZ(PI));
  const heart = part(heartGeo(),plastic(P.red),0,-1.64,.18,.84);
  front.add(heart);
  star(front,0,1.68,.24,.87);

  const small = gear(9), large = gear(12);
  const crew = [-1,0,1].map((side,i)=>{
    const hub = at(back,side*1.617,-.56,.34,'work'+i);
    const wheel = part(side ? small : large,plastic([P.sun,0xff4265,0x25baff][i]));
    hub.add(wheel);
    orb(hub,P.ink,0,0,.22,.212,.212,.109);
    orb(hub,P.cream,0,0,.303,.144,.144,.071);
    box(hub,P.ink,0,0,.37,.17,.046,.039);
    const g = at(back,side*1.47,0,.21,'work'+i);
    if (!side) g.scale.setScalar(1.18);
    return { hub, g, ...helper(g,i), side, bounce:0 };
  });
  for (let i=0; i<5; i++) {
    const x=(i-2)*.435;
    orb(back,[P.red,P.peach,P.sun,P.mint,P.sky][i],x,-1.93+.22*x*x,.11,.119);
  }
  const lamp = star(back,0,2,.14,.66);
  let flip=0, open=false, work=0, angle=0, speed=0, play=0;
  let finger: number | undefined, pulled=0;
  function start() {
    open=!open;
    if (open) { work=3.5; speed=1.7; play=0; }
    audio.chime(open?'boing':'whoosh');
  }
  function run(p: Touch) {
    const i = p.key.startsWith('work') ? Number(p.key.slice(-1)) : p.x<-.9?0:p.x>.9?2:1;
    crew[i].bounce=1;
    work=3.4; speed=min(8,speed+3.1); play++;
    audio.chime(['squeak','bonk','boop'][i] as 'squeak'|'bonk'|'boop');
  }
  return {
    down(p) { if (finger==null) { finger=p.id; pulled=0; } },
    move(p) {
      if (finger===p.id) pulled=max(pulled,Math.hypot(p.dx,p.dy));
    },
    up(p,cancelled) {
      if (finger!==p.id) return;
      finger=undefined;
      if (!cancelled) {
        const edge = abs(p.x)>2.32 || p.y<1.04 || p.y>4.72;
        if (!open || edge || max(pulled,Math.hypot(p.dx,p.dy))>.365) start();
        else run(p);
      }
      pulled=0;
    },
    hint:()=>open && !play ? [{x:0,y:2.13}] : [{x:2.87,y:2.98},{x:2.58,y:4.7}],
    tick(t,dt) {
      const still=reducedMotion();
      const target = open?1:0;
      const goal = target + (1-2*target)*min(.9,pulled*.32);
      flip=still?target:flip+clamp(goal-flip,-dt*1.81,dt*1.81);
      const turn = ease.inOut(flip);
      mat.rotation.x = -.74- (PI-.55)*turn+.042*sin(t*2.4);
      mat.position.y=2.88+.42*sin(turn*PI)+.115*sin(t*2);
      front.visible=turn<.64; back.visible=turn>.16;
      loops.forEach(loop=>loop.scale.setScalar(1+.08*sin(4*t)));
      heart.scale.setScalar(.84+.11*sin(t*4));
      eyes.scale.y=.1+.9*min(1,abs((t+1)%3.8-.52)*12);
      if (!back.visible) return;
      work=max(0,work-dt);
      speed+=(work>0?2.2-speed:-speed)*(1-Math.exp(-2.4*dt));
      if (!still) angle+=speed*dt;
      else angle=play*.43;
      const awake=clamp(work*2,0,1);
      lamp.scale.setScalar(.55+awake*(.22+.1*sin(angle*4)));
      crew.forEach(({g,head,hub,hat,eyes,mouth,paws,side},i)=>{
        crew[i].bounce=max(0,crew[i].bounce-2.3*dt);
        const jump=still?0:sin(PI*crew[i].bounce);
        const phase=angle*3+i*2;
        hub.rotation.z=side ? PI/9-angle*4/3 : angle;
        g.position.y=(side?.41:.71)+.36*jump+.12*awake+.068*sin(phase)*awake;
        head.rotation.z=(1-awake)*.36+awake*.08*sin(phase);
        head.position.y=.06*sin(t*2+i)*(1-awake);
        hat.position.y=.35+jump*.19;
        eyes.scale.y=.12+.88*awake;
        mouth.scale.y=.024+.07*awake+.045*jump;
        for (let j=0; j<2; j++) {
          paws[j].position.y=-.52+awake*.16*sin(phase+j*PI);
          paws[j].position.x=(j?1:-1)*.316+.093*awake*cos(phase+j*PI);
        }
      });
    }
  };
}

// Cut semicircular bites out of the actual silhouette. The untouched Swiss-cheese
// holes belong to their original lobes, so a bite takes its own holes away too.
const count = 7, radius = 2.27, sector = TAU/count;
function wheelOfCheese(eaten: Set<number>) {
  const shape = new T.Shape();
  const half = sector*.427;
  for (let i=0; i<count; i++) {
    const a = i*sector;
    if (eaten.has(i)) {
      const x=radius*cos(half), r=radius*sin(half);
      shape.absarc(x*cos(a),x*sin(a),r,a-PI/2,a-PI*1.5,true);
    } else {
      shape.absarc(0,0,radius,a-half,a+half,false);
      hole(shape,1.72*cos(a+.08),1.72*sin(a+.08),i%2?.244:.176);
    }
    shape.absarc(0,0,radius,a+half,a+sector-half,false);
  }
  shape.closePath();
  hole(shape,-.41,.57,.308);
  hole(shape,.626,.295,.184);
  hole(shape,.18,-.43,.336);
  hole(shape,-.828,-.318,.156);
  hole(shape,.91,-.49,.115);
  return new T.ExtrudeGeometry(shape,{depth:.63,curveSegments:8,bevelSegments:3,bevelThickness:.06,bevelSize:.046});
}

function moonMouse(parent: T.Object3D) {
  const g = at(parent), head=at(g,0,.45), eyes = at(head,0,.04,.673);
  const c=0xb0a2ee, lilac=0xe7d8ff;
  const tail=part(geo.smile(),plastic(P.pink),.87,-.47,-.05,.52);
  tail.rotation.z=-1.24;
  g.add(tail);
  orb(g,c,0,-.446,0,.65,.781,.58);
  orb(g,lilac,0,-.554,.23,.512,.58,.422);
  orb(head,c,0,0,0,1.02,.833,.719);
  for (const side of [-1,1]) {
    orb(head,c,.815*side,.594,0,.55,.55,.236);
    orb(head,0xff93bb,.815*side,.594,.13,.426,.426,.148);
    orb(head,0xffbec7,.842*side,.559,.187,.271,.279,.12);
    orb(head,P.pink,.614*side,-.19,.53,.208,.147,.098);
    orb(eyes,P.ink,.39*side,0,-.002,.122,.157,.078);
    orb(eyes,P.cream,.39*side-.02,.044,.051,.042);
    orb(head,P.ink,.38*side,.245,.693,.209,.062,.058).rotation.z=.44*side;
    for(const offset of [-1,1]) {
      orb(head,P.ink,.898*side,-.29+.113*offset,.617,.323,.022,.025).rotation.z=.17*side*offset;
    }
    orb(g,P.pink,.458*side,-1.035,.242,.292,.19,.366);
    orb(g,c,.33*side,-.43,.651,.403,.189,.186).rotation.z=.36*side;
    orb(g,lilac,.194*side,-.50,.781,.197,.14,.122);
    box(head,P.white,.082*side,-.469,.694,.162,.22,.086,.035);
  }
  orb(head,0xf6246d,0,-.131,.819,.173,.12,.14);
  orb(head,P.white,-.046,-.092,.941,.033);
  head.add(part(geo.smile(),plastic(P.ink),0,-.438,.764,.158));
  return {g,head,eyes,tail};
}

export function cheese(s: Scene): Activity {
  s.ctx.sky(0x32367e);
  const moon=at(s.root,0,3.06,0), eaten=new Set<number>();
  shade(s.root,2.3,0,.02,0);
  const cheese = new T.Mesh(wheelOfCheese(eaten),[
    plastic(0xffde43,{glow:.11}),plastic(0xff9d0f,{glow:.04}),
  ]);
  cheese.position.z=-.31; moon.add(cheese);
  // A dark toasted layer down in the holes gives the wheel a warm orange core.
  const core=disc(moon,0xe57417,0,0,-.19,1.17,.08);
  core.rotation.x=PI/2;
  const mouse=moonMouse(s.root);
  const stars = Array.from({length:12},(_,i)=>{
    const a=TAU*i/12;
    const r=i%3===1?.76:.35;
    const m=star(s.root,3.92*cos(a),3.06+2.91*sin(a),-1.08,r,i%3?P.sun:P.cream);
    return {m,r};
  });
  // Recycle a small pool of cheese crumbs, including when several fingers nibble at once.
  const chips = s.batch(48,geo.ball(8),plastic(0xffdd3d));
  const crumbs = Array.from({length:48},()=>({v:new T.Vector3(),p:new T.Vector3(),life:0}));
  const pin = new T.Object3D();
  let next=0, recoil=0, show=0, reset=0, empty=false;
  function rebuild() {
    const old=cheese.geometry;
    cheese.geometry=wheelOfCheese(eaten);
    old.dispose();
  }
  function bite(p: Touch) {
    if (empty) {
      empty=false; eaten.clear(); rebuild(); reset=1;
      audio.chime('boing');
      return;
    }
    const dx=p.x,dy=p.y-moon.position.y;
    let target=-1, best=-Infinity;
    for (let i=0; i<count; i++) if (!eaten.has(i)) {
      const score=dx*cos(i*sector)+dy*sin(i*sector);
      if (score>best) { best=score; target=i; }
    }
    if (target<0) empty=true;
    else { eaten.add(target); rebuild(); }
    recoil=1; reset=0;
    if (eaten.size===5) s.ctx.sound('giggle');
    else audio.chime(empty?'squeak':'pop');
    if (reducedMotion()) return;
    const a=target*sector;
    for(let i=0; i<(empty?28:13); i++){
      const chip=crumbs[next++%crumbs.length];
      chip.life=.55+Math.random()*.29;
      chip.p.set(empty?0:1.71*cos(a),moon.position.y+(empty?0:1.71*sin(a)),.62);
      chip.v.set(6*Math.random()-3,1.5+4*Math.random(),2*Math.random());
    }
  }
  const held=new Map<number,{x:number;y:number}>();
  return {
    targets:()=>[],
    down(p){ held.set(p.id,{x:p.x,y:p.y}); bite(p); },
    up(p){ held.delete(p.id); },
    move(p){
      const last=held.get(p.id);
      if (!last || Math.hypot(last.x-p.x,last.y-p.y)<1.21) return;
      last.x=p.x; last.y=p.y; bite(p);
    },
    hint(){
      if (empty || eaten.size===count) return [{x:0,y:3.12}];
      let i=1;
      while(eaten.has(i)) i=(i+1)%count;
      return [{x:1.81*cos(i*sector),y:moon.position.y+1.81*sin(i*sector)}];
    },
    tick(t,dt){
      const still=reducedMotion();
      recoil=max(0,recoil-dt*2.65);
      reset=max(0,reset-dt*1.69);
      show=eaten.size<5?0:still?1:min(1,show+dt*2.3);
      const kick=still?0:recoil*sin(10*recoil);
      moon.visible=!empty;
      moon.position.y=3.06+.142*sin(1.64*t);
      moon.rotation.set(-.17+.066*sin(t),-.23+.112*sin(t*1.33)+.21*kick,.035*sin(t));
      moon.scale.setScalar((still?1:ease.back(1-reset))*(1+.102*kick));
      mouse.g.visible=show>0;
      if (show>0) {
        mouse.g.position.set(0,moon.position.y-.24+.091*sin(3*t),.93);
        mouse.g.scale.setScalar(ease.back(show)*(empty?1.4:.91));
        mouse.head.rotation.z=.095*cos(3*t)+kick*.25;
        mouse.eyes.scale.y=.13+.87*min(1,abs((t+.75)%3.52-.17)*12);
        mouse.tail.rotation.z=-1.22+.31*sin(4*t);
      }
      stars.forEach(({m,r},i)=>{
        m.scale.setScalar(r*(1+.25*sin(t*2+i*3)));
        m.rotation.z=sin(1.4*t+i)*.39;
      });
      let n=0;
      for (const chip of crumbs) {
        chip.life-=dt;
        if(chip.life<=0) continue;
        chip.v.y-=16*dt; chip.p.addScaledVector(chip.v,dt);
        if(chip.p.y<0) { chip.p.y=0; chip.v.y=abs(chip.v.y)*.5; }
        pin.position.copy(chip.p); pin.rotation.z=chip.life*11;
        pin.scale.set(.088,.117,.092).multiplyScalar(min(1,chip.life*3));
        pin.updateMatrix(); chips.setMatrixAt(n++,pin.matrix);
      }
      chips.count=n; chips.visible=n>0;
      if(n) chips.instanceMatrix.needsUpdate=true;
    },
  };
}
