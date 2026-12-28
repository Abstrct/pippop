import type * as THREE from 'three';
import { audio } from '../core/audio';
import { live } from '../chain/live';
import { readBlow } from '../game/war';
import { P, confetti, glass, reducedMotion } from '../world/kit';
import { cord, cutout } from '../world/craft';
import { makeToy } from '../world/toys';
import { lastPopUp } from '../world/popups';
import { arc, at, bead, box, button, clamp, disc, orb, pi, ring, star, V } from './network-kit';
import { ricochet } from './network-track';
import { dial, detail, maple, screw } from './network-finish';
import type { Activity, PlayContext, Touch } from './types';

type Landing = 'bear' | 'miss' | 'bubble';
const landings: Landing[] = ['bear', 'miss', 'bubble'];

function mounting(parent: THREE.Group) {
  detail(parent, 'bonk-posts', p => {
    for (const x of [-2.5, -.95, .47]) {
      disc(p, 0x00b9ba, x, .88, .46, .115, 1.76);
      disc(p, P.ink, x, .108, .46, .324, .23, .412);
      disc(p, P.red, x, .061, .46, .408, .038, .42);
      disc(p, P.cream, x, 1.49, .46, .18, .13);
      screw(p, x, 1.561, .721, .083);
      for (const y of [.275, 1.19]) disc(p, P.sun, x, y, .46, .162, .115);
    }
    disc(p, P.blue, -3.39, 1.115, -.65, .16, 2.23, .26);
    disc(p, P.ink, -3.39, 1.137, -.342, .163, .617).rotation.x = pi / 2;
    disc(p, P.sky, -3.39, .11, -.65, .543, .23, .633);
    disc(p, P.ink, -3.39, .039, -.65, .626, .08, .651);
    for (let i = 0; i < 6; i++) disc(p, P.cream, -3.39, .396 + i * .25, -.65, .249 - i * .013, .121);
  }).castShadow = true;
  const wood = maple();
  const plank = box(parent, P.peach, -1.07, 1.56, .46, 3.38, .206, .52);
  plank.material = wood;
  plank.castShadow = false;

  const pressure = dial(parent, -3.39, 1.137, -.065, .434);
  const barrel = at(parent, -3.39, 2.33, -.65, 'launch');
  barrel.rotation.z = -.28;
  detail(barrel, 'launcher', p => {
    disc(p, P.blue, 0, .316, 0, .48, 1.26, .6);
    orb(p, P.blue, 0, -.27, 0, .586);
    ring(p, P.sun, 0, .948, 0, .486, .111).rotation.x = pi / 2;
    disc(p, P.ink, 0, .952, 0, .441, .034);
    star(p, 0, .418, .54, .543);
    disc(p, P.sky, 0, -.124, 0, .606, .133, .614);
    disc(p, P.red, 0, .756, 0, .521, .102, .528);
    for (let i = -2; i <= 2; i++) {
      const a = i * .5;
      bead(p, P.sun, .603 * Math.sin(a), -.124, .603 * Math.cos(a), .046);
    }
  }).castShadow = true;
  return { barrel, pressure, wood };
}

function dais(parent: THREE.Group, home: THREE.Vector3) {
  const stand = at(parent, home.x, 0, home.z, 'bear');
  detail(stand, 'bear-dais', p => {
    disc(p, P.ink, 0, .045, 0, 1.435, .087, 1.476);
    disc(p, P.plum, 0, .236, 0, 1.36, .387, 1.46);
    disc(p, P.sun, 0, .46, 0, 1.345, .118, 1.398);
    for (let i = -3; i <= 3; i++) {
      const a = i * .474;
      const emblem = star(p, 1.414 * Math.sin(a), .245, 1.414 * Math.cos(a), .265, P.cream);
      emblem.rotation.y = a;
      const b = a + .237;
      bead(p, P.sun, 1.424 * Math.sin(b), .234, 1.424 * Math.cos(b), .048);
    }
  }).castShadow = true;
  const guard = at(parent, 2.59, 2.49, 0, 'bubble');
  const shield = orb(guard, P.plum, 0, 0, 0, 1.8, 2.22, 1.66);
  shield.material = glass(0xb786ff, .333);
  shield.castShadow = false;
  detail(guard, 'bubble-glints', p => {
    const shine = (start: number, length: number, radius: number) => {
      const points = Array.from({ length: 14 }, (_, i): [number, number, number] => {
        const a = start + length * i / 13;
        return [1.737 * Math.cos(a), 2.145 * Math.sin(a), .457];
      });
      p.add(cord(0xfff9ff, radius, points));
    };
    shine(.35, .904, .048);
    shine(2.094, .454, .034);
    shine(3.841, .411, .028);
    star(p, 1.506, .482, .903, .273, P.white);
    star(p, 1.374, .803, .903, .173, P.cream);
  });
  guard.visible = false;
  return guard;
}

