/* Each member of a row mates to the same two points. Swapping pieces
 * moves real articulated toys between the press and the side windows.
 * A window uses the very same casting at a smaller scale. */
import * as T from 'three';
import { P, geo, heartGeo, part, plastic, starGeo } from '../world/kit';
import { band, block, cast, cord, cutout, joint, oval, sides, tau } from '../world/craft';

const ink = 0x291635, milk = 0xfff3d8, blush = 0xff7f88, honey = 0xffc21e;
const red = 0xf31943, sky = 0x08a6ff, grape = 0x7940e7, aqua = 0x00debc;
const { sin, cos, PI } = Math;

// Step is shared by both feet. Drive 0 is the quiet pose in a side
// window. The eye joint follows a fingertip independently of the pose.
export interface Pose {
  t: number; step: number; drive: number;
  gazeX: number; gazeY: number; blink: number; talk: number;
}
export interface Piece { root: T.Group; pose(p: Pose): void }
const star = (c: number, x: number, y: number, z: number, s: number) =>
  part(starGeo(), plastic(c), x, y, z, s);
const button = (c: number, x: number, y: number, z: number, r: number) =>
  oval(c,x,y,z,r,r,r*.44,12);

export const seats = [3.875,2.063,.667];
export const voices = ['giggle','cat','moo','roar'] as const;

export function head(k: number): Piece {
  const root = new T.Group();
  const bunny = k===0, cat = k===1, cow = k===2, lion = k===3;
  const face = [milk,0xff8834,0xfff7e1,0xffbf16][k];
  root.add(cast('factory:face:'+k,g => {
    if (lion) {
      for (let n=0;n<13;n++) {
        const a = tau*n/13;
        g.add(oval(n%2?0xff5820:0xff7725,1.28*sin(a),1.007*cos(a),-.055,.434,.496,.513,13).rotateZ(-a));
      }
    }
    g.add(oval(face,0,0,0,1.395,1.073,1.02,36));
    if (cat) {
      for (let i=-1;i<=1;i++) {
        const mark = joint(g,.255*i,.888-Math.abs(i)*.033,.536);
        mark.rotation.x = -.94; mark.rotation.z = -.167*i;
        mark.add(oval(0xd54a1b,0,0,0,.076,i ? .218:.278,.047,14));
      }
    }
    for (const s of sides) {
      if (cow) {
        g.add(oval(0xffbe52,s*.706,.876,-.038,.178,.343,.185).rotateZ(-s*.36),
          oval(ink,s*.55,.113,.92,.453,.458,.125,22).rotateY(.4*s));
      }
      const cheek = joint(g,s*.952,-.25,.701);
      cheek.rotation.y = .644*s;
      cheek.add(oval(lion?0xff8544:blush,0,0,0,.259,.157,.057),
        oval(0xffc8a2,-.061,.043,.054,.056,.028,.021,8));
      if (cat) for (const d of sides) {
        g.add(cord(0x8a3d2d,.025,[[s*.943,-.31+d*.078,.756],[s*1.20,-.32+d*.119,.654],[s*1.48,-.34+d*.21,.609]],7));
      }
      if (!cow) g.add(oval(0xfff7e1,s*.18,-.229,.982,.251,.189,.112));
    }
    if (cow) {
      g.add(oval(0xff969c,0,-.272,.952,.612,.354,.212,22));
      for (const s of sides) g.add(oval(0xa53850,s*.218,-.237,1.145,.074,.107,.041).rotateZ(s*-.24));
    } else {
      g.add(oval(bunny?red:ink,0,-.131,1.103,lion ? .205:.149,.106,.088),
        button(bunny?0xffbaca:0xaa779e,-.043,-.092,1.18,.034));
    }
  },'rubber'));
  const ear = cast('factory:ear:'+k,g => {
    if (bunny) {
      g.add(oval(face,0,.403,0,.356,.807,.269,24),
        oval(blush,0,.443,.166,.206,.622,.129,20),
        oval(0xffc3c0,-.05,.698,.26,.057,.14,.02,12));
    } else if (cat) {
      const points: [number,number][] = [[-.454,-.059],[-.137,.374],[.036,.547],[.144,.584],[.208,.553],[.258,.434],[.302,.14],[.314,-.202]];
      const shell = cutout(face,points,.391,.094);
      const lining = cutout(0xff98a1,points,.211,.061);
      lining.scale.setScalar(.641); lining.position.set(.015,.019,.17);
      g.add(shell,lining);
    } else if (cow) {
      g.add(oval(ink,.326,0,0,.523,.269,.19,18),oval(0xffac98,.362,.016,.109,.348,.142,.109));
    } else {
      g.add(oval(face,0,0,0,.352,.357,.247),oval(0xff8242,0,0,.132,.212,.208,.162));
    }
  },'rubber');
  const ears = sides.map(s => {
    const hinge = joint(root,(bunny ? .594:cow?1.023:.882)*s,cow ? .637:.81,lion ? .488:.081);
    const side = ear.clone(); side.scale.x = s; hinge.add(side);
    return hinge;
  });
  const eyes = joint(root,0,.123,.957);
  eyes.add(cast('factory:eyes:'+cow,g => {
    for (const s of sides) {
      const eye = joint(g,.503*s,0,cow ? .08:0);
      eye.rotation.y = s*.277;
      if (cow) eye.add(oval(milk,0,0,0,.245,.287,.084,18));
      eye.add(oval(ink,0,0,.053,.192,.241,.108,20),
        oval(P.white,-.054,.089,.156,.062,.071,.026,12),
        oval(0x8fcaff,.059,-.084,.157,.032,.036,.015,9));
    }
  }));
  const lip = joint(root,0,cow?-.579:-.365,cow ? .992:1.01);
  lip.add(cast('factory:smile:'+bunny,g => {
    g.add(oval(0x60132e,0,-.073,0,.206,.182,.057),
      oval(0xff6178,0,-.159,.041,.143,.075,.031));
    if (bunny) g.add(block(P.white,0,.039,.081,.147,.112,.057,.026));
  }));
  return { root, pose(p) {
    const lively = p.drive;
    eyes.scale.y = 1-.94*p.blink;
    eyes.position.x = .047*p.gazeX; eyes.position.y = .123+.055*p.gazeY;
    lip.scale.y = .834+.491*p.talk;
    for (let i=0;i<2;i++) {
      const wave = sin(p.t*2.42+i)*.037 + lively*sin(p.step*2+i)*.33;
      ears[i].rotation.z = sides[i]*((cow ? .143:bunny?-.29:-.39)+wave);
      ears[i].rotation.x = lively*.24*cos(p.step);
    }
  }};
}

