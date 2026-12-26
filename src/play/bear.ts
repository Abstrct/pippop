/* Bear's little theatre. All the props are toys in the room, including the controls.
 * Timelines live on the room's clock, so leaving can never play a late sound. */
import * as THREE from 'three';
import { audio } from '../core/audio';
import { P, blob, ease, felt, geo, heartGeo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { makeToy, type ToyCtl } from '../world/toys';
import type { Activity, PlayContext, Point, Touch } from './types';

const { sin, cos, PI, abs, max, min } = Math;
const clamp = (x: number, lo = 0, hi = 1) => max(lo, min(hi, x));
const smooth = (s: number, dt: number) => reducedMotion() ? 1 : 1 - Math.exp(-s * dt);
const pulse = (x: number) => sin(PI * clamp(x));
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pink = 0xff3971, blue = 0x1383ff, jade = 0x16dfaa, yellow = 0xffbd0a;
function group(parent: THREE.Object3D, key: string, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  if (key) g.userData.pick = key;
  return g;
}
function dot(c: number, x: number, y: number, z: number, w: number, h = w, d = w) {
  return part(geo.ball(16), plastic(c), x, y, z, w, h, d);
}
function badge(shape: 'star' | 'heart', c: number, x: number, y: number, z: number, size: number) {
  const m = part(shape === 'star' ? starGeo() : heartGeo(), plastic(c, { glow: .15 }), x, y, z, size);
  m.castShadow = false;
  return m;
}
function shade(parent: THREE.Object3D, x: number, radius: number, z = 0) {
  const s = blob(radius); s.position.set(x, .025, z); parent.add(s); return s;
}
function smile(parent: THREE.Object3D, x: number, y: number, z: number, r: number) {
  for (const side of [-1, 1]) parent.add(dot(P.ink, x + side * r * .28, y, z, r * .075, r * .105, r * .05));
  parent.add(part(geo.smile(), plastic(P.ink), x, y - .16 * r, z, r * .14).rotateZ(PI));
}

class Theatre {
  readonly ctx: PlayContext;
  readonly root: THREE.Group;
  readonly bear: ToyCtl;
  readonly rig;
  readonly lips;
  readonly toys: ToyCtl[] = [];
  readonly glints: THREE.Mesh[];
  readonly base: THREE.Mesh;
  time = 0;
  private idleTime = 0;
  private look = new THREE.Vector2();
  private target = new THREE.Vector2();
  private sparkle = 10;
  private origin = v();

  constructor(ctx: PlayContext) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.bear = this.toy(1, 'bear', 2.84);
    this.base = shade(this.root, 0, 1.66);
    this.rig = this.bear.bear!;
    this.lips = group(this.rig.head, '', 0, -.125, .418);
    this.lips.add(dot(0x67213c, 0, 0, 0, .072, .058, .017), dot(0xff7397, 0, -.026, .013, .046, .022, .006));
    this.lips.visible = false;
    // A bounded pool, even if little fingers drum as fast as they can.
    this.glints = Array.from({ length: 8 }, (_, i) => {
      const m = badge(i % 2 ? 'heart' : 'star', i % 2 ? pink : yellow, 0, 0, 0, .2);
      m.visible = false; this.root.add(m); return m;
    });
  }
  toy(type: number, key: string, size: number, x = 0, y = 0, z = 0, parent: THREE.Object3D = this.root) {
    const toy = makeToy(type, { poseable: key === 'bear' });
    toy.root.userData.pick = key; toy.root.scale.setScalar(size); toy.root.position.set(x, y, z);
    parent.add(toy.root); this.toys.push(toy); return toy;
  }
  eyes(aperture: number) {
    for (const e of this.rig.eyes) e.scale.y = e.scale.x * max(.12, aperture * 1.25);
  }
  mouth(size: number) {
    this.lips.visible = size > .08; this.rig.smile.visible = !this.lips.visible;
    this.lips.scale.set(.9 + size * .18, max(.01, size), 1);
  }
  paws(l: number, r = l) { this.rig.left.rotation.z = -l; this.rig.right.rotation.z = r; }
  aim(p: Point) {
    this.idleTime = 0;
    this.target.set(clamp((p.x - this.bear.root.position.x) / 3, -1, 1), clamp((p.y - 2.6) / 2.5, -1, 1));
  }
  burst(x: number, y: number, z = .5) {
    this.origin.set(x, y, z); this.sparkle = 0;
  }
  tick(t: number, dt: number) {
    this.time = t; this.idleTime += dt;
    const still = reducedMotion();
    if (this.idleTime > 2) this.target.set(0, 0);
    this.look.lerp(this.target, smooth(10, dt));
    for (const toy of this.toys) if (toy.root.visible) toy.tick(still ? 0 : t, dt);
    const { head, eyes } = this.rig;
    this.rig.left.rotation.z = -.6;
    head.rotation.y = head.rotation.y * .35 + this.look.x * .31;
    head.rotation.x -= this.look.y * .21;
    eyes.forEach((eye, i) => {
      eye.position.x = (i ? 1 : -1) * .15444 + this.look.x * .022;
      eye.position.y = .066 + this.look.y * .018;
    });
    if (this.sparkle < 1) {
      this.sparkle = min(1, this.sparkle + dt * 1.32);
      const k = still ? .22 : this.sparkle;
      this.glints.forEach((m, i) => {
        m.visible = this.sparkle < (still ? .35 : 1);
        const a = 2 * PI * i / this.glints.length + .22;
        m.position.copy(this.origin);
        m.position.x += cos(a) * (.5 + k * 2.6);
        m.position.y += sin(a) * (.6 + k * 1.2) + k * (1.95 - k * 1.45);
        m.position.z += .7 + .12 * (i % 3);
        m.rotation.z = a * .09 + (i % 2 ? -.45 : .45) * k;
        m.scale.setScalar(.34 * (1 - k * k));
      });
    }
  }
}

