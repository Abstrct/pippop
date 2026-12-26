import * as T from 'three';
import { P, geo, part, plastic } from './kit';
import { band, cast, cord, joint, oval, pi, sheet, sides, tau } from './craft';

export function face(parent: T.Object3D, x: number, y: number, z: number, s = 1, eyes: T.Object3D[] = [], smile = true, spacing = .1) {
  const e = s * .055;
  for (const sign of sides) {
    const eye = part(geo.ball(18), plastic(0x24193c, { rough: .19 }), x + sign * spacing * s, y, z, e, e * 1.25, e * .72);
    const hi = part(geo.ball(10), plastic(P.white, { glow: .55 }), -.28, .38, .82, .29, .27, .18);
    eye.castShadow = hi.castShadow = hi.receiveShadow = false;
    eye.add(hi); parent.add(eye); eyes.push(eye);
  }
  if (smile) {
    const mouth = part(geo.smile(), plastic(0x351a35), x, y - .09 * s, z, .075 * s).rotateZ(pi);
    mouth.castShadow = false; parent.add(mouth);
  }
}

export function teddy(body: T.Group, eyes: T.Object3D[]) {
  const fur = 0xc9793b, biscuit = 0xffdfa8, gold = 0xffb51d;
  const head = joint(body, 0, .95, .035);
  head.add(cast('teddy-head', g => {
    g.add(oval(fur, 0, 0, 0, .435, .369, .37, 40), oval(biscuit, 0, -.088, .319, .195, .133, .105, 32));
    for (const s of sides) {
      const ear = joint(g, s * .32, .247, -.054);
      ear.rotation.y = s * .24;
      ear.add(oval(fur, 0, 0, 0, .159, .159, .124, 24),
        part(geo.ring(.105, .044, 24), plastic(0xd98851), 0, 0, .06),
        oval(0xffac94, 0, .001, .067, .089, .09, .023));
      g.add(oval(0xff947c, s * .254, -.039, .294, .067, .04, .019).rotateY(s * .57));
    }
  }, 'plush'));
  const nose = part(geo.ball(24), plastic(0x3d2030, { rough: .23 }), 0, -.053, .42, .062, .044, .037);
  const smile = cast('embroidery', g => {
    g.add(cord(0x492337, .009, [[0, -.07, .425], [0, -.095, .424], [0, -.15, .412]], 5),
      cord(0x492337, .01, [[-.064, -.108, .414], [-.045, -.137, .411], [0, -.15, .411], [.045, -.137, .411], [.064, -.108, .414]]));
  }, 'rubber');
  head.add(nose, smile);
  face(head, 0, .063, .34, 1.075, eyes, false, .145);
  body.add(cast('teddy-body', g => {
    g.add(oval(fur, 0, .375, 0, .36, .366, .323, 30), oval(biscuit, 0, .331, .218, .223, .225, .137, 24),
      oval(fur, 0, .255, -.293, .116));
    for (const s of sides) {
      const foot = joint(g, s * .236, .147, .207);
      foot.rotation.set(-.22, s * .25, -s * .2);
      foot.add(oval(fur, 0, 0, 0, .151, .158, .182, 24), oval(biscuit, 0, -.022, .158, .081, .064, .027));
      for (const k of [-1, 0, 1]) foot.add(oval(biscuit, .054 * k, .067 - k*k*.013, .152, .023, .028, .019, 10));
    }
  }, 'plush'));
  const arm = joint(body, .305, .536, .085);
  arm.add(cast('teddy-paw', g => {
    g.add(oval(fur, 0, -.095, .02, .121, .21, .136, 24), oval(biscuit, 0, -.133, .146, .066, .058, .021));
    for (const k of [-1, 0, 1]) g.add(oval(biscuit, .043 * k, -.216 + k*k*.009, .126, .018, .023, .016, 10));
  }, 'plush'));
  const left = arm.clone(); left.position.x *= -1; left.rotation.z = -.6; body.add(left);
  arm.rotation.z = .6;
  const tie = joint(body, 0, .605, .33);
  tie.add(cast('bowtie', g => {
    for (const s of sides) {
      // Pinched folds, with the open ends curling back under the knot.
      g.add(sheet(0xe41738, 18, 12, (u, v) => {
        const a = tau * u, w = v * 2 - 1, f = Math.sin(a / 2);
        return [s * (.018 + f * (.15 - .018 * w*w)), w * (.031 + .049 * f) + .021*f,
          Math.sin(a) * (.039 - .008 * w*w) + .007 * Math.cos(w * 5)];
      }));
    }
    g.add(oval(0xff2446, 0, .006, .013, .052, .063, .054));
  }, 'silk'));
  const crown = joint(head, -.015, .364, 0);
  crown.add(cast('coronet', g => {
    const rim = (u: number, v: number, inside: number): [number, number, number] => {
      const a = u * tau, y = -.048 + v * (.096 + .102 * Math.pow((1 + Math.cos(5*a)) / 2, 2));
      const r = .169 + .29 * y - inside * .025;
      return [Math.sin(a)*r, y, Math.cos(a)*r];
    };
    g.add(sheet(gold, 60, 2, (u,v) => rim(u,v,0)), sheet(0xdb8115, 60, 2, (u,v) => rim(1-u,v,1)),
      sheet(0xffdf60, 60, 1, (u,v) => rim(u,1,v)), band(gold, -.036, .161, .017), band(0xffdf60, .039, .178, .009));
    for (let i = 0; i < 5; i++) {
      const [x,y,z] = rim(i / 5, 1, .5);
      g.add(oval(0xffce32, x, y, z, .028, .028, .028, 12));
      const mount = joint(g); mount.rotation.y = tau * i / 5;
      mount.add(part(geo.ring(.036, .009, 16), plastic(0xffed8b), 0, 0, .175),
        oval(i ? 0x19d6ed : 0xff124c, 0, 0, .18, .034, .034, .021, 14));
    }
  }, 'brass'));
  return { head, crown, left, right: arm, eyes, smile, nose, tie };
}

