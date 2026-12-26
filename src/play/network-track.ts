import type * as THREE from 'three';
import { audio } from '../core/audio';
import { P, reducedMotion } from '../world/kit';
import { arc, at, box, clamp, disc, orb, paint, pi, ring, V } from './network-kit';
import { detail } from './network-finish';

/** Pivot each tile at its foot. Progress goes from 0 to 1 in the direction
 * the tiles fall. Playing the same curve backwards stands them up again. */
export function dominoes(parent: THREE.Group, x: number, y: number, count: number, pitch: number) {
  const tiles = Array.from({ length: count }, (_, i) => {
    const tile = at(parent, x + i * pitch, y);
    // The dots, centre line, and body tumble as a single piece.
    detail(tile, 'domino-' + i % paint.length, p => {
      box(p, paint[i % paint.length], 0, .391, 0, .193, .782, .396, .037);
      orb(p, P.white, 0, .58, .195, .05, .05, .018);
      orb(p, P.white, 0, .21, .195, .05, .05, .018);
      orb(p, P.cream, 0, .391, .196, .076, .011, .011);
    }).castShadow = true;
    return tile;
  });
  return (progress: number) => {
    tiles.forEach((tile, i) => {
      const k = clamp(progress * (count + .5) - i);
      tile.rotation.z = -Math.sign(pitch) * k * k * (i + 1 === count ? 1.54 : 1.1);
    });
  };
}

/** The same prop carries the real Bonk ball and the playroom ball. Its local
 * x axis always points from the striker toward the actual recipient. */
export function ricochet(parent: THREE.Group) {
  const root = at(parent);
  const pan = at(root, -1.59, .14);
  disc(pan, P.red, 0, .02, 0, .475, .39, .39);
  disc(pan, P.ink, 0, .218, 0, .448, .013);
  ring(pan, P.cream, 0, .212, 0, .455, .047).rotation.x = pi / 2;
  box(pan, P.blue, -.704, .125, 0, .65, .124, .226).rotation.z = -.17;
  const tiles = dominoes(root, -.85, .02, 5, .345);
  box(root, 0x08a5a0, -.06, -.094, 0, 2.35, .196, .64);
  const spoon = at(root, 1.21, .121);
  box(spoon, 0x559ff2, -.05, 0, 0, 1.13, .125, .204);
  orb(spoon, 0xb6e6ff, .41, 0, 0, .384, .101, .329);
  disc(root, P.peach, 1.21, -.033, 0, .112, .34, .303);
  orb(root, P.sun, 1.21, .097, .148, .102);

  const v1 = new V(), v2 = new V();
  let previous = 0;
  function pos(x: number, y: number, v: THREE.Vector3) {
    return v.set(x, y, 0).multiply(root.scale).add(root.position);
  }
  return {
    root,
    run(ball: THREE.Mesh, from: THREE.Vector3, target: THREE.Vector3, k: number) {
      const impact = arc(clamp((k - .22) * 7.4));
      pan.rotation.z = impact * .34;
      pan.position.y = .14 - .15 * impact;
      tiles(clamp((k - .37) / .281));
      const flip = arc(clamp((k - .675) * 4.2));
      spoon.rotation.z = -.13 + flip * 1.09;
      function jump(a: THREE.Vector3, b: THREE.Vector3, q: number, height: number) {
        ball.position.lerpVectors(a, b, q);
        ball.position.y += height * arc(q);
      }
      if (k < .22) jump(from, pos(-1.59, .59, v1), k / .22, 1.09);
      else if (k < .37) jump(pos(-1.59, .59, v1), pos(-.85, 1.04, v2), (k - .22) / .15, .53);
      else if (k < .7) jump(pos(-.85, 1.04, v1), pos(1.62, .497, v2), (k - .37) / .33, .22);
      else jump(pos(1.62, .497, v1), target, (k - .7) / .3, 1.35);
      ball.rotation.z = -k * 13;
      if (!reducedMotion()) {
        if (previous < .22 && k >= .22) audio.bell(859, .135, .41);
        if (previous < .37 && k >= .37) audio.chime('tap');
        if (previous < .7 && k >= .7) audio.chime('boing');
      }
      previous = k;
    },
  };
}
