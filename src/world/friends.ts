import * as T from 'three';
import { P, geo, part, plastic } from './kit';
import { band, cast, cord, joint, oval, pi, sheet, sides, tau } from './craft';

/** A row of short stitches pressed into the curved fabric. Bake this into
 * the cloth, so an embroidered bear still costs one draw per moving part. */
function seam(g:T.Group, color:number, count:number, r:number, curve:(u:number)=>T.Vector3) {
  const thread=new T.Vector3(0,1,0);
  for(let i=0; i<count; i++) {
    const start=curve((i+.13)/count), end=curve((i+.87)/count);
    const delta=end.clone().sub(start);
    const stitch=part(geo.cyl(r,r,1,5),plastic(color));
    stitch.scale.y=delta.length();
    stitch.position.lerpVectors(start,end,.5);
    stitch.quaternion.setFromUnitVectors(thread,delta.normalize());
    g.add(stitch);
  }
}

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
  const plush = cast('teddy-head', g => {
    g.add(oval(fur, 0, 0, 0, .435, .369, .37, 40), oval(biscuit, 0, -.088, .319, .195, .133, .105, 32));
    for (const s of sides) {
      const ear = joint(g, s * .32, .247, -.054);
      ear.rotation.y = s * .24;
      ear.add(oval(fur, 0, 0, 0, .159, .159, .124, 24),
        part(geo.ring(.105, .044, 24), plastic(0xd98851), 0, 0, .06),
        oval(0xffac94, 0, .001, .067, .089, .09, .023));
      g.add(oval(0xff947c, s * .254, -.039, .294, .067, .04, .019).rotateY(s * .57));
    }
    seam(g,0xb26936,27,.0044,u=>{
      const a=-1.24 + u*2.64;
      return new T.Vector3(0,.37*Math.sin(a),-.37*Math.cos(a));
    });
    seam(g,0xd69255,29,.0034,u=>{
      const a=tau*u;
      return new T.Vector3(.161*Math.sin(a),-.088+.11*Math.cos(a),.378);
    });
  }, 'plush');
  plush.name = 'teddy-head';
  head.add(plush);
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
    seam(g,0xc27641,29,.0045,u=>{
      const a=tau*u;
      return new T.Vector3(.188*Math.sin(a),.331+.19*Math.cos(a),.291);
    });
    seam(g,0xa9572b,14,.0046,u=>{
      const a=-.014+u*1.18;
      return new T.Vector3(0,.375+.367*Math.sin(a),-.324*Math.cos(a));
    });
    // A loop of red grosgrain ribbon in the side seam.
    const tag=joint(g,-.299,.219,-.105);
    tag.rotation.z=.31;
    tag.add(part(geo.box(.119,.077,.019,.009),plastic(0xf32e46)),
      part(geo.box(.022,.076,.021,.006),plastic(P.cream),-.022,0,0));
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
    for(const s of sides) for(const sign of sides) {
      seam(g,0xff8163,6,.0027,u=>{
        const a=.16+u*1.27, f=Math.sin(a/2), w=.77*sign;
        return new T.Vector3(s*(.018+f*(.15-.018*w*w)),w*(.031+.049*f)+.021*f,
          Math.sin(a)*(.039-.008*w*w)+.007*Math.cos(w*5)+.001);
      });
    }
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
  return { head, plush, crown, left, right: arm, eyes, smile, nose, tie };
}

export function duck(body: T.Group, eyes: T.Object3D[]) {
  const yolk = 0xffcd13, tangerine = 0xff7214;
  body.add(cast('duckling', g => {
    // Flatter underneath like a bath duck, sweeping up to the tail.
    const hull=new T.SphereGeometry(1,36,24);
    const pos=hull.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      const lift=Math.max(0,-z)**5;
      const fold=lift*Math.cos(x*26)*.008;
      pos.setXYZ(i,x*.377*(1-.15*lift),
        Math.max(.018,.295+y*(.317-.057*lift)+.236*lift+fold),z*.447-.018-.091*lift-fold);
    }
    hull.computeVertexNormals();
    g.add(part(hull,plastic(yolk)),
      oval(yolk, 0, .682, .143, .303, .298, .294, 38),
      oval(yolk, -.018, .953, .104, .047, .107, .042,16).rotateX(-.76).rotateZ(.29),
      oval(0xffb519, .038, .956, .088, .036, .083, .04,14).rotateX(-.97).rotateZ(-.28));
    for (const s of sides) {
      g.add(oval(0xff9060, s * .193, .664, .364, .055, .03, .014).rotateY(s * .68));
    }
  }));
  face(body, 0, .745, .406, .906, eyes, false, .138);
  const bill = joint(body, 0, .635, .387);
  bill.name = 'duck-bill';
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
    const wing = joint(body, s * .321, .41, -.04);
    wing.add(cast('duck-wing', g => {
      // Press two curved flutes into a single moulded wing. The grooves
      // start behind the shoulder and split into three lobes at the tip.
      const shell=new T.SphereGeometry(1,32,32);
      const points=shell.attributes.position;
      for (let i=0; i<points.count; i++) {
        const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
        const t=T.MathUtils.smoothstep(.29-z,0,.92);
        const groove=t*Math.exp(-(((Math.abs(y)-.205)/.104)**2));
        const end=T.MathUtils.smoothstep(-z,.52,.9)*groove;
        points.setXYZ(i,
          x*(.113+.014*z-.029*groove),
          .154*y*(1+.053*z)-.065-.069*z+.078*Math.max(0,-z)**2-.034*end,
          .249*z-.024+.046*end-.013*y);
      }
      shell.computeVertexNormals();
      g.add(part(shell,plastic(0xffb414)));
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
