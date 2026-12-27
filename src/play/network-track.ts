import type * as THREE from 'three';
import { audio } from '../core/audio';
import { P, reducedMotion } from '../world/kit';
import { arc, at, bead, box, clamp, disc, orb, paint, pi, ring, star, V } from './network-kit';
import { detail, screw } from './network-finish';

/** Pivot each tile at its foot. Progress goes from 0 to 1 in the direction
 * the tiles fall. Playing the same curve backwards stands them up again. */
export function dominoes(parent: THREE.Group, x: number, y: number, count: number, pitch: number) {
  const tiles = Array.from({ length: count }, (_, i) => {
    const tile = at(parent, x + i * pitch, y);
    // The dots, centre line, and body tumble as a single piece.
    detail(tile, 'domino-' + i % paint.length, p => {
      box(p, paint[i % paint.length], 0, .391, 0, .226, .782, .396, .037);
      for (const half of [0, 1]) {
        const count = 1 + (i + 2 * half) % 3;
        for (let j = 0; j < count; j++) {
          const k = j - (count - 1) / 2;
          bead(p, P.white, k * .036, .205 + half * .379 + k * .095, .195, count === 1 ? .052 : .04, .043, .018);
        }
      }
      orb(p, P.cream, 0, .391, .196, .088, .011, .011);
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
  detail(pan, 'catch-pan', p => {
    disc(p, P.red, 0, .02, 0, .475, .39, .39);
    disc(p, P.ink, 0, .218, 0, .448, .013);
    disc(p, P.sun, 0, -.095, 0, .421, .05, .416);
    ring(p, P.cream, 0, .212, 0, .455, .047).rotation.x = pi / 2;
    box(p, P.blue, -.704, .125, 0, .65, .124, .226, .034).rotation.z = -.17;
    star(p, 0, .055, .447, .195, P.cream);
  }).castShadow = true;
  const tiles = dominoes(root, -.85, .02, 5, .345);
  detail(root, 'throw-stand', p => {
    box(p, 0x08a5a0, -.06, -.094, 0, 2.35, .196, .64);
    disc(p, P.peach, 1.21, -.033, 0, .112, .34, .303);
    orb(p, P.sun, 1.21, .097, .148, .122);
    screw(p, 1.21, .097, .251, .077);
    for (let i = 0; i < 5; i++) bead(p, P.cream, -.85 + i * .345, -.091, .318, .041);
  }).castShadow = true;
  const spoon = at(root, 1.21, .121);
  detail(spoon, 'throw-spoon', p => {
    box(p, 0x187ce0, -.05, 0, 0, 1.13, .125, .204, .033);
    orb(p, P.blue, .41, 0, 0, .384, .101, .329);
    ring(p, P.sun, .41, .043, 0, .317, .041).rotation.x = pi / 2;
    orb(p, P.sky, .41, .066, 0, .297, .042, .294);
  });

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
        if (previous < .37 && k >= .37) audio.material('wood',.73);
        if (previous < .7 && k >= .7) audio.chime('boing');
      }
      previous = k;
    },
  };
}
