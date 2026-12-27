import * as THREE from 'three';
import { geo, part, plastic, P, starGeo } from '../world/kit';
import { detail } from './network-finish';

export const pi = Math.PI;
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const arc = (k: number) => 4 * k * (1 - k);
export const V = THREE.Vector3;
export const paint = [P.red, P.sun, P.leaf, P.sky, P.plum, P.pink];

export function at(p: THREE.Object3D, x = 0, y = 0, z = 0, key = '') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (key) g.userData.pick = key;
  p.add(g);
  return g;
}
export function orb(p: THREE.Object3D, color: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) {
  const m = part(geo.ball(sx > .48 ? 24 : sx > .14 ? 16 : 10), plastic(color), x, y, z, sx, sy, sz);
  m.castShadow = Math.max(sx, sy, sz) >= .3;
  p.add(m); return m;
}
/** For tiny fixed pips, stitches and glints inside a cast assembly. */
export function bead(p: THREE.Object3D, color: number, x: number, y: number, z: number, r: number, h = r, d = r) {
  const dot = part(geo.ball(7), plastic(color), x, y, z, r, h, d);
  p.add(dot);
  return dot;
}
export function box(p: THREE.Object3D, color: number, x: number, y: number, z: number, w: number, h: number, d: number, corner = .055) {
  const m = part(geo.box(w, h, d, corner), plastic(color), x, y, z);
  m.castShadow = w * h * d > .04;
  p.add(m); return m;
}
export function disc(p: THREE.Object3D, color: number, x: number, y: number, z: number, r: number, height: number, lower = r) {
  const m = part(geo.cyl(r, lower, height, r < .15 ? 12 : r > 1 ? 56 : 28), plastic(color), x, y, z);
  m.castShadow = r > .28;
  p.add(m); return m;
}
export function ring(p: THREE.Object3D, color: number, x: number, y: number, z: number, r: number, tube: number) {
  const m = part(geo.ring(r, tube, r > 1 ? 60 : 28), plastic(color), x, y, z);
  m.castShadow = tube > .095;
  p.add(m); return m;
}
export function star(p: THREE.Object3D, x: number, y: number, z: number, r: number, color: number = P.sun) {
  const m = part(starGeo(), plastic(color, { glow: .08 }), x, y, z, r);
  m.castShadow = r > .6;
  p.add(m); return m;
}
export function face(p: THREE.Object3D, y: number, z: number, r: number, smile = true) {
  return detail(p, [y,z,r,smile].join(':'), group => {
    for (const s of [-1, 1]) {
      orb(group, P.ink, s * r * .35, y, z, r * .111, r * .149, r * .092);
      orb(group, P.white, s * r * .35 - .029 * r, y + .054 * r, z + .078 * r, r * .035);
      orb(group, 0xff898a, s * r * .55, y - .17 * r, z - .1 * r, r * .145, r * .075, r * .068);
    }
    if (smile) group.add(part(geo.smile(), plastic(P.ink), 0, y - .14 * r, z + .08 * r, r * .135).rotateZ(pi));
  });
}
export function button(p: THREE.Object3D, x: number, y: number, z: number, key: string) {
  const mount = at(p, x, y, z, key);
  detail(mount, 'button-housing', g => {
    disc(g, P.ink, 0, .08, 0, .64, .18);
    disc(g, P.peach, 0, .068, 0, .659, .048);
    ring(g, P.cream, 0, .19, 0, .53, .11).rotation.x = pi / 2;
    for (let i = 0; i < 16; i++) {
      const a = i * pi / 8;
      bead(g, 0xffbc28, .566 * Math.sin(a), .294, .566 * Math.cos(a), .023);
    }
  }).castShadow = true;
  const cap = at(mount, 0, .18);
  detail(cap, 'button-cap', g => {
    disc(g, P.red, 0, .13, 0, .45, .26);
    orb(g, 0xff153d, 0, .247, 0, .45, .17, .45);
    star(g, 0, .403, 0, .444, P.cream).rotation.x = -pi / 2;
  }).castShadow = true;
  return cap;
}
