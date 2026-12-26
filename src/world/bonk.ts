/* Bonk! Two sides of a big round rug: your wagon toys on the left, theirs on the right. Each side
 * has its four levels (a puddle for the Tub, the rug for the Grass, clouds for the Sky, star rings
 * for the Moon). A bonk is a squishy ball that arcs across; a toy that is out of hearts goes poof. */
import * as THREE from 'three';
import type { Stage } from './world';
import { world } from './world';
import { P, plastic, felt, glass, geo, part, burstSprite, wordSprite, confetti, tween, ease, starGeo, heartGeo, reducedMotion } from './kit';
import { audio } from '../core/audio';
import { makeToy, type ToyCtl } from './toys';
import { ricochet } from '../play/network-track';
import { arena, detail, screw } from '../play/network-finish';
import type { Realm } from '../lore';

export interface BonkUnit { id: string; type: number; realm: Realm; mat: boolean; health: number; max: number; sleep: boolean; hidden: boolean }
export interface BonkStage extends Stage {
  set(ours: BonkUnit[], theirs: BonkUnit[], o: { oursName?: string; theirsName?: string }): void;
  mark(kind: 'a' | 't', id: string | null): void;
  /** A bonk from `from` at `to`; with `blocker`, that toy hops in front of `to` and takes the ball. */
  strike(from: string, to: string, o: { miss?: boolean; mine?: boolean; blocker?: string; done?: () => void }): void;
  /** A bonk back (a counter): a smaller, quicker ball from a defender to the striker. */
  counter(from: string, to: string, done?: () => void): void;
  pop(id: string, text: string, tone: 'hit' | 'miss' | 'guard' | 'fell'): void;
  fell(id: string): void;
  anchor(id: string): THREE.Vector3 | null;
}

const ROW: Record<Realm, { y: number; z: number }> = { tub: { y: 0.0, z: 2.9 }, grass: { y: 0.0, z: 1.0 }, sky: { y: 2.5, z: -0.6 }, moon: { y: 4.7, z: -2.0 } };

/** An empty rug is a pop-up toy. No opponent, timer or score. Each button stays down until
 * all three have been found. These buttons never enter the roster or the action handlers. */
