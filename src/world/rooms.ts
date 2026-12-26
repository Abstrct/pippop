/* The other rooms of the toy box: the Fridge (every club's juice jar), the Shelf (every toy you can
 * make, in its cubby). */
import * as THREE from 'three';
import { world, type Stage } from './world';
import { P, plastic, felt, glass, geo, part, starGeo, wordSprite, reducedMotion, blob, confetti, tween, ease } from './kit';
import { makeToy, type ToyCtl } from './toys';
import { audio } from '../core/audio';

/* ── the Fridge ── */
export interface Jar { id: string; color: string; fill: number; ours: boolean; mine: boolean; label: string }
export interface FridgeStage extends Stage { set(jars: Jar[], cup: number): void; select(id: string | null): void; pour(id: string, out?: boolean): void }

// One little face print shared by all the jars, fruit and the sippy cup.
function smilePrint() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 80;
  const x = c.getContext('2d')!;
  for (const side of [-1, 1]) {
    const eye = 64 + side * 29;
    x.fillStyle = '#ff7190'; x.beginPath(); x.ellipse(64 + side * 46, 44, 14, 8, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#172149'; x.beginPath(); x.ellipse(eye, 24, 10, 15, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(eye + 3, 19, 4, 0, Math.PI * 2); x.fill();
  }
  x.strokeStyle = '#172149'; x.lineWidth = 9; x.lineCap = 'round';
  x.beginPath(); x.arc(64, 44, 15, 0.13, Math.PI - 0.13); x.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.PlaneGeometry(0.69, 0.43);
  const ink = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  return {
    add(parent: THREE.Object3D, y: number, z: number, size = 1) {
      const m = new THREE.Mesh(face, ink);
      m.position.set(0, y, z); m.scale.setScalar(size); m.renderOrder = 1; parent.add(m);
    },
    dispose: () => map.dispose(),
  };
}

