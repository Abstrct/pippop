import * as T from 'three';
import { P, geo, part, plastic, starGeo } from './kit';
import { band, block, cast, cord, joint, oval, pi, sheet, sides, tau, turned } from './craft';
import { face } from './friends';

const blue = 0x095cce, red = 0xf51841, pink = 0xff7fa6, yellow = 0xffc116, sky = 0x30c9ef;

export function kite(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('kite', g => {
    for (const sign of sides) {
      const high = sign === 1;
      for (const s of sides) {
        const color = high ? (s > 0 ? yellow : red) : (s > 0 ? blue : 0x14c895);
        g.add(sheet(color,10,10,(u,v) => {
          const x = .403*u*(1-v), y = v*(high ? .398 : -.525);
          return [s*x,.952+y,.082*(1-v)*(1-u) + .057*Math.sin(pi*u)*Math.sin(pi*v)];
        }));
        g.add(cord(P.cream,.011,[[0,high ? 1.35 : .427,0],[s*.403,.952,0]],5));
      }
      g.add(oval(yellow,sign*.404,.952,0,.029));
    }
    g.add(cord(P.cream,.009,[[0,1.35,0],[0,.952,.079],[0,.427,0]],8),
      cord(P.cream,.009,[[-.403,.952,0],[0,.952,.079],[.403,.952,0]],8),
      oval(0xffd23d,0,.927,.079,.177,.172,.041,26));
  }, 'paper'));
  face(body,0,.963,.118,.755,eyes);
  let end = joint(body,0,.427);
  const tail = [blue,red,yellow].map(color => {
    const loop = joint(end);
    loop.add(cast('bow:'+color, g => {
      g.add(part(geo.cyl(.008,.008,.159,8),plastic(P.cream),0,-.079));
      for (const s of sides) g.add(part(geo.cyl(.047,.013,.068,12),plastic(color),.045*s,-.124,0,1,1,.54).rotateZ(-s*pi/2));
      g.add(oval(P.cream,0,-.124,0,.024));
    }));
    end = joint(loop,0,-.156);
    return loop;
  });
  return (t: number, answer: number) => {
    body.rotation.z = Math.sin(t*1.66)*.16;
    tail.forEach((b,i) => b.rotation.z = Math.sin(t*3.9-i*1.42)*(.64+answer*.31));
  };
}

export function rattle(body: T.Group, eyes: T.Object3D[]) {
  const r = joint(body,0,.041);
  r.add(cast('rattle',g => {
    g.add(part(geo.ring(.165,.052,36),plastic(sky),0,.212,0,.842,1,1),
      turned(yellow,[[0,.307],[.061,.307],[.08,.379],[.073,.511],[.126,.545],[0,.582]],24),
      band(0xff7948,.41,.081,.019),band(P.cream,.459,.082,.019),
      oval(pink,0,.787,0,.314,.31,.314,32),
      band(yellow,.669,.29,.028),band(sky,.931,.272,.032),band(P.cream,.959,.256,.012));
    for (let i=0;i<9;i++) {
      const p = joint(g); p.rotation.y = tau*i/9;
      p.add(oval(i%2 ? P.cream : yellow,0,1.016,.208,.031,.023,.028,10));
    }
    for (const s of sides) g.add(oval(0xf23467,s*.16,.781,.262,.046,.03,.017).rotateY(s*.55));
    g.add(part(starGeo(),plastic(yellow),0,1.127,0,.152,.152,.187));
  }));
  face(r,0,.843,.3,.861,eyes);
  return (t: number, answer: number) => {
    r.rotation.z = Math.sin(t*9)*.17*(Math.sin(t*.8)>.4 ? 1 : .2) + answer*Math.sin(t*17)*.39;
  };
}

export function piggy(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('piglet', g => {
    g.add(oval(0xff95ae,0,.426,0,.424,.361,.404,40),
      block(0x9d344f,0,.781,-.021,.227,.022,.054,.01),
      cord(0xff7497,.021,Array.from({length:25},(_,i): [number, number, number] => {
        const a = i*tau/15;
        return [.049*Math.sin(a),.506-.055*Math.cos(a),-.376-i*.006];
      }),29));
    for (const s of sides) {
      const ear = joint(g,s*.216,.695,.096);
      ear.rotation.set(-.1,.24*s,-.5*s);
      ear.scale.z = .61;
      ear.add(turned(pink,[[0,-.083],[.079,-.061],[.115,-.019],[.114,.029],[.088,.093],[.044,.144],[.021,.155],[0,.159]],24),
        oval(0xec5278,0,.044,.054,.075,.109,.036).rotateX(-.39));
      g.add(oval(0xfa5872,s*.231,.441,.334,.052,.034,.014).rotateY(.592*s));
      for (const z of [-.167,.162]) {
        const hoof = joint(g,s*.193,0,z);
        hoof.add(turned(pink,[[0,.004],[.066,.004],[.084,.036],[.089,.144],[.106,.22],[0,.233]],18),band(0xec537b,.042,.078,.014,18));
      }
    }
  }));
  face(body,0,.552,.36,.8,eyes,false,.182);
  const snout = joint(body,0,.425,.393);
  snout.add(cast('snout', g => {
    g.add(oval(0xff658a,0,0,0,.153,.112,.079,24));
    for (const s of sides) g.add(oval(0x9f274f,s*.058,0,.069,.022,.037,.012,14));
    g.add(part(geo.smile(),plastic(0x692744),0,-.109,-.014,.052).rotateZ(pi));
  }));
  const coin = cast('coin', g => {
    g.add(part(geo.cyl(.098,.098,.025,28),plastic(yellow)).rotateX(pi/2),
      part(geo.ring(.083,.011,24),plastic(0xf89700),0,0,.011),
      part(starGeo(),plastic(P.cream),0,0,.016,.097,.097,.042));
  }, 'brass');
  body.add(coin);
  return (t: number, answer: number) => {
    coin.position.set(0,.806+.016*Math.sin(t*2)-.143*answer,-.021);
    snout.rotation.z = Math.sin(t*18)*answer*.28; snout.scale.x = 1 + answer*.15;
  };
}

