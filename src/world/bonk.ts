/* Bonk! Two sides of a big round rug: your wagon toys on the left, theirs on the right. Each side
 * has its four levels (a puddle for the Tub, the rug for the Grass, clouds for the Sky, star rings
 * for the Moon). A bonk is a squishy ball that arcs across; a toy that is out of hearts goes poof. */
import * as THREE from 'three';
import type { Stage } from './world';
import { world } from './world';
import { Crowd } from './crowd';
import { jumboDie } from './die';
import { ROW, steps } from './risers';
import { P, plastic, geo, part, burstSprite, wordSprite, confetti, tween, ease, heartGeo, reducedMotion } from './kit';
import { makeToy, type ToyCtl } from './toys';
import { ricochet } from '../play/network-track';
import { popUps } from './popups';
import { arena } from '../play/network-finish';
import type { Realm } from '../lore';

export interface BonkUnit { id: string; type: number; realm: Realm; mat: boolean; health: number; max: number; sleep: boolean; hidden: boolean }
export interface BonkStage extends Stage {
  set(ours: BonkUnit[], theirs: BonkUnit[], o: { oursName?: string; theirsName?: string }): void;
  roll(): void;
  fit(width:number, labels:boolean): void;
  mark(kind: 'a' | 't', id: string | null): void;
  /** A bonk from `from` at `to`; with `blocker`, that toy hops in front of `to` and takes the ball. */
  strike(from: string, to: string, o: { miss?: boolean; mine?: boolean; blocker?: string; departing?: string[]; done?: () => void }): void;
  /** A bonk back (a counter): a smaller, quicker ball from a defender to the striker. */
  counter(from: string, to: string, done?: () => void): void;
  pop(id: string, text: string, tone: 'hit' | 'miss' | 'guard' | 'fell'): void;
  fell(id: string): void;
  anchor(id: string): THREE.Vector3 | null;
}

