/* Small pieces shared by the transforming rooms. All coordinates belong to the stage. */
import * as T from 'three';
import { film } from '../world/film';
import { P, blob, geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { makeToy, type ToyCtl } from '../world/toys';
import type { Activity, PlayContext, Point, Touch } from './types';

export const TAU = Math.PI * 2;
export const clamp = T.MathUtils.clamp;
export const mix = T.MathUtils.lerp;
export const colors = [0xff3852, 0xffac19, 0x34cf8e, 0x24afff, 0x995bea, 0xff7297];
export const at = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);
/** A gesture follows its target through nested joints, tilts and scales. */
export const mark = (object:T.Object3D,x=0,y=0,z=0)=>object.localToWorld(at(x,y,z));
export function group(parent: T.Object3D, x = 0, y = 0, z = 0, key = '') {
  const g = new T.Group();
  g.position.set(x, y, z);
  if (key) g.userData.pick = key;
  parent.add(g);
  return g;
}
/** A solid pick volume for an open loop or narrow handle. Material visibility
 * keeps it out of the render passes without hiding it from the raycaster. */
export function handle(parent:T.Object3D, x:number, y:number, z:number, w:number, h:number, d:number) {
  const volume = new T.Mesh(geo.ball(8),new T.MeshBasicMaterial({visible:false}));
  volume.position.set(x,y,z);
  volume.scale.set(w,h,d);
  parent.add(volume);
}
export const bead = (color: number, x: number, y: number, z: number, r: number, h = r, d = r) =>
  part(geo.ball(r > .55 ? 28 : 16), plastic(color), x, y, z, r, h, d);
export const rim = (color: number, r: number, tube: number, y: number) =>
  part(geo.ring(r, tube, r>.9?72:r>.35?36:20), plastic(color), 0, y).rotateX(Math.PI / 2);
export const plate = (color: number, r: number, h: number, y: number) =>
  part(geo.cyl(r, r, h, r>.9?72:r>.35?36:20), plastic(color), 0, y);
export const star = (x: number, y: number, z: number, size: number, color: number = P.sun) =>
  part(starGeo(), plastic(color, { glow: .32 }), x, y, z, size);
export function shade(parent: T.Object3D, r: number, x: number, y: number, z: number) {
  const s = blob(r); s.position.set(x, y, z); parent.add(s); return s;
}

/** One draw for a row of stitches, beads or rivets. Coordinates are local to the fixture. */
type Stud = [x:number,y:number,z:number,r:number,h?:number,d?:number,angle?:number];
export function studs(s:Scene, parent:T.Object3D, color:number, n:number, place:(i:number)=>Stud) {
  const mesh=s.batch(n,geo.ball(8),plastic(color),parent);
  const pin=new T.Object3D();
  for(let i=0;i<n;i++){
    const [x,y,z,r,h=r,d=r,angle=0]=place(i);
    pin.position.set(x,y,z);
    pin.scale.set(r,h,d);
    pin.rotation.z=angle;
    pin.updateMatrix();
    mesh.setMatrixAt(i,pin.matrix);
  }
  mesh.instanceMatrix.setUsage(T.StaticDrawUsage);
  return mesh;
}

export function cord(parent:T.Object3D, color:number, r:number, points:T.Vector3[], segments=16){
  const path=new T.CatmullRomCurve3(points);
  const cable=part(new T.TubeGeometry(path,segments,r,8),plastic(color));
  cable.castShadow=false;
  parent.add(cable);
  return cable;
}

// Start on contact. A wobbly pat or a long hold gives one response, then
// every full stroke gives another without an extra tap on release.
export function swipes(step: number, pat: (p: Touch) => void, act: (p: Touch, dx: number, dy: number) => void) {
  const last = new Map<number, Point>();
  return {
    down(p: Touch) { last.set(p.id, { x: p.x, y: p.y }); pat(p); },
    move(p: Touch) {
      const a = last.get(p.id);
      if (!a) return;
      const dx = p.x - a.x, dy = p.y - a.y;
      if (Math.hypot(dx, dy) < step) return;
      act(p, dx, dy);
      a.x = p.x; a.y = p.y;
    },
    up(p: Touch) { last.delete(p.id); },
  };
}

export class Scene {
  readonly root: T.Group;
  readonly toys: ToyCtl[] = [];
  readonly batches: T.InstancedMesh[] = [];
  readonly ctx: PlayContext;
  private coat?: T.ShaderMaterial;
  private classes = new Set<string>();
  constructor(ctx: PlayContext) { this.ctx = ctx; this.root = ctx.root; }
  toy(type: number, size: number, x = 0, y = 0, z = 0, parent: T.Object3D = this.root) {
    const toy = makeToy(type, { poseable: type === 1 });
    toy.root.position.set(x, y, z); toy.root.scale.setScalar(size);
    toy.root.userData.pick = 'toy' + this.toys.length;
    toy.root.userData.playType = type;
    parent.add(toy.root); this.toys.push(toy); return toy;
  }
  batch(n: number, geometry: T.BufferGeometry, material: T.Material, parent: T.Object3D = this.root) {
    const mesh = new T.InstancedMesh(geometry, material, n);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.raycast = () => {};
    parent.add(mesh); this.batches.push(mesh);
    return mesh;
  }
  bubble(parent: T.Object3D, r: number) {
    const m = new T.Mesh(geo.ball(r>1?40:r>.75?28:16), this.coat ??= film());
    m.scale.setScalar(r); m.renderOrder = 3; parent.add(m); return m;
  }
  style(name: string, on = true) {
    document.body.classList.toggle(name, on);
    if (on) this.classes.add(name); else this.classes.delete(name);
  }
  finish(game: Activity): Activity {
    return {
      ...game,
      tick: (t, dt) => {
        const time = reducedMotion() ? 0 : t;
        for (const toy of this.toys) if (toy.root.visible) toy.tick(time, dt);
        game.tick(time, dt);
      },
      dispose: () => {
        game.dispose?.();
        for (const toy of this.toys) toy.dispose();
        for (const mesh of this.batches) mesh.dispose();
        for (const name of this.classes) document.body.classList.remove(name);
      },
    };
  }
}