export function duck(body: T.Group, eyes: T.Object3D[]) {
  const yolk = 0xffcd13, tangerine = 0xff7214;
  body.add(cast('duckling', g => {
    g.add(oval(yolk, 0, .316, -.012, .368, .308, .427, 32),
      oval(yolk, 0, .682, .143, .303, .298, .294, 38),
      oval(yolk, 0, .41, -.354, .17, .117, .213, 22).rotateX(.71),
      oval(yolk, -.016, .948, .076, .052, .1, .046).rotateX(-.92).rotateZ(.43),
      oval(yolk, .047, .939, .069, .042, .074, .048).rotateX(-1.13));
    for (const s of sides) {
      g.add(oval(0xff9060, s * .193, .664, .364, .055, .03, .014).rotateY(s * .68));
    }
  }));
  face(body, 0, .745, .406, .906, eyes, false, .138);
  const bill = joint(body, 0, .635, .387);
  bill.add(cast('duck-bill', g => {
    g.add(oval(tangerine, 0, .016, .071, .145, .051, .129, 28), oval(0x9f3425, 0, -.006, .083, .13, .024, .111, 22));
    for (const s of sides) g.add(oval(0xaf4016, s*.043, .064, .064, .009, .004, .015, 10));
    for (const m of g.children) {
      const surface = m as T.Mesh;
      surface.geometry = surface.geometry.clone();
      const p = surface.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + p.getX(i) ** 2 * .52);
      surface.geometry.computeVertexNormals();
    }
  }));
  const jaw = joint(bill);
  jaw.add(oval(0xff6115, 0, -.025, .072, .131, .038, .117, 26));
  const wings = sides.map(s => {
    const wing = joint(body, s * .302, .41, -.04);
    wing.add(cast('duck-wing', g => {
      g.add(oval(0xffb10f, 0, -.045, 0, .109, .159, .241, 24).rotateX(.33));
      for (let i = 0; i < 3; i++) {
        g.add(oval(0xffbc13, 0, .031 - i * .068, -.132 + i * .032, .094, .071, .16).rotateX(.43));
      }
    }));
    return wing;
  });
  return (t: number, answer: number) => {
    body.rotation.z = Math.sin(t * 2) * .073; body.rotation.x = Math.sin(t * 1.3) * .05;
    const flap = answer * (.5 + Math.sin(t * 20) * .5);
    jaw.rotation.x = .062 + flap * .42; bill.rotation.x = -.075 - .17 * flap;
    wings[0].rotation.z = -.95 * flap; wings[1].rotation.z = .95 * flap;
  };
}
