/* Everyone, as a crib mobile. A wooden star hub hangs over the clouds; hoops hang under it, each
 * turning its own way; every kid's mat dangles from a hoop on its own string, in its club's colour.
 * Mats with rocks lying out carry a little rock; yours is the big one with the glow. */
import * as THREE from 'three';
import { audio } from '../core/audio';
import { listen } from '../play/network-pulse';
import { detail } from '../play/network-finish';
import { nearby } from './nearby';
import { world, type Stage } from './world';
import { P, plastic, felt, geo, part, starGeo, tween, ease, confetti, wordSprite, reducedMotion } from './kit';

export interface SkyKid { id: string; coat: number; color: string; rich: boolean; me: boolean; sleepy: boolean; name: string }
export const SKY_CAP = 420;
export interface SkyLayout { start: number; cols: number; rows: number; widthFraction: number; compact: boolean }
export interface SkyStage extends Stage {
  set(kids: SkyKid[]): void;
  select(i: number | null): void;
  frame(whole: boolean, layout: SkyLayout): void;
  roll(from: number, to: number): void;
  /** Where kid i's mat hangs right now, in the world (for a helping hand to point at), or null. */
  anchor(i: number): THREE.Vector3 | null;
  /** How many kids hang here, and which one is me (-1 for nobody). */
  count(): { n: number; me: number };
}

const HOOPS = [{ r: 3.2, y: 5.6 }, { r: 5.6, y: 3.6 }, { r: 8.0, y: 1.6 }, { r: 10.4, y: -0.4 }, { r: 12.8, y: -2.4 }, { r: 15.2, y: -4.4 }];