export function middle(k: number): Piece {
  const root = new T.Group();
  const bird = k===0, bee = k===1, bot = k===2;
  root.add(cast('factory:coat:'+k,g => {
    if (bot) {
      g.add(block(grape,0,0,0,2.03,1.936,1.526,.46),
        block(0xb0aaff,0,.031,.052,1.943,1.791,1.478,.419),
        block(ink,0,-.044,.735,1.578,.875,.233,.158),
        block(0x462475,0,-.035,.821,1.427,.748,.094,.046));
      for (const s of sides) {
        g.add(button(0x64ebfc,s*.722,-.653,.744,.084),
          block(0xfff8ef,s*.722,-.653,.787,.114,.032,.026,.011).rotateZ(s*.59));
      }
    } else if (bee) {
      g.add(oval(honey,0,0,0,1.046,1.142,.888,28));
      for (const y of [-.496,.152]) {
        const stripe = new T.SphereGeometry(1,32,5,0,tau,Math.acos((y+.16)/1.142),.287);
        g.add(part(stripe,plastic(0x573045),0,0,0,1.051,1.149,.895));
      }
      g.add(part(heartGeo(),plastic(red),0,.102,.921,.571));
    } else {
      g.add(oval(bird?sky:red,0,0,0,1.081,1.122,.909,28),
        oval(bird?0xb4f5ff:0xffbab0,0,-.121,.68,.718,.824,.294,22));
      if (bird) {
        g.add(star(0xe96c15,0,-.058,.966,.846),star(honey,0,-.037,1.025,.773));
      } else {
        for (let i=0;i<3;i++) g.add(oval(0xff6866,0,.126-.277*i,.952-i*.014,.401-.032*i,.068,.071));
      }
    }
    g.add(band(bird?0x0c5fca:bot?grape:0xfa4243,.822,.765,.093));
  },'rubber'));
  const arm = cast('factory:arm:'+k,g => {
    if (bird) {
      for (let i=0;i<3;i++) {
        const a = -.3*i;
        g.add(oval([0x1a64ff,0x168bff,0x29bcff][i],(.636-.097*i)*cos(a),.111+(.929-.092*i)*sin(a),.05*i,
          .675-.084*i,.26,.217,17).rotateZ(a));
      }
      g.add(oval(0x40ccff,.243,.125,.119,.421,.387,.213,18));
    } else if (bee) {
      for (const s of sides) {
        const wing = joint(g,.577,s*.336,s*.05);
        wing.rotation.z = .611*s;
        wing.add(oval(0x72b8ff,0,0,0,.734,.361,.18,18),
          oval(0xe4fbff,0,0,.055,.689,.311,.188,18),
          oval(P.white,.258,.117,.214,.173,.061,.037));
      }
    } else if (bot) {
      g.add(oval(grape,.056,0,0,.357,.357,.381),
        part(geo.cyl(.145,.145,.803,16),plastic(ink),.514).rotateZ(PI/2),
        oval(honey,.551,0,0,.235,.253,.26),oval(red,1.095,0,0,.337,.316,.291));
      for (const i of [-1,0,1]) g.add(oval(0xff5a4a,1.323-.09*Math.abs(i),i*.223,0,.264,.101,.155).rotateZ(.67*i));
    } else {
      g.add(cord(0xc13449,.128,[[0,0,0],[.35,-.16,0],[.681,-.09,.01],[.796,.16,.027]],10),
        oval(red,.944,.178,.024,.423,.422,.289),
        oval(0xff5159,1.158,.516,0,.226,.421,.229).rotateZ(-.32),
        oval(red,.819,.473,0,.136,.298,.21).rotateZ(.30),
        oval(0xffae95,1.194,.692,.216,.055,.119,.041).rotateZ(-.29));
    }
  });
  const arms = sides.map(s => {
    const jointed = joint(root,s*.841,bee ? .16:.235,bee?-.28:.029);
    const side = arm.clone(); side.scale.x = s; jointed.add(side);
    return jointed;
  });
  const lamps = bot ? [0xff3966,honey,aqua].map((c,i) => {
    const m = button(c,(i-1)*.416,-.019,.901,.159);
    root.add(m); return m;
  }) : [];
  return { root, pose(p) {
    const d = p.drive;
    for (let i=0;i<2;i++) {
      const s = sides[i], wave = sin(p.t*2.4+i)*.047;
      const flap = sin(p.step*(bee?3:2));
      let sweep: number;
      if (bird) sweep = -.734+d*(.604+.61*flap);
      else if (bee) sweep = .104+d*.244*flap;
      else if (bot) sweep = -.527+d*(.389+s*.912*sin(p.step));
      else sweep = -.176+d*.474*sin(p.step*2+i*PI);
      arms[i].rotation.z = s*(wave+sweep);
      arms[i].rotation.y = -s*(bee ? .102+.524*d*(1-flap):.127+.167*d);
    }
    for (let i=0;i<lamps.length;i++) {
      const r = .145+.071*d*(.5+.5*cos(p.step*4+i*2.094));
      lamps[i].scale.set(r,r,r*.75);
    }
  }};
}