export function bear(ctx: PlayContext): Activity {
  const a = new Theatre(ctx);
  const play = ({
    1: pats, 2: peekaboo, 3: bedtime, 4: tickle, 5: follow, 6: sneeze,
    7: pals, 8: pocket, 22: hats, 27: echo,
  }[ctx.id] ?? pats)(a);
  return {
    ...play,
    down(p) { a.aim(p); play.down?.(p); },
    move(p) { a.aim(p); play.move?.(p); },
    hover(p) { a.aim(p); play.hover?.(p); },
    tick(t, dt) { a.tick(t, dt); play.tick(t, dt); },
    dispose() { play.dispose?.(); for (const toy of a.toys) toy.dispose(); },
  };
}

// The only remembered state is two toy preferences on this device.
function pats(a: Theatre): Activity {
  const key = 'pippop.pats';
  let pats = 0, turns = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    pats = clamp(Number(saved[0]) || 0, 0, 999); turns = clamp(Number(saved[1]) || 0, 0, 3);
  } catch { /* still playable when storage is disabled */ }
  const welcome = pats > 0;
  const goggles = group(a.rig.head, 'bear', 0, .061, .375);
  for (const side of [-1, 1]) {
    goggles.add(part(geo.ring(.109, .023, 32), plastic(blue), side * .149, 0, 0),
      part(geo.disc(.105, 24), plastic(0x36dfff, { opacity: .19 }), side * .149, 0, .006),
      dot(P.white, side * .149 - .035, .072, .022, .025, .012, .01));
  }
  goggles.add(part(geo.box(.071, .038, .038), plastic(yellow), 0, .01, 0));
  const buttons = [-1, 1].map(side => {
    const b = group(a.root, side === 1 ? 'turn' : 'pat', side * 2.89, .87, .3);
    shade(a.root, side * 2.89, .94, .3);
    b.add(dot(P.cream, 0, 0, 0, .88, .88, .42), dot(side === 1 ? blue : pink, 0, 0, .17, .76, .76, .39));
    if (side < 0) b.add(badge('heart', P.white, 0, .04, .59, .77));
    else {
      b.add(part(new THREE.TorusGeometry(.323, .078, 10, 30, 4.9), plastic(P.white), 0, 0, .555).rotateZ(.42));
      b.add(part(geo.cone(.17, .31, 12), plastic(P.white), .237, -.205, .58).rotateZ(-.94));
    }
    return b;
  });
  const hearts = [-1, 0, 1].map((i) => {
    const m = badge('heart', pink, i * .72, 4.95 - abs(i) * .22, .15, .51);
    a.root.add(m); return m;
  });
  let spin = 0, goal = 0, patAt = -10, turnAt = -10;
  const save = () => { try { localStorage.setItem(key, JSON.stringify([pats, turns])); } catch { /* private mode */ } };
  function turn(sign: number) {
    turns = min(3, turns + 1); turnAt = a.time;
    goal = Math.round(spin / (2 * PI)) * 2 * PI + sign * 2 * PI;
    audio.chime('whoosh'); save();
  }
  function pat() {
    patAt = a.time; pats++; save();
    a.bear.squash(.41); a.burst(0, 3.28, 1.3);
    if (pats % 3 === 0) a.ctx.sound('giggle'); else audio.chime('hug');
  }
  let rubbing = false;
  return {
    down() { rubbing = false; },
    move(p) {
      if (abs(p.dx) > .68 && abs(p.dx) > abs(p.dy)) {
        if (!rubbing) turn(Math.sign(p.dx));
        rubbing = true;
      } else if (!rubbing && a.time - patAt > .34 && abs(p.dy) > .14) pat();
    },
    tap(p) { if (p.key === 'turn' || p.x > 2) turn(1); else pat(); },
    tick(t, dt) {
      const love = pulse((t - patAt) / .86), greet = welcome ? pulse(t / 2.3) : 0;
      const u = reducedMotion() ? 0 : pulse((t - turnAt) / .83);
      spin += (goal - spin) * smooth(5.4, dt);
      a.bear.root.rotation.y = spin;
      a.bear.root.position.y = .44 * u;
      a.rig.head.rotation.x += (.44 * greet + .24 * love);
      goggles.visible = turns >= 3;
      if (love > .15) { a.eyes(.08); a.paws(1.1 + love); }
      buttons[0].scale.setScalar(1 - love * .21); buttons[1].rotation.z = spin;
      hearts.forEach((m, i) => {
        m.visible = pats > 0 && (pats - 1) % 3 >= i;
        m.rotation.z = .13 * sin((reducedMotion() ? 0 : t) * 3 + i);
      });
    },
    hint: () => pats > 1 && turns < 3 ? [{ x: 2.89, y: .82 }] : [{ x: 0, y: 3.68 }],
  };
}

