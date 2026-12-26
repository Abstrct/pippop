import * as T from 'three';
import { P, geo, part, plastic, starGeo, sharedGeometry, sharedMaterial } from './kit';
import { band, block, cast, cord, cutout, joint, oval, pi, sides, tau, turned } from './craft';
import { face } from './friends';
import { film } from './film';

const blue = 0x045bc6, steel = 0x223261, cherry = 0xe81233, mango = 0xffaf08, windowBlue = 0x18b8e3;

/** The faces of each wheel are dished, with a raised axle cap and little lug nuts. */
function axle(g: T.Group, width: number, r: number, z: number, tire: number, hub: number) {
  const shaft = joint(g, 0, r, z);
  for (const s of sides) {
    const half = joint(shaft, s*width);
    half.rotation.z = -s*pi/2; half.scale.setScalar(r);
    half.add(cast('wheel:'+tire+':'+hub, b => {
      b.add(turned(tire, [[0,-.31],[.835,-.31],[.938,-.278],[.992,-.192],[1,0],[.992,.192],[.938,.278],[.84,.317],[.63,.317],[.59,.265],[0,.251]],28),
        turned(hub, [[0,.24],[.62,.24],[.642,.312],[.62,.359],[.55,.371],[.496,.313],[0,.313]],24),
        oval(P.cream,0,.323,0,.255,.134,.255,14));
      for (let i = 0; i < 5; i++) b.add(oval(mango,.378*Math.cos(i*tau/5),.332,.378*Math.sin(i*tau/5),.059,.044,.059,8));
    }));
  }
  return shaft;
}

export function engine(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('engine', g => {
    g.add(block(cherry,0,.294,0,.557,.102,1.039,.04),
      block(steel,0,.266,0,.55,.071,1.072),block(mango,0,.327,0,.565,.034,1.034),block(steel,0,.197,-.009,.458,.091,.69,.033),
      block(cherry,0,.564,-.31,.477,.525,.36,.054),
      block(mango,0,.824,-.31,.595,.092,.483,.044),
      block(cherry,0,.861,-.31,.539,.06,.45,.03),
      block(steel,0,.683,-.13,.374,.175,.032),block(windowBlue,0,.685,-.114,.331,.133,.027),
      block(cherry,0,.683,-.09,.039,.175,.025));
    for (const s of sides) {
      g.add(block(P.cream,s*.237,.64,-.307,.035,.217,.23,.017),
        block(windowBlue,s*.251,.64,-.307,.029,.176,.184,.014),
        oval(mango,s*.204,.26,.523,.048,.048,.04));
    }
    const boiler = joint(g,0,.5); boiler.rotation.x = pi/2;
    boiler.add(part(geo.cyl(.18,.18,.563),plastic(blue),0,.143),
      band(mango,.018,.179,.017), band(mango,.249,.179,.017),
      band(steel,.422,.177,.026), band(mango,.448,.169,.026), oval(P.cream,0,.456,0,.157,.044,.157,26));
    const chimney = joint(g,0,0,.275);
    chimney.add(turned(steel,[[0,.649],[.086,.649],[.066,.779],[.108,.854],[.122,.875],[.121,.911],[.095,.922],[.071,.91],[.055,.843],[0,.835]],24),
      band(cherry,.874,.111,.019),band(mango,.714,.073,.012));
    g.add(oval(mango,0,.683,-.016,.077,.087,.077));
    for (const s of sides) g.add(cord(mango,.013,[[s*.162,.476,-.192],[s*.21,.482,-.101],[s*.21,.487,.328],[s*.164,.482,.381]],12));
  }));
  face(body,0,.529,.494,.81,eyes,false);
  body.add(part(geo.smile(),plastic(0x351a35),0,.467,.498,.053).rotateZ(pi));
  const front = axle(body,.25,.144,.259,cherry,mango), back = axle(body,.25,.144,-.256,cherry,mango);
  const rods = cast('rods', g => {
    for (const s of sides) {
      g.add(block(P.cream,s*.323,0,0,.024,.044,.544));
      for (const z of [-.256,.259]) g.add(oval(steel,s*.337,0,z,.021,.034,.034,10));
    }
  });
  const steam = cast('steam', g => {
    g.add(oval(P.white,0,0,0,.087), oval(P.cream,-.071,.027,0,.068), oval(P.white,.042,.076,.032,.066));
  }, 'rubber');
  steam.castShadow = false; body.add(steam, rods);
  return (t: number, answer: number) => {
    const a = t*2.8 + answer;
    front.rotation.x = back.rotation.x = a;
    rods.position.set(0,.144 + .05*Math.cos(a),.05*Math.sin(a));
    const k = (t*.94)%1;
    steam.position.set(0,.905 + k*.436,.275 - k*k*.22);
    steam.scale.setScalar((.34 + k)*(1 + answer)*Math.min(1,(1-k)*4));
  };
}

