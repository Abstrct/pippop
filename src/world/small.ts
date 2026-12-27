/* Shared moulds for small toys and distant scenery. */
import * as T from 'three';
import { castLayout, type Patch } from './craft';
import { geo, heartGeo, sharedGeometry } from './kit';

/** Sample a grid at roughly half resolution. Keep both ends, including
 * the two independent sides of a seam. */
function sample(i: number, n: number, min: number, box: boolean) {
  if (box) {
    // Don't join across the flat face between the two rounded edges.
    const half = (n-1)/2;
    const j = Math.min(i, n-i);
    const k = j === half ? j : 2*Math.floor(j/2);
    return i <= half ? k : n-k;
  }
  const segments = Math.max(min, Math.round(n/4)*2);
  if (!i || i === n || segments >= n) return i;
  // Keep interior rows off the poles. Each pole is already a single point.
  const j = Math.max(1, Math.min(segments-1, Math.round(i*segments/n)));
  return Math.round(j*n/segments);
}

/** Collapse neighbouring rows and columns of the mould. Keep colours,
 * normals, UVs, hard edges and the complete profile of every turned part.
 * Unrecognised pieces retain their original triangles. */
function pack(source: T.BufferGeometry, patches: Patch[]) {
  const count = source.attributes.position.count;
  const Index = count > 65535 ? Uint32Array : Uint16Array;
  const remap = new Index(count);
  for (let i = 0; i < count; i++) remap[i] = i;
  for (const { first, cols, rows, kind } of patches) {
    const w = cols+1;
    // All rows use the same columns. Sample the first row just once.
    if (kind !== 'turned') {
      for (let x = 0; x <= cols; x++) remap[first+x] = first + sample(x, cols, 8, kind === 'box');
    }
    for (let y = 1; y <= rows; y++) {
      const offset = sample(y, rows, 6, kind === 'box')*w;
      for (let x = 0; x <= cols; x++) remap[first+y*w+x] = remap[first+x]+offset;
    }
  }
  const old = source.index!.array;
  const slots = new Index(count); // one-based, zero means unused
  const indices = new Index(old.length);
  let vertices = 0, length = 0;
  for (let i = 0; i < old.length; i += 3) {
    const a = remap[old[i]], b = remap[old[i+1]], c = remap[old[i+2]];
    if (a === b || b === c || c === a) continue;
    indices[length++] = (slots[a] ||= ++vertices) - 1;
    indices[length++] = (slots[b] ||= ++vertices) - 1;
    indices[length++] = (slots[c] ||= ++vertices) - 1;
  }
  const result = new T.BufferGeometry();
  result.setIndex(new T.BufferAttribute(indices.slice(0, length), 1));
  for (const [key, attr] of Object.entries(source.attributes)) {
    const size = attr.itemSize;
    const data = new Float32Array(vertices*size), values = attr.array;
    for (let i = 0; i < count; i++) if (slots[i]) {
      const offset = (slots[i]-1)*size;
      for (let k = 0; k < size; k++) data[offset+k] = values[i*size+k];
    }
    result.setAttribute(key, new T.BufferAttribute(data, size));
  }
  return result;
}

// The tummy and feathers lie very close to the surface underneath.
// Preserve their smooth edges even when the toy is far away.
const keepDetail = new Set(['cast:plush:teddy-body', 'cast:enamel:duck-wing']);

export function small(source: T.BufferGeometry) {
  const layout = castLayout.get(source);
  if (layout && source.index && !keepDetail.has(layout.recipe)) {
    return sharedGeometry('small:'+layout.recipe, () => pack(source, layout.patches));
  }
  // Uncast eyes, noses, and the row of tiny hearts above each toy.
  if (source instanceof T.SphereGeometry && source.parameters.widthSegments > 12 &&
      source === geo.ball(source.parameters.widthSegments)) return geo.ball(12);
  if (source instanceof T.ExtrudeGeometry && source === heartGeo()) {
    return sharedGeometry('small:heart', () => {
      const { shapes, options } = source.parameters;
      return new T.ExtrudeGeometry(shapes, { ...options, curveSegments: 4, bevelSegments: 1 }).center();
    });
  }
  return source;
}
