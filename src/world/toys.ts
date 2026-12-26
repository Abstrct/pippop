/* The toys. Twenty-two of them, each built from chunky plastic shapes, each with its own little
 * life: wheels turn, rotors spin, the popper pops, the duck bobs. A toy stands on y = 0, about one
 * unit tall, facing +z. */
import * as THREE from 'three';
import { P, plastic, glass, geo, part, wordSprite, starGeo, reducedMotion } from './kit';

export interface ToyLook { sleep?: boolean; hidden?: boolean; building?: boolean; picked?: boolean; hover?: boolean; hug?: boolean }
/** Articulation points for the playroom. Head attachments follow the bear's nods and turns. */
export interface BearRig {
  head: THREE.Group;
  crown: THREE.Group;
  left: THREE.Group;
  right: THREE.Group;
  eyes: THREE.Object3D[];
  smile: THREE.Mesh;
  nose: THREE.Mesh;
  tie: THREE.Group;
}
export interface ToyCtl {
  root: THREE.Group;       // place this
  body: THREE.Group;       // bounces and squashes
  bear?: BearRig;
  eyes: THREE.Object3D[];
  typeId: number;
  height: number;
  tick(t: number, dt: number): void;
  look(l: ToyLook): void;
  squash(power?: number): void;
  /** A progress pill over the toy (being made, digging, popping): 0..1 and a short time, or null. */
  progress(frac: number | null, color?: string, label?: string): void;
  dispose(): void;
}

type Spin = { o: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number };

/** Two shiny eyes and a smile. */
function face(par: THREE.Object3D, x: number, y: number, z: number, s = 1, eyes: THREE.Object3D[] = [], smile = true, spacing = 0.1) {
  const e = s * 0.055;
  for (const sx of [-1, 1]) {
    const eye = part(geo.ball(14), plastic(P.ink, { rough: 0.15 }), x + sx * spacing * s, y, z, e, e * 1.25, e * 0.7);
    const hi = part(geo.ball(8), plastic(P.white, { glow: 0.6 }), 0.35, 0.4, 0.8, 0.35);
    eye.castShadow = hi.castShadow = hi.receiveShadow = false;
    eye.add(hi);
    par.add(eye); eyes.push(eye);
  }
  if (smile) {
    const mouth = part(geo.smile(), plastic(P.ink), x, y - 0.09 * s, z, 0.075 * s);
    mouth.rotation.z = Math.PI;
    mouth.castShadow = false;
    par.add(mouth);
  }
}

