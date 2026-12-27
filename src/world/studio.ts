import * as T from 'three';

/** The panel falloff is separable. Project each diffuser along the columns
 * and rows once instead of redoing the trigonometry for every pixel. */
function panel(w: number, h: number, x: number, y: number, a: number, b: number) {
  const soft = (distance: number) => Math.max(0, Math.min(1, (1 - Math.abs(distance)) * 7));
  const column = Float64Array.from({ length: w }, (_, i) => {
    const angle = ((i + .5) / w - .5) * 2 * Math.PI - x;
    return Math.cos(angle) < 0 ? 0 : soft(Math.cos(y) * Math.sin(angle) / a);
  });
  const row = Float64Array.from({ length: h }, (_, j) => soft((((j + .5) / h - .5) * Math.PI - y) / b));
  return (i: number, j: number) => Math.min(column[i], row[j]);
}

/** Three diffusers and a low blue bounce card. The renderer prefilters this miniature
 * panorama once and reuses it for everything from rubber to chrome. Keep the source
 * texture around so a lost WebGL context can recreate it. */
export function studio() {
  const w = 256, h = 128;
  const key = panel(w, h, 2.45, .65, .34, .46);
  const back = panel(w, h, -.56, .57, .18, .72);
  const rim = panel(w, h, .52, .22, .12, .49);
  const pixels = new Uint16Array(w * h * 4);
  const half = T.DataUtils.toHalfFloat;
  const opaque = half(1);
  for (let j = 0; j < h; j++) {
    const sky = .12 + .16 * (1 + Math.sin(((j + .5) / h - .5) * Math.PI));
    const base = half(sky);
    for (let i = 0; i < w; i++) {
      const left = 4.9 * key(i, j);
      const edge = 6 * back(i, j) + 2.6 * rim(i, j);
      const k = 4 * (j * w + i);
      if (!left && !edge) {
        pixels[k] = pixels[k + 1] = pixels[k + 2] = base;
      } else {
        pixels[k] = half(sky + left + .78 * edge);
        pixels[k + 1] = half(sky + .95 * left + .93 * edge);
        pixels[k + 2] = half(sky + .88 * left + edge);
      }
      pixels[k + 3] = opaque;
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.colorSpace = T.LinearSRGBColorSpace;
  map.needsUpdate = true;
  return map;
}
