import * as T from 'three';
import { P, geo, part, plastic, sharedMaterial, starGeo } from './kit';
import { band, block, cast, cord, cutout, joint, oval, pi, sides, tau, turned } from './craft';
import { face } from './friends';
import { film } from './film';

const blue = 0x0460bf, ruby = 0xed1637, gold = 0xffba0e, aqua = 0x14c6df;

export function rocket(body: T.Group) {
  body.add(cast('rocket', g => {
    g.add(turned(P.cream, [[0,.212],[.173,.212],[.188,.226],[.231,.35],[.275,.55],[.286,.703],[.281,.815],[.253,1.012],[0,1.012]]),
      turned(ruby, [[0,1],[.251,1],[.259,1.015],[.249,1.067],[.204,1.17],[.143,1.268],[.067,1.36],[.036,1.38],[0,1.389]]),
      band(gold, 1.008, .251, .014), band(ruby, .341, .225, .023), band(blue, .304, .215, .021),
      turned(0x263260, [[0,.153],[.148,.153],[.154,.163],[.133,.21],[.18,.245],[0,.264]]), band(gold,.167,.149,.012));
    const port = joint(g, 0,.731,.274);
    port.add(part(geo.ring(.142,.026), plastic(blue)), part(geo.ring(.124,.019), plastic(gold),0,0,.022),
      oval(0x089fce,0,0,.01,.12,.12,.065,24));
    for (let i = 0; i < 8; i++) {
      const a = tau*i/8;
      port.add(oval(P.white, Math.sin(a)*.152, Math.cos(a)*.152,.022,.009,.009,.009,8));
    }
    for (let i = 0; i < 4; i++) {
      const fin = joint(g); fin.rotation.y = pi/4 + i*pi/2;
      fin.add(cutout(ruby, [[.194,.31],[.286,.136],[.298,.049],[.339,.027],[.403,.032],[.416,.096],[.409,.255],[.378,.392],[.329,.5],[.251,.601]], .1, .027),
        oval(gold, .35,.043,0,.082,.043,.062));
    }
    for (let i = 0; i < 18; i++) {
      const tile = joint(g);
      tile.rotation.y = tau*i/18;
      tile.add(block(i%2 ? ruby : P.cream,0,.424,.249,.086,.078,.017,.005).rotateX(.21));
    }
  }));
  const flame = joint(body,0,.165);
  flame.add(oval(0xff7817,0,-.068,0,.109,.124,.109), oval(0xffe737,0,-.145,0,.074,.105,.074));
  return (t: number, answer: number) => { flame.scale.y = .75 + Math.sin(t*19)*.16 + answer; };
}

function canopy(g: T.Group, y: number, z: number) {
  g.add(oval(0x0e416b,0,y,z,.149,.077,.192,24),
    oval(aqua,0,y+.026,z,.14,.127,.175,24));
}
export function racer(body: T.Group, eyes: T.Object3D[]) {
  const jet = joint(body,0,.45);
  jet.add(cast('racer', g => {
    const hull = joint(g); hull.rotation.x = pi/2;
    hull.add(turned(gold, [[0,-.468],[.117,-.468],[.149,-.385],[.181,-.19],[.201,.117],[.192,.295],[.179,.369],[.14,.428],[.096,.452],[0,.463]]),
      band(P.cream,-.247,.178,.031), band(ruby,-.195,.183,.018), band(P.ink,-.431,.134,.029),
      band(P.peach,-.47,.119,.023));
    canopy(g,.17,.041);
    for (const s of sides) {
      const plane = joint(g); plane.rotation.y = s > 0 ? 0 : pi;
      const wing = joint(plane); wing.rotation.set(s*pi/2, 0, .23, 'ZXY');
      wing.add(cutout(ruby, [[.1,.134],[.16,.126],[.487,-.22],[.507,-.295],[.5,-.368],[.434,-.359],[.15,-.259]],.057,.021));
      g.add(oval(P.white,.494*s,.116,-.285,.04,.046,.118),
        part(starGeo(),plastic(ruby),.19*s,-.011,.185,.101,.101,.061).rotateY(s*pi/2));
    }
    g.add(cutout(ruby,[[.17,.122],[.331,.359],[.41,.373],[.429,.096],[.39,.02]],.062,.022).rotateY(pi/2));
  }));
  face(jet,0,.019,.454,.78,eyes);
  const flame = joint(jet,0,0,-.46);
  flame.add(oval(P.peach,0,0,-.1,.11,.106,.18),oval(P.sun,0,0,-.226,.062,.064,.129));
  return (t: number, answer: number) => {
    jet.rotation.z = Math.sin(t*2)*.094;
    flame.scale.z = .82 + Math.sin(t*24)*.16 + answer*.45;
  };
}

