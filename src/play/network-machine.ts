import * as THREE from 'three';
import { live } from '../chain/live';
import { audio } from '../core/audio';
import { P, confetti, geo, part, plastic, reducedMotion } from '../world/kit';
import { cord, sheet } from '../world/craft';
import { makeToy } from '../world/toys';
import { arc, at, bead, box, button, clamp, disc, face, orb, pi, ring, star, V } from './network-kit';
import { listen } from './network-pulse';
import { dominoes } from './network-track';
import { dial, detail, maple, screw } from './network-finish';
import type { Activity, PlayContext, Touch } from './types';

function elephant(parent: THREE.Group) {
  const root = at(parent, 2.92, .056, .18, 'sneeze');
  root.rotation.y = -.41;
  const blue = 0x80a7fe;
  const head = at(root, 0, 1.48, .1);
  const ears = [-1, 1].map(s => {
    const ear = at(head, .69 * s, 0, -.16);
    detail(ear, 'elephant-ear' + s, p => {
      orb(p, 0x618cea, .155 * s, .047, 0, .568, .743, .267);
      orb(p, P.pink, .179 * s, .047, .125, .412, .541, .188);
      for (let i = 0; i < 13; i++) {
        const a = (i - 6) * .231;
        bead(p, 0xa2deff, s * (.163 + .449 * Math.cos(a)), .047 + .586 * Math.sin(a), .149, .024);
      }
    }).castShadow = true;
    return ear;
  });
  const eyes = at(head, 0, .04, .733);
  face(eyes, 0, 0, .92, false);
  const trunk = at(head, -.05, -.172, .656);
  detail(trunk, 'elephant-trunk', p => {
    orb(p, blue, -.13, -.196, .194, .231, .435, .251).rotation.z = -.54;
    orb(p, blue, -.54, -.398, .343, .433, .192, .19).rotation.z = -.198;
    const tip = at(p, -.887, -.267, .34);
    tip.rotation.z = 1.1;
    disc(tip, 0x6793fd, 0, 0, 0, .285, .198, .177);
    disc(tip, P.ink, 0, .1, 0, .158, .021);
    for (let j = 0; j < 3; j++)
      disc(tip, 0x5c7fcf, 0, -.221 - j * .111, 0, .197, .027);
  }).castShadow = true;
  detail(head, 'machine-head', p => {
    orb(p, blue, 0, 0, 0, .891, .84, .78);
    const hat = at(p, .473, .661);
    hat.rotation.z = -.453;
    disc(hat, P.red, 0, .12, 0, .175, .36, .332);
    orb(hat, P.sun, 0, .35, 0, .122);
    disc(hat, P.cream, 0, .066, 0, .286, .072, .318);
    for (const s of [-1, 1]) {
      orb(p, 0x365fbd, s * .342, .311, .668, .131, .036, .041).rotation.z = -s * .073;
      orb(p, P.cream, .441 * s, -.357, .646, .082, .187, .088).rotation.z = .36 * s;
    }
  }).castShadow = true;
  detail(root, 'machine-root', p => {
    orb(p, blue, 0, .83, -.18, .79, .81, .7);
    for (const s of [-1, 1]) {
      orb(p, P.red, .223 * s, .75, .569, .232, .144, .112).rotation.z = s * .171;
      orb(p, blue, .39 * s, .3, .23, .319, .356, .34);
      orb(p, 0xffcadd, .39 * s, .17, .492, .196, .128, .078);
    }
    orb(p, P.sun, 0, .75, .639, .139);
  }).castShadow = true;
  return (t: number, sneeze: number, held: boolean) => {
    const breath = arc(clamp(sneeze / .71)), blow = arc(clamp((sneeze - .68) / .51));
    const flop = breath - 1.2 * blow;
    eyes.scale.y = 1 - .84 * Math.max(blow, clamp(1 - Math.abs(t % 4.29 - 2.11) * 9));
    head.rotation.z = Math.sin(t * 1.7) * .054 - flop * .244;
    head.scale.setScalar(1 + breath * .155 - (held ? .127 : 0));
    trunk.rotation.z = -breath * .93 + .081 * Math.sin(t * 2.6);
    ears.forEach((ear, i) => { ear.rotation.y = (i ? 1 : -1) * (.22 + .97 * blow); });
    root.position.y = .056 + blow * .42;
  };
}