function peekaboo(a: Theatre): Activity {
  const blanket = group(a.root, 'blanket', 0, .01, 1.42);
  blanket.add(part(geo.box(6.4, 3.94, .25, .12), felt(0x6c52d5), 0, 2.04));
  for (let i = -5; i <= 5; i++) {
    const x = i * .56;
    blanket.add(part(geo.box(.24, 3.81, .08, .04), felt(0x8b71f1), x, 2, .102));
    for (const y of [1.12, 2.77]) {
      if (abs(i) < 2) continue;
      blanket.add(badge((i + (y > 2 ? 1 : 0)) % 2 ? 'star' : 'heart', i % 2 ? 0xffdfa4 : 0xffaac9, x, y, .17, .29));
    }
  }
  const hem = group(a.root, 'blanket', 0, 4, 1.44);
  hem.add(part(geo.box(6.59, .36, .49, .17), plastic(0xff8fc1)));
  for (let i = -6; i <= 6; i++) hem.add(dot(P.cream, i * .495, -.21, .16, .275, .224, .116));
  const tab = group(hem, '', 0, -.47, .33);
  tab.add(dot(P.white, 0, 0, 0, .61, .61, .17), dot(pink, 0, 0, .08, .51, .51, .19));
  for (const s of [-1, 1]) tab.add(part(geo.capsule(.057, .282), plastic(P.white), s * .125, 0, .29).rotateZ(s * -.85));
  const guest = a.toy(1, 'pal', 2.43, 1.36, 0, -.42); guest.root.visible = false;
  const secondShadow = shade(a.root, 1.36, 1.2, -.42);
  let cover = 1, target = 1, reveals = 0, until = 0, together = false, drag = false, from = 0;
  function reveal() {
    target = 0; together = ++reveals % 3 === 2; until = a.time + (together ? 2.45 : 3.1);
    a.ctx.sound('giggle'); a.bear.squash(.68); a.burst(0, 3, .5);
  }
  function hide() { target = 1; audio.chime('whoosh'); }
  return {
    down() { from = cover; drag = false; },
    move(p) {
      if (!drag && abs(p.dy) < .37) return;
      drag = true; target = cover = clamp(from + p.dy / 3.2);
    },
    up(p, cancelled) {
      if (!drag) return;
      drag = false;
      if (!cancelled && (p.dy < -.3 || cover < .4)) reveal(); else hide();
    },
    tap() { if (target > .5) reveal(); else hide(); },
    tick(t, dt) {
      if (!drag && target === 0 && t > until) hide();
      const wiggle = reducedMotion() ? 0 : max(0, sin(t * 3)) ** 6 * sin(t * 21);
      cover += (target - cover) * smooth(10, dt);
      if (cover > .99 && target === 1) together = false;
      guest.root.visible = secondShadow.visible = together;
      a.bear.root.position.set(together ? -1.29 : 0, 0, -.45);
      a.base.position.x = a.bear.root.position.x;
      const h = 1.04 + 3.38 * cover + .12 * wiggle * cover;
      blanket.scale.y = h / 4; hem.position.y = h; tab.rotation.z = (1 - cover) * PI;
      blanket.rotation.z = hem.rotation.z = .025 * wiggle * cover;
      if (together) {
        const turn = pulse((until - t) / 2.45);
        guest.root.rotation.y = -.88 * turn;
        a.bear.root.rotation.y = .88 * turn;
        guest.root.position.y = .33 * turn; a.paws(1.9);
      } else { a.bear.root.rotation.y = 0; a.paws(1.53 + cover * .8); }
    },
    hint: () => [{ x: 0, y: 3.92 }, { x: 0, y: .94 }],
  };
}

function bedtime(a: Theatre): Activity {
  const duck = a.toy(11, 'duck', 1.87, -2.65, .52, .38);
  const pig = a.toy(18, 'pig', 1.82, 2.6, .52, .38);
  const sun = a.toy(22, 'sun', 1.54, 2.63, 2.78, -1.33);
  a.bear.root.scale.setScalar(2.25); a.bear.root.position.y = .48;
  const friends = [a.bear, duck, pig, sun];
  const moon = group(a.root, 'moon', -2.8, 4.38, -.78);
  moon.add(part(new THREE.TorusGeometry(.58, .23, 14, 28, PI * 1.26), plastic(0xffd43c, { glow: .34 })).rotateZ(1.48));
  moon.add(badge('star', P.white, .09, .16, .14, .41));
  const stars = Array.from({ length: 11 }, (_, i) => {
    const m = badge('star', i % 2 ? P.sun : P.white, i * .74 - 3.7, 4.5 + .88 * sin(i * 2.11), -1.9, .32);
    a.root.add(m); return m;
  });
  const pillows = [pink, blue, jade];
  for (const [i, toy] of friends.entries()) {
    const { x, z } = toy.root.position;
    if (i === 3) {
      for (let j = -1; j <= 1; j++) a.root.add(dot(P.cream, x + j * .54, 2.72, z, .62, .26 - .07 * abs(j), .62));
    } else {
      const pillow = group(a.root, toy.root.userData.pick, x, .29, z);
      pillow.add(part(geo.box(2.16, .48, 1.93, .22), plastic(pillows[i])),
        part(geo.box(2.18, .087, 1.95, .04), plastic(P.cream)));
      shade(a.root, x, 1.62, z);
    }
  }
  let order: number[] = [], start = 0, index = 0, night = false, bearAsleep = false;
  function wake() {
    for (const c of friends) { c.look({}); c.squash(.48); }
    a.ctx.sky(); order = []; index = 0; night = bearAsleep = false;
    audio.chime('wake'); a.burst(1, 3, .5);
  }
  function startYawning(p: Touch) {
    if (night) return wake();
    if (order.length) { start = min(start, a.time - .81); return; }
    const pick = friends.findIndex(c => c.root.userData.pick === p.key);
    const first = pick < 0 || pick === 3 ? 0 : pick;
    order = [first, (first + 1) % 3, (first + 2) % 3, 3];
    start = a.time; audio.chime('nap');
  }
  return {
    tap: startYawning,
    tick(t) {
      if (order.length && !night) {
        const i = order[index], c = friends[i];
        const k = pulse((t - start) / .98);
        c.body.scale.y *= 1 + .12 * k;
        c.body.rotation.z = -.12 * k;
        for (const e of c.eyes) e.scale.y *= 1 - .89 * k;
        if (c === a.bear) { a.mouth(k); a.paws(.52 + 1.58 * k); a.rig.head.rotation.x -= .21 * k; }
        if (t - start >= .98) {
          c.look({ sleep: true }); c.body.rotation.z = .22;
          if (c === a.bear) { a.mouth(0); a.paws(.55); bearAsleep = true; }
          index++; start = t;
          if (index === order.length) {
            night = true; a.ctx.sky(0x364488); audio.chime('nap');
          } else audio.chime('boop');
        }
      }
      // Sleeping toys pause their idle animation so hold the head in its resting pose.
      if (bearAsleep) a.rig.head.rotation.set(.06, -.12, .18);
      stars.forEach((m, j) => {
        m.visible = night || j < index * 2;
        m.scale.setScalar(reducedMotion() ? .32 : .28 + .092 * sin(t * 2.9 + j));
      });
    },
    hint: () => night ? [{ x: 2.6, y: 4.1 }] : [{ x: 0, y: 2.3 }],
    dispose() { a.ctx.sky(); },
  };
}

