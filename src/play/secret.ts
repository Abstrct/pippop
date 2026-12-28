import * as T from 'three';
import { cutout, turned } from '../world/craft';
import { audio } from '../core/audio';
import { P, geo, part, plastic, felt, heartGeo, reducedMotion, ease } from '../world/kit';
import { Scene, TAU, clamp, shade, studs, cord } from './land-kit';
import { at, box, disc, orb, ring, star } from './network-kit';
import { detail, screw } from './network-finish';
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
    for (const [shift, radius] of [[-.32,r-.103],[-.155,r+.063],[.155,r+.063],[.32,r-.103]]) {
      const a = (i+shift)*pitch;
      if (!i && shift===-.32) shape.moveTo(radius*cos(a), radius*sin(a));
      else shape.lineTo(radius*cos(a), radius*sin(a));
    }
  }
  shape.closePath();
  for (let i=0; i<5; i++) hole(shape, .56*r*cos(i*TAU/5), .56*r*sin(i*TAU/5), .16*r);
  return new T.ExtrudeGeometry(shape, {depth:.186, bevelSize:.017, bevelThickness:.031, bevelSegments:3, curveSegments:7});
}

function helper(g: T.Group, i: number) {
  const c = [0xff5b92,0x37deb0,0xa378ff][i];
  const head = at(g), hat = at(head,0,.35);
  orb(head,c,0,0,0,.54,.52,.42);
  detail(hat, 'worker-cap', cap=>{
    orb(cap,P.peach,0,.04,0,.54,.344,.458);
    orb(cap,P.sun,0,-.01,.067,.626,.084,.527);
    orb(cap,P.sun,0,.16,.16,.087,.238,.295);
    orb(cap,0xa34a19,0,.145,.45,.156,.16,.078);
    orb(cap,P.cream,0,.143,.493,.132,.131,.061);
    orb(cap,0x8bd9ff,0,.144,.535,.078,.08,.039);
    for(const d of [-1,1])orb(cap,P.sun,d*.285,.098,.344,.034,.149,.064).rotation.z=.32*d;
  });
  orb(g,c,0,-.365,-.073,.366,.321,.314);
  const eyes = at(head,0,.05,.41);
  detail(eyes,'foreman-eyes',o=>{
    for (const d of [-1,1]) {
      orb(o,P.ink,.205*d,0,-.015,.075,.118,.064);
      orb(o,P.white,.205*d-.013,.041,.033,.026);
    }
  });
  for(const d of [-1,1])orb(head,0xff9788,.33*d,-.09,.323,.104,.06,.055);
  const mouth = orb(head,P.ink,0,-.14,.414,.064,.082,.041);
  const sleeves = [-1,1].map(side=>orb(g,c,.331*side,-.388,.429,.111,.129,.43));
  const paws = [-1,1].map(side=>{
    const paw=at(g,.35*side,-.5,.836);
    detail(paw, 'mitt:'+side, m=>{
      orb(m,P.cream,0,0,0,.161,.151,.133);
      orb(m,P.cream,-side*.112,.048,-.008,.085,.086,.108);
      orb(m,0x135ad9,0,.084,-.099,.163,.086,.159);
    });
    return paw;
  });
  return {head,hat,eyes,mouth,paws,sleeves};
}

