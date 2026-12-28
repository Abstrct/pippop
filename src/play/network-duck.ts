import * as THREE from 'three';
import { P, reducedMotion, wordSprite, geo, part, plastic } from '../world/kit';
import { cord } from '../world/craft';
import { audio } from '../core/audio';
import { clubColor } from '../lore';
import { live } from '../chain/live';
import { arc, at, bead, clamp, disc, orb, pi, ring, star, V } from './network-kit';
import { duckTrip, listen } from './network-pulse';
import { detail, printMap } from './network-finish';
import { sailorCap } from './sailor-cap';
import { recall, remember } from './memory';
import type { Activity, PlayContext } from './types';

/** The visiting duck in the room and the bath captain share a complete rig. */
export function sailor(parent: THREE.Group) {
  const root = at(parent, 0, 0, 0, 'deco:visitor');
  const body = at(root);
  const yellow = 0xffce16;
  detail(body, 'duck-jacket', p => {
    orb(p, yellow, 0, .59, -.13, 1.02, .65, 1.12);
    orb(p, yellow, 0, .78, -1.02, .44, .32, .53).rotation.x = .59;
    for (const s of [-1, 1]) {
      const collar = at(p, .162 * s, .787, .928);
      collar.rotation.z = s * .39;
      orb(collar, 0x075bbe, 0, 0, 0, .211, .121, .079);
      // Wrap both rows of braid all the way around the curved lapel.
      for (const x of [.069, .127]) {
        const k = Math.sqrt(1 - (x / .211) ** 2);
        const stitch = Array.from({ length: 13 }, (_, n): [number, number, number] => {
          const a = (n - 6) * .291;
          return [s * x, .121 * k * Math.sin(a), .079 * k * Math.cos(a)];
        });
        collar.add(cord(P.cream, .012, stitch, 12));
      }
      orb(p, 0xdd391a, s * .057, .634, 1, .05, .121, .029).rotation.z = s * .32;
    }
    orb(p, P.red, 0, .758, 1.01, .104, .103, .079);
  }).castShadow = true;
  const wings = [-1, 1].map(s => {
    const wing = at(body, .84 * s, .82, -.04);
    detail(wing, 'feathers' + s, p => {
      orb(p, 0xffaa09, 0, -.16, -.09, .25, .34, .63).rotation.x = .23;
      for (let i = 0; i < 3; i++) {
        orb(p, yellow, s * (.171 - .047 * Math.abs(i - 1)), -.338 + i * .173, -.216, .13, .115, .399).rotation.x = .21;
      }
    }).castShadow = true;
    return wing;
  });
  const head = at(body, 0, 1.44, .34);
  detail(head, 'duck-cheeks', p => {
    orb(p, yellow, 0, 0, 0, .81, .74, .77);
    for (const s of [-1, 1]) {
      orb(p, 0xff898a, .512 * s, -.123, .607, .14, .073, .068);
    }
    orb(p, 0xff7515, 0, -.18, .77, .437, .117, .36);
    orb(p, 0x86260c, 0, -.25, .748, .349, .072, .309);
    for (const s of [-1, 1]) bead(p, 0xba4804, .102 * s, -.071, .862, .025, .017, .037);
  }).castShadow = true;
  const eyes = at(head, 0, .035, .716);
  detail(eyes, 'duck-eyes', p => {
    for (const s of [-1, 1]) {
      orb(p, P.ink, s * .325, 0, 0, .106, .139, .084);
      bead(p, P.white, s * .325 - .024, .043, .074, .032);
      bead(p, P.sky, s * .325 + .026, -.06, .072, .017);
    }
  });
  const jaw = at(head, 0, -.267, .539);
  detail(jaw, 'duck-bill', p => {
    orb(p, 0xed4b12, 0, -.005, .24, .378, .079, .32);
    orb(p, 0xff7e7a, 0, .046, .295, .193, .045, .192);
  });
  const hat = sailorCap(head);
  hat.position.set(-.115, .684, .025);
  hat.rotation.z = .145;
  let chirp = 0;
  return {
    root, body, jaw,
    squeak() { chirp = .54; },
    tick(t: number, dt: number, held = false, salute = 0) {
      chirp = Math.max(0, chirp - dt);
      const still = reducedMotion();
      if (still) t = 0;
      const k = still ? 0 : Math.sin(chirp / .54 * pi);
      const squeeze = held ? 1 : Math.sin(chirp * 16) * k;
      const blink = held || !t ? 0 : clamp(1 - Math.abs(t % 4.7 - 2.17) * 9);
      jaw.rotation.x = held ? .29 : .354 * k;
      eyes.scale.y = 1 - .808 * blink - .163 * Math.max(0, squeeze);
      body.scale.set(1 + .09 * squeeze, 1 - .173 * squeeze, 1 + .09 * squeeze);
      head.rotation.z = .066 * Math.sin(t * 1.65) + squeeze * .114 + .124 * salute;
      hat.position.y = .684 + k * .093;
      hat.rotation.z = .145 + .108 * squeeze;
      wings.forEach((w, i) => {
        const side = i ? 1 : -1;
        const raised = side === salute ? 1.013 : .86 * squeeze;
        w.rotation.z = side * (.11 + .1 * Math.sin(t * 2.7) + raised);
      });
    },
  };
}