export function truck(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('truck', g => {
    g.add(block(steel,0,.247,0,.546,.119,1.056,.042),block(cherry,0,.436,.293,.58,.365,.423,.065),
      block(cherry,0,.563,.286,.588,.364,.395,.068),block(cherry,0,.747,.279,.625,.074,.444,.036),
      block(P.ink,0,.587,.491,.489,.197,.043),block(windowBlue,0,.587,.502,.452,.16,.037),
      block(cherry,0,.588,.523,.019,.166,.017,.005),block(blue,0,.257,.515,.64,.078,.09,.036));
    for (const s of sides) {
      g.add(block(windowBlue,s*.293,.578,.27,.031,.19,.25),block(mango,s*.298,.44,.197,.024,.028,.071),
        block(P.cream,s*.212,.38,.507,.09,.066,.031),oval(mango,s*.186,.791,.305,.035,.025,.039),
        oval(cherry,s*.265,.342,-.473,.061));
    }
  }));
  face(body,0,.427,.51,.605,eyes);
  const tip = joint(body,0,.343,-.472);
  tip.add(cast('hopper', g => {
    g.add(block(mango,0,.018,.225,.63,.079,.551,.033),
      block(mango,0,.181,.477,.65,.376,.064),block(mango,0,.153,-.071,.64,.316,.066).rotateX(-.327),
      block(0xffca1a,0,.314,-.119,.694,.053,.081));
    for (const s of sides) {
      const side = joint(g,s*.305,0,0); side.rotation.y = -pi/2;
      side.add(cutout(mango,[[-.02,.019],[-.109,.296],[.412,.353],[.466,.344],[.464,.013]],.045,.014),
        block(0xffcf21,.178,.325,0,.653,.059,.078).rotateZ(.105));
      for (let i = 0; i < 3; i++) side.add(block(0xffc51b,.017+i*.155,.181,-s*.03,.043,.21,.031).rotateZ(.257));
    }
  }));
  const front = axle(body,.269,.168,.286,P.black,mango), rear = axle(body,.269,.168,-.302,P.black,mango);
  return (t: number, answer: number) => {
    tip.rotation.x = -Math.max(0, Math.sin(t*.82))*.35 - answer*.45;
    front.rotation.x = rear.rotation.x = t*1.84 + answer*2;
  };
}