export function inside(s: Scene): Activity {
  // Both faces turn about the same brass spindle. Feet and sockets
  // stay on the drum while the red handles rotate around them.
  const height = 2.961;
  const mat = at(s.root,0,height,0,'flip');
  detail(s.root,'flip-stand',g=>{
    for(const d of [-1,1]){
      const leg=at(g,d*3.17,0,-.31);
      const foot=at(leg,0,0,.125);
      foot.add(turned(0x1355bb,[[0,.006],[.747,.006],[.815,.07],[.817,.137],[.762,.23],[.66,.263],[0,.263]],32),
        turned(0x029bf7,[[0,.259],[.682,.259],[.634,.352],[.443,.475],[.374,.582],[0,.582]],32));
      ring(foot,P.sun,0,.265,0,.692,.061).rotateX(PI/2);
      ring(foot,P.cream,0,.068,0,.785,.041).rotateX(PI/2);
      box(leg,0x1056ba,0,1.693,0,.698,2.769,.66,.267);
      box(leg,0x1097ff,0,1.623,.219,.574,2.317,.363,.172);
      box(leg,P.cream,0,1.49,.397,.235,1.369,.048,.021);
      for(const y of [1.067,1.506,1.945]) orb(leg,P.sun,0,y,.43,.082);
      orb(leg,0x114aa7,0,height-.062,.041,.498,.526,.427);
      disc(leg,P.sun,0,height,.34,.239,.914).rotateZ(PI/2);
      orb(leg,0x036fe2,0,height,.308,.321,.331,.269);
      star(leg,0,height,.553,.486,P.cream);
    }
  }).castShadow=true;
  for (const d of [-1,1]) shade(s.root,1.175,d*3.17,.018,-.105);
  const front = at(mat,0,0,.24), back = at(mat,0,0,-.24);
  back.rotation.x = PI;
  shade(s.root,2.78,0,.014,0);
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
    const handle = at(mat,side*3.17);
    detail(handle,'flip-loop'+side,g=>{
      ring(g,P.red,0,0,0,.52,.19);
      ring(g,P.sun,0,0,.134,.522,.079);
      box(g,P.red,-.525*side,0,0,.346,1.247,.493,.14);
      for (const d of [-1,1])screw(g,-.506*side,d*.35,.248,.073);
    });
    return handle;
  });
  const bear = at(front,0,.116,.11);
  const fur = 0xc06c35;
  detail(bear,'flip-stitches',g=>{
    for(const d of [-1,1]){
      orb(g,fur,d*1.018,.836,.06,.536,.539,.206);
      orb(g,0xffb278,d*1.018,.843,.203,.374,.379,.108);
    }
    orb(g,fur,0,0,.1,1.397,1.272,.30);
  },'plush');
  detail(front,'flip-badges',g=>{
    for(const side of [-1,1])
      star(g,side*1.63,-.89,.14,.61,side===1?P.sun:P.pink).rotation.z=-.22*side;
  });
  studs(s,bear,0xffbb81,41,i=>{
    const a=i*TAU/41;
    return [1.285*cos(a),1.167*sin(a),.221,.023,.058,.023,a];
  });
  const eyes = at(bear,0,.093,.376);
  detail(eyes,'flip-glass',g=>{
    for(const d of [-1,1]){
      orb(g,0x261535,.564*d,0,0,.154,.224,.096);
      orb(g,0x532850,.564*d,-.083,.041,.122,.124,.056);
      orb(g,P.white,.564*d-.041,.066,.083,.054);
      orb(g,P.cream,.564*d+.06,-.104,.084,.023);
    }
  });
  detail(bear,'flip-smile',g=>{
    for(const d of [-1,1]){
      orb(g,0xff9293,.934*d,-.214,.328,.197,.111,.067);
      for(let i=-1;i<=1;i++) orb(g,0xffd0b5,.934*d+i*.074,-.22+(i===0?.03:0),.393,.016);
      for(let i=0;i<8;i++){
        const a=i*PI/8;
        orb(g,0xd6925a,.597*d*cos(a),-.415+.454*sin(a)*d,.526,.013,.029,.011).rotation.z=a;
      }
    }
    orb(g,P.tan,0,-.415,.382,.701,.534,.276);
    orb(g,0x451934,0,-.281,.644,.247,.155,.137);
    orb(g,P.white,-.09,-.228,.769,.057,.03,.012);
    box(g,0x451934,0,-.48,.654,.048,.185,.037,.017);
    g.add(part(geo.smile(),plastic(0x451934),0,-.532,.642,.214).rotateZ(PI));
  });
  // Repeat the same brass keyhole on both faces. The red heart still
  // flips on its own, so finding the key is always optional.
  const keyhole=(g:T.Group,z:number)=>{
    disc(g,P.sun,0,0,z,.284,.064).rotateX(PI/2);
    ring(g,P.cream,0,0,z+.031,.25,.026);
    orb(g,P.ink,0,.059,z+.048,.104,.104,.022);
    disc(g,P.ink,0,-.063,z+.049,.043,.185,.092).scale.z=.239;
  };
  const heart = part(heartGeo(),plastic(P.red),0,-1.706,.18,.791);
  detail(heart,'workshop-lock',g=>keyhole(g,.142));
  front.add(heart);
  detail(bear,'flip-crown',g=>{
    const cap=at(g,0,1.18,.297);
    cap.scale.setScalar(.852);
    cap.add(cutout(P.sun,[[-.55,0],[-.717,.675],[-.318,.387],[0,.857],[.318,.387],[.717,.675],[.55,0]],.239,.046));
    box(cap,0xff9f12,0,.023,.043,1.231,.216,.273,.095);
    box(cap,P.sun,0,.065,.085,1.161,.113,.244,.05);
    for (const d of [-1,0,1]){
      orb(cap,P.sun,d*.711,d?.688:.862,0,.102);
      orb(cap,d?0x1baffd:P.red,d*.414,.227,.126,.096,.111,.065);
      orb(cap,P.cream,d*.414-.032,.27,.177,.033);
    }
  },'brass');

  const small = gear(9), large = gear(12);
  const crew = [-1,0,1].map((side,i)=>{
    const hub = at(back,side*1.617,-.56,.34,'work'+i);
    const wheel = part(side ? small : large,plastic([P.sun,0xff4265,0x25baff][i]));
    hub.add(wheel);
    detail(hub, 'worker-axle:'+i, p=>{
      ring(p,[0xff9b16,0xd53245,0x087ce5][i],0,0,.216,side?.25:.304,.029);
      orb(p,P.ink,0,0,.218,.223,.223,.122);
      if(side)screw(p,0,0,.316,.172);
      else keyhole(p,.315);
      const r=side?.393:.523;
      star(p,r*cos(PI*.6),r*sin(PI*.6),.225,side?.111:.162,P.cream);
    });
    const g = at(back,side*1.47,0,.21,'work'+i);
    if (!side) g.scale.setScalar(1.18);
    return { hub, g, ...helper(g,i), side, bounce:0 };
  });
  const bulbs=Array.from({length:5},(_,i)=>{
    const x=(i-2)*.435;
    return orb(back,[P.red,P.peach,P.sun,P.mint,P.sky][i],x,-1.93+.22*x*x,.11,.119);
  });
  studs(s,back,0x4477ae,43,i=>{
    const a=i*TAU/43;
    return [2.414*cos(a),2.414*sin(a),.064,.045];
  });
  const lamp = star(back,0,2.008,.413,.66);
  crew[1].hub.name='workshop-hub';
  let flip=0, open=false, work=0, angle=0, speed=0, play=0;
  let finger: number | undefined, pulled=0, press=0, dragged=false;
  const wheels=new Map<number,{i:number;radians:number;age:number}>();
  const axle=new T.Vector3();
  let winding=0, fanfare=0;
  function around(i:number,p:Touch){
    crew[i].hub.getWorldPosition(axle);
    return Math.atan2(p.y-axle.y+.099,p.x-axle.x);
  }
  function start() {
    open=!open;
    if (open) { work=3.5; speed=1.7; play=0; }
    audio.chime(open?'boing':'whoosh');
  }
  function run(i:number) {
    crew[i].bounce=1;
    work=3.4; speed=min(8,abs(speed)+3.1); play++;
    if(reducedMotion())angle+=.43;
    audio.material((['metal','wood','rubber'] as const)[i],.37+.057*speed);
  }
  return {
    receive(kind) {
      if(finger!=null)return;
      if(!open)start();
      if(kind!=='key')return {
        action:'bounce',returnToPocket:true,beats:3,size:.84,returnDelay:.25,
        to(out,i){
          if(open)back.localToWorld(out.set(crew[i].hub.position.x,-.56,1.3));
          else heart.localToWorld(out.set(0,0,.88));
        },
        onLand(i){if(open)run(i);},
      };
      // The miniature is the crank itself. Turn it with the hub, using the
      // bit at its foot as the pivot. A finger can stop it or reverse it.
      let origin:number|undefined;
      return {
        action:'ride',returnToPocket:true,size:1.07,
        to(out){
          if(!open){heart.localToWorld(out.set(0,0,.88));return;}
          const a=angle-(origin??angle);
          back.localToWorld(out.set(-.48*sin(a),-.56+.48*cos(a),1.27));
        },
        orient(r){r.set(mat.rotation.x+PI,0,angle-(origin??angle));},
        onLand(){
          if(!open)return;
          origin=angle;winding=4;fanfare=0;
          run(1);audio.material('metal',.61);
        },
        returnDelay:()=>open&&winding?Infinity:0,
      };
    },
    down(p) {
      if(finger!=null)return;
      const inside=abs(p.x)<2.32 && p.y>1.04 && p.y<4.72;
      if(open && (inside || p.key.startsWith('work'))) {
        const i=p.key.startsWith('work') ? +p.key.slice(-1) : p.x<-.9?0:p.x>.9?2:1;
        wheels.set(p.id,{i,radians:around(i,p),age:0}); run(i);
      } else if(!wheels.size) {
        finger=p.id; pulled=0; dragged=false;
        audio.material('wood',.58);
      }
    },
    move(p) {
      if (finger===p.id) {
        pulled=Math.hypot(p.dx,p.dy);
        dragged ||= pulled>.89;
      }
      const w=wheels.get(p.id);
      if(!w)return;
      const next=around(w.i,p),diff=next-w.radians;
      // Nine teeth on the small wheel drive twelve on the centre one.
      const delta=clamp(Math.atan2(sin(diff),cos(diff)),-.6,.6)*(w.i===1?1:-.75);
      angle+=delta;
      speed=clamp(delta/max(.012,p.age-w.age),-8,8);
      if(Math.floor(angle*12/TAU)!==Math.floor((angle-delta)*12/TAU))
        audio.material('metal',.19+.052*abs(speed));
      w.radians=next; w.age=p.age; work=3.4;
    },
    up(p,cancelled) {
      if(wheels.delete(p.id)) {if(cancelled)speed=0;return;}
      if (finger!==p.id) return;
      finger=undefined;
      // A pat always flips. A long, deliberate pull can be wound
      // back to the start before letting go.
      if (!cancelled && (!dragged || pulled>.43)) start();
      pulled=0;
    },
    hint:()=>open && !play ? [crew[1].hub.getWorldPosition(new T.Vector3()).add(new T.Vector3(-.63,.19)),{x:.58,y:2.72}]
      : [loops[1].getWorldPosition(new T.Vector3()),{x:2.58,y:4.7}],
    tick(t,dt) {
      const still=reducedMotion();
      const target = open?1:0;
      const goal = target + (1-2*target)*min(.9,pulled*.32);
      flip=still?target:flip+clamp(goal-flip,-dt*1.81,dt*1.81);
      const turn = ease.inOut(flip);
      press+=(Number(finger!=null)-press)*(still?1:1-Math.exp(-dt*24));
      mat.rotation.x = -.463-(PI-.251)*turn+(still?0:.032*sin(t*2.4)-.122*press*(1-2*turn));
      front.visible=turn<.64; back.visible=turn>.16;
      for(const loop of loops)loop.scale.setScalar(still?1:1+.042*sin(4*t)-.058*press);
      heart.scale.setScalar(still?.79:.79+.064*sin(t*4)-.115*press);
      eyes.scale.y=still?1:.1+.9*min(1,abs((t+1)%3.8-.52)*12);
      if(winding>0){
        winding=open?max(wheels.size?.68:0,winding-dt):0;
        // One chasing light per tooth. At the end the whole crew jump,
        // including the sleepy mechanic at the opposite end of the panel.
        const tooth=Math.floor(angle*12/TAU);
        if(winding && fanfare!==tooth && tooth%5===0){
          for(const helper of crew)helper.bounce=1;
          audio.material('metal',.54);
        }
        fanfare=tooth;
        for(let i=0;i<bulbs.length;i++){
          const bulb=bulbs[i],lit=winding && i===(tooth%5+5)%5;
          bulb.scale.setScalar(lit?.208:.119);
          bulb.position.z=lit?.286:.11;
        }
      }
      if (!back.visible) return;
      if(!wheels.size) {
        work=max(0,work-dt);
        const aim=work>0?(speed<0?-2.2:2.2):0;
        speed+=(aim-speed)*(1-Math.exp(-2.4*dt));
        if (!still) angle+=speed*dt;
      }
      const awake=clamp(work*2,0,1);
      lamp.scale.setScalar(.55+awake*(.22+.1*sin(angle*4)));
      crew.forEach(({g,head,hub,hat,eyes,mouth,paws,sleeves,side},i)=>{
        crew[i].bounce=max(0,crew[i].bounce-2.3*dt);
        const jump=still?0:sin(PI*crew[i].bounce);
        const phase=angle*3+i*2;
        // Opposite sides of the nine-tooth wheel are a tooth and a valley.
        hub.rotation.z=side ? (side<0?PI/9:0)-angle*4/3 : angle;
        g.position.y=(side?.42:.653)+.168*jump+.094*awake+.068*sin(phase)*awake;
        head.rotation.z=(1-awake)*.36+awake*.08*sin(phase);
        head.position.y=.06*sin(t*2+i)*(1-awake);
        hat.position.y=.35+jump*.19;
        eyes.scale.y=.12+.88*awake;
        mouth.scale.y=.024+.07*awake+.045*jump;
        for (let j=0; j<2; j++) {
          paws[j].position.y=-.52+awake*.16*sin(phase+j*PI);
          paws[j].position.x=(j?1:-1)*.316+.093*awake*cos(phase+j*PI);
          sleeves[j].position.y=(paws[j].position.y-.26)*.5;
          sleeves[j].rotation.x=(paws[j].position.y+.26)*-1.12;
          sleeves[j].rotation.y=(paws[j].position.x-(j?1:-1)*.33)*1.12;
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
  return new T.ExtrudeGeometry(shape,{depth:.74,curveSegments:13,bevelSegments:4,bevelThickness:.099,bevelSize:.063});
}

function moonMouse(parent: T.Object3D) {
  const g = at(parent), head=at(g,0,.45), eyes = at(head,0,.04,.673);
  const c=0xb0a2ee, lilac=0xe7d8ff;
  const tail=at(g,.424,-.716,-.073);
  cord(tail,P.pink,.072,[new T.Vector3(),new T.Vector3(.367,-.358,.044),
    new T.Vector3(.993,-.224,.103),new T.Vector3(.966,.073,.088),new T.Vector3(.793,.087,.078)],24);
  orb(tail,P.pink,.793,.087,.078,.073);
  orb(g,c,0,-.446,0,.65,.781,.58);
  orb(g,lilac,0,-.554,.23,.512,.58,.422);
  orb(head,c,0,0,0,1.02,.833,.719);
  for(const side of [-1,1]) {
    orb(head,0xf2e8ff,side*.198,-.308,.673,.267,.19,.081);
    orb(g,0x3d77e7,side*.168,-.237,.663,.192,.139,.068).rotation.z=side*.33;
  }
  orb(g,P.sun,0,-.234,.716,.088);
  const brows:T.Mesh[]=[];
  for (const side of [-1,1]) {
    orb(head,c,.815*side,.594,0,.55,.55,.236);
    orb(head,0xff93bb,.815*side,.594,.13,.426,.426,.148);
    orb(head,0xffbec7,.842*side,.559,.187,.271,.279,.12);
    orb(head,P.pink,.614*side,-.19,.53,.196,.117,.084);
    orb(eyes,P.ink,.39*side,0,-.002,.122,.157,.078);
    orb(eyes,P.cream,.39*side-.02,.044,.051,.042);
    brows.push(orb(head,P.ink,.386*side,.262,.663,.184,.042,.052));
    for(const offset of [-1,1]) {
      orb(head,0x4c3972,.822*side,-.314+.092*offset,.593,.287,.018,.021).rotation.z=.218*side*offset;
    }
    orb(g,c,.458*side,-1.035,.242,.292,.19,.366);
    orb(g,P.pink,.458*side,-1.051,.543,.181,.129,.071);
    orb(g,c,.33*side,-.43,.651,.403,.189,.186).rotation.z=.36*side;
    orb(g,lilac,.194*side,-.50,.781,.197,.14,.122);
    box(head,P.white,.09*side,-.493,.719,.166,.216,.109,.046);
  }
  orb(head,0xf6246d,0,-.131,.819,.173,.12,.14);
  orb(head,P.white,-.046,-.092,.941,.033);
  const grin=part(geo.smile(),plastic(P.ink),0,-.474,.811,.119);
  head.add(grin);
  return {g,head,eyes,tail,brows,grin};
}

export function cheese(s: Scene): Activity {
  s.ctx.sky(0x32367e);
  const moon=at(s.root,0,3.06,0), eaten=new Set<number>();
  shade(s.root,2.3,0,.02,0);
  const cheese = new T.Mesh(wheelOfCheese(eaten),[
    plastic(0xffde43,{glow:.11}),plastic(0xff9d0f,{glow:.04}),
  ]);
  cheese.position.z=-.37; moon.add(cheese);
  // One little glint and two dimples on each slice. They disappear with that bite.
  const rind=Array.from({length:count},(_,i)=>{
    const wedge=at(moon);
    wedge.rotation.z=i*sector;
    detail(wedge, 'rind:'+i%2, g=>{
      const r=i%2?.244:.176;
      orb(g,0xffbf2a,1.371,-.288,.462,.102,.106,.025);
      orb(g,0xffbd31,1.592,-.376,.462,.052,.052,.019);
      const edge=part(new T.TorusGeometry(r-.015,.034,6,19,1.943),plastic(0xffef9d),
        1.716,.134,.475);
      edge.rotation.z=1.65;g.add(edge);
      const stripe=part(new T.TorusGeometry(2.147,.033,6,15,.523),plastic(0xffed96),0,0,.466);
      stripe.rotation.z=-.257;g.add(stripe);
    });
    return wedge;
  });
  // A dark toasted layer down in the holes gives the wheel a warm orange core.
  const core=disc(moon,0xe77917,0,0,-.19,1.122,.08);
  core.rotation.x=PI/2;
  const mouse=moonMouse(s.root);
  mouse.g.name='moon-mouse';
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
  let next=0, recoil=0, show=0, reset=0, empty=false, happy=0;
  function rebuild() {
    const old=cheese.geometry;
    cheese.geometry=wheelOfCheese(eaten);
    rind.forEach((piece,i)=>{piece.visible=!eaten.has(i);});
    old.dispose();
  }
  function bite(p: Pick<Touch,'x'|'y'>) {
    if (empty) {
      empty=false; eaten.clear(); rebuild(); reset=1; happy=0;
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
    else if(empty)audio.chime('squeak');
    else audio.material('paper',.78);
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
    receive(){
      // Take a bite out of the very slice the little visitor lands on.
      // If a hand gets there first, the adjacent slice still tastes good.
      let index=0;
      while(index<count&&eaten.has(index))index++;
      const x=1.88*cos(index*sector),y=1.88*sin(index*sector);
      return {
        action:'bounce',size:.91,returnToPocket:true,returnDelay:.26,
        to(out){
          if(index===count)mouse.head.localToWorld(out.set(0,-.34,1.37));
          else moon.localToWorld(out.set(x,y,.93));
        },
        onLand(){
          if(empty){recoil=1;audio.chime('squeak');return;}
          bite({x,y:y+moon.position.y});
        },
      };
    },
    down(p){ held.set(p.id,{x:p.x,y:p.y}); bite(p); },
    up(p){ held.delete(p.id); },
    move(p){
      const last=held.get(p.id);
      if (empty || !last || Math.hypot(last.x-p.x,last.y-p.y)<1.21) return;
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
      moon.rotation.set(.031+.066*sin(t),-.337+.112*sin(t*1.33)+.21*kick,.083*sin(t));
      moon.scale.setScalar((still?1:ease.back(1-reset))*(1+.102*kick));
      mouse.g.visible=show>0;
      if (show>0) {
        if(empty)happy=still?1:min(1,happy+2.47*dt);
        mouse.brows.forEach((b,i)=>{
          b.rotation.z=(i?1:-1)*(.376-.594*happy);
          b.position.y=.262+.064*happy;
        });
        mouse.grin.rotation.x=PI*happy;
        mouse.grin.position.y=-.474+.061*happy;
        mouse.grin.scale.x=.119+.151*happy;
        mouse.g.position.set(0,moon.position.y-.24+.091*sin(3*t),.93);
        mouse.g.scale.setScalar(ease.back(show)*(.91+.49*ease.back(happy)));
        mouse.head.rotation.z=.095*cos(3*t)+kick*.25;
        mouse.eyes.scale.y=.13+.87*min(1,abs((t+.75)%3.52-.17)*12);
        mouse.tail.rotation.z=.369+.28*sin(4*t);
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
