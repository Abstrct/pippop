/* The toy maker's bench: shiny plastic, chunky rounded shapes, word stickers, confetti and
 * little tweens. Everything in the world is built from these. */
import * as THREE from 'three';

export const P = {
  red: 0xE4002B, sun: 0xFFC72C, blue: 0x0077C8, leaf: 0x43B02A, peach: 0xFF8F1C, plum: 0x8246AF,
  sky: 0x41B6E6, ink: 0x1D2A5C, cream: 0xFFF8E7, white: 0xFFFDF5, pink: 0xFF8FB1, brown: 0xB07A42,
  tan: 0xF2D2A6, grey: 0xC9B38F, black: 0x26263A, mint: 0x9BE3C4,
} as const;

/* ── materials ── */
const mats = new Map<string, THREE.Material>();
/** Glossy toy plastic, one per colour (shared). */
export function plastic(color: number, o: { rough?: number; glow?: number; opacity?: number } = {}): THREE.MeshPhysicalMaterial {
  const key = `p:${color}:${o.rough ?? 0.34}:${o.glow ?? 0}:${o.opacity ?? 1}`;
  let m = mats.get(key) as THREE.MeshPhysicalMaterial | undefined;
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color, roughness: o.rough ?? 0.34, metalness: 0, clearcoat: 0.39, clearcoatRoughness: 0.21,
      emissive: o.glow ? color : 0x000000, emissiveIntensity: o.glow ?? 0,
      transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1,
    });
    mats.set(key, m);
  }
  return m;
}
/** Soft felt / fabric (the play mat, clouds). */
export function felt(color: number): THREE.MeshStandardMaterial {
  const key = `f:${color}`;
  let m = mats.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0 }); mats.set(key, m); }
  return m;
}
/** Clear plastic (the popper dome, the bubble). */
export function glass(color = 0xffffff, opacity = 0.32): THREE.MeshPhysicalMaterial {
  const key = `g:${color}:${opacity}`;
  let m = mats.get(key) as THREE.MeshPhysicalMaterial | undefined;
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.05, metalness: 0, transmission: 0.0, transparent: true, opacity, clearcoat: 1, iridescence: 0.6, iridescenceIOR: 1.3, depthWrite: false });
    mats.set(key, m);
  }
  return m;
}

/* ── geometry ── */
const geos = new Map<string, THREE.BufferGeometry>();
const geoBytes = new WeakMap<THREE.BufferGeometry, number>();
let cacheBytes = 0;
function g<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let x = geos.get(key) as T | undefined;
  if (x) geos.delete(key);  // move this recipe to the warm end
  else {
    x = make();
    let bytes = x.index?.array.byteLength ?? 0;
    for (const a of Object.values(x.attributes)) bytes += a.array.byteLength;
    geoBytes.set(x, bytes);
    cacheBytes += bytes;
  }
  geos.set(key, x);
  return x;
}

/** A tour of the whole box shouldn't pin every mesh in graphics memory
 * on a phone. Evict only between rooms, protecting both sides of a fade. */
export function trimGeometry(scene: THREE.Scene) {
  const budget = (globalThis.matchMedia?.('(pointer: coarse)').matches ? 24 : 64) * 1024 * 1024;
  if (cacheBytes <= budget) return;
  const active = new Set<THREE.BufferGeometry>();
  scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) active.add(mesh.geometry);
  });
  for (const [key, geometry] of geos) {
    if (active.has(geometry)) continue;
    cacheBytes -= geoBytes.get(geometry)!;
    geoBytes.delete(geometry);
    geos.delete(key);
    geometry.dispose();
    if (cacheBytes <= budget) break;
  }
}

/** Three's default sphere is loose on long, thin toys like the theatre
 * roof. Compute a tighter test once, only on fixed recipes a finger can hit. */
export function preparePickBounds(object: THREE.Object3D) {
  const g = (object as THREE.Mesh).geometry;
  if (g?.boundingBox === null && geoBytes.has(g)) g.computeBoundingBox();
}
// Fixed recipes only. Kit resources survive room changes and are owned by disposeTree.
export const sharedGeometry = g;
export function sharedMaterial<M extends THREE.Material>(name: string, make: () => M): M {
  let m = mats.get(name) as M | undefined;
  if (!m) { m = make(); mats.set(name, m); }
  return m;
}

