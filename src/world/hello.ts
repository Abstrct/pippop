/* A little music box you can play with before choosing a name. Only the parcel starts setup.
 * The balloons pop and grow back, and the two friends respond to touch even while we wait. */
import * as THREE from 'three';
import { audio } from '../core/audio';
import { P, blob, heartGeo, confetti, ease, felt, geo, part, plastic, reducedMotion, starGeo, tween } from './kit';
import { makeToy } from './toys';
import type { Stage } from './world';

function plinth() {
  const table = new THREE.Group();
  table.userData.pick = 'drum';
  const rim = (r: number, tube: number, y: number, color: number) =>
    part(geo.ring(r, tube, 96), plastic(color), 0, y).rotateX(Math.PI / 2);
  table.add(
    part(geo.cyl(3.69,3.6,.5,96), plastic(0xff244f), 0,-.34),
    rim(3.45,.16,-.55,0xe61b44),
    rim(3.57,.17,-.11,0xffb118),
    part(geo.cyl(3.53,3.55,.12,96), felt(0x4ae1ac), 0,-.04),
    rim(3.44,.052,.008,0x94ffd6),
  );
  const stamp = new THREE.Object3D();
  const row = (shape: THREE.BufferGeometry, n: number, r: number, y: number, size: THREE.Vector3) => {
    const batch = new THREE.InstancedMesh(shape, felt(P.cream), n);
    for (let i = 0; i < n; i++) {
      const a = i*2*Math.PI/n;
      stamp.position.set(Math.sin(a)*r,y,Math.cos(a)*r);
      stamp.rotation.y = a; stamp.scale.copy(size);
      stamp.updateMatrix(); batch.setMatrixAt(i,stamp.matrix);
    }
    table.add(batch);
    return batch;
  };
  const seam = row(geo.ball(8), 72, 3.26, .022, new THREE.Vector3(.084,.012,.019));
  const studs = row(geo.ball(10), 36, 3.645, -.36, new THREE.Vector3(.067,.067,.025));
  return { table, dispose() { seam.dispose(); studs.dispose(); } };
}

function gift() {
  const box = new THREE.Group();
  box.userData.pick = 'box';
  box.rotation.y = -.23;
  const gold = plastic(0xffbd09, { rough: .27, glow: .09 });
  const blue = plastic(0x095ef1, { rough: .3 });
  const lid = new THREE.Group();
  lid.position.y = 1.87;
  box.add(part(geo.box(2.52,1.97,2.52,.19),blue,0,1),
    part(geo.box(.54,1.99,2.56,.08),gold,0,1),
    part(geo.box(2.56,1.99,.54,.08),gold,0,1), lid);
  lid.add(part(geo.box(2.75,.57,2.75,.17), plastic(0x1a83ff),0,.285),
    part(geo.box(.56,.607,2.79,.08),gold,0,.285),
    part(geo.box(2.79,.607,.56,.08),gold,0,.285));
  // A pair of folded ribbon loops, with real holes and rounded fabric edges.
  const band = new THREE.Shape();
  band.moveTo(-.2,-.058); band.lineTo(.2,-.058);
  band.bezierCurveTo(.275,-.058,.275,.058,.2,.058); band.lineTo(-.2,.058);
  band.bezierCurveTo(-.275,.058,-.275,-.058,-.2,-.058);
  for (const sign of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([[0,.73],[.46,1.15],[.93,1.3],[1.16,1.09],[1.1,.79],[.76,.67],[.04,.69]].map(([x,y]) => new THREE.Vector3(sign*x,y,0)));
    const loop = new THREE.ExtrudeGeometry(band, { extrudePath: path, steps: 44, curveSegments: 4, bevelEnabled: false });
    lid.add(part(loop,gold));
  }
  lid.add(part(geo.box(.55,.55,.7,.21),gold,0,.84,0));
  // Stars printed on all four panels.
  const print = new THREE.InstancedMesh(starGeo(), plastic(0x6ddfff), 24);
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
  const badge = new THREE.Group(); badge.position.set(0,1.05,1.34); box.add(badge);
  badge.add(part(starGeo(),plastic(0xffdb19,{ glow: .25 }),0,0,0,1.02,1.02,.77));
  for (const s of [-1,1]) {
    badge.add(part(geo.ball(12),plastic(P.ink),s*.133,.032,.107,.038,.056,.035),
      part(geo.ball(12),plastic(0xff7573),s*.202,-.059,.108,.051,.032,.017));
  }
  badge.add(part(new THREE.TorusGeometry(.067,.016,8,16,Math.PI),plastic(P.ink),0,-.049,.12).rotateZ(Math.PI));
  return { box, lid, dispose: () => print.dispose() };
}