function pin(g: T.Group, x: number, y: number, z: number, r = .053) {
  g.add(part(geo.cyl(r,r,.148,18),plastic(steel),x,y,z).rotateZ(pi/2),
    part(geo.cyl(r*.58,r*.58,.162,16),plastic(P.cream),x,y,z).rotateZ(pi/2));
}
export function digger(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('digger', g => {
    g.add(block(steel,0,.231,-.01,.598,.081,.481),block(mango,0,.378,-.036,.634,.267,.686,.078),
      block(mango,-.108,.621,-.056,.389,.397,.406,.069),block(P.ink,-.108,.642,.148,.317,.284,.051),
      block(windowBlue,-.108,.639,.162,.277,.237,.043),block(mango,-.106,.837,-.067,.454,.076,.475,.036),
      block(windowBlue,-.299,.644,-.066,.042,.231,.264),oval(cherry,-.211,.901,-.143,.048,.055,.048));
    for (const s of sides) {
      const track = joint(g,s*.247,.12); track.rotation.y = pi/2;
      track.add(block(P.black,0,0,0,.86,.226,.206,.101),block(steel,0,0,s*.102,.684,.146,.032),block(P.black,0,0,-s*.079,.68,.181,.051),block(P.black,0,-.082,0,.68,.065,.199));
      for (let i=-2;i<=2;i++) {
        track.add(part(geo.cyl(.078,.078,.035,18),plastic(mango),i*.146,0,s*.122).rotateX(pi/2),
          oval(steel,i*.146,0,s*.146,.037,.037,.016,10));
      }
      for (let j=0;j<14;j++) {
        const a = j<4 ? (j-4)*pi/7 : j<10 ? 0 : (j-9)*pi/7;
        const x = j<4 ? -.312 : j<10 ? (j-6.5)*.103 : .312;
        const end = j<4 || j>=10;
        track.add(part(new T.BoxGeometry(.054,.027,.198), plastic(0x414462),x+(end ? Math.sin(a)*.111 : 0),
          Math.cos(a)*.111,0).rotateZ(-a));
      }
    }
    for (let i=0;i<3;i++) g.add(block(steel,.317,.397,-.17+i*.073,.028,.09,.03,.009));
  }));
  face(body,-.076,.388,.314,.723,eyes);
  const arm = joint(body,.203,.426,.114);
  arm.add(cast('boom', g => {
    const plate = cutout(mango,[[-.068,-.025],[-.066,.059],[.081,.369],[.154,.414],[.451,.394],[.48,.303],[.193,.268],[.059,-.034]],.117,.02);
    plate.rotation.y = -pi/2; g.add(plate);
    g.add(cord(steel,.019,[[0,.07,.102],[0,.221,.203],[0,.302,.399]]),oval(0xff8b0d,0,.356,.148,.074,.075,.075));
    pin(g,0,0,0); pin(g,0,.341,.439);
  }));
  const fore = joint(arm,0,.341,.439);
  fore.add(cast('stick', g => {
    g.add(block(0xff9007,0,-.21,.041,.101,.502,.098,.043).rotateX(-.189),
      cord(steel,.015,[[0,.005,.072],[0,-.175,.132],[0,-.39,.112]],9));
    pin(g,0,-.422,.081);
  }));
  const scoop = joint(fore,0,-.422,.081);
  scoop.add(cast('scoop', g => {
    const path: [number,number][] = [[-.069,-.163],[.076,-.173],[.131,-.116],[.119,-.027],[.068,.034],[-.009,.036]];
    for (const s of sides) {
      const wall = cutout(blue,path,.029,.009);
      wall.position.x = s*.123; wall.rotation.y = -pi/2; g.add(wall);
    }
    for (let i=0;i<4;i++) {
      const [z,y] = path[i], [b,a] = path[i+1];
      g.add(block(blue,0,(y+a)/2,(z+b)/2,.242,.034,Math.hypot(a-y,b-z)+.018,.009).rotateX(Math.atan2(y-a,b-z)));
    }
    for (const x of [-.108,-.036,.036,.108]) g.add(block(steel,x,-.166,-.08,.041,.039,.083,.011));
  }));
  return (t: number, answer: number) => {
    const k = Math.sin(t*1.42);
    arm.rotation.x = k*.107 - answer*.51;
    fore.rotation.x = -.092 + k*.19 + answer*.42;
    scoop.rotation.x = .19 + answer*.69;
  };
}

