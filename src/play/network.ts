import type * as THREE from 'three';
import { mobileCharm } from '../world/charms';
import { mobilePets } from './catalog';
import { live } from '../chain/live';
import { audio } from '../core/audio';
import { P, confetti, felt, geo, part, plastic, reducedMotion } from '../world/kit';
import { detail } from './network-finish';
import { duckBath } from './network-duck';
import { arc, at, bead, clamp, disc, face, orb, pi, ring, star, V } from './network-kit';
import { listen } from './network-pulse';
import { bonkDemo } from './network-bonk';
import { machine } from './network-machine';
import type { Activity, PlayContext, Touch } from './types';

export function network(ctx: PlayContext): Activity {
  switch (ctx.id) {
    case 37: return mobile(ctx);
    case 38: return duckBath(ctx);
    case 39: return bonkDemo(ctx);
    default: return machine(ctx);
  }
}


const radius = 3.589;
const hoopY = 4.383;
function cloudTop(parent: THREE.Group) {
  const crown = at(parent, 0, 5.237, .138, 'star');
  const hanger = at(parent, 0, 6.421, 0, 'star');
  detail(hanger, 'rainbow-cloud', p => {
    disc(p, 0xffdfa1, 0, 6.57, -.12, .046, 12);
    orb(p, P.sun, 0, .795, -.1, .156);
    orb(p, P.cream, 0, 1.071, -.1, .118);
    ring(p, P.peach, 0, -.453, 0, .243, .076);
    for (let i = 0; i < 4; i++) {
      const band = part(geo.smile(), felt([0xff5b7e, 0xff9f26, 0xffdf4d, 0x40e1c0][i]),
        0, -.143, -.133 + i * .083, .775 - i * .147);
      p.add(band);
    }
    orb(p, P.white, -.67, -.026, 0, .548, .219, .37);
    orb(p, P.white, -.328, .021, .144, .344, .249, .298);
    orb(p, P.white, .718, 0, 0, .526, .245, .386);
    orb(p, P.white, .247, -.028, .163, .433, .184, .437);
  }, 'plush');
  detail(crown, 'star-pillow', p => {
    star(p, 0, 0, 0, 1.906);
    // Short running stitches follow each of the ten sides of the felt star.
    const corner = (i: number) => {
      const a = i * pi / 5, r = i % 2 ? .406 : .837;
      return new V(Math.sin(a) * r, Math.cos(a) * r, .247);
    };
    for (let i = 0; i < 10; i++) {
      const a = corner(i), b = corner(i + 1);
      for (const k of [.147, .5, .853]) {
        const point = a.clone().lerp(b, k);
        if (Math.abs(point.x) < .48 && Math.abs(point.y + .08) < .085) continue;
        const thread = bead(p, 0xffefb1, point.x, point.y, point.z, .056, .019, .014);
        thread.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      }
    }
  }, 'plush').castShadow = true;
  face(crown, .038, .313, .708);
  return { crown, hanger };
}

function frame(parent: THREE.Group) {
  const wheel = at(parent, 0, hoopY, 0, 'hoop');
  detail(wheel, 'mobile-frame', p => {
    ring(p, 0xffb765, 0, 0, 0, radius, .118).rotation.x = pi / 2;
    disc(p, P.peach, 0, .381, 0, .11, .398);
    orb(p, P.sun, 0, .184, 0, .217);
    for (let i = 0; i < 8; i++) {
      const a = i * pi / 4;
      if (i % 2 === 0) {
        const spoke = at(p, radius / 2 * Math.cos(a), .092, radius / 2 * Math.sin(a));
        spoke.rotation.y = -a;
        disc(spoke, P.cream, 0, 0, 0, .027, 3.601).rotation.z = 1.52;
      }
      for (const s of [-1, 1]) {
        const b = a + s * .068;
        const ferrule = disc(p, P.cream, radius * Math.cos(b), 0, radius * Math.sin(b), .139, .244);
        ferrule.rotation.y = -b;
        ferrule.rotateX(pi / 2);
      }
    }
  });
  return wheel;
}

/** Only the small clip moves with the hoop. Each face hangs upright
 * under its own piece of cord, with the knot just between its ears. */