export function feet(k: number): Piece {
  const root = new T.Group();
  const duck = k===0, octopus = k===1, wheels = k===2;
  if (octopus) {
    root.add(oval(0xff5c9b,0,.236,0,1.084,.474,.854,24));
    const arm = cast('factory:tentacle',g => {
      g.add(cord(0xff449e,.178,[[0,0,0],[0,-.24,.314],[0,-.327,.527],[0,-.249,.728],[0,-.067,.847]],12),
        oval(0xff449e,0,-.074,.842,.18,.18,.18,12),
        oval(0xffc88c,0,-.083,1.013,.08,.084,.046,9),
        oval(0xffc88c,0,-.304,.897,.076,.078,.047,9));
    },'rubber');
    const arms = Array.from({length:8},(_,i) => {
      const a = (i+.5)*tau/8;
      const jointed = joint(root,.66*sin(a),-.129,.424*cos(a));
      jointed.rotation.y = a;
      const tip = joint(jointed); tip.add(arm.clone());
      return tip;
    });
    return { root, pose(p) {
      for (let i=0;i<arms.length;i++) {
        arms[i].rotation.x = -.035-p.drive*.52*(.5+.5*sin(p.step*2+i*1.61));
        arms[i].rotation.y = .126*p.drive*cos(p.step+i);
      }
    }};
  }
  if (wheels) {
    root.add(cast('factory:axle',g => {
      g.add(block(0xff4e27,0,.31,0,2.968,.717,1.387,.254),
        block(honey,0,.243,.026,2.947,.431,1.451,.192),
        block(red,0,.124,.088,2.87,.434,1.409,.187));
      for (let i=-1;i<=1;i++) g.add(block(milk,i*.16,.215,.796,.073,.228,.037,.018).rotateZ(-.438));
    }));
    const wheel = cast('factory:tire',g => {
      g.add(part(geo.cyl(.492,.492,.279,26),plastic(ink)).rotateX(PI/2),
        part(geo.ring(.392,.125,24),plastic(0x464263),0,0,.119),
        button(0x8ee7ff,0,0,.171,.313),button(sky,0,0,.216,.256),
        star(milk,0,0,.343,.309));
    });
    const tires = sides.map(s => {
      const m = wheel.clone(); m.position.set(s*.834,-.142,.716);
      root.add(m); return m;
    });
    return { root, pose(p) {
      const turn = p.drive*4*sin(.5*p.step);
      for (const tire of tires) tire.rotation.z = -turn;
    }};
  }
  const leg = cast('factory:leg:'+k,g => {
    if (duck) {
      g.add(part(geo.capsule(.246,.769),plastic(0xff8c0b),0,.151,0),
        band(0xff6416,-.094,.249,.049,16),
        oval(honey,0,-.344,.161,.493,.253,.671,20));
      for (let j=-1;j<=1;j++) {
        g.add(oval(0xffa30e,.313*j,-.401,.559-Math.abs(j)*.108,.263,.248,.433,15).rotateY(j*.441));
      }
    } else {
      g.add(part(geo.cyl(.186,.186,.876,14),plastic(0x347c67),0,.164));
      for (let n=0;n<4;n++) g.add(band(n%2?aqua:0x83f02a,.018+n*.159,.24,.081,16));
    }
  });
  const shoe = !duck && cast('factory:boot',g => {
    g.add(block(0x137b88,0,-.505,.169,1.1,.272,1.494,.136),
      block(0xc4ff51,0,-.439,.169,1.12,.219,1.52,.109),
      oval(0x28c550,0,-.231,.155,.546,.356,.713,21),
      band(0x117a47,-.012,.394,.092,20),
      star(honey,0,-.229,.84,.316));
  });
  const legs = sides.map(s => {
    const ankle = joint(root,s*.592,0,0);
    const shin = leg.clone(); ankle.add(shin);
    if (shoe) ankle.add(shoe.clone());
    ankle.rotation.y = s*.103;
    return { ankle, shin };
  });
  return { root, pose(p) {
    for (let i=0;i<legs.length;i++) {
      const { ankle, shin } = legs[i];
      const step = sin(p.step)*sides[i]*p.drive, kick = Math.max(0,step);
      ankle.position.y = duck ? .326*kick : 0;
      ankle.position.z = duck ? .226*p.drive*cos(p.step)*sides[i] : 0;
      ankle.rotation.x = duck ? -.39*kick : 0;
      ankle.rotation.z = duck ? .188*step : 0;
      if (!duck) shin.scale.y = 1+.467*p.drive*cos(p.step*2);
    }
  }};
}
