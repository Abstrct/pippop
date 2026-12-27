/* The play mat: a round toy base with a stacking pole in the middle. Four levels: the Tub (a bath
 * moat all round), the Grass (the mat itself), the Sky (a ring of clouds up the pole) and the Moon
 * (the very top). Mat toys stand at the back of each level, wagon toys at the front, the Bear in the
 * middle. A blanket fort covers it all as the fort grows. */
import * as THREE from 'three';
import type { Stage } from './world';
import { world } from './world';
import { Crowd } from './crowd';
import { canopy } from './canopy';
import { digSpot, pullWagon, pennant, makeWinder } from './mat-details';
import { audio } from '../core/audio';
import { displayStand } from './stand';
import { P, plastic, felt, glass, geo, part, wordSprite, confetti, tween, ease, starGeo, heartGeo, reducedMotion } from './kit';
import { makeToy, rockPile, type ToyCtl } from './toys';
import { bathVisitor } from '../play/network-duck';
import { detail, screw } from '../play/network-finish';
import type { MatUnit } from '../realm';
import type { Realm } from '../lore';

export interface MatInfo { ground: number; rocks: number; fort: number; wagonHome: boolean; name: string; club: string; empty?: boolean; playerId?: string }
export interface MatStage extends Stage {
  fit(width: number): void;
  play(): void;
  sync(units: MatUnit[], info: MatInfo): void;
  select(id: string | null): void;
  rite(kind: 'dig' | 'pop' | 'feed' | 'find' | 'hug' | 'make' | 'grab' | 'wake' | 'nap', id?: string): void;
  anchor(id: string): THREE.Vector3 | null;
  hover(id: string | null): void;
  /** A progress pill over a toy: 0..1 and a short time, or null to take it away. */
  progress(id: string, frac: number | null, color?: string, label?: string): void;
  /** A tap on a decoration: it wobbles. */
  boing(id: string): void;
  /** The Bear comes back: a glowing Bear and a swirl of stars float down into its gift box. */
  comeback(id: string): void;
}

const LEVEL: Record<Realm, { y: number; r: number }> = { tub: { y: -0.34, r: 5.35 }, grass: { y: 0.02, r: 2.95 }, sky: { y: 3.05, r: 3.05 }, moon: { y: 5.75, r: 2.45 } };
const TURN = Math.PI * 2;

