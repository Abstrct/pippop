/* Every object on the welcome drum is a toy. Setup lives on its own
 * button so a curious tap on the parcel never leaves play. */
import * as THREE from 'three';
import { audio } from '../core/audio';
import { P, blob, heartGeo, confetti, ease, felt, geo, part, plastic, reducedMotion, starGeo, tween } from './kit';
import { drumStage } from './drum';
import { band, cast, cord, joint, oval, sheet, sides, turned } from './craft';
import { jack } from './jack';
import { catchStar, parcelFriends, starClasp } from './parcel-life';
import { rocking } from '../core/rock';
import { favouriteColour, remember } from '../play/memory';
import { makeToy } from './toys';
import { world, type Stage } from './world';

function gift() {
  const box = new THREE.Group();
  box.userData.pick = 'box';
  box.rotation.y = -.23;
  const gold = plastic(0xffbd09, { rough: .27, glow: .09 });
  const hinge=joint(box,0,1.87,-1.288);
  const lid=joint(hinge,0,0,1.288);
  // Hollow walls with foil over each edge. The front ribbon holds the
  // smiling latch even while the lid is propped up behind the box.
  box.add(cast('parcel-tin',g=>{
    const blue=plastic(0x0953e4);
    g.add(part(geo.box(2.498,.22,2.498,.106),blue,0,.112),
      part(geo.box(2.34,.18,2.34,.082),plastic(0x142e8a),0,1.791),
      part(geo.cyl(.695,.844,.117,36),plastic(0x091949),0,1.852),
      band(0x2887ee,1.892,.762,.062,40));
    for (let i=0;i<4;i++) {
      const wall=joint(g);
      wall.rotation.y=i*Math.PI/2;
      wall.add(part(geo.box(2.51,1.97,.217,.1),blue,0,1,1.142),
        part(geo.box(.536,1.98,.191,.056),gold,0,1,1.189),
        part(geo.box(2.471,.071,.154,.034),plastic(0x19c6ff),0,1.971,1.132),
        part(geo.box(.541,.089,.289,.036),gold,0,1.968,1.143));
    }
  }));
  lid.add(part(geo.box(2.75,.57,2.75,.17), plastic(0x117cff),0,.285),
    part(geo.box(.56,.607,2.79,.08),gold,0,.285),
    part(geo.box(2.79,.607,.56,.08),gold,0,.285));
  lid.add(cast('parcel-lining',g=>{
    g.add(part(geo.box(2.444,.068,2.444,.033),plastic(0x073aaf),0,-.039),
      part(geo.box(2.259,.064,2.259,.031),plastic(0x2b87fb),0,-.078));
    for (let i=0;i<14;i++) {
      const a=i*Math.PI/7;
      g.add(part(starGeo(),plastic(i%2?P.sun:P.cream),.944*Math.cos(a),-.121,.944*Math.sin(a),.179,.179,.1)
        .rotateX(Math.PI/2).rotateZ(a));
    }
  }));
  lid.add(cast('parcel-bow', g => {
    for (const s of sides) {
      const loop = new THREE.CatmullRomCurve3([[.04,.751,.024],[.49,1.21,-.051],[1.03,1.343,.053],[1.196,1.012,.183],
        [.955,.783,.233],[.546,.787,.231],[.091,.81,.051]].map(([x,y,z]) => new THREE.Vector3(s*x,y,z)));
      const ribbon = (u: number, v: number): [number,number,number] => {
        const p = loop.getPoint(u), t = loop.getTangent(u), w = (v-.5)*(.27 + .275*Math.sin(u*Math.PI));
        const curl = w*(.39+.42*Math.sin(Math.PI*u)) + .026*Math.cos((v-.5)*Math.PI);
        return [p.x+s*t.y*curl, p.y-s*t.x*curl, p.z+w];
      };
      g.add(sheet(0xffb611,42,9,ribbon));
      for (const v of [0,1]) g.add(cord(0xffd955,.022,Array.from({length:29},(_,i) => ribbon(i/28,v)),42));
      const tail = new THREE.CatmullRomCurve3([[.102,.754,.195],[.429,.673,.791],[.689,.623,1.158],[.785,.536,1.357],
        [.818,.323,1.437],[.843,.154,1.43]].map(([x,y,z]) => new THREE.Vector3(s*x,y,z)));
      g.add(sheet(0xffbd13,26,12,(u,v) => {
        const notch = .126*(1-Math.abs(v*2-1))*Math.pow(u,8);
        const p = tail.getPoint(u-notch);
        return [p.x+s*.374*(v-.5),p.y+.017*Math.cos(11*v),p.z-.136*(v-.5)*(1-u)+.022*Math.sin(9*v)];
      }));
    }
    g.add(part(geo.box(.516,.498,.697,.162),plastic(0xffbf16),0,.853,.068));
  },'silk'));
  // Stars printed on all four panels.
  const print = new THREE.InstancedMesh(starGeo(), plastic(0x6bddff), 24);
  const stamp = new THREE.Object3D();
  for (let side = 0; side < 4; side++) {
    const a = side*Math.PI/2;
    for (let j = 0; j < 6; j++) {
      const s = j < 3 ? 1 : -1;
      stamp.position.set(s*(j%3 === 1 ? .98 : .58), .42+(j%3)*.55, 1.26);
      stamp.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP,a);
      stamp.rotation.set(0,a,j*.73,'YXZ');
      const r = j%3 === 1 ? .3 : .19;
      stamp.scale.set(r,r,.065);
      stamp.updateMatrix(); print.setMatrixAt(side*6+j, stamp.matrix);
    }
  }
  box.add(print);
  // A smiling star clasp, slightly proud of the wrapping.
  const badge = starClasp();
  badge.position.set(0,1.05,1.36); box.add(badge);
  return { box, lid, badge, hinge, dispose: () => print.dispose() };
}