function tickle(a: Theatre): Activity {
  const feather = group(a.root, 'feather', 2.63, 1.67, 1.28);
  feather.add(part(geo.capsule(.072, 2.05), plastic(yellow)),
    dot(0x42e0d9, 0, .58, -.021, .46, .94, .129));
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
    feather.add(dot(i % 2 ? jade : 0x45eadd, side * .226, .01 + i * .234, 0, .176, .437, .099).rotateZ(-side * .76));
  }
  const tears = [-1, 1].map(s => {
    const bead = dot(0x57dffe, .223 * s, .025, .325, .032, .053, .031);
    a.rig.head.add(bead); return bead;
  });
  const giggles = Array.from({ length: 4 }, (_, i) => {
    const m = badge('heart', P.cream, -2.87, .78 + i * .77, .38, .55);
    a.root.add(m); return m;
  });
  let laughs = 0, last = -10, fell = -10, drag = false;
  function laugh() {
    if (a.time - last < .1 || a.time - fell < 1.95) return;
    last = a.time; laughs++;
    if (laughs === 5) { fell = a.time; a.burst(-.5, 2.34, .87); }
    else a.bear.squash(.41);
    a.ctx.sound('giggle');
  }
  return {
    tap: laugh,
    move(p) {
      drag = true; feather.position.set(clamp(p.x + .61, -3, 3), clamp(p.y - .55, .95, 4.2), 1.46);
      if (abs(p.x) < 2 && p.y < 4.4 && a.time - last >= .26) laugh();
    },
    up() { drag = false; },
    tick(t, dt) {
      const elapsed = t - fell, recovering = elapsed < 1.95;
      if (laughs && !recovering && t - last > 2.6) { laughs--; last = t - 2.02; }
      if (laughs === 5 && !recovering) { laughs = 0; audio.chime('boing'); }
      const fall = recovering ? ease.out(clamp(elapsed / .5)) * (1 - ease.inOut(clamp((elapsed - 1.13) / .8))) : 0;
      const surprise = pulse((t - last) / .77);
      const shake = reducedMotion() ? 0 : sin(t * 23) * (.4 * surprise + laughs * .15);
      a.bear.root.rotation.z = fall * (reducedMotion() ? .36 : 1.47) + .083 * shake;
      a.bear.root.position.set(1.56 * fall, 1.16 * fall + abs(shake) * .17, 0);
      a.rig.head.rotation.z += .12 * shake;
      a.paws(.68 + laughs * .24 + .35 * shake);
      a.mouth(max(fall, surprise * 1.13, laughs * .118));
      if (surprise > .34 || recovering) a.eyes(.11);
      tears.forEach((m, i) => { m.visible = laughs >= 3; m.position.y = -.031 - .031 * sin(t * 6 + i); });
      giggles.forEach((m, i) => {
        m.material = plastic(i < laughs ? pink : P.cream, { glow: .15 });
        m.scale.setScalar(.55 + (i + 1 === laughs ? .21 * surprise : 0));
      });
      if (!drag) {
        const k = smooth(10, dt);
        feather.position.x += (2.63 - surprise * 1.33 - feather.position.x) * k;
        feather.position.y += (1.67 - feather.position.y) * k;
      }
      feather.rotation.z = .61 + .22 * shake;
    },
    hint: () => [{ x: 2.6, y: 1.83 }, { x: 0, y: 1.32 }],
  };
}

function follow(a: Theatre): Activity {
  const duck = a.toy(11, 'duck', 2.23, -2.66, 0, -.34);
  const pig = a.toy(18, 'pig', 2.13, 2.66, 0, -.34);
  a.bear.root.scale.setScalar(2.44);
  const friends = [duck, a.bear, pig];
  const pairs = friends.map(c => c.eyes.map(e => e.position.clone()));
  for (const x of [-2.66, 2.66]) shade(a.root, x, 1.39, -.34);
  const star = group(a.root, 'star', 0, 4.39, 1.33);
  star.add(badge('star', yellow, 0, 0, 0, .95)); smile(star, 0, .038, .154, .46);
  const path = [pink, yellow, jade, blue, P.plum].map((c, i) => {
    const dot = badge('star', c, 0, 4.39, 1.29, .26 - .028 * i);
    a.root.add(dot); return dot;
  });
  let time = -10, near = -1;
  const target = new THREE.Vector2(0, 4.39);
  function track(p: Point) {
    time = a.time; target.set(clamp(p.x, -3.68, 3.68), clamp(p.y + .31, .53, 5));
  }
  return {
    hover: track, down: track, move: track,
    tap(p) {
      track(p); a.burst(p.x, p.y, 1.32);
      friends[p.x < -1.48 ? 0 : p.x > 1.48 ? 2 : 1].squash(.68); audio.chime('squeak');
    },
    tick(t, dt) {
      if (t - time > 2.72 && !reducedMotion()) target.set(3.25 * sin(t * 1.39), 3.12 + 1.55 * cos(t * 1.56));
      const k = smooth(14, dt);
      star.position.x += (target.x - star.position.x) * k; star.position.y += (target.y - star.position.y) * k;
      star.rotation.z = reducedMotion() ? 0 : .17 * sin(t * 3.9);
      let prev: THREE.Object3D = star;
      for (const m of path) {
        m.visible = !reducedMotion();
        m.position.lerp(prev.position, smooth(18, dt)); prev = m;
      }
      const { x, y } = star.position;
      const closest = x < -1.33 ? 0 : x > 1.33 ? 2 : 1;
      if (near !== closest && t - time < .42) { near = closest; audio.chime('boop'); }
      friends.forEach((c, i) => {
        const dx = x - c.root.position.x, turn = clamp(dx / 2, -1, 1), dy = clamp((y - (i === 1 ? 2.52 : 1.51)) / 2, -1, 1);
        c.root.rotation.z = -.15 * turn;
        if (i === 1) a.rig.head.rotation.set(-.24 * dy, .44 * turn, -.06 * turn);
        else c.root.rotation.set(-dy * .18, turn * .51, -.23 * turn);
        c.eyes.forEach((e, j) => {
          const home = pairs[i][j], d = i === 1 ? .024 : .014;
          e.position.set(home.x + turn * d, home.y + dy * d, home.z + (j ? -turn : turn) * d * .41);
        });
      });
    },
    hint: () => [{ x: -3.17, y: 3.78 }, { x: 3.14, y: 3.2 }],
  };
}