/** The big red button cycles through all three surprises. Two picture
 * buttons let a child ask for the same bubble or high jump over and over. */
function pads(parent: THREE.Group) {
  const cap = button(parent, -.394, .047, 2.84, 'launch');
  cap.parent!.scale.setScalar(1.38);
  cap.parent!.rotation.x = .189;
  const keys = (['bubble', 'miss'] as const).map((aim, i) => {
    const color = i ? 0x099beb : 0x8b57e8;
    const base = at(parent, i ? 1.407 : -2.177, .086, i ? 2.39 : 2.067, aim);
    base.rotation.x = .198;
    detail(base, 'bonk-key', p => {
      disc(p, P.ink, 0, .055, 0, .644, .166, .687);
      disc(p, P.sun, 0, .092, 0, .664, .052);
      ring(p, P.cream, 0, .187, 0, .536, .103).rotation.x = pi / 2;
    });
    const key = at(base, 0, .233);
    detail(key, 'bonk-key-' + aim, p => {
      disc(p, color, 0, .083, 0, .443, .218);
      orb(p, color, 0, .166, 0, .444, .126, .444);
      const logo = at(p, 0, .281);
      logo.rotation.x = -pi / 2;
      if (i) {
        star(logo, .096, .048, .014, .443, P.cream);
        for (const j of [-1, 0, 1])
          orb(logo, P.white, -.172 - j * .04, -.081 + j * .089, .012, .103, .025, .018).rotation.z = .422;
      } else {
        logo.add(cutout(P.cream, [[0, .247], [.229, .163], [.204, -.058], [.139, -.194], [0, -.284], [-.139, -.194], [-.204, -.058], [-.229, .163]], .054));
        star(logo, 0, .009, .051, .254, color);
      }
    }).castShadow = true;
    return key;
  });
  return [cap, ...keys];
}

