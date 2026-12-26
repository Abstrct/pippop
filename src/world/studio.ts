import * as T from 'three';

/** Three diffusers and a low blue bounce card. The renderer prefilters this miniature
 * panorama once and reuses it for everything from rubber to chrome. Keep the source
 * texture around so a lost WebGL context can recreate it. */
export function studio() {
  const w = 256, h = 128;
  const pixels = new Uint16Array(w * h * 4);
  const half = T.DataUtils.toHalfFloat;
  for (let j = 0; j < h; j++) {
    const lat = ((j + .5) / h - .5) * Math.PI;
    for (let i = 0; i < w; i++) {
      const az = ((i + .5) / w - .5) * 2 * Math.PI;
      const panel = (x: number, y: number, a: number, b: number) => {
        const dx = Math.cos(y) * Math.sin(az - x);
        if (Math.cos(az - x) < 0) return 0;
        return Math.max(0, Math.min(1, (1 - Math.max(Math.abs(dx / a), Math.abs((lat - y) / b))) * 7));
      };
      const left = 4.9 * panel(2.45, .65, .34, .46);
      const edge = 6 * panel(-.56, .57, .18, .72) + 2.6 * panel(.52, .22, .12, .49);
      const sky = .12 + .16 * (1 + Math.sin(lat));
      const k = 4 * (j * w + i);
      pixels[k] = half(sky + left + .78 * edge);
      pixels[k + 1] = half(sky + .95 * left + .93 * edge);
      pixels[k + 2] = half(sky + .88 * left + edge);
      pixels[k + 3] = half(1);
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.colorSpace = T.LinearSRGBColorSpace;
  map.needsUpdate = true;
  return map;
}