function pond(parent: THREE.Group) {
  const water = printMap(512, 512, x => {
    const blue = x.createRadialGradient(256, 256, 58, 256, 256, 256);
    blue.addColorStop(0, '#0572b9'); blue.addColorStop(.79, '#45dcee'); blue.addColorStop(1, '#229bbf');
    x.fillStyle = blue; x.fillRect(0, 0, 512, 512);
    x.strokeStyle = '#ffffff82'; x.lineCap = 'round';
    for (let i = 0; i < 49; i++) {
      x.lineWidth = i % 3 + 2;
      x.beginPath(); x.arc(256, 256, 95 + i * 73 % 149, i * 2.4, i * 2.4 + .04 + .03 * (i % 5)); x.stroke();
    }
    x.strokeStyle = '#ffffff20'; x.lineWidth = 3;
    for (let j = 0; j < 2; j++) {
      x.save(); x.translate(256, 256); x.rotate(.866 + j * 1.36);
      for (let i = -5; i <= 5; i++) {
        x.beginPath();
        for (let z = -270; z < 270; z+=4)
          x.lineTo(i * 53 + 16 * Math.cos(.041 * z + i) + 4 * Math.sin(.087 * z + i * 4), z);
        x.stroke();
      }
      x.restore();
    }
  });
  const pool = part(geo.disc(4.35), new THREE.MeshStandardMaterial({ map: water, roughness: .18 }), 0, .119);
  pool.rotation.x = -pi / 2; pool.castShadow = false;
  pool.userData.pick = 'water';
  parent.add(pool);
  detail(parent, 'buoy', p => {
    ring(p, P.cream, 0, .142, 0, 4.245, .151).rotation.x = pi / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) * pi / 4;
      const band = part(new THREE.TorusGeometry(4.245, .158, 12, 8, .221), plastic(P.red));
      band.position.y = .142; band.rotation.x = pi / 2; band.rotateZ(a - .11); p.add(band);
      for (let j = 0; j < 3; j++) {
        const b = a + .082 * j;
        orb(p, 0xd5ffff, Math.cos(b) * 3.835, .144, Math.sin(b) * 3.835, .078 + (j % 2) * .106);
      }
    }
  });
  return { water, pool };
}

/** Two little bath friends peeking through their rubber rings. */
function bathFriend(parent: THREE.Group, s: number, i: number) {
  const g = at(parent, s * 3.086, .192, -.45, 'pad' + i);
  const color = i ? 0xff986e : 0x6bdc88;
  detail(g, 'donut-' + i, p => {
    disc(p, i ? P.pink : P.leaf, 0, 0, 0, .831, .2, .741);
    ring(p, i ? 0xff4c84 : 0x00ab6e, 0, .083, 0, .699, .151).rotation.x = pi / 2;
    ring(p, P.cream, 0, .189, 0, .604, .065).rotation.x = pi / 2;
    for (let j = -3; j <= 3; j++) {
      const a = j * .391;
      bead(p, P.cream, .838 * Math.sin(a), .087, .838 * Math.cos(a), .042);
    }
  });
  const friend = at(g, 0, .211);
  detail(friend, 'floaty-' + i, p => {
    orb(p, color, 0, .35, 0, .534, .462, .462);
    for (const side of [-1, 1]) {
      if (i) {
        orb(p, color, side * .29, .752, 0, .169, .383, .158).rotation.z = -.27 * side;
        orb(p, 0xffd0b7, side * .307, .802, .103, .094, .248, .073).rotation.z = -.27 * side;
        orb(p, P.ink, side * .182, .387, .427, .064, .092, .059);
        bead(p, P.white, side * .182 - .017, .424, .477, .019);
        orb(p, P.cream, side * .081, .261, .447, .128, .117, .072);
      } else {
        orb(p, color, side * .282, .683, .074, .236);
        orb(p, P.cream, side * .282, .691, .217, .156);
        orb(p, P.ink, side * .263, .701, .327, .092, .104, .084);
        bead(p, P.white, side * .263 - .027, .737, .398, .028);
        bead(p, 0x0e965b, side * .084, .483, .442, .028);
      }
      orb(p, i ? 0xff776f : 0xff997c, side * .341, .289, .353, .103, .051, .05);
      orb(p, color, side * .316, .063, .473, .133, .123, .173);
    }
    if (i) {
      bead(p, 0xc8484b, 0, .308, .516, .059, .044, .035);
      star(p, -.367, .714, .192, .247, P.sun);
    }
    p.add(part(geo.smile(), plastic(P.ink), 0, i ? .23 : .329, i ? .508 : .47, i ? .065 : .113).rotateZ(pi));
  }).castShadow = true;
  return { g, friend, bob: 0, s, x: 0, y: 0, held: false, fromX: 0, fromY: 0 };
}

