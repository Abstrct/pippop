import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, felt, reducedMotion } from '../world/kit';
import { Scene, TAU, clamp, shade } from './land-kit';
import { at, box, face, orb, star, ring, disc } from './network-kit';
import { maple, detail, screw, turned } from './network-finish';
import type { Activity, Point, Touch } from './types';

const { sin, cos, abs, min, max, hypot, PI } = Math;
const cherry = 0xff2454, pool = 0x129bff, gold = 0xffb913, violet = 0x8951ff;
const pulse = (v: number) => sin(PI * clamp(v, 0, 1));
function tube(g: T.Group, c: number, points: T.Vector3[], r: number, segments: number) {
  const path = new T.CatmullRomCurve3(points);
  const m = part(new T.TubeGeometry(path, segments, r, 8), plastic(c));
  g.add(m); return m;
}

// Two felt pieces stitched to a bent quill, shared by tickles and the toy chest.
export function plume(parent: T.Group, pink=false) {
  const blade = new T.Shape();
  blade.moveTo(-.044,-.519);
  blade.bezierCurveTo(.17,-.463,.437,-.292,.462,.022);
  blade.lineTo(.301,-.026);
  blade.bezierCurveTo(.465,.107,.504,.28,.461,.465);
  blade.lineTo(.226,.302);
  blade.bezierCurveTo(.457,.642,.421,.689,.358,.96);
  blade.lineTo(.243,.818);
  blade.bezierCurveTo(.337,1.069,.247,1.349,.032,1.605);
  blade.bezierCurveTo(.025,1.076,-.033,.514,-.044,-.519);
  const geometry = new T.ExtrudeGeometry(blade,{depth:.084,bevelSize:.036,bevelThickness:.053,bevelSegments:3,curveSegments:6});
  const pos=geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i);
    pos.setZ(i,pos.getZ(i)-.31*x*x+.049*sin(2*y));
  }
  geometry.computeVertexNormals();
  const left=part(geometry,felt(pink?0xea4993:0x00b294));
  left.scale.x=-1;
  parent.add(left,part(geometry,felt(pink?0xff87bb:0x34e5d5)));
  tube(parent,0xffcc61,[
    new T.Vector3(-.03,-1.139,.063), new T.Vector3(0,-.49,.111),
    new T.Vector3(.034,.42,.177), new T.Vector3(.026,1.369,.157),
  ],.041,19);
  orb(parent,gold,-.029,-1.13,.064,.064);
  for(const side of [-1,1])for(let j=0;j<3;j++) {
    const c=pink?0xffc3df:0x92f2de;
    orb(parent,c,.174*side,j*.434-.234,.133+.04*sin(j*1.5),.024,.156-j*.016,.029).rotation.z=-side*.804;
  }
}