function sneeze(a: Theatre): Activity {
  const bug = group(a.root, 'flutter', -2.8, 3.76, .61);
  bug.add(dot(P.ink, 0, 0, .047, .091, .32, .09), dot(P.plum, 0, .24, .047, .146));
  const wings = [-1, 1].map(s => {
    const wing = group(bug, '');
    wing.add(dot(0xff4789, s * .31, .186, 0, .29, .42, .094).rotateZ(-s * .65),
      dot(0x9b65ff, s * .28, -.206, .011, .24, .253, .071),
      dot(P.sun, s * .401, .289, .084, .129), dot(P.cream, s * .309, -.242, .082, .071));
    bug.add(part(geo.capsule(.02, .22), plastic(P.ink), .093 * s, .425, .063).rotateZ(-s * .54),
      dot(P.sun, .166 * s, .543, .06, .056));
    return wing;
  });
  const nose = v(), launch = v(), perch = v(-2.82, 3.74, .6);
  let started = -6, drag = false, count = 0, flying = false, auto = 2.7;
  function land() {
    if (a.time - started < 3.6) return;
    started = a.time; count = 0; flying = false; launch.copy(bug.position);
    audio.chime('tap');
  }
  return {
    tap: land,
    move(p) {
      if (a.time - started < 3.6) return;
      drag = true; bug.position.set(clamp(p.x, -3.43, 3.43), clamp(p.y, .8, 4.86), 1.71);
    },
    up(_p, cancelled) { if (drag && !cancelled) land(); drag = false; },
    tick(t) {
      const still = reducedMotion();
      if (!drag && t > auto) land();
      if (drag) return;
      const age = t - started;
      const inhale = age > .49 && age < 2.59;
      if (inhale) {
        const n = (age - .49) / .7;
        const breath = pulse(n % 1) * (.62 + .18 * n);
        if (Math.floor(n) >= count) { count++; audio.chime('boop'); }
        a.bear.body.scale.y *= 1 + .105 * breath;
        a.rig.head.rotation.x -= .32 * breath;
        a.paws(.57 + .76 * breath); a.eyes(1 - .81 * breath); a.mouth(breath);
      }
      if (age >= 2.59 && age < 4.45) {
        if (!flying) {
          flying = true; auto = t + 6.5;
          a.ctx.sound('sneeze'); a.burst(0, 3.25, 1.16);
          launch.copy(bug.position); perch.x *= -1;
        }
        const k = clamp((age - 2.59) / 1.55);
        const sneeze = pulse(k * 4);
        a.paws(.58 + 1.43 * sneeze); a.eyes(1 - sneeze); a.mouth(sneeze * 1.22);
        a.rig.head.rotation.x += .53 * sneeze;
        a.bear.body.scale.y *= 1 - .17 * sneeze;
        bug.position.lerpVectors(launch, perch, ease.out(k));
        if (!still) bug.position.y += sin(PI * k) * 1.69;
        bug.rotation.z = still ? 0 : 2 * PI * ease.out(k);
      } else if (age < 2.59) {
        a.rig.nose.getWorldPosition(nose); a.root.worldToLocal(nose);
        nose.y += .215; nose.z += .18;
        bug.position.lerpVectors(launch, nose, ease.inOut(clamp(age / .49)));
      } else {
        bug.position.copy(perch);
        if (!still) { bug.position.x += .52 * sin(t * 2.4); bug.position.y += .5 * sin(t * 3); }
        a.aim(bug.position);
      }
      bug.scale.setScalar(inhale ? .52 : .93);
      wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (.34 + (still ? 0 : .54 * sin(t * (inhale ? 6 : 19)))); });
    },
    hint: () => [{ x: bug.position.x, y: bug.position.y }, { x: 0, y: 2.78 }],
  };
}