function balloon(color: number, side: number) {
  const g = new THREE.Group();
  g.userData.pick = side < 0 ? 'left' : 'right';
  const rubber = plastic(color, { rough: .23, glow: .05 });
  const bulb = cast('balloon:'+color, b => {
    b.add(turned(color,[[0,-.581],[.091,-.56],[.195,-.49],[.311,-.387],[.418,-.241],[.488,-.064],[.51,.099],
      [.493,.267],[.442,.397],[.365,.502],[.246,.588],[.12,.633],[0,.643]],40),band(color,-.566,.056,.026),
      oval(P.white,-.286,.32,.345,.049,.11,.039).rotateZ(-.52),oval(P.white,-.371,.177,.344,.034));
  });
  const string = new THREE.CatmullRomCurve3([[0,-.59,0],[.072,-.87,0],[-.036,-1.12,0],[-.096,-1.25,-.03],[.034,-1.31,-.055],
    [.083,-1.234,-.016],[-.019,-1.253,.054],[-.056,-1.442,.08],[.048,-1.722,.092]].map(([x,y,z]) => new THREE.Vector3(x,y,z)));
  const knot=joint(g,0,-.613,0);
  knot.add(part(geo.cone(.076,.143),rubber),
    part(new THREE.TubeGeometry(string,40,.017,6),felt(P.white),0,.613,0));
  g.add(bulb);
  let growing = false, held=false;
  const offset=new THREE.Vector3(), speed=offset.clone(), target=offset.clone();
  let squeeze=0, flick=0;
  return {
    g,
    grab() {
      if (growing) return;
      held=true;
      const from=offset.clone();
      const centre=g.getWorldPosition(new THREE.Vector3());
      const pixel=2*centre.distanceTo(world.camera.position)/(innerHeight*world.camera.projectionMatrix.elements[5]);
      const turn=g.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world.camera.quaternion);
      return {
        move(dx:number, dy:number) {
          target.set(dx*pixel,-dy*pixel,0).applyQuaternion(turn).add(from).clampLength(0,2.8);
        },
        release(cancelled:boolean) {
          held=false;
          if (!cancelled && target.lengthSq()>.12) {
            audio.material('rubber',Math.min(1,.36+target.length()*.25));
            flick=1;
          }
          target.setScalar(0);
        },
      };
    },
    tick(dt:number) {
      if (!held && !squeeze && !flick && !offset.lengthSq() && !speed.lengthSq()) return;
      if (reducedMotion()) {
        offset.copy(target); speed.setScalar(0); flick=0; squeeze=held?1:0;
      } else {
        const steps=Math.max(1,Math.ceil(dt*120)), h=dt/steps;
        for(let i=0;i<steps;i++) {
          const k=held?940:58;
          speed.addScaledVector(target,h*k).addScaledVector(offset,-h*k).multiplyScalar(1-h*(held?43:6));
          offset.addScaledVector(speed,h);
        }
        flick=Math.max(0,flick-dt*1.8);
        squeeze+=((held?1:0)-squeeze)*(1-Math.exp(-dt*14));
        if (!held && squeeze<.001 && speed.lengthSq()<.0001 && offset.lengthSq()<.00001) {
          offset.setScalar(0); speed.setScalar(0); squeeze=0;
        }
      }
      g.position.add(offset);
      g.rotation.z+=.099*offset.x;
      // The ribbon trails behind the bulb and keeps swinging after release.
      knot.rotation.z=Math.tanh(-.054*speed.x)*.86;
      const pressure=.13*squeeze+.072*Math.sin(flick*4*Math.PI)*flick;
      bulb.scale.set(1+pressure,1-pressure,1);
      knot.position.y=-.613*(1-pressure);
    },
    pop() {
      if (growing) return;
      growing = true;
      audio.chime('pop');
      confetti(g.parent!,g.position.clone(),{n:18,power:1.8,stars:true});
      g.scale.setScalar(.001);
      tween(.65,k => g.scale.setScalar(Math.max(.001,k)),{delay:.85,ease:ease.back,done:() => { growing = false; }});
    },
  };
}

