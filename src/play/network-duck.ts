import * as THREE from 'three';
import { P, reducedMotion, wordSprite, confetti, geo, part, plastic } from '../world/kit';
import { audio } from '../core/audio';
import { clubColor } from '../lore';
import { live } from '../chain/live';
import { arc, at, clamp, disc, face, orb, pi, ring, star, V } from './network-kit';
import { duckTrip, listen } from './network-pulse';
import { detail, printMap, turned } from './network-finish';
import type { Activity, PlayContext } from './types';

/** A little sailor hat distinguishes the visitor from a player's own Duck. */
export function sailor(parent: THREE.Group) {
  const root = at(parent, 0, 0, 0, 'deco:visitor');
  const body = at(root);
  const yellow = 0xffce16;
  orb(body, yellow, 0, .59, -.13, 1.02, .65, 1.12);
  orb(body, yellow, 0, .78, -1.02, .44, .32, .53).rotation.x = .59;
  const wings = [-1, 1].map(s => {
    const wing = at(body, .84 * s, .82, -.04);
    orb(wing, 0xffaa09, 0, -.16, -.09, .25, .34, .63).rotation.x = .23;
    detail(wing, 'feathers' + s, p => {
      for (let i = 0; i < 3; i++) {
        orb(p, yellow, s * (.171 - .047 * Math.abs(i-1)), -.338 + i * .173, -.216, .13,.115,.399).rotation.x = .21;
      }
    });
    return wing;
  });
  const head = at(body, 0, 1.44, .34);
  orb(head, yellow, 0, 0, 0, .81, .74, .77);
  face(head, .035, .718, .93, false);
  orb(head, 0xff7416, 0, -.18, .77, .43, .12, .36);
  const jaw = orb(head, 0xed4b12, 0, -.264, .78, .378, .079, .32);
  for (const s of [-1, 1]) orb(head, 0xba4804, .102 * s, -.071, .862, .025, .017, .037);
  const hat = at(head, -.115, .684, .025);
  hat.rotation.z = .145;
  hat.add(turned(P.white, [[0,.05],[.447,.05],[.548,.16],[.569,.249],[.54,.314],[.447,.356],[.27,.378],[0,.393]]));
  detail(hat, 'hat', p => {
    disc(p, P.ink, 0, .039, 0, .478, .174, .452);
    disc(p, P.sun, 0, .086, 0, .489, .027);
    orb(p, P.ink, 0, -.002, .381, .412,.048,.297).rotation.x = .116;
    orb(p, P.red, 0, .396, 0, .084,.045,.084);
    orb(p, P.ink, 0, .202, .529, .153,.153,.063);
    star(p, 0, .205, .589, .226);
  });
  detail(body, 'tie', p => {
    for (const s of [-1,1]) {
      orb(p,P.blue,.148*s,.788,.928,.189,.096,.063).rotation.z = s * .39;
      orb(p,P.cream,.237*s,.83,.965,.022,.084,.015).rotation.z = s * .39;
    }
    orb(p,P.red,0,.758,.993,.096,.094,.07);
  });
  let chirp = 0;
  return {
    root, body,
    squeak() { chirp = .54; },
    tick(t: number, dt: number) {
      chirp = Math.max(0, chirp - dt);
      const k = Math.sin(chirp / .54 * pi);
      const squash = reducedMotion() ? 0 : Math.sin(chirp * 16) * k;
      jaw.position.y = -.267 - .142 * k;
      body.scale.set(1 + .091 * squash, 1 - .19 * squash, 1 + .091 * squash);
      head.rotation.z = .081 * Math.sin(t * 1.65) + squash * .14;
      wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (.11 + .1 * Math.sin(t * 2.7) + squash));
    },
  };
}