function visitor(root: T.Group, id: number) {
  const bug = at(root, (id - 1) * 2.49, [1.68, 2.67, 1.47][id], .16, 'bug' + id);
  const body = at(bug);
  const pieces: T.Group[] = [];
  const color = [0x374379, 0xffb42a, 0x77e123][id];
  if (id === 0) {
    orb(body, P.ink, 0, .05, 0, .59, .65, .26);
    detail(body, 'ladybird-feet', g=>{
      for(const side of [-1,1])for(let i=0;i<3;i++)
        orb(g,P.ink,side*(i===1?.628:.524),.342*i-.219,.033,.144,.075,.076).rotation.z=side*(i-1)*.7;
    });
    for (const d of [-1, 1]) {
      const wing = at(body, .04 * d, -.23, .12);
      detail(wing, 'ladybird:'+d, g=>{
        orb(g,0xc02044,.25*d,.33,-.04,.36,.627,.222);
        orb(g,cherry,.25*d,.33,0,.34,.615,.24);
        for(const [x,y,z] of [[.21,.63,.208],[.431,.291,.201],[.151,.079,.201]])
          orb(g,P.ink,x*d,y,z,.091,.097,.036);
        orb(g,0xff9fb5,.376*d,.724,.141,.041,.088,.032).rotation.z=.56*d;
      });
      pieces.push(wing);
    }
  } else if (id === 1) {
    orb(body, gold, 0, -.395, .09, .81, .235, .28);
    const shell = at(body, -.205, .056, .21);
    orb(shell, violet, 0, 0, 0, .643, .643, .343);
    ring(shell,0x6528bd,0,0,.122,.592,.048);
    const spiral = Array.from({length:32}, (_,i) => {
      const a = i * .335, r = .031 + i * .017;
      return new T.Vector3(r * cos(a), r * sin(a), .34 * Math.sqrt(1 - (r / .65) ** 2));
    });
    tube(shell, 0xff96ce, spiral, .062, 48);
    for(const v of [spiral[0],spiral[31]])orb(shell,0xff96ce,v.x,v.y,v.z,.062);
    pieces.push(shell);
  } else {
    for (let i = 3; i >= 0; i--) {
      const node = at(body, .184 - .31 * i, 0, -.02 * i);
      orb(node, i % 2 ? 0xa3ea35 : 0x0bc991, 0, 0, 0, .392 - .037 * i);
      orb(node, gold, .025, -.274, .06, .139, .107, .132);
      orb(node, 0xedffa4, -.045, .1, .338 - i*.034, .064);
      pieces.push(node);
    }
  }
  const head = at(body, id === 0 ? 0 : .495, id === 0 ? -.31 : .025, .405);
  orb(head, color, 0, 0, 0, .439, .424, .32);
  // A pale face gives the dark ladybird the same bright bead eyes as her friends.
  if (id === 0) orb(head, 0xffd696, 0, -.012, .171,.393,.321,.15);
  face(head,.027,.291,.499);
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
  const wood=maple();
  const backing=part(geo.box(8.79,5.74,.764,.347),wood);
  backing.castShadow=false;
  lawn.add(backing);
  box(lawn,0x199f66,0,0,.365,8.37,5.34,.193,.095);
  box(lawn,0x9be968,0,0,.382,8.24,5.21,.328,.163);
  detail(lawn, 'garden-frame', g=>{
    for(const d of [-1,1]) {
      for(const v of [-1,1])screw(g,3.948*d,2.398*v,.55,.092);
      for(const y of [-1.597,.16,1.263]) {
        const x=3.832*d;
        orb(g,0x4bd458,x,y,.547,.181,.085,.048).rotation.z=-.62*d;
        orb(g,0x6bbd31,x-.243*d,y+.083,.548,.141,.071,.043).rotation.z=.74*d;
      }
    }
  });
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
  detail(mushroom, 'garden-cap', g=>{
    orb(g,P.cream,0,-.262,0,.344,.454,.273);
    orb(g,0xfda572,0,.031,0,.691,.135,.411);
    orb(g,0xf43747,0,.231,0,.699,.409,.425);
    for(const d of [-1,1])orb(g,P.white,d*.391,.227,.345,.109,.098,.046);
    orb(g,P.white,-.049,.401,.379,.126,.112,.058);
  });
  face(mushroom,-.337,.257,.322);
  detail(daisy, 'garden-flower', g=>{
    for(let i=0;i<7;i++) {
      const a=i*TAU/7;
      orb(g,0xff5aa0,.472*sin(a),.472*cos(a),.083,.253,.324,.18).rotation.z=-a;
      orb(g,0xff94b1,.608*sin(a),.608*cos(a),.237,.091,.113,.028).rotation.z=-a;
    }
    orb(g,0xff832a,0,0,.124,.463,.463,.217);
    orb(g,gold,0,0,.178,.425,.425,.245);
  });
  face(daisy,.041,.402,.44);
  const bugs = [0,1,2].map(i => visitor(s.root,i));
  const dots = s.batch(144,geo.ball(8),plastic(P.white));
  const ink=[0xff3281,0x8b39ec,0x087be9].map(c=>new T.Color(c));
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
    audio.material((['brush','wood','plush'] as const)[i]);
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
    dispose(){wood.map?.dispose();},
    targets:()=>[...obstacles,...bugs.map(b=>b.bug)],
    down(p) {
      const obstacle=p.key.startsWith('bump')? +p.key.slice(4):-1;
      let selected=p.key.startsWith('bug')? +p.key.slice(3):next;
      // One route per friend. Reserve a different one for each child or finger
      // before either has travelled far enough to start drawing.
      const reserved=[...holds.values()];
      if(obstacle>=0 && reserved.some(a=>a.obstacle===obstacle))return;
      for(let j=0;j<3 && reserved.some(a=>a.selected===selected);j++)selected=(selected+1)%3;
      if(reserved.length>=3)return;
      if(obstacle>=0)bump[obstacle]=0;
      else bugs[selected].hop=0;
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
        const k=still?0:pulse(bump[j]/.43);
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
        let step=still?Infinity:dt*[3.84,2.65,3.17][i], dx=0;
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
        const k=still?0:pulse(b.hop/.79);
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
          const limit=min(144,count+48);
          for(let j=b.index;j<b.route.length && count<limit;j++) {
            const to=b.route[j],dist=hypot(to.x-x,to.y-y);
            if(dist<.278)continue;
            const n=max(1,Math.round(dist/.3));
            for(let m=1;m<=n && count<limit;m++){
              dots.setColorAt(count,ink[i]);
              dots.setMatrixAt(count++,matrix.makeScale(.092,.092,.073).setPosition(x+(to.x-x)*m/n,y+(to.y-y)*m/n,-.064));
            }
            x=to.x;y=to.y;
          }
        }
      });
      dots.count=count;
      if(count)dots.instanceColor!.needsUpdate=dots.instanceMatrix.needsUpdate=true;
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
        const cap=turned(cherry,[[0,-.094],[.416,-.094],[.485,-.074],[.501,-.025],[.501,.024],[.485,.074],[.416,.094],[0,.094]]);
        cap.position.y=d*.56;g.add(cap);
        ring(g,gold,0,d*.496,0,.459,.057).rotation.x=PI/2;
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
      stem.rotation.z=-.49;stem.scale.setScalar(.622); stem.position.y=-.065;
      plume(stem,true);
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
  box(chest,0xb31d44,0,.998,0,4.23,1.9,2.12,.26);
  detail(chest, 'toy-chest', g=>{
    for(let i=0;i<3;i++) box(g,i%2?red:0xf33554,0,.615+i*.478,.872,4.109,.474,.437,.111);
    for(const d of [-1,1]){
      const x=1.479*d;
      box(g,0x9d2347,x,1.051,1.087,.424,1.58,.164,.082);
      box(g,brass,x,1.051,1.145,.343,1.581,.169,.083);
      for(const y of [.622,1.528])screw(g,x,y,1.224,.092);
      ring(g,brass,2.108*d,1.16,.024,.351,.078);
      for(const y of [.383,.55]) box(g,0x1f54c4,1.561*d,y,0,.741,.204,2.128,.098);
      star(g,.795*d,.716,1.105,.225,0xffd076);
    }
  });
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
    box(lid,brass,1.465*d,.494,.96,.316,1.057,2.154,.156);
    star(lid,d*.868,.47,2.029,.525,P.cream);
  }
  const latch=at(chest,0,1.52,1.211);
  orb(latch,brass,0,0,0,.641,.641,.153);
  orb(latch,0x2265f6,0,0,.09,.498,.498,.164);
  star(latch,0,0,.276,.701);
  ring(latch,0xffdb4a,0,0,.127,.527,.036);
  detail(latch, 'toy-chest-lock', g=>{
    for(let i=0;i<10;i++)orb(g,P.cream,.584*sin(i*TAU/10),.584*cos(i*TAU/10),.067,.029);
  });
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
    // Spring, bowling ball, block, feather and peel have different
    // landing sounds. Each impact gets quieter as it loses energy.
    audio.material((['metal','wood','rubber','brush','paper'] as const)[i],min(1,power*.103));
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
    if(!f.moved){
      if(a.i===3)audio.material('brush',.58);
      else audio.chime('grab');
    }
    f.moved=true;
    a.rest=false;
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
    if(speed>1.8) {
      if(!a.held)a.squashV=max(a.squashV,min(4.91,impulse*f*.521));
      if(!b.held)b.squashV=max(b.squashV,min(4.91,impulse*(1-f)*.521));
    }
    if(b.i===4 && b.slip<=0) {
      b.slip=.64;
      const sign=dx<0?-1:1;
      if(!a.held){a.vx=-sign*7.6; a.spin=sign*9;a.vy=5.9;}
      if(!b.held)b.vx=sign*7.6;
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
      for(const f of fingers.values()){
        if(f.chest&&!f.moved)open=min(open,.39);
      }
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