// A little rotating cast. Only the toys on stage are animated or picked.
function pals(a: Theatre): Activity {
  const sets = ['ride', 'fly', 'dig'].map(key => group(a.root, key));
  const [ride, fly, dig] = sets;
  a.bear.root.position.set(0, 0, -1.5); a.base.position.z = -1.5;
  const truck = a.toy(9, 'ride', 1.9, 0, 0, 1.19, ride);
  const duck = a.toy(11, 'ride', 1.4, 0, 1.12, 1.19, ride);
  const underTruck = shade(ride, 0, 1.65, 1.19);
  const kite = a.toy(6, 'fly', 1.38, 3, 3.6, 0, fly);
  const string = part(geo.cyl(.018, .018, 1, 8), felt(P.cream)); fly.add(string);
  const paw = v(), end = v(), axis = v(0, 1, 0), delta = v();
  const digger = a.toy(14, 'dig', 2, -1.68, 0, 1.29, dig);
  digger.root.rotation.y = 1.12; shade(dig, -1.68, 1.45, 1.29);
  const piggy = a.toy(18, 'dig', 1.87, 1.26, 0, 1.43, dig);
  shade(dig, 1.26, 1.41, 1.43);
  const pebbles = Array.from({ length: 9 }, (_, i) => {
    const m = dot(i % 2 ? 0xc87948 : 0xe49e5c, 0, 0, 0, .4);
    dig.add(m); return m;
  });
  const cast = [[truck, duck], [kite], [digger, piggy]];
  let scene = 0, since = 0, reacted = false;
  function change(next: number) {
    scene = next; since = a.time; reacted = false;
    sets.forEach((set, i) => {
      set.visible = scene === i; for (const c of cast[i]) c.root.visible = set.visible;
    });
  }
  change(0);
  return {
    tap() {
      if (a.time - since < 1.52) since = a.time - 1.52;
      else change((scene + 1) % sets.length);
      a.bear.squash(.55); audio.chime('squeak');
    },
    tick(t) {
      const still = reducedMotion();
      if (!still && t - since > 6.7) change((scene + 1) % 3);
      const age = t - since;
      const k = still ? clamp(age / 2.2) : age / 6.7;
      const intro = still ? 1 : ease.back(clamp(age / .5));
      sets[scene].scale.setScalar(max(.001, intro));
      a.bear.root.position.x = scene === 1 ? -1.11 : 0;
      a.base.position.x = a.bear.root.position.x;
      a.bear.root.scale.setScalar(scene === 1 ? 2.57 : 2.4);
      if (scene === 0) {
        const x = still ? 0 : -2.66 * cos(k * PI * 2);
        const turn = still ? 1.08 : 1.16 * Math.tanh(sin(k * PI * 2) * 6);
        const jump = still ? 0 : pulse((age - 1.5) / .84);
        truck.root.position.set(x, jump * .61, 1.19);
        truck.root.rotation.set(0, turn, -.15 * jump);
        duck.root.position.set(x - sin(turn) * .56, 1.12 + jump * 1.3, 1.19 - cos(turn) * .56);
        duck.root.rotation.y = turn * .43;
        underTruck.position.x = x;
        a.rig.head.rotation.y = x * .18;
      } else if (scene === 1) {
        const catchIt = ease.inOut(clamp(age / 1.98));
        a.paws(.73, 1.58 + .59 * catchIt);
        a.rig.right.localToWorld(paw.set(0, -.21, .1)); a.root.worldToLocal(paw);
        kite.root.position.set(3.33 - 2.1 * catchIt + (still ? 0 : .39 * sin(t * 3)), 3.3 - .36 * catchIt + (still ? 0 : .41 * sin(t * 2.24)), -.4);
        end.copy(kite.root.position); end.y += .51;
        delta.subVectors(end, paw);
        string.position.lerpVectors(end, paw, .5);
        string.scale.y = delta.length() * catchIt;
        string.quaternion.setFromUnitVectors(axis, delta.normalize());
        a.rig.head.rotation.y = .44;
      } else {
        const bury = clamp(age / 3.42), leap = pulse((age - 3.52) / 1.48);
        piggy.root.position.y = leap * 1.55;
        pebbles.forEach((m, i) => {
          const u = clamp(bury * 3.5 - i * .31), h = Math.floor(i / 3);
          const scatter = ease.out(clamp((age - 3.52) / 1.12));
          const side = i % 3 - 1;
          m.position.set(-.64 + (1.96 + side * .6) * u + (side || 1) * scatter, .77 + (h * .37 - .56) * u + pulse(u) * .67 + leap * .56, 1.72 + .34 * u);
          m.scale.setScalar(max(.001, .419 * (1 - scatter) * clamp(u * 4)));
        });
        a.rig.head.rotation.y = .24;
      }
      if (age > 1.65 && !reacted) {
        reacted = true;
        a.burst(scene === 1 ? 1.37 : 0, scene === 1 ? 3.92 : 1.87, 1.37);
        if (scene === 0) a.ctx.sound('duck'); else audio.chime(scene === 1 ? 'hug' : 'dig');
      }
    },
    hint: () => [{ x: 0, y: 2 }],
  };
}

function pocket(a: Theatre): Activity {
  a.bear.root.scale.setScalar(2.88); a.bear.root.position.z = -.64;
  const pouch = group(a.root, 'pocket', 0, .85, .61);
  pouch.add(part(geo.box(1.87, 1.15, .46, .224), plastic(blue)));
  pouch.add(part(geo.box(2, .27, .55, .12), plastic(0x4dceff), 0, .53));
  pouch.add(badge('heart', pink, 0, -.02, .304, .58));
  for (const side of [-1, 1]) {
    pouch.add(dot(P.sun, side * .74, .55, .285, .09));
    for (let i = 0; i < 4; i++) pouch.add(dot(P.white, side * .75, .25 - i * .168, .234, .018, .049, .017));
  }
  const presents = Array.from({ length: 6 }, () => group(a.root, 'prize'));
  const [sock, spoon, bear, duck, fruit, star] = presents;
  sock.add(part(geo.capsule(.26, .62), plastic(0xff418a), 0, .12),
    part(geo.capsule(.243, .41), plastic(0xff418a), .21, -.24).rotateZ(PI / 2),
    part(geo.cyl(.319, .319, .24), plastic(P.cream), 0, .55),
    dot(yellow, .51, -.24, .01, .211, .24, .23), badge('heart', P.white, 0, .09, .264, .25));
  spoon.add(part(geo.capsule(.108, .79), plastic(jade), 0, -.19),
    dot(0xd0f5ff, 0, .46, 0, .32, .41, .109));
  smile(spoon, 0, .54, .117, .42);
  a.toy(1, 'prize', .99, 0, -.67, 0, bear);
  a.toy(11, 'prize', 1.42, 0, -.58, 0, duck);
  fruit.add(dot(0xff294c, 0, -.014, 0, .51, .55, .47),
    dot(P.leaf, .17, .552, 0, .294, .128, .12).rotateZ(.52),
    part(geo.capsule(.047, .236), plastic(P.brown), -.02, .53).rotateZ(.21));
  smile(fruit, 0, .02, .484, .57);
  star.add(badge('star', P.sun, 0, 0, 0, 1.38)); smile(star, 0, .067, .191, .73);
  presents.forEach(m => { m.visible = false; });
  let prize = -1, pulled = -20, announced = false, direction = 1;
  function draw() {
    if (a.time - pulled < .59) return;
    if (prize >= 0) presents[prize].visible = false;
    prize = (prize + 1 + Math.floor(Math.random() * (presents.length - 1))) % presents.length;
    presents[prize].visible = true; direction = -direction; announced = false;
    pulled = a.time; audio.chime('shake');
  }
  return {
    tap: draw,
    move(p) { if (p.dy > .61 && a.time - pulled > 1.4) draw(); },
    tick(t) {
      const age = t - pulled, digging = pulse(age / .72);
      const hold = ease.out(clamp((age - .26) / .52)) * (1 - ease.inOut(clamp((age - 3.2) / .65)));
      const b = reducedMotion() ? 0 : .064 * sin(t * 28) * digging;
      pouch.rotation.z = b;
      a.bear.root.rotation.z = -.12 * digging + b;
      a.paws(.55 + hold * (direction < 0 ? 1 : 0), .55 + hold * (direction > 0 ? 1 : 0));
      a.rig.right.position.z = .085 + .15 * digging;
      a.rig.right.rotation.x = -digging * .61;
      a.rig.right.rotation.z -= 1.17 * digging;
      a.rig.head.rotation.x += .43 * digging;
      a.rig.head.rotation.y += direction * hold * .4;
      if (prize >= 0) {
        const item = presents[prize];
        item.visible = age < 3.92;
        item.position.set(direction * hold * 2.42, 1.2 + hold * .94 + (reducedMotion() ? 0 : 1.19 * pulse(hold)), .39 + hold * .53);
        item.scale.setScalar(max(.001, hold * 1.26));
        item.rotation.z = direction * (.2 * hold + b);
        if (!announced && age > .68) {
          announced = true; a.burst(item.position.x, item.position.y, 1);
          a.ctx.sound(prize === 3 ? 'duck' : 'pop');
        }
      }
    },
    hint: () => [{ x: 0, y: .96 }],
  };
}