// The direction of each corner normal depends only on grid resolution.
// Index one rounded box per resolution and stretch its six flat panels
// for subsequent sizes. Keep the same arc lengths in each face's UVs.
class RoundedGrid extends THREE.BufferGeometry {
  readonly type = 'RoundedBoxGeometry';
}
const grids = new Map<number, RoundedGrid>();
function boxGrid(segments: number) {
  const grid = grids.get(segments);
  if (grid) return grid;
  const n = 2 * segments + 1;
  const box = new THREE.BoxGeometry(1, 1, 1, n, n, n);
  const {position, normal, uv} = box.attributes;
  // Each half-grid wraps over a corner. Remove the central flat span
  // before normalizing, preserving the separate normals at each seam.
  const half = .5 / n;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    v.x -= Math.sign(v.x) * half;
    v.y -= Math.sign(v.y) * half;
    v.z -= Math.sign(v.z) * half;
    v.normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  // Every face follows the same symmetric arc. Compute its UV once per
  // grid line, without expanding the box into separate triangle corners.
  const angle = Math.PI / 4;
  const lines = Array.from({length:n+1}, (_,i) => {
    const offset = Math.abs(Math.fround(.5 - i/n)) - half;
    const edge = (angle - Math.atan2(offset, .5 - half)) / (2 * (1 + angle));
    return i <= segments ? edge : 1 - edge;
  });
  for (let i = 0; i < uv.array.length; i++) uv.array[i] = lines[Math.round(uv.array[i] * n)];
  const template = new RoundedGrid().setIndex(box.index);
  template.setAttribute('position', position);
  template.setAttribute('normal', normal);
  template.setAttribute('uv', uv);
  grids.set(segments, template);
  return template;
}

function roundedBox(w: number, h: number, d: number, radius: number) {
  const box = boxGrid(radius < .04 ? 2 : radius < .08 ? 3 : 4).clone();
  const {position,normal,uv} = box.attributes;
  const p = position.array, v = normal.array, t = uv.array;
  const x = w/2-radius, y = h/2-radius, z = d/2-radius;
  for (let i = 0; i < p.length; i += 3) {
    p[i] = Math.sign(p[i])*x + v[i]*radius;
    p[i+1] = Math.sign(p[i+1])*y + v[i+1]*radius;
    p[i+2] = Math.sign(p[i+2])*z + v[i+2]*radius;
  }
  // The template has one unit of straight edge and two 1/8-circle arcs.
  const ratio = (side: number) => radius*(2 + Math.PI/2)/(side-2*radius+Math.PI/2*radius);
  const fit = (u: number, k: number) => u < .5 ? u*k : 1-(1-u)*k;
  const rw=ratio(w), rh=ratio(h), rd=ratio(d);
  for (let face = 0; face < 6; face++) {
    const a = face < 2 ? rd : rw, b = face===2 || face===3 ? rd : rh;
    const end = (face+1)*t.length/6;
    for (let i = face*t.length/6; i < end; i += 2) {
      t[i] = fit(t[i],a);
      t[i+1] = fit(t[i+1],b);
    }
  }
  return box;
}