export function popper(body: T.Group) {
  body.add(cast('popper', g => {
    g.add(turned(cherry, [[0,.104],[.227,.104],[.321,.151],[.365,.258],[.371,.298],[.361,.324],[0,.324]]),
      band(mango,.315,.356,.029),band(P.cream,.211,.344,.016));
    const grip = joint(g,0,.185,-.127);
    grip.rotation.x = -.57;
    grip.add(part(geo.cyl(.035,.044,1.15),plastic(blue),0,.637),oval(mango,0,1.19,0,.061,.082,.061),
      block(cherry,0,1.299,0,.319,.111,.122,.054),block(blue,0,1.226,0,.114,.113,.082));
  }));
  const dome = part(sharedGeometry("dome", () => new T.SphereGeometry(1,40,16,0,tau,0,pi/2)),sharedMaterial('shell', () => film(true)),0,.323,0,.347,.399,.347);
  dome.castShadow = false; body.add(dome);
  const wheels = axle(body,.404,.241,-.046,blue,mango);
  const pops = [P.red,P.sun,P.leaf,P.plum,P.peach,P.pink].map(c => {
    const m = oval(c,0,0,0,.069); body.add(m); return m;
  });
  return (t: number, answer: number) => {
    wheels.rotation.x = t*2 + answer;
    pops.forEach((m,i) => {
      const a = i*tau/6 + t*.47, k = Math.abs(Math.sin(t*3.2 + i*1.49 + answer*2));
      m.position.set(Math.sin(a)*.171,.393 + k*.165,Math.cos(a)*.171);
    });
  };
}

export function corkCannon(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('carriage', g => {
    g.add(block(mango,0,.249,-.034,.488,.209,.571,.086),block(cherry,0,.181,-.177,.405,.103,.402));
    for (const s of sides) g.add(oval(mango,s*.202,.357,-.038,.076,.168,.197),oval(cherry,s*.269,.397,-.04,.044,.063,.062));
  }));
  face(body,0,.277,.252,.64,eyes);
  const wheels = axle(body,.28,.18,-.088,cherry,mango);
  const barrel = joint(body,0,.417,-.047); barrel.rotation.x = -.524;
  barrel.add(cast('pop-barrel', g => {
    g.rotation.x = pi/2;
    g.add(turned(blue,[[0,-.314],[.097,-.287],[.16,-.223],[.181,-.11],[.16,.317],[.191,.421],[.182,.49],[.121,.49],[.094,.412],[0,.299]]),
      band(mango,.456,.177,.031),band(P.cream,.357,.164,.021),band(steel,-.129,.171,.022),
      part(geo.cyl(.122,.12,.024),plastic(P.ink),0,.463));
    for (const s of sides) g.add(part(starGeo(),plastic(P.cream),s*.166,.16,0,.137,.137,.067).rotateY(s*pi/2));
  }));
  const cork = cast('cork', g => {
    g.rotation.x = pi/2;
    g.add(turned(0xe5a164,[[0,-.131],[.083,-.131],[.116,.047],[.108,.061],[0,.061]],24),
      band(cherry,.028,.11,.014),oval(cherry,0,.059,0,.081,.016,.081));
  }, 'rubber');
  barrel.add(cork);
  const string = cast('cork-string', g => g.add(cord(P.cream,.008,[[0,-.146,.47],[0,-.29,.737],[0,-.068,1.005]])));
  const knot = joint(barrel,0,-.146,.47); string.position.set(0,.146,-.47); knot.add(string);
  return (t: number, answer: number) => {
    const pop = Math.max(answer,Math.sin(pi*Math.min(1,(t*.35)%1*4)));
    wheels.rotation.x = -pop*.43;
    cork.position.z = .559 + pop*.461;
    knot.scale.z = .166 + pop*.863; knot.scale.y = 1 + (1-pop)*.35;
    barrel.rotation.x = -.524 - pop*.104;
  };
}
