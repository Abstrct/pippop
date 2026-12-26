/* A handful of pets at arm's length. IDs and picks stay in the big mobile's order. */
import * as T from 'three';
import { cast, cord, joint, oval, sides } from './craft';
import { charm } from './charms';
import { P, confetti, geo, part, plastic, reducedMotion, sharedMaterial, starGeo } from './kit';
import type { SkyKid, SkyLayout } from './sky';

const spacing = 1.5, step = 1.62;
const beads = [0xff4965, P.sun, 0x27ddb8, P.blue, 0xb27cfd];
const milk = 0xfff4d1;

function bow(cols: number) {
  const span = (cols - 1) * spacing / 2 + .32;
  return cast('sky-bow-' + cols, g => {
    // Three candy-coloured arcs, with soft cloud stoppers at the ends.
    for (const [i, color] of [0x16a8d3, P.sun, 0xff466e].entries()) {
      const h = .1 * i;
      g.add(cord(color, .062, [[-span, -.14 + h, -.12], [-span * .58, .06 + h, -.12],
        [0, .14 + h, -.12], [span * .58, .06 + h, -.12], [span, -.14 + h, -.12]], 32));
    }
    for (const s of sides) {
      const x = span * s;
      g.add(oval(P.white, x, 0, 0, .224, .23, .21),
        oval(P.white, x + s * .19, -.08, .01, .17, .14, .14),
        oval(P.white, x - s * .2, -.068, 0, .184, .173, .145),
        oval(P.white, x, -.124, .055, .28, .14, .16));
      for (let j = 1; j < span / .25; j++) {
        const f = j / (span / .25);
        g.add(oval(milk, s * span * f, .338 - .28 * f * f, -.065, .026, .026, .023, 8));
      }
    }
    g.add(part(geo.cyl(.015, .015, 12, 8), plastic(milk), 0, 6, -.04),
      part(geo.ring(.084, .023, 24), plastic(P.peach), 0, .56, -.04),
      oval(P.pink, 0, .72, -.04, .061), oval(P.sun, 0, .842, -.04, .041));
  });
}

function sunshine() {
  const star = cast('sky-sun', g => {
    g.add(part(starGeo(), plastic(P.sun)),
      part(geo.smile(), plastic(0x4a2043), 0, -.04, .138, .067).rotateZ(Math.PI));
    for (const s of sides) {
      g.add(oval(0x431d38, .136 * s, .031, .136, .037, .052, .028),
        oval(P.white, .136 * s - .01, .05, .159, .014),
        oval(0xff6080, .179 * s, -.043, .133, .045, .031, .012));
    }
  });
  star.userData.pick = 'star';
  return star;
}

interface Pendant {
  i: number; pivot: T.Group; toy: ReturnType<typeof charm>; parent?: Pendant; hit: T.Mesh;
  size: number; phase: number; pop: number; sleepy: boolean;
}