function chicken(parent: THREE.Group) {
  const root = at(parent, .53, .16, 1.66, 'chicken');
  const body = at(root);
  const yellow = 0xffc825;
  const wings = [-1, 1].map(s => {
    const wing = at(body, .337 * s, .611, -.02);
    orb(wing, 0xf19a0e, 0, -.14, 0, .109, .261, .209);
    return wing;
  });
  detail(root, 'machine-feet', p => {
    for (const s of [-1, 1]) {
      orb(p, P.peach, .16 * s, .062, .058, .14, .091, .236);
      disc(p, P.peach, .16 * s, .165, 0, .069, .26);
    }
  });
  const head = at(body, 0, 1.416);
  detail(body, 'squeaky-chicken', p => {
    orb(p, yellow, 0, .549, 0, .391, .47, .389);
    disc(p, yellow, 0, 1.038, 0, .126, .66, .181);
    disc(p, P.red, 0, 1.053, 0, .171, .093, .181);
    orb(p, 0xff5d21, 0, .902, .195, .082, .155, .088);
    const face = at(p, 0, 1.416);
    orb(face, yellow, 0, 0, 0, .317, .301, .301);
    for (const s of [-1, 1]) {
      orb(face, P.white, .163 * s, .067, .242, .143);
      orb(face, P.ink, .149 * s, .062, .374, .059);
      bead(face, P.white, .149 * s - .021, .085, .431, .014);
      orb(face, P.red, .09 * s, .288, 0, .089, .137, .106);
    }
    orb(face, P.red, -.012, .33, .05, .089, .148, .106);
  }).castShadow = true;
  const beak = orb(head, P.peach, 0, -.098, .302, .139, .103, .135);
  const mouth = orb(head, P.ink, 0, -.098, .432, .088, .063, .025);
  return (t: number, elapsed: number, held: boolean) => {
    const fly = clamp(elapsed / 1.98);
    const k = arc(fly);
    const yell = arc(clamp(elapsed / .7));
    body.scale.y = 1 + .38 * yell + .021 * Math.sin(4 * t) - (held ? .259 : 0);
    root.position.set(.53 - k * 3.25, .045 + k * 3.44, 1.226 + k * .814);
    root.rotation.y = -.2 + .27 * Math.sin(t * 2.1);
    root.rotation.z = 2 * pi * fly;
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (.18 + k * (1 + .52 * Math.sin(t * 22))); });
    beak.scale.y = .103 + .112 * yell;
    mouth.scale.y = .063 + .104 * yell;
  };
}

/** Mounted on the front of the drum. The five little lamps are a playable
 * timeline, lit from left to right as each cause turns into the next effect. */