/** A small reusable spray. Each bead leaves the surface, stretches as it
 * falls and vanishes when it hits the water. The bath owns a single batch. */
function spray(parent: THREE.Group) {
  const drops = Array.from({ length: 60 }, () => ({
    age: 2, duration: 1, x: 0, z: 0, vx: 0, vz: 0, height: 0, size: 0,
  }));
  const beads = new THREE.InstancedMesh(geo.ball(10), plastic(P.white), drops.length);
  const colors = [0x63deff, P.white, 0xb3faff, 0x269dff];
  const dye = new THREE.Color();
  for (let i = 0; i < drops.length; i++) beads.setColorAt(i, dye.setHex(colors[i % colors.length]));
  beads.frustumCulled = false;
  beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  beads.visible = false;
  parent.add(beads);
  const m = new THREE.Matrix4();
  let cursor = 0, time = 0;
  function splash(x: number, z: number, size: number, radius: number, count: number) {
    if (reducedMotion()) return;
    time = .8;
    for (let i = 0; i < count; i++) {
      const drop = drops[cursor++ % drops.length];
      const a = i * 2 * pi / count + cursor * .071;
      const side = Math.sin(a), front = Math.cos(a);
      const reach = size * (.473 + .679 * Math.random());
      drop.age = 0;
      const fromX = x + radius * side, fromZ = z + radius * front;
      const toX = fromX + reach * side, toZ = fromZ + reach * front;
      const takeoff = Math.min(1, 3.851 / Math.hypot(fromX, fromZ));
      const land = Math.min(1, 3.947 / Math.hypot(toX, toZ));
      drop.x = fromX * takeoff;
      drop.z = fromZ * takeoff;
      drop.vx = toX * land - drop.x;
      drop.vz = toZ * land - drop.z;
      drop.size = .066 + .072 * Math.random();
      drop.height = size * (.534 + .882 * Math.random());
      drop.duration = .43 + .316 * Math.random();
    }
  }
  return {
    splash,
    tick(dt: number, still: boolean) {
      if (time <= 0) return;
      time = still ? 0 : time - dt;
      beads.visible = time > 0;
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.age = still ? 2 : d.age + dt;
        const k = clamp(d.age / d.duration);
        if (k === 1) {
          m.makeScale(0, 0, 0);
        } else {
          const size = d.size * (.54 + .46 * arc(k));
          m.makeScale(size, size * (1 + Math.abs(1 - 2 * k)), size);
          m.setPosition(d.x + d.vx * k, .149 + d.height * arc(k), d.z + d.vz * k);
        }
        beads.setMatrixAt(i, m);
      }
      beads.instanceMatrix.needsUpdate = true;
    },
    dispose() { beads.removeFromParent(); beads.dispose(); },
  };
}