function popUps() {
  const group = new THREE.Group();
  const hit = new THREE.MeshBasicMaterial({ visible: false });
  const buttons = [0x0985ff, P.sun, 0xff3763].map((color, i) => {
    const base = new THREE.Group(), head = new THREE.Group();
    base.position.set((i - 1) * 4.4, .12, i === 1 ? -1.6 : 2.7);
    base.userData.pick = String(i);
    const paint = plastic(color), eyes = plastic(P.ink);
    base.add(part(geo.cyl(1.72, 1.84, .54, 36), paint, 0, .31),
      part(geo.ring(1.42, .25, 40), plastic(P.cream), 0, .63).rotateX(Math.PI / 2),
      part(geo.cyl(1.42, 1.42, .12, 36), eyes, 0, .62), head);
    head.position.y = .68;
    head.add(part(geo.cyl(1.14, 1.14, 1.62, 36), paint, 0, .81),
      part(geo.ball(24), paint, 0, 1.62, 0, 1.14),
      part(geo.smile(), eyes, 0, 1.44, 1.14, .22).rotateZ(Math.PI),
      part(starGeo(), plastic(P.cream), 0, 2.46, .81, .56).rotateX(-.78));
    detail(head, 'popup-ears-' + i, p => {
      for (const s of [-1, 1]) {
        const tall = i === 1;
        if (i === 2) {
          p.add(part(geo.cone(.436, .812, 12), paint, s * .806, 2.482, 0).rotateZ(-s * .42),
            part(geo.cone(.224, .47, 10), plastic(P.pink), s * .831, 2.478, .187).rotateZ(-s * .42));
        } else {
          const x = s * (tall ? .546 : .85), y = tall ? 2.799 : 2.39;
          p.add(part(geo.ball(16), paint, x, y, 0, .379, tall ? .849 : .38, .339).rotateZ(-s * .308),
            part(geo.ball(12), plastic(0xffbdab), x, y, .219, .231, tall ? .592 : .228, .136).rotateZ(-s * .308));
        }
        p.add(part(geo.ball(12), eyes, s * .43, 1.78, 1.04, .125, .185, .09),
          part(geo.ball(8), plastic(P.white), s * .43 - .03, 1.85, 1.12, .042),
          part(geo.ball(12), plastic(0xff9f95), s * .73, 1.42, .86, .19, .11, .075).rotateY(s * .67),
          part(geo.ball(14), plastic(P.cream), s * .752, .291, .946, .266, .202, .253));
        for (let toe = -1; toe <= 1; toe++) {
          p.add(part(geo.ball(7), plastic(0xf3b698), s * .753 + toe * .106, .336, 1.18 - Math.abs(toe) * .028, .032, .061, .019));
        }
      }
      p.add(part(geo.ball(10), eyes, 0, 1.636, 1.169, .102,.071,.059));
    });
    detail(base, 'popup-base', p => {
      p.add(part(geo.cyl(1.83, 1.862, .092, 36), plastic(P.ink), 0, .106));
      for (let s = -1; s <= 1; s++) screw(p, s * .676, .326, 1.78 - s * s * .128, .092);
    });
    const target = new THREE.Mesh(geo.ball(10), hit);
    target.scale.set(1.61, 1.67, 1.55); target.position.y = 1.48; head.add(target);
    group.add(base);
    return { head, down: false, lift: 1 };
  });
  let reset = 0;
  return {
    group,
    guide() {
      const next = buttons.find(b => !b.down);
      return next ? next.head.localToWorld(new THREE.Vector3(0, 1.6, 1.14)) : null;
    },
    press(i: number) {
      const b = buttons[i];
      if (!b || b.down) return;
      b.down = true;
      const all = buttons.every(x => x.down);
      audio.chime(all ? 'yay' : 'boing');
      if (all) reset = .78;
      const point = b.head.parent!.position.clone(); point.y = 2.7;
      confetti(group, point, { n: all ? 46 : 12, stars: true, power: all ? 4.8 : 2.3 });
    },
    tick(t: number, dt: number) {
      if (reset > 0 && (reset -= dt) <= 0) for (const b of buttons) b.down = false;
      buttons.forEach((b, i) => {
        b.lift = reducedMotion() ? (b.down ? 0 : 1) : THREE.MathUtils.clamp(b.lift + dt * (b.down ? -5 : 2.8), 0, 1);
        b.head.scale.y = .04 + ease.back(b.lift) * (.99 + .065 * Math.sin(t * 3.6 + i * 2));
        b.head.rotation.y = (1 - i) * .3 + .1 * Math.sin(t * 2);
      });
    },
  };
}