const fascia = 3.483;
function controls(parent: THREE.Group) {
  const panel = at(parent, 0, 0, fascia);
  const shell = at(panel, 0, 0, 0, 'panel');
  const handle = new THREE.MeshBasicMaterial({ visible: false });
  const angle = .793, end = fascia * Math.sin(angle);
  const depth = (x: number) => Math.sqrt(fascia * fascia - x * x) - fascia;
  detail(shell, 'station-desk', p => {
    // A shallow arc leaves the engine's wheels and the bird's toes in view.
    const layers = [[0x054d87, .651, .104], [0xffc212, .674, .185], [0x116dc6, .653, .293]];
    let y = 0;
    for (const [color, r, h] of layers) {
      for (const s of [-1, 1]) disc(p, color, s * end, (y + h) * .5, depth(end), r, h - y);
      const band = (lo: number, hi: number, start: number, finish: number) => sheet(color, 30, 1, (u, v) => {
        const a = angle * (u * 2 - 1), d = fascia + lo + (hi - lo) * v;
        return [d * Math.sin(a), start + (finish - start) * v, d * Math.cos(a) - fascia];
      });
      p.add(band(r, r, y, h), band(-r, -r, h, y), band(r, -r, h, h));
      y = h;
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * .672;
      disc(p, P.cream, x, .331, depth(x), .305, .141, .327);
      disc(p, P.ink, x, .399, depth(x), .277, .049);
      bead(p, P.cream, x, .178, depth(x) + .674, .038);
    }
  });
  const lamps = [0xff2449, 0x18c577, 0x2778ff, 0xa86fff, P.sun].map((color, i) => {
    const x = (i - 2) * .672;
    const slot = at(panel, x, .451, depth(x), 'lamp' + i);
    const lens = orb(slot, color, 0, 0, 0, .265, .212, .265);
    // A small finger can brush the rim or the space just below a lamp.
    slot.add(part(geo.ball(8), handle, 0, -.073, -.1, .351, .426, .466));
    const hot = plastic(color, { glow: .71 }), cold = lens.material;
    return { slot, lens, hot, cold };
  });
  const cap = button(panel, -end, .268, depth(end), 'start');
  cap.parent!.scale.setScalar(1.054);
  cap.rotation.x = .211;
  cap.parent!.add(part(geo.ball(8), handle, 0, .107, .152, .718, .451, .751));
  const zoom = at(panel, end, .636, depth(end), 'zoom');
  zoom.add(part(geo.ball(8), handle, 0, -.047, 0, .713, .736, .51));
  detail(zoom, 'machine-focus', p => {
    disc(p, P.ink, 0, -.338, 0, .657, .142);
    ring(p, P.cream, 0, 0, 0, .469, .135);
    orb(p, 0x0966cb, 0, 0, 0, .447, .447, .164);
    box(p, P.white, 0, 0, .167, .478, .098, .047, .023);
    orb(p, 0x9ceaff, -.171, .233, .121, .087, .043, .02).rotation.z = .56;
  });
  const plus = box(zoom, P.white, 0, 0, .169, .098, .478, .047, .023);
  return { panel, cap, zoom, lamps, plus };
}

/** The shared clock winds the whole machine even if nobody is watching.
 * Each station has its own timer. A new marble, lever pull or world event
 * can join the chain without taking away the train or interrupting a sneeze. */