export function fridgeStage(on: { pick: (id: string | null) => void }): FridgeStage {
  const group = new THREE.Group();
  const W = 7.2, H = 8.4, D = 3.2;
  const fridge = new THREE.Group(); group.add(fridge);
  const faces = smilePrint();
  const enamel = plastic(0x53dfcb, { glow: 0.12 });
  // the box (open at the front), with feet
  fridge.add(part(geo.box(W, 0.34, D, 0.15), enamel, 0, 0.15, 0));
  fridge.add(part(geo.box(W, 0.34, D, 0.15), enamel, 0, H - 0.15, 0));
  for (const s of [-1, 1]) fridge.add(part(geo.box(0.3, H, D, 0.12), enamel, s * (W / 2 - 0.15), H / 2, 0));
  fridge.add(part(geo.box(W, H, 0.2, 0.1), plastic(0x98e9ff, { glow: 0.25 }), 0, H / 2, -D / 2 + 0.1));
  for (const x of [-2.8, 2.8]) fridge.add(part(geo.cyl(0.25, 0.3, 0.3, 14), plastic(P.ink), x, -0.1, 0.8));
  const shelves = [1.05, 3.42, 5.79];
  for (const y of shelves) {
    fridge.add(part(geo.box(W - 0.6, 0.08, D - 0.4, 0.03), glass(0xD8F1FF, 0.6), 0, y - 0.04, 0));
    fridge.add(part(geo.box(W - 0.56, 0.115, 0.15, 0.05), plastic(P.white), 0, y - 0.06, 1.39));
  }
  for (const side of [-1, 1]) {
    fridge.add(part(geo.box(3.2, 0.59, 2.6, 0.11), plastic(0x61ccff), 1.63 * side, 0.64));
    fridge.add(part(geo.box(0.78, 0.16, 0.17, 0.075), plastic(P.sun), 1.63 * side, 0.67, 1.36));
  }
  // a cold blue glow inside
  const glow = new THREE.PointLight(0xbfe6ff, 6, 12, 1.6); glow.position.set(0, H - 1, 0.6); fridge.add(glow);
  // the door: swings open when you arrive
  const hinge = new THREE.Group(); hinge.position.set(-W / 2, 0, D / 2); fridge.add(hinge);
  const door = part(geo.box(W, H, 0.4, 0.25), enamel, W / 2, H / 2, 0.2); hinge.add(door);
  hinge.add(part(geo.box(W - 0.47, H - 0.47, 0.17, 0.08), plastic(P.cream), W / 2, H / 2, -0.02));
  hinge.add(part(geo.box(0.22, 2.2, 0.22, 0.1), plastic(P.sun), W - 0.6, H / 2 + 0.4, 0.5));
  // fridge magnets on the door
  [[P.red, 1.2, 6.5], [P.blue, 2.6, 5.4], [P.leaf, 4.4, 6.8], [P.plum, 5.6, 2.2]].forEach(([c, x, y], i) => {
    const m = i % 2 ? part(starGeo(), plastic(c), x, y, 0.45, 0.45) : part(geo.ball(16), plastic(c), x, y, 0.42, 0.28, 0.28, 0.12); hinge.add(m);
  });
  // The inside door holds toys that can bounce without opening a jar.
  const snacks = new THREE.Group(); hinge.add(snacks);
  const treats = new Map<string, THREE.Group>();
  for (const [row, y] of [1.64, 4.37].entries()) {
    hinge.add(part(geo.box(5.8, 0.23, 1.05, 0.1), enamel, 3.74, y, -0.53));
    hinge.add(part(geo.box(5.86, 0.42, 0.22, 0.1), plastic(row ? P.sun : P.sky), 3.74, y + 0.16, -1));
    for (let i = 0; i < 3; i++) {
      const snack = new THREE.Group();
      snack.userData.pick = 'snack-' + treats.size;
      snack.position.set(1.92 + i * 1.82, y + 0.79, -0.61);
      snack.rotation.y = 2.14;
      const color = row ? [0xff3356, 0xff9418, 0x95db30][i] : 0xfff9df;
      snack.add(part(geo.ball(18), plastic(color), 0, 0, 0, row ? 0.59 : 0.5, row ? 0.6 : 0.68, 0.52));
      if (row) {
        snack.add(part(geo.ball(12), plastic(P.leaf), 0.15, 0.66, 0, 0.28, 0.115, 0.13).rotateZ(0.55));
        snack.add(part(geo.cyl(0.047, 0.06, 0.3, 8), plastic(P.brown), -0.04, 0.6, 0).rotateZ(0.18));
      }
      faces.add(snack, 0.1, 0.525);
      snacks.add(snack); treats.set(snack.userData.pick, snack);
    }
  }
  const magnet = part(starGeo(), plastic(P.sun, { glow: 0.15 }), 2.24, 6.95, -0.23, 1.08);
  magnet.rotation.z = -0.2; hinge.add(magnet);
  let open = false, swing = 0;
  tween(1, (k) => {
    swing = k;
    open = k > .8;
  }, { ease: ease.inOut, delay: .22 });

  const jarRoot = new THREE.Group(); group.add(jarRoot);
  const jars = new Map<string, ReturnType<typeof jarMesh> & { j: Jar; tag?: THREE.Sprite }>();
  let sel: string | null = null;
  // my cup: a sippy cup on the floor in front
  const cup = new THREE.Group(); cup.position.set(4.9, 0, 3.0); group.add(cup);
  cup.add(part(geo.cyl(0.55, 0.45, 1.3, 28), glass(0xffffff, 0.35), 0, 0.65, 0));
  const cupJuice = part(geo.cyl(0.5, 0.42, 1, 28), plastic(P.peach, { glow: 0.15 }), 0, 0.05, 0); cupJuice.scale.y = 0.01; cup.add(cupJuice);
  cup.add(part(geo.cyl(0.6, 0.6, 0.22, 28), plastic(P.sky), 0, 1.35, 0));
  cup.add(part(geo.cyl(0.12, 0.18, 0.4, 14), plastic(P.sky), 0, 1.6, 0.2));
  for (const s of [-1, 1]) cup.add(part(geo.ring(0.3, 0.07, 20), plastic(P.sun), s * 0.62, 0.8, 0));
  faces.add(cup, 0.84, 0.54);
  cup.userData.pick = 'snack-cup'; treats.set(cup.userData.pick, cup);
  const cupTag = wordSprite('Me', { bg: '#FFC72C', size: 0.61 }); cupTag.position.set(0, 2.22, 0); cup.add(cupTag);
  const lids = [0xff315f, 0xffac0a, 0x27d5a6, 0x9061ff, 0x218cff];

  function jarMesh(j: Jar) {
    const g = new THREE.Group();
    g.add(part(geo.cyl(0.5, 0.5, 1.5, 28), glass(0xffffff, 0.3), 0, 0.75, 0));
    const juice = part(geo.cyl(0.45, 0.45, 1, 28), plastic(new THREE.Color(j.color).getHex(), { glow: 0.12 }), 0, 0, 0);
    g.add(juice);
    const lid = part(geo.cyl(0.53, 0.56, 0.26, 28), plastic(P.sun), 0, 1.56, 0);
    g.add(lid);
    faces.add(g, 0.95, 0.52);
    const star = part(starGeo(), plastic(P.sun, { glow: 0.3 }), 0, 0.46, 0.52, 0.36);
    g.add(star);
    g.userData.pick = j.id;
    return { g, juice, lid, star };
  }

  const stage: FridgeStage = {
    group,
    view: { pos: new THREE.Vector3(1.6, 5.2, 19.5), look: new THREE.Vector3(0.8, 4.1, 0), fitWidth: 13.6, fitHeight: 10.6 },
    spin: false,
    tick(t, dt) {
      hinge.rotation.y = -swing * (innerWidth < 761 ? 1.63 : 1.95);
      cupTag.visible = open;
      const rate = reducedMotion() ? 1 : 1-Math.exp(-5*dt);
      for (const { g, juice, j, tag } of jars.values()) {
        const picked = sel === j.id;
        if (tag) {
          tag.visible = open && (sel === null || picked);
          const aspect = tag.userData.aspect as number;
          const h = picked ? 0.68 : Math.min(0.49, 1.24 / aspect);
          tag.scale.set(h * aspect, h, 1);
        }
        const want = Math.max(0.03, Math.min(1, j.fill)) * 1.4;
        juice.scale.y += (want - juice.scale.y) * rate; juice.position.y = juice.scale.y / 2 + 0.03;
        g.position.y = (g.userData.y as number) + (picked ? 0.18 + Math.sin(t * 3) * 0.06 : 0);
        g.position.z += ((picked ? 1.65 : 0.2) - g.position.z) * rate;
        g.rotation.y = picked ? Math.sin(t * 2) * 0.21 : 0;
      }
      cupJuice.position.y = cupJuice.scale.y / 2 + 0.06;
      cup.rotation.y = Math.sin(t * 0.8) * 0.2;
      glow.intensity = 5 + Math.sin(t * 2) * 0.6;
    },
    pickables: () => open ? [jarRoot, snacks, cup] : [],
    onPick(id) {
      const treat = id && treats.get(id);
      if (!treat) return on.pick(id);
      if (treat.userData.bouncing) return;
      audio.chime('boing');
      treat.userData.bouncing = true;
      const y = treat.position.y;
      tween(0.72, k => {
        treat.position.y = y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.94 * (1 - k);
        treat.rotation.z = Math.sin(k * Math.PI * 4) * 0.45 * (1 - k);
      }, { ease: ease.lin, done: () => { treat.userData.bouncing = false; } });
    },
    set(list, cupFill) {
      const keep = new Set(list.slice(0,15).map((j) => j.id));
      for (const [id, x] of jars) if (!keep.has(id)) { jarRoot.remove(x.g); x.tag?.material.map?.dispose(); x.tag?.material.dispose(); jars.delete(id); }
      list.slice(0, 15).forEach((j, i) => {
        let x = jars.get(j.id);
        if (!x) { const m = jarMesh(j); x = { ...m, j }; jars.set(j.id, x); jarRoot.add(m.g); }
        const relabel = !x.tag || x.j.label !== j.label;
        x.star.visible = j.ours;
        x.lid.material = plastic(j.ours ? P.sun : lids[(i + Math.floor(i / 5) * 2) % 5], { glow: 0.22 });
        if (x.j.color !== j.color) x.juice.material = plastic(new THREE.Color(j.color).getHex(), { glow: 0.12 });
        x.j = j;
        // a few jars sit centred on the middle shelf; more fill the shelves from the top
        const n = Math.min(15, list.length);
        const row = n <= 5 ? 1 : Math.floor(i / 5), col = i % 5;
        const inRow = n <= 5 ? n : Math.min(5, n - Math.floor(i / 5) * 5);
        const y = n <= 5 ? shelves[1] : (shelves[2 - row] ?? 0.3);
        x.g.position.x = (col - (inRow - 1) / 2) * 1.3;
        x.g.userData.y = y;
        if (!relabel) return;
        if (x.tag) { x.g.remove(x.tag); x.tag.material.map?.dispose(); x.tag.material.dispose(); }
        x.tag = wordSprite(j.label, { bg: '#FFFFFF', size: 0.49 }); x.tag.position.set(0, 1.966, 0.2); x.g.add(x.tag);
        x.tag.userData.aspect = x.tag.scale.x / x.tag.scale.y;
      });
      cupJuice.scale.y = Math.max(0.02, Math.min(1, cupFill)) * 1.15;
    },
    select(id) { sel = id; },
    pour(id, out = false) {
      const x = jars.get(id); if (!x) return;
      const p = x.g.position.clone().add(new THREE.Vector3(0, 2.2, 0.3));
      if (out) confetti(group, p, { n: 30, power: 2.4, stars: true });
      else for (let i = 0; i < 10; i++) {
        const s = part(starGeo(), plastic(P.sun, { glow: 0.5 }), p.x, p.y + 3, p.z, 0.25);
        group.add(s);
        tween(0.9, (k) => { s.position.y = p.y + 3 - k * 3; s.rotation.y = k * 8; }, { delay: i * 0.08, ease: ease.inOut, done: () => group.remove(s) });
      }
    },
    dispose() { glow.dispose(); faces.dispose(); },
  };
  return stage;
}