export function bonkStage(on: { pick: (id: string | null) => void; hover?: (id: string | null) => void }): BonkStage {
  const group = new THREE.Group();
  // the rug: a big round braided mat, blue on our side and red on theirs
  const rug = new THREE.Group(); group.add(rug);
  rug.add(part(geo.cyl(9.6, 9.8, 0.3, 80), plastic(P.sun), 0, -0.16, 0));
  const fabric = arena(1024);
  const cloth = part(geo.disc(9.283, 96), new THREE.MeshStandardMaterial({map: fabric, roughness: .89}), 0, .034);
  cloth.rotation.x = -Math.PI/2; cloth.castShadow = false;
  rug.add(cloth, part(geo.ring(9.401,.179,84),plastic(P.sun)).rotateX(Math.PI/2),
    part(geo.cyl(9.77,9.54,.183,72),plastic(P.ink),0,-.395));
  // levels: puddles, clouds and star rings on both sides
  const levels = new THREE.Group(); rug.add(levels);
  let game: ReturnType<typeof popUps> | undefined;
  for (const s of [-1, 1]) {
    const puddle = part(geo.cyl(2.6, 2.6, 0.05, 40), glass(0x3cb8f0, 0.85), s * 4.2, 0.06, ROW.tub.z); puddle.scale.z = 0.45; levels.add(puddle);
    for (let i = 0; i < 6; i++) levels.add(part(geo.ball(12), felt(0xffffff), s * (2.0 + i * 0.9), ROW.sky.y - 0.25, ROW.sky.z + Math.sin(i * 2) * 0.3, 0.55, 0.28, 0.5));
    const hoop = part(geo.ring(2.6, 0.05, 48), plastic(P.plum), s * 4.2, ROW.moon.y - 0.15, ROW.moon.z); hoop.rotation.x = Math.PI / 2; hoop.scale.y = 0.5; levels.add(hoop);
    for (let i = 0; i < 5; i++) levels.add(part(starGeo(), plastic(P.sun, { glow: 0.3 }), s * (2.2 + i * 1.0), ROW.moon.y - 0.15, ROW.moon.z + (i % 2 ? 0.6 : -0.6), 0.22));
  }
  let tagOurs: THREE.Sprite | null = null, tagTheirs: THREE.Sprite | null = null;

  const toys = new Map<string, { ctl: ToyCtl; u: BonkUnit; side: number; hearts: THREE.Group }>();
  const root = new THREE.Group(); group.add(root);
  let markA: string | null = null, markT: string | null = null;
  const ringA = part(geo.ring(0.66, 0.07, 40), plastic(P.sun, { glow: 1 }), 0, 0.06, 0); ringA.rotation.x = Math.PI / 2; ringA.visible = false; group.add(ringA);
  const ringT = part(geo.ring(0.66, 0.07, 40), plastic(P.red, { glow: 0.8 }), 0, 0.06, 0); ringT.rotation.x = Math.PI / 2; ringT.visible = false; group.add(ringT);
  // a dashed arc from striker to mark: where the ball will go
  const dots: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const d = part(geo.ball(8), plastic(P.white, { glow: 0.5 }), 0, 0, 0, 0.06); d.visible = false; dots.push(d); group.add(d); }

  function heartRow(u: BonkUnit) {
    const g = new THREE.Group();
    const n = Math.max(1, u.max);
    for (let i = 0; i < n; i++) { const m = part(heartGeo(), plastic(i < u.health ? P.red : 0xF4C7CE, { glow: i < u.health ? 0.15 : 0 }), (i - (n - 1) / 2) * 0.22, 0, 0, 0.17); m.castShadow = false; g.add(m); }
    return g;
  }
  function posFor(u: BonkUnit, i: number, side: number): THREE.Vector3 {
    const R = ROW[u.realm];
    const x = side * (1.7 + i * 1.25 + (u.mat ? 0.6 : 0));
    const z = R.z + (u.mat ? -0.9 : 0) + (i % 2 ? 0.35 : -0.15);
    return new THREE.Vector3(x, R.y, z);
  }
  function place(list: BonkUnit[], side: number) {
    const rows = new Map<Realm, BonkUnit[]>();
    for (const u of list) (rows.get(u.realm) || rows.set(u.realm, []).get(u.realm)!).push(u);
    // their Bear and ours stand nearest the middle
    for (const r of rows.values()) r.sort((a, b) => (a.type === 1 ? -1 : 0) - (b.type === 1 ? -1 : 0) || (a.mat ? 1 : 0) - (b.mat ? 1 : 0) || a.type - b.type);
    const out = new Map<string, THREE.Vector3>();
    for (const r of rows.values()) r.forEach((u, i) => out.set(u.id, posFor(u, i, side)));
    return out;
  }

  /** A hug-shield: a see-through purple bubble that pops up round a blocker and fades. */
  function shield(at: THREE.Vector3, h: number) {
    const m = new THREE.Mesh(geo.ball(28), new THREE.MeshPhysicalMaterial({ color: P.plum, transparent: true, opacity: 0.45, roughness: 0.1, clearcoat: 1, depthWrite: false }));
    m.position.copy(at); group.add(m);
    const r = Math.max(0.7, h * 0.8);
    tween(0.7, (k) => { m.scale.setScalar(r * (k < 0.3 ? ease.back(k / 0.3) : 1 + (k - 0.3) * 0.25)); (m.material as THREE.MeshPhysicalMaterial).opacity = 0.45 * (k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5); }, { ease: ease.lin, done: () => { group.remove(m); (m.material as THREE.Material).dispose(); } });
  }

  const stage: BonkStage = {
    group,
    view: { pos: new THREE.Vector3(0, 9, 21), look: new THREE.Vector3(0, 1.4, 0), fitWidth: 16, fitHeight: 9 },
    spin: false,
    tick(t, dt) {
      if (game?.group.visible) { game.tick(t, dt); return; }
      for (const { ctl, hearts } of toys.values()) { ctl.tick(t, dt); hearts.rotation.y = -ctl.root.rotation.y + Math.sin(t * 2) * 0.25; }
      for (const [ring, id] of [[ringA, markA], [ringT, markT]] as const) {
        const tt = id ? toys.get(id) : undefined;
        ring.visible = !!tt;
        if (tt) { ring.position.copy(tt.ctl.root.position); ring.position.y += 0.05; ring.rotation.z = t * (ring === ringA ? 1 : -1); ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06); }
      }
      // the aim: a hop of dots from striker to mark
      const a = markA ? toys.get(markA) : undefined, b = markT ? toys.get(markT) : undefined;
      dots.forEach((d, i) => {
        d.visible = !!a && !!b;
        if (!a || !b) return;
        const k = ((i / dots.length) + t * 0.25) % 1;
        const p0 = a.ctl.root.position.clone().add(new THREE.Vector3(0, a.ctl.height * 0.7, 0)), p1 = b.ctl.root.position.clone().add(new THREE.Vector3(0, b.ctl.height * 0.6, 0));
        d.position.lerpVectors(p0, p1, k); d.position.y += Math.sin(k * Math.PI) * (2 + p0.distanceTo(p1) * 0.12);
      });
      for (const { ctl, u } of toys.values()) if (u.realm === 'sky' || u.realm === 'moon') ctl.body.position.y += Math.sin(t * 1.5 + ctl.root.position.x) * 0.05;
    },
    guide: () => game?.group.visible ? game.guide() : null,
    pickables: () => game?.group.visible ? [game.group] : [root],
    onPick(id) {
      if (game?.group.visible) { if (id != null) game.press(Number(id)); return; }
      on.pick(id);
    },
    onHover: (id) => on.hover?.(id),
    set(ours, theirs, o) {
      const empty = !o.oursName && !o.theirsName && !ours.length && !theirs.length;
      if (empty && !game) { game = popUps(); group.add(game.group); }
      if (game) game.group.visible = empty;
      levels.visible = !empty;
      stage.view.fitHeight = empty ? 13.8 : 10.5;
      const want = new Map<string, { u: BonkUnit; side: number; pos: THREE.Vector3 }>();
      const po = place(ours, -1), pt = place(theirs, 1);
      for (const u of ours) want.set(u.id, { u, side: -1, pos: po.get(u.id)! });
      for (const u of theirs) want.set(u.id, { u, side: 1, pos: pt.get(u.id)! });
      for (const [id, t] of toys) if (!want.has(id)) { root.remove(t.ctl.root); t.ctl.dispose(); toys.delete(id); }
      for (const [id, w] of want) {
        let t = toys.get(id);
        if (!t) {
          const ctl = makeToy(w.u.type); ctl.root.userData.pick = id;
          ctl.root.rotation.y = w.side < 0 ? Math.PI / 2 - 0.35 : -Math.PI / 2 + 0.35;
          root.add(ctl.root);
          const hearts = heartRow(w.u); hearts.position.y = ctl.height + 0.35; ctl.root.add(hearts);
          t = { ctl, u: w.u, side: w.side, hearts };
          toys.set(id, t);
        } else if (t.u.health !== w.u.health || t.u.max !== w.u.max) {
          t.ctl.root.remove(t.hearts); t.hearts = heartRow(w.u); t.hearts.position.y = t.ctl.height + 0.35; t.ctl.root.add(t.hearts);
        }
        t.u = w.u;
        t.ctl.root.position.copy(w.pos);
        t.ctl.look({ sleep: w.u.sleep, hidden: w.u.hidden, picked: id === markA });
      }
      for (const [old, name, side] of [[tagOurs, o.oursName, -1], [tagTheirs, o.theirsName, 1]] as const) {
        if (old) { group.remove(old); old.material.map?.dispose(); old.material.dispose(); }
        const s = name ? wordSprite(name, { bg: side < 0 ? '#0077C8' : '#E4002B', fg: '#FFFFFF', size: 0.62 }) : null;
        if (s) { s.position.set(side * 5.2, 7.0, -1.5); group.add(s); }
        if (side < 0) tagOurs = s; else tagTheirs = s;
      }
    },
    mark(kind, id) {
      if (kind === 'a') { const was = markA; markA = id; for (const x of [was, id]) { const t = x ? toys.get(x) : undefined; if (t) t.ctl.look({ sleep: t.u.sleep, hidden: t.u.hidden, picked: x === markA }); } }
      else markT = id;
    },
    strike(from, to, o) {
      const a = toys.get(from), b = toys.get(to), g = o.blocker ? toys.get(o.blocker) : undefined;
      if (!a || !b) { o.done?.(); return; }
      a.ctl.squash(0.6);
      const p0 = a.ctl.root.position.clone().add(new THREE.Vector3(0, a.ctl.height * 0.7, 0));
      let p1 = b.ctl.root.position.clone().add(new THREE.Vector3(0, b.ctl.height * 0.55, 0));
      // the hugging pal: it hops out to a spot just in front of the toy it hugs and catches the ball there
      let guardBack: (() => void) | null = null;
      if (g && !o.miss) {
        const home = g.ctl.root.position.clone(), r = g.ctl.root;
        const toward = new THREE.Vector3().subVectors(a.ctl.root.position, b.ctl.root.position).setY(0).normalize();
        const spot = b.ctl.root.position.clone().addScaledVector(toward, 1.1); spot.y = home.y;
        tween(0.5, (k) => { r.position.lerpVectors(home, spot, k); r.position.y = home.y + Math.sin(k * Math.PI) * 1.1; }, { ease: ease.inOut });
        p1 = spot.clone().add(new THREE.Vector3(0, g.ctl.height * 0.55, 0));
        guardBack = () => tween(0.6, (k) => { r.position.lerpVectors(spot, home, k); r.position.y = home.y + Math.sin(k * Math.PI) * 0.8; }, { ease: ease.inOut, delay: 0.35 });
      }
      const missTo = p1.clone().add(new THREE.Vector3((b.side) * 2.5, 2.5, 1.5));
      const ballM = part(geo.ball(20), plastic(o.mine ? P.sun : P.peach, { glow: 0.25 }), p0.x, p0.y, p0.z, 0.24);
      group.add(ballM);
      // The actual result fixes the destination before the first bounce. For an
      // evasion it sails by above the toy. A hugging pal catches it at its spot.
      const end = o.miss ? p1.clone().add(new THREE.Vector3(0, b.ctl.height * .6 + .57, 0)) : p1;
      const track = reducedMotion() ? null : ricochet(group);
      if (track) {
        const size = THREE.MathUtils.clamp(Math.abs(p0.x - p1.x) / 6, .57, 1.14);
        track.root.position.lerpVectors(p0, p1, .5).add(new THREE.Vector3(0, .64, .27));
        track.root.scale.set(b.side * size, size, size);
      }
      tween(track ? 1.41 : .75, (k) => {
        if (track) track.run(ballM, p0, end, k);
        else ballM.position.lerpVectors(p0, end, k);
      }, { ease: ease.lin, done: () => {
        track?.root.removeFromParent();
        if (o.miss) {
          tween(0.6, (k) => { ballM.position.lerpVectors(end, missTo, k); ballM.position.y += Math.sin(k * Math.PI) * 1.2; }, { done: () => group.remove(ballM) });
        } else if (g) {
          // blocked: the pal takes it behind a purple hug-shield, and the ball bounces off
          g.ctl.squash(1.3);
          shield(p1, g.ctl.height);
          confetti(group, p1, { n: 14, power: 1.6, colors: [P.plum, P.pink, P.white] });
          world.rumble(0.25);
          const off = p1.clone().add(new THREE.Vector3(a.side * 1.6, 1.8, 0.8));
          tween(0.45, (k) => { ballM.position.lerpVectors(p1, off, k); ballM.scale.setScalar(0.24 * (1 - k)); }, { done: () => group.remove(ballM) });
          guardBack?.();
        } else {
          b.ctl.squash(1.2);
          confetti(group, p1, { n: 18, power: 1.8 });
          world.rumble(0.35);
          tween(0.25, (k) => ballM.scale.setScalar(0.24 * (1 - k)), { done: () => group.remove(ballM) });
        }
        o.done?.();
      } });
    },
    counter(from, to, done) {
      const a = toys.get(from), b = toys.get(to);
      if (!a || !b) { done?.(); return; }
      a.ctl.squash(0.8);
      const p0 = a.ctl.root.position.clone().add(new THREE.Vector3(0, a.ctl.height * 0.7, 0));
      const p1 = b.ctl.root.position.clone().add(new THREE.Vector3(0, b.ctl.height * 0.55, 0));
      const ballM = part(geo.ball(16), plastic(P.plum, { glow: 0.35 }), p0.x, p0.y, p0.z, 0.17);
      group.add(ballM);
      const arc = 1.2 + p0.distanceTo(p1) * 0.08;
      tween(0.5, (k) => { ballM.position.lerpVectors(p0, p1, k); ballM.position.y += Math.sin(k * Math.PI) * arc; ballM.rotation.z = k * 14; }, { ease: ease.lin, done: () => {
        b.ctl.squash(1);
        confetti(group, p1, { n: 10, power: 1.3, colors: [P.plum, P.sun] });
        tween(0.2, (k) => ballM.scale.setScalar(0.17 * (1 - k)), { done: () => group.remove(ballM) });
        done?.();
      } });
    },
    pop(id, text, tone) {
      const t = toys.get(id); if (!t) return;
      const fill = tone === 'hit' ? '#FFC72C' : tone === 'fell' ? '#FF8FB1' : tone === 'guard' ? '#B58BDB' : '#FFFFFF';
      const fg = tone === 'miss' ? '#0077C8' : '#E4002B';
      const s = burstSprite(text, fill, fg);
      const at = t.ctl.root.position.clone().add(new THREE.Vector3(0, t.ctl.height + 0.9, 0));
      s.position.copy(at); group.add(s);
      tween(1.4, (k) => { const pop = k < 0.2 ? ease.back(k / 0.2) : 1; s.scale.setScalar(1.6 * pop); s.position.y = at.y + k * 0.8; (s.material as THREE.SpriteMaterial).opacity = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1; }, { ease: ease.lin, done: () => { group.remove(s); s.material.map?.dispose(); s.material.dispose(); } });
    },
    fell(id) {
      const t = toys.get(id); if (!t) return;
      const r = t.ctl.root;
      const y0 = r.position.y;
      tween(0.9, (k) => { r.rotation.z = (t.side < 0 ? 1 : -1) * k * Math.PI * 0.5; r.position.y = y0 + Math.sin(k * Math.PI) * 0.8; }, { ease: ease.out, done: () => {
        confetti(group, r.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { n: 50, power: 3, stars: true });
        tween(0.3, (k) => r.scale.setScalar(Math.max(0.001, 1 - k)), { done: () => { root.remove(r); t.ctl.dispose(); toys.delete(id); } });
      } });
    },
    anchor(id) { const t = toys.get(id); return t ? t.ctl.root.position.clone().add(new THREE.Vector3(0, t.ctl.height + 0.7, 0)).applyMatrix4(group.matrixWorld) : null; },
    dispose() { fabric.dispose(); for (const { ctl } of toys.values()) ctl.dispose(); },
  };
  return stage;
}
