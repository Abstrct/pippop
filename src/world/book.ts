/* The toy roundabout. One figure at a time can spring out for a closer
 * look. A finger on the ride itself always gets the last word. */
import * as THREE from 'three';
import { audio } from '../core/audio';
import { TOYS } from '../lore';
import { band, cast, joint, oval, sheet, tau, turned } from './craft';
import { P, plastic, geo, part, reducedMotion, starGeo } from './kit';
import { makeToy, type ToyCtl } from './toys';
import { Crowd } from './crowd';
import { world, type Stage } from './world';
import { storybook } from './story';

export function carousel(tapped: (id: string) => void): Stage & {
  poke(id: string): void;
  tell(i: number, point: (page:number, step:number, ready:boolean) => void): void;
  close(): void;
} {
  const group = new THREE.Group();
  const toys: ToyCtl[] = [];
  const ids = Object.keys(TOYS).map(Number);
  const ride = new Crowd(); group.add(ride);
  const canopy = cast('canopy', g => {
    for (let i=0; i<16; i++) {
      const sector = joint(g);
      sector.rotation.y = i*tau/16;
      const paint = i%2 ? P.red : P.cream;
      sector.add(sheet(paint,8,7,(u,v) => {
        const a = (u-.5)*tau/16;
        const r = .386+5.034*(1-v);
        const rise = .122*Math.sin(u*Math.PI)*Math.sin(v*Math.PI);
        return [Math.sin(a)*r,5.476+1.77*v-.301*Math.sin(v*Math.PI)+rise,Math.cos(a)*r];
      }),oval(paint,0,5.306,5.291,1.091,.442,.143,20),
        oval(0xffb323,1.04,5.113,5.241,.112,.147,.112,10),
        oval(0xffda39,1.04,4.929,5.241,.067,.07,.067,8));
      const pin = i%2 ? P.cream : P.red;
      sector.add(part(starGeo(),plastic(pin),0,5.206,5.441,.347,.347,.16));
    }
    g.add(part(geo.cyl(5.37,5.37,.267,80),plastic(0xd0344c),0,5.366),
      band(0xffb204,5.516,5.378,.083,88),band(0xf47915,5.425,5.351,.045,88),band(P.sun,7.217,.382,.102),
      band(0xffb204,6.98,.96,.058,44),
      oval(P.red,0,7.297,0,.371,.186,.371));
  },'paper');
  canopy.castShadow = false;
  ride.add(canopy);
  const stage = cast('roundabout', g => {
    // A painted centre drum hides the reverse side of each passing figure.
    g.add(turned(0x1cb5ce,[[0,-.52],[5.342,-.52],[5.56,-.31],[5.56,0],[3.57,0],[3.57,5.387],[0,5.387]],80),
      band(0x185abf,-.472,5.31,.143,80),band(P.sun,-.034,5.571,.114,80),band(P.red,-.259,5.511,.133,80),
      band(P.sun,.239,3.594,.192,64),band(0x168ccb,.505,3.581,.113,64),band(P.sun,4.879,3.568,.136,64),band(0x67e9dd,2.531,3.582,.053,48));
    for (let i=0; i<ids.length; i++) {
      const pole = joint(g);
      pole.rotation.y = Math.PI/2 - i*tau/ids.length;
      pole.add(part(geo.cyl(.052,.052,5.312,9),plastic(0xffd871),0,2.656,4.309),
        oval(P.sun,0,.112,4.309,.162,.179,.162,10),
        oval(P.sun,0,-.25,5.607,.175,.147,.044,9));
      // Painted diamonds echo the striped canvas above.
      const trim = part(geo.box(.196,.196,.043), plastic(i%2 ? P.cream : 0xfd6898), 0,-.25,5.647);
      trim.rotation.z = Math.PI/4;
      pole.add(trim, oval(0xffdf43,0,4.886,4.309,.105,.155,.105,10),
        oval(0xffed9a,0,4.706,4.309,.079,.076,.079,8));
      if (i%2) pole.add(part(starGeo(),plastic(P.cream),0,2.531,3.648,.367,.367,.28));
    }
  });
  stage.castShadow = false;
  ride.add(stage);
  const topper=part(starGeo(),plastic(P.sun,{glow:.2}),0,7.827,0,1.24);
  group.add(topper);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const view={ pos: new THREE.Vector3(0,6,19), look: new THREE.Vector3(0,3.47,0), fitWidth:13, fitHeight:10.94 };
  let story: ReturnType<typeof storybook> | undefined;
  function close() {
    story?.close();
    ride.visible=topper.visible=true;
    view.fitHeight=10.94;
  }
  const hits: THREE.Object3D[] = [];
  let held = false, paused = 0, turnBy = 0, chosen = -1, rotation = 0;
  const lifts = new Float32Array(ids.length);
  const bulbs = new THREE.InstancedMesh(geo.ball(8), new THREE.MeshBasicMaterial(), 44);
  const socket = new THREE.Object3D();
  for (let i=0; i<bulbs.count; i++) {
    const a = tau*(i+.5)/bulbs.count;
    socket.position.set(5.627*Math.sin(a),-.225,5.627*Math.cos(a));
    socket.scale.setScalar(.073);
    socket.updateMatrix();
    bulbs.setMatrixAt(i,socket.matrix);
  }
  ride.add(bulbs);
  const bulb = new THREE.Color();
  let lamps = -1;
  function glow(t:number) {
    // One warm pool of light travelling around the foot of the ride.
    const pulse = reducedMotion() ? 0 : Math.floor(t*13)%bulbs.count;
    if(lamps===pulse) return;
    lamps=pulse;
    for (let i=0; i<bulbs.count; i++) {
      const k=(i+pulse)%11;
      bulbs.setColorAt(i,bulb.setHex(k<3?0xffffff:k<5?0xffed7f:0xffb116));
    }
    bulbs.instanceColor!.needsUpdate=true;
  }
  ids.forEach((id, i) => {
    const t = makeToy(id); const a = (i / ids.length) * Math.PI * 2;
    t.root.position.set(Math.cos(a) * 4.82, 1.47, Math.sin(a) * 4.82);
    t.root.rotation.y = Math.PI / 2 - a; t.root.userData.pick = String(id);
    // a finger-sized ball around each toy (unseen) so a tap on a small, moving toy still lands on it
    const hit = new THREE.Mesh(geo.ball(10), hitMaterial);
    hit.scale.set(0.68, 0.87, 0.68); hit.position.y = 0.62; t.root.add(hit); hits.push(hit);
    ride.add(t.root); toys.push(t);
    const saddle = cast('carousel-seat-'+i%2, g=>{
      g.add(part(geo.cyl(.563,.462,.13,24),plastic(i%2 ? P.cream : P.sun),0,-.065),
        band(i%2?0xffad17:0xe84053,-.109,.491,.039,24));
    });
    t.root.add(saddle);
    // Cabins are small on screen. Keep them brightly lit below the canopy.
    t.root.traverse(o => { o.castShadow = false; });
  });
  ride.arrange(new Map(toys.map((ctl,i)=>[i,{ctl}])));
  function poke(id: string) {
    close();
    const i = ids.indexOf(Number(id));
    if (i < 0) return;
    world.nudge(0);
    rotation = group.rotation.y;
    const angle = i*tau/ids.length - Math.PI/2 - rotation - ride.rotation.y;
    turnBy = Math.atan2(Math.sin(angle), Math.cos(angle));
    paused = 3.4;
    chosen = i;
    toys[i].squash(.86);
  }
  // The ride can spin. The pop-up set stays face-on while a finger works
  // the props. Project once per grab, never in the animation loop.
  function catchPage(_id:string,x:number,y:number) {
    if (!story?.root.visible) return;
    const centre=world.toScreen(new THREE.Vector3(0,0,1));
    const side=world.toScreen(new THREE.Vector3(5,0,1));
    const px=Math.max(1,(side.x-centre.x)/5);
    return story.grab((x-centre.x)/px,(centre.y-y)/px,px);
  }
  return {
    group, view,
    get spin() { return !story?.root.visible; },
    get grab() { return story?.root.visible ? catchPage : undefined; },
    tick(t, dt) {
      if(story?.root.visible) {
        story.tick(t,dt);
        if(story.root.visible)return;
        close();
      }
      const still = reducedMotion();
      glow(t);
      if (rotation !== group.rotation.y) {
        turnBy = 0; paused = 0; chosen = -1;
        rotation = group.rotation.y;
      }
      const step = turnBy * (still ? 1 : 1 - Math.exp(-7 * dt));
      ride.rotation.y += step;
      turnBy -= step;
      paused = Math.max(0, paused - dt);
      if (!paused) chosen = -1;
      ride.focus = chosen < 0 ? null : String(chosen);
      if (!held && !paused && !still) ride.rotation.y += dt * 0.16;
      // Alternate the two rows. Leave room for the crown and the folded sails.
      const heading = group.rotation.y + ride.rotation.y;
      toys.forEach((x,i) => {
        // Fold each saddle in towards its pole as it turns out of sight. This
        // keeps the back row from showing through the sides on small screens.
        const a = i*tau/ids.length;
        const k = THREE.MathUtils.smoothstep(Math.sin(a-heading), -.31, .39);
        hits[i].visible = x.root.visible = k > .001;
        if (!x.root.visible) { lifts[i] = 0; return; }
        const pop = i===chosen ? 1-THREE.MathUtils.smoothstep(Math.abs(turnBy),.058,.41) : 0;
        const lift = lifts[i] += (pop-lifts[i])*(still ? 1 : 1-Math.exp(-dt*9.4));
        const r = 4.309 + .51*k + lift*1.375;
        x.root.position.x = Math.cos(a)*r; x.root.position.z = Math.sin(a)*r;
        const saddle = i%2 ? 2.768 : .636;
        const size = Math.min(1.17,1.67/x.height);
        const display = Math.min(2.13,2.93/x.height);
        const dim = chosen<0 || i===chosen ? 0 : .28*lifts[chosen];
        x.root.scale.setScalar(k * (size*(1-dim) + lift*(display-size)));
        x.tick(still ? 0 : t,dt);
        const bob = still ? 0 : Math.sin(t * 1.6 + i * 1.3) * .23;
        x.root.position.y = THREE.MathUtils.lerp(saddle+bob,2.59-display*x.height*.5+bob*.4,lift);
      });
    },
    poke,
    tell(i,point) {
      world.nudge(0);
      held=false;
      rotation=group.rotation.y;
      story ??= storybook(group);
      story.root.rotation.y=-rotation;
      story.tell(i,point);
      if (!story.root.visible) { close(); return; }
      world.resetZoom();
      // The folded set has no tall finial. Use that headroom on small phones.
      view.fitHeight=8.93;
      ride.visible=topper.visible=false;
    },
    close,
    pickables: () => story?.root.visible ? [] : hits,
    guide() {
      if (chosen >= 0 || story?.root.visible) return null;
      const angle = Math.PI/2 + group.rotation.y + ride.rotation.y;
      const index = THREE.MathUtils.euclideanModulo(Math.round(angle*ids.length/tau),ids.length);
      return hits[index].getWorldPosition(new THREE.Vector3());
    },
    onHover: (id) => { held = !!id; },
    onPick(id) {
      if(story?.root.visible){
        story.next();
        if (!story.root.visible) close();
        return;
      }
      if (!id) { world.nudge(.027); return; }
      poke(id);
      audio.chime('squeak');
      tapped(id);
    },
    dispose() { ride.release(); story?.dispose(); toys.forEach((x) => x.dispose()); },
  };
}