function hats(a: Theatre): Activity {
  a.bear.root.scale.setScalar(1.93); a.rig.crown.visible = false;
  const slots = Array.from({ length: 6 }, (_, i) => {
    const x = i < 3 ? -2.85 : 2.85, y = .42 + (i % 3) * 1.57;
    const peg = group(a.root, 'slot' + i, x, y, 0);
    peg.add(part(geo.cyl(.897, .826, .16, 32), plastic([pink, blue, jade, yellow, P.plum, P.peach][i]), 0, -.1));
    peg.add(part(geo.cyl(.86, .86, .09, 32), plastic(P.cream)));
    return peg.position;
  });
  const rack = [2, 15, 8, 11, 22, 18, 12, 20, 6, 5, 3, 9, 1, 4, 10, 13, 7, 19, 14, 16, 17, 21];
  const toys = rack.map((id, i) => {
    const toy = a.toy(id, 'hat' + i, 1);
    toy.root.visible = false;
    return toy;
  });
  const choices = [0, 1, 2, 3, 4, 5];
  let cursor = 6;
  const stack: number[] = [];
  const button = group(a.root, 'shuffle', 0, .33, 1.79);
  button.add(part(geo.box(1.85, .59, .61, .23), plastic(P.cream)));
  for (let i = -1; i <= 1; i++) button.add(dot([pink, blue, jade][i + 1], i * .42, .08, .296, .141));
  let drag: { pointer: number; id: number; moved: boolean } | null = null;
  let falling = -10, dropAt = -10, dropped = -1;
  const debris: { pos: THREE.Vector3; vel: THREE.Vector3 }[] = [];
  const next = () => {
    while (stack.includes(cursor) || choices.includes(cursor)) cursor = (cursor + 1) % rack.length;
    const id = cursor; cursor = (cursor + 1) % rack.length;
    toys[id].root.visible = true;
    return id;
  };
  function slot(p: Touch) {
    if (p.key.startsWith('hat')) return choices.indexOf(Number(p.key.slice(3)));
    if (p.key.startsWith('slot')) return Number(p.key.slice(4));
    if (abs(p.x) > 1.91) return (p.x < 0 ? 0 : 3) + clamp(Math.round((p.y - .88) / 1.57), 0, 2);
    return -1;
  }
  function collapse() {
    falling = a.time;
    debris.length = 0;
    stack.forEach((id, i) => {
      debris.push({ pos: toys[id].root.position.clone(), vel: v((i % 2 ? 1 : -1) * (1.32 + i * .28), 1.23, .7 + i * .13) });
    });
    a.ctx.sound('boing'); a.burst(0, 3.66);
  }
  function place(i: number) {
    if (i < 0 || i >= choices.length || stack.length >= 5 || a.time - falling < 1.52) return;
    const id = choices[i];
    stack.push(id); dropAt = a.time; dropped = id;
    choices[i] = next(); a.bear.squash(.26); audio.chime('boop');
    a.burst(0, 2.6 + .54 * stack.length);
  }
  return {
    down(p) {
      const i = slot(p);
      if (!drag && i >= 0 && a.time - falling > 1.52) drag = { pointer: p.id, id: choices[i], moved: false };
    },
    move(p) {
      if (!drag || drag.pointer !== p.id || (!drag.moved && Math.hypot(p.dx, p.dy) < .37)) return;
      drag.moved = true;
      toys[drag.id].root.position.set(clamp(p.x, -3.6, 3.6), clamp(p.y, 0, 4.75), 1.37);
    },
    up(p, cancel) {
      if (!drag || drag.pointer !== p.id) return;
      if (drag.moved && !cancel && abs(p.x) < 1.9) place(choices.indexOf(drag.id));
      drag = null;
    },
    tap(p) {
      if (a.time - falling < 1.52 || drag) return;
      if (p.key === 'shuffle') {
        for (let i = 0; i < 6; i++) { toys[choices[i]].root.visible = false; choices[i] = next(); }
        audio.chime('whoosh'); return;
      }
      const i = slot(p);
      if (i < 0 && stack.length) collapse(); else place(i < 0 ? 0 : i);
    },
    tick(t, dt) {
      const still = reducedMotion(), age = t - falling;
      const rock = still ? 0 : .08 * sin(t * 3.3) * stack.length;
      choices.forEach((id, i) => {
        const toy = toys[id]; toy.root.visible = true;
        if (drag?.id !== id || !drag.moved) toy.root.position.copy(slots[i]);
        toy.root.rotation.set(0, i < 3 ? .21 : -.21, 0);
        toy.root.scale.setScalar(min(1.29, 1.23 / toy.height));
      });
      if (debris.length && age >= 1.5) {
        for (const id of stack) toys[id].root.visible = false;
        debris.length = stack.length = 0;
      }
      let h = 2.51;
      stack.forEach((id, i) => {
        const { root, height } = toys[id], scale = min(1.12, .786 / height);
        if (debris.length) {
          const { pos, vel } = debris[i];
          vel.y -= 15 * dt; pos.addScaledVector(vel, dt);
          if (pos.y < .16) { pos.y = .16; vel.y = abs(vel.y) * .43; }
          if (!still) { root.position.copy(pos); root.rotation.z += (i % 2 ? 1 : -1) * dt * 5.5; }
          root.scale.setScalar(scale * max(.001, clamp((1.5 - age) / .39)));
        } else {
          const fall = id === dropped && !still ? 1 - ease.out(clamp((t - dropAt) / .41)) : 0;
          root.position.set(rock * (i + 1) * .27, h + .69 * fall, 0);
          root.rotation.set(0, i % 2 ? -.27 : .32, -rock * .28);
          root.scale.setScalar(scale);
          h += height * scale * .86;
        }
      });
      if (!debris.length && stack.length === 5 && t - dropAt > 1.19) collapse();
    },
    hint: () => [{ x: -2.85, y: .92 }, { x: 0, y: 2.72 }],
  };
}