export function duckBath(ctx: PlayContext): Activity {
  const { root } = ctx;
  const { water, pool } = pond(root);
  const duck = sailor(root);
  duck.root.scale.setScalar(1.76);
  const wake = [1.73, 2.12].map(r => {
    const w = ring(root, 0x99f8ff, 0, .158, .27, r, .055);
    w.rotation.x = pi / 2;
    return w;
  });
  const pads = [-1, 1].map((s, i) => bathFriend(root, s, i));
  const tags: THREE.Sprite[] = [];
  const sprayPool = spray(root);
  const { splash } = sprayPool;
  let landing = 1, manual = 0, turns = 0, trailDistance = 0, lastChirp = -1;
  let drag = -1, originX = 0, originY = 0, salute = 0;
  const finger = new V(), home = new V(0, .117, .287);
  duck.root.position.copy(home);
  const stopTrip = duckTrip((pet, before, after) => {
    if (ctx.gone()) return;
    for (const tag of tags) { tag.removeFromParent(); tag.material.map?.dispose(); tag.material.dispose(); }
    tags.length = 0;
    // Public pet numbers let the previous and next stops trade places. No
    // unmoderated display names are brought into the playroom.
    for (const [i, stop] of [before, pet, after].entries()) {
      const tag = wordSprite(stop.id.slice(2), { size: i === 1 ? .519 : .36, bg: clubColor(stop.guildId), fg: '#ffffff' });
      tag.position.set((i - 1) * 2.88, .343, i === 1 ? 2.866 : .748);
      root.add(tag); tags.push(tag);
    }
    if (ctx.paused?.() || drag >= 0 || reducedMotion()) return;
    landing = 0;
    duck.squeak();
  });
  const off = listen(kind => {
    if (kind === 'tick' || ctx.paused?.() || drag >= 0 || reducedMotion() || lastChirp > 0) return;
    lastChirp = .87;
    duck.squeak();
  });
  const friends = new Map<number, (typeof pads)[number]>();
  const position = duck.root.position;
  const clampTo = THREE.MathUtils.clamp;
  let captain = recall('captain') === true;
  function respond(side: number) {
    // Only a hand on the pond sends Duck to the bath with his cap.
    if (!captain) { captain = true; remember('captain', true); }
    // A single frame can contain an entire tap. Leave a raised wing as an
    // answer when the splash and the bounce have been turned off.
    salute = reducedMotion() && salute !== side ? side : 0;
    duck.squeak();
  }
  function paddle(x: number, z: number, size: number) {
    splash(x, z, size, 1.662, 23);
    pads.forEach(p => { if (!p.held) p.bob = .626; });
  }
  return {
    receive(kind) {
      // The bill is a moving hinge. Keep hold of the present as the
      // captain steers, salutes and dives. The bath duck shares this seat.
      const stem = kind==='flower' || kind==='feather';
      return {
        action:'ride', size:stem ? 1.18 : .964,
        to(out) { duck.jaw.localToWorld(out.set(stem ? .387 : .23, -.022, .742)); },
        orient(r) { if (stem) r.z = -1.14; },
        onLand() {
          respond(1);
          paddle(position.x,position.z,.94);
          ctx.sound('duck');
        },
      };
    },
    targets: () => [duck.root, pads[0].g, pads[1].g, pool],
    hint() {
      if (turns % 3 === 2) {
        const pad = pads[turns % 2].friend;
        return [pad.localToWorld(new V(0, .411, .35)), pad.localToWorld(new V(0, 2.11, .35))];
      }
      const start = duck.root.localToWorld(new V(0, 1.1, .879));
      const up = turns % 3 === 0;
      return [start, start.clone().add(new V(up ? 1.3 : -.6, up ? 1.81 : -1.57, 0))];
    },
    down(p) {
      // The gap between an airborne friend and its ring still belongs to
      // that friend, even if the finger lands on the water behind it.
      const nearRing = (!p.key || p.key === 'water') && Math.abs(p.x) > 2.414 && p.y > -.27 && p.y < 1.91;
      const i = p.key === 'pad0' ? 0 : p.key === 'pad1' ? 1
        : nearRing ? Number(p.x > 0) : -1;
      if (i >= 0) {
        const pad = pads[i];
        if (pad.held) return;
        pad.held = true;
        pad.bob = 0;
        pad.x = pad.fromX = pad.friend.position.x;
        pad.y = pad.fromY = pad.friend.position.y;
        friends.set(p.id, pad);
      } else if (drag < 0) {
        if (p.key === 'water') {
          splash(clampTo(p.x, -3.71, 3.71), clampTo((.12 - p.y) * 3.7, -3.4, 3.4), .85, .118, 13);
          audio.material('water',.64);
        }
        drag = p.id;
        landing = 1;
        manual = 0;
        trailDistance = 0;
        finger.copy(position);
        originX = position.x;
        originY = position.y;
      }
    },
    move(p) {
      const pad = friends.get(p.id);
      if (pad) {
        const y = clampTo(pad.fromY + p.dy, -.19, 2.146);
        pad.x = clampTo(pad.s * (pad.fromX + p.dx), -.39 - .313 * y, .826) * pad.s;
        pad.y = y;
        return;
      }
      if (p.id !== drag) return;
      // Keep the point that was touched in the hand, even on an outstretched
      // wing. Moving down dunks the captain. Lifting widens the play area.
      const y = clampTo(originY + p.dy * .887, -.863, 1.695);
      const limit = 1.038 + Math.max(0, y) * .416;
      const x = clampTo(originX + p.dx * .916, -limit, limit);
      trailDistance += Math.abs(x - finger.x);
      finger.set(x, y, .287);
      if (trailDistance > .542 && y < .418) {
        audio.material('water',.29-.16*y);
        trailDistance = 0;
        splash(position.x, 1.623, .387, .697, 5);
      }
    },
    up(p, cancelled) {
      const pad = friends.get(p.id);
      if (pad) {
        friends.delete(p.id);
        pad.held = false;
        if (!cancelled) {
          turns++;
          pad.bob = 1;
          ctx.sound('giggle');
          respond(pad.s);
          splash(pad.g.position.x, pad.g.position.z, .886, .574, 13);
        }
        return;
      }
      if (p.id !== drag) return;
      drag = -1;
      if (cancelled) return;
      turns++;
      ctx.sound('duck');
      respond(p.x < 0 ? -1 : 1);
      manual = 1;
      paddle(position.x, position.z, 1.33);
    },
    tick(t, dt) {
      const still = reducedMotion();
      if (still) { t = 0; landing = 1; manual = 0; }
      else salute = 0;
      if (!still && !live.height && t % 10 < dt && drag < 0) landing = 0;
      lastChirp -= dt;
      if (landing < 1) {
        landing = clamp(landing + dt * .85);
        if (landing === 1) paddle(0, .287, .794);
      }
      manual = Math.max(0, manual - 1.5 * dt);
      const hop = arc(landing);
      home.set(-.796 * (1 - landing) ** 2, .077 + Math.sin(2.4 * t) * .058 + 1.08 * hop + arc(manual) * .784, .287);
      position.lerp(drag < 0 ? home : finger, still ? 1 : 1 - Math.exp(-21 * dt));
      duck.root.rotation.y = .374 * Math.sin(t * .85) + hop * .49 + position.x * .154;
      duck.root.rotation.z = Math.sin(t * 1.65) * .045 - position.x * .073;
      duck.tick(t, dt, drag >= 0, drag >= 0 ? 0 : salute);
      wake.forEach((w, i) => {
        w.position.x = position.x * .82;
        w.scale.setScalar(1 + Math.sin(t * 3 - i) * .053 + .128 * arc(manual));
      });
      const blend = still ? 1 : 1 - Math.exp(-19 * dt);
      pads.forEach(p => {
        p.bob = still ? 0 : Math.max(0, p.bob - dt * 1.472);
        const x = p.held ? p.x : 0;
        const y = p.held ? p.y : .217 + (still ? 0 : .066 * Math.sin(2 * t + p.s) + .959 * arc(p.bob));
        p.friend.position.x += (x - p.friend.position.x) * blend;
        p.friend.position.y += (y - p.friend.position.y) * blend;
        p.friend.scale.set(1, p.held ? .823 : 1, 1);
        p.friend.rotation.z = -p.friend.position.x * .443 + (still ? 0 : p.s * .181 * arc(p.bob));
        p.g.position.x = p.s * (3.086 + .32 * Math.max(0, p.s * position.x - .142));
        p.g.rotation.y = -p.s * .254 + Math.sin(t + p.s) * .081;
        p.g.position.y = .184 + (still ? 0 : Math.cos(t * 3.41 + p.s) * .037);
      });
      sprayPool.tick(dt, still);
    },
    dispose() { sprayPool.dispose(); water.dispose(); stopTrip(); off(); },
  };
}

export function bathVisitor(parent: THREE.Group) {
  let here = '', visiting = '', duck: ReturnType<typeof sailor> | undefined;
  function sync() {
    if (here && here === visiting && !duck) {
      duck = sailor(parent);
      duck.root.position.set(-5.3, -.32, 2.34);
      duck.root.scale.setScalar(1.12);
    }
    if (duck) duck.root.visible = here === visiting;
  }
  const off = duckTrip(pet => { visiting = pet.id; sync(); });
  return {
    set(id: string) { here = id; sync(); },
    tick(t: number, dt: number) {
      if (!duck?.root.visible) return;
      if (reducedMotion()) t = 0;
      duck.root.position.y = -.3 + Math.sin(t * 1.8) * .087;
      duck.root.rotation.y = .49 + Math.sin(t * 1.4) * .3;
      duck.tick(t, dt);
    },
    tap() { duck?.squeak(); audio.chime('squeak'); },
    picks: () => duck?.root.visible ? [duck.root] : [],
    dispose: off,
  };
}