export function pinwheel(body: T.Group) {
  body.add(cast('pin-stick', g => {
    g.add(part(geo.cyl(.026,.033,1,14),plastic(P.cream),0,.51),
      part(geo.cyl(.043,.054,.349,16),plastic(sky),0,.194),
      band(blue,.351,.045,.014),band(yellow,.041,.052,.014));
    g.add(cord(red,.007,Array.from({length:49},(_,i): [number,number,number] =>
      [.03*Math.cos(i*pi/6),.362+i*.013,.03*Math.sin(i*pi/6)]),72));
  }));
  const hub = joint(body,0,.95,.052);
  // Start with a slit paper square. On each triangular flap one corner comes
  // forward and meets the pin, the other stays at the outer tip.
  hub.add(cast('folds', g => {
    [red,blue,yellow,0x11c284].forEach((c,i) => {
      const petal = joint(g); petal.rotation.z = i*pi/2;
      petal.add(sheet(c,20,14,(u,v) => {
        const bend = pi*u, fold = Math.sin(bend), f = 1-v;
        return [f*(-.274*fold-.027*u)+v*.33, f*(.359*fold+.021*u)+v*.354,
          f*(.161*u+.059*fold + .081*Math.sin(2*bend)) + .011*v];
      }));
    });
  }, 'paper'));
  hub.add(oval(yellow,0,0,.165,.093,.093,.054,24),
    oval(P.cream,0,0,.206,.052,.052,.031));
  return (t: number, answer: number) => { hub.rotation.z = t*2.84 + answer*pi; };
}

export function windmill(body: T.Group) {
  body.add(cast('windmill', g => {
    g.add(turned(0x9054c0,[[0,0],[.353,0],[.351,.07],[.231,.911],[0,.963]],32),
      band(blue,.057,.341,.036),band(P.cream,.368,.311,.036),band(yellow,.399,.31,.021),
      turned(red,[[0,.884],[.297,.884],[.308,.917],[.294,.955],[.23,1.104],[.161,1.192],[.082,1.258],[0,1.292]],32),
      band(yellow,.921,.296,.021),oval(yellow,0,1.282,0,.044),
      block(P.cream,0,.179,.321,.218,.289,.061,.03),block(0xfe6244,0,.16,.34,.161,.25,.052,.025),
      oval(yellow,.046,.162,.37,.019));
    for (let i=0;i<6;i++) {
      const bay = joint(g); bay.rotation.y = i*tau/6;
      bay.add(block(P.cream,0,.621,.266,.133,.183,.036),
        block(sky,0,.622,.285,.101,.136,.021,.009),
        block(P.cream,0,.62,.299,.011,.153,.009,.004),
        block(P.cream,0,.62,.299,.102,.011,.009,.004));
    }
  }));
  const hub = joint(body,0,.926,.384);
  hub.add(cast('mill-sails', g => {
    for (let i=0;i<4;i++) {
      const vane = joint(g); vane.rotation.z = i*pi/2;
      vane.add(block(0xb05524,0,.363,0,.043,.735,.044),
        block(P.cream,.096,.457,0,.165,.521,.025,.01),
        block(yellow,.091,.69,.003,.192,.066,.04));
      for (let j=0;j<5;j++) vane.add(part(new T.BoxGeometry(.162,.014,.032),plastic(0xe59f50),.096,.209+.095*j,0));
      vane.add(block(0xe59f50,.171,.438,0,.022,.457,.034,.01));
    }
    g.add(part(geo.cyl(.066,.066,.187,18),plastic(blue),0,0,-.068).rotateX(pi/2),oval(yellow,0,0,.038,.094,.094,.054),
      oval(red,0,0,.076,.056,.056,.048));
  }));
  return (t: number, answer: number) => { hub.rotation.z = t*1.18 + answer*1.57; };
}

export function sunshine(body: T.Group, eyes: T.Object3D[]) {
  const stand = joint(body);
  stand.name = 'stand';
  stand.add(cast('cloud-stand', g => {
    g.add(oval(P.cream,0,.195,0,.201,.193,.191,22),oval(P.white,0,.123,0,.387,.109,.268,26));
    for (const s of sides) g.add(oval(P.white,s*.221,.152,.031,.164,.151,.17));
  }, 'plush'), part(geo.cyl(.057,.081,.417,18),plastic(sky),0,.417));
  const sun = joint(body,0,.951);
  sun.add(cast('sun', g => {
    g.add(oval(0xffc11d,0,0,0,.432,.423,.342,36));
    for (const s of sides) g.add(oval(0xff7660,s*.248,-.052,.278,.079,.042,.019).rotateY(s*.545));
  }, 'plush'));
  face(sun,0,.056,.319,1.31,eyes,true,.111);
  const rays = cast('rays', g => {
    for (let i=0;i<12;i++) {
      const petal = joint(g); petal.rotation.z = tau*i/12;
      petal.add(oval(i%2 ? 0xff9014 : 0xffad17,0,.476,0,.096,i%2 ? .154 : .191,.081,18).rotateZ(.28));
    }
  }, 'plush');
  sun.add(rays);
  return (t: number, answer: number) => {
    rays.rotation.z = t*.376 + answer;
    rays.scale.setScalar(1 + answer*.12);
    sun.position.y = .95 + Math.sin(t*1.5)*.04;
  };
}
