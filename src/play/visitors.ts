import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, clamp, shade } from './land-kit';
import { at, box, face, orb, star, ring, disc } from './network-kit';
import type { Activity, Point, Touch } from './types';

const { sin, cos, abs, min, max, hypot, PI } = Math;
const cherry = 0xff2454, pool = 0x129bff, gold = 0xffb913, leaf = 0x43d274, violet = 0x8951ff;
const pulse = (v: number) => sin(PI * clamp(v, 0, 1));
function tube(g: T.Group, c: number, points: T.Vector3[], r: number, segments: number) {
  const path = new T.CatmullRomCurve3(points);
  const m = part(new T.TubeGeometry(path, segments, r, 8), plastic(c));
  g.add(m); return m;
}

function visitor(root: T.Group, id: number) {
  const bug = at(root, (id - 1) * 2.49, [1.68, 2.67, 1.47][id], .16, 'bug' + id);
  const body = at(bug);
  const pieces: T.Group[] = [];
  const color = [0x374379, 0xffb42a, 0x77e123][id];
  if (id === 0) {
    orb(body, P.ink, 0, .05, 0, .59, .65, .26);
    for (const d of [-1, 1]) {
      const wing = at(body, .04 * d, -.23, .12);
      orb(wing, cherry, .25 * d, .33, 0, .34, .615, .24);
      for (const [x, y] of [[.21,.63], [.4,.32], [.2,.09]]) orb(wing,P.ink,x*d,y,.216,.09,.094,.04);
      pieces.push(wing);
    }
  } else if (id === 1) {
    orb(body, gold, 0, -.395, .09, .81, .235, .28);
    const shell = at(body, -.205, .056, .21);
    orb(shell, violet, 0, 0, 0, .643, .643, .343);
    const spiral = Array.from({length:32}, (_,i) => {
      const a = i * .335, r = .031 + i * .017;
      return new T.Vector3(r * cos(a), r * sin(a), .34 * Math.sqrt(1 - (r / .65) ** 2));
    });
    tube(shell, 0xff96ce, spiral, .062, 48);
    pieces.push(shell);
  } else {
    for (let i = 3; i >= 0; i--) {
      const node = at(body, .184 - .31 * i, 0, -.02 * i);
      orb(node, i % 2 ? 0xa3ea35 : leaf, 0, 0, 0, .392 - .037 * i);
      orb(node, gold, .025, -.274, .06, .139, .107, .132);
      orb(node, 0xedffa4, -.045, .1, .338 - i*.034, .064);
      pieces.push(node);
    }
  }
  const head = at(body, id === 0 ? 0 : .495, id === 0 ? -.31 : .025, .405);
  orb(head, color, 0, 0, 0, .439, .424, .32);
  // A pale face gives the dark ladybird the same bright bead eyes as her friends.
  if (id === 0) orb(head, 0xffd696, 0, -.012, .171,.393,.321,.15);
  face(head, .027, .294, .444);
  for (const d of [-1,1]) {
    const stalk = at(head, .168*d, .29, .05);
    stalk.rotation.z = -.36*d;
    disc(stalk, P.ink, 0, .147, 0, .028, .303);
    orb(stalk, [gold, cherry, violet][id], 0, .305, 0, .092);
  }
  return {bug, body, head, pieces, route: [] as Point[], index: 0, hop: 9, walk: 0, contact: -1};
}

