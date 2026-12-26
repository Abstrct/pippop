import * as THREE from 'three';
import { geo, part, plastic, P } from '../world/kit';

import { cast, turned } from '../world/craft';
export { turned };

/** A fixed detail on a moving part shares a cast with every copy of the toy. */
export function detail(parent: THREE.Object3D, id: string, build: (details: THREE.Group) => void,
    finish: Parameters<typeof cast>[2] = 'enamel') {
  const mesh = cast('detail:' + id, build, finish);
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

export function printMap(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Fine curved pores and pale alternating layers, aligned along the board.
 * Seeded grain keeps the same cabinet when the phone rotates. */
export function maple() {
  const map = printMap(512, 128, x => {
    const shade = x.createLinearGradient(0, 0, 0, 128);
    shade.addColorStop(0, '#ffdda1'); shade.addColorStop(.32, '#ffc776');
    shade.addColorStop(.8, '#f9b96a'); shade.addColorStop(1, '#db8537');
    x.fillStyle = shade; x.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 68; i++) {
      const y = (i * 73) % 128, l = i * 113 % 740 - 208;
      x.strokeStyle = i % 4 ? '#b355131f' : '#fffbd564';
      x.lineWidth = .9 + i % 4 * .36;
      x.beginPath(); x.moveTo(l, y);
      x.bezierCurveTo(l + 64, y + 8, l + 129, y - 5, l + 227, y); x.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: .48 });
}

/** Raised, inset slotted screws, sized for a toy rather than a real cabinet. */
export function screw(parent: THREE.Object3D, x: number, y: number, z: number, r: number) {
  parent.add(part(geo.ball(10), plastic(0xba6123), x, y, z, r, r, r * .406),
    part(geo.ball(10), plastic(0xffdd91), x, y, z + r * .21, r * .815, r * .815, r * .38),
    part(geo.ball(7), plastic(0x984925), x, y, z + r * .58, r * .652, r * .123, r * .1).rotateZ((x + y) * 3.4));
}

/** Printed numerals aren't necessary. A moving pointer sweeps the stripes. */
export function dial(parent: THREE.Object3D, x: number, y: number, z: number, radius: number) {
  const dial = new THREE.Group();
  dial.position.set(x, y, z); dial.scale.setScalar(radius);
  parent.add(dial);
  detail(dial, 'dial', p => {
    p.add(part(geo.cyl(1, 1, .185, 24), plastic(P.ink)).rotateX(Math.PI / 2),
      part(geo.cyl(.898, .898, .075, 24), plastic(P.cream), 0, 0, .098).rotateX(Math.PI / 2));
    for (let i = -5; i <= 5; i++) {
      const a = i * .39;
      p.add(part(geo.ball(7), plastic(i > 2 ? P.red : P.blue), Math.sin(a) * .695, Math.cos(a) * .695, .145,
        .053, i % 2 ? .107 : .176, .028).rotateZ(-a));
    }
  });
  const needle = new THREE.Group();
  needle.position.z = .2;
  needle.add(part(geo.ball(10), plastic(P.red), 0, .25, 0, .109, .429, .062),
    part(geo.ball(10), plastic(P.ink), 0, 0, .063, .169, .169, .094));
  dial.add(needle);
  return needle;
}

/** Bound canvas. Both halves get the same threadwork, so the little replay
 * can swap sides by rotating the whole print. */
export function arena(size: number) {
  const map = printMap(size, size, x => {
    x.scale(size / 768, size / 768);
    x.translate(384, 384);
    for (const s of [-1, 1]) {
      x.save(); x.scale(s, 1);
      const dye = x.createRadialGradient(0,0,12,0,0,385);
      dye.addColorStop(0,s > 0 ? '#ff9a8b' : '#5bdcfa');
      dye.addColorStop(.841,s > 0 ? '#ff4269' : '#1eb5f5');
      dye.addColorStop(1,s > 0 ? '#ce2547' : '#0574c1');
      x.fillStyle = dye; x.fillRect(0,-384,384,768);
      x.restore();
    }
    x.lineCap = 'round';
    for (const r of [118,224,345,371]) {
      x.strokeStyle = '#fff8e5';
      x.lineWidth = r === 345 ? 8 : 4;
      x.setLineDash(r === 371 ? [9, 13] : []);
      x.beginPath(); x.arc(0,0,r,0,Math.PI*2); x.stroke();
    }
    x.setLineDash([]); x.fillStyle = '#fff8e5';
    x.fillRect(-3, -343, 6, 686);
    for (let i=0; i<30; i++) {
      const a = (i + .5) * Math.PI / 15;
      x.save(); x.rotate(a); x.translate(0,301);
      x.fillStyle = i % 3 === 1 ? '#ffeb9e' : '#ffffff93';
      x.beginPath();
      for (let j=0; j<10; j++) {
        x.rotate(Math.PI/5); x.lineTo(0, j % 2 ? 8 : 16);
      }
      x.fill(); x.restore();
    }
  });
  return map;
}
