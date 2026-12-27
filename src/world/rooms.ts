/* The other rooms of the toy box: the Fridge (every club's juice jar), the Shelf (every toy you can
 * make, in its cubby). */
import * as THREE from 'three';
import { world, type Stage } from './world';
import { P, plastic, felt, glass, geo, part, starGeo, wordSprite, reducedMotion, blob, confetti, tween, ease } from './kit';
import { makeToy, type ToyCtl } from './toys';
import { Crowd } from './crowd';
import { audio } from '../core/audio';
import { dial, detail, maple, printMap, screw, turned } from '../play/network-finish';
import { hatchery } from './hatch';

/* ── the Fridge ── */
export interface Jar { id: string; color: string; fill: number; ours: boolean; mine: boolean; label: string }
export interface FridgeStage extends Stage {
  fit(width:number,height:number): void;
  set(jars: Jar[], cup: number, options?: { guest: boolean; eggs: boolean }): void;
  select(id: string | null): void;
  pour(id: string, out?: boolean): void;
}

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

export function fridgeStage(on: { pick: (id: string | null) => void; page?: (dir:-1|1)=>void; eggs?: () => void }): FridgeStage {
  const group = new THREE.Group();
  const W = 7.2, H = 8.4, D = 3.2;
  const fridge = new THREE.Group(); group.add(fridge);
  const faces = smilePrint();
  const enamel = plastic(0x53dfcb, { glow: 0.12 });
  const liner = printMap(512, 640, x => {
    const shade = x.createLinearGradient(0, 0, 0, 640);
    for (let i = 0; i < 3; i++) {
      shade.addColorStop(i * .29, '#80c8e6');
      shade.addColorStop(i * .29 + .25, '#d5ffff');
    }
    x.fillStyle = shade; x.fillRect(0, 0, 512, 640);
    x.strokeStyle = '#ffffff77'; x.lineWidth = 3.7; x.lineCap = 'round';
    for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
      x.save(); x.translate(25 + col * 86 + row % 2 * 42, 66 + row * 91);
      if (row % 2) x.scale(.6, .6);
      x.beginPath();
      for (let j = 0; j < 6; j++) {
        x.rotate(Math.PI / 3); x.moveTo(0, 0); x.lineTo(0, 16);
        x.moveTo(-5, 12); x.lineTo(0, 8); x.lineTo(5, 12);
      }
      x.stroke(); x.restore();
    }
  });
  // the box (open at the front), with feet
  fridge.add(part(geo.box(W, 0.34, D, 0.15), enamel, 0, 0.15, 0));
  fridge.add(part(geo.box(W, 0.34, D, 0.15), enamel, 0, H - 0.15, 0));
  for (const s of [-1, 1]) fridge.add(part(geo.box(0.3, H, D, 0.12), enamel, s * (W / 2 - 0.15), H / 2, 0));
  fridge.add(part(geo.box(W, H, 0.2, 0.1), new THREE.MeshStandardMaterial({ map: liner, roughness: .54 }), 0, H / 2, -D / 2 + 0.1));
  const knob = dial(fridge, 0, H - .083, 1.73, .41);
  knob.parent!.userData.pick = 'cold';
  let cold = 0;
  detail(fridge, 'case', p => {
    p.add(part(geo.box(7.38, .575, 3.39, .21), enamel, 0, H - .043, 0),
      part(geo.box(7.35, .142, .115), plastic(0x007c82), 0, .11, 1.61));
    for (const side of [-1, 1]) {
      p.add(part(geo.box(.077, H - .74, .075), plastic(0xb2fff0), side * 3.47, H / 2, 1.601));
      for (let i = 0; i < 6; i++) {
        p.add(part(geo.ball(9), plastic(0x018c9f), side * (1.45 + i * .227), H - .056, 1.696, .05, .139, .034).rotateZ(-.22));
      }
      for (const y of [.53, H - .68]) screw(p, side * 3.45, y, 1.62, .085);
    }
    for (const [i,y] of [1.05, 3.42, 5.79].entries()) {
      for (const s of [-1, 1]) p.add(part(geo.box(.4, .18, 2.73, .064), plastic(0x1cafb6), 3.166 * s, y - .075, 0));
      p.add(part(geo.box(6.076, .057, .116, .022), plastic(i ? 0x5ac7ff : 0x218ccb), 0, y - .127, 1.334));
    }
  });
  for (const x of [-2.8, 2.8]) fridge.add(part(geo.cyl(0.25, 0.3, 0.3, 14), plastic(P.ink), x, -0.1, 0.8));
  const shelves = [1.05, 3.42, 5.79];
  let nest: ReturnType<typeof hatchery> | undefined;
  let guest = false;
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
  detail(hinge, 'door', p => {
    for (const s of [-1, 1]) {
      p.add(part(geo.box(.29, .23, .223), plastic(P.ink), W - .6, H / 2 + .4 + s * .925, .465),
        part(geo.cyl(.113, .113, .789, 14), plastic(0x078994), .029, H / 2 + s * 2.75, .127),
        part(geo.box(.075, H - .8, .098), plastic(0xf6c982), W/2 + s * 3.2, H / 2, -.13));
      for (const y of [1.64, 4.37]) {
        p.add(part(geo.box(.097, .52, .998, .034), plastic(0x2dc5b8), 3.74 + s * 2.848, y + .144, -.53),
          part(geo.cyl(.094, .094, .112, 14), plastic(P.white), 3.74 + s * 2.711, y + .148, -1.121).rotateX(Math.PI / 2));
      }
    }
  });
  // fridge magnets on the door
  [[P.red, 1.2, 6.5], [P.blue, 2.6, 5.4], [P.leaf, 4.4, 6.8], [P.plum, 5.6, 2.2]].forEach(([c, x, y], i) => {
    const m = i % 2 ? part(starGeo(), plastic(c), x, y, 0.45, 0.45) : part(geo.ball(16), plastic(c), x, y, 0.42, 0.28, 0.28, 0.12); hinge.add(m);
  });
  // The inside door holds toys that can bounce without opening a jar.
  const snacks = new THREE.Group(); hinge.add(snacks);
  const treats = new Map<string, THREE.Group>();
  const resting = new Map<THREE.Group, THREE.Vector3>();
  for (const [row, y] of [1.64, 4.37].entries()) {
    hinge.add(part(geo.box(5.8, 0.23, 1.05, 0.1), enamel, 3.74, y, -0.53));
    hinge.add(part(geo.box(5.86, 0.42, 0.22, 0.1), plastic(row ? P.sun : P.sky), 3.74, y + 0.16, -1));
    for (let i = 0; i < 3; i++) {
      const snack = new THREE.Group();
      snack.userData.pick = 'snack-' + treats.size;
      snack.position.set(1.92 + i * 1.82, y + 0.79, -0.61);
      snack.rotation.y = 2.14;
      const color = row ? [0xff3356, 0xff9418, 0x95db30][i] : 0xfff9df;
      if (row) {
        snack.add(part(geo.ball(24), plastic(color), 0, 0, 0, .591, .582, .52));
        if (i !== 1) for (const s of [-1, 1]) {
          const lobe = part(geo.ball(14), plastic(color), s * .212, .247, 0, .358, .358, .394);
          lobe.castShadow = false; snack.add(lobe);
        }
      } else snack.add(turned(color, [[0,-.671],[.219,-.627],[.39,-.5],[.49,-.302],[.52,-.073],[.487,.133],[.409,.36],[.328,.5],[.215,.61],[.12,.663],[0,.681]],24));
      if (row) {
        snack.add(part(geo.ball(12), plastic(P.leaf), 0.15, 0.66, 0, 0.28, 0.115, 0.13).rotateZ(0.55));
        snack.add(part(geo.cyl(0.047, 0.06, 0.3, 8), plastic(P.brown), -0.04, 0.6, 0).rotateZ(0.18));
      }
      faces.add(snack, 0.1, 0.525);
      snacks.add(snack); treats.set(snack.userData.pick, snack); resting.set(snack,snack.position.clone());
    }
  }
  const magnet = part(starGeo(), plastic(P.sun, { glow: 0.15 }), 2.24, 6.95, -0.23, 1.08);
  magnet.rotation.z = -0.2; hinge.add(magnet);
  let open = false, swing = 0;
  const stopOpening = tween(1, (k) => {
    swing = k;
    open = k > .8;
  }, { ease: ease.inOut, delay: .22 });

  const jarRoot = new THREE.Group(); group.add(jarRoot);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const jars = new Map<string, ReturnType<typeof jarMesh> & { j: Jar; tag?: THREE.Sprite }>();
  let sel: string | null = null;
  // my cup: a sippy cup on the floor in front
  const cup = new THREE.Group(); cup.position.set(4.9, 0, 3.0); group.add(cup);
  const tumbler = turned(P.white, [[0,.015],[.395,.015],[.453,.095],[.473,.4],[.556,1.063],[.56,1.32],[.5,1.32]]);
  tumbler.material = glass(0xcfecff, .36); tumbler.castShadow = false; cup.add(tumbler);
  const cupJuice = part(geo.cyl(0.5, 0.42, 1, 28), plastic(P.peach, { glow: 0.15 }), 0, 0.05, 0); cupJuice.scale.y = 0.01; cup.add(cupJuice);
  cup.add(part(geo.cyl(0.6, 0.6, 0.22, 28), plastic(P.sky), 0, 1.35, 0));
  cup.add(part(geo.cyl(0.12, 0.18, 0.4, 14), plastic(P.sky), 0, 1.6, 0.2));
  for (const s of [-1, 1]) cup.add(part(geo.ring(0.3, 0.07, 20), plastic(P.sun), s * 0.62, 0.8, 0));
  detail(cup, 'cup', p => {
    p.add(part(geo.cyl(.46, .438, .09, 30), plastic(P.sky), 0, .044),
      part(geo.cyl(.57, .57, .07), plastic(P.cream), 0, 1.216),
      part(geo.ball(16), plastic(P.blue), 0, 1.45, 0, .534, .18, .534),
      part(geo.ball(12), plastic(P.sky), 0, 1.802, .2, .119, .044, .126));
    for (let i = 0; i < 13; i++) {
      const a = (i - 6) * .231;
      p.add(part(geo.ball(7), plastic(0xc7f4ff), Math.sin(a) * .597, 1.35, Math.cos(a) * .597, .025, .071, .023));
    }
  });
  faces.add(cup, 0.84, 0.54);
  cup.userData.pick = 'snack-cup'; treats.set(cup.userData.pick, cup);
  resting.set(cup,cup.position.clone());
  const cupTag = wordSprite('Me', { bg: '#FFC72C', size: 0.61 }); cupTag.position.set(0, 2.22, 0); cup.add(cupTag);
  const lids = [0xff315f, 0xffac0a, 0x27d5a6, 0x9061ff, 0x218cff];

  const jarBody = turned(P.white,
    [[0,.01],[.347,.01],[.448,.044],[.49,.114],[.5,.195],[.5,1.206],[.484,1.311],[.401,1.41],[.41,1.498]]).geometry;
  const topShape = turned(P.white,
    [[0,-.13],[.47,-.13],[.525,-.096],[.532,.056],[.503,.117],[.428,.134],[.382,.1],[0,.1]]).geometry;
  const jarTrim = detail(new THREE.Group(), 'jar', p => {
    for (const side of [-1, 1]) {
      p.add(part(geo.ball(10), plastic(0xe9ffff), side * .419, .936, .283, .018, .232, .015));
      for (let i = 1; i < 7; i++) {
        const angle = i * .208 * side;
        p.add(part(geo.ball(6), plastic(P.cream), .533 * Math.sin(angle), 1.56, .533 * Math.cos(angle), .016, .056, .011));
      }
    }
    p.add(part(geo.cyl(.488,.492,.038,26), plastic(0x9af3ff),0,.069));
  });
  function jarMesh(j: Jar) {
    const g = new THREE.Group();
    const body = part(jarBody, glass(0xddfaff,.32));
    body.castShadow = false; g.add(body, jarTrim.clone());
    const juice = part(geo.cyl(0.45, 0.45, 1, 28), plastic(new THREE.Color(j.color).getHex(), { glow: 0.12 }), 0, 0, 0);
    g.add(juice);
    const lid = part(topShape, plastic(P.sun), 0, 1.56, 0);
    g.add(lid);
    faces.add(g, 0.95, 0.52);
    const star = part(starGeo(), plastic(P.sun, { glow: 0.3 }), 0, 0.46, 0.52, 0.36);
    g.add(star);
    g.userData.pick = j.id;
    const target = new THREE.Mesh(geo.ball(10),hitMat);
    target.position.y = 1.066;
    target.scale.set(.923,1.17,.606);
    g.add(target);
    return { g, juice, lid, star, target };
  }

  // On a tall screen the door swings all the way back. Perch the door
  // toys on the lid so neither the hinges nor a touch target get cropped.
  let portrait:boolean | undefined;
  function layout(tall:boolean) {
    portrait=tall;
    group.position.set(tall?.8:1.536,tall?-1.035:0,0);
    stage.view.fitWidth=tall?8.71:13.6;
    stage.view.fitHeight=tall?12.72:11.18;
    (tall?fridge:hinge).add(snacks);
    let i=0;
    for(const item of treats.values()) {
      item.rotation.z=0;
      item.userData.hop=0;
      if (!tall) {
        item.position.copy(resting.get(item)!);
        item.scale.setScalar(1);
        item.rotation.y=item===cup?0:2.14;
      } else if (item===cup) {
        item.position.set(0,8.62,.32);
        item.scale.setScalar(.92);
      } else {
        const row=i<3?-1:1;
        const slot=i%3;
        item.position.set(row*(1.225+slot*.937),row<0?9.138:9.076,.485);
        item.scale.setScalar(.758);
        item.rotation.y=-row*.103;
        i++;
      }
      item.userData.rest=item.position.y;
    }
  }
  const stage: FridgeStage = {
    group,
    // A longer lens keeps the corner of the open door from looming
    // over the dock, and gives jars on the back shelf more space.
    view: { pos: new THREE.Vector3(2.18, 6.01, 33.87), fov:25, look: new THREE.Vector3(0.8, 4.1, 0), fitWidth: 13.6, fitHeight: 11.18 },
    spin: false,
    fit(width,height) {
      // Swing the door out of the way of its neighbours, even if just
      // the opening between the side cards is portrait-shaped.
      const tall = innerHeight >= innerWidth || width < height * 1.06;
      if (portrait !== tall) layout(tall);
      stage.view.fitWidth = (tall?8.71:15.12) * innerWidth / Math.max(1,width);
    },
    tick(t, dt) {
      const still=reducedMotion();
      knob.rotation.z += ((cold ? -1.4 : 1.131) - knob.rotation.z) * (still?1:Math.min(1, 8 * dt));
      hinge.rotation.y = -swing * (portrait ? Math.PI*1.5 : 1.95);
      // The racks fold behind the case, too. Leaving the side of the
      // magnet visible here would make it poke into the top shelf.
      hinge.visible = !portrait || swing < .986;
      for (const item of treats.values()) {
        if (!item.userData.hop) continue;
        const k = 1 - (item.userData.hop = still?0:Math.max(0,item.userData.hop-dt/.72));
        item.position.y = item.userData.rest + Math.abs(Math.sin(k*Math.PI*2))*.94*(1-k);
        item.rotation.z = Math.sin(k*Math.PI*4)*.45*(1-k);
      }
      if (nest?.group.visible) nest.tick(t,dt);
      cupTag.visible = open && !guest;
      const rate = still ? 1 : 1-Math.exp(-5*dt);
      for (const { g, juice, j, tag } of jars.values()) {
        const picked = sel === j.id;
        if (tag) {
          tag.visible = open && (sel === null || picked);
          const aspect = tag.userData.aspect as number;
          const h = picked ? 0.63 : Math.min(0.52, 1.88 / (aspect*g.scale.x));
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
      glow.intensity = 5 + Math.sin(t * 2) * 0.6 + cold * 4;
    },
    guide: () => open && nest?.group.visible ? nest.guide() : null,
    pickables: () => open ? [
      ...(nest?.group.visible ? nest.hits : Array.from(jars.values(),j=>j.target)),
      snacks, cup, knob.parent!,
    ] : [],
    onSwipe: on.page,
    onPick(id) {
      if (id?.startsWith('egg-') && nest?.group.visible) {
        on.eggs?.();
        nest.tap(Number(id.slice(4)));
        return;
      }
      if (id === 'cold') {
        cold = 1 - cold;
        audio.chime('boop');
        confetti(group, knob.parent!.position, { n: 18, colors: [P.sky, P.white, P.mint], power: 1.9 });
        return;
      }
      const treat = id && treats.get(id);
      if (!treat) return on.pick(id);
      audio.chime('boing');
      treat.userData.hop=1;
    },
    set(list, cupFill, options) {
      guest = !!options?.guest;
      const eggs = !!options?.eggs;
      if (eggs) nest ??= hatchery(fridge,shelves);
      if (nest) nest.group.visible = eggs;
      jarRoot.visible = !eggs;
      const keep = new Set(list.map((j) => j.id));
      for (const [id, x] of jars) if (!keep.has(id)) { jarRoot.remove(x.g); x.tag?.material.map?.dispose(); x.tag?.material.dispose(); jars.delete(id); }
      list.forEach((j, i) => {
        let x = jars.get(j.id);
        if (!x) { const m = jarMesh(j); x = { ...m, j }; jars.set(j.id, x); jarRoot.add(m.g); }
        const relabel = !x.tag || x.j.label !== j.label;
        x.star.visible = j.ours;
        x.lid.material = plastic(j.ours ? P.sun : lids[(i + Math.floor(i / 5) * 2) % 5], { glow: 0.22 });
        if (x.j.color !== j.color) x.juice.material = plastic(new THREE.Color(j.color).getHex(), { glow: 0.12 });
        x.j = j;
        // a few jars sit centred on the middle shelf; more fill the shelves from the top
        const columns = Math.max(3,Math.ceil(list.length/3));
        const row = Math.floor(i/columns), col = i%columns;
        const inRow = Math.min(columns,list.length-row*columns);
        const y = list.length <= columns ? shelves[1] : shelves[2-row];
        x.g.position.x = (col - (inRow - 1) / 2) * 6.3/columns;
        x.target.scale.x = 3.13/columns;
        x.g.scale.x = x.g.scale.z = columns===3 ? 1.12 : 1;
        x.target.scale.x /= x.g.scale.x;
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
    dispose() { stopOpening(); glow.dispose(); faces.dispose(); liner.dispose(); jarBody.dispose(); topShape.dispose(); },
  };
  layout(innerHeight >= innerWidth);
  return stage;
}

/* ── the Shelf ── */
export interface ShelfItem { type: number; can: boolean; have: boolean }
export interface ShelfStage extends Stage {
  layout(cols: 4 | 6 | 8): void;
  set(items: ShelfItem[]): void;
  select(type: number | null): void;
  wave(side: 0 | 1): void;
}

export function shelfStage(on: { pick: (type: number | null) => void; hover?: (type: number | null) => void }): ShelfStage {
  const group = new THREE.Group();
  const CW = 2.1, CH = 2.0, D = 1.8;
  const wood = maple();
  const lining = printMap(256, 256, x => {
    const shade = x.createRadialGradient(128, 139, 48, 128, 152, 161);
    shade.addColorStop(0, '#fefbff'); shade.addColorStop(.74, '#f2e4d9'); shade.addColorStop(1, '#ad90a2');
    x.fillStyle = shade; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#7459812d';
    for (let y = 0; y < 8; y++) for (let j = 0; j < 8; j++) {
      x.beginPath(); x.arc(j * 34 + y % 2 * 17, y * 34, 3.72, 0, Math.PI * 2); x.fill();
    }
  });
  const backs = [0x98eaff, 0xffbbce, 0xb4ef96, 0xffe68a, 0xd7beff, 0xffbe84]
    .map(color => new THREE.Color(color).multiplyScalar(1.18));
  const shelf = new Crowd(), cabinet = new THREE.Group();
  group.add(shelf); shelf.add(cabinet);
  const slots: THREE.Mesh[] = [];
  // At cabinet scale the shadows under all 22 toys fit in one draw. Restore
  // each model's original shadow casters when it comes onto the turntable.
  const contact = blob(.716);
  const contacts = new THREE.InstancedMesh(contact.geometry, contact.material, 22);
  shelf.add(contacts);
  const catchTap = new THREE.MeshBasicMaterial({ visible: false });
  const hit = new THREE.PlaneGeometry(CW, CH);
  const panels = new THREE.InstancedMesh(hit, new THREE.MeshStandardMaterial({ map: lining, roughness: .92 }), 24);
  const panelAt = new THREE.Matrix4();
  const waveTint = new THREE.Color(), sunshine = new THREE.Color(0xffeb47).multiplyScalar(2.4);
  // One ripple per side. Retriggering never spawns extra meshes or timers.
  const ripples = [Infinity, Infinity];
  const stars = [P.red, P.sky].map((color, i) => {
    const key = new THREE.Group(), face = new THREE.Group();
    const base = part(geo.cyl(.77,.82,.29,32), wood).rotateX(Math.PI/2);
    key.add(base, face);
    face.add(part(geo.cyl(.655,.69,.23,32), plastic(color), 0,0,.21).rotateX(Math.PI/2),
      part(geo.ring(.645,.059,36), plastic(color), 0,0,.31),
      part(geo.ring(.764,.047,36), plastic(P.sun), 0,0,.124),
      part(starGeo(),plastic(P.cream),0,.026,.35,.49));
    const plate = new THREE.Mesh(hit,catchTap);
    plate.userData.pick = 'wave' + i;
    plate.position.z=.56;
    key.add(plate); shelf.add(key);
    return { key, face, plate };
  });
  panels.receiveShadow = true;
  shelf.add(panels);
  let columns: 4 | 6 | 8 = 4;
  // Reuse the same toys and picking planes when a phone rotates. The cabinet's centre stays fixed.
  function arrange(cols: 4 | 6 | 8) {
    if (columns === cols) return;
    columns = cols;
    const rows = 24 / cols, w = cols * CW, h = rows * CH;
    cabinet.clear();
    shelf.position.y = 4.2 - h/2;
    cabinet.add(part(geo.box(w + .4, h + .4, .2, .08), plastic(0xFFE3A6, { rough: .7 }), 0, h/2, -D/2));
    for (let r = 0; r <= rows; r++) {
      const outer = r === 0 || r === rows;
      cabinet.add(part(geo.box(w + (outer ? .633 : .319), outer ? .292 : .2, D + (outer ? .112 : 0), .073), wood, 0, r * CH));
    }
    for (let c = 0; c <= cols; c++) {
      cabinet.add(part(geo.box(h, .217, D - .042, .077), wood, -w/2 + c * CW, h/2).rotateZ(Math.PI/2));
    }
    detail(cabinet, 'cubby-' + cols, p => {
      for (const s of [-1, 1]) {
        const y = s > 0 ? h : 0;
        p.add(part(geo.box(w + .279, .102, D, .036), plastic(0xbf5c30), 0, y + s * .161));
        for (const side of [-1, 1]) {
          p.add(part(geo.ball(16), plastic(0x099792), side * (w / 2 - .281), y + s * .182, -.036, .312, .184, .352));
        }
      }
      for (let r = 0; r <= rows; r++) for (let col = 0; col <= cols; col++) {
        const outer = r === 0 || r === rows;
        screw(p, col * CW - w / 2, r * CH, outer ? .961 : .905, outer ? .094 : .067);
      }
    });
    let i = 0;
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const x = -w/2 + (col+.5)*CW, y = (rows-row-.5)*CH;
      panels.setMatrixAt(row*cols+col, panelAt.makeTranslation(x,y,-D/2+.17));
      panels.setColorAt(row*cols+col, backs[(row+col)%backs.length]);
      if (row === rows-1 && (col === 0 || col === cols-1)) {
        stars[col ? 1 : 0].key.position.set(x,y,.23);
        continue;
      }
      const target = slots[i++] ?? new THREE.Mesh(hit,catchTap);
      if (!target.parent) { shelf.add(target); slots.push(target); }
      target.position.set(x,y,D/2);
      target.userData.panel = row*cols+col;
      contact.position.set(x,y - CH/2 + (row === rows-1 ? .154 : .111), .143);
      contact.updateMatrix();
      contacts.setMatrixAt(i - 1, contact.matrix);
      const toy = toys.get(target.userData.pick);
      if (toy) {
        toy.home.set(x, y - CH/2 + .12, cols === 8 ? .31 : .16);
        toy.badge.position.copy(toy.home).add(new THREE.Vector3(.67,1.42,.56));
        if (toy.ctl.root.parent === shelf) toy.ctl.root.position.copy(toy.home);
      }
    }
    contacts.instanceMatrix.needsUpdate = true;
    contacts.computeBoundingSphere();
    panels.instanceMatrix.needsUpdate = true;
    panels.instanceColor!.needsUpdate = true;
    panels.computeBoundingSphere();
  }

  const stand = new THREE.Group(); group.add(stand);
  stand.position.y = 2.1;
  stand.add(part(geo.cyl(3,2.96,.36,72),plastic(P.red),0,-.19),
    part(geo.cyl(2.88,2.89,.08,72),felt(0x83edc9)),
    part(geo.ring(2.92,.13,72),plastic(P.sun)).rotateX(Math.PI/2),
    part(geo.ring(2.88,.128,72),wood,0,-.365).rotateX(Math.PI/2),
    part(geo.cyl(2.85,2.73,.134,68),plastic(P.ink),0,-.492));
  detail(stand, 'podium', p => {
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 24;
      p.add(part(geo.ball(8), plastic(P.cream), Math.sin(a) * 2.576, .042, Math.cos(a) * 2.576, .102, .016, .022).rotateY(a));
      if (!(i % 2)) p.add(part(geo.ball(9), plastic(0xffeed5), Math.sin(a) * 2.994, -.208, Math.cos(a) * 2.994, .076));
    }
  });
  const shade = blob(2.1); shade.position.y = .05; stand.add(shade);
  // Keep the middle tappable even through the wand, between the sails
  // or under a flying toy. The outer silhouette still uses the real mesh.
  const core = new THREE.Mesh(geo.cyl(1.22,1.72,4.15,16),catchTap);
  core.position.y=2.1; stand.add(core);
  stand.visible = false;
  const toys = new Map<number, { ctl: ToyCtl; home: THREE.Vector3; fit: number; badge: THREE.Group; casters: THREE.Object3D[] }>();
  const wide = new THREE.Vector3(0,4.8,14), close = new THREE.Vector3(0,7.6,11);
  const look = new THREE.Vector3(0,4.2,0);
  let sel: number | null = null;
  // Show a little of the profile so the bucket, truck bed and tails read at shelf size.
  const profile: Record<number, number> = { 3: -.48, 5: -.51, 7: -.48, 8: -.49, 9: -.51, 13: .48, 14: .74, 15: -.4, 19: .62 };
  arrange(6);
  const targets = [...slots, ...stars.map(s => s.plate)];
  const selected = [stand];
  function lightWave(dt:number) {
    const still = reducedMotion();
    const rows = 24/columns;
    for (let i=0; i<2; i++) {
      const age = ripples[i] += dt;
      const pulse = age < .36 ? Math.sin(age * Math.PI/.36) : 0;
      stars[i].face.position.z = -.17*pulse;
      stars[i].face.rotation.z = still ? 0 : (i ? -1 : 1)*.37*pulse;
    }
    for (const slot of slots) {
      const j = slot.userData.panel;
      const row = Math.floor(j/columns), col = j%columns;
      const a = ripples[0] - (still ? 0 : .133*Math.hypot(col,rows-row-1));
      const b = ripples[1] - (still ? 0 : .133*Math.hypot(columns-col-1,rows-row-1));
      if (!still && ((a>=0 && a<dt) || (b>=0 && b<dt))) toys.get(slot.userData.pick)?.ctl.squash(.69);
      const elapsed = a<0 ? b : b<0 ? a : Math.min(a,b);
      const glow = elapsed>0 && elapsed<.43 ? Math.sin(elapsed*Math.PI/.43) : 0;
      panels.setColorAt(j,waveTint.copy(backs[(row+col)%backs.length]).lerp(sunshine,glow));
    }
    panels.instanceColor!.needsUpdate = true;
  }
  const stage: ShelfStage = {
    group, view: { pos: wide, look, fitWidth: 14.4, fitHeight: 9.8 }, spin: false,
    tick(t, dt) {
      if (ripples[0]<1.55 || ripples[1]<1.55) lightWave(dt);
      for (const [type, x] of toys) {
        if (sel && sel !== type) continue;
        x.ctl.tick(t, dt);
        x.ctl.root.rotation.y = (profile[type] ?? 0) + (sel ? Math.sin(t*1.6)*.22 : Math.sin(t*.6+type)*.2);
      }
    },
    pickables: () => sel ? selected : targets,
    wave(side) {
      if (sel) return;
      ripples[side]=0;
      audio.chime(side ? 'boop' : 'pop');
    },
    onPick(id) {
      if (id === 'wave0' || id === 'wave1') stage.wave(id==='wave0' ? 0 : 1);
      else on.pick(id == null ? null : Number(id));
    },
    onHover(id) {
      if (sel) return;
      for (const [type, x] of toys) x.ctl.look({ hover: Number(id) === type });
      on.hover?.(id == null ? null : Number(id));
    },
    layout(cols) {
      arrange(cols);
      stage.view.fitWidth = sel ? 9.5 : cols === 4 ? 9.9 : cols === 8 ? 18.84 : 14.4;
      stage.view.fitHeight = sel ? 7.4 : cols === 4 ? 14 : cols === 8 ? 7.12 : 9.8;
    },
    set(items) {
      for (const [i,it] of items.entries()) {
        const slot = slots[i]; slot.userData.pick = it.type;
        let x = toys.get(it.type);
        if (!x) {
          const ctl = makeToy(it.type); ctl.root.userData.pick = it.type;
          const casters: THREE.Object3D[] = [];
          ctl.root.traverse(o => {
            if (o.castShadow) { casters.push(o); o.castShadow = false; }
          });
          const home = new THREE.Vector3(slot.position.x,slot.position.y - CH/2 + .12,columns === 8 ? .31 : .16);
          const fit = Math.min(1.18,1.48/ctl.height);
          ctl.root.position.copy(home); ctl.root.scale.setScalar(fit); shelf.add(ctl.root);
          const badge = new THREE.Group();
          detail(badge,'cubby-lock', g => g.add(part(geo.box(.32,.25,.13,.05),plastic(P.sun)),
            part(geo.ring(.102,.035,16),plastic(P.ink),0,.14),
            part(geo.ball(7),plastic(P.ink),0,.017,.069,.029,.042,.012)));
          detail(badge,'cubby-check',g => g.add(
            part(geo.cyl(.216,.217,.07,22),plastic(P.cream)).rotateX(Math.PI/2),
            part(geo.cyl(.19,.19,.048,22),plastic(0x00b471),0,0,.054).rotateX(Math.PI/2),
            part(geo.box(.14,.058,.038,.017),plastic(P.white),-.071,-.023,.09).rotateZ(-.73),
            part(geo.box(.227,.058,.038,.017),plastic(P.white),.046,.007,.09).rotateZ(.91)));
          badge.position.copy(home).add(new THREE.Vector3(.67,1.42,.56)); shelf.add(badge);
          x = { ctl, home, fit, badge, casters }; toys.set(it.type, x);
        }
        x.badge.children[0].visible = !it.can && !it.have;
        x.badge.children[1].visible = it.have;
      }
      // Keep all 22 original models. The turntable inherits the full
      // detail and shadow casters when a toy leaves the shelf.
      shelf.arrange(toys);
    },
    select(type) {
      if (sel === type) {
        if (type) toys.get(type)?.ctl.squash(1);
        return;
      }
      const prev = sel && toys.get(sel);
      if (prev) {
        shelf.add(prev.ctl.root);
        for (const mesh of prev.casters) mesh.castShadow = false;
        prev.ctl.root.position.copy(prev.home); prev.ctl.root.scale.setScalar(prev.fit);
      }
      if (!!sel !== !!type) world.resetZoom();
      sel = type;
      group.rotation.y = 0; world.nudge(0);
      stage.spin = !!sel;
      shelf.visible = !sel; stand.visible = !!sel;
      stage.view.pos = sel ? close : wide;
      stage.layout(columns);
      world.aim(stage.view.pos, look);
      const pick = sel && toys.get(sel);
      if (pick) {
        stand.add(pick.ctl.root);
        for (const mesh of pick.casters) mesh.castShadow = true;
        stand.userData.pick = type;
        pick.ctl.root.position.set(0,.07,0);
        pick.ctl.root.scale.setScalar(Math.min(4.1, 4.55/pick.ctl.height));
        pick.ctl.look({}); pick.ctl.squash(.82);
      }
    },
    dispose() { shelf.release(); contacts.dispose(); panels.dispose(); wood.map?.dispose(); lining.dispose(); for (const { ctl } of toys.values()) ctl.dispose(); },
  };
  return stage;
}