/** Print the stitches, appliqués and ripples once. Two surfaces, two draws at any zoom. */
function print(surface: 'water' | 'felt') {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d')!;
  x.translate(256, 256);
  const gradient = x.createRadialGradient(0, 0, 0, 0, 0, 256);
  x.lineCap = 'round';
  if (surface === 'water') {
    gradient.addColorStop(0.65, '#159bcf'); gradient.addColorStop(0.78, '#36d6ee');
    gradient.addColorStop(0.93, '#71edf4'); gradient.addColorStop(1, '#39beeb');
    x.fillStyle = gradient; x.fillRect(-256, -256, 512, 512);
    for (let i = 0; i < 14; i++) {
      x.save(); x.rotate(TURN * i / 14); x.translate(0, i % 2 ? 229 : 186);
      x.fillStyle = '#018cca70';
      x.beginPath(); x.ellipse(0, 0, 9, 5.4, .1, 0, TURN); x.fill();
      x.beginPath(); x.moveTo(5,0); x.lineTo(15,-5); x.lineTo(15,6); x.fill();
      x.fillStyle = '#edfffb'; x.beginPath(); x.arc(-3,-1.3,1.8,0,TURN); x.fill();
      x.restore();
    }
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4;
      x.lineWidth = 2 + (i % 3); x.strokeStyle = i % 3 ? '#fff9' : '#129bcb55';
      x.beginPath(); x.arc(0, 0, 179 + i * 31 % 61, a, a + 0.06 + (i % 4) * 0.035); x.stroke();
    }
  } else {
    gradient.addColorStop(0, '#9fe755'); gradient.addColorStop(0.84, '#65d651'); gradient.addColorStop(1, '#21ad61');
    x.fillStyle = gradient; x.fillRect(-256, -256, 512, 512);
    x.save(); x.rotate(Math.PI / 4); x.fillStyle = '#fff6af28';
    for (let i = -256; i < 256; i += 64) { x.fillRect(i, -256, 32, 512); x.fillRect(-256, i, 512, 32); }
    x.restore();
    x.strokeStyle = '#fff9d4'; x.lineWidth = 4; x.setLineDash([12, 12]);
    x.beginPath(); x.arc(0, 0, 233, 0, TURN); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#23765d55'; x.lineWidth = 3; x.setLineDash([4, 7]);
    x.beginPath(); x.arc(0, 0, 188, 0, TURN); x.stroke(); x.setLineDash([]);
    for (let i = 0; i < 8; i++) {
      x.save(); x.rotate(i * TURN / 8); x.translate(0, 211);
      x.fillStyle = '#178752';
      for (const side of [-1,1]) {
        x.beginPath(); x.ellipse(side * 24, 3, 9, 4.8, side * -.46, 0, TURN); x.fill();
      }
      x.fillStyle = i % 2 ? '#ff94ab' : '#fff7e2';
      for (let j = 0; j < 5; j++) {
        x.rotate(TURN / 5); x.beginPath(); x.arc(0, 9, 6.5, 0, TURN); x.fill();
      }
      x.fillStyle = '#ffbb19'; x.beginPath(); x.arc(0, 0, 6, 0, TURN); x.fill();
      x.restore();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

export function matStage(on: { pick: (id: string | null) => void; hover?: (id: string | null) => void }): MatStage {
  const room = new THREE.Group();
  const group = new Crowd(); room.add(group);
  let visitor: ReturnType<typeof bathVisitor> | undefined;
  const base = new THREE.Group(); group.add(base);

  /* the base and its rim */
  base.add(part(geo.cyl(4.05, 4.15, 0.62, 72), plastic(P.red), 0, -0.31, 0));
  const rim = part(geo.ring(4.02, 0.2, 96), plastic(P.sun), 0, 0, 0); rim.rotation.x = Math.PI / 2; base.add(rim);
  const feltPrint = print('felt'), ripplePrint = print('water');
  const top = new THREE.Mesh(geo.disc(3.9, 72), new THREE.MeshStandardMaterial({ map: feltPrint, roughness: 0.92 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.03; top.receiveShadow = true; base.add(top);
  // the bath all round: water, a white tub rim, soap bubbles
  const water = new THREE.Mesh(new THREE.RingGeometry(4.08, 6.35, 96, 1), new THREE.MeshStandardMaterial({ map: ripplePrint, roughness: 0.22 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.38; water.receiveShadow = true; base.add(water);
  const tubRim = part(geo.ring(6.4, 0.28, 96), plastic(P.white), 0, -0.36, 0); tubRim.rotation.x = Math.PI / 2; base.add(tubRim);
  base.add(part(geo.cyl(6.6, 6.0, 0.7, 72), plastic(0x42c0fc), 0, -0.75, 0));
  base.add(part(geo.ring(6.04, 0.13, 80), plastic(0x157dec), 0, -1.04, 0).rotateX(Math.PI / 2));
  detail(base, 'mat-base', p => {
    for (let i = 0; i < 36; i++) {
      const a = i * TURN / 36;
      const bead = part(geo.ball(10), plastic(i % 2 ? 0xff705f : 0xffbf39),
        Math.sin(a) * 6.48, -.735, Math.cos(a) * 6.48, .148, .116, .078);
      bead.rotation.y = a;
      bead.rotateX(.688);
      p.add(bead);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * TURN / 6 + .18;
      for (let j = 0; j < 3; j++) {
        const angle = a + j * .027;
        const stripe = part(geo.cyl(.29, .29, .14, 16), plastic(j === 1 ? P.cream : 0xff5364),
          Math.sin(angle) * 6.4, -.36, Math.cos(angle) * 6.4);
        stripe.rotation.y = angle;
        stripe.rotateZ(Math.PI / 2); p.add(stripe);
      }
    }
  });
  const suds = new THREE.Group(); base.add(suds);
  const glints = new THREE.InstancedMesh(geo.ball(8), plastic(P.white, { glow: 0.9 }), 16);
  glints.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  glints.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6.5); base.add(glints);
  for (let i = 0; i < 16; i++) {
    const a = i * TURN / 16 + 0.2, r = 4.65 + (i % 3) * 0.55;
    const s = part(geo.ball(14), glass(0xe1ffff, 0.55), Math.cos(a) * r, -0.3, Math.sin(a) * r, 0.15 + (i % 4) * 0.05);
    s.castShadow = s.receiveShadow = false;
    s.userData.pick = 'deco:suds:' + i; suds.add(s);
  }

  /* the stacking pole */
  const pole = new THREE.Group(); group.add(pole);
  const rings = new THREE.Group(); rings.userData.pick = 'deco:rings'; pole.add(rings);
  pole.add(part(geo.cyl(0.16, 0.22, 5.86, 20), plastic(P.white), 0, 2.93, 0));
  detail(pole, 'mat-pole', p => {
    for (const [y, color] of [[2.93, P.blue], [5.672, P.plum]]) {
      p.add(part(geo.cyl(.291,.287,.357,20), plastic(color), 0,y));
      for (const s of [-1,1]) p.add(part(geo.cyl(.316,.316,.074,20), plastic(P.sun),0,y+.15*s));
      screw(p, 0, y, .294, .083);
    }
    for (const y of [1.857, 3.386, 5.231]) p.add(part(geo.cyl(.213,.215,.092,16),plastic(P.peach),0,y));
  });
  const ringCols = [P.red, P.peach, P.sun, P.leaf, P.blue];
  ringCols.forEach((c, i) => { const r = part(geo.ring(0.62 - i * 0.08, 0.2 - i * 0.015, 32), plastic(c), 0, 0.2 + i * 0.36, 0); r.rotation.x = Math.PI / 2; rings.add(r); });
  // the sky level: a hoop of cloud puffs
  const skyRing = new THREE.Group(); skyRing.position.y = LEVEL.sky.y - 0.12; pole.add(skyRing);
  skyRing.add(part(geo.ring(LEVEL.sky.r, 0.055, 72), plastic(P.sky)).rotateX(Math.PI / 2));
  const stamp = new THREE.Object3D();
  const puffs = new THREE.InstancedMesh(geo.ball(12), felt(0xffffff), 12 * 3);
  for (let i = 0; i < 12; i++) for (const side of [-1, 0, 1]) {
    const a = i * TURN / 12 + side * 0.105;
    stamp.position.set(Math.cos(a) * LEVEL.sky.r, side ? -0.046 : 0.04, Math.sin(a) * LEVEL.sky.r);
    stamp.scale.setScalar(side ? 0.224 : 0.326); stamp.scale.y *= 0.81;
    stamp.updateMatrix(); puffs.setMatrixAt(i * 3 + side + 1, stamp.matrix);
  }
  puffs.userData.pick = 'deco:clouds'; skyRing.add(puffs);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; const sp = part(geo.cyl(0.035, 0.035, LEVEL.sky.r, 8), plastic(P.sky), Math.cos(a) * LEVEL.sky.r / 2, 0, Math.sin(a) * LEVEL.sky.r / 2); sp.rotation.z = Math.PI / 2; sp.rotation.y = -a; skyRing.add(sp); }
  // the moon level: a crescent and a hoop of stars, turning slowly
  const moon = new THREE.Group(); moon.position.y = LEVEL.moon.y; pole.add(moon);
  const crescentShape = new THREE.Shape();
  crescentShape.moveTo(0.075, 0.526);
  crescentShape.bezierCurveTo(-0.77, 0.58, -0.71, -0.53, -0.02, -0.53);
  crescentShape.quadraticCurveTo(0.34, -0.53, 0.48, -0.235);
  crescentShape.quadraticCurveTo(0.50, -0.15, 0.405, -0.18);
  crescentShape.bezierCurveTo(-0.02, -0.34, -0.315, 0.21, 0.09, 0.449);
  crescentShape.quadraticCurveTo(0.175, 0.526, 0.075, 0.526);
  const crescent = part(new THREE.ExtrudeGeometry(crescentShape, {
    depth: 0.11, bevelThickness: 0.052, bevelSize: 0.045, bevelSegments: 3,
  }), plastic(P.sun, { glow: 0.25 }), 0, 0.49, 0.2);
  crescent.userData.pick = 'deco:moon'; moon.add(crescent);
  crescent.add(part(starGeo(), plastic(P.cream, { glow: 0.4 }), 0.227, 0.178, 0.12, 0.31));
  detail(crescent, 'mat-crescent', p => {
    p.add(part(geo.smile(), plastic(P.ink), -.356, .034, .179, .082).rotateZ(Math.PI),
      part(geo.ball(12), plastic(0xff8162), -.386,-.112,.164,.076,.046,.031));
  });
  const starHoop = new THREE.Group(); moon.add(starHoop);
  const hoop = part(geo.ring(LEVEL.moon.r, 0.05, 80), plastic(P.plum), 0, -0.08, 0); hoop.rotation.x = Math.PI / 2; starHoop.add(hoop);
  const stars = new THREE.InstancedMesh(starGeo(), plastic(P.sun, { glow: 0.3 }), 10);
  detail(starHoop, 'mat-starHoop', p => {
    for (let i = 0; i < 5; i++) {
      const a = i * TURN / 5 + .31;
      const sp = part(geo.cyl(.023,.023,LEVEL.moon.r,8), plastic(0xa782d0),
        Math.cos(a) * LEVEL.moon.r/2,-.08, Math.sin(a) * LEVEL.moon.r/2);
      sp.rotation.y = -a; sp.rotateZ(Math.PI/2); p.add(sp);
    }
  });
  for (let i = 0; i < 10; i++) {
    const a = i * TURN / 10 + 0.31;
    stamp.position.set(Math.cos(a) * LEVEL.moon.r, -0.08, Math.sin(a) * LEVEL.moon.r);
    stamp.scale.setScalar(0.34); stamp.rotation.y = Math.PI / 2 - a;
    stamp.updateMatrix(); stars.setMatrixAt(i, stamp.matrix);
  }
  stars.userData.pick = 'deco:moon'; starHoop.add(stars);
  // the club flag on top
  const flag = new THREE.Group(); flag.position.set(0, 5.65, 0); pole.add(flag);
  flag.add(part(geo.cyl(0.03, 0.03, 1.4, 8), plastic(P.white), 0, 0.7, 0));
  const {flag:banner,cloth:flagCloth}=pennant();
  banner.position.y=1.2;
  flag.add(banner);
  flag.add(part(geo.ball(12), plastic(P.sun), 0, 1.42, 0, 0.08));
  let nameTag: THREE.Sprite | null = null;

  /* the fort: a striped blanket dome */
  const fort=canopy();
  group.add(fort.dome);
  let strength=0, wanted=0;

  /* rocks lying out (stored ore), and rocks still in the ground */
  let pile: THREE.Group | null = null;
  let pileTag: THREE.Sprite | null = null;
  const mounds: THREE.Group[] = [];
  const moundRoot = new THREE.Group(); group.add(moundRoot);
  function mound(i: number) {
    const m=digSpot();
    const a = Math.PI * 1.1 + i * 0.55, r = 1.25 + (i % 3) * 0.55;
    m.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
    m.userData.pick = 'deco:mound:' + i;
    return m;
  }

  /* the wagon: home or away */
  const cart=pullWagon();
  const wagon=cart.wagon;
  group.add(wagon);
  wagon.position.set(-1.9,.02,2.55);
  let wagonX=-1.9;

  /* the toys */
  const toys = new Map<string, { ctl: ToyCtl; u: MatUnit; slot: THREE.Vector3; tag?: THREE.Sprite; busy?: boolean; stopHop?: () => boolean }>();
  /** The name tag floats above the toy, and above its progress pill when it has one. */
  const tagY = (t: { ctl: ToyCtl; u: MatUnit; busy?: boolean }) =>
    (t.u.building ? 1.25 : t.ctl.height + (t.u.offline ? 0.9 : 0.55)) + (t.busy ? 0.42 : -0.1);
  const toyRoot = new THREE.Group(); group.add(toyRoot);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  let sel: string | null = null, hov: string | null = null;

  function placeFor(u: MatUnit, i: number, n: number): THREE.Vector3 {
    const L = LEVEL[u.realm];
    if (u.type === 1) { // the Bear stands front and centre of its level
      const r = u.realm === 'tub' ? L.r : u.realm === 'grass' ? 1.45 : L.r * 0.92;
      return new THREE.Vector3(0, L.y, r);
    }
    const slots = Math.max(4, n);
    const k = (i + 0.5) / slots;
    // mat toys around the back, wagon toys around the front (leaving the Bear's spot clear)
    const a = u.mat ? Math.PI * (1.08 + 0.84 * k) : (k < 0.5 ? Math.PI * (0.12 + 0.62 * k) : Math.PI * (0.57 + 0.62 * (k - 0.5) + 0.0)) ;
    const r = L.r + (u.realm === 'grass' && u.mat ? (i % 2 ? 0.2 : -0.35) : 0);
    return new THREE.Vector3(Math.cos(a) * r, L.y, Math.sin(a) * r);
  }

  function lookOf(u: MatUnit) { return { sleep: u.offline, building: u.building, hidden: u.hidden, hug: u.hugging, picked: sel === u.id, hover: hov === u.id }; }

  let first = true, previous: MatInfo | undefined;
  function removeTag(sprite: THREE.Sprite) {
    sprite.removeFromParent(); sprite.material.map?.dispose(); sprite.material.dispose();
  }
  function sync(units: MatUnit[], inf: MatInfo) {
    if (inf.playerId && !visitor) visitor = bathVisitor(group);
    visitor?.set(inf.playerId ?? '');

    // positions: rank each toy among its level-and-side group by slot
    const groups = new Map<string, MatUnit[]>();
    for (const u of units) { if (u.type === 1) continue; const k = `${u.realm}:${u.mat}`; (groups.get(k) || groups.set(k, []).get(k)!).push(u); }
    for (const list of groups.values()) list.sort((a, b) => a.slot - b.slot || a.id.localeCompare(b.id));
    const seen = new Set<string>();
    for (const u of units) {
      seen.add(u.id);
      const list = groups.get(`${u.realm}:${u.mat}`) || [u];
      const pos = placeFor(u, Math.max(0, list.indexOf(u)), list.length);
      let t = toys.get(u.id);
      if (!t) {
        const ctl = makeToy(u.type);
        ctl.root.userData.pick = u.id;
        ctl.root.position.copy(pos);
        // Fill small gaps between a toy's parts. This catches the sail, propeller and pinwheel
        // even when the finger lands in empty air between the blades.
        const hit = new THREE.Mesh(geo.ball(8), hitMaterial);
        hit.scale.set(0.36, Math.max(0.36, ctl.height * 0.49), 0.36);
        hit.position.y = ctl.height * 0.5; ctl.root.add(hit);
        // Toys nearer the back turn towards the camera a little, away from the pole.
        ctl.root.rotation.y = Math.atan2(pos.x, pos.z) * (u.mat ? 0.28 : 0.65);
        toyRoot.add(ctl.root);
        t = { ctl, u, slot: pos };
        toys.set(u.id, t);
        if (!first && (u.mat || inf.wagonHome)) { ctl.root.scale.setScalar(0.001); tween(0.7, (k) => ctl.root.scale.setScalar(Math.max(0.001, k)), { ease: ease.back }); confetti(group, pos.clone().add(new THREE.Vector3(0, 0.6, 0)), { n: 24, power: 2 }); }
      } else if (!t.slot.equals(pos)) {
        // Compare resting slots, never the live position of a bobbing or hopping toy.
        t.slot.copy(pos);
        t.stopHop?.();
        const from = t.ctl.root.position.clone(), r = t.ctl.root;
        const start = r.rotation.y, turn = Math.atan2(pos.x, pos.z) * (u.mat ? 0.28 : 0.65) - start;
        t.stopHop = tween(0.9, (k) => {
          r.position.lerpVectors(from, pos, k); r.position.y += Math.sin(k * Math.PI) * 1.2;
          r.rotation.y = start + turn * k;
        }, { ease: ease.inOut });
      }
      t.u = u;
      t.ctl.look(lookOf(u));
      if (t.tag) t.tag.position.y = tagY(t);
    }
    for (const [id, t] of toys) if (!seen.has(id)) {
      if (sel === id) stage.select(null);
      if (t.tag) removeTag(t.tag);
      t.stopHop?.(); toys.delete(id);
      const r = t.ctl.root;
      // Closing a preview isn't a departure or a loss. No confetti,
      // farewell animation, or tappable ghost left on the carousel.
      if (!t.u.mat && !previous?.wagonHome) {
        toyRoot.remove(r); t.ctl.dispose();
        continue;
      }
      confetti(group, r.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { n: 20, power: 1.6, colors: [P.white, P.cream, P.grey] });
      tween(0.4, (k) => r.scale.setScalar(Math.max(0.001, 1 - k)), { done: () => { toyRoot.remove(r); t.ctl.dispose(); } });
    }
    // rocks lying out
    if (inf.rocks !== previous?.rocks) {
      if (pile) { group.remove(pile); pile = null; }
      if (pileTag) { removeTag(pileTag); pileTag = null; }
      if (inf.rocks > 0) {
        pile = rockPile(inf.rocks); group.add(pile);
        pileTag = wordSprite(String(inf.rocks), { bg: '#C9B38F', size: 0.42 }); group.add(pileTag);
      }
    }
    // The front corners belong to the wagon and stones only until a toy needs the spot.
    const front = groups.get('grass:false')?.length ?? 0;
    if (pile && pileTag) {
      pile.position.set(front ? 3.1 : 2.1, 0.03, front ? 0.12 : 1.8);
      pileTag.position.set(pile.position.x, 0.85, pile.position.z);
    }
    wagonX = front > 2 ? -3.08 : -1.9;
    wagon.position.z = front > 2 ? 0.15 : 2.55;
    wagon.rotation.y = front > 2 ? 0 : 0.5;
    // rocks still in the ground
    const want = Math.min(10, Math.max(0, inf.ground));
    while (mounds.length > want) { const m = mounds.pop()!; confetti(group, m.position.clone().add(new THREE.Vector3(0, 0.2, 0)), { n: 14, power: 1.4, colors: [0x8A5A2B, P.grey, P.sun] }); moundRoot.remove(m); }
    while (mounds.length < want) { const m = mound(mounds.length); mounds.push(m); moundRoot.add(m); }
    // the fort
    wanted=Math.max(0,Math.min(1,inf.fort));
    wagon.visible = inf.wagonHome;
    if (inf.club !== previous?.club) flagCloth.material = plastic(new THREE.Color(inf.club).getHex());
    if (inf.name !== previous?.name) {
      if (nameTag) removeTag(nameTag);
      nameTag = inf.name ? wordSprite(inf.name, { bg: '#FFFFFF', size: 0.5 }) : null;
      if (nameTag) { nameTag.position.set(0, 7.45, 0); pole.add(nameTag); }
    }
    group.arrange(toys, moundRoot, wagon, pile);
    previous = { ...inf };
    first = false;
  }

  function tagFor(id: string, on: boolean) {
    const t = toys.get(id); if (!t) return;
    if (on && !t.tag) {
      t.tag = wordSprite(TOY_WORDS[t.u.type] || 'Toy', { bg: '#FFFFFF', size: 0.42 });
      t.tag.position.set(0, tagY(t), 0); t.ctl.root.add(t.tag);
    } else if (!on && t.tag) { removeTag(t.tag); t.tag = undefined; }
  }

  // Each ornament returns to its own moulded shape. Repeated taps restart the motion without
  // layering tweens or permanently stretching the pieces.
  const taps = new Map<string, number>();
  function bounce(id: string) {
    const age = taps.get(id);
    if (age == null) return 0;
    return Math.sin(age * Math.PI * 3) * (1 - age) ** 2;
  }
  const stand=displayStand(room,group,toyRoot);
  const {collar,cap,socket}=makeWinder(room);
  socket.scale.setScalar(1.09);
  const handle=new THREE.Mesh(geo.ball(12),hitMaterial);
  handle.scale.set(1.23,1.19,.426);
  socket.add(handle);
  let held=false, twist=0, wave=2, pressAge=1, push=0;
  const middle = new THREE.Vector3();
  function pump(turn:number) {
    if (sel) return;
    push=turn; pressAge=0;
    // Preserve the end of a wave through the upper floors on rapid taps.
    if (wave>.65) wave=0;
    if (!reducedMotion()) taps.set('deco:rings',0);
    audio.chime('boing');
  }

  const stage: MatStage = {
    group:room,
    view: { pos: new THREE.Vector3(0, 7.88, 18.5), look: new THREE.Vector3(0, 1.65, 0), fitWidth: 14.5, fitHeight:14.5 },
    fit(width) {
      stage.view.fitWidth=14.52*innerWidth/Math.max(1,width);
    },
    spin: true,
    tick(t, dt) {
      const chosen = sel ? toys.get(sel) : undefined;
      if (chosen) {
        chosen.ctl.tick(t,dt);
        stand.tick(chosen.u.realm,chosen.u.building,chosen.u.offline,!!chosen.busy,t,dt);
        return;
      }
      const still=reducedMotion();
      if (push) { world.nudge(push); push=0; }
      wave=Math.min(2,wave+dt);
      collar.rotation.y=-room.rotation.y;
      pressAge=Math.min(1,pressAge+dt);
      const press=held || pressAge<.095;
      const spring=still ? 0 : Math.sin((pressAge-.095)*16)*(1-pressAge)**3;
      cap.position.z=press ? .019 : .236+.193*spring;
      cap.scale.setScalar(press ? .887 : 1+.05*spring);
      cap.rotation.z=still ? 0 : held ? twist : -.4*spring+.107*Math.sin(t*3);
      visitor?.tick(t, dt);
      for (const { ctl } of toys.values()) ctl.tick(t, dt);
      for (const [id, age] of taps) {
        if (age + dt >= 1 || reducedMotion()) taps.delete(id);
        else taps.set(id, age + dt);
      }
      const moonPop = !still && wave>.63 && wave<1.19 ? Math.sin((wave-.63)*5.61) : bounce('deco:moon'), cloudPop = bounce('deco:clouds');
      starHoop.rotation.y = t * 0.12 + moonPop * 0.41;
      stars.scale.setScalar(1 + moonPop * 0.09);
      crescent.scale.setScalar(1 + moonPop * 0.35);
      skyRing.rotation.y = -t * 0.05 + cloudPop * 0.31;
      puffs.scale.y = 1 + cloudPop;
      crescent.rotation.y = Math.sin(t * 0.6) * 0.4;
      banner.rotation.y = Math.sin(t * 3) * 0.25;
      const stack = bounce('deco:rings');
      rings.children.forEach((ring, i) => { ring.position.y = 0.2 + i * 0.36 + stack * (0.18 + 0.215 * i); });
      const roll = bounce('deco:wagon');
      cart.roll(roll*.71);
      wagon.position.x = wagonX + roll * 0.71; wagon.position.y = 0.02 + Math.abs(roll) * 0.32; wagon.rotation.z = roll * 0.28;
      water.rotation.z = t * 0.04;
      // Keep the bright little crescent on the camera side as the bath turns.
      const shine = -room.rotation.y-group.rotation.y - 0.67;
      const dx = Math.sin(shine) * 0.68, dz = Math.cos(shine) * 0.68;
      stamp.rotation.set(0, -room.rotation.y-group.rotation.y, -0.65, 'YXZ');
      suds.children.forEach((s, i) => {
        const age = taps.get(s.userData.pick) ?? (still ? 1 : THREE.MathUtils.clamp(wave-i*.034,0,1));
        const lift = Math.min(1, age / 0.35);
        const size = age < 0.35 ? 1 + lift * 0.45 : ease.back(Math.max(0, (age - 0.53) / 0.47));
        s.position.y = -0.3 + Math.sin(t * 1.5 + i) * 0.04 + (age < 0.35 ? 1.1 * lift : 0);
        const r = (0.15 + (i % 4) * 0.05) * Math.max(0.001, size);
        s.scale.setScalar(r);
        stamp.scale.set(0.14 * r, 0.26 * r, 0.1 * r);
        stamp.position.set(s.position.x + dx * r, s.position.y + r * 0.72, s.position.z + dz * r);
        stamp.updateMatrix(); glints.setMatrixAt(i, stamp.matrix);
      });
      glints.instanceMatrix.needsUpdate = true;
      // The hoops turn underneath the toys. Their slots stay still for small fingers.
      for (const { ctl, u } of toys.values()) {
        if (!still && wave<1.3 && !u.building && !u.offline) {
          const delay=.106+.084*LEVEL[u.realm].y+.032*ctl.root.position.x;
          const k=(wave-delay)*2;
          if (k>0 && k<1) ctl.body.position.y+=.36*Math.sin(k*Math.PI)**2;
        }
        if (u.realm === 'tub') ctl.body.position.y += Math.sin(t * 1.8 + ctl.root.position.x) * 0.05;
        if (u.realm === 'sky' || u.realm === 'moon') ctl.body.position.y += Math.sin(t * 1.4 + ctl.root.position.x) * 0.06;
      }
      mounds.forEach((m, i) => {
        const pop = bounce(m.userData.pick);
        const parts=m.children;
        const lift=Math.max(0,pop);
        parts[1].position.y=.036+.374*lift;
        parts[1].rotation.z=pop*.25;
        parts[2].rotation.y=Math.sin(t*2+i)*.496;
        parts[2].position.y=.31+Math.sin(t*3+i)*.017+lift*.66;
        parts[2].scale.setScalar(.137+lift*.32);
      });
      const goal=sel||!wanted?0:Math.sqrt(wanted);
      strength=reducedMotion()?goal:goal+(strength-goal)*Math.exp(-8*dt);
      fort.amount=strength;
      fort.dome.rotation.y=t*.017;
    },
    touchTarget(x,y,r,camera) {
      if (sel) return null;
      // Use the nearest centre only inside a fingertip. Outside it the
      // silhouettes, clouds, bubbles and wagon keep their usual taps.
      let best=17**2, nearest:string | undefined;
      for(const [id,{ctl,u}] of toys) {
        if (ctl.root.scale.x<.1) continue;
        middle.set(0,u.building?.48:ctl.height*.5,0).applyMatrix4(ctl.root.matrixWorld).project(camera);
        const dx=x-r.left-(middle.x+1)*.5*r.width;
        const dy=y-r.top-(1-middle.y)*.5*r.height;
        const d=dx*dx+dy*dy;
        if (d<best) { best=d; nearest=id; }
      }
      if (!nearest) return null;
      const {ctl,u}=toys.get(nearest)!;
      return {id:nearest,point:new THREE.Vector3(0,u.building?.48:ctl.height*.5,0).applyMatrix4(ctl.root.matrixWorld)};
    },
    guide() {
      const shown=sel && toys.get(sel);
      if (!shown) return cap.getWorldPosition(new THREE.Vector3());
      const {u,ctl}=shown;
      return ctl.root.localToWorld(new THREE.Vector3(0,u.building?.48:ctl.height*.5,0));
    },
    grab(id) {
      if (id!=='deco:wind') return;
      held=true;
      twist=0;
      let pull=0;
      audio.material('rubber',.4);
      return {
        move(dx,dy) {
          pull=Math.min(1,Math.hypot(dx,dy)/124);
          twist=pull*(dx<0 ? -1 : 1)*1.49;
        },
        release(cancelled) {
          held=false;
          // A simple tap follows the normal pick route.
          if (!cancelled && pull) pump((twist<0 ? -1 : 1)*(.106+.143*pull));
        }
      };
    },
    play() {
      const toy=sel && toys.get(sel);
      if (!toy) { pump(.106); return; }
      const {u,ctl}=toy;
      const quiet=u.building || u.offline;
      ctl.squash(quiet ? .323 : .828);
      stand.pat();
      audio.material(u.building?'paper':u.offline||u.type===1?'plush':u.realm==='tub'?'water':
        u.type===17?'rattle':u.realm==='grass'?'wood':'rubber');
    },
    pickables: () => sel ? [stand.mount] : [socket, toyRoot, wagon, rings, moundRoot, crescent, stars, puffs, suds, ...(visitor?.picks() ?? [])],
    onPick(id) {
      if (id==='deco:visitor') visitor?.tap();
      else if (id==='deco:stand') { stage.play(); world.nudge(.126); }
      else if (id==='deco:wind' || id===sel) stage.play();
      else on.pick(id);
    },
    onHover: (id) => { stage.hover(id); on.hover?.(id); },
    sync,
    select(id) {
      const was = sel; sel = id;
      group.focus = sel;
      collar.visible=!sel;
      held=false; push=0; wave=2; pressAge=1;
      stand.choose(id ? toys.get(id)?.ctl : undefined);
      if (world.current===stage && id!==was) {
        // Leave room for the winder below the bath, then centre the stand.
        stage.view.pos.y=sel ? 8.6 : 7.88;
        stage.view.look.y=sel ? 2.37 : 1.65;
        stage.view.fitHeight=sel ? 13 : 14.5;
        world.resetZoom(); world.nudge(0);
        world.aim(stage.view.pos,stage.view.look,true);
      }
      taps.clear();
      // The card names the foreground toy. Keep its face and crown clear.
      for (const x of [was, id]) if (x) { const t = toys.get(x); if (t) t.ctl.look(lookOf(t.u)); tagFor(x, false); }
      if (id) toys.get(id)?.ctl.squash(0.8);
    },
    hover(id) {
      const was = hov; hov = id;
      group.other = hov;
      for (const x of [was, id]) if (x) { const t = toys.get(x); if (t) t.ctl.look(lookOf(t.u)); if (x !== sel) tagFor(x, x === hov); }
    },
    anchor(id) { const t = toys.get(id); if (!t) return null; const v = new THREE.Vector3(0, t.ctl.height + 0.3, 0); return t.ctl.root.localToWorld(v); },
    progress(id, frac, color, label) { const t = toys.get(id); if (!t) return; t.ctl.progress(frac, color, label); t.busy = frac != null; if (t.tag) t.tag.position.y = tagY(t); },
    boing(id) {
      if (reducedMotion()) return;
      if (id === 'deco:mound') id = 'deco:mound:0';
      taps.set(id, 0);
    },
    rite(kind, id) {
      const at = (tid?: string) => { const t = tid ? toys.get(tid) : [...toys.values()].find((x) => x.u.type === ({ dig: 14, pop: 15, feed: 20 } as Record<string, number>)[kind]); return t ? t.ctl.root.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.8, 0)) : new THREE.Vector3(0, 1.2, 0); };
      const toyAt = (tid?: string) => (tid ? toys.get(tid) : undefined);
      const target = sel ? room : group;
      const pos = sel ? new THREE.Vector3(0,2.723,0) : group.worldToLocal(at(id));
      switch (kind) {
        case 'dig': confetti(target, pos, { n: 26, power: 2.2, colors: [0x8A5A2B, P.grey, 0xB59A73] }); world.rumble(0.25); break;
        case 'pop': confetti(target, pos, { n: 40, power: 3, stars: true }); break;
        case 'feed': confetti(target, pos, { n: 26, power: 2.4, colors: [P.sun, P.peach], stars: true }); break;
        case 'make': confetti(target, pos, { n: 40, power: 2.6 }); break;
        case 'grab': confetti(target, new THREE.Vector3(pile?.position.x ?? 2.1, 0.6, pile?.position.z ?? 1.8), { n: 30, power: 3, colors: [P.grey, 0xB59A73] }); world.rumble(0.6); break;
        case 'hug': hearts(pos,target); break;
        case 'find': { const y0 = group.rotation.y; tween(2.2, (k) => { group.rotation.y = y0 + k * Math.PI * 4; group.position.y = Math.sin(k * Math.PI) * 1.5; }, { ease: ease.inOut }); confetti(group, new THREE.Vector3(0, 3, 0), { n: 80, power: 4, stars: true }); break; }
        case 'wake': case 'nap': break;
      }
      toyAt(id)?.ctl.squash(1);
    },
    comeback(id) {
      const t = toys.get(id); if (!t) return;
      const home = t.ctl.root.position.clone();
      // a golden Bear, half there, drifting down out of the sky
      const ghost = makeToy(1);
      const glow = new THREE.MeshStandardMaterial({ color: 0xFFD45C, emissive: 0xFFA800, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.3, transparent: true, opacity: 0 });
      ghost.root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.material = glow;
        if (o instanceof THREE.InstancedMesh) o.instanceColor = null;
      });
      ghost.root.rotation.copy(t.ctl.root.rotation);
      toyRoot.add(ghost.root);
      const stars = Array.from({ length: 10 }, () => { const m = part(starGeo(), plastic(P.sun, { glow: 0.5 }), home.x, home.y, home.z, 0.001); group.add(m); return m; });
      const ring = part(geo.ring(1, 0.06, 64), new THREE.MeshBasicMaterial({ color: P.sun, transparent: true, opacity: 0, depthWrite: false }), home.x, home.y + 0.06, home.z);
      ring.rotation.x = Math.PI / 2; group.add(ring);
      const y0 = ghost.root.rotation.y;
      tween(2.6, (k) => {
        const down = ease.inOut(Math.min(1, k / 0.85));
        ghost.root.position.set(home.x, home.y + 3.4 - down * 3.1, home.z);
        ghost.root.scale.setScalar(1.35 - Math.max(0, k - 0.6) / 0.4 * 0.85);
        ghost.root.rotation.y = y0 + Math.sin(k * Math.PI * 3) * 0.35;
        glow.opacity = Math.min(1, k / 0.2) * 0.8 * (k > 0.82 ? Math.max(0, 1 - (k - 0.82) / 0.18) : 1);
        stars.forEach((m, i) => {
          const a = (i / stars.length) * Math.PI * 2 + k * Math.PI * 6, r = 2.3 * (1 - k) + 0.25;
          m.position.set(home.x + Math.cos(a) * r, home.y + 0.6 + (1 - k) * 2.8 + Math.sin(k * Math.PI * 4 + i) * 0.15, home.z + Math.sin(a) * r);
          m.rotation.y = k * 10 + i;
          m.scale.setScalar(0.3 * Math.min(1, k / 0.15) * (k > 0.9 ? Math.max(0.001, 1 - (k - 0.9) / 0.1) : 1));
        });
      }, { ease: ease.lin, done: () => {
        toyRoot.remove(ghost.root); ghost.dispose(); glow.dispose();
        for (const m of stars) group.remove(m);
        const now = toys.get(id);
        now?.ctl.squash(1.4);
        confetti(group, home.clone().add(new THREE.Vector3(0, 0.8, 0)), { n: 50, power: 3, stars: true });
        world.rumble(0.3);
        const rm = ring.material as THREE.MeshBasicMaterial;
        tween(0.9, (k) => { ring.scale.setScalar(0.3 + k * 2.6); rm.opacity = 1 - k; }, { done: () => { group.remove(ring); rm.dispose(); } });
      } });
    },
    dispose() {
      group.release();
      feltPrint.dispose(); ripplePrint.dispose(); fort.dispose();
      visitor?.dispose();
      puffs.dispose(); stars.dispose(); glints.dispose();
      for (const { ctl } of toys.values()) ctl.dispose();
    },
  };
  function hearts(at: THREE.Vector3, target: THREE.Group) {
    for (let i = 0; i < 6; i++) {
      const m = part(heartGeo(), plastic(P.pink, { glow: 0.3 }), at.x, at.y, at.z, 0.3);
      target.add(m);
      const dx = (Math.random() - 0.5) * 1.2, dz = (Math.random() - 0.5) * 1.2;
      tween(1.6, (k) => { m.position.set(at.x + dx * k, at.y + k * 2.2, at.z + dz * k); m.scale.setScalar(0.3 * (1 - k * 0.6)); m.rotation.y = k * 4; }, { delay: i * 0.08, done: () => target.remove(m) });
    }
  }
  return stage;
}

/** Toy words for the floating tags (kept here so the world needs nothing from the page). */
export const TOY_WORDS: Record<number, string> = {
  1: 'Bear', 2: 'Rocket', 3: 'Zoom', 4: 'Saucer', 5: 'Plane', 6: 'Kite', 7: 'Copter', 8: 'Choo', 9: 'Truck', 10: 'Squirt', 11: 'Duck',
  12: 'Boat', 13: 'Fish', 14: 'Digger', 15: 'Popper', 16: 'Bubble', 17: 'Rattle', 18: 'Piggy', 19: 'Popgun', 20: 'Pinwheel', 21: 'Windmill', 22: 'Sun',
};