function balloon(color: number, side: number) {
  const g = new THREE.Group();
  g.userData.pick = side < 0 ? 'left' : 'right';
  const rubber = plastic(color, { rough: .23, glow: .08 });
  const bulb = part(geo.ball(32),rubber,0,0,0,.51,.62,.51);
  const string = new THREE.CatmullRomCurve3([[0,-.6],[.08,-.99],[-.05,-1.35],[.06,-1.72]].map(([x,y]) => new THREE.Vector3(x,y,0)));
  g.add(bulb, part(geo.cone(.076,.16),rubber,0,-.63),
    part(new THREE.TubeGeometry(string,18,.014,5),felt(P.white)),
    part(geo.ball(14),plastic(P.white,{glow:.75}),-.235,.295,.389,.06,.12,.04).rotateZ(-.6),
    part(geo.ball(10),plastic(P.white,{glow:.75}),-.334,.138,.383,.035));
  let growing = false;
  return {
    g,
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

export interface HelloStage extends Stage { open(): void; wiggle(): void }
export function helloStage(on: { pick: () => void }): HelloStage {
  const group = new THREE.Group(), base = plinth(), parcel = gift();
  const { box, lid } = parcel;
  const bear = makeToy(1), duck = makeToy(11);
  bear.root.userData.pick = 'bear'; bear.root.position.set(-2.22,.04,.8);
  bear.root.rotation.y = .36; bear.root.scale.setScalar(1.33);
  duck.root.userData.pick = 'duck'; duck.root.position.set(2.21,.04,.93);
  duck.root.rotation.y = -.53; duck.root.scale.setScalar(1.46);
  const left = balloon(0xff315e,-1), right = balloon(0xffb600,1);
  group.add(base.table,box,bear.root,duck.root,left.g,right.g);
  for (const [x,z,r] of [[0,0,2.44],[-2.22,.8,1.01],[2.21,.93,.97]]) {
    const shade = blob(r); shade.position.set(x,.03,z); group.add(shade);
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
  let opened = false, wig = 0, bounce = 0, hover = false;
  const stage: HelloStage = {
    group, spin: true,
    view: { pos: new THREE.Vector3(0,4.39,10.7), look: new THREE.Vector3(0,.84,0), fitWidth: 8.55, fitHeight: 6.45 },
    tick(t,dt) {
      wig = Math.max(0,wig-dt); bounce = Math.max(0,bounce-dt);
      if (!opened) {
        const k = wig ? Math.sin(Math.PI*wig/.55) : Math.max(0,Math.sin(t*1.8)-.82)*3.1;
        box.rotation.z = k*Math.sin(t*23)*.067;
        lid.position.y = 1.87+k*.16 + (hover ? .065 : 0);
      }
      box.position.y = .02+Math.sin(Math.PI*bounce/.46)*.3;
      const spread = Math.min(5.6, Math.max(3.34, 2.1+innerWidth/Math.max(innerHeight,1)*1.9));
      left.g.position.set(-spread+Math.cos(t*.73)*.12,2.85+.14*Math.sin(t*1.3),-.56);
      left.g.rotation.z = .19+Math.sin(t)*.055;
      right.g.position.set(spread+.13*Math.sin(t*.84),2.58+.11*Math.cos(t*1.33),-.41);
      right.g.rotation.z = -.21+.07*Math.cos(t*.95);
      bear.tick(t,dt); duck.tick(t,dt);
    },
    guide: () => box.localToWorld(new THREE.Vector3(0,1.2,0)),
    pickables: () => [group],
    onHover: id => { hover = id === 'box'; },
    onPick(id) {
      if (id === 'left') left.pop();
      if (id === 'right') right.pop();
      if (id === 'box') on.pick();
      if (id?.startsWith('key')) play(Number(id.slice(-1)));
      if (id === 'duck' || id === 'bear') {
        const toy = id === 'bear' ? bear : duck;
        toy.squash(.95); audio.chime(id === 'bear' ? 'hug' : 'squeak');
      }
      if (id === 'drum') { audio.chime('boing'); if (!reducedMotion() && !opened) bounce = .46; }
    },
    open() {
      if (opened) return;
      opened = true; box.rotation.z = 0;
      tween(1.15,k => {
        lid.position.set(k*1.98,1.87+Math.sin(k*Math.PI)*2.9-k*1.78,-k*1.75);
        lid.rotation.set(k*Math.PI*2,0,-k*.19);
        lid.scale.setScalar(1-k*.4);
        box.scale.y = 1-k*.22;
      }, { ease: ease.inOut });
      confetti(group,new THREE.Vector3(0,2.4,0),{ n:80,power:3.8,stars:true });
      tween(1,k => {
        bear.root.position.set(-2.22*(1-k),.04+1.55*k+Math.sin(k*Math.PI)*1.75,.8*(1-k));
        bear.root.rotation.y = .36*(1-k)+k*Math.PI*2;
        bear.root.scale.setScalar(1.33+k*.39);
      }, { ease: ease.inOut, delay:.3, done: () => bear.squash(.62) });
    },
    wiggle() { if (!reducedMotion()) wig = .55; },
    dispose() { parcel.dispose(); base.dispose(); bear.dispose(); duck.dispose(); },
  };
  return stage;
}