export function saucer(body: T.Group, eyes: T.Object3D[]) {
  const disc = cast('saucer', g => {
    g.add(turned(0x8538c8, [[0,.189],[.206,.189],[.402,.251],[.536,.311],[.581,.349],[.581,.401],[.562,.434],[.531,.456],[.386,.514],[.273,.538],[0,.538]],48),
      band(0xf5227d,.372,.577,.028,48),band(gold,.401,.574,.017,48),band(gold,.34,.556,.018,48),
      band(aqua,.524,.299,.022),band(blue,.229,.328,.028));
    for (let i = 0; i < 12; i++) {
      const p = joint(g); p.rotation.y = tau*i/12;
      p.add(oval(P.ink,0,.475,.457,.069,.027,.067).rotateX(.39),
        oval([P.sun,0x10f8e2,P.pink][i%3],0,.484,.462,.056,.043,.057).rotateX(.39));
    }
  });
  body.add(disc);
  const pilot = joint(body,0,.646);
  pilot.add(cast('martian', g => {
    g.add(oval(0x7eed4a,0,0,0,.166,.137,.151,28));
    for (const s of sides) {
      g.add(oval(0x6cc835,s*.094,.129,0,.014,.066,.014).rotateZ(-s*.46),
        oval(gold,s*.121,.18,0,.026), oval(0x6bd046,s*.129,-.096,.107,.044,.033,.043));
    }
  }));
  face(pilot,0,.013,.141,.68,eyes);
  const dome = part(geo.ball(32),sharedMaterial('shell', () => film(true)),0,.521,0,.3,.342,.3);
  dome.castShadow = false; body.add(dome);
  return (t: number, answer: number) => {
    disc.rotation.y = t*.79 + answer*1.7;
    pilot.rotation.y = Math.sin(t*1.7)*.33; pilot.rotation.z = Math.sin(t*3)*.092;
  };
}

export function plane(body: T.Group) {
  body.add(cast('plane', g => {
    const fuselage = joint(g,0,.451);
    fuselage.rotation.x = pi/2;
    fuselage.add(turned(ruby, [[0,-.555],[.056,-.518],[.077,-.39],[.142,-.14],[.194,.052],[.197,.192],[.181,.331],[0,.346]]),
      band(P.white,.302,.18,.015), band(blue,.339,.16,.027), oval(blue,0,.353,0,.153,.034,.153));
    canopy(g,.615,.04);
    g.add(oval(blue,0,.496,-.434,.269,.032,.118,24),cutout(blue, [[.23,.495],[.396,.69],[.461,.735],[.526,.732],[.529,.511],[.481,.461]],.054,.019).rotateY(pi/2),
      block(gold,0,.398,.058,1.29,.089,.299,.044),block(0x233572,0,.107,.147,.524,.044,.047));
    for (const s of sides) {
      g.add(block(ruby,s*.48,.398,.058,.067,.102,.31,.012),block(P.cream,s*.54,.398,.058,.04,.102,.31,.012),
        cord(0x24457a,.023,[[s*.134,.388,.035],[s*.182,.12,.145],[s*.134,.388,.229]],8),
        part(geo.ring(.077,.033,22),plastic(P.ink),s*.215,.111,.146).rotateY(pi/2),
        oval(gold,s*.215,.111,.146,.044,.067,.067), oval(ruby,s*.255,.111,.146,.017,.031,.031));
    }
  }));
  const prop = cast('prop', g => {
    for (let i = 0; i < 3; i++) {
      const blade = joint(g); blade.rotation.z = i*tau/3;
      blade.add(oval(P.cream,.018,.155,0,.05,.151,.017).rotateZ(-.177),oval(gold,.039,.27,0,.034,.044,.014).rotateZ(-.177));
    }
    g.add(oval(gold,0,0,.014,.084,.084,.082,20));
  });
  prop.position.set(0,.451,.409); body.add(prop);
  return (t: number, answer: number) => {
    prop.rotation.z = t*6 + answer*3;
    body.rotation.z = Math.sin(t*1.4)*.073;
  };
}

export function copter(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('copter', g => {
    const glasshouse = joint(g,0,.508,.121);
    glasshouse.scale.set(.283,.21,.318);
    glasshouse.add(turned(aqua, [[0,-.12],[.98,-.12],[1,0],[.985,.16],[.94,.34],[.866,.5],[.766,.643],[.643,.766],[.5,.866],[.342,.94],[.174,.985],[0,1]]),
      turned(0x0a386c,[[0,-.34],[.934,-.34],[.971,-.294],[1,-.157],[1.006,-.097],[.988,-.062],[0,-.062]]));
    g.add(oval(blue,0,.426,.048,.295,.271,.355,32),
      oval(blue,0,.357,.159,.265,.175,.263,26),
      oval(gold,0,.682,0,.146,.054,.139),
      part(geo.cyl(.029,.048,.116),plastic(P.ink),0,.735),
      part(geo.cyl(.061,.122,.55),plastic(blue),0,.486,-.432).rotateX(-1.362),
      cutout(ruby,[[.573,.51],[.691,.698],[.759,.71],[.751,.424],[.692,.409]],.051,.018).rotateY(pi/2));
    for (const s of sides) {
      g.add(oval(P.ink,s*.2,.101,.375,.026), oval(P.ink,s*.2,.054,-.233,.026),cord(P.ink,.026,[[s*.2,.054,-.233],[s*.2,.038,.031],[s*.2,.046,.3],[s*.2,.101,.375]]));
      for (const z of [-.128,.209]) g.add(cord(P.ink,.021,[[s*.2,.04,z],[s*.119,.227,z]],4));
      g.add(oval(P.sun,s*.265,.48,.102,.046,.084,.108));
    }
  }));
  face(body,0,.388,.409,.68,eyes);
  function rotor(y: number, z: number, size: number) {
    const hub = cast('rotor', g => {
      for (let i = 0; i < 3; i++) {
        const b = joint(g); b.rotation.y = i*tau/3;
        b.add(block(gold,0,0,.308,.104,.036,.654),block(ruby,0,0,.555,.108,.038,.067));
      }
      g.add(oval(ruby,0,.02,0,.08,.064,.08));
    });
    hub.position.set(0,y,z); hub.scale.setScalar(size); body.add(hub); return hub;
  }
  const main = rotor(.799,0,1), tail = rotor(.556,-.696,.24);
  tail.rotation.z = -pi/2; tail.position.x = .05;
  return (t: number, answer: number) => {
    main.rotation.y = t*5.7 + answer*pi;
    tail.rotation.x = -t*8.4;
  };
}
