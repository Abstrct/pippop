import type * as THREE from 'three';
import { live } from '../chain/live';
import { audio } from '../core/audio';
import { P, confetti, glass, reducedMotion } from '../world/kit';
import { makeToy } from '../world/toys';
import { arc, at, box, button, clamp, disc, face, orb, pi, ring, star, V } from './network-kit';
import { listen } from './network-pulse';
import { dominoes } from './network-track';
import { dial, detail, maple, screw } from './network-finish';
import type { Activity, PlayContext } from './types';

function elephant(parent: THREE.Group) {
  const root = at(parent, 2.92, .12, .18, 'sneeze');
  root.rotation.y = -.41;
  const blue = 0x80a7fe;
  orb(root, blue, 0, .83, -.18, .79, .81, .7);
  const head = at(root, 0, 1.48, .1);
  const ears = [-1, 1].map(s => {
    orb(root, blue, .39 * s, .3, .23, .319, .356, .34);
    orb(root, 0xffcadd, .39 * s, .17, .492, .196, .128, .078);
    const ear = at(head, .69 * s, 0, -.16);
    orb(ear, 0x618cea, .155 * s, .047, 0, .568, .743, .267);
    orb(ear, P.pink, .179 * s, .047, .125, .412, .541, .188);
    return ear;
  });
  orb(head, blue, 0, 0, 0, .891, .84, .78);
  face(head, .04, .733, .92, false);
  const trunk = at(head, -.05, -.172, .656);
  orb(trunk, blue, -.13, -.196, .194, .231, .435, .251).rotation.z = -.54;
  orb(trunk, blue, -.54, -.398, .343, .433, .192, .19).rotation.z = -.198;
  const tip = at(trunk, -.887, -.267, .34);
  tip.rotation.z = 1.1;
  disc(tip, 0x6793fd, 0, 0, 0, .285, .198, .177);
  disc(tip, P.ink, 0, .1, 0, .158, .021);
  const hat = at(head, .093, .767);
  hat.rotation.z = -.175;
  disc(hat, P.red, 0, .12, 0, .175, .36, .332);
  orb(hat, P.sun, 0, .35, 0, .122);
  detail(head, 'machine-head', p => {
    for (const s of [-1, 1]) {
      orb(p,0x365fbd,s*.342,.311,.668,.131,.036,.041).rotation.z = -s*.29;
      orb(p,P.cream,.441*s,-.357,.646,.082,.187,.088).rotation.z = .36*s;
    }
  });
  disc(hat,P.cream,0,.066,0,.286,.072,.318);
  detail(root, 'machine-root', p => {
    for (const s of [-1,1]) orb(p, P.red, .223*s,.75,.569,.232,.144,.112).rotation.z = s*.171;
    orb(p,P.sun,0,.75,.611,.139);
  });
  return (t: number, sneeze: number) => {
    const breath = arc(clamp(sneeze / .71)), blow = arc(clamp((sneeze - .68) / .51));
    const flop = breath - 1.2 * blow;
    head.rotation.z = Math.sin(t * 1.7) * .054 - flop * .244;
    head.scale.setScalar(1 + breath * .155);
    trunk.rotation.z = -breath * .93 + .081 * Math.sin(t * 2.6);
    ears.forEach((ear, i) => { ear.rotation.y = (i ? 1 : -1) * (.22 + .97 * blow); });
    root.position.y = .12 + blow * .42;
  };
}