export function bonkDemo(ctx: PlayContext): Activity {
  const { root } = ctx;
  const bear = makeToy(1, { poseable: true });
  const rig = bear.bear!;
  const home = new V(2.73, .52, -.13);
  bear.root.position.copy(home);
  bear.root.scale.setScalar(2.63);
  bear.root.rotation.y = -.43;
  bear.root.userData.pick = 'bear';
  root.add(bear.root);
  const guard = dais(root, home);
  const track = ricochet(root);
  track.root.position.set(-.81, 1.86, .46);
  track.root.scale.setScalar(1.06);
  const { barrel, pressure, wood } = mounting(root);
  const keys = pads(root);
  const pet = lastPopUp();
  if (pet) {
    pet.hands.scale.setScalar(.34);
    keys[0].add(pet.group, pet.hands);
  }
  function marble() {
    const ball = orb(root, 0xfe4266, 0, 0, 0, .336);
    ring(ball, P.cream, 0, 0, 0, .971, .063).rotation.x = 1.14;
    ball.userData.pick = 'launch';
    return ball;
  }
  const ball = marble(), reserve = marble();
  reserve.visible = false;
  const from = new V(-3.07, 3.49, -.65);
  const muzzle = new V();
  function seated(point: THREE.Vector3, t: number) {
    return point.set(-3.39 - Math.sin(barrel.rotation.z) * 1.196,
      barrel.position.y + Math.cos(barrel.rotation.z) * 1.196 + .047 * Math.sin(t * 4), -.65);
  }
  ball.position.copy(from);
  const targets = {
    bear: new V(2.497, 2.973, .943),
    bubble: new V(.97, 3.02, .91),
    miss: new V(2.51, 4.93, .91),
  };
  // Holding a button lets you see where the last bounce will go. Drag up
  // to go over the crown, or down to tuck the bear inside a bubble.
  const trails = landings.map(aim => {
    const guide = detail(root, 'throw-guide-' + aim, p => {
      for (let i = 0; i < 8; i++) {
        const k = .055 + i * .126;
        const dot = new V(.907, 2.387, .46).lerp(targets[aim], k);
        bead(p, i % 2 ? P.white : P.sun, dot.x, dot.y + 1.35 * arc(k), dot.z, .063);
      }
    });
    guide.visible = false;
    return guide;
  });
  const presses = new Map<number, { aim: Landing; initial: Landing; key: number; push: number; demo: boolean }>();
  const dip = [0, 0, 0];
  let still = reducedMotion(), demo = 0, turns = 0, progress = 1.4, reserveTime = 0;
  let outcome: Landing = 'bear', queued: Landing | undefined;
  let stopBurst: (() => boolean) | undefined;

  function launch(aim: Landing) {
    if (!still && progress < 1) {
      // Load just one spare ball. A second request can change its aim.
      queued = aim;
      reserveTime = 0;
      audio.material('wood',.56);
      return;
    }
    queued = undefined;
    outcome = aim;
    progress = still ? 1 : 0;
    seated(from, 0);
    track.run(ball, from, targets[aim], 0);
    if (still) {
      track.run(ball, from, targets[aim], 1);
      audio.chime(aim === 'bear' ? 'bonk' : aim === 'miss' ? 'whoosh' : 'hug');
    } else {
      audio.chime('pop');
    }
  }
  const off = live.onTx(tx => {
    if (document.hidden || ctx.paused?.() || still) return;
    const attack = tx.events.find(e => e.type === 'EventAttack');
    if (!attack) return;
    const shot = readBlow(attack.data, tx.hash, () => undefined)?.shots[0];
    if (shot) launch(shot.evaded ? 'miss' : shot.blockerId ? 'bubble' : 'bear');
  });
  function aim(p: Touch) {
    const play = presses.get(p.id);
    if (!play) return;
    play.aim = p.dy > .934 ? 'miss' : p.dy < -.934 ? 'bubble' : Math.abs(p.dx) > 1 ? 'bear' : play.initial;
    play.push = p.age;
    return play;
  }
  return {
    receive(kind) {
      // Hitch a ride on the marble, including one already in flight.
      // Follow its centre in root coordinates so the stripe spins underneath.
      const aim = ['bubble','heart','flower'].includes(kind) ? 'bubble'
        : ['balloon','kite','feather','rocket'].includes(kind) ? 'miss' : 'bear';
      return {
        action:'ride', size:.796, returnToPocket:true,
        to(out) {
          out.copy(ball.position);
          out.y += .65;
          root.localToWorld(out);
        },
        onLand() { if (progress >= 1 && !queued) { dip[0] = 1; launch(aim); } },
        returnDelay: () => still ? .81 : progress >= 1 ? 0 : 2.1,
      };
    },
    hint() {
      const i = [0, 1, 2, 0, 3][turns % 5];
      if (i === 3) return [bear.root.localToWorld(new V(0, .928, .363))];
      const down = keys[i].localToWorld(new V(0, i === 0 ? .32 : .239, 0));
      if (turns % 5 === 3) return [down, down.clone().add(new V(0, 2.657, 0))];
      return [down];
    },
    down(p) {
      const key = p.key === 'bubble' ? 1 : p.key === 'miss' ? 2 : 0;
      const cycle = !key && p.key !== 'bear';
      const initial = cycle ? landings[demo % 3] : key === 1 ? 'bubble' : key === 2 ? 'miss' : 'bear';
      presses.set(p.id, { aim: initial, initial, key, push: 0, demo: cycle });
      if (p.key === 'bear') bear.squash(.72);
    },
    move(p) { aim(p); },
    up(p, cancelled) {
      const play = aim(p);
      presses.delete(p.id);
      if (!play || cancelled) return;
      turns++;
      if (play.demo && play.aim === play.initial) demo++;
      dip[play.key] = 1;
      launch(play.aim);
    },
    tick(t, dt) {
      if (still !== reducedMotion()) {
        still = !still;
        stopBurst?.();
        queued = undefined;
        progress = 1.4;
        track.run(ball, from, targets[outcome], 0);
      }
      if (still) t = 0;
      const last = progress;
      if (!still) progress = Math.min(1.4, progress + dt * .51);

      let aiming: Landing | undefined;
      for (const press of presses.values()) {
        press.push += dt;
        if (press.push > .14 || press.aim !== press.initial) aiming = press.aim;
        dip[press.key] = 1;
      }
      for (let i = 0; i < keys.length; i++) {
        const k = still ? (dip[i] === 1 ? 1 : 0) : clamp(dip[i] * 1.29);
        keys[i].position.y = (i ? .233 : .18) - k * .161;
        dip[i] = Math.max(0, dip[i] - dt * 2.1);
      }
      if (pet) {
        // A pat still fires the same launcher. Watch the marble leave,
        // duck at the last bounce and spring up to see where it landed.
        const press = clamp((.18 - keys[0].position.y) / .161);
        const look = still ? 0 : arc(clamp(progress));
        const duck = still ? 0 : arc(clamp((progress - .81) * 5.25));
        const lift = still ? 0 : arc(clamp((progress - 1) * 3.1));
        const crouch = Math.max(press, duck);
        pet.group.position.y = .696 - .19 * crouch + .326 * lift;
        pet.group.scale.set(.331 + .027 * crouch, .331 - .126 * crouch, .331);
        pet.group.rotation.set(-.41 - .284 * look, .61 * Math.sin((progress - .49) * pi) * look + .38 * lift,
          .046 * Math.sin(t * 2.72) + .15 * lift);
        pet.hands.position.y = .078 + .174 * lift;
        pet.eyes.scale.y = 1 - .87 * crouch;
        pet.ears[0].rotation.z = .32 + .73 * crouch - .28 * lift;
        pet.ears[1].rotation.z = -pet.ears[0].rotation.z;
      }
      trails.forEach((trail, i) => { trail.visible = landings[i] === aiming; });
      const preload = presses.size ? 1 : 0;
      const recoil = still ? 0 : arc(clamp(progress / .229));
      pressure.rotation.z = 1.068 - 2.49 * (preload || arc(clamp(progress * 2.16)));
      barrel.position.y = 2.33 - .211 * preload - .361 * recoil;
      barrel.rotation.z = -.28 + .146 * preload - .21 * recoil;
      if (aiming) barrel.rotation.z += aiming === 'miss' ? .094 : aiming === 'bubble' ? -.127 : 0;

      const end = targets[outcome];
      if (!still && last < 1 && progress >= 1) {
        if (outcome === 'bear') bear.squash(1.12);
        audio.chime(outcome === 'bear' ? 'bonk' : outcome === 'miss' ? 'whoosh' : 'hug');
        stopBurst?.();
        stopBurst = confetti(root, end, { stars: true, n: 26, power: 2.5 });
      }
      seated(muzzle, t);
      reserve.visible = !!queued;
      if (queued) {
        reserve.position.copy(muzzle);
        reserveTime += dt;
        reserve.scale.setScalar(.336 * (.77 + .23 * clamp(reserveTime * 6) + .31 * arc(clamp(reserveTime * 4))));
      }
      ball.scale.setScalar(.336);
      if (progress <= 1) {
        if (!still) track.run(ball, from, end, progress);
      } else if (queued) {
        ball.position.copy(end);
        ball.scale.multiplyScalar(1 - clamp((progress - 1) / .136));
        if (progress >= 1.138) {
          reserve.visible = false;
          ball.scale.setScalar(.336);
          launch(queued);
        }
      } else if (progress < 1.367) {
        const k = clamp((progress - 1) * 2.73);
        if (last <= 1.2 && progress > 1.2) track.run(ball, from, end, 0);
        ball.position.lerpVectors(end, muzzle, k);
        ball.position.y += 1.65 * arc(k);
      } else {
        ball.position.copy(muzzle);
      }
      const watch = arc(clamp(progress));
      const dodge = outcome === 'miss' ? arc(clamp((progress - .72) * 2)) : 0;
      const hop = still ? 0 : arc(clamp((progress - 1) * 3.7));
      bear.tick(t, dt);
      bear.root.rotation.z = -.244 * dodge;
      bear.root.position.y = home.y + .588 * hop;
      rig.head.rotation.y -= .194 * watch;
      rig.head.rotation.x += watch * (home.y + 2.7 - ball.position.y) * .237 - dodge * .221;
      rig.left.rotation.z = -.6 - .747 * watch - 1.06 * hop - .64 * preload;
      rig.crown.rotation.z += .198 * hop;
      rig.crown.position.y = .364 + hop * .067;
      guard.visible = aiming === 'bubble' || outcome === 'bubble' && progress > .64 && progress < 1.18;
      guard.scale.setScalar(1 + (still ? 0 : .06 * hop));
    },
    dispose() { off(); stopBurst?.(); wood.map?.dispose(); bear.dispose(); },
  };
}