export const geo = {
  ball: (seg = 28) => g(`ball${seg}`, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7))),
  // Keep broad curves smooth. A tiny bevel on a shelf back or toy wheel needs far fewer faces.
  box: (w: number, h: number, d: number, r = 0.12) => g(`rb${w}:${h}:${d}:${r}`, () => {
    const radius = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    return roundedBox(w, h, d, radius);
  }),
  cyl: (rt: number, rb: number, h: number, seg = 28) => g(`cy${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)),
  cone: (r: number, h: number, seg = 24) => g(`co${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  ring: (r: number, tube: number, seg = 48) => g(`to${r}:${tube}:${seg}`, () => new THREE.TorusGeometry(r, tube, tube < 0.04 ? 10 : tube < 0.08 ? 12 : 16, seg)),
  smile: () => g('smile', () => new THREE.TorusGeometry(1, 0.017 / 0.075, 8, 16, Math.PI)),
  capsule: (r: number, len: number) => g(`ca${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 8, 20)),
  disc: (r: number, seg = 64) => g(`di${r}:${seg}`, () => new THREE.CircleGeometry(r, seg)),
};

/** One mesh, placed. */
export function part(geom: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx): THREE.Mesh {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export const ball = (color: number, r: number, x = 0, y = 0, z = 0) => part(geo.ball(), plastic(color), x, y, z, r);

/* ── word stickers ── */
const FONT = '700 1px Fredoka, "Baloo 2", system-ui, sans-serif';
/** A rounded word sticker as a sprite (always faces the camera). */
export function wordSprite(text: string, o: { bg?: string; fg?: string; size?: number; outline?: string } = {}): THREE.Sprite {
  const px = 96;
  const c = document.createElement('canvas');
  const x = c.getContext('2d')!;
  x.font = FONT.replace('1px', px + 'px');
  const w = Math.ceil(x.measureText(text).width) + px * 0.9;
  c.width = w; c.height = Math.round(px * 1.5);
  const r = c.height / 2;
  x.font = FONT.replace('1px', px + 'px');
  if (o.bg !== 'none') {
    x.fillStyle = o.outline || '#1D2A5C';
    rr(x, 0, 0, w, c.height, r); x.fill();
    x.fillStyle = o.bg || '#FFFFFF';
    rr(x, 7, 7, w - 14, c.height - 14, r - 7); x.fill();
  }
  x.fillStyle = o.fg || '#1D2A5C';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (o.bg === 'none') { x.lineWidth = 16; x.strokeStyle = o.outline || '#1D2A5C'; x.lineJoin = 'round'; x.strokeText(text, w / 2, c.height / 2 + px * 0.06); }
  x.fillText(text, w / 2, c.height / 2 + px * 0.06);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, depthTest: false, transparent: true }));
  const h = o.size ?? 0.6;
  s.scale.set(h * (w / c.height), h, 1);
  s.renderOrder = 10;
  return s;
}
function rr(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
}

/** A comic burst ("BONK!") with spiky edges. */
export function burstSprite(text: string, fill = '#FFC72C', fg = '#E4002B'): THREE.Sprite {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d')!;
  x.translate(S / 2, S / 2);
  const spikes = 12;
  x.beginPath();
  for (let i = 0; i <= spikes * 2; i++) { const a = (i / (spikes * 2)) * Math.PI * 2; const r = i % 2 ? S * 0.3 : S * 0.47; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  x.closePath(); x.fillStyle = '#1D2A5C'; x.fill();
  x.scale(0.9, 0.9); x.fillStyle = fill; x.fill();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.font = FONT.replace('1px', (text.length > 5 ? 50 : 66) + 'px');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 10; x.strokeStyle = '#FFFFFF'; x.lineJoin = 'round'; x.strokeText(text, S / 2, S / 2 + 4);
  x.fillStyle = fg; x.fillText(text, S / 2, S / 2 + 4);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, depthTest: false, transparent: true }));
  s.renderOrder = 11;
  return s;
}

/** A sprite from an SVG string (icons in the world). */
export function svgSprite(svg: string, size = 0.6): THREE.Sprite {
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  img.onload = () => { tex.needsUpdate = true; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1);
  return s;
}

/* ── little tweens ── */
const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motion?.matches ?? false;
type TweenFn = (t: number) => void;
interface Tw { t0: number; dur: number; fn: TweenFn; done?: () => void; ease: (t: number) => number }
const tweens = new Set<Tw>();
let hasFrames = true, queued = false;
// Without a renderer no future frame can finish a tween. Settle the work
// once, after callers have set up their cleanup handles. A completion may
// start another tween, which gets its own turn. No background frame loop.
function settleWithoutFrame() {
  if (queued || !tweens.size) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    if (!hasFrames) stepTweens(performance.now());
  });
}
export function setTweenFrames(available: boolean) {
  hasFrames = available;
  if (!hasFrames) settleWithoutFrame();
}
export const ease = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t: number) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  elastic: (t: number) => (t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  lin: (t: number) => t,
};
export function tween(dur: number, fn: TweenFn, o: { ease?: (t: number) => number; done?: () => void; delay?: number } = {}) {
  const tw: Tw = { t0: performance.now() + (o.delay || 0) * 1000, dur: dur * 1000, fn, done: o.done, ease: o.ease || ease.out };
  tweens.add(tw);
  if (!hasFrames) settleWithoutFrame();
  return () => tweens.delete(tw);
}
export function stepTweens(now: number) {
  if (!tweens.size) return;
  // Finish on a frame, including cleanup and chained actions, even when motion is disabled mid-tween.
  const skip = !hasFrames || reducedMotion();
  for (const tw of [...tweens]) {
    // A preceding callback can cancel another entry in this frame's snapshot.
    if (!tweens.has(tw) || (!skip && now < tw.t0)) continue;
    const k = skip || !tw.dur ? 1 : Math.min(1, (now - tw.t0) / tw.dur);
    try { tw.fn(tw.ease(k)); } catch (e) { console.error(e); }
    if (k >= 1 && tweens.delete(tw)) { try { tw.done?.(); } catch (e) { console.error(e); } }
  }
}

/* ── confetti ── */
const CONF = [P.red, P.sun, P.blue, P.leaf, P.peach, P.plum, P.pink, P.sky];
const showers = new Map<() => boolean, THREE.Object3D>();
/** A burst of tumbling confetti and stars from a point, cleaned up on its own. */
export function confetti(parent: THREE.Object3D, at: THREE.Vector3, o: { n?: number; power?: number; colors?: number[]; stars?: boolean } = {}) {
  const n = o.n ?? 40, power = o.power ?? 3;
  if (!hasFrames || reducedMotion() || n <= 0) return () => false;
  // Even a flurry of ten-finger taps gets a fresh burst. Retire the oldest first.
  if (showers.size >= 12) showers.keys().next().value?.();
  // Two draw calls for a whole shower. The tiny paper rectangles don't need rounded bevels.
  const nStars = o.stars ? Math.ceil(n / 3) : 0;
  const paper = new THREE.InstancedMesh(g('paper', () => new THREE.BoxGeometry(0.16, 0.04, 0.1)), plastic(0xffffff), n - nStars);
  const stars = nStars ? new THREE.InstancedMesh(starGeo(), plastic(P.sun, { glow: 0.3 }), nStars) : null;
  const batches = stars ? [paper, stars] : [paper];
  for (const batch of batches) {
    batch.position.copy(at);
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    parent.add(batch);
  }
  const colors = o.colors?.length ? o.colors : CONF, color = new THREE.Color();
  const bits: { batch: THREE.InstancedMesh; index: number; v: THREE.Vector3; w: THREE.Vector3 }[] = [];
  let p = 0, s = 0;
  for (let i = 0; i < n; i++) {
    const batch = stars && i % 3 === 0 ? stars : paper;
    const index = batch === paper ? p++ : s++;
    if (batch === paper) paper.setColorAt(index, color.setHex(colors[i % colors.length]));
    const a = Math.random() * Math.PI * 2, up = 0.6 + Math.random() * 0.9;
    bits.push({ batch, index, v: new THREE.Vector3(Math.cos(a) * power * (0.3 + Math.random() * 0.7), up * power * 1.4, Math.sin(a) * power * (0.3 + Math.random() * 0.7)), w: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9) });
  }
  const transform = new THREE.Object3D();
  const clean = () => {
    showers.delete(cancel);
    for (const batch of batches) { batch.removeFromParent(); batch.dispose(); }
  };
  const place = (k: number) => {
    // Integrate gravity and linear drag analytically. Every screen sees the same arc.
    const t = k * 2.6, travel = (1 - Math.exp(-0.9 * t)) / 0.9, fall = (t - travel) * 6.5 / 0.9;
    const size = Math.min(1, (1 - k) / 0.3);
    for (const b of bits) {
      transform.position.copy(b.v).multiplyScalar(travel); transform.position.y -= fall;
      transform.rotation.set(b.w.x * t, b.w.y * t, b.w.z * t);
      transform.scale.setScalar(b.batch === stars ? size * 0.35 : size);
      transform.updateMatrix();
      b.batch.setMatrixAt(b.index, transform.matrix);
    }
    for (const batch of batches) batch.instanceMatrix.needsUpdate = true;
  };
  place(0);
  const stop = tween(2.6, place, { ease: ease.lin, done: clean });
  const cancel = () => { if (!stop()) return false; clean(); return true; };
  showers.set(cancel, parent);
  return cancel;
}

/** A puffy five-point star, extruded. */
export function starGeometry(r = 0.5, ri = 0.22, depth = 0.14): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rad = i % 2 ? ri : r;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    if (i) s.lineTo(x, y); else s.moveTo(x, y);
  }
  s.closePath();
  const geom = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
  geom.center();
  return geom;
}
export const starGeo = () => g('star:1', () => starGeometry(0.5, 0.24, 0.14));

/** A heart, extruded. */
export const heartGeo = () => g('heart', () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.15, -0.35, -0.55, -0.1, -0.55, 0.18);
  s.bezierCurveTo(-0.55, 0.45, -0.25, 0.55, 0, 0.3);
  s.bezierCurveTo(0.25, 0.55, 0.55, 0.45, 0.55, 0.18);
  s.bezierCurveTo(0.55, -0.1, 0.15, -0.35, 0, -0.5);
  const geom = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 });
  geom.center();
  return geom;
});

/** Soft round shadow blob under a toy. */
export function blob(r = 0.6): THREE.Mesh {
  const tex = g('blobtex', () => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d')!; const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(29,42,92,0.35)'); gr.addColorStop(1, 'rgba(29,42,92,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    const geom = new THREE.PlaneGeometry(1, 1);
    (geom as unknown as { userData: Record<string, unknown> }).userData.tex = t;
    return geom;
  });
  if (!mats.has('blob')) mats.set('blob', new THREE.MeshBasicMaterial({ map: tex.userData.tex, transparent: true, depthWrite: false }));
  const m = new THREE.Mesh(tex, mats.get('blob')!);
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(r * 2);
  return m;
}

export function clearConfetti(o: THREE.Object3D) {
  // A departing room mustn't keep animating offscreen until every scrap lands.
  for (const [cancel, parent] of showers) {
    let owner: THREE.Object3D | null = parent;
    while (owner && owner !== o) owner = owner.parent;
    if (owner) cancel();
  }
}

export function disposeTree(o: THREE.Object3D) {
  clearConfetti(o);
  // Kit resources live across rooms. A room's custom geometry and materials belong to that room.
  const disposed = new Set<THREE.BufferGeometry>(), keepMaterial = new Set(mats.values());
  o.traverse((x) => {
    const s = x as THREE.Sprite;
    if (s.isSprite) { (s.material as THREE.SpriteMaterial).map?.dispose(); s.material.dispose(); }
    const mesh = x as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!geoBytes.has(mesh.geometry) && !disposed.has(mesh.geometry)) { mesh.geometry.dispose(); disposed.add(mesh.geometry); }
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!keepMaterial.has(m)) { m.dispose(); keepMaterial.add(m); }
    }
  });
}

/** Drop the renderer's references to the old WebGL context while it's
 * still lost. Three will re-upload the same geometry, pixels and instance
 * data when drawing resumes. Leave the toys and their play state intact. */
export function releaseGraphics(scene: THREE.Scene) {
  const geometry = new Set(geos.values()), materials = new Set(mats.values());
  const textures = new Set<THREE.Texture>();
  if (scene.background instanceof THREE.Texture) textures.add(scene.background);
  if (scene.environment) textures.add(scene.environment);
  scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) geometry.add(mesh.geometry);
    if (Array.isArray(mesh.material)) mesh.material.forEach(m => materials.add(m));
    else if (mesh.material) materials.add(mesh.material);
    if (o instanceof THREE.InstancedMesh) o.dispose();
    if (o instanceof THREE.DirectionalLight && o.shadow.map) {
      o.shadow.dispose();
      o.shadow.map = o.shadow.mapPass = null;
    }
  });
  for (const g of geometry) g.dispose();
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
    if (m instanceof THREE.ShaderMaterial)
      for (const u of Object.values(m.uniforms)) if (u.value instanceof THREE.Texture) textures.add(u.value);
    m.dispose();
  }
  for (const t of textures) t.dispose();
}
