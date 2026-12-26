/* The toys. Twenty-two of them, each built from chunky plastic shapes, each with its own little
 * life: wheels turn, rotors spin, the popper pops, the duck bobs. A toy stands on y = 0, about one
 * unit tall, facing +z. */
import * as THREE from 'three';
import { P, plastic, glass, geo, part, wordSprite, starGeo, reducedMotion } from './kit';
import { teddy, duck } from './friends';
import { rocket, racer, saucer, plane, copter } from './flight';
import { engine, truck, digger, popper, corkCannon } from './wheels';
import { squirt, boat, goldfish, bubble } from './water';
import { kite, rattle, piggy, pinwheel, windmill, sunshine } from './whirligigs';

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

export function makeToy(typeId: number, options: { poseable?: boolean } = {}): ToyCtl {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const eyes: THREE.Object3D[] = [];
  let bear: BearRig | undefined;
  let animate: ((t: number, answer: number) => void) | undefined;
  let height = 1;
  const add = (o: THREE.Object3D) => { body.add(o); return o; };

  switch (typeId) {
    case 1: { // Bear — the boss, with a crown and a little hello
      const rig = teddy(body, eyes);
      const { right: arm, head, crown, tie } = rig;
      if (options.poseable) bear = rig;
      height = 1.49;
      animate = (t, answer) => {
        const wave = Math.max(answer, Math.max(0, Math.sin(t * 1.2) * 2.5 - 1.5));
        arm.rotation.z = 0.6 + wave * (1.66 + Math.sin(t * 14) * 0.36);
        head.rotation.set(-0.08 + Math.sin(t * 2) * 0.035, Math.sin(t * 1.07) * 0.13, 0.04 - wave * 0.152);
        crown.rotation.z = 0.085 + Math.sin(t * 3) * 0.035;
        tie.rotation.z = Math.sin(t * 2.3) * 0.08;
      };
      arm.rotation.z = 0.6;
      break;
    }
    case 2: height = 1.4; animate = rocket(body); break;
    case 3: height = 0.9; animate = racer(body, eyes); break;
    case 4: height = 0.87; animate = saucer(body, eyes); break;
    case 5: height = 0.8; animate = plane(body); break;
    case 6: height = 1.38; animate = kite(body, eyes); break;
    case 7: height = 0.94; animate = copter(body, eyes); break;
    case 8: height = 0.965; animate = engine(body, eyes); break;
    case 9: height = 0.84; animate = truck(body, eyes); break;
    case 10: height = 1.08; animate = squirt(body, eyes); break;
    case 11: height = 1.02; animate = duck(body, eyes); break;
    case 12: height = 1.25; animate = boat(body); break;
    case 13: height = 0.78; animate = goldfish(body, eyes); break;
    case 14: height = 0.94; animate = digger(body, eyes); break;
    case 15: height = 1.34; animate = popper(body); break;
    case 16: height = 1.6; animate = bubble(body); break;
    case 17: height = 1.22; animate = rattle(body, eyes); break;
    case 18: height = 0.913; animate = piggy(body, eyes); break;
    case 19: height = 0.92; animate = corkCannon(body, eyes); break;
    case 20: height = 1.46; animate = pinwheel(body); break;
    case 21: height = 1.7; animate = windmill(body); break;
    case 22: height = 1.62; animate = sunshine(body, eyes); break;
    default: {
      add(part(geo.box(0.6, 0.6, 0.6, 0.12), plastic(P.sky), 0, 0.3, 0));
      add(part(starGeo(), plastic(P.sun), 0, 0.3, 0.31, 0.5));
    }
  }

  // A toy can arrive already asleep or wrapped. Place every animated component
  // before those states freeze it, including the loose balls, bubbles and steam.
  animate?.(0, 0);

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
      const answer = active && squashT >= 0 ? Math.sin(Math.PI * squashT / 0.95) ** 2 : 0;
      if (active) animate?.(t, answer);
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