export function nearby() {
  const root = new T.Group(), rack = joint(root);
  const sun = sunshine();
  const view = { pos: new T.Vector3(0, 0, 4), look: new T.Vector3(), fitWidth: 0, fitHeight: 0 };
  const hanging: Pendant[] = [];
  const hits: T.Mesh[] = [];
  let last: SkyKid[] | undefined, layout = '', age = 0, sincePat = Infinity, squeeze = 0;
  function arrange(kids: SkyKid[], { start, cols, rows, compact }: SkyLayout, sel: number | null) {
    const key = [start, cols, rows, sel, compact].join(':');
    if (last === kids && key === layout) return;
    last = kids; layout = key;
    rack.clear(); hits.length = hanging.length = 0;
    const focus = sel !== null;
    const solo = focus && (compact || kids.length < 3);
    const count = focus ? (solo ? 1 : 3) : Math.min(kids.length - start, cols * rows);
    rows = focus ? 1 : Math.ceil(count / cols);
    cols = focus ? (solo ? 2 : 3) : Math.max(2, Math.min(cols, count));
    const toSeat = focus ? 1.45 : 1.05;
    const bottom = toSeat + (rows - 1) * step + (focus ? 1.02 : .72);
    // At phone landscape height the canopy sits above the crop, leaving room for hands.
    const canopy = !compact || (!focus && cols > 2);
    const top = canopy ? .83 : focus ? -.38 : -.22;
    const y = (bottom - top) / 2;
    view.fitWidth = cols * spacing + .16;
    view.fitHeight = bottom + top;
    if (canopy) {
      const arch = bow(cols);
      arch.position.y = y;
      sun.position.set(0, y + .14, .08);
      sun.scale.setScalar(.83);
      rack.add(arch, sun);
    }

    age = squeeze = 0; sincePat = Infinity;
    const invisible = sharedMaterial('sky-hit', () => new T.MeshBasicMaterial({ visible: false }));
    for (let j = 0; j < count; j++) {
      const row = Math.floor(j / cols);
      const column = focus ? [0, -1, 1][j] : j % cols - (Math.min(cols, count - row * cols) - 1) / 2;
      const i = sel === null ? start + j : (sel + column + kids.length) % kids.length;
      const kid = kids[i], size = focus ? j === 0 ? 1.65 : .84 : 1;
      const x = column * spacing;
      if (!canopy && row === 0) rack.add(part(geo.cyl(.018, .018, 10, 8), plastic(milk), x, y + 5, -.045));
      const length = focus && j > 0 ? 1.04 : toSeat;
      const pivot = joint(rack, x, y - step * row, 0);
      // Each lower string follows the platform above it. An odd last row can
      // also hang directly from the arch, in the gaps between columns.
      const parent = row ? hanging.slice((row - 1) * cols, row * cols).find(p => p.pivot.position.x === x) : undefined;
      if (row && !parent) rack.add(part(geo.cyl(.015, .015, 1, 6), plastic(milk), x, y - step * row / 2, -.07, 1, step * row, 1));
      const bead = kid.coat % beads.length;
      const inner = Math.abs(column) <= .5;
      const thread = cast('sky-bead-' + bead + (inner ? '-inner' : ''), g => {
        g.add(part(geo.cyl(.018, .018, inner ? 1.12 : 1, 8), plastic(milk), 0, inner ? -.36 : -.42, -.045),
          oval(P.peach, 0, -.107, -.035, .065, .04, .065, 10),
          oval(beads[bead], 0, -.222, -.035, .096, .096, .096, 12),
          oval(milk, 0, -.342, -.035, .052, .052, .052, 10));
      });
      if (focus && j === 0) thread.position.y = -.16;
      thread.castShadow = false;
      pivot.add(thread);
      const toy = charm(kid.coat, kid.color, kid.sleepy, kid.rich, kid.me);
      const hit = part(geo.ball(12), invisible, 0, 0, 0, .64, .65, .45);
      hit.userData.pick = String(i);
      hit.castShadow = hit.receiveShadow = false;
      toy.add(hit);
      toy.position.y = -length;
      toy.scale.setScalar(size);
      pivot.add(toy);
      hanging.push({ i, pivot, toy, parent, hit, size, phase: i * 2.34, pop: 0, sleepy: kid.sleepy });
      hits.push(hit);
    }
    if (canopy) hits.push(sun);
  }
  function tick(t: number, dt: number, hover: number | null, wave: (i: number) => number) {
    const still = reducedMotion();
    age = still ? 2 : age + dt;
    squeeze = Math.max(0, squeeze - dt * 1.42);
    sincePat += dt;
    const bounce = still ? 0 : Math.max(0, 1 - sincePat * 1.35);
    sun.rotation.z = still ? 0 : .08 * Math.sin(t * 1.6) + bounce * Math.sin(bounce * 12) * .48;
    for (let j = 0; j < hanging.length; j++) {
      const p = hanging[j], u = t * 1.6 + p.phase;
      const entrance = Math.max(0, age - j * .032);
      const delay = sincePat - .062 * j;
      const tap = still || delay < 0 ? 0 : Math.max(0, 1 - delay * 1.35);
      const swing = Math.cos(entrance * 10) * Math.exp(-entrance * 5);
      if (p.parent) {
        const upper = p.parent.pivot;
        p.pivot.position.x = upper.position.x + Math.sin(upper.rotation.z) * 1.5;
      }
      const pat = !still && j === 0 ? squeeze : 0;
      // Ringing the star wakes the row in order. Sleepy heads also peek out at
      // visitors one by one, and an awake pet occasionally blinks.
      const peek = hover === p.i || (delay >= 0 && delay < 2.4) || (!still && (t + p.phase * 1.21) % 7 < 4.2);
      const blink = !still && (t + p.phase) % 5.3 < .13;
      p.toy.react((j === 0 && squeeze > .48) || (p.sleepy ? peek : blink));
      p.pivot.rotation.z = still ? 0 : Math.sin(u) * .056 + swing * .15 + tap * Math.sin(tap * 11) * .25;
      p.toy.rotation.y = still ? 0 : .114 * Math.cos(u * .74) + pat * Math.sin(pat * 12) * .43;
      const boost = hover === p.i ? .075 : wave(p.i) * .19;
      p.pop += (boost - p.pop) * (still ? 1 : 1 - Math.exp(-14 * dt));
      const size = p.size * (1 + p.pop - swing * .12);
      const squash = pat * Math.sin(pat * 14) * .13;
      p.toy.scale.set(size * (1 + squash), size * (1 - squash), size);
    }
  }
  function pat() {
    if (sincePat > .3) confetti(root, sun.position, { n: 10, power: 1.1, stars: true });
    sincePat = 0;
  }
  function cuddle() {
    const toy = hanging[0];
    if (squeeze < .62) {
      const at = root.worldToLocal(toy.hit.getWorldPosition(new T.Vector3()));
      confetti(root, at, { n: 10, power: 1.35, colors: [P.pink, P.sun, P.white], stars: true });
    }
    squeeze = 1;
  }
  function anchor(i: number) {
    return hanging.find(p => p.i === i)?.hit.getWorldPosition(new T.Vector3()) ?? null;
  }
  function guide() {
    const p = hanging[Math.floor(hanging.length / 2)];
    return p?.toy.localToWorld(new T.Vector3(0, -.41, .18)) ?? null;
  }
  return { root, view, arrange, tick, anchor, hits, pat, cuddle, guide };
}