function friend(wheel: THREE.Group, kind: typeof mobilePets[number], i: number) {
  const angle = i * pi / 4;
  const drop = at(wheel, Math.cos(angle) * radius, 0, Math.sin(angle) * radius, String(i));
  const string = disc(drop, P.cream, 0, 0, 0, .034, 1);
  string.material=plastic(0xffe4af,{opacity:.82});
  // A face passing behind a fine thread should still be reachable.
  string.raycast = () => {};
  const pet = at(drop);
  const charm = mobileCharm(kind);
  charm.root.name='mobile-'+kind;
  charm.root.scale.setScalar(1.47);
  pet.add(charm.root);
  detail(drop, 'mobile-clip-' + i, p => {
    orb(p, charm.colour, 0, 0, 0, .212);
    orb(p, P.cream, 0, -.248, 0, .104);
    orb(p, P.peach, 0, -.414, 0, .078);
  });
  return { drop, string, pet, eyes:charm.eyes, angle, held: false, pull: 0, velocity: 0, sway: 0 };
}

/** The frame spins independently of the little faces. As each string
 * travels to the front it pays out a little, keeping the back row visible. */
function mobile(ctx: PlayContext): Activity {
  const { root } = ctx;
  ctx.sky(0x9897eb);
  root.scale.setScalar(.937);
  const { crown, hanger } = cloudTop(root);
  const wheel = frame(root);
  const pets = mobilePets.map((kind, i) => friend(wheel, kind, i));
  const hands = new Map<number, {
    index: number; mode: 'undecided' | 'spin' | 'pull'; sign: number;
    x: number; age: number; pull: number;
  }>();
  let still = reducedMotion();
  // A guest from Sky arrives at the very front and starts one wave.
  const visitor=(ctx.lead??0)-1;
  let wave = visitor<0?2:0, start = Math.max(0,visitor), spin = 0, spinning = -1, turns = 0, selected = visitor;
  let stopBurst: (() => boolean) | undefined;
  const point = new V();
  // The resting phase separates the near and far strings on narrow screens.
  wheel.rotation.y = visitor>=0 ? pets[visitor].angle - pi/2 + .045
    : still ? .045 : live.now() % (pi * 20) * .1;
  function ripple(i: number, tapped: boolean, burst = tapped) {
    wave = 0;
    start = i;
    selected = still && selected !== i ? i : -1;
    if (tapped || !still) audio.bell(445 + i * 56, tapped ? .2 : .065, .7);
    if (!burst || still) return;
    stopBurst?.();
    pets[i].pet.getWorldPosition(point);
    root.worldToLocal(point);
    point.y += .58;
    stopBurst = confetti(root, point, { n: 12, power: 1.876, stars: true });
  }
  const off = listen((kind, height) => {
    if (wave > 1.6 && !still && kind !== 'tick' && !ctx.paused?.() && !hands.size)
      ripple(height % pets.length, false);
  });
  function nearest(p?: Touch) {
    if (p?.key && /^[0-7]$/.test(p.key)) return Number(p.key);
    let index = 0, best = Infinity;
    for (let i = 0; i < pets.length; i++) {
      pets[i].pet.getWorldPosition(point);
      const distance = p ? (point.x - p.x) ** 2 + (point.y - .238 * point.z - p.y) ** 2 : -point.z;
      if (distance < best) { best = distance; index = i; }
    }
    return index;
  }
  const depth = (i: number) => Math.sin(pets[i].angle - wheel.rotation.y);
  return {
    receive(kind) {
      // Clip a little charm above the nearest face. Hold, spin and tug
      // the string as usual while the charm dangles from it.
      const i = nearest(), friend = pets[i];
      return {
        action:'ride', size:.841, returnToPocket:true, returnDelay:3.6,
        to(out) { friend.pet.localToWorld(out.set(0, 1.133, .129)); },
        orient(r) { r.z = friend.drop.rotation.z * 1.6; },
        onLand() {
          // The pocket has its own single star burst at the clipping point.
          ripple(i, true, false);
          if (!still && !friend.held) friend.velocity = kind==='bowling ball' ? 16 : 9;
        },
      };
    },
    targets: () => [wheel, crown, hanger],
    hint() {
      const item = pets[nearest()].pet;
      const here = item.localToWorld(new V(0, 0, .436));
      if (turns % 3 === 2) return [crown.localToWorld(new V(0, 0, .27))];
      if (turns % 3) return [here, here.clone().add(new V(0, -1.044, 0))];
      return [here, here.clone().add(new V(here.x > 0 ? -2.57 : 2.57, 0, 0))];
    },
    down(p) {
      const i = nearest(p.key === 'star' ? undefined : p);
      const pet = pets[i];
      if (pet.held) return;
      pet.held = true;
      pet.velocity = 0;
      hands.set(p.id, {
        index: i, mode: 'undecided', sign: p.key === String(i) && depth(i) < -.18 ? -1 : 1,
        x: p.x, age: 0, pull: pet.pull,
      });
      if (spinning === -1) spin = 0;
    },
    move(p) {
      const hand = hands.get(p.id);
      if (!hand) return;
      if (hand.mode === 'undecided' && Math.max(Math.abs(p.dx), Math.abs(p.dy)) > .123) {
        if (spinning === -1 && Math.abs(p.dx) > Math.abs(p.dy)) {
          hand.mode = 'spin';
          spinning = p.id;
        } else hand.mode = 'pull';
      }
      if (hand.mode === 'spin') {
        const change = (p.x - hand.x) * .358 * hand.sign;
        wheel.rotation.y += change;
        const speed = change / Math.max(.012, p.age - hand.age);
        spin = .24 * spin + .76 * Math.max(-3.19, Math.min(3.19, speed));
      } else if (hand.mode === 'pull') {
        const pet = pets[hand.index];
        pet.pull = Math.max(-.847, Math.min(1.214, hand.pull - p.dy * .811));
        pet.sway = Math.max(-.23, Math.min(.23, p.dx * .248));
      }
      hand.x = p.x;
      hand.age = p.age;
    },
    up(p, cancelled) {
      const hand = hands.get(p.id);
      if (!hand) return;
      hands.delete(p.id);
      const pet = pets[hand.index];
      pet.held = false;
      if (hand.mode === 'spin') {
        spinning = -1;
        spin *= cancelled || still ? 0 : Math.exp(-9 * (p.age - hand.age));
      } else if (hand.mode === 'undecided' && !cancelled && !still && spinning < 0) {
        spin = Math.min(3.19, spin + .934);
      }
      if (cancelled || still) pet.pull = pet.velocity = pet.sway = 0;
      if (cancelled) return;
      turns++;
      ripple(hand.index, true);
    },
    tick(t, dt) {
      if (still !== reducedMotion()) {
        still = !still;
        spin = 0;
        selected = -1;
        stopBurst?.();
      }
      if (still) t = 0;
      wave += dt;
      if (!still && wave > 8 && !hands.size) { start = (start + 1) % pets.length; wave = 0; }
      if (!still && !hands.size) {
        spin *= Math.exp(-1.62 * dt);
        wheel.rotation.y += (.1 + spin) * dt;
      }
      crown.rotation.z = Math.sin(2.3 * t) * .073;
      crown.scale.setScalar(hands.size ? .936 : 1 + (still ? 0 : .087 * arc(clamp(2 * wave))));
      // Ring down like a soft spring after the hand lets go. The closed
      // form stays stable even when a frame takes the full 50 ms.
      const d = Math.exp(-5.7 * dt), c = d * Math.cos(14 * dt), s = d * Math.sin(14 * dt);
      const settle = still ? 0 : Math.exp(-11 * dt);
      pets.forEach((friend, i) => {
        const { drop, string, pet, held, eyes } = friend;
        if (!held) {
          const a = friend.pull, b = (friend.velocity + 5.7 * a) / 14;
          friend.pull = still ? 0 : a * c + b * s;
          friend.velocity = still ? 0 : 14 * (b * c - a * s) - 5.7 * friend.pull;
          friend.sway *= settle;
        }
        const delay = ((i + pets.length - start) % pets.length) * .093;
        const k = still ? (i === selected ? 1 : 0) : arc(clamp((wave - delay) / .594));
        const z = depth(i);
        const swing = still ? 0 : .023 * Math.sin(2.51 * t + i) + k * .105 - .054 * spin * z;
        const length = 2.819 + .599 * z;
        const h = Math.max(1.442, Math.min(hoopY - .589, length + friend.pull + (still ? 0 : -.277 * k)));
        drop.rotation.y = -wheel.rotation.y;
        drop.rotation.z = swing + friend.sway;
        string.position.y = -h / 2;
        string.scale.y = h;
        pet.position.y = -h;
        const size = (.928 + .061 * z) * (1 + k * .129);
        const squeeze = held ? 1 : still ? 0 : Math.max(-1, Math.min(1, friend.velocity * .082));
        pet.scale.set(size * (1 + .074 * squeeze), size * (1 - .116 * squeeze), size);
        eyes.scale.y = still ? 1 : 1 - .818 * clamp(1 - Math.abs((t + i * .761) % 4.82 - 1.6) * 8);
      });
    },
    dispose() { off(); stopBurst?.(); },
  };
}