export function garden(s: Scene): Activity {
  // A vertical miniature lawn keeps the drawn trail under the fingertip in portrait and landscape.
  const lawn = at(s.root, 0, 2.85, -.72);
  box(lawn, 0x0aa877, 0, 0, 0, 8.62, 5.6, .7, .34);
  box(lawn, 0x9be968, 0, 0, .276, 8.41, 5.44, .52, .258);
  for (const d of [-1,1]) {
    for (let i = 0; i < 3; i++) {
      orb(lawn, i % 2 ? 0x22b983 : 0x56cf52, d*(3.94 - i*.286), -2.22-i*.13,.545,
        .24, .53, .15).rotation.z = d*(.48*i-.26);
    }
  }
  const blossoms = s.batch(48, geo.ball(8), plastic(P.white));
  const matrix = new T.Matrix4();
  for (let j=0; j<8; j++) {
    const x = [-3.71,-3.12,-1.95,-.48,1.21,2.91,3.78,2][j];
    const y = [3.83,4.99,.57,5.08,.64,5.14,3.06,2.61][j];
    for(let i=0;i<6;i++) {
      const a = i*TAU/5, r = i===5 ? 0 : .122;
      blossoms.setMatrixAt(6*j+i,matrix.makeScale(.086,.086,.058).setPosition(x+cos(a)*r,y+sin(a)*r,i===5?-.091:-.113));
      blossoms.setColorAt(6*j+i,new T.Color(i===5 ? gold : P.cream));
    }
  }
  const obstacles = [at(s.root,-1.93,3.86,-.065,'bump0'), at(s.root,2.11,3.81,-.065,'bump1')];
  const [mushroom, daisy] = obstacles;
  orb(mushroom, P.cream, 0,-.178,0,.31,.424,.255);
  orb(mushroom, 0xf43747,0,.223,0,.697,.424,.344);
  for (const d of [-1,1]) orb(mushroom,P.white,d*.381,.227,.284,.11,.1,.043);
  orb(mushroom,P.white,-.049,.401,.299,.126,.112,.058);
  for(let i=0;i<7;i++) {
    const a=i*TAU/7;
    orb(daisy,0xff5aa0,.472*sin(a),.472*cos(a),.083,.253,.324,.18).rotation.z=-a;
  }
  orb(daisy,gold,0,0,.178,.425,.425,.245);
  face(daisy,.041,.402,.44);
  const bugs = [0,1,2].map(i => visitor(s.root,i));
  const dots = s.batch(144,geo.ball(8),plastic(P.white));
  for(let i=0;i<144;i++) dots.setColorAt(i,new T.Color([0xff4482,0x9b59ff,0x0c89fb][i%3]));
  const goals = bugs.map((b,i) => star(s.root,b.bug.position.x,0,.023,.51,[cherry,violet,pool][i]));
  const bump = [5,5];
  const holds = new Map<number,{obstacle: number; selected: number; drawing:boolean; start: Point}>();
  let next = 0;
  function append(i: number, p: Point) {
    const {route} = bugs[i];
    const point = {x:clamp(p.x,-3.35,3.35),y:clamp(p.y,.93,4.73)};
    const last = route[route.length-1];
    if(last && hypot(last.x-point.x,last.y-point.y)<.156) return;
    if(route.length===128) {route.shift(); bugs[i].index=max(0,bugs[i].index-1);}
    route.push(point);
  }
  function start(i: number, p: Point) {
    bugs[i].route.length = bugs[i].index = 0;
    append(i,p); next=(i+1)%3;
    audio.chime('boop');
  }
  function move(p: Touch) {
    const touch=holds.get(p.id);
    if(!touch || !touch.drawing && hypot(p.dx,p.dy)<.34) return;
    if(touch.obstacle>=0) {
      const pos=obstacles[touch.obstacle].position;
      pos.set(clamp(p.x,-3.39,3.39),clamp(p.y,.95,4.68),.022);
    } else {
      if(!touch.drawing) start(touch.selected,touch.start);
      append(touch.selected,p);
    }
    touch.drawing=true;
  }
  return {
    targets:()=>[...obstacles,...bugs.map(b=>b.bug)],
    down(p) {
      const obstacle=p.key.startsWith('bump')? +p.key.slice(4):-1;
      const selected=p.key.startsWith('bug')? +p.key.slice(3):next;
      holds.set(p.id,{obstacle,selected,drawing:false,start:{x:p.x,y:p.y}});
    },
    move,
    up(p,cancelled) {
      const hold=holds.get(p.id);
      if(!hold) return;
      if(!cancelled) move(p);
      holds.delete(p.id);
      const {obstacle,selected}=hold;
      if(obstacle>=0) obstacles[obstacle].position.z=-.065;
      if(cancelled) return;
      if(hold.drawing) {
        if(obstacle>=0) { bump[obstacle]=0; audio.chime('pop'); }
        return;
      }
      if(obstacle>=0 || p.key.startsWith('bug')) {
        const j=obstacle>=0 ? obstacle : Number(bugs[selected].bug.position.x<0);
        const target=obstacles[j].position;
        start(selected,target);
        append(selected,{x:target.x+(target.x>0?-1.38:1.38), y:target.y+(target.y>2.6?-1.56:1.56)});
        bump[j]=0;
      } else start(selected,p);
      bugs[selected].hop=0;
    },
    tick(t,dt) {
      const still = reducedMotion();
      let count=0;
      obstacles.forEach((o,j)=>{
        bump[j]+=dt;
        const k=pulse(bump[j]/.43);
        o.rotation.z=(j===1?.12*sin(t*1.88):0)+k*.37;
        o.scale.set(1+k*.21,1-k*.14,1);
      });
      // When many taps land on the same spot, let the friends sit side by side.
      for (let i=0; i<bugs.length; i++) for(let j=i+1; j<bugs.length; j++) {
        const a=bugs[i],b=bugs[j];
        if(a.index<a.route.length || b.index<b.route.length)continue;
        const p=a.bug.position,q=b.bug.position,dx=q.x-p.x,dy=q.y-p.y;
        const distance=hypot(dx,dy);
        if(distance>=1.61)continue;
        const nudge=(1.61-distance)*min(.49,dt*5);
        const x=distance>0 ? dx/distance : 1, y=distance>0 ? dy/distance : 0;
        p.x=clamp(p.x-x*nudge,-3.35,3.35);q.x=clamp(q.x+x*nudge,-3.35,3.35);
        p.y=clamp(p.y-y*nudge,.93,4.73);q.y=clamp(q.y+y*nudge,.93,4.73);
      }
      bugs.forEach((b,i)=>{
        const p=b.bug.position;
        const moving=b.index<b.route.length;
        let step=dt*[3.84,2.65,3.17][i], dx=0;
        while(step>0 && b.index<b.route.length) {
          const goal=b.route[b.index], dy=goal.y-p.y;
          dx=goal.x-p.x;
          const distance=hypot(dx,dy);
          if(distance<=step) {p.x=goal.x;p.y=goal.y;step-=distance;b.index++;}
          else {p.x+=dx*step/distance;p.y+=dy*step/distance;step=0;}
        }
        const contact=obstacles.findIndex(o=>hypot(p.x-o.position.x,p.y-o.position.y)<1.02);
        if(contact!==-1 && contact!==b.contact) {
          b.hop=bump[contact]=0;
          audio.chime((['whoosh','boing','squeak'] as const)[i]);
        }
        b.contact=contact;
        // Each visitor can go over the same movable flower, even if the trail ends there.
        b.hop+=dt;
        const k=pulse(b.hop/.79);
        p.z=.29+(contact>=0?.39:0)+(still?0:k*.61);
        const v=moving && !still?1:0;
        b.walk+=dt*v*9;
        b.body.rotation.z=.06*sin(t*2+i)-.14*clamp(dx,-1,1)*v;
        b.body.position.y=(still?0:.34*k+.052*v*sin(b.walk));
        b.body.scale.setScalar(1+k*.166);
        if(i===0) b.pieces.forEach((wing,j)=>{wing.rotation.z=(j?-1:1)*(.07+.86*k+v*.15*sin(b.walk*2));});
        if(i===1) {
          b.pieces[0].rotation.z=still?0:-b.walk*.22-k*PI;
          b.head.scale.setScalar(1-.64*k);
        }
        if(i===2) b.pieces.forEach((piece,j)=>{piece.position.y=(v*.144+k*.17)*sin(b.walk-j*1.12);});
        const goal=goals[i];
        goal.visible=b.index<b.route.length;
        if(goal.visible){
          const end=b.route[b.route.length-1];goal.position.set(end.x,end.y,.025);
          goal.rotation.z=t*1.8;
          let x=p.x,y=p.y;
          for(let j=b.index;j<b.route.length && count<144;j++) {
            const to=b.route[j],dist=hypot(to.x-x,to.y-y);
            if(dist<.278)continue;
            const n=max(1,Math.round(dist/.3));
            for(let m=1;m<=n && count<144;m++)dots.setMatrixAt(count++,matrix.makeScale(.092,.092,.073).setPosition(x+(to.x-x)*m/n,y+(to.y-y)*m/n,-.064));
            x=to.x;y=to.y;
          }
        }
      });
      dots.count=count; dots.instanceMatrix.needsUpdate=true;
    },
    hint:()=>[bugs[next].bug.position,obstacles[Number(bugs[next].bug.position.x<0)].position],
  };
}