/* ── the Shelf ── */
export interface ShelfItem { type: number; can: boolean }
export interface ShelfStage extends Stage { layout(tall: boolean): void; set(items: ShelfItem[]): void; select(type: number | null): void }

export function shelfStage(on: { pick: (type: number | null) => void; hover?: (type: number | null) => void }): ShelfStage {
  const group = new THREE.Group();
  const CW = 2.1, CH = 2.0, D = 1.8;
  const wood = plastic(0xF4B860, { rough: 0.6 });
  const shelf = new THREE.Group(), cabinet = new THREE.Group();
  group.add(shelf); shelf.add(cabinet);
  const slots: THREE.Mesh[] = [];
  const panel = geo.box(CW - .16, CH - .16, .06, .025);
  const catchTap = new THREE.MeshBasicMaterial({ visible: false });
  const hit = new THREE.PlaneGeometry(CW, CH);
  let columns = 0;
  // Reuse the same toys and picking planes when a phone rotates. The cabinet's centre stays fixed.
  function arrange(cols: number) {
    if (columns === cols) return;
    columns = cols;
    const rows = 24 / cols, w = cols * CW, h = rows * CH;
    cabinet.clear();
    shelf.position.y = 4.2 - h/2;
    cabinet.add(part(geo.box(w + .4, h + .4, .2, .08), plastic(0xFFE3A6, { rough: .7 }), 0, h/2, -D/2));
    for (let r = 0; r <= rows; r++) cabinet.add(part(geo.box(w + .4, .2, D, .08), wood, 0, r * CH));
    for (let c = 0; c <= cols; c++) cabinet.add(part(geo.box(.2, h, D, .08), wood, -w/2 + c * CW, h/2));
    const backs = [0x98eaff, 0xffbbce, 0xb4ef96, 0xffdf73, 0xd7beff, 0xffbe84];
    let i = 0;
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const x = -w/2 + (col+.5)*CW, y = (rows-row-.5)*CH;
      cabinet.add(part(panel,felt(backs[(row+col)%backs.length]),x,y,-D/2+.14));
      if (row === rows-1 && (col === 0 || col === cols-1)) {
        cabinet.add(part(starGeo(),plastic(P.cream),x,y,-D/2+.3,.66));
        continue;
      }
      const target = slots[i++] ?? new THREE.Mesh(hit,catchTap);
      if (!target.parent) { shelf.add(target); slots.push(target); }
      target.position.set(x,y,D/2);
      const toy = toys.get(target.userData.pick);
      if (toy) {
        toy.home.set(x, y - CH/2 + .12, .16);
        toy.lock.position.copy(toy.home).add(new THREE.Vector3(.7,1.43,.56));
        if (toy.ctl.root.parent === shelf) toy.ctl.root.position.copy(toy.home);
      }
    }
  }

  const stand = new THREE.Group(); group.add(stand);
  stand.position.y = 2.1;
  stand.add(part(geo.cyl(3,2.96,.36,72),plastic(P.red),0,-.19),
    part(geo.cyl(2.88,2.89,.08,72),felt(0x83edc9)),
    part(geo.ring(2.92,.13,72),plastic(P.sun)).rotateX(Math.PI/2));
  const shade = blob(2.1); shade.position.y = .05; stand.add(shade);
  stand.visible = false;
  const toys = new Map<number, { ctl: ToyCtl; home: THREE.Vector3; fit: number; lock: THREE.Group }>();
  const wide = new THREE.Vector3(0,4.8,14), close = new THREE.Vector3(0,7.6,11);
  const look = new THREE.Vector3(0,4.2,0);
  let sel: number | null = null;
  arrange(6);
  const stage: ShelfStage = {
    group, view: { pos: wide, look, fitWidth: 14.4, fitHeight: 9.8 }, spin: false,
    tick(t, dt) {
      for (const [type, x] of toys) {
        if (sel && sel !== type) continue;
        x.ctl.tick(t, dt);
        x.ctl.root.rotation.y = sel ? Math.sin(t*1.6)*.26 : Math.sin(t*.6+type)*.26;
      }
    },
    pickables: () => sel ? [stand] : slots,
    onPick: (id) => on.pick(id == null ? null : Number(id)),
    onHover(id) {
      if (sel) return;
      for (const [type, x] of toys) x.ctl.look({ hover: Number(id) === type });
      on.hover?.(id == null ? null : Number(id));
    },
    layout(tall) {
      arrange(tall ? 4 : 6);
      stage.view.fitWidth = sel ? 9.5 : tall ? 9.9 : 14.4;
      stage.view.fitHeight = sel ? 7.4 : tall ? 14 : 9.8;
    },
    set(items) {
      for (const [i,it] of items.entries()) {
        const slot = slots[i]; slot.userData.pick = it.type;
        let x = toys.get(it.type);
        if (!x) {
          const ctl = makeToy(it.type); ctl.root.userData.pick = it.type;
          const home = new THREE.Vector3(slot.position.x,slot.position.y - CH/2 + .12,.16);
          const fit = Math.min(1.18,1.48/ctl.height);
          ctl.root.position.copy(home); ctl.root.scale.setScalar(fit); shelf.add(ctl.root);
          const lock = new THREE.Group();
          lock.add(part(geo.box(.32,.25,.13,.05),plastic(P.sun)),
            part(geo.ring(.102,.035,16),plastic(P.ink),0,.14));
          lock.position.copy(home).add(new THREE.Vector3(.7,1.43,.56)); shelf.add(lock);
          x = { ctl, home, fit, lock }; toys.set(it.type, x);
        }
        x.lock.visible = !it.can;
      }
    },
    select(type) {
      if (sel === type) {
        if (type) toys.get(type)?.ctl.squash(1);
        return;
      }
      const prev = sel && toys.get(sel);
      if (prev) {
        shelf.add(prev.ctl.root);
        prev.ctl.root.position.copy(prev.home); prev.ctl.root.scale.setScalar(prev.fit);
      }
      if (!!sel !== !!type) world.resetZoom();
      sel = type;
      group.rotation.y = 0; world.nudge(0);
      stage.spin = !!sel;
      shelf.visible = !sel; stand.visible = !!sel;
      stage.view.pos = sel ? close : wide;
      stage.layout(columns === 4);
      world.aim(stage.view.pos, look);
      const pick = sel && toys.get(sel);
      if (pick) {
        stand.add(pick.ctl.root);
        stand.userData.pick = type;
        pick.ctl.root.position.set(0,.07,0);
        pick.ctl.root.scale.setScalar(Math.min(4.1, 4.55/pick.ctl.height));
        pick.ctl.look({}); pick.ctl.squash(.82);
      }
    },
    dispose() { for (const { ctl } of toys.values()) ctl.dispose(); },
  };
  return stage;
}
