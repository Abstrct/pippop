/* Small pieces shared by the transforming rooms. All coordinates belong to the stage. */
import * as T from 'three';
import { P, blob, geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { makeToy, type ToyCtl } from '../world/toys';
import type { Activity, PlayContext, Point, Touch } from './types';

export const TAU = Math.PI * 2;
export const clamp = T.MathUtils.clamp;
export const mix = T.MathUtils.lerp;
export const colors = [0xff3852, 0xffac19, 0x34cf8e, 0x24afff, 0x995bea, 0xff7297];
export const at = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);
export function group(parent: T.Object3D, x = 0, y = 0, z = 0, key = '') {
  const g = new T.Group();
  g.position.set(x, y, z);
  if (key) g.userData.pick = key;
  parent.add(g);
  return g;
}
export const bead = (color: number, x: number, y: number, z: number, r: number, h = r, d = r) =>
  part(geo.ball(r > .55 ? 28 : 16), plastic(color), x, y, z, r, h, d);
export const rim = (color: number, r: number, tube: number, y: number) =>
  part(geo.ring(r, tube, 72), plastic(color), 0, y).rotateX(Math.PI / 2);
export const plate = (color: number, r: number, h: number, y: number) =>
  part(geo.cyl(r, r, h, 72), plastic(color), 0, y);
export const star = (x: number, y: number, z: number, size: number, color: number = P.sun) =>
  part(starGeo(), plastic(color, { glow: .32 }), x, y, z, size);
export function shade(parent: T.Object3D, r: number, x: number, y: number, z: number) {
  const s = blob(r); s.position.set(x, y, z); parent.add(s); return s;
}

// Dragging across the toy works anywhere on the canvas, even if the first touch missed.
export function swipes(step: number, act: (p: Touch, dx: number, dy: number) => void) {
  const last = new Map<number, Point>();
  return {
    down(p: Touch) { last.set(p.id, { x: p.x, y: p.y }); },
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

// A thin film. Interference bands follow the view angle, not a painted circle.
function film() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec3 n, toward;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        toward = -p.xyz;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 n, toward;
      void main() {
        vec3 v = normalize(n);
        float f = 1.-clamp(dot(v,normalize(toward)),0.,1.);
        vec3 rainbow = .56+.44*cos(vec3(5.1,3.0,1.1)+13.*f+v.y*3.2);
        float glint = smoothstep(.96,.99,dot(v,normalize(vec3(-.53,.62,.59))));
        float rim = smoothstep(.58,.98,f);
        vec3 tint = mix(rainbow,vec3(1.),min(1.,glint+rim*.92));
        gl_FragColor = vec4(tint, min(.97,.07+f*f*.76+glint*.91+rim*.27));
        #include <colorspace_fragment>
      }`,
  });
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
    const m = new T.Mesh(geo.ball(40), this.coat ??= film());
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
