import * as T from 'three';
import { geo, part, plastic, sharedGeometry, sharedMaterial } from './kit';

type Point = [number, number, number];
export const sides = [-1, 1];
export const pi = Math.PI;
export const tau = 2 * pi;
export function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const group = new T.Group();
  parent.add(group); group.position.set(x, y, z);
  return group;
}
export function oval(c: number, x: number, y: number, z: number, w: number, h = w, d = w, n = 16) {
  return part(geo.ball(n), plastic(c), x, y, z, w, h, d);
}
export function block(c: number, x: number, y: number, z: number, w: number, h: number, d: number, r = .018) {
  return part(geo.box(w, h, d, r), plastic(c), x, y, z);
}
export function band(c: number, y: number, r: number, t: number, n = 32) {
  return part(geo.ring(r, t, n), plastic(c), 0, y).rotateX(pi / 2);
}
/** Pottery profiles run from the foot to the lip. */
export function turned(color: number, profile: [number, number][], n = 36) {
  return part(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), n), plastic(color));
}
export function cord(c: number, r: number, pts: Point[], n = 16) {
  const line = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
  return part(new T.TubeGeometry(line, n, r, 7), plastic(c));
}
export function cutout(c: number, coords: [number, number][], d: number, bevel = .012) {
  const outline = new T.Shape(coords.map(([x, y]) => new T.Vector2(x, y)));
  const shape = new T.ExtrudeGeometry(outline, {
    depth: d - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
  });
  shape.translate(0, 0, bevel - d / 2);
  return part(shape, plastic(c));
}

/** A reusable patch for bent paper, cloth and folded ribbons. */
export function sheet(c: number, w: number, h: number, at: (u: number, v: number) => Point) {
  const xyz: number[] = [], index: number[] = [];
  const uv = new Float32Array(2*(w+1)*(h+1));
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
    xyz.push(...at(i / w, j / h));
    const k = j * (w + 1) + i;
    uv[k*2] = i/w; uv[k*2+1] = j/h;
    if (j && i) index.push(k - w - 2, k - w - 1, k, k - w - 2, k, k - 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv,2));
  g.setIndex(index); g.computeVertexNormals();
  return part(g, plastic(c));
}

