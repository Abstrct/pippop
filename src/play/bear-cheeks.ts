import * as T from 'three';
import { audio } from '../core/audio';
import { reducedMotion } from '../world/kit';
import type { BearRig } from '../world/toys';
import { world } from '../world/world';
import type { Activity, Touch } from './types';

const { abs, min, max } = Math;
const clamp = (x: number, lo: number, hi: number) => max(lo, min(hi, x));

/** One spring for each hand. Soft limits keep a finger on the far edge
 * from folding Bear inside out. The release has a little overshoot. */
class Cheek {
  finger?: Touch;
  x = 0; y = 0;
  private vx = 0;
  private vy = 0;

  constructor(readonly side: number) {}

  step(dt: number, held: boolean, still: boolean) {
    const p = held ? this.finger : undefined;
    const x = p ? this.side * (.022 + .157 * Math.tanh(p.dx * this.side * 1.2)) : 0;
    const y = p ? .064 * Math.tanh(p.dy * 1.8) : 0;
    const tx = this.side * max(-.05, this.side * x);
    if (still) {
      this.vx = this.vy = 0; this.x = tx; this.y = y;
      return;
    }
    // Short substeps keep the response consistent at 20 through 120 Hz.
    const n = max(1, Math.ceil(120 * dt)), h = dt / n;
    const k = p ? 1680 : 567, drag = p ? 64 : 18;
    for (let i = 0; i < n; i++) {
      this.vx += ((tx - this.x) * k - this.vx * drag) * h;
      this.vy += ((y - this.y) * k - this.vy * drag) * h;
      this.x = this.side * clamp(this.side * (this.x + h * this.vx), -.05, .202);
      this.y = clamp(this.y + h * this.vy, -.072, .072);
    }
    if (!p && abs(this.x) + abs(this.y) + .03 * (abs(this.vx) + abs(this.vy)) < .00075) {
      this.vx = this.vy = this.x = this.y = 0;
    }
  }
}

/** Stretch the stitched head itself. Only a bear whose cheeks have
 * been pulled ever acquires a private mesh. The pink patches share the
 * same displacement field as the fur underneath them. */
function stretch(mesh: T.Mesh, left: Cheek, right: Cheek) {
  const rest = mesh.geometry;
  const soft = mesh.geometry = rest.clone(); // disposed with this room
  const position = soft.getAttribute('position') as T.BufferAttribute;
  const normal = soft.getAttribute('normal') as T.BufferAttribute;
  position.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  soft.boundingBox = null;
  soft.boundingSphere = new T.Sphere(new T.Vector3(), .85);
  const base = rest.getAttribute('position').array, n = rest.getAttribute('normal').array;
  const xyz = position.array, normals = normal.array;
  // Store just the affected vertices, their falloff and its derivatives.
  const table: number[] = [];
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i], y = (base[i+1]+.046)/.28, z = (base[i+2]-.183)/.42;
    const q = 1-y*y-z*z, u = clamp((abs(x)-.122)/.192, 0, 1);
    if (q <= 0 || !u) continue;
    const s = u*u*(3-2*u), dx = Math.sign(x)*6*u*(1-u)/.192;
    const fade = q*q*(3-2*q), slope = -12*s*q*(1-q);
    table.push(i, s*fade, dx*fade, slope*y/.28, slope*z/.42);
  }
  const patch = Float32Array.from(table);
  return () => {
    for (let j = 0; j < patch.length; j += 5) {
      const i = patch[j], w = patch[j+1], gx = patch[j+2], gy = patch[j+3], gz = patch[j+4];
      const {x,y} = base[i] < 0 ? left : right;
      xyz[i] = base[i] + x*w;
      xyz[i+1] = base[i+1] + y*w;
      // Inverse-transpose of the local stretch. This keeps the soft
      // highlights attached without rebuilding the whole triangle mesh.
      const d = (x*n[i]+y*n[i+1]) / (1+x*gx+y*gy);
      const nx = n[i]-d*gx, ny = n[i+1]-d*gy, nz = n[i+2]-d*gz;
      const scale = 1 / (Math.sqrt(nx*nx + ny*ny + nz*nz) || 1);
      normals[i] = nx*scale; normals[i+1] = ny*scale; normals[i+2] = nz*scale;
    }
    position.needsUpdate = normal.needsUpdate = true;
  };
}

/** A normal pat remains a pat. Two fingers on the rosy patches, or a
 * single outward tug, take over from the brush until the hands let go. */
export function cheeks(bear: BearRig, play: Activity) {
  const left = new Cheek(-1), right = new Cheek(1);
  const hit = new T.Vector3();
  const sample: [T.Vector3,T.Vector3] = [new T.Vector3(),new T.Vector3()];
  let held = false, moving = false, taught = false;
  let update: ReturnType<typeof stretch> | undefined;

  function center(side: number, out: T.Vector3) {
    return bear.head.localToWorld(out.set(side*.254,-.039,.294));
  }
  function near(p: Touch, cheek: Cheek) {
    if (cheek.finger || p.key === 'feather') return false;
    center(cheek.side,hit);
    const camera = world.camera.position;
    // Touch samples are on the drum's z=0 plane. Project onto it too.
    const k = hit.z / (camera.z-hit.z);
    const x = p.x - hit.x - k*(hit.x - camera.x);
    const y = p.y - hit.y - k*(hit.y - camera.y);
    return x*x + y*y < .43;
  }
  const finger = (p: Touch) => left.finger?.id === p.id ? left : right.finger?.id === p.id ? right : null;
  function grab(p: Touch) {
    play.up?.(p, true);
    held = moving = true;
    audio.material('plush');
  }
  return {
    down(p: Touch) {
      const c = near(p,left) ? left : near(p,right) ? right : null;
      if (c) {
        c.finger = p;
        const other = c === left ? right : left;
        if (!held && other.finger) grab(other.finger);
      }
      return held;
    },
    move(p: Touch) {
      const c = finger(p);
      if (c) c.finger = p;
      if (c && !held && p.dx*c.side > .23 && p.dx*c.side > abs(p.dy)*.74) grab(p);
      return held;
    },
    up(p: Touch, cancelled: boolean) {
      const c = finger(p), caught = held;
      if (c) {
        c.finger = undefined;
        if (held && !left.finger && !right.finger) {
          held = false;
          if (!cancelled) {
            const amount = min(1, 3.2*(abs(left.x)+abs(right.x)));
            audio.material('rubber', .47 + .53*amount);
            taught = true;
          }
        }
      }
      return caught;
    },
    get held() { return held; },
    get learned() { return taught; },
    hint() {
      if (taught || moving || left.finger || right.finger) return;
      center(-1,sample[0]); center(1,sample[1]);
      return sample;
    },
    step(dt: number) {
      if (!moving) return 0;
      const still = reducedMotion();
      const lx = left.x, ly = left.y, rx = right.x, ry = right.y;
      left.step(dt, held, still);
      right.step(dt, held, still);
      if (lx !== left.x || ly !== left.y || rx !== right.x || ry !== right.y) {
        update ??= stretch(bear.plush, left, right);
        update();
      }
      moving = held || !!(left.x || right.x || left.y || right.y);
      bear.head.rotation.z += (right.y-left.y) * 1.12;
      bear.head.rotation.y += (right.x+left.x) * .52;
      bear.crown.rotation.z -= (right.y-left.y) * 1.54;
      return min(1, (abs(left.x)+abs(right.x))*4.8 + (abs(left.y)+abs(right.y))*6);
    },
  };
}