function trinket(parent: T.Group, i:number) {
  const g=at(parent,0,0,1.26,'piece'+i);
  switch (i) {
    case 0: { // Real coiled spring between two bright rubber feet.
      const wire=Array.from({length:90},(_,j)=>{
        const a=j*.29;
        return new T.Vector3(.346*cos(a),j*.0118-.534,.346*sin(a));
      });
      tube(g,0x11a7e9,wire,.062,128);
      for(const d of [-1,1]) {
        disc(g,cherry,0,d*.56,0,.502,.165);
        ring(g,gold,0,d*.52,0,.436,.061).rotation.x=PI/2;
      }
      break;
    }
    case 1: {
      orb(g,0x3c37bd,0,0,0,.63);
      for(const [x,y] of [[-.136,.24],[.142,.24],[.013,-.015]]) {
        const z=Math.sqrt(.63**2-x*x-y*y);
        const inset=at(g,x,y,z);
        inset.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),inset.position.clone().normalize());
        orb(inset,0x140b3b,0,0,0,.104,.104,.018);
        ring(inset,0x7376fb,0,0,0,.105,.013);
      }
      orb(g,0xc5eaff,-.32,.29,.452,.058,.127,.04).rotation.z=-.68;
      break;
    }
    case 2: {
      box(g,0x11d99e,0,0,0,1.147,1.147,1.134,.235);
      face(g,.048,.572,.685);
      orb(g,0xc2fff5,-.265,.34,.553,.135,.058,.028);
      break;
    }
    case 3: {
      const stem=at(g);
      stem.rotation.z=-.49;
      disc(stem,gold,0,-.076,0,.039,1.39);
      for(let j=0;j<5;j++) for(const d of [-1,1]) {
        orb(stem,j%2?0xff4e8f:0xff95c8,.128*d,.142*j-.238,.01,
          .135,.291-j*.012,.069).rotation.z=-d*.54;
      }
      orb(stem,0xff79bb,0,.512,.015,.129,.264,.074);
      break;
    }
    default: {
      // Peel strips curl up from the floor, with a pale inner surface and a tapered tip.
      const strip = new T.Shape();
      strip.moveTo(0,.46);strip.bezierCurveTo(.21,.14,.41,-.3,.78,-.064);
      strip.bezierCurveTo(.56,-.41,.177,-.24,0,.014);strip.closePath();
      const geometry = new T.ExtrudeGeometry(strip,{depth:.212,bevelSize:.033,bevelThickness:.033,bevelSegments:2,curveSegments:9});
      geometry.translate(0,0,-.106);
      for(let j=0;j<3;j++) {
        const peel=at(g,0,-.214,0);peel.rotation.y=j*TAU/3+.42;
        peel.add(part(geometry,plastic(0xffcc05)));
        orb(peel,0xffef9a,.364,-.023,0,.244,.046,.096).rotation.z=-.49;
      }
      disc(g,P.sun,0,.229,0,.113,.405,.182);
      disc(g,0x804721,0,.44,0,.124,.1);
    }
  }
  const r=[.642,.63,.575,.69,.458][i];
  return {i,g,r,shadow:shade(parent,.9,0,.022,1.26),mass:[.74,3.65,1.18,.11,.68][i],
    vx:0,vy:0,spin:0,squash:0,squashV:0,age:5,slip:0,held:false,rest:true};
}

