import { live } from '../chain/live';
import { audio } from '../core/audio';
import { P, confetti, felt, geo, part, reducedMotion } from '../world/kit';
import { detail } from './network-finish';
import { duckBath } from './network-duck';
import { arc, at, clamp, disc, face, orb, pi, ring, star, V } from './network-kit';
import { listen } from './network-pulse';
import { bonkDemo } from './network-bonk';
import { machine } from './network-machine';
import type { Activity, PlayContext } from './types';

export function network(ctx: PlayContext): Activity {
  switch (ctx.id) {
    case 37: return mobile(ctx);
    case 38: return duckBath(ctx);
    case 39: return bonkDemo(ctx);
    default: return machine(ctx);
  }
}

/** A pocket version of Sky. The frame turns under your finger while gravity
 * keeps the little faces upright. Every move sets off a wave of its own. */
function mobile(ctx: PlayContext): Activity {
  const { root } = ctx;
  ctx.sky(0x9897eb);
  root.scale.setScalar(.937);
  const crown = at(root, 0, 5.15, 0, 'star');
  ring(root, P.peach, 0, 5.91, 0, .25, .09);
  disc(root, P.cream, 0, 6.27, 0, .044, .45);
  const cloud = at(root, 0, 6.324);
  cloud.scale.set(.8,.68,.8);
  detail(cloud, 'rainbow', p => {
    for (let i = 0; i < 4; i++) {
      const band = part(geo.smile(), felt([0xff597e,0xffac26,0xffdf4d,0x40e1c0][i]),
        0, -.113, -.13 + i * .054, 1.04 - i * .183);
      p.add(band);
    }
  }, 'plush');
  orb(cloud, P.white, -.65, 0, 0, .64, .27, .42);
  orb(cloud, P.white, -.166, .126, .195, .586, .326, .442);
  orb(cloud, P.white, .634, .071, 0, .63, .339, .46);
  orb(cloud, P.white, .076, -.039, 0, .789, .261, .531);
  star(crown, 0, 0, 0, 1.92);
  face(crown, 0, .264, .66);
  const wheel = at(root, 0, 4.11, 0, 'hoop');
  const hoop = ring(wheel, 0x0fa4c6, 0, 0, 0, 3.18, .114);
  hoop.rotation.x = pi / 2;
  hoop.material = felt(0xffb765);
  detail(wheel, 'mobile-bindings', p => {
    for (let i = 0; i < 8; i++) {
      const a = i * pi / 4;
      for (const s of [-1,1]) {
        const b = a + s * .068;
        const ferrule = disc(p, P.cream, 3.18 * Math.cos(b), 0, 3.18 * Math.sin(b), .136, .261);
        ferrule.rotation.y = -b; ferrule.rotateX(pi / 2);
      }
    }
  });
  const pets = [0xff9957, 0xfd8aab, 0x87df84, 0xa58cf6, 0x52c9fa, 0xffca36, 0xfa89d6, 0x60e9c6].map((color, i) => {
    const a = i * pi / 4, x = Math.cos(a) * 3.18, z = Math.sin(a) * 3.18;
    const length = i % 2 ? 1.62 : 2.87;
    if (!(i % 2)) {
      const spoke = at(wheel, x / 2, .246, z / 2);
      spoke.rotation.y = -a;
      disc(spoke, P.cream, 0, 0, 0, .033, 3.22).rotation.z = 1.42;
    }
    const drop = at(wheel, x, 0, z, String(i));
    orb(drop, color, 0, 0, 0, .19);
    const string = disc(drop, P.cream, 0, 0, 0, .029, 1);
    const pet = at(drop);
    orb(pet, color, 0, 0, 0, .62, .58, .58).material = felt(color);
    detail(pet, 'pet-' + i, p => {
      const tall = i % 3 === 0;
      for (const s of [-1, 1]) {
        orb(p, color, s * .355, tall ? .6 : .45, 0, .181, tall ? .385 : .205, .16).rotation.z = -s * .28;
        orb(p, 0xffe4cc, s * .365, tall ? .653 : .464, .106, .108, tall ? .256 : .116, .066).rotation.z = -s * .28;
        orb(p, P.cream, s * .113, -.448, .309, .128,.083,.079).rotation.z = s * .38;
      }
      orb(p, P.red, 0, -.45, .366, .082);
      orb(p, P.cream, 0, .624, 0, .114);
      if (length > 2) {
        orb(p, P.peach, 0, .867, 0, .128);
        star(p, 0, 1.53, 0, .644);
      }
    }, 'plush');
    face(pet, .04, .54, .65);
    return { drop, string, pet, length };
  });
  // The strings converge behind the face, on the lower tip of the star.
  disc(wheel, P.sun, 0, .51, 0, .33, .127);
  let wave = 2, start = 0, spin = 0, dragged = -1, last = 0;
  const still = reducedMotion();
  wheel.rotation.y = still ? .32 : live.now() % (pi * 20) * .1;
  function ripple(i: number, tapped: boolean) {
    wave = 0; start = i;
    if (tapped || !still) audio.bell(445 + i * 56, tapped ? .2 : .065, .7);
    if (tapped) confetti(root, new V(0, 4.32, 0), { n: 13, power: 1.8, stars: true });
  }
  const off = listen((kind, height) => {
    if (wave > 1.6 && !still && kind !== 'tick') ripple(height % pets.length, false);
  });
  return {
    hint: () => [{ x: -2.65, y: 2 }, { x: 2.6, y: 2 }],
    down(p) { if (dragged < 0) { dragged = p.id; last = p.x; spin = 0; } },
    move(p) {
      if (p.id !== dragged) return;
      wheel.rotation.y += (p.x - last) * .37;
      spin = Math.max(-3, Math.min(3, (p.x - last) * 16));
      last = p.x;
    },
    up(p, cancelled) {
      if (p.id !== dragged) return;
      dragged = -1;
      if (cancelled || still) spin = 0;
      else if (Math.abs(p.dx) > .3) ripple(0, true);
    },
    tap(p) {
      ripple(Number(p.key) || 0, true);
      if (!still) spin += 1.33;
    },
    tick(t, dt) {
      if (still) t = 0;
      wave += dt;
      if (!still && wave > 8) { start = (start + 1) % pets.length; wave = 0; }
      if (!still && dragged < 0) {
        spin *= Math.exp(-1.52 * dt);
        wheel.rotation.y += (.1 + spin) * dt;
      }
      crown.rotation.z = Math.sin(2.3 * t) * .093;
      crown.scale.setScalar(1 + .13 * arc(clamp(2 * wave)));
      pets.forEach(({ drop, string, pet, length }, i) => {
        const k = arc(clamp((wave - ((i + pets.length - start) % pets.length) * .11) / .55));
        const swing = t ? Math.sin(2.3 * t + i) * .094 + k * .28 + .12 * spin : 0;
        const h = length - k * (still ? .05 : .44);
        drop.rotation.y = -wheel.rotation.y;
        drop.rotation.z = swing;
        string.position.y = -h / 2;
        string.scale.y = h;
        pet.position.y = -h;
        pet.scale.setScalar(1 + k * .17);
      });
    },
    dispose: off,
  };
}
