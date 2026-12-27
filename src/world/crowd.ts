/* A full mat has hundreds of pieces, many only a pixel or two across.
 * Group the repeated pieces into instanced draws, and keep all the real
 * joints moving, blinking and taking taps on their original surfaces. */
import * as T from 'three';
import { small } from './small';
import type { ToyCtl } from './toys';
import { PICK_ONLY, world } from './world';

interface Toy { ctl: ToyCtl; u?: { hidden: boolean }; hearts?: T.Group }
interface Size { id: string; toy: ToyCtl; close: boolean }
interface Piece { mesh: T.Mesh; mask: number; owner?: Size }
interface Draw { proxy: T.Mesh; pieces: Piece[] }

/** A toy can leave this group for a close-up or a farewell animation. */
function onStage(o: T.Object3D | null, stage: T.Group) {
  while (o !== stage) {
    if (!o?.visible) return false;
    o = o.parent;
  }
  return true;
}

export class Crowd extends T.Group {
  private draws: Draw[] = [];
  private sizes: Size[] = [];
  private layout = '';
  private packed = false;
  private inverse = new T.Matrix4();
  private local = new T.Matrix4();
  focus: string | null = null;
  other: string | null = null;

  /** Repack only on a change of cast, a hide/reveal or a new row of hearts.
   * Leave transparent toys, tags, progress and selection rings independent. */
  arrange(toys: ReadonlyMap<string | number, Toy>, ...decorations: (T.Object3D | null)[]) {
    if (!world.ok || toys.size < 8) { this.release(); return; }
    let layout = '';
    for (const t of toys.values()) if (!t.u?.hidden) layout += t.ctl.body.id+'.'+(t.hearts?.id ?? 0)+',';
    for (const o of decorations) if (o) layout += o.id+'-'+o.children.length+',';
    if (layout === this.layout) return;
    this.release();
    this.layout = layout;
    const bins = new Map<string, Piece[]>();
    const collect = (root: T.Object3D, owner?: Size) => {
      root.traverse(o => {
        if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || Array.isArray(o.material)) return;
        const mat = o.material;
        if (!mat.visible || mat.transparent || mat.isShaderMaterial) return;
        const key = mat.id+':'+o.geometry.id+':'+o.castShadow+':'+o.receiveShadow+':'+!!owner;
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key)!.push({ mesh: o, mask: o.layers.mask, owner });
      });
    };
    for (const [id, t] of toys) if (!t.u?.hidden) {
      const owner = { id: String(id), toy: t.ctl, close: false };
      this.sizes.push(owner);
      collect(t.ctl.body, owner);
      if (t.hearts) collect(t.hearts, owner);
    }
    for (const o of decorations) if (o) collect(o);
    for (const pieces of bins.values()) {
      const { mesh, owner } = pieces[0];
      const shape = owner ? small(mesh.geometry) : mesh.geometry;
      if (shape === mesh.geometry && pieces.length < 3) continue;
      const proxy = pieces.length === 1
        ? new T.Mesh(shape, mesh.material)
        : new T.InstancedMesh(shape, mesh.material, pieces.length);
      proxy.castShadow = mesh.castShadow;
      proxy.receiveShadow = mesh.receiveShadow;
      if (proxy instanceof T.InstancedMesh) {
        proxy.frustumCulled = false;
        proxy.instanceMatrix.setUsage(T.DynamicDrawUsage);
      } else {
        proxy.matrixAutoUpdate = false;
        proxy.matrixWorldAutoUpdate = false;
      }
      this.add(proxy);
      this.draws.push({ proxy, pieces });
    }
  }

  /** Children's world matrices are current here, just before both shadow
   * and colour passes. Keep instances in this room's own coordinates. */
  override updateMatrixWorld(force?: boolean) {
    if (!this.visible && this.draws.length) {
      // A visitor to the turntable leaves its old group behind.
      this.restore();
      return;
    }
    super.updateMatrixWorld(force);
    if (!this.draws.length) return;
    this.packed = true;
    this.inverse.copy(this.matrixWorld).invert();
    const { camera, renderer } = world;
    const eye = camera.matrixWorldInverse.elements;
    // Use the renderer's CSS height without a layout read on each frame.
    const pixels = camera.projectionMatrix.elements[5]*renderer.domElement.height*.5/renderer.getPixelRatio();
    for (const size of this.sizes) {
      const m = size.toy.root.matrixWorld.elements;
      const depth = -(eye[2]*m[12]+eye[6]*m[13]+eye[10]*m[14]+eye[14]);
      // Give wide toys a minimum span and keep a gap between thresholds
      // so floating or spinning near the boundary doesn't chatter.
      const height = pixels*Math.max(size.toy.height, 1.25);
      size.close = size.id === this.focus || size.id === this.other || height > depth*(size.close ? 76 : 92);
    }
    for (const { proxy, pieces } of this.draws) {
      let n = 0;
      const instanced = proxy instanceof T.InstancedMesh;
      for (const { mesh, owner, mask } of pieces) {
        if (owner?.close || !onStage(mesh, this)) { mesh.layers.mask = mask; continue; }
        mesh.layers.set(PICK_ONLY);
        if (instanced) proxy.setMatrixAt(n, this.local.multiplyMatrices(this.inverse, mesh.matrixWorld));
        else proxy.matrixWorld.copy(mesh.matrixWorld);
        n++;
      }
      proxy.visible = n > 0;
      if (instanced) { proxy.count = n; proxy.instanceMatrix.needsUpdate = true; }
    }
  }

  private restore() {
    if (!this.packed) return;
    for (const { pieces } of this.draws) for (const { mesh, mask } of pieces) mesh.layers.mask = mask;
    this.packed = false;
  }

  release() {
    this.restore();
    for (const { proxy } of this.draws) {
      this.remove(proxy);
      if (proxy instanceof T.InstancedMesh) proxy.dispose();
    }
    this.layout = '';
    this.draws.length = this.sizes.length = 0;
  }
}