export interface HelloStage extends Stage { open(): void; wiggle(): void; tuck(): void; fit(width:number):void }
export function helloStage() {
  const group = new THREE.Group(), base = drumStage(true), parcel = gift();
  const { box, hinge } = parcel;
  let pinwheel: ReturnType<typeof makeToy> | undefined;
  let space=innerWidth;
  const bear = makeToy(1,{poseable:true}), duck = makeToy(11);
  const arrival = catchStar(parcel.badge);
  const friends = parcelFriends(bear,duck,box,hinge);
  bear.root.userData.pick = 'bear'; bear.root.position.set(-2.22,.04,.8);
  bear.root.rotation.y = .36; bear.root.scale.setScalar(1.408);
  duck.root.userData.pick = 'duck'; duck.root.position.set(2.21,.04,.93);
  duck.root.rotation.y = -.53; duck.root.scale.setScalar(1.534);
  const left = balloon(favouriteColour(0xff315e),-1), right = balloon(0xffb600,1);
  group.add(base,box,bear.root,duck.root,left.g,right.g);
  for (const [x,z,r] of [[0,0,2.44],[-2.22,.8,1.16],[2.21,.93,1.06],[-2.22,.96,.82],[2.21,.93,.764]]) {
    const shade = blob(r); shade.position.set(x,.037,z); group.add(shade);
  }
  // Three little inlaid keys. A tap sinks the key, strikes a bell and lifts a matching shape.
  const keyTarget = new THREE.MeshBasicMaterial({ visible: false });
  const keys = [starGeo(),heartGeo(),geo.ball(20)].map((shape,i) => {
    const x = (i-1)*.96, z = 2.28-x*x*.19;
    const pad = new THREE.Group();
    pad.position.set(x,.07,z); pad.userData.pick = 'key'+i;
    pad.add(part(geo.cyl(.37,.39,.09,32),plastic(0x28be9d),0,-.02),
      part(geo.cyl(.353,.36,.095,32),plastic(P.cream),0,.03));
    const top = part(shape,plastic([0xff9e0c,0xff275c,0x098aff][i]),0,.12,0);
    top.rotation.x = -Math.PI/2;
    if (i === 2) top.scale.set(.218,.218,.08); else top.scale.set(.44,.44,.28);
    // The edge-on keys are very shallow on a small phone. Catch a tap a little above the pad.
    const target = new THREE.Mesh(geo.ball(10), keyTarget);
    target.scale.set(.47,.28,.51); target.position.y = .11;
    pad.add(top, target); group.add(pad);
    return { pad, top, pressed: false };
  });
  function play(i: number) {
    const key = keys[i];
    if (key.pressed) return;
    key.pressed = true;
    audio.bell([523,659,784][i],.68);
    tween(.65,k => {
      key.pad.position.y = .07-.08*Math.max(0, Math.sin(k*Math.PI*4))*(1-k);
      key.top.position.y = .12+Math.sin(k*Math.PI)*.8;
      key.top.rotation.x = -Math.PI/2+Math.PI*2*k;
    }, { ease: ease.lin, done: () => { key.pressed = false; } });
  }
  function reframe(up:boolean) {
    const v=stage.view;
    v.look.y=up?1.437:.84;
    v.pos.y=up?4.987:4.39;
    v.fitHeight=up?7.12:6.26;
    if(world.current===stage) world.aim(v.pos,v.look);
  }
  const surprise=jack(box,hinge,reframe);
  let opened = false, wig = 0, bounce = 0, hover = false;
  const roll = rocking(.34, () => {
    if (opened || !stage.idlePacing) return;
    audio.material('rattle');
    friends.greet('drum');
    surprise.press();
  });
  const stage: HelloStage = {
    group, spin: true,
    onFit: arrival?.fit,
    onTurn: roll.push,
    view: { pos: new THREE.Vector3(0,4.39,10.7), look: new THREE.Vector3(0,.84,0), fitWidth: 8.16, fitHeight: 6.26 },
    tick(t,dt) {
      wig = Math.max(0,wig-dt); bounce = Math.max(0,bounce-dt);
      surprise.tick(t,dt);
      if (!opened && surprise.closed) {
        const k = wig ? Math.sin(Math.PI*wig/.55) : Math.max(0,Math.sin(t*1.8)-.82)*3.1;
        box.rotation.z = k*Math.sin(t*23)*.067;
        hinge.position.y = 1.87+k*.16 + (hover ? .065 : 0);
      } else {
        box.rotation.z=0;
        hinge.position.y=1.87;
      }
      box.position.y = .02+Math.sin(Math.PI*bounce/.46)*.3;
      const spread = space<innerWidth?3.249:Math.min(5.6, Math.max(3.34, 2.1+space/Math.max(innerHeight,1)*1.9));
      left.g.position.set(-spread+Math.cos(t*.73)*.12,2.85+.14*Math.sin(t*1.3),-.56);
      left.g.rotation.z = .19+Math.sin(t)*.055;
      right.g.position.set(spread+.13*Math.sin(t*.84),2.58+.11*Math.cos(t*1.33),-.41);
      right.g.rotation.z = -.21+.07*Math.cos(t*.95);
      left.tick(dt); right.tick(dt);
      bear.tick(t,dt); duck.tick(t,dt); pinwheel?.tick(t,dt);
      friends.tick(dt,!!stage.idlePacing && surprise.closed,opened);
      arrival?.step(dt);
    },
    guide: () => box.localToWorld(new THREE.Vector3(0,1.2,0)),
    grab: id => id==='left'?left.grab():id==='right'?right.grab():undefined,
    pickables: () => [group],
    onHover: id => { hover = id === 'box'; friends.look(id); },
    onPick(id) {
      if (!opened) friends.greet(id);
      if (id === 'left') left.pop();
      if (id === 'right') right.pop();
      if (id === 'box' || id === 'guest') {
        if(opened) bear.squash(.72);
        else surprise.press(id==='guest');
      }
      if (id?.startsWith('key')) play(Number(id.slice(-1)));
      if (id === 'duck' || id === 'bear' || id === 'wind') {
        const toy = id === 'bear' ? bear : id==='wind' && pinwheel ? pinwheel : duck;
        toy.squash(.95);
        if (id==='duck') {
          remember('traveller',true);
          audio.chime('squeak');
        } else audio.material(id === 'bear' ? 'plush' : 'rattle',.94);
      }
      if (id === 'drum') { audio.chime('boing'); if (!reducedMotion() && !opened) bounce = .46; }
    },
    open() {
      if (opened) return;
      surprise.reset();
      reframe(true);
      box.scale.setScalar(1);
      bear.bear!.left.rotation.z=-.6;
      duck.root.position.y=.04;
      duck.root.rotation.set(0,-.53,0);
      opened = true; box.rotation.z = 0;
      tween(.688,k => {
        hinge.rotation.x=-2.462*k;
        box.scale.y = 1-k*.22;
      }, { ease: ease.inOut });
      pinwheel=makeToy(20);
      const wheel=pinwheel.root;
      group.add(wheel);
      wheel.position.set(-2.22,.042,.8);
      wheel.userData.pick='wind';
      wheel.scale.setScalar(.001);
      tween(.678,k=>wheel.scale.setScalar(Math.max(.001,k*1.276)),{ease:ease.back,delay:.836});
      confetti(group,new THREE.Vector3(0,2.4,0),{ n:80,power:3.8,stars:true });
      tween(1,k => {
        bear.root.position.set(-2.22*(1-k),.04+1.55*k+Math.sin(k*Math.PI)*1.75,.8*(1-k));
        bear.root.rotation.y = .36*(1-k)+k*Math.PI*2;
        bear.root.scale.setScalar(1.408+k*.39);
      }, { ease: ease.inOut, delay:.3, done: () => bear.squash(.62) });
    },
    fit(width) {
      space=width;
      stage.view.fitWidth=8.294*innerWidth/Math.max(width,1);
    },
    tuck() { surprise.reset(); },
    wiggle() { if (!reducedMotion()) wig = .55; },
    dispose() { parcel.dispose(); bear.dispose(); duck.dispose(); pinwheel?.dispose(); },
  };
  return stage;
}