export function skyStage(on: { pick: (i: number | null) => void; turn: (direction: number) => void }, guest = false): SkyStage {
  const root = new THREE.Group(), group = new THREE.Group(), close = nearby();
  root.add(group, close.root);
  close.root.visible = false;
  let wide: Stage['view'];
  const hubY = 9.2, topBead = .979;
  const pin = new THREE.Group(); group.add(pin);
  const hub = new THREE.Group(); hub.position.y = hubY; pin.add(hub);
  hub.userData.pick = 'star';
  // the hub: a big wooden star on a ring, hanging from a string to the sky
  const gold = plastic(P.sun, { glow: 0.18 });
  const star = part(starGeo(), gold, 0, 0.69, 0, 3.06); hub.add(star);
  star.userData.pick = 'star';
  let pat = 0;
  const eyes = [-1, 1].map((side) => {
    const eye = part(geo.ball(12), plastic(P.ink), side * 0.092, 0.012, 0.139, 0.027, 0.038, 0.022);
    star.add(eye, part(geo.ball(10), plastic(P.pink), side * 0.146, -0.04, 0.134, 0.043, 0.023, 0.014));
    return eye;
  });
  star.add(part(geo.smile(), plastic(P.ink), 0, -0.034, 0.139, 0.047).rotateZ(Math.PI));
  detail(star, 'sky-tip', p => {
    for (const s of [-1,1]) {
      p.add(part(geo.ball(7), plastic(P.white), s*.092-.006,.024,.158,.011));
    }
    p.add(part(geo.ring(.083,.022,18),plastic(P.peach),0,.595),
      part(geo.ball(12),plastic(P.pink),0,.72,0,.06),
      part(geo.ball(12),plastic(P.sky),0,.86,0,.082),
      part(geo.ball(12),plastic(P.sun),0,topBead,0,.04));
  });
  const string = part(geo.cyl(0.04, 0.04, 30, 6), plastic(P.white), 0, hubY + 15, 0);
  group.add(string);
  const hubRing = part(geo.ring(1.3, 0.12, 48), plastic(P.red), 0, -0.4, 0); hubRing.rotation.x = Math.PI / 2; hub.add(hubRing);
  detail(hub, 'sky-ring', p => {
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      p.add(part(geo.ball(10), plastic(i % 2 ? P.cream : P.sky), Math.cos(a)*1.3,-.4,Math.sin(a)*1.3,.183));
    }
  });

  // The four braces per hoop stay rigid as the mobile turns. Batch all their strings and beads.
  const braces = new THREE.InstancedMesh(geo.cyl(0.024, 0.024, 1, 5), felt(P.white), HOOPS.length * 4);
  const beads = new THREE.InstancedMesh(geo.ball(10), plastic(P.white), HOOPS.length * 4);
  for (const m of [braces, beads]) m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 19);
  const tmp = new THREE.Object3D();
  group.add(braces, beads);
  const hoops: THREE.Group[] = [];
  HOOPS.forEach((h, i) => {
    const g = new THREE.Group(); g.position.y = h.y; group.add(g);
    const ring = part(geo.ring(h.r, 0.105, Math.round(40 + h.r * 7)), plastic([P.red, P.blue, P.sun, P.leaf, P.plum, P.peach][i]), 0, 0, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
    // four strings up to the hoop above (or the hub)
    const upY = (i === 0 ? hub.position.y - 0.4 : HOOPS[i - 1].y) - h.y;
    const upR = i === 0 ? 1.3 : HOOPS[i - 1].r;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + i * 0.4;
      const p0 = new THREE.Vector3(Math.cos(a) * h.r, h.y, Math.sin(a) * h.r), p1 = new THREE.Vector3(Math.cos(a) * upR, h.y + upY, Math.sin(a) * upR);
      tmp.position.copy(p0).lerp(p1, 0.5); tmp.scale.set(1, p0.distanceTo(p1), 1); tmp.lookAt(p1); tmp.rotateX(Math.PI / 2); tmp.updateMatrix();
      braces.setMatrixAt(i * 4 + k, tmp.matrix);
      beads.setMatrixAt(i * 4 + k, tmp.matrix.makeScale(0.17, 0.17, 0.17).setPosition(p0));
    }
    g.userData.speed = (i % 2 ? -1 : 1) * (0.025 + i * 0.004);
    hoops.push(g);
  });

  /* the hanging mats, instanced */
  const baseM = new THREE.InstancedMesh(geo.cyl(0.38, 0.35, 0.18, 16), plastic(0xffffff), SKY_CAP);
  const topM = new THREE.InstancedMesh(geo.ball(10), felt(0xffffff), SKY_CAP);
  const strM = new THREE.InstancedMesh(geo.cyl(0.017, 0.017, 1, 4), felt(P.white), SKY_CAP);
  const rockM = new THREE.InstancedMesh(geo.ball(8), plastic(P.grey), SKY_CAP);
  const earM = new THREE.InstancedMesh(geo.ball(5), felt(P.white), SKY_CAP * 2);
  const eyeM = new THREE.InstancedMesh(geo.ball(4), plastic(P.ink), SKY_CAP * 2);
  const batches = [baseM, topM, strM, rockM, earM, eyeM];
  for (const m of batches) {
    m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // The whole mobile fits inside this sphere, even when heads bob or lift.
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 19);
  }
  group.add(...batches);
  const meRing = part(geo.ring(0.62, 0.06, 32), plastic(P.sun, { glow: 1 }), 0, 0, 0); meRing.rotation.x = Math.PI / 2; meRing.visible = false; group.add(meRing);
  const selRing = part(geo.ring(0.58, 0.07, 32), plastic(P.white, { glow: 0.9 }), 0, 0, 0); selRing.rotation.x = Math.PI / 2; selRing.visible = false; group.add(selRing);
  let meTag: THREE.Sprite | null = null, selTag: THREE.Sprite | null = null;

  let kids: SkyKid[] = [];
  const starAlone = () => guest && !kids.length;
  const slots: { hoop: number; a: number; len: number; phase: number }[] = [];
  let sel: number | null = null, me = -1, hov: number | null = null, calm = 1;
  const col = new THREE.Color(), matrix = new THREE.Matrix4();
  let lastTime = 0, lastTurn = 0, dirty = true;
  let stopWagon: (() => void) | null = null;
  let wave = 10, origin = 0;
  const offPulse = listen((kind, height, owner) => {
    if (world.current !== stage || !kids.length || wave < 1.65 || reducedMotion() || sel != null || hov != null) return;
    const at = owner ? kids.findIndex(k => k.id === owner) : -1;
    origin = at < 0 ? height % kids.length : at;
    wave = 0;
    if (kind !== 'tick') { pat = 1; audio.bell(720, .035, .7); }
  });

  function layout() {
    slots.length = 0;
    // every kid gets a spot: hoops fill from the inside out, and a crowded sky packs the mats closer
    const n = kids.length;
    const room = HOOPS.reduce((a, h) => a + 2 * Math.PI * h.r, 0);
    const gap = Math.min(n < 24 ? 1.9 : n < 80 ? 1.4 : 1.05, room / Math.max(1, n));
    let i = 0;
    for (let hIdx = 0; hIdx < HOOPS.length && i < n; hIdx++) {
      const last = hIdx === HOOPS.length - 1;
      const cap = last ? n - i : Math.max(1, Math.floor((2 * Math.PI * HOOPS[hIdx].r) / gap));
      const m = Math.min(cap, n - i);
      for (let k = 0; k < m; k++, i++) slots.push({ hoop: hIdx, a: (k / m) * Math.PI * 2 + Math.PI / 2, len: 1.15 + ((k * 7) % 5) * 0.26, phase: k * 1.3 });
    }
  }
  function placeOf(i: number, t: number, out: THREE.Vector3) {
    const s = slots[i], h = hoops[s.hoop], H = HOOPS[s.hoop];
    const a = s.a + h.rotation.y * -1;
    const sway = Math.sin(t * 1.1 + s.phase) * 0.06;
    const delay = waves(i);
    const lift = sel === i ? 0.5 + Math.sin(t * 3) * 0.08 : delay;
    out.set(Math.cos(a) * (H.r + sway), H.y - s.len + lift, Math.sin(a) * (H.r + sway));
    return out;
  }
  function waves(i: number) {
    if (wave >= 1.65 || sel != null || hov != null) return 0;
    const k = (wave - ((i + kids.length - origin) % kids.length) / kids.length) / .65;
    return k > 0 && k < 1 ? Math.sin(k * Math.PI) * .38 : 0;
  }

  const v = new THREE.Vector3();
  function paint(t: number) {
    dirty = false;
    lastTime = t; lastTurn = root.rotation.y;
    const n = kids.length;
    baseM.count = topM.count = strM.count = n;
    const few = n < 24 ? 1.9 : n < 80 ? 1.35 : 1;
    const c = Math.cos(lastTurn), s = Math.sin(lastTurn);
    let rocks = 0, faces = 0;
    for (let i = 0; i < n; i++) {
      placeOf(i, t, v);
      const k = kids[i];
      const big = (sel === i ? 1.8 : k.me ? 1.6 : hov === i ? 1.25 : 1) * few;
      const { x, y, z } = v;
      baseM.setMatrixAt(i, matrix.makeScale(big, big, big).setPosition(v));
      topM.setMatrixAt(i, matrix.makeScale(0.31 * big, 0.24 * big, 0.31 * big).setPosition(x, y + 0.11 * big, z));
      // Keep every face turned toward the player, including on the outer hoops.
      for (let side = -1; side <= 1; side += 2) {
        const ear = side * 0.21 * big, eye = side * 0.105 * big, forward = 0.286 * big;
        earM.setMatrixAt(faces, matrix.makeScale(0.104 * big, (i % 3 ? .105 : .161) * big, .101 * big).setPosition(x + c * ear, y + 0.30 * big, z + s * ear));
        const h = (k.sleepy ? 0.019 : 0.055) * big;
        eyeM.setMatrixAt(faces++, matrix.makeScale(0.041 * big, h, 0.041 * big).setPosition(x + c * eye - s * forward, y + 0.17 * big, z + s * eye + c * forward));
      }
      const hoopY = HOOPS[slots[i].hoop].y;
      strM.setMatrixAt(i, matrix.makeScale(1, hoopY - y, 1).setPosition(x, (hoopY + y) / 2, z));
      if (k.rich) rockM.setMatrixAt(rocks++, matrix.makeScale(0.13 * big, 0.11 * big, 0.13 * big).setPosition(x, y + 0.42 * big, z));
      if (i === me) {
        meRing.position.set(x, y - 0.1, z); meRing.scale.setScalar(big * 0.82);
        if (meTag) meTag.position.set(x, y + 0.50 * big + 0.4, z);
      }
      if (i === sel) {
        selRing.position.set(x, y - 0.1, z); selRing.scale.setScalar(big * 0.9);
        if (selTag) selTag.position.set(x, y + 0.55 * big + 0.42, z);
      }
    }
    eyeM.count = earM.count = faces;
    rockM.count = rocks;
    for (const m of batches) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.clearUpdateRanges();
      m.instanceMatrix.addUpdateRange(0, m.count * 16);
      m.instanceMatrix.needsUpdate = true;
    }
  }

  // One generous sphere per hanging pet. Pick its centre without raycasting hundreds of
  // individual strings, faces and discs. Reuse the positions actually drawn on the last frame.
  const localRay = new THREE.Ray(), inverse = new THREE.Matrix4(), center = new THREE.Vector3();
  function target(i: number, out: THREE.Vector3) {
    const data = baseM.instanceMatrix.array;
    out.fromArray(data, i * 16 + 12);
    out.y += 0.1 * data[i * 16];
    return out;
  }
  baseM.raycast = (raycaster, hits) => {
    localRay.copy(raycaster.ray).applyMatrix4(inverse.copy(baseM.matrixWorld).invert());
    const data = baseM.instanceMatrix.array;
    let best = -1, score = 1;
    for (let i = 0; i < baseM.count; i++) {
      const scale = data[i * 16], radius = 0.48 * scale;
      target(i, center);
      const d = localRay.distanceSqToPoint(center) / (radius * radius);
      if (d < score) { best = i; score = d; }
    }
    if (best < 0) return;
    const point = new THREE.Vector3().fromArray(data, best * 16 + 12).applyMatrix4(baseM.matrixWorld);
    hits.push({ object: baseM, instanceId: best, point, distance: raycaster.ray.origin.distanceTo(point) });
  };

  const stage: SkyStage = {
    group: root,
    view: { pos: new THREE.Vector3(0, 9, 16), look: new THREE.Vector3(0, 6.6, 0), fitWidth: 10, fitHeight: 10 },
    spin: true,
    tick(t, dt) {
      const still = reducedMotion();
      wave = still ? 10 : wave + dt;
      if (close.root.visible) {
        close.tick(t, dt, hov, waves);
        return;
      }
      star.rotation.y = -root.rotation.y;
      if (!still) {
        calm += ((sel != null || hov != null ? 0 : 1) - calm) * (1 - Math.exp(-5 * dt));
        for (const h of hoops) if (h.visible) h.rotation.y += (h.userData.speed as number) * dt * calm;
        pat = Math.max(0, pat - dt * 1.4);
      }
      else pat = 0;
      const rock = Math.sin(t * 1.15) * 0.09 + Math.sin(pat * Math.PI * 4) * pat * 0.35;
      if (starAlone()) {
        // Swing from the last bead. A drag still spins the ring beneath the face.
        pin.rotation.set(0, -root.rotation.y, rock * .46);
        hub.rotation.y = root.rotation.y;
      } else star.rotation.z = rock;
      const blink = !still && t % 4.6 < 0.14;
      for (const eye of eyes) eye.scale.y = blink ? 0.006 : 0.038;
      if (dirty || !still || root.rotation.y !== lastTurn) paint(t);
    },
    pickables: () => close.root.visible ? close.hits : starAlone() ? [hub] : [baseM, star],
    onSwipe: on.turn,
    guide() {
      if (close.root.visible) return close.guide();
      // Point at one tip so the hand leaves the smile visible.
      if (starAlone()) return star.localToWorld(new THREE.Vector3(.31, .08, .13));
      return stage.anchor(me === 0 ? 1 : 0);
    },
    instancedPick: (_m, i) => (i < kids.length ? String(i) : null),
    onPick(id) {
      // Even before the first pets arrive, the big star is a toy.
      if (id === 'star') {
        audio.chime('boing');
        if (close.root.visible) { close.pat(); return; }
        if (starAlone() && reducedMotion()) {
          // A visible response even with motion and sound both off.
          star.material = star.material === gold ? plastic(P.pink, { glow: .18 }) : gold;
          return;
        }
        if (pat < 0.6) {
          if (starAlone()) confetti(group, group.worldToLocal(star.localToWorld(new THREE.Vector3(0, .03, .18))), { n: 22, stars: true, power: 3.6 });
          else confetti(group, hub.position, { n: 12, stars: true, power: 1.8 });
        }
        pat = 1;
        return;
      }
      if (close.root.visible && sel != null && id === String(sel)) {
        close.cuddle();
        audio.chime('squeak');
        return;
      }
      on.pick(id == null ? null : Number(id));
    },
    onHover: (id) => { hov = id == null || id === 'star' ? null : Number(id); dirty = true; },
    set(list) {
      stopWagon?.();
      kids = list.slice(0, SKY_CAP);
      wave = 10;
      baseM.count = 0;
      hov = null;
      me = kids.findIndex((k) => k.me);
      layout();
      // only as many hoops as there are kids to hang, and the camera framed to fit them
      const used = starAlone() ? 0 : (slots.at(-1)?.hoop ?? 0) + 1;
      hoops.forEach((h, i) => { h.visible = i < used; });
      braces.count = beads.count = used * 4;
      const pivot = used ? 0 : hubY + star.position.y + topBead * star.scale.y;
      pin.position.y = pivot;
      hub.position.y = hubY - pivot;
      string.position.y = (pivot || hubY) + 15;
      pin.rotation.set(0, 0, 0);
      hub.rotation.y = star.rotation.z = 0;
      if (used) {
        star.material = gold;
        const H = HOOPS[used - 1];
        const ly = (11 + H.y - 2.4) / 2 - H.r * 0.19;
        const pos = new THREE.Vector3(0, ly + 2.7 + H.r * 0.24, 8 + H.r * 2.0), look = new THREE.Vector3(0, ly, 0);
        wide = { pos, look, fitWidth: H.r * 2 + 3, fitHeight: 14 - H.y + H.r * 0.53 };
      } else {
        // Without a roster, fill the opening with the star and its beaded ring.
        wide = { pos: new THREE.Vector3(0, 11.3, 7.25), look: new THREE.Vector3(0, 10.18, 0), fitWidth: 4.9, fitHeight: 5.95 };
      }
      if (world.current !== stage) stage.view = wide;
      const tops = [0x7FD35B, 0x9BE3C4, 0xFFE08A, 0xBFE6FF, 0xFFC2D6, 0xD9C2F0];
      // a kid asleep for a long while has a dim, grey mat top: an easy target, or a quiet neighbour
      for (let i = 0; i < kids.length; i++) {
        baseM.setColorAt(i, col.set(kids[i].color));
        topM.setColorAt(i, col.set(kids[i].sleepy ? 0x9AA3B5 : tops[(i * 7 + kids[i].id.length) % tops.length]));
        earM.setColorAt(i*2, col); earM.setColorAt(i*2+1, col);
      }
      if (earM.instanceColor) earM.instanceColor.needsUpdate = true;
      if (baseM.instanceColor) baseM.instanceColor.needsUpdate = true;
      if (topM.instanceColor) topM.instanceColor.needsUpdate = true;
      meRing.visible = me >= 0;
      if (me >= 0 && !meTag) { meTag = wordSprite('Me', { bg: '#FFC72C', size: 0.74 }); group.add(meTag); }
      if (meTag) meTag.visible = me >= 0;
      dirty = true;
    },
    frame(whole, layout) {
      const far = whole || !kids.length;
      const switched = group.visible !== far;
      if (switched) {
        world.nudge(0);
        root.rotation.y = 0;
        group.visible = stage.spin = far;
        close.root.visible = !far;
        hov = null;
        dirty = true;
      }
      if (!far) close.arrange(kids, layout, sel);
      const view = far ? wide : close.view;
      const fitWidth = view.fitWidth! / layout.widthFraction;
      const changed = switched || stage.view.fitWidth !== fitWidth || stage.view.fitHeight !== view.fitHeight;
      stage.view = { ...view, fitWidth };
      if (world.current === stage && changed) {
        world.resetZoom();
        world.aim(view.pos, view.look, true);
      }
    },
    select(i) {
      sel = i != null && kids[i] ? i : null;
      selRing.visible = sel != null && sel !== me;
      dirty = true;
      const name = sel != null && sel !== me ? kids[sel].name : '';
      if (selTag?.name === name) return;
      if (selTag) { group.remove(selTag); selTag.material.map?.dispose(); selTag.material.dispose(); selTag = null; }
      if (name) { selTag = wordSprite(name, { size: 0.74 }); selTag.name = name; group.add(selTag); }
    },
    anchor(i) {
      if (close.root.visible) return close.anchor(i);
      if (i < 0 || i >= baseM.count) return null;
      return group.localToWorld(target(i, new THREE.Vector3()));
    },
    count: () => ({ n: Math.min(kids.length, slots.length), me }),
    roll(from, to) {
      if (from < 0 || to < 0 || from >= kids.length || to >= kids.length || reducedMotion()) return;
      stopWagon?.();
      const w = new THREE.Group();
      w.add(part(geo.box(0.5, 0.2, 0.32, 0.04), plastic(P.red)));
      for (const [x, z] of [[-0.18, 0.17], [0.18, 0.17], [-0.18, -0.17], [0.18, -0.17]]) w.add(part(geo.cyl(0.08, 0.08, 0.05, 12), plastic(P.ink), x, -0.1, z).rotateX(Math.PI / 2));
      group.add(w);
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      const stop = tween(2.4, (k) => {
        placeOf(from, lastTime, a); placeOf(to, lastTime, b);
        w.position.lerpVectors(a, b, k); w.position.y += Math.sin(k * Math.PI) * 4 + 0.4;
        w.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2; w.rotation.z = Math.sin(k * 20) * 0.08;
      }, { ease: ease.inOut, done: () => { stopWagon = null; confetti(group, w.position.clone(), { n: 30, power: 2 }); group.remove(w); } });
      stopWagon = () => { stop(); group.remove(w); stopWagon = null; };
    },
    dispose() { offPulse(); stopWagon?.(); for (const m of [...batches, braces, beads]) m.dispose(); },
  };
  stage.set([]);
  return stage;
}