export function machine(ctx: PlayContext): Activity {
  const stage = at(ctx.root);
  ctx.sky(0x8bd9ef);
  let still = reducedMotion();
  const track = at(stage, 0, 0, -.54, 'marble');
  const wood = maple();
  detail(track, 'machine-posts', g => {
    for (const s of [-1, 1]) {
      const p = at(g, s * 3.23, 0, -.31);
      disc(p, 0x2084aa, 0, 2.1, 0, .162, 4.2);
      disc(p, P.ink, 0, .18, 0, .361, .36, .483);
      disc(p, P.sun, 0, 1.8, 0, .212, .187);
      disc(p, P.red, 0, 4.11, 0, .238, .21);
      orb(p, P.sun, 0, 4.43, 0, .315);
      for (let i = 0; i < 7; i++) disc(p, P.cream, 0, .413 + i * .535, 0, .17, .131);
      for (const y of [.35, 2.713, 3.82]) disc(p, P.red, 0, y, 0, .183, .065);
    }
  }).castShadow = true;
  const meter = dial(track, -3.23, 3.476, .077, .472);
  const ramp = at(track, -.34, 4.306, 0);
  ramp.rotation.z = -.147;
  const slope = box(ramp, P.red, 0, 0, 0, 6.38, .229, .655);
  slope.material = wood; slope.castShadow = false;
  detail(ramp, 'machine-ramp', p => {
    for (const s of [-1, 1]) box(p, P.red, 0, .131, s * .284, 6.41, .096, .093, .034);
    for (let i = 0; i < 6; i++) {
      const x = -2.24 + i * .89;
      star(p, x, -.303, -.093, .364);
      screw(p, x, -.009, .328, .073);
    }
  });
  const funnel = at(track, -3.18, 5.3);
  detail(funnel, 'machine-funnel', p => {
    disc(p, P.peach, 0, 0, 0, .658, .685, .327);
    disc(p, 0xc44824, 0, .337, 0, .603, .022);
    ring(p, P.sun, 0, .348, 0, .635, .094).rotation.x = pi / 2;
    disc(p, P.red, 0, .194, 0, .623, .108, .57);
    disc(p, P.ink, 0, -.311, 0, .379, .087, .339);
    for (let i = -3; i <= 3; i++) {
      const a = i * .413;
      bead(p, P.cream, Math.sin(a) * .517, 0, Math.cos(a) * .517, .04);
    }
  }).castShadow = true;
  const ball = orb(track, 0xfb3477, -3.18, 5.719, 0, .347);
  const stripe = ring(track, P.cream, 0, 0, 0, .336, .036);
  const spring = at(track, 3.13, 2.778);
  const plate = at(spring, 0, .472);
  detail(plate, 'machine-plate', p => {
    disc(p, P.sun, 0, 0, 0, .57, .163);
    disc(p, P.red, 0, .082, 0, .419, .06);
  }).castShadow = true;
  detail(spring, 'machine-spring', p => {
    const points = Array.from({ length: 44 }, (_, i): [number, number, number] => {
      const a = i * pi / 7;
      return [.379 * Math.sin(a), i * .0094, .379 * Math.cos(a)];
    });
    p.add(cord(0xffefb1, .046, points, 96));
    disc(p, P.plum, 0, -.026, 0, .437, .089);
  }, 'brass');

  const table = at(stage, 0, 0, .069, 'tiles');
  detail(table, 'machine-table', p => {
    box(p, P.blue, -.012, 2.139, 0, 4.82, .199, .731);
    box(p, P.sky, -.012, 2.081, .342, 4.71, .093, .116, .036);
    for (const s of [-1, 1]) {
      const support = at(p, s * 2.72, 2.163, -.45);
      support.rotation.y = .67 * s;
      box(support, 0x068db6, 0, 0, 0, 1.452, .188, .212);
    }
  }).castShadow = true;
  const fall = dominoes(table, 1.85, 2.234, 9, -.445);
  const lever = at(table, -2.484, 2.149, 0, 'lever');
  detail(lever, 'machine-lever', p => {
    box(p, P.ink, 0, .353, 0, .149, .864, .194);
    orb(p, P.red, 0, .773, 0, .305);
    orb(p, P.sun, 0, 0, .22, .211);
    screw(p, 0, 0, .419, .12);
    star(p, 0, .777, .302, .315, P.cream);
  });
  const plunger = at(table, -2.614, 1.919, 0, 'lever');
  detail(plunger, 'engine-starter', p => {
    disc(p, P.ink, 0, .084, 0, .075, .239);
    disc(p, P.sun, 0, -.026, 0, .147, .098);
    disc(p, P.red, 0, -.087, 0, .124, .037);
  });
  const rails = at(stage, 0, 0, .081, 'train');
  const sleepers = box(rails, P.ink, -1.08, .084, 0, 5.715, .162, .867);
  sleepers.material = wood; sleepers.castShadow = false;
  detail(rails, 'machine-rails', p => {
    for (const s of [-1, 1]) box(p, P.cream, -1.08, .175, .339 * s, 5.793, .079, .117, .024);
    for (let i = 0; i < 12; i++) {
      const x = -3.68 + i * .47;
      box(p, P.ink, x, .099, 0, .151, .119, 1.024, .019);
      screw(p, x, .096, .512, .047);
    }
  });
  const train = makeToy(8);
  train.root.scale.setScalar(1.589);
  train.root.rotation.y = 1.31;
  rails.add(train.root);
  const sneeze = elephant(stage), fly = chicken(stage);
  const gusts = [0, 1, 2].map(() => ring(stage, P.white, 0, 0, 0, .373, .046));
  const { panel, cap, zoom, plus, lamps } = controls(ctx.root);
  const zoomZ = zoom.position.z;

  const cycle = 12.8;
  const lengths = [3.07, 1.98, 2.54, .82, 2.26];
  const now = () => live.state === 'live' && live.height ? live.now() : Date.now() / 1000;
  let clock = now(), wall = performance.now();
  const age = lengths.map(() => 99);
  function join() {
    let elapsed = clock % cycle;
    for (let i = 0; i < lengths.length; i++) {
      age[i] = elapsed < 0 || still ? 99 : elapsed;
      elapsed -= lengths[i];
    }
  }
  join();
  let zoomed = false, focus = Math.max(0, age.findIndex((value, i) => value < lengths[i]));
  let punch = 0, cool = 0, step = 0, turns = 0, click = 0;
  const presses = new Map<number, {
    station: number; start: number; active: boolean; scrub: boolean; lamp: number; button: boolean;
  }>();
  const dragging = lengths.map(() => false);
  const atBurst = new V(1.33, 1.829, 1.4);
  let stopBurst: (() => boolean) | undefined, burstAge = 1;

  function fire(i: number, manual = false) {
    if (dragging[i] || !manual && age[i] < lengths[i]) return;
    age[i] = 0;
    // In reduced motion, each push advances one still pose with its sound.
    if (still) {
      age.fill(99);
      age[i] = [1.51, 1.92, 2.46, .386, .085][i];
      step = (i + 1) % lengths.length;
    }
    if (i === 0) { punch = 1; audio.chime('pop'); }
    if (i === 1) audio.material('rattle',manual ? .74 : .41);
    if (i === 2) { train.squash(.55); ctx.sound('train'); }
    if (i === 3) ctx.sound('sneeze');
    if (i === 4) {
      audio.chime('squeak');
      if (!still && burstAge > .45) {
        stopBurst?.();
        stopBurst = confetti(stage, atBurst, { n: 23, power: 2.74, stars: true });
        burstAge = 0;
      }
    }
    focus = i;
  }
  const off = listen(kind => {
    if (still || presses.size || cool > 0 || ctx.paused?.()) return;
    if (kind === 'tick') {
      if (age[0] > 6.4 && clock % cycle < 9) fire(0);
      return;
    }
    fire(({ dig: 0, build: 1, move: 2, battle: 3 })[kind]);
    cool = .62;
  });
  const focusAt = new V(), pan = new V();
  const trigger: Record<string, number> = { marble: 0, tiles: 1, lever: 2, train: 2, sneeze: 3, chicken: 4 };
  const localX = (p: Touch) => (p.x - stage.position.x) / stage.scale.x;
  const lampAt = (p: Touch) => Math.round(clamp(.5 + p.x / (3.172 + (stage.scale.x - 1) * .754)) * 4);
  function station(p: Touch) {
    if (p.key === 'zoom') return -1;
    if (p.key.startsWith('lamp')) return Number(p.key.slice(-1));
    if (p.key === 'panel' && Math.abs(p.x) < 2.096) return lampAt(p);
    if (p.key === 'panel' && p.x > 0) return -1;
    if (p.key === 'start' || p.key === 'panel') return still ? step : 0;
    if (p.key in trigger) return trigger[p.key];
    // In the gaps next to a handle or animal, lend the finger to its neighbour.
    const x = localX(p), y = (p.y - stage.position.y) / stage.scale.y;
    if (y > 3.36 || y < .09) return still ? step : 0;
    if (x > 2.07) return 3;
    if (y > 1.89) return 1;
    return x < 0 ? 2 : 4;
  }
  const hand = (item: THREE.Object3D, y = 0) => item.localToWorld(new V(0, y, 0));
  const pressed = lengths.map(() => false);
  return {
    receive() {
      // The five lamps are the same five stops the child's finger plays.
      // A passenger runs down them like a row of piano keys.
      return {
        action:'bounce', beats:lamps.length, size:.786, returnToPocket:true, returnDelay:.41,
        to(out,i) { lamps[i].slot.localToWorld(out.set(0,.51,.078)); },
        onLand(i) { fire(i,true); },
      };
    },
    targets: () => [panel, stage],
    hint() {
      if (turns % 4 === 0) return [hand(cap, .31)];
      if (turns % 4 === 1) return [hand(lamps[0].slot), hand(lamps[4].slot)];
      if (turns % 4 === 2) return [hand(zoom)];
      // When the train is behind the chicken, start on the exposed rail.
      const engine = hand(train.root, .425);
      const x = train.root.position.x;
      const start = Math.abs(engine.x) > 4.14 || Math.abs(x - .53) < .48
        ? rails.localToWorld(new V(-1.36, .191, 0)) : engine;
      const end = start === engine && x > -.83 ? -2.49 : 1.22;
      return [start, rails.localToWorld(new V(end, .776, 0))];
    },
    down(p) {
      const i = station(p);
      const lamp = p.key.startsWith('lamp') || p.key === 'panel' && Math.abs(p.x) < 2.096;
      const button = p.key === 'start' || p.key === 'panel' && !lamp && i !== -1;
      const scrub = i >= 0 && i < 3 && !lamp && !button;
      presses.set(p.id, { station: i, start: age[i], active: false, scrub, lamp: lamp ? i : -1, button });
      if (lamp) fire(i, true);
      else if (i === 2 && !button) train.squash(.47);
    },
    move(p) {
      const state = presses.get(p.id);
      if (!state) return;
      if (state.lamp !== -1) {
        // Fast swipes can jump across several little lamps in one event.
        const next = lampAt(p);
        for (let n = Math.abs(state.lamp - next); n > 0; n--) {
          state.lamp += Math.sign(next - state.lamp);
          state.station = state.lamp;
          fire(state.station, true);
        }
        return;
      }
      const i = state.station;
      if (!state.scrub || !state.active && (dragging[i] || Math.abs(p.dx) < .211)) return;
      if (!state.active) {
        state.active = dragging[i] = true;
        focus = i;
        if (i === 2) ctx.sound('train');
        else audio.material(i ? 'rattle' : 'wood');
      }
      const x = localX(p);
      // Invert the actual acceleration curves, so the train and ball stay
      // under the finger, then run forward from the point of release.
      if (i === 0) age[0] = .492 + 1.678 * clamp((x + 3.184) / 5.71) ** (1 / 1.45);
      if (i === 1) age[1] = 1.979 * clamp((1.85 - x) / 3.56);
      if (i === 2) age[2] = 2.539 * Math.sqrt(clamp((x + 3.04) / 4.26));
    },
    up(p, cancelled) {
      const state = presses.get(p.id);
      if (!state) return;
      presses.delete(p.id);
      const i = state.station;
      if (state.active) {
        dragging[i] = false;
        if (cancelled) age[i] = state.start;
      }
      if (cancelled) return;
      turns++;
      if (i === -1) {
        zoomed = !zoomed;
        plus.visible = !zoomed;
        click = 1;
        audio.material('glass',.52);
      } else if (!state.active && state.lamp === -1) fire(i, true);
    },
    tick(t, dt) {
      if (still !== reducedMotion()) {
        still = !still;
        if (still) { age.fill(99); stopBurst?.(); }
        else join();
      }
      if (still) t = 0;
      cool -= dt;
      burstAge += dt;
      const previous = clock, lastFrame = wall;
      clock = now(); wall = performance.now();
      // Rejoin at the right station after a hidden tab or open toy drawer.
      if (wall - lastFrame > 1000 && !still && !presses.size) join();
      else if (!still && Math.floor(clock / cycle) > Math.floor(previous / cycle)) fire(0);
      for (let i = 0; !still && i < lengths.length; i++) {
        if (dragging[i]) continue;
        const prev = age[i];
        age[i] += dt;
        if (i === 0 && prev < 2.47 && age[i] >= 2.47) audio.chime('boing');
        if (i + 1 < lengths.length && prev < lengths[i] && age[i] >= lengths[i]) fire(i + 1);
      }

      let buttonDown = false, zoomDown = false;
      pressed.fill(false);
      for (const p of presses.values()) {
        if (p.button) buttonDown = true;
        if (p.station === -1) zoomDown = true;
        else pressed[p.station] = true;
      }
      const a = age[0], b = age[1], c = age[2];
      const drop = clamp(a / .492), pop = still ? 0 : arc(drop);
      const roll = clamp((a - .492) / 1.678) ** 1.45;
      funnel.scale.setScalar(1 + .117 * pop);
      funnel.rotation.z = pop * .18;
      const pump = buttonDown ? 1 : pop;
      meter.rotation.z = 1.499 - 3.09 * (roll - clamp((a - 2.389) / .759)) - 1.92 * pump;
      const hop = clamp((a - 2.17) / .3), bounce = clamp((a - 2.47) / .6);
      const compression = arc(clamp((a - 2.43) / .206));
      ball.position.set(-3.184 + roll * 5.71 + .603 * hop - 1.27 * bounce,
        5.77 + .394 * pop - .587 * drop * drop - .846 * roll - .628 * hop * hop
        - .43 * bounce + .662 * arc(bounce) - .13 * compression, .604 * bounce);
      const ready = clamp((a - 3.391) / .562);
      const size = 1 - clamp((a - 3.07) / .32) + ready;
      if (a > 3.391) ball.position.set(-3.184, 5.77, 0);
      ball.scale.setScalar(.347 * size);
      stripe.position.copy(ball.position);
      stripe.scale.setScalar(size);
      stripe.rotation.set(0, pi / 2, -roll * 12.4, 'ZXY');
      spring.scale.y = 1 - .413 * compression;
      const tiles = clamp(b / 1.98);
      fall(tiles - clamp((b - 3.07) / .91));
      lever.rotation.z = -.19 + arc(clamp((b - 1.664) / .75)) * .904 + (pressed[2] ? .211 : 0);
      plunger.position.y = 1.919 - .111 * (pressed[2] ? 1 : arc(clamp((b - 1.798) / .36)));

      punch = Math.max(0, punch - 2.31 * dt);
      click = Math.max(0, click - 3.54 * dt);
      cap.position.y = .18 - .162 * (buttonDown ? 1 : still ? 0 : arc(punch));
      zoom.position.z = zoomZ - .133 * (zoomDown ? 1 : still ? 0 : arc(click));
      lamps.forEach(({ slot, lens, hot, cold }, i) => {
        const lit = age[i] < lengths[i] || pressed[i];
        lens.material = lit ? hot : cold;
        slot.position.y = pressed[i] ? .369 : lit ? .515 : .439;
        slot.scale.setScalar(lit ? 1.106 : 1);
      });
      const drive = clamp(c / 2.54), back = clamp((c - 3.65) / 1.903);
      const distance = 4.26 * (drive * drive - back * (2 - back));
      train.root.position.set(-3.04 + distance, .229, 0);
      train.tick(still ? 0 : distance / (2.8 * .144 * 1.589), dt);
      sneeze(t, age[3], pressed[3]);
      fly(t, age[4], pressed[4]);
      gusts.forEach((ring, i) => {
        const gust = clamp((age[3] - .682 - i * .117) / .58);
        ring.visible = gust > 0 && gust < 1;
        ring.position.set(1.84 - gust * 1.46, 1.376 + .65 * gust, 1.287 + gust * .41);
        ring.rotation.y = 1.18;
        ring.rotation.x = .71;
        ring.scale.setScalar(arc(gust));
      });
      if (zoomed && !still) {
        if (focus === 0) focusAt.copy(ball.position);
        else if (focus === 1) focusAt.set(1.87 - tiles * 3.62, 2.58, 0);
        else if (focus === 2) focusAt.set(train.root.position.x, 1.18, 0);
        else if (focus === 3) focusAt.set(2.57, 1.62, 0);
        else focusAt.set(.53 - arc(clamp(age[4] / 1.98)) * 3.25, 2.4, 0);
      } else focusAt.set(0, 2.55, 0);
      // The closest view keeps the marble's highest bounce and the whole
      // row of controls inside a short landscape phone at the same time.
      const scale = zoomed ? 1.251 : 1;
      const smooth = still ? 1 : 1 - Math.exp(-5 * dt);
      if (!presses.size) {
        stage.scale.setScalar(stage.scale.x + (scale - stage.scale.x) * smooth);
        const y = zoomed ? -.841 - focusAt.y * .031 : 0;
        pan.set(-focusAt.x * .328, y, 0);
        stage.position.lerp(pan, smooth);
      }
      // Keep the controls within reach on the enlarged drum. They follow
      // the floor vertically, staying clear of the elephant and engine.
      ctx.drum.scale.copy(stage.scale);
      ctx.drum.position.copy(stage.position);
      panel.position.y = stage.position.y;
      panel.position.z = fascia + 1.731 * (stage.scale.x - 1);
    },
    dispose() { off(); stopBurst?.(); wood.map?.dispose(); train.dispose(); },
  };
}