function chicken(parent: THREE.Group) {
  const root = at(parent, .53, .16, 1.66, 'chicken');
  const body = at(root);
  const yellow = 0xffc825;
  orb(body, yellow, 0, .549, 0, .391, .47, .389);
  const wings = [-1, 1].map(s => {
    orb(root, P.peach, .16 * s, .062, .058, .14, .091, .236);
    disc(root, P.peach, .16 * s, .165, 0, .069, .26);
    const wing = at(body, .337 * s, .611, -.02);
    orb(wing, 0xf19a0e, 0, -.14, 0, .109, .261, .209);
    return wing;
  });
  disc(body, yellow, 0, 1.038, 0, .126, .66, .181);
  disc(body,P.red,0,1.053,0,.171,.093,.181);
  orb(body,0xff5d21,0,.902,.195,.082,.155,.088);
  const head = at(body, 0, 1.416);
  orb(head, yellow, 0, 0, 0, .317, .301, .301);
  for (const s of [-1, 1]) {
    orb(head, P.white, .163 * s, .067, .242, .143);
    orb(head, P.ink, .149 * s, .062, .374, .059);
    orb(head, P.red, .09 * s, .288, 0, .089, .137, .106);
  }
  orb(head, P.red, -.012, .33, .05, .089, .148, .106);
  const beak = orb(head, P.peach, 0, -.098, .302, .139, .103, .135);
  const mouth = orb(head, P.ink, 0, -.098, .432, .088, .063, .025);
  return (t: number, elapsed: number) => {
    const fly = clamp(elapsed / 1.98);
    const k = arc(fly);
    const yell = arc(clamp(elapsed / .7));
    body.scale.y = 1 + .38 * yell + .021 * Math.sin(4 * t);
    root.position.set(.53 - k * 3.25, .16 + k * 3.44, 1.66 + k * .38);
    root.rotation.y = -.2 + .27 * Math.sin(t * 2.1);
    root.rotation.z = 2 * pi * fly;
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (.18 + k * (1 + .52 * Math.sin(t * 22))); });
    beak.scale.y = .103 + .112 * yell;
    mouth.scale.y = .063 + .104 * yell;
  };
}

/** The shared clock winds the whole machine even if nobody is watching.
 * Each station has its own timer. A new marble, lever pull or world event
 * can join the chain without taking away the train or interrupting a sneeze. */