/** Small moulded details in one draw, even when they're different colours. */
type Bead = [color: number, x: number, y: number, z: number, rx: number, ry?: number, rz?: number, turn?: number];
function beads(details: Bead[], segments = 20) {
  const mesh = new THREE.InstancedMesh(geo.ball(segments), plastic(0xffffff), details.length);
  const stamp = new THREE.Object3D();
  details.forEach(([color, x, y, z, rx, ry = rx, rz = rx, turn = 0], i) => {
    stamp.position.set(x, y, z); stamp.scale.set(rx, ry, rz); stamp.rotation.y = turn;
    stamp.updateMatrix();
    mesh.setMatrixAt(i, stamp.matrix);
    mesh.setColorAt(i, new THREE.Color(color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
function wheel(par: THREE.Object3D, x: number, y: number, z: number, r: number, tire: number = P.black, hub: number = P.sun, spins?: Spin[]) {
  const w = new THREE.Group(); w.position.set(x, y, z);
  const t = part(geo.cyl(r, r, r * 0.6, 24), plastic(tire, { rough: 0.6 })); t.rotation.z = Math.PI / 2; w.add(t);
  const hb = part(geo.cyl(r * 0.5, r * 0.5, r * 0.66, 16), plastic(hub)); hb.rotation.z = Math.PI / 2; w.add(hb);
  par.add(w); spins?.push({ o: w, axis: 'x', speed: 3 });
  return w;
}

export function makeToy(typeId: number, options: { poseable?: boolean } = {}): ToyCtl {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const spins: Spin[] = [];
  const eyes: THREE.Object3D[] = [];
  let bear: BearRig | undefined;
  let answer = 0;
  // Sails and blades share their cutout within a single toy, unlike the kit's global shapes.
  const cutouts: THREE.ExtrudeGeometry[] = [];
  function cut(shape: THREE.Shape, options: THREE.ExtrudeGeometryOptions) {
    const geometry = new THREE.ExtrudeGeometry(shape, options);
    cutouts.push(geometry);
    return geometry;
  }
  let life: (t: number, dt: number) => void = () => {};
  let height = 1;
  const add = (o: THREE.Object3D) => { body.add(o); return o; };

  switch (typeId) {
    case 1: { // Bear — the boss, with a crown and a little hello
      const fur = 0xc47b43, biscuit = 0xffdb9f;
      const head = new THREE.Group(); head.position.set(0, 0.95, 0.035); add(head);
      head.add(part(geo.ball(), plastic(fur), 0, 0, 0, 0.435, 0.37, 0.37));
      const faceBits: Bead[] = [[biscuit, 0, -0.09, 0.325, 0.19, 0.12, 0.095]];
      add(part(geo.ball(24), plastic(fur), 0, 0.395, 0, 0.36, 0.36, 0.32));
      const paws: Bead[] = [[biscuit, 0, 0.365, 0.217, 0.22, 0.22, 0.14]];
      const arm = new THREE.Group(); arm.position.set(0.305, 0.536, 0.085); add(arm);
      arm.add(part(geo.ball(18), plastic(fur), 0, -0.095, 0.02, 0.118, 0.205, 0.134));
      arm.add(part(geo.ball(14), plastic(biscuit), 0, -0.165, 0.133, 0.072, 0.066, 0.04));
      const tie = new THREE.Group(); tie.position.set(0, 0.62, 0.31); add(tie);
      for (const sx of [-1, 1]) {
        faceBits.push([fur, sx * 0.326, 0.244, -0.047, 0.145],
          [0xffaa91, sx * 0.326, 0.244, 0.071, 0.087, 0.087, 0.052],
          [0xff887c, sx * 0.253, -0.038, 0.298, 0.069, 0.039, 0.018, sx * 0.54]);
        paws.push([fur, sx * 0.2, 0.127, 0.175, 0.157, 0.127, 0.18],
          [biscuit, sx * 0.2, 0.118, 0.328, 0.094, 0.076, 0.04]);
        const loop = part(geo.cone(0.085, 0.136, 16), plastic(P.red), sx * 0.08, 0, 0);
        loop.rotation.z = sx * Math.PI / 2; loop.scale.z = 0.65; tie.add(loop);
      }
      tie.add(part(geo.ball(12), plastic(0xff3951), 0, 0, 0.018, 0.058));
      if (!options.poseable) paws.push([fur, -0.365, 0.462, 0.082, 0.127, 0.174, 0.132]);
      add(beads(paws)); head.add(beads(faceBits));
      const nose = part(geo.ball(16), plastic(P.ink, { rough: 0.15 }), 0, -0.053, 0.421, 0.061, 0.044, 0.036);
      const smile = part(geo.smile(), plastic(P.ink), 0, -0.106, 0.414, 0.048).rotateZ(Math.PI);
      head.add(nose, smile);
      face(head, 0, 0.066, 0.341, 1.08, eyes, false, 0.143);
      const crown = new THREE.Group(); crown.position.set(-0.015, 0.364, 0); head.add(crown);
      const gold = plastic(P.sun, { glow: 0.1 });
      crown.add(part(geo.cyl(0.173, 0.15, 0.103, 24), gold));
      const jewels: Bead[] = [[P.red, 0, 0.004, 0.184, 0.041]];
      for (let i = -2; i <= 2; i++) {
        const a = (i / 5) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
        const tip = part(geo.cone(0.086, 0.128, 10), gold, x * 0.136, 0.085, z * 0.136);
        tip.rotation.set(z * 0.2, 0, -x * 0.2); crown.add(tip);
        jewels.push([P.sun, x * 0.15, 0.147, z * 0.15, 0.025]);
      }
      crown.add(beads(jewels, 10));
      if (options.poseable) {
        const left = arm.clone();
        left.position.x *= -1; left.rotation.z = -0.6; add(left);
        bear = { head, crown, left, right: arm, eyes, smile, nose, tie };
      }
      height = 1.49;
      life = (t) => {
        const wave = Math.max(answer, Math.max(0, Math.sin(t * 1.2) * 2.5 - 1.5));
        arm.rotation.z = 0.6 + wave * (1.66 + Math.sin(t * 14) * 0.36);
        head.rotation.set(-0.08 + Math.sin(t * 2) * 0.035, Math.sin(t * 1.07) * 0.13, 0.04 - wave * 0.152);
        crown.rotation.z = 0.085 + Math.sin(t * 3) * 0.035;
        tie.rotation.z = Math.sin(t * 2.3) * 0.08;
      };
      arm.rotation.z = 0.6;
      break;
    }
    case 2: { // Rocket
      add(part(geo.cyl(0.2, 0.26, 0.78, 28), plastic(P.white), 0, 0.62, 0));
      add(part(geo.cone(0.2, 0.36, 28), plastic(P.red), 0, 1.19, 0));
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const f = part(geo.box(0.06, 0.32, 0.22, 0.03), plastic(P.blue), Math.sin(a) * 0.27, 0.36, Math.cos(a) * 0.27); f.rotation.y = a; add(f); }
      add(part(geo.ring(0.1, 0.03, 24), plastic(P.sun), 0, 0.78, 0.23));
      add(part(geo.ball(16), glass(P.sky, 0.7), 0, 0.78, 0.22, 0.09, 0.09, 0.05));
      const flame = part(geo.cone(0.15, 0.36, 16), plastic(P.peach, { glow: 0.9 }), 0, 0.08, 0); flame.rotation.x = Math.PI; add(flame);
      const core = part(geo.cone(0.08, 0.22, 12), plastic(P.sun, { glow: 1.2 }), 0, 0.14, 0); core.rotation.x = Math.PI; add(core);
      height = 1.4;
      life = (t) => { const k = 0.85 + Math.sin(t * 30) * 0.15; flame.scale.y = k + answer; core.scale.y = 1.95 - k + answer; };
      break;
    }
    case 3: { // Zoom — a little star racer
      const c = part(geo.capsule(0.17, 0.5), plastic(P.sun), 0, 0.45, 0); c.rotation.x = Math.PI / 2; add(c);
      add(part(geo.ball(16), glass(P.sky, 0.7), 0, 0.6, 0.06, 0.12, 0.1, 0.16));
      for (const sx of [-1, 1]) { const f = part(geo.box(0.36, 0.05, 0.2, 0.025), plastic(P.red), sx * 0.22, 0.42, -0.18); f.rotation.z = sx * 0.3; add(f); }
      const tail = part(geo.box(0.05, 0.22, 0.18, 0.025), plastic(P.red), 0, 0.62, -0.3); add(tail);
      const fl = part(geo.cone(0.12, 0.3, 14), plastic(P.peach, { glow: 1 }), 0, 0.45, -0.52); fl.rotation.x = -Math.PI / 2; add(fl);
      face(body, 0, 0.47, 0.42, 0.7, eyes);
      height = 0.9;
      life = (t) => { fl.scale.set(1, 0.8 + Math.sin(t * 34) * 0.2, 1); };
      break;
    }
    case 4: { // Saucer — with a little green friend
      add(part(geo.ball(32), plastic(P.plum), 0, 0.4, 0, 0.58, 0.16, 0.58));
      add(part(geo.ring(0.5, 0.05, 40), plastic(P.sun), 0, 0.4, 0)).rotation.x = Math.PI / 2;
      add(part(geo.ball(14), plastic(P.leaf), 0, 0.58, 0, 0.12));
      face(body, 0, 0.6, 0.11, 0.55, eyes);
      add(part(geo.ball(28), glass(P.sky, 0.35), 0, 0.5, 0, 0.27, 0.24, 0.27));
      const bulbs: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const b = part(geo.ball(10), plastic(i % 2 ? P.red : P.sun, { glow: 0.5 }), Math.cos(a) * 0.5, 0.36, Math.sin(a) * 0.5, 0.055); bulbs.push(b); add(b); }
      height = 0.85;
      life = (t) => { body.rotation.y = t * 0.6; bulbs.forEach((b, i) => b.scale.setScalar(0.04 + 0.025 * (Math.sin(t * 6 + i) > 0 ? 1 : 0))); };
      break;
    }
    case 5: { // Plane
      const f = part(geo.capsule(0.14, 0.55), plastic(P.red), 0, 0.5, 0); f.rotation.x = Math.PI / 2; add(f);
      add(part(geo.box(1.1, 0.06, 0.26, 0.03), plastic(P.sun), 0, 0.5, 0.05));
      add(part(geo.box(0.42, 0.05, 0.14, 0.02), plastic(P.blue), 0, 0.56, -0.38));
      add(part(geo.box(0.05, 0.22, 0.16, 0.02), plastic(P.blue), 0, 0.66, -0.38));
      add(part(geo.ball(14), glass(P.sky, 0.7), 0, 0.62, 0.1, 0.1, 0.08, 0.13));
      const prop = new THREE.Group(); prop.position.set(0, 0.5, 0.44);
      prop.add(part(geo.box(0.5, 0.07, 0.03, 0.02), plastic(P.white)));
      prop.add(part(geo.ball(12), plastic(P.sun), 0, 0, 0.02, 0.06));
      add(prop); spins.push({ o: prop, axis: 'z', speed: 22 });
      face(body, 0, 0.5, 0.36, 0.6, eyes);
      height = 0.8;
      life = (t) => { body.rotation.z = Math.sin(t * 1.4) * 0.12; };
      break;
    }
    case 6: { // Kite — with a waving bow tail
      const s = new THREE.Shape(); s.moveTo(0, 0.5); s.lineTo(0.34, 0.08); s.lineTo(0, -0.5); s.lineTo(-0.34, 0.08); s.closePath();
      const kg = cut(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
      const kite = new THREE.Mesh(kg, plastic(P.peach)); kite.position.set(0, 0.85, 0); kite.castShadow = true; add(kite);
      const top = new THREE.Shape(); top.moveTo(0, 0.5); top.lineTo(0.34, 0.08); top.lineTo(0, 0.08); top.closePath();
      const tm = new THREE.Mesh(cut(top, { depth: 0.05, bevelEnabled: false }), plastic(P.sun)); tm.position.set(0, 0.85, 0.01); add(tm);
      const bot = new THREE.Shape(); bot.moveTo(0, -0.5); bot.lineTo(-0.34, 0.08); bot.lineTo(0, 0.08); bot.closePath();
      const bm = new THREE.Mesh(cut(bot, { depth: 0.05, bevelEnabled: false }), plastic(P.sun)); bm.position.set(0, 0.85, 0.01); add(bm);
      add(part(geo.box(0.03, 1.0, 0.03, 0.01), plastic(P.white), 0, 0.85, 0.07));
      add(part(geo.box(0.68, 0.03, 0.03, 0.01), plastic(P.white), 0, 0.93, 0.07));
      face(body, 0, 0.92, 0.09, 0.8, eyes);
      const bows: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) { const b = part(geo.ball(10), plastic([P.red, P.blue, P.leaf, P.plum][i]), 0, 0.3 - i * 0.12, 0, 0.06, 0.04, 0.04); bows.push(b); add(b); }
      height = 1.35;
      life = (t) => { body.rotation.z = Math.sin(t * 1.7) * 0.18; bows.forEach((b, i) => { b.position.x = Math.sin(t * 4 - i * 0.9) * 0.08 * (i + 1); }); };
      break;
    }
    case 7: { // Copter
      add(part(geo.ball(28), plastic(P.blue), 0, 0.5, 0.05, 0.32, 0.28, 0.36));
      add(part(geo.ball(20), glass(P.sky, 0.65), 0, 0.56, 0.24, 0.2, 0.16, 0.14));
      const boom = part(geo.cyl(0.05, 0.08, 0.55, 12), plastic(P.blue), 0, 0.55, -0.42); boom.rotation.x = Math.PI / 2; add(boom);
      const tr = new THREE.Group(); tr.position.set(0.06, 0.6, -0.68); tr.add(part(geo.box(0.02, 0.26, 0.05, 0.01), plastic(P.sun))); add(tr); spins.push({ o: tr, axis: 'x', speed: 18 });
      add(part(geo.cyl(0.03, 0.03, 0.14, 8), plastic(P.ink), 0, 0.84, 0.05));
      const rotor = new THREE.Group(); rotor.position.set(0, 0.92, 0.05);
      rotor.add(part(geo.box(1.1, 0.03, 0.09, 0.015), plastic(P.sun)));
      rotor.add(part(geo.box(0.09, 0.03, 1.1, 0.015), plastic(P.sun)));
      rotor.add(part(geo.ball(12), plastic(P.red), 0, 0.02, 0, 0.06));
      add(rotor); spins.push({ o: rotor, axis: 'y', speed: 16 });
      for (const sx of [-1, 1]) { const sk = part(geo.capsule(0.03, 0.55), plastic(P.ink), sx * 0.22, 0.14, 0.05); sk.rotation.x = Math.PI / 2; add(sk); add(part(geo.cyl(0.02, 0.02, 0.16, 6), plastic(P.ink), sx * 0.2, 0.22, 0.05)); }
      face(body, 0, 0.42, 0.37, 0.65, eyes);
      height = 1.0;
      break;
    }
    case 8: { // Choo — a little engine
      add(part(geo.box(0.42, 0.5, 0.4, 0.07), plastic(P.red), 0, 0.5, -0.22));
      add(part(geo.box(0.48, 0.07, 0.48, 0.03), plastic(P.sun), 0, 0.78, -0.22));
      add(part(geo.box(0.26, 0.18, 0.02, 0.03), glass(P.sky, 0.8), 0, 0.58, -0.01));
      const boiler = part(geo.cyl(0.18, 0.18, 0.5, 24), plastic(P.blue), 0, 0.42, 0.2); boiler.rotation.x = Math.PI / 2; add(boiler);
      add(part(geo.cyl(0.06, 0.09, 0.22, 14), plastic(P.ink), 0, 0.7, 0.3));
      add(part(geo.cyl(0.19, 0.19, 0.05, 24), plastic(P.sun), 0, 0.42, 0.46)).rotation.x = Math.PI / 2;
      face(body, 0, 0.44, 0.49, 0.9, eyes);
      for (const z of [-0.22, 0.2]) for (const sx of [-1, 1]) wheel(body, sx * 0.24, 0.15, z, 0.14, P.sun, P.red, spins);
      const puff = part(geo.ball(14), plastic(P.white, { rough: 0.9 }), 0, 0.88, 0.3, 0.1); add(puff);
      height = 0.95;
      life = (t) => { const k = (t * 0.9) % 1; puff.position.y = 0.85 + k * 0.5; puff.scale.setScalar((0.06 + k * 0.12) * (1 + answer) * Math.min(1, (1 - k) * 4)); };
      break;
    }
    case 9: { // Truck — a dump truck
      add(part(geo.box(0.42, 0.42, 0.34, 0.07), plastic(P.red), 0, 0.45, 0.24));
      add(part(geo.box(0.3, 0.16, 0.02, 0.03), glass(P.sky, 0.8), 0, 0.55, 0.42));
      const bed = new THREE.Group(); bed.position.set(0, 0.36, -0.06);
      bed.add(part(geo.box(0.5, 0.26, 0.52, 0.06), plastic(P.sun), 0, 0.12, -0.24));
      add(bed);
      add(part(geo.box(0.46, 0.08, 0.86, 0.03), plastic(P.ink), 0, 0.26, 0.0));
      for (const z of [-0.3, 0.26]) for (const sx of [-1, 1]) wheel(body, sx * 0.26, 0.16, z, 0.16, P.black, P.sun, spins);
      face(body, 0, 0.36, 0.42, 0.8, eyes);
      height = 0.75;
      life = (t) => { bed.rotation.x = Math.max(0, Math.sin(t * 0.7)) * 0.35 + answer * 0.47; };
      break;
    }
    case 10: { // Squirt — a water squirter that shoots up
      add(part(geo.box(0.46, 0.3, 0.46, 0.08), plastic(P.leaf), 0, 0.15, 0));
      add(part(geo.ball(24), plastic(P.sky), 0, 0.46, 0, 0.24));
      const noz = part(geo.cyl(0.06, 0.09, 0.42, 14), plastic(P.peach), 0, 0.72, 0.1); noz.rotation.x = 0.5; add(noz);
      face(body, 0, 0.47, 0.22, 0.7, eyes);
      const drops: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) { const d = part(geo.ball(10), glass(P.sky, 0.75), 0, 0, 0, 0.05); drops.push(d); add(d); }
      height = 1.0;
      life = (t) => drops.forEach((d, i) => { const k = (t * 0.8 + i / 6) % 1; d.position.set(0, 0.9 + k * 1.1 - k * k * 0.9, 0.2 + k * 0.6); d.scale.setScalar(0.05 * (1 - k * 0.6)); });
      break;
    }
    case 11: { // Duck — the bath duck
      add(part(geo.ball(28), plastic(P.sun), 0, 0.32, 0, 0.42, 0.3, 0.36));
      add(part(geo.ball(24), plastic(P.sun), 0, 0.72, 0.12, 0.22));
      const beak = part(geo.ball(16), plastic(P.peach), 0, 0.68, 0.34, 0.1, 0.05, 0.11); add(beak);
      face(body, 0, 0.78, 0.31, 0.81, eyes, false);
      const wings = [-1, 1].map((sx) => add(part(geo.ball(16), plastic(0xffb622), sx * 0.34, 0.36, -0.02, 0.1, 0.16, 0.24)));
      add(part(geo.cone(0.12, 0.2, 12), plastic(P.sun), 0, 0.46, -0.36)).rotation.x = -1.1;
      height = 0.95;
      life = (t) => {
        body.rotation.z = Math.sin(t * 2) * 0.08; body.rotation.x = Math.sin(t * 1.3) * 0.05;
        const flap = answer * (0.5 + Math.sin(t * 20) * 0.5);
        beak.scale.y = 0.05 + flap * 0.038;
        wings[0].rotation.z = -flap; wings[1].rotation.z = flap;
      };
      break;
    }
    case 12: { // Boat — a sailboat
      add(part(geo.box(0.42, 0.22, 0.86, 0.1), plastic(P.red), 0, 0.15, 0));
      add(part(geo.cone(0.21, 0.3, 4), plastic(P.red), 0, 0.15, 0.5)).rotation.set(Math.PI / 2, Math.PI / 4, 0);
      add(part(geo.cyl(0.025, 0.025, 1.0, 8), plastic(P.white), 0, 0.72, -0.02));
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 0.78); s.lineTo(0.5, 0); s.closePath();
      const sail = new THREE.Mesh(cut(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }), plastic(P.sun));
      sail.position.set(0.0, 0.32, 0.03); sail.rotation.y = -0.57; sail.castShadow = true; add(sail);
      const jib = new THREE.Mesh(sail.geometry, plastic(P.sky));
      jib.position.set(-0.035, 0.32, -0.06); jib.rotation.y = Math.PI - 0.57;
      jib.scale.set(0.72, 0.76, 1); jib.castShadow = true; add(jib);
      const flag = part(geo.box(0.16, 0.08, 0.02, 0.01), plastic(P.blue), 0.08, 1.18, -0.02); add(flag);
      height = 1.25;
      life = (t) => {
        body.rotation.z = Math.sin(t * 1.6) * 0.07 + answer * Math.sin(t * 7) * 0.2;
        body.rotation.y = 0.42; flag.rotation.y = Math.sin(t * 6) * 0.4;
      };
      break;
    }
    case 13: { // Fish
      add(part(geo.ball(28), plastic(P.peach), 0, 0.42, 0.05, 0.22, 0.24, 0.38));
      const tail = part(geo.cone(0.2, 0.26, 4), plastic(P.sun), 0, 0.42, -0.42); tail.rotation.x = -Math.PI / 2; tail.scale.set(0.3, 1, 1); add(tail);
      add(part(geo.cone(0.1, 0.2, 4), plastic(P.sun), 0, 0.66, -0.05)).scale.set(0.3, 1, 1);
      for (const sx of [-1, 1]) {
        const e = part(geo.ball(14), plastic(P.white), sx * 0.15, 0.5, 0.22, 0.07);
        e.add(part(geo.ball(10), plastic(P.ink, { rough: 0.15 }), sx * 0.2, 0.05, 0.6, 0.6));
        add(e); eyes.push(e);
      }
      add(part(geo.ring(0.05, 0.018, 12), plastic(P.red), 0, 0.36, 0.42));
      height = 0.75;
      life = (t) => { tail.rotation.y = Math.sin(t * 7) * (0.5 + answer * 0.5); body.rotation.y = Math.sin(t * 1.2) * 0.25 + answer * Math.sin(t * 13) * 0.4; };
      break;
    }
    case 14: { // Digger
      for (const sx of [-1, 1]) { const tr = part(geo.capsule(0.11, 0.5), plastic(P.black, { rough: 0.7 }), sx * 0.22, 0.12, 0); tr.rotation.x = Math.PI / 2; add(tr); }
      add(part(geo.box(0.5, 0.26, 0.6, 0.07), plastic(P.sun), 0, 0.34, 0));
      add(part(geo.box(0.3, 0.3, 0.28, 0.06), plastic(P.sun), -0.06, 0.62, -0.08));
      add(part(geo.box(0.22, 0.16, 0.02, 0.03), glass(P.sky, 0.8), -0.06, 0.66, 0.07));
      face(body, -0.06, 0.38, 0.31, 0.78, eyes);
      const arm = new THREE.Group(); arm.position.set(0.174, 0.505, 0.12);
      const a1 = part(geo.box(0.08, 0.08, 0.46, 0.03), plastic(P.peach), 0, 0.1, 0.2); a1.rotation.x = -0.6; arm.add(a1);
      const fore = new THREE.Group(); fore.position.set(0, 0.24, 0.38);
      fore.add(part(geo.box(0.07, 0.36, 0.07, 0.03), plastic(P.peach), 0, -0.16, 0));
      const bucket = part(geo.box(0.2, 0.12, 0.14, 0.04), plastic(P.blue), 0, -0.36, 0.04); fore.add(bucket);
      arm.add(fore); add(arm);
      height = 0.9;
      life = (t) => { const k = Math.sin(t * 1.5); arm.rotation.x = k * 0.25 - answer * 0.72; fore.rotation.x = -0.3 + k * 0.35 + answer * 0.72; };
      break;
    }
    case 15: { // Popper — the classic: balls pop inside a clear dome
      add(part(geo.ball(32), glass(0xffffff, 0.28), 0, 0.5, 0, 0.36));
      for (const sx of [-1, 1]) {
        const w = new THREE.Group(); w.position.set(sx * 0.38, 0.32, 0);
        const d = part(geo.cyl(0.32, 0.32, 0.06, 32), plastic(sx < 0 ? P.sun : P.blue)); d.rotation.z = Math.PI / 2; w.add(d);
        const r = part(geo.ring(0.3, 0.04, 32), plastic(P.red)); r.rotation.y = Math.PI / 2; w.add(r);
        w.add(part(geo.ball(12), plastic(P.red), sx * 0.04, 0, 0, 0.07));
        add(w); spins.push({ o: w, axis: 'x', speed: 1.4 });
      }
      add(part(geo.cyl(0.02, 0.02, 0.8, 8), plastic(P.ink), 0, 0.32, 0)).rotation.z = Math.PI / 2;
      const stick = part(geo.cyl(0.03, 0.03, 1.05, 10), plastic(P.blue), 0, 0.82, -0.42); stick.rotation.x = -0.75; add(stick);
      add(part(geo.ball(16), plastic(P.red), 0, 1.22, -0.8, 0.08));
      const pops: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) { const b = part(geo.ball(14), plastic([P.red, P.sun, P.leaf, P.plum, P.peach, P.pink][i], { glow: 0.12 }), 0, 0.3, 0, 0.075); pops.push(b); add(b); }
      height = 1.3;
      life = (t) => pops.forEach((b, i) => {
        const k = Math.abs(Math.sin(t * 2.2 + i * 1.7 + answer * 2));
        const a = i * 2.4 + t * 0.5;
        b.position.set(Math.cos(a) * 0.17, 0.28 + k * 0.43, Math.sin(a) * 0.17);
      });
      break;
    }
    case 16: { // Bubble — a wand and a big wobbly bubble
      const stick = part(geo.cyl(0.03, 0.03, 0.6, 8), plastic(P.plum), 0, 0.3, 0); add(stick);
      const wand = part(geo.ring(0.24, 0.04, 28), plastic(P.plum), 0, 0.74, 0); add(wand);
      const bub = part(geo.ball(28), glass(0xa1e9ff, 0.42), 0, 1.15, 0, 0.42); add(bub);
      const glint = part(geo.ball(10), plastic(P.white, { glow: 0.8 }), -0.47, 0.54, 0.72, 0.1, 0.21, 0.07);
      glint.rotation.z = -0.68; glint.castShadow = bub.castShadow = false; bub.add(glint);
      height = 1.6;
      life = (t) => {
        const size = 0.42 + answer * 0.08;
        bub.scale.set(size + Math.sin(t * 3) * 0.02, size + Math.cos(t * 2.6) * 0.025, size + Math.sin(t * 2.2) * 0.02);
        bub.position.y = 1.15 + Math.sin(t * 1.4) * 0.05 + answer * 0.16;
      };
      break;
    }
    case 17: { // Rattle
      const r = new THREE.Group(); r.position.y = 0.1;
      r.add(part(geo.cyl(0.06, 0.06, 0.5, 12), plastic(P.sun), 0, 0.28, 0));
      r.add(part(geo.ring(0.11, 0.04, 20), plastic(P.sky), 0, 0.04, 0).rotateX(Math.PI / 2));
      r.add(part(geo.ball(28), plastic(P.pink), 0, 0.72, 0, 0.3));
      r.add(part(geo.ring(0.274, 0.035, 32), plastic(P.sun), 0, 0.59, 0).rotateX(Math.PI / 2));
      r.add(part(geo.ring(0.238, 0.035, 32), plastic(P.sky), 0, 0.9, 0).rotateX(Math.PI / 2));
      face(r, 0, 0.77, 0.293, 0.8, eyes);
      add(r);
      height = 1.1;
      life = (t) => { r.rotation.z = Math.sin(t * 9) * 0.18 * (Math.sin(t * 0.8) > 0.4 ? 1 : 0.2) + answer * Math.sin(t * 17) * 0.39; };
      break;
    }
    case 18: { // Piggy — keeps rocks safe
      add(part(geo.ball(28), plastic(P.pink), 0, 0.42, 0, 0.42, 0.34, 0.36));
      const sn = part(geo.cyl(0.12, 0.13, 0.1, 20), plastic(0xFF6F9F), 0, 0.42, 0.37); sn.rotation.x = Math.PI / 2; add(sn);
      for (const sx of [-1, 1]) add(part(geo.ball(8), plastic(P.ink), sx * 0.045, 0.42, 0.42, 0.025));
      for (const sx of [-1, 1]) { const e = part(geo.cone(0.09, 0.16, 10), plastic(0xFF6F9F), sx * 0.2, 0.74, 0.08); e.rotation.z = -sx * 0.4; add(e); }
      for (const [x, z] of [[-0.22, 0.16], [0.22, 0.16], [-0.22, -0.16], [0.22, -0.16]]) add(part(geo.cyl(0.07, 0.08, 0.18, 12), plastic(P.pink), x, 0.09, z));
      add(part(geo.box(0.16, 0.03, 0.04, 0.01), plastic(P.ink), 0, 0.76, -0.05));
      add(part(geo.ring(0.06, 0.02, 14), plastic(P.pink), 0, 0.5, -0.38)).rotation.y = Math.PI / 2;
      face(body, 0, 0.58, 0.302, 0.79, eyes, false, 0.152);
      height = 0.85;
      life = (t) => { sn.rotation.z = Math.sin(t * 18) * answer * 0.28; sn.scale.x = 1 + answer * 0.15; };
      break;
    }
    case 19: { // Popgun — a cork cannon
      add(part(geo.box(0.42, 0.18, 0.5, 0.05), plastic(P.sun), 0, 0.24, -0.04));
      const barrel = new THREE.Group(); barrel.position.set(0, 0.4, 0); barrel.rotation.x = -0.5;
      barrel.add(part(geo.cyl(0.13, 0.16, 0.7, 20), plastic(P.blue), 0, 0, 0.18).rotateX(Math.PI / 2));
      barrel.add(part(geo.ring(0.14, 0.035, 20), plastic(P.sun), 0, 0, 0.52));
      const cork = part(geo.cyl(0.1, 0.08, 0.14, 14), plastic(P.red), 0, 0, 0.58); cork.rotation.x = Math.PI / 2; barrel.add(cork);
      add(barrel);
      for (const sx of [-1, 1]) wheel(body, sx * 0.26, 0.18, -0.04, 0.18, P.red, P.sun);
      face(body, 0, 0.27, 0.22, 0.6, eyes);
      height = 0.9;
      life = (t) => { const k = (t * 0.35) % 1; cork.position.z = k < 0.08 ? 0.58 + k * 6 : 0.58; };
      break;
    }
    case 20: { // Pinwheel
      add(part(geo.cyl(0.03, 0.03, 1.0, 8), plastic(P.white), 0, 0.5, 0));
      const hub = new THREE.Group(); hub.position.set(0, 1.0, 0.06);
      const cols = [P.red, P.blue, P.sun, P.leaf];
      const s = new THREE.Shape();
      s.moveTo(0, 0); s.quadraticCurveTo(-0.11, 0.41, 0.26, 0.418);
      s.quadraticCurveTo(0.368, 0.418, 0.32, 0.313); s.lineTo(0.02, -0.025); s.closePath();
      const blade = cut(s, { depth: 0.03, bevelEnabled: false });
      for (let i = 0; i < 4; i++) {
        hub.add(part(blade, plastic(cols[i])).rotateZ(i * Math.PI / 2));
      }
      hub.add(part(geo.ball(12), plastic(P.cream), 0, 0, 0.03, 0.093));
      add(hub); spins.push({ o: hub, axis: 'z', speed: 5 });
      height = 1.4;
      break;
    }
    case 21: { // Windmill
      add(part(geo.cyl(0.2, 0.36, 1.0, 8), plastic(P.plum), 0, 0.5, 0));
      add(part(geo.cone(0.27, 0.32, 8), plastic(P.red), 0, 1.16, 0));
      add(part(geo.box(0.14, 0.22, 0.04, 0.05), plastic(P.sun), 0, 0.12, 0.31));
      add(part(geo.ball(12), glass(P.sky, 0.8), 0, 0.62, 0.25, 0.07));
      const hub = new THREE.Group(); hub.position.set(0, 0.95, 0.27);
      for (let i = 0; i < 4; i++) {
        const sail = new THREE.Group(); sail.rotation.z = (i / 4) * Math.PI * 2 + 0.3;
        sail.add(part(geo.box(0.04, 0.7, 0.03, 0.01), plastic(P.white), 0, 0.38, 0));
        sail.add(part(geo.box(0.18, 0.55, 0.02, 0.02), plastic(P.cream), 0.1, 0.45, 0));
        hub.add(sail);
      }
      hub.add(part(geo.ball(12), plastic(P.sun), 0, 0, 0.02, 0.07));
      add(hub); spins.push({ o: hub, axis: 'z', speed: 1.2 });
      height = 1.7;
      break;
    }
    case 22: { // Sun — the big one, smiling
      add(part(geo.cyl(0.08, 0.1, 0.5, 10), plastic(P.white), 0, 0.25, 0));
      add(part(geo.ball(18), plastic(P.white, { rough: 0.9 }), 0, 0.08, 0, 0.32, 0.12, 0.32));
      const sun = new THREE.Group(); sun.position.y = 0.95;
      sun.add(part(geo.ball(32), plastic(P.sun, { glow: 0.35 }), 0, 0, 0, 0.42));
      face(sun, 0, 0.06, 0.4, 1.4, eyes);
      const rays = new THREE.Group();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const c = part(geo.cone(0.09, 0.24, 10), plastic(P.peach, { glow: 0.25 }), Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0); c.rotation.z = a - Math.PI / 2; rays.add(c); }
      sun.add(rays); add(sun);
      height = 1.6;
      life = (t) => { rays.rotation.z = t * 0.5 + answer; rays.scale.setScalar(1 + answer * 0.12); sun.position.y = 0.95 + Math.sin(t * 1.5) * 0.04; };
      break;
    }
    default: {
      add(part(geo.box(0.6, 0.6, 0.6, 0.12), plastic(P.sky), 0, 0.3, 0));
      add(part(starGeo(), plastic(P.sun), 0, 0.3, 0.31, 0.5));
    }
  }

  /* ── state on top of every toy ── */
  // Most toys live on the shelf or in the Book. Allocate extra meshes and canvases only on demand.
  let zzz: THREE.Sprite | undefined, gift: THREE.Group | undefined;
  let halo: THREE.Mesh | undefined, hugRing: THREE.Mesh | undefined;
  function wrap() {
    const box = new THREE.Group();
    box.add(part(geo.box(0.9, 0.8, 0.9, 0.08), glass(P.red, 0.55), 0, 0.42, 0));
    box.add(part(geo.box(0.14, 0.84, 0.94, 0.03), plastic(P.sun), 0, 0.42, 0));
    box.add(part(geo.box(0.94, 0.84, 0.14, 0.03), plastic(P.sun), 0, 0.42, 0));
    for (const sx of [-1, 1]) {
      const b = part(geo.ring(0.13, 0.05, 16), plastic(P.sun), sx * 0.12, 0.92, 0, 1.05, 0.64, 1);
      b.rotation.z = sx * 0.55; box.add(b);
    }
    root.add(box);
    return box;
  }

  // the progress pill: a camera-facing sprite redrawn only when what it says changes
  let pill: THREE.Sprite | undefined;
  let pillSig = '';
  function drawPill(ptex: THREE.Texture, frac: number, color: string, label: string) {
    const x = (ptex.image as HTMLCanvasElement).getContext('2d')!;
    x.clearRect(0, 0, 256, 64);
    const r = 28;
    const rr = (a: number, b: number, w: number, h: number, rad: number) => { x.beginPath(); x.moveTo(a + rad, b); x.arcTo(a + w, b, a + w, b + h, rad); x.arcTo(a + w, b + h, a, b + h, rad); x.arcTo(a, b + h, a, b, rad); x.arcTo(a, b, a + w, b, rad); x.closePath(); };
    x.fillStyle = '#1D2A5C'; rr(2, 2, 252, 60, r + 2); x.fill();
    x.fillStyle = '#FFFFFF'; rr(7, 7, 242, 50, r - 3); x.fill();
    rr(10, 10, 152, 44, 22); x.save(); x.clip();
    x.fillStyle = '#e6ecfc'; x.fillRect(10, 10, 152, 44);
    x.fillStyle = color; x.fillRect(10, 10, 152 * frac, 44);
    x.restore();
    x.fillStyle = '#1D2A5C'; x.font = '700 32px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(label, 205, 34, 75);
    ptex.needsUpdate = true;
  }

  let L: ToyLook = {};
  let squashT = -1, squashP = 1;
  const fading = new Map<THREE.Material, THREE.Material>();
  const origMats = new Map<THREE.Mesh, THREE.Material>();
  function setHidden(on: boolean) {
    if (!on) {
      for (const [mesh, original] of origMats) mesh.material = original;
      fading.forEach((m) => m.dispose()); fading.clear(); origMats.clear();
      return;
    }
    body.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return;
      const src = o.material;
      origMats.set(o, src);
      if (!fading.has(src)) {
        const c = src.clone(); c.transparent = true; c.opacity = 0.32; c.depthWrite = false;
        fading.set(src, c);
      }
      o.material = fading.get(src)!;
    });
  }

  const ctl: ToyCtl = {
    root, body, typeId, height, bear, eyes,
    tick(t, dt) {
      const active = !L.sleep && !L.building;
      const still = reducedMotion();
      if (squashT >= 0) { squashT += dt; if (squashT >= 0.95 || still) squashT = -1; }
      answer = active && squashT >= 0 ? Math.sin(Math.PI * squashT / 0.95) ** 2 : 0;
      if (!still && active) for (const s of spins) s.o.rotation[s.axis] += s.speed * dt * (1 + answer * 1.15);
      if (active) life(t, dt);
      // breathing, hopping when chosen
      const hop = L.picked ? Math.abs(Math.sin(t * 4)) * 0.12 : L.hover ? Math.abs(Math.sin(t * 6)) * 0.05 : 0;
      body.position.y = active && !still ? hop : 0;
      let sx = 1, sy = 1;
      if (L.sleep) { sy = 1 + Math.sin(t * 1.6) * 0.02; body.rotation.z = 0.22; }
      else if (!L.picked) sy = 1 + Math.sin(t * 2.4 + typeId) * 0.015;
      if (squashT >= 0 && squashT < 0.5) {
        const k = squashT / 0.5;
        const w = Math.sin(k * Math.PI * 3) * (1 - k) * 0.35 * squashP;
        sy -= w; sx += w * 0.6;
      }
      body.scale.set(sx, sy, sx).multiplyScalar(L.building ? Math.min(0.6, 0.8 / height) : 1);
      if (gift?.visible) { gift.rotation.z = Math.sin(t * 18) * 0.05 * (Math.sin(t * 2) > 0 ? 1 : 0.2); gift.rotation.x = Math.cos(t * 15) * 0.03; }
      if (zzz?.visible) zzz.position.y = height + 0.2 + Math.sin(t * 1.5) * 0.08;
      if (halo?.visible) halo.scale.setScalar(1 + Math.sin(t * 4) * 0.04);
      // A quick blink. Different toys open their eyes at different points in the cycle.
      const blink = still ? 0 : Math.max(0, 1 - Math.abs(((t + typeId * 1.3) % 4.3) - 2.15) / 0.11);
      for (const e of eyes) e.scale.y = e.scale.x * (L.sleep ? 0.15 : 1.25 - blink * 1.1);
    },
    look(l) {
      const was = L; L = { ...l };
      if (L.sleep && !zzz) {
        zzz = wordSprite('Zzz', { bg: 'none', fg: '#41B6E6', outline: '#FFFFFF', size: 0.38 });
        zzz.position.set(0.3, height + 0.2, 0); root.add(zzz);
      }
      if (zzz) zzz.visible = !!L.sleep && !L.building;
      if (L.building) gift ??= wrap();
      if (gift) gift.visible = !!L.building;
      if (was.sleep && !L.sleep) body.rotation.z = 0;
      if (L.picked && !halo) {
        halo = part(geo.ring(0.62, 0.05, 48), plastic(P.white, { glow: 0.6 }), 0, 0.04, 0).rotateX(Math.PI / 2);
        halo.castShadow = false; root.add(halo);
      }
      if (halo) halo.visible = !!L.picked;
      if (L.hug && !hugRing) {
        hugRing = part(geo.ring(0.55, 0.035, 40), plastic(P.pink, { glow: 0.5 }), 0, 0.1, 0).rotateX(Math.PI / 2);
        root.add(hugRing);
      }
      if (hugRing) hugRing.visible = !!L.hug;
      if (!!was.hidden !== !!L.hidden) setHidden(!!L.hidden);
    },
    squash(power = 1) { squashT = 0; squashP = power; },
    progress(frac, color = '#43B02A', label = '') {
      if (frac == null) { if (pill) pill.visible = false; return; }
      if (!pill) {
        const pc = document.createElement('canvas'); pc.width = 256; pc.height = 64;
        const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace;
        pill = new THREE.Sprite(new THREE.SpriteMaterial({ map: ptex, depthTest: false, depthWrite: false, transparent: true }));
        pill.scale.set(1.1, 0.275, 1); pill.renderOrder = 12; root.add(pill);
      }
      pill.visible = true;
      const sig = `${Math.round(frac * 40)}|${color}|${label}`;
      if (sig !== pillSig) { pillSig = sig; drawPill(pill.material.map!, Math.max(0, Math.min(1, frac)), color, label); }
      pill.position.y = (L.building ? 1.25 : height + 0.55) + (L.sleep && !L.building ? 0.35 : 0);
    },
    dispose() {
      if (L.hidden) setHidden(false);
      for (const s of [pill, zzz]) if (s) { s.material.map?.dispose(); s.material.dispose(); }
      for (const geometry of cutouts) geometry.dispose();
      body.traverse((o) => { if (o instanceof THREE.InstancedMesh) o.dispose(); });
    },
  };
  return ctl;
}

/** A pile of rocks (stored ore), up to a dozen pebbles. */
export function rockPile(n: number): THREE.Group {
  const g = new THREE.Group();
  const cols = [P.grey, 0xB59A73, 0xD8C6A2, 0x9C8664];
  const k = Math.min(12, n);
  for (let i = 0; i < k; i++) {
    const a = i * 2.4, r = 0.08 + Math.sqrt(i) * 0.12, layer = i > 6 ? 1 : 0;
    const m = part(geo.ball(12), plastic(cols[i % cols.length]), Math.cos(a) * r * (layer ? 0.5 : 1), 0.08 + layer * 0.14, Math.sin(a) * r * (layer ? 0.5 : 1), 0.1 + (i % 3) * 0.02);
    m.scale.y *= 0.75; m.rotation.set(i, i * 2, 0);
    g.add(m);
  }
  return g;
}