// All bears share one tile of flocking. On turned metal, stretch the
// grain around the rim and let it break up just the specular highlight.
function grain(n:number) {
  const data = new Uint8Array(n * n * 4);
  let seed = 9531;
  for (let i = 0; i < data.length; i += 4) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    data[i] = data[i + 1] = data[i + 2] = 163 + (seed >>> 24) * .36;
    data[i + 3] = 255;
  }
  return data;
}
function tile(data: Uint8Array, x = 4, y = 2) {
  const n = Math.sqrt(data.length/4);
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(x, y);
  tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

type Finish = 'enamel' | 'plush' | 'paper' | 'brass' | 'rubber' | 'silk';
function finish(kind: Finish) {
  return sharedMaterial('finish:' + kind, () => {
    const common = { vertexColors: true };
    switch (kind) {
      case 'plush': {
        const n=256, stride=n*4, pile=grain(n), map=tile(pile);
        const normals = new Uint8Array(pile.length);
        // Wrapped differences keep the seams of each tiny tuft continuous.
        for (let i=0; i<pile.length; i+=4) {
          const col=i%stride, row=i-col, wrap=pile.length-1;
          normals[i] = 128 + pile[row+(col+stride-4)%stride] - pile[row+(col+4)%stride];
          normals[i+1] = 128 + pile[(i-stride)&wrap] - pile[(i+stride)&wrap];
          normals[i+2] = normals[i+3] = 255;
        }
        return new T.MeshPhysicalMaterial({ ...common, map, roughnessMap: map, roughness: 1,
          sheen: .82, sheenColor: 0xffddbd, sheenRoughness: .73,
          normalMap: tile(normals), normalScale: new T.Vector2(.38,.38) });
      }
      case 'rubber': return new T.MeshStandardMaterial({ ...common, roughness: .61 });
      case 'paper': return new T.MeshStandardMaterial({ ...common, side: T.DoubleSide, roughness: .76 });
      case 'silk': return new T.MeshPhysicalMaterial({ ...common, side: T.DoubleSide, roughness: .38, sheen: .6, sheenColor: 0xffb779 });
      case 'brass': return new T.MeshStandardMaterial({ ...common, metalness: .51, roughness: .3, roughnessMap: tile(grain(64),.5,4) });
      default: return new T.MeshPhysicalMaterial({ ...common, roughness: .31, clearcoat: .39, clearcoatRoughness: .21 });
    }
  });
}

/** Retain the grid dimensions of regular surfaces for the small, distant
 * versions used in crowded rooms. Never hold onto the source meshes. */
export interface Patch { first: number; cols: number; rows: number; kind: 'round' | 'turned' | 'box' }
export const castLayout = new WeakMap<T.BufferGeometry, { recipe: string; patches: Patch[] }>();
function surface(g: T.BufferGeometry, first: number, list: Patch[]) {
  if (!g.index) return;
  if (g.type === 'RoundedBoxGeometry') {
    const n = Math.sqrt(g.attributes.position.count / 6);
    if (Number.isInteger(n) && n % 2 === 0) {
      for (let i = 0; i < 6; i++) list.push({ first: first + i*n*n, cols: n-1, rows: n-1, kind: 'box' });
    }
    return;
  }
  let cols: number, rows: number;
  if (g instanceof T.SphereGeometry) {
    cols = g.parameters.widthSegments; rows = g.parameters.heightSegments;
  } else if (g instanceof T.TorusGeometry) {
    cols = g.parameters.tubularSegments; rows = g.parameters.radialSegments;
  } else if (g instanceof T.LatheGeometry) {
    cols = g.parameters.points.length-1; rows = g.parameters.segments;
  } else return;
  if (cols <= 8 && rows <= 6) return;
  if (Number.isInteger(cols) && Number.isInteger(rows) && (cols+1)*(rows+1) === g.attributes.position.count)
    list.push({ first, cols, rows, kind: g instanceof T.LatheGeometry ? 'turned' : 'round' });
}

/** Cast each rigid assembly into one indexed mesh, once per design. The recipe only
 * runs on first use. Animated joints and translucent shells stay separate. */
export function cast(id: string, build: (g: T.Group) => void, kind: Finish = 'enamel') {
  const recipe = 'cast:' + kind + ':' + id;
  const geometry = sharedGeometry(recipe, () => {
    const g = new T.Group();
    build(g); g.updateMatrixWorld(true);
    const pieces: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
    let vertices = 0, indices = 0;
    g.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      pieces.push(o);
      const n = o.geometry.attributes.position.count;
      vertices += n; indices += o.geometry.index?.count ?? n;
    });
    const points = new Float32Array(vertices * 3), normals = new Float32Array(points.length);
    const rgb = new Float32Array(points.length);
    const uv = kind === 'plush' || kind === 'brass' ? new Float32Array(vertices * 2) : null;
    const faces = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    const normal = new T.Matrix3();
    const surfaces: Patch[] = [];
    let begin = 0, next = 0;
    for (const piece of pieces) {
      surface(piece.geometry, begin, surfaces);
      // These recipes all use tightly packed position and normal triples.
      // Copy the whole assembly in one pass, with no per-vertex objects.
      const { position, normal: local } = piece.geometry.attributes;
      const p = position.array, n = local.array, m = piece.matrixWorld.elements;
      const a = normal.getNormalMatrix(piece.matrixWorld).elements;
      const {r,g,b} = piece.material.color;
      for (let i = 0, j = 3*begin; i < p.length; i+=3, j+=3) {
        const x = p[i], y = p[i+1], z = p[i+2];
        points[j]   = m[0]*x + m[4]*y + m[8]*z + m[12];
        points[j+1] = m[1]*x + m[5]*y + m[9]*z + m[13];
        points[j+2] = m[2]*x + m[6]*y + m[10]*z + m[14];
        const nx = n[i], ny = n[i+1], nz = n[i+2];
        const u = a[0]*nx + a[3]*ny + a[6]*nz;
        const v = a[1]*nx + a[4]*ny + a[7]*nz;
        const w = a[2]*nx + a[5]*ny + a[8]*nz;
        const scale = 1/(Math.sqrt(u*u + v*v + w*w) || 1);
        normals[j] = u*scale; normals[j+1] = v*scale; normals[j+2] = w*scale;
        rgb[j] = r; rgb[j+1] = g; rgb[j+2] = b;
      }
      if (uv && piece.geometry.attributes.uv) uv.set(piece.geometry.attributes.uv.array, 2*begin);
      const index = piece.geometry.index?.array;
      if (index) for (let i=0; i<index.length; i++) faces[next++] = begin+index[i];
      else for (let i=0; i<position.count; i++) faces[next++] = begin+i;
      begin += position.count;
    }
    const shape = new T.BufferGeometry();
    if (surfaces.length) castLayout.set(shape, { recipe, patches: surfaces });
    shape.setAttribute('position', new T.BufferAttribute(points, 3));
    shape.setAttribute('normal', new T.BufferAttribute(normals, 3));
    shape.setAttribute('color', new T.BufferAttribute(rgb, 3));
    shape.setIndex(new T.BufferAttribute(faces, 1));
    if (uv) shape.setAttribute('uv', new T.BufferAttribute(uv, 2));
    return shape;
  });
  return part(geometry, finish(kind));
}