export function duckBath(ctx: PlayContext): Activity {
  const { root } = ctx;
  const water = printMap(512,512,x => {
    const blue = x.createRadialGradient(256,256,58,256,256,256);
    blue.addColorStop(0,'#047bc8'); blue.addColorStop(.79,'#45dcee'); blue.addColorStop(1,'#25bcdb');
    x.fillStyle = blue; x.fillRect(0,0,512,512);
    x.strokeStyle = '#ffffff92'; x.lineCap = 'round';
    for (let i = 0; i < 49; i++) {
      x.lineWidth = i%3 + 2;
      x.beginPath(); x.arc(256,256,95+i*73%149,i*2.4,i*2.4+.04+.03*(i%5)); x.stroke();
    }
  });
  const pool = part(geo.disc(4.35),new THREE.MeshStandardMaterial({map:water, roughness:.18}),0,.119);
  pool.rotation.x = -pi/2; pool.castShadow = false; root.add(pool);
  ring(root, P.cream, 0, .142, 0, 4.245, .151).rotation.x = pi / 2;
  detail(root, 'buoy', p => {
    for (let i = 0; i < 8; i++) {
      const a = (i+.5) * pi/4;
      const band = part(new THREE.TorusGeometry(4.245,.157,10,8,.221),plastic(P.red));
      band.position.y = .142; band.rotation.x = pi/2; band.rotateZ(a - .11); p.add(band);
      for (let j = 0; j < 3; j++) {
        const b = a + .082*j;
        orb(p,0xd5ffff, Math.cos(b) * 3.835,.144,Math.sin(b)*3.835,.078+(j%2)*.106);
      }
    }
  });
  const duck = sailor(root);
  duck.root.scale.setScalar(1.76);
  const wake = [1.73, 2.12].map(r => {
    const w = ring(root, 0x99f8ff, 0, .17, .27, r, .055);
    w.rotation.x = pi / 2; return w;
  });
  const pads = [-1, 1].map((s, i) => {
    const g = at(root, s * 3, .19, -.45, 'pad' + i);
    disc(g, i ? P.pink : P.leaf, 0, 0, 0, .83, .21, .76);
    ring(g, P.cream, 0, .109, 0, .65, .059).rotation.x = pi / 2;
    const friend = at(g, 0, .21);
    const color = i ? 0xff926b : 0x7de59a;
    orb(friend, color, 0, .35, 0, .53, .47, .5);
    for (const side of [-1, 1]) orb(friend, color, side * .33, .7, 0, .165, i ? .335 : .165, .16);
    face(friend, .38, .461, .54);
    return { g, friend, bob: 0 };
  });
  const tags: THREE.Sprite[] = [];
  const trail = Array.from({ length: 8 }, (_, i) => {
    const x = (i % 4 * .32 + .98) * (i < 4 ? -1 : 1);
    return orb(root, P.white, x, .172, 2.88 - x * x * .3, .079);
  });
  let landing = 1, manual = 0, drag = -1;
  const finger = new V(), home = new V(0, .21, .39);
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
    landing = reducedMotion() ? 1 : 0;
    duck.squeak();
  });
  const off = listen(kind => { if (kind !== 'tick') duck.squeak(); });
  function splash() {
    duck.squeak();
    ctx.sound('duck');
    manual = 1;
    confetti(root, duck.root.position, { n: 24, power: 2.2, colors: [0x54ddff, P.cream, P.white] });
  }
  return {
    hint: () => [{ x: 0, y: 2.6 }, { x: 1.65, y: 3.8 }],
    down(p) {
      if (drag < 0 && p.key === 'deco:visitor') { drag = p.id; finger.copy(duck.root.position); }
    },
    move(p) {
      if (p.id !== drag) return;
      finger.set(THREE.MathUtils.clamp(p.x, -2.3, 2.3), .2 + Math.min(1.6, Math.max(0, p.y - 2.25)), .8);
    },
    up(p, cancelled) {
      if (p.id !== drag) return;
      drag = -1;
      if (!cancelled && Math.hypot(p.dx, p.dy) > .28) splash();
    },
    tap(p) {
      if (p.key.startsWith('pad')) {
        const pad = pads[Number(p.key.slice(-1))];
        pad.bob = 1;
        ctx.sound('giggle'); duck.squeak();
      } else splash();
    },
    tick(t, dt) {
      const still = reducedMotion();
      if (still) { t = 0; landing = 1; manual = 0; }
      if (!still && !live.height && t % 10 < dt) landing = 0;
      if (landing < 1) {
        landing = clamp(landing + dt * .85);
        if (landing === 1) confetti(root, home, { n: 16, power: 1.7, colors: [P.white, P.sky] });
      }
      manual = Math.max(0, manual - 1.5 * dt);
      const hop = arc(landing);
      home.set(-2.3 * (1 - landing) ** 2, .2 + Math.sin(2.4 * t) * .07 + 1.08 * hop + arc(manual) * .75, .35);
      duck.root.position.lerp(drag < 0 ? home : finger, still ? 1 : 1 - Math.exp(-18 * dt));
      duck.root.rotation.y = .43 * Math.sin(t * .85) + hop * .55 + duck.root.position.x * .17;
      duck.root.rotation.z = Math.sin(t * 1.65) * .05;
      duck.tick(t, dt);
      trail.forEach((bead, i) => {
        const index = i < 4 ? 3 - i : i;
        const rise = arc(clamp((t * 1.12 - .08 * index + 1) % 1 * 2.3));
        bead.position.y = .18 + rise * .112;
      });
      wake.forEach((w, i) => { w.position.x = duck.root.position.x * .4; w.scale.setScalar(1 + Math.sin(t * 3 - i) * .065 + .13 * arc(manual)); });
      pads.forEach((p, i) => {
        p.bob = Math.max(0, p.bob - dt * 1.4);
        p.friend.position.y = .21 + (still ? 0 : .12 * Math.abs(Math.sin(2 * t + i)) + 1.18 * arc(p.bob));
        p.g.rotation.y = (i ? -.37 : .37) + Math.sin(t + i) * .11;
      });
    },
    dispose() { water.dispose(); stopTrip(); off(); },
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
      duck.root.position.y = -.3 + Math.sin(t * 1.8) * .087;
      duck.root.rotation.y = .49 + Math.sin(t * 1.4) * .3;
      duck.tick(t, dt);
    },
    tap() { duck?.squeak(); audio.chime('squeak'); },
    picks: () => duck?.root.visible ? [duck.root] : [],
    dispose: off,
  };
}