export function treasure(s: Scene): Activity {
  const chest=at(s.root,0,0,-1.14,'chest');
  shade(chest,2.56,0,.027,0);
  const red=0xed2853, brass=0xffb70a;
  box(chest,red,0,.998,0,4.23,1.9,2.12,.26);
  box(chest,0x1b71f5,0,.236,0,4.35,.36,2.26,.146);
  box(chest,brass,0,1.87,0,4.39,.259,2.222,.117);
  box(chest,0x55135d,0,1.993,0,4.006,.133,1.916,.064);
  const lid=at(chest,0,1.98,-.96);
  box(lid,red,0,.467,.96,4.28,1.032,2.112,.487);
  box(lid,brass,0,.024,.96,4.42,.204,2.28,.097);
  const lining=at(lid,0,-.09,.96);
  lining.rotation.x=PI/2;
  box(lining,0x6841d5,0,0,0,4.08,1.97,.12,.06);
  face(lining,.09,.11,1.19);
  for(const d of [-1,1]) {
    star(lining,1.32*d,.19,.08,.63,gold).rotation.z=-.22*d;
    star(lining,1.72*d,-.38,.08,.33,P.cream);
  }
  for(const d of [-1,1]) {
    box(chest,brass,1.465*d,1.051,1.053,.33,1.58,.166,.083);
    box(lid,brass,1.465*d,.494,.96,.316,1.057,2.154,.156);
    for(const y of [.613,1.544])orb(chest,P.cream,1.465*d,y,1.16,.067,.067,.046);
    star(lid,d*.868,.47,2.029,.525,P.cream);
  }
  const latch=at(chest,0,1.59,1.185);
  orb(latch,brass,0,0,0,.641,.641,.153);
  orb(latch,0x2265f6,0,0,.09,.498,.498,.164);
  star(latch,0,0,.276,.701);
  const toys=Array.from({length:5},(_,i)=>trinket(s.root,i));
  const picks: T.Object3D[]=[chest];
  for(const item of toys) {
    item.g.visible=item.shadow.visible=item.i===1 || item.i===3;
    item.g.position.set(item.i===1?-2.94:2.94,item.r+.02,1.26);
    picks.push(item.g);
  }
  const fingers=new Map<number,{item:typeof toys[number]; x:number; y:number; age:number; moved:boolean; chest:boolean}>();
  const order=[0,2,4,1,3];
  let turn=0, direction=1, open=9, time=0, last=-1;
  function knock(i:number,power:number) {
    if(power<2.3 || time-last<.115)return;
    last=time;
    audio.chime((['boing','bonk','pop','whoosh','squeak'] as const)[i]);
  }
  function pop(item: typeof toys[number], fresh:boolean) {
    direction=fresh?-direction:item.g.position.x>0?-1:1;
    if(fresh) {
      open=0;
      item.g.position.set(.31*direction,2.23,.61);
      item.g.rotation.z=0;
      item.g.visible=item.shadow.visible=true;
      audio.chime('open');
    } else knock(item.i,8);
    item.age=0; item.rest=false;
    item.vx=direction*[2.62,3.69,2.57,1.85,3.91][item.i];
    item.vy=[10.8,10.42,9.51,5.94,9.12][item.i]*(reducedMotion()?.56:1);
    item.spin=direction*[1,-5,2.3,1,5.45][item.i];
    item.squashV=3;
  }
  function grab(p:Touch) {
    const fresh=!p.key.startsWith('piece');
    let item=toys[+p.key.slice(5)];
    if(fresh) {
      if(toys.every(o=>o.held))return;
      do {item=toys[order[turn++%order.length]];} while(item.held);
    }
    if(!item || item.held)return;
    fingers.set(p.id,{item,x:p.x,y:p.y,age:0,moved:false,chest:fresh});
    item.held=true;
    if(!fresh) {item.squashV=4;item.vx=item.vy=0;}
    else open=0;
  }
  function tug(p:Touch) {
    const f=fingers.get(p.id);
    if(!f || (!f.moved && hypot(p.dx,p.dy)<.33))return;
    const a=f.item,dt=clamp(p.age-f.age,.013,.089);
    if(!f.moved)audio.chime('grab');
    f.moved=true;
    a.g.visible=a.shadow.visible=true;
    a.g.position.set(clamp(p.x,-3.54,3.54),clamp(p.y+.31,a.r,5.31),1.44);
    a.vx=clamp((p.x-f.x)/dt,-10,10)*.68+a.vx*.32;
    a.vy=clamp((p.y-f.y)/dt,-13,13)*.68+a.vy*.32;
    f.x=p.x;f.y=p.y;f.age=p.age;
  }
  // Mass-weighted contact impulses let a bowling ball swat the feather. The peel
  // kicks sideways and a spring can pass its bounce on to a neighbouring toy.
  function collide(a:typeof toys[number],b:typeof toys[number]){
    const pa=a.g.position, pb=b.g.position;
    const dx=pb.x-pa.x, dy=pb.y-pa.y, d=hypot(dx,dy), overlap=(a.r+b.r)*.91-d;
    if(overlap<=0 || (a.held && b.held))return;
    const nx=d?dx/d:1,ny=d?dy/d:0, ia=a.held?0:1/a.mass,ib=b.held?0:1/b.mass;
    const f=ia/(ia+ib);
    pa.x-=nx*f*overlap;pa.y-=ny*f*overlap;
    pb.x+=nx*(1-f)*overlap;pb.y+=ny*(1-f)*overlap;
    const speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
    if(speed<.31)return;
    const impulse=min(16,speed*(a.i===0 ? 1.94:1.52));
    a.vx-=nx*impulse*f; a.vy-=ny*impulse*f;
    b.vx+=nx*impulse*(1-f);b.vy+=ny*impulse*(1-f);
    a.rest=b.rest=false;
    if(b.i===4 && b.slip<=0) {
      b.slip=.64;
      const sign=dx<0?-1:1;
      a.vx=-sign*7.6; b.vx=sign*7.6;
      a.spin=sign*9;a.vy=5.9;
    }
    knock(b.i===4?4:a.i,speed);
  }
  function step(dt:number,still:boolean) {
    for(const a of toys) {
      if(!a.g.visible || a.held)continue;
      const p=a.g.position,i=a.i;
      a.age+=dt;a.slip=max(0,a.slip-dt);
      if(i===3 && !a.rest) {
        a.vx+=(4.7*sin(a.age*4.9)-.91*a.vx)*dt;
        a.vy=max(-1.18,a.vy-6*dt);
      } else a.vy-=[19,25.9,17.8,10,20][i]*dt;
      p.x+=a.vx*dt;p.y+=a.vy*dt;
      if(!still) a.g.rotation.z+=a.spin*dt;
      a.spin*=Math.exp(-dt*.93);
      if(abs(p.x)>3.66) {
        p.x=clamp(p.x,-3.66,3.66);
        a.vx=-Math.sign(p.x)*abs(a.vx)*.73;
      }
      if(p.y>5.53){p.y=5.53;a.vy=-abs(a.vy)*.47;}
      if(p.y<=a.r) {
        const speed=-a.vy;
        p.y=a.r;
        a.vy=speed>1.8?speed*[.91,.26,.715,0,.29][i]:0;
        if(speed>1.8) {
          a.squashV=min(6,speed*[.7,.07,.52,.04,.25][i]);
          knock(i,speed);
          if(i===4 && speed>5.5)a.vx=Math.sign(a.vx||1)*7.31;
        }
        if(!a.vy) {
          a.vx*=Math.exp(-dt*[4,1.55,5.81,5,.69][i]);
          if(abs(a.vx)<.15){a.vx=0;a.rest=true;}
          a.spin=i===1?-a.vx/a.r:0;
        }
      }
    }
    for(const a of toys)if(a.g.visible)for(let j=a.i+1;j<toys.length;j++) {
      const b=toys[j];if(b.g.visible)collide(a,b);
    }
  }
  return {
    targets:()=>picks, down:grab,move:tug,
    up(p,cancelled) {
      const f=fingers.get(p.id);if(!f)return;
      if(!cancelled && !f.moved)tug(p);
      const a=f.item;fingers.delete(p.id);a.held=false;
      if(cancelled) {a.vx=a.vy=0;a.rest=false;return;}
      if(!f.moved)pop(a,f.chest);
      else {
        if(p.age-f.age>.14)a.vx=a.vy=0;
        a.spin=-a.vx*.72;a.age=0;a.rest=false;audio.chime('whoosh');
      }
    },
    tick(t,dt) {
      time+=dt;open+=dt;
      const still=reducedMotion();
      const k=min(1,open*9)*clamp((1-open)*3,0,1);
      lid.rotation.x=-(still?.54:1.29)*k;
      latch.scale.setScalar(1+.107*sin(t*4)+k*.15);
      for(let n=0;n<5;n++)step(dt/5,still);
      for(const a of toys) {
        if(!a.g.visible)continue;
        const {g,shadow,r}=a,p=g.position;
        p.x=clamp(p.x,-3.66,3.66);p.y=clamp(p.y,r,5.53);
        p.z+=(1.26-p.z)*(1-Math.exp(-dt*8));
        a.squashV-=dt*(a.squash*176+a.squashV*9);
        a.squash=clamp(a.squash+a.squashV*dt,-.22,.51);
        const v=still?0:a.squash;
        g.scale.set(1+v*.55,1-v,1+v*.33);
        if(a.i!==1 && (a.rest || a.held || a.i===3 || a.i===0 || p.y<r+.06)) {
          const aim=a.i===3&&!a.rest ? .81*sin(t*4):a.i===0?a.vx*.067:0;
          const d=aim-g.rotation.z;
          g.rotation.z+=Math.atan2(sin(d),cos(d))*(1-Math.exp(-dt*11));
        }
        shadow.position.x=p.x;
        shadow.scale.setScalar(1.85/(1+.42*(p.y-r)));
      }
    },
    hint:()=>[{x:0,y:1.65}],
  };
}