export function machine(ctx: PlayContext): Activity {
  const stage = at(ctx.root);
  ctx.sky(0x8bd9ef);
  const still = reducedMotion();
  const track = at(stage, 0, 0, -.54, 'marble');
  const wood = maple();
  for (const s of [-1, 1]) {
    const post = at(track, s * 3.23, 0, -.31);
    disc(post, 0x2084aa, 0, 2.1, 0, .162, 4.2);
    disc(post, P.ink, 0, .18, 0, .361, .36, .483);
    disc(post, P.sun, 0, 1.8, 0, .212, .187);
    disc(post, P.red, 0, 4.11, 0, .238, .21);
    orb(post, P.sun, 0, 4.43, 0, .315);
    detail(post, 'machine-post', p => {
      for (let i=0; i<7; i++) disc(p,P.cream,0,.413+i*.535,0,.17,.131);
      for (const y of [.35,2.713,3.82]) disc(p,P.red,0,y,0,.183,.065);
    });
  }
  const meter = dial(track, -3.23, 3.476, .077, .472);
  const ramp = at(track, -.34, 4.306, 0);
  ramp.rotation.z = -.147;
  box(ramp, P.red, 0, 0, 0, 6.38, .229, .655).material = wood;
  for (const s of [-1, 1]) box(ramp, P.red, 0, .131, s * .284, 6.41, .096, .093, .034);
  detail(ramp, 'machine-ramp', p => {
    for (let i = 0; i < 6; i++) {
      const x = -2.24 + i * .89;
      star(p,x,-.303,-.093,.364);
      screw(p,x,-.009,.328,.073);
    }
  });
  const funnel = at(track, -3.18, 5.3);
  disc(funnel, P.peach, 0, 0, 0, .658, .685, .327);
  disc(funnel, 0xc44824, 0, .337, 0, .603, .022);
  ring(funnel, P.sun, 0, .348, 0, .635, .094).rotation.x = pi / 2;
  disc(funnel,P.red,0,.194,0,.623,.108,.57);
  disc(funnel,P.ink,0,-.311,0,.379,.087,.339);
  const ball = orb(track, 0xfb3477, -3.18, 5.719, 0, .347);
  const stripe = ring(track, P.cream, 0, 0, 0, .336, .036);
  const spring = at(track, 3.13, 3.25);
  disc(spring, P.plum, 0, -.18, 0, .482, .388, .292);
  disc(spring, P.sun, 0, 0, 0, .57, .163);
  disc(spring, P.red, 0, .082, 0, .419, .06);
  detail(spring, 'machine-spring', p => {
    for (let j=0;j<3;j++) disc(p,P.cream,0,-.117-j*.109,0,.494-j*.057,.04);
  });

  const table = at(stage, 0, 0, .069, 'tiles');
  box(table, P.blue, -.012, 2.139, 0, 4.82, .199, .731);
  box(table, P.sky, -.012, 2.081, .342, 4.71, .093, .116, .036);
  for (const s of [-1, 1]) {
    const support = at(table, s * 2.72, 2.163, -.45);
    support.rotation.y = .67 * s;
    box(support, 0x068db6, 0, 0, 0, 1.452, .188, .212);
  }
  const fall = dominoes(table, 1.85, 2.234, 9, -.445);
  const lever = at(table, -2.484, 2.149, 0, 'lever');
  box(lever, P.ink, 0, .011, 0, .149, 1.52, .194);
  orb(lever, P.red, 0, .773, 0, .305);
  orb(lever, P.sun, 0, -.67, 0, .208);
  orb(lever, P.sun, 0, 0, .22, .211);
  detail(lever, 'machine-lever', p => {
    screw(p,0,0,.419,.12);
    star(p,0,.777,.302,.315,P.cream);
  });
  const rails = at(stage, 0, 0, .081, 'train');
  box(rails, P.ink, -1.08, .084, 0, 5.715, .162, .867).material = wood;
  for (const s of [-1, 1]) box(rails, P.cream, -1.08, .175, .339 * s, 5.793, .079, .117, .024);
  detail(rails, 'machine-rails', p => {
    for(let i=0; i<12; i++) {
      const x = -3.68 + i*.47;
      box(p,P.ink,x,.099,0,.151,.119,1.024,.019);
      screw(p,x,.096,.512,.047);
    }
  });
  const train = makeToy(8);
  train.root.scale.setScalar(1.589);
  train.root.rotation.y = 1.31;
  rails.add(train.root);
  const sneeze = elephant(stage), fly = chicken(stage);
  const gusts = [0, 1, 2].map(() => ring(stage, P.white, 0, 0, 0, .373, .046));
  const buttonCap = button(ctx.root, -2.49, 0, 2.66, 'start');
  buttonCap.parent!.scale.setScalar(1.147);
  const zoom = at(ctx.root, 2.51, .55, 2.674, 'zoom');
  disc(zoom, P.ink, 0, -.449, 0, .644, .18);
  ring(zoom, P.cream, 0, 0, .06, .469, .135);
  const lens = orb(zoom, P.blue, 0, 0, .06, .44, .44, .136);
  lens.material = glass(0x2285eb, .88);
  box(zoom, P.white, 0, 0, .207, .474, .095, .061, .025);
  const plus = box(zoom, P.white, 0, 0, .21, .095, .469, .061, .025);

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
  let punch = 0, cool = 0, step = 0;
  const atBurst = new V(1.33, 1.829, 1.4);
  function fire(i: number, manual = false) {
    if (!manual && age[i] < lengths[i]) return;
    age[i] = 0;
    // In reduced motion, each push advances one still pose with its sound.
    if (still) {
      age.fill(99);
      age[i] = [1.51, 1.92, 2.46, .386, .085][i];
      step = (i + 1) % lengths.length;
    }
    if (i === 0) { punch = 1; audio.chime('pop'); }
    if (i === 1) audio.chime('shake');
    if (i === 2) { train.squash(.55); ctx.sound('train'); }
    if (i === 3) ctx.sound('sneeze');
    if (i === 4) {
      audio.chime('squeak');
      confetti(stage, atBurst, { n: 23, power: 2.74, stars: true });
    }
    focus = i;
  }
  const off = listen(kind => {
    if (still || cool > 0) return;
    if (kind === 'tick') {
      if (age[0] > 6.4 && clock % cycle < 9) fire(0);
      return;
    }
    fire(({ dig: 0, build: 1, move: 2, battle: 3 })[kind]);
    cool = .62;
  });
  const focusAt = new V(), pan = new V();
  const trigger: Record<string, number> = { tiles: 1, lever: 2, train: 2, sneeze: 3, chicken: 4 };
  return {
    hint: () => [{ x: -2.53, y: .08 }],
    tap(p) {
      if (p.key === 'zoom') {
        zoomed = !zoomed;
        plus.visible = !zoomed;
        audio.chime('boop');
      } else fire(trigger[p.key] ?? (still ? step : 0), true);
    },
    up(p, cancelled) {
      if (cancelled || Math.hypot(p.dx, p.dy) < .4) return;
      if (p.key === 'lever' || p.key === 'train') fire(2, true);
      else if (p.key === 'chicken') fire(4, true);
      else if (p.key === 'marble') fire(0, true);
    },
    tick(t, dt) {
      if (still) t = 0;
      cool -= dt;
      const previous = clock, lastFrame = wall;
      clock = now(); wall = performance.now();
      // Rejoin at the right station after a hidden tab or open toy drawer.
      if (wall - lastFrame > 1000 && !still) join();
      else if (!still && Math.floor(clock / cycle) > Math.floor(previous / cycle)) fire(0);
      for (let i = 0; !still && i < lengths.length; i++) {
        const prev = age[i];
        age[i] += dt;
        if (i === 0 && prev < 2.47 && age[i] >= 2.47) audio.chime('boing');
        if (i + 1 < lengths.length && prev < lengths[i] && age[i] >= lengths[i]) fire(i + 1);
      }
      const a = age[0], b = age[1], c = age[2];
      const drop = clamp(a / .492);
      const roll = clamp((a - .492) / 1.678) ** 1.45;
      meter.rotation.z = 1.499 - 3.09 * (roll - clamp((a - 2.389) / .759));
      const hop = clamp((a - 2.17) / .3), bounce = clamp((a - 2.47) / .6);
      ball.position.set(-3.184 + roll * 5.71 + .603 * hop - 1.27 * bounce,
        5.77 - .587 * drop - .846 * roll - .628 * hop - .43 * bounce + .662 * arc(bounce), .604 * bounce);
      const ready = clamp((a - 3.391) / .562);
      const size = 1 - clamp((a - 3.07) / .32) + ready;
      if (a > 3.391) ball.position.set(-3.184, 5.77, 0);
      ball.scale.setScalar(.347 * size);
      stripe.position.copy(ball.position);
      stripe.scale.setScalar(size);
      stripe.rotation.set(0, pi / 2, -roll * 12.4, 'ZXY');
      spring.scale.y = 1 - .453 * arc(clamp((a - 2.41) / .39));
      const tiles = clamp(b / 1.98);
      fall(tiles - clamp((b - 3.07) / .91));
      lever.rotation.z = -.19 + arc(clamp((b - 1.664) / .75)) * .904;
      punch = Math.max(0, punch - 3 * dt);
      buttonCap.position.y = .18 - .162 * arc(punch);
      const drive = clamp(c / 2.54), back = clamp((c - 3.65) / 1.903);
      train.root.position.set(-3.04 + 4.26 * (drive * drive - back * (2 - back)), .232, 0);
      train.tick(t, dt);
      sneeze(t, age[3]); fly(t, age[4]);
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
      const scale = zoomed ? 1.56 : 1;
      const smooth = still ? 1 : 1 - Math.exp(-5 * dt);
      stage.scale.setScalar(stage.scale.x + (scale - stage.scale.x) * smooth);
      pan.set(-focusAt.x * .83, Math.min(.11, 2.55 - focusAt.y * scale), 0);
      stage.position.lerp(pan, smooth);
      // Keep the floor under the enlarged machine, with both controls still
      // pinned in front of the camera where a small finger can reach them.
      ctx.drum.scale.copy(stage.scale);
      ctx.drum.position.copy(stage.position);
    },
    dispose() { off(); wood.map?.dispose(); train.dispose(); },
  };
}