function echo(a: Theatre): Activity {
  const drum = group(a.bear.body, 'belly', 0, .368, .339);
  drum.add(dot(0xff8d10, 0, 0, 0, .291, .264, .059), dot(P.cream, 0, 0, .024, .256, .235, .068));
  const stamp = badge('star', pink, 0, 0, .105, .295); drum.add(stamp);
  const lights = Array.from({ length: 8 }, (_, i) => {
    const x = (i - 3.5) * .79;
    const light = dot(P.cream, x, .12, 2.29 - x * x * .114, .308, .158, .308);
    light.userData.pick = 'belly'; a.root.add(light); return light;
  });
  const pads = [-1, 1].map(side => {
    const drum = group(a.root, side > 0 ? 'right' : 'left', side * 2.78, .58, -.57);
    drum.add(part(geo.cyl(.81, .69, .92), plastic(side > 0 ? blue : pink)));
    drum.add(part(geo.cyl(.845, .845, .16), plastic(yellow), 0, .4));
    drum.add(part(geo.cyl(.75, .76, .12), plastic(P.cream), 0, .49));
    drum.add(badge('star', P.cream, 0, -.04, .767, .49));
    shade(a.root, side * 2.78, 1.06, -.57);
    return drum;
  });
  const beats: { at: number; right: boolean }[] = [];
  let start = 0, last = -10, replayAt = 0, play = false, cursor = 0, round = 0, bashful = -10;
  let right = true, hit = -10;
  function strike(side: boolean) {
    right = side; hit = a.time;
    audio.chime(right ? 'boop' : 'bonk');
    stamp.material = plastic(right ? blue : pink);
  }
  return {
    down(p) {
      if (play || beats.length === 8) { beats.length = 0; play = false; }
      if (!beats.length) start = a.time;
      last = a.time; bashful = -10;
      const side = abs(p.x) < .45 ? !right : p.x > 0;
      beats.push({ at: a.time - start, right: side }); strike(side);
    },
    tick(t) {
      if (!play && beats.length && (t - last > .91 || (beats.length === 8 && t - last > .45))) {
        play = true; replayAt = t; cursor = 0; round++;
      }
      if (play && cursor < beats.length && t - replayAt >= beats[cursor].at) {
        const step = beats[cursor++];
        const wrong = round % 4 === 3 && cursor > 1 && cursor === beats.length;
        strike(wrong ? !step.right : step.right);
        if (wrong) { bashful = t; audio.chime('uh'); }
        else if (cursor === beats.length) a.burst(0, 2.45, 1.02);
      }
      if (play && cursor === beats.length && t - hit > 1.4) { play = false; beats.length = 0; }
      lights.forEach((lamp, i) => {
        const beat = beats[i];
        const on = play && i === cursor - 1;
        lamp.material = plastic(!beat ? P.cream : on ? yellow : beat.right ? blue : pink, { glow: on ? .41 : .07 });
        lamp.position.y = on ? .26 : .12;
      });
      const change = pulse((t - hit) / .25);
      const shy = pulse((t - bashful) / 1.35);
      const reach = play ? change : 0;
      const leftHit = right ? 0 : reach, rightHit = right ? reach : 0;
      a.rig.left.position.set(-.305 + leftHit * .08, .536, .085 + leftHit * .215);
      a.rig.right.position.set(.305 - rightHit * .08, .536, .085 + rightHit * .215);
      a.rig.left.rotation.set(-.83 * leftHit, 0, -.55 + leftHit * 1.45, 'ZXY');
      a.rig.right.rotation.set(-.83 * rightHit, 0, .55 - rightHit * 1.45, 'ZXY');
      a.rig.head.rotation.x += .33 * shy; a.rig.head.rotation.z += .29 * shy;
      a.rig.crown.rotation.z += .34 * shy;
      if (shy > .26) a.eyes(.16);
      drum.scale.setScalar(1 + change * .14);
      pads.forEach((d, i) => { d.scale.y = 1 - (i === Number(right) ? change * .25 : 0); });
    },
    hint: () => [{ x: 0, y: 1.05 }],
  };
}