export function bonkStage(on: { pick: (id: string | null) => void; hover?: (id: string | null) => void }): BonkStage {
  const group = new Crowd();
  // the rug: a big round braided mat, blue on our side and red on theirs
  const rug = new THREE.Group(); group.add(rug);
  rug.add(part(geo.cyl(9.6, 9.8, 0.3, 80), plastic(P.sun), 0, -0.16, 0));
  const fabric = arena(1024);
  const cloth = part(geo.disc(9.283, 96), new THREE.MeshStandardMaterial({map: fabric, roughness: .89}), 0, .034);
  cloth.rotation.x = -Math.PI/2; cloth.castShadow = false;
  rug.add(cloth, part(geo.ring(9.401,.179,84),plastic(P.sun)).rotateX(Math.PI/2),
    part(geo.cyl(9.77,9.54,.183,72),plastic(P.ink),0,-.395));
  const levels = new THREE.Group(); rug.add(levels);
  let die: ReturnType<typeof jumboDie> | undefined;
  let game: ReturnType<typeof popUps> | undefined;
  let tagOurs: THREE.Sprite | null = null, tagTheirs: THREE.Sprite | null = null;

  const toys = new Map<string, { ctl: ToyCtl; u: BonkUnit; side: number; hearts: THREE.Group }>();
  const root = new THREE.Group(); group.add(root);
  // Live results reach the action buttons immediately. Hold the last
  // picture until the ball and any counters reach their actual targets.
  const departing = new Set<string>();
  let latest: Parameters<BonkStage['set']> | undefined;
  let flights = 0;
  function settle() {
    if (flights || departing.size || !latest || world.current !== stage) return;
    const args = latest;
    latest = undefined;
    stage.set(...args);
  }
  let markA: string | null = null, markT: string | null = null;
  const ringA = part(geo.ring(0.66, 0.07, 40), plastic(P.sun, { glow: 1 }), 0, 0.06, 0); ringA.rotation.x = Math.PI / 2; ringA.visible = false; group.add(ringA);
  const ringT = part(geo.ring(0.66, 0.07, 40), plastic(P.red, { glow: 0.8 }), 0, 0.06, 0); ringT.rotation.x = Math.PI / 2; ringT.visible = false; group.add(ringT);
  // a dashed arc from striker to mark: where the ball will go
  const dots: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const d = part(geo.ball(8), plastic(P.white, { glow: 0.5 }), 0, 0, 0, 0.06); d.visible = false; dots.push(d); group.add(d); }

  function heartRow(u: BonkUnit) {
    const g = new THREE.Group();
    const n = Math.max(1, u.max);
    const columns = n > 6 ? Math.ceil(n/2) : n;
    const space = Math.min(.247, 1.12 / columns);
    const label = part(geo.box(1,.265,.06,.026),plastic(P.white),0,n > columns ? space/2 : 0,-.053,
      columns*space+.046, (n > columns ? .242+space : .242)/.265, 1);
    label.castShadow=label.receiveShadow=false; g.add(label);
    for (let i = 0; i < n; i++) {
      const hp = i < u.health, col = i % columns;
      const count = i < columns ? columns : n-columns;
      const m = part(heartGeo(), plastic(hp ? P.red : 0xF4C7CE, { glow: hp ? .15 : 0 }),
        (col - (count - 1)/2)*space, i < columns ? 0 : space, 0, space*.79);
      m.castShadow=false; g.add(m);
    }
    return g;
  }
  function posFor(u: BonkUnit, i: number, n:number, side: number): THREE.Vector3 {
    const R = ROW[u.realm];
    // Keep every team on its half of the rug. At capacity, stagger
    // the feet in depth as well as spacing them across the row.
    const spacing = Math.min(1.631, (u.realm==='tub'?5.275:5.834) / Math.max(1,n-1));
    const x = side * (1.311 + i * spacing + (u.realm==='tub'?.179:0));
    const z = R.z + (i % 2 ? 1 : -1) * (n > 5 ? .298 : .122);
    return new THREE.Vector3(x, R.y, z);
  }
  const size = new Map<string,number>();
  function place(list: BonkUnit[], side: number) {
    const rows = new Map<Realm, BonkUnit[]>();
    for (const u of list) (rows.get(u.realm) || rows.set(u.realm, []).get(u.realm)!).push(u);
    // their Bear and ours stand nearest the middle
    for (const r of rows.values()) r.sort((a, b) => (a.type === 1 ? -1 : 0) - (b.type === 1 ? -1 : 0) || (a.mat ? 1 : 0) - (b.mat ? 1 : 0) || a.type - b.type);
    const out = new Map<string, THREE.Vector3>();
    for (const r of rows.values()) r.forEach((u, i) => {
      out.set(u.id, posFor(u, i, r.length, side));
      size.set(u.id, Math.min(1, 6.019 / r.length));
    });
    return out;
  }

  /** A hug-shield: a see-through purple bubble that pops up round a blocker and fades. */
  function shield(at: THREE.Vector3, h: number) {
    const m = new THREE.Mesh(geo.ball(28), new THREE.MeshPhysicalMaterial({ color: P.plum, transparent: true, opacity: 0.45, roughness: 0.1, clearcoat: 1, depthWrite: false }));
    m.position.copy(at); group.add(m);
    const r = Math.max(0.7, h * 0.8);
    tween(0.7, (k) => { m.scale.setScalar(r * (k < 0.3 ? ease.back(k / 0.3) : 1 + (k - 0.3) * 0.25)); (m.material as THREE.MeshPhysicalMaterial).opacity = 0.45 * (k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5); }, { ease: ease.lin, done: () => { group.remove(m); (m.material as THREE.Material).dispose(); } });
  }

  const start = new THREE.Vector3(), end = new THREE.Vector3();
  const stage: BonkStage = {
    group,
    view: { pos: new THREE.Vector3(0, 9, 21), look: new THREE.Vector3(0, 1.4, 0), fitWidth: 16, fitHeight: 9 },
    spin: false,
    roll() { die?.roll(); },
    fit(width, labels) {
      stage.view.fitWidth = 19.15 * innerWidth / Math.max(1,width);
      if (tagOurs) tagOurs.visible=labels;
      if (tagTheirs) tagTheirs.visible=labels;
    },
    tick(t, dt) {
      if (game?.group.visible) { game.tick(t, dt); return; }
      die?.tick(t, dt);
      for (const { ctl, hearts } of toys.values()) { ctl.tick(t, dt); hearts.rotation.y = -ctl.root.rotation.y + Math.sin(t * 2) * 0.25; }
      for (const [ring, id] of [[ringA, markA], [ringT, markT]] as const) {
        const tt = id ? toys.get(id) : undefined;
        ring.visible = !!tt;
        if (tt) { ring.position.copy(tt.ctl.root.position); ring.position.y += 0.05; ring.rotation.z = t * (ring === ringA ? 1 : -1); ring.scale.setScalar(tt.ctl.root.scale.x * (1 + Math.sin(t * 5) * 0.06)); }
      }
      // the aim: a hop of dots from striker to mark
      const a = markA ? toys.get(markA) : undefined, b = markT ? toys.get(markT) : undefined;
      if (a && b) {
        start.copy(a.ctl.root.position); start.y += a.ctl.height * a.ctl.root.scale.y * .7;
        end.copy(b.ctl.root.position); end.y += b.ctl.height * b.ctl.root.scale.y * .6;
      }
      const gap = start.distanceTo(end);
      dots.forEach((d, i) => {
        d.visible = !!a && !!b;
        if (!a || !b) return;
        const k = ((i / dots.length) + t * 0.25) % 1;
        d.position.lerpVectors(start, end, k);
        d.position.y += Math.sin(k * Math.PI) * Math.min(2 + gap * .12, 8.187 - Math.max(start.y,end.y));
      });
      for (const { ctl, u } of toys.values()) if (u.realm === 'sky' || u.realm === 'moon') ctl.body.position.y += Math.sin(t * 1.5 + ctl.root.position.x) * 0.05;
    },
    guide: () => game?.group.visible ? game.guide() : null,
    pickables: () => game?.group.visible ? game.hits : die?.root.visible ? [root,die.root] : [root],
    onPick(id) {
      if (game?.group.visible) { if (id != null) game.press(Number(id)); return; }
      if (id && !departing.has(id)) on.pick(id);
    },
    onHover: (id) => { if(game?.group.visible) game.hover(id==null?-1:Number(id)); else on.hover?.(id); },
    set(ours, theirs, o) {
      if (flights || departing.size) { latest = [ours,theirs,o]; return; }
      const empty = !o.oursName && !o.theirsName && !ours.length && !theirs.length;
      if (empty && !game) { game = popUps(); group.add(game.group); }
      if (game) game.group.visible = empty;
      stage.sweep = empty ? game?.touch : undefined;
      levels.visible = !empty;
      if (!empty && !levels.children.length) levels.add(steps());
      const open = !!o.oursName && !o.theirsName;
      if (open && !die) { die = jumboDie(); group.add(die.root); }
      if (die) die.root.visible = open;
      if (levels.children.length) levels.children[0].children[1].visible = !open;
      size.clear();
      rug.scale.z = empty ? .841 : 1;
      stage.view.fitHeight = empty ? 12.3 : 13.926;
      stage.view.look.y = empty ? 1.4 : 2.594;
      stage.view.pos.y = empty ? 9 : 10.761;
      if (world.current === stage) world.aim(stage.view.pos,stage.view.look);
      const want = new Map<string, { u: BonkUnit; side: number; pos: THREE.Vector3 }>();
      const po = place(ours, -1), pt = place(theirs, 1);
      for (const u of ours) want.set(u.id, { u, side: -1, pos: po.get(u.id)! });
      for (const u of theirs) want.set(u.id, { u, side: 1, pos: pt.get(u.id)! });
      for (const [id, t] of toys) if (!want.has(id)) { root.remove(t.ctl.root); t.ctl.dispose(); toys.delete(id); }
      for (const [id, w] of want) {
        let t = toys.get(id);
        if (!t) {
          const ctl = makeToy(w.u.type); ctl.root.userData.pick = id;
          ctl.root.rotation.y = -w.side * .758;
          root.add(ctl.root);
          const hearts = heartRow(w.u); ctl.root.add(hearts);
          t = { ctl, u: w.u, side: w.side, hearts };
          toys.set(id, t);
        } else if (t.u.health !== w.u.health || t.u.max !== w.u.max) {
          t.ctl.root.remove(t.hearts); t.hearts = heartRow(w.u); t.ctl.root.add(t.hearts);
        }
        t.u = w.u;
        t.ctl.root.position.copy(w.pos);
        t.ctl.root.scale.setScalar(size.get(id)!);
        t.hearts.position.y = t.ctl.height + .188;
        t.hearts.position.z = .011;
        t.ctl.look({ sleep: w.u.sleep, hidden: w.u.hidden, picked: id === markA });
      }
      for (const [old, name, side] of [[tagOurs, o.oursName, -1], [tagTheirs, o.theirsName, 1]] as const) {
        if (old) { group.remove(old); old.material.map?.dispose(); old.material.dispose(); }
        const s = name ? wordSprite(name, { bg: side < 0 ? '#0077C8' : '#E4002B', fg: '#FFFFFF', size: 0.62 }) : null;
        if (s) {
          if (s.scale.x > 6.2) s.scale.multiplyScalar(6.2 / s.scale.x);
          s.position.set(side * 4.67, 7.876, -2.3); group.add(s);
        }
        if (side < 0) tagOurs = s; else tagTheirs = s;
      }
      group.arrange(toys, levels, ...dots);
    },
    mark(kind, id) {
      if (id && id !== (kind === 'a' ? markA : markT)) toys.get(id)?.ctl.squash(.737);
      if (kind === 'a') { const was = markA; markA = id; for (const x of [was, id]) { const t = x ? toys.get(x) : undefined; if (t) t.ctl.look({ sleep: t.u.sleep, hidden: t.u.hidden, picked: x === markA }); } }
      else markT = id;
      group.focus = markA; group.other = markT;
    },
    strike(from, to, o) {
      for (const id of o.departing ?? []) if (toys.has(id)) departing.add(id);
      const a = toys.get(from), b = toys.get(to), g = o.blocker ? toys.get(o.blocker) : undefined;
      if (!a || !b) { o.done?.(); return; }
      flights++;
      a.ctl.squash(0.6);
      const p0 = a.ctl.root.position.clone().add(new THREE.Vector3(0, a.ctl.height * a.ctl.root.scale.y * 0.7, 0));
      let p1 = b.ctl.root.position.clone().add(new THREE.Vector3(0, b.ctl.height * b.ctl.root.scale.y * 0.55, 0));
      // the hugging pal: it hops out to a spot just in front of the toy it hugs and catches the ball there
      let guardBack: (() => void) | null = null;
      if (g && !o.miss) {
        const home = g.ctl.root.position.clone(), r = g.ctl.root;
        const toward = new THREE.Vector3().subVectors(a.ctl.root.position, b.ctl.root.position).setY(0).normalize();
        const spot = b.ctl.root.position.clone().addScaledVector(toward, 1.1); spot.y = home.y;
        tween(0.5, (k) => { r.position.lerpVectors(home, spot, k); r.position.y = home.y + Math.sin(k * Math.PI) * 1.1; }, { ease: ease.inOut });
        p1 = spot.clone().add(new THREE.Vector3(0, g.ctl.height * g.ctl.root.scale.y * 0.55, 0));
        guardBack = () => tween(0.6, (k) => { r.position.lerpVectors(spot, home, k); r.position.y = home.y + Math.sin(k * Math.PI) * 0.8; }, { ease: ease.inOut, delay: 0.35 });
      }
      const missTo = p1.clone().add(new THREE.Vector3((b.side) * 2.5, 2.5, 1.5));
      const ballM = part(geo.ball(20), plastic(o.mine ? P.sun : P.peach, { glow: 0.25 }), p0.x, p0.y, p0.z, 0.24);
      group.add(ballM);
      // The actual result fixes the destination before the first bounce. For an
      // evasion it sails by above the toy. A hugging pal catches it at its spot.
      const end = o.miss ? p1.clone().add(new THREE.Vector3(0, b.ctl.height * b.ctl.root.scale.y * .6 + .57, 0)) : p1;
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
        if (world.current !== stage) return;
        if (o.miss) {
          tween(0.6, (k) => { ballM.position.lerpVectors(end, missTo, k); ballM.position.y += Math.sin(k * Math.PI) * 1.2; }, { done: () => group.remove(ballM) });
        } else if (g) {
          // blocked: the pal takes it behind a purple hug-shield, and the ball bounces off
          g.ctl.squash(1.3);
          shield(p1, g.ctl.height * g.ctl.root.scale.y);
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
        flights--;
        settle();
        o.done?.();
      } });
    },
    counter(from, to, done) {
      const a = toys.get(from), b = toys.get(to);
      if (!a || !b) { done?.(); return; }
      a.ctl.squash(0.8);
      const p0 = a.ctl.root.position.clone().add(new THREE.Vector3(0, a.ctl.height * a.ctl.root.scale.y * 0.7, 0));
      const p1 = b.ctl.root.position.clone().add(new THREE.Vector3(0, b.ctl.height * b.ctl.root.scale.y * 0.55, 0));
      const ballM = part(geo.ball(16), plastic(P.plum, { glow: 0.35 }), p0.x, p0.y, p0.z, 0.17);
      group.add(ballM);
      const arc = 1.2 + p0.distanceTo(p1) * 0.08;
      tween(0.5, (k) => { ballM.position.lerpVectors(p0, p1, k); ballM.position.y += Math.sin(k * Math.PI) * arc; ballM.rotation.z = k * 14; }, { ease: ease.lin, done: () => {
        if (world.current !== stage) return;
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
      const y0 = r.position.y, s0 = r.scale.x;
      tween(0.9, (k) => { r.rotation.z = (t.side < 0 ? 1 : -1) * k * Math.PI * 0.5; r.position.y = y0 + Math.sin(k * Math.PI) * 0.8; }, { ease: ease.out, done: () => {
        if (world.current !== stage) return;
        confetti(group, r.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { n: 50, power: 3, stars: true });
        tween(0.3, (k) => r.scale.setScalar(Math.max(0.001, s0*(1 - k))), { done: () => {
          if (world.current !== stage || toys.get(id) !== t) return;
          root.remove(r); t.ctl.dispose(); toys.delete(id);
          departing.delete(id);
          group.arrange(toys, levels, ...dots);
          settle();
        } });
      } });
    },
    anchor(id) { const t = toys.get(id); return t ? t.ctl.root.position.clone().add(new THREE.Vector3(0, t.ctl.height + 0.7, 0)).applyMatrix4(group.matrixWorld) : null; },
    dispose() { group.release(); fabric.dispose(); for (const { ctl } of toys.values()) ctl.dispose(); },
  };
  return stage;
}
