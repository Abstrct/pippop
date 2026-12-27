import * as T from 'three';
import { P, geo, part, plastic, sharedMaterial, starGeo } from './kit';
import { band, block, cast, cord, cutout, joint, oval, pi, sheet, sides, tau, turned } from './craft';
import { face } from './friends';
import { film } from './film';

const blue = 0x0460bf, ruby = 0xed1637, gold = 0xffba0e, aqua = 0x14c6df;

function plume() {
  return cast('rocket-plume',g=>g.add(
    turned(0xff7016,[[0,-.17],[.055,-.13],[.096,-.108],[.12,-.052],[.093,0],[0,0]],18),
    turned(0xffdd28,[[0,-.253],[.04,-.197],[.063,-.149],[.058,-.123],[0,-.12]],16)));
}

export function rocket(body: T.Group) {
  const craft = joint(body);
  craft.add(cast('rocket', g => {
    g.add(turned(P.cream, [[0,.212],[.173,.212],[.188,.226],[.231,.35],[.275,.55],[.286,.703],[.281,.815],[.253,1.012],[0,1.012]]),
      turned(ruby, [[0,1],[.251,1],[.259,1.015],[.249,1.067],[.204,1.17],[.143,1.268],[.067,1.36],[.036,1.38],[0,1.389]]),
      band(gold, 1.008, .251, .014), band(ruby, .341, .225, .023), band(blue, .304, .215, .021),
      turned(0x263260, [[0,.153],[.148,.153],[.154,.163],[.133,.21],[.18,.245],[0,.264]]), band(gold,.167,.149,.012));
    // A die-stamped lip, rivets, and a little passenger in the blue glass.
    const port = joint(g, 0,.731,.263);
    port.add(part(geo.ring(.146,.03,36), plastic(blue)), part(geo.ring(.124,.019,36), plastic(gold),0,0,.022),
      oval(0x04568f,0,0,.009,.128,.128,.043,24),
      oval(aqua,0,-.006,.023,.11,.102,.035,24),
      part(starGeo(),plastic(0xffcf29),0,-.006,.064,.154,.154,.075).rotateZ(-.14),
      part(geo.smile(),plastic(P.ink),0,-.023,.077,.012).rotateZ(pi),
      oval(0xc5fffc,-.058,.063,.051,.013,.032,.008,12).rotateZ(-.76),
      oval(P.white,-.022,.084,.051,.009,.009,.006,8));
    for (const s of sides) port.add(oval(P.ink,s*.019,-.007,.076,.006,.011,.006,9));
    for (let i = 0; i < 8; i++) {
      const a = tau*i/8;
      port.add(oval(P.white, Math.sin(a)*.152, Math.cos(a)*.152,.029,.009,.009,.009,8));
    }
    for (const angle of [-1.1,1.1,pi-.72,pi+.72]) {
      const hatch=joint(g,0,.732);
      hatch.rotation.y=angle;
      hatch.add(part(geo.cyl(.072,.074,.031,22),plastic(P.ink),0,0,.28).rotateX(pi/2),
        part(geo.ring(.061,.009,20),plastic(0xed8d08),0,0,.297),
        oval(blue,0,0,.3,.053,.053,.009,14),
        oval(0xb8fcff,-.018,.026,.31,.009,.017,.004,8).rotateZ(-.7));
    }
    const mark = joint(g,0,.733,-.287);
    mark.rotation.y=pi;
    mark.add(part(starGeo(),plastic(ruby),0,0,0,.172,.172,.058));
    g.add(band(ruby,.957,.261,.009),band(gold,.492,.264,.007));
    for (let i = 0; i < 4; i++) {
      const fin = joint(g); fin.rotation.y = pi/4 + i*pi/2;
      fin.add(cutout(ruby, [[.194,.31],[.286,.136],[.314,.086],[.398,.086],[.416,.121],[.409,.255],[.378,.392],[.329,.5],[.251,.601]], .1, .027),
        part(geo.cyl(.072,.085,.049,20),plastic(P.ink),.356,.026),
        band(gold,.057,.073,.013,20).translateX(.356),
        part(geo.cyl(.07,.075,.021,20),plastic(gold),.356,.062));
      for (const s of sides) fin.add(oval(gold,.339,.267,s*.05,.022,.022,.009,10));
    }
    // Print the checker band directly onto the curve of the hull.
    for (let i = 0; i < 18; i++) {
      g.add(sheet(i%2 ? ruby : P.cream, 4, 1, (u,v) => {
        const a = tau*(i+u-.5)/18, r=.242+v*.018;
        return [Math.sin(a)*r,.384+.081*v,Math.cos(a)*r];
      }));
    }
  }));
  const flame = joint(craft,0,.165);
  flame.add(plume());
  return (t: number, answer: number) => {
    craft.position.y = .175*answer;
    craft.rotation.z = Math.sin(t*9)*answer*.077;
    flame.scale.y = .49 + Math.sin(t*19)*.094 + .64*answer;
  };
}

function canopy(g: T.Group, y: number, z: number) {
  g.add(oval(0x0e416b,0,y,z,.149,.077,.192,24),
    oval(aqua,0,y+.026,z,.14,.127,.175,24),
    cord(0xc1ffff,.012,[[-.072,y+.067,z+.139],[-.086,y+.097,z+.096],[-.079,y+.126,z+.052]],7),
    oval(P.white,-.107,y+.103,z+.012,.008,.008,.009,8));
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
        part(starGeo(),plastic(ruby),.19*s,-.011,.185,.127,.127,.061).rotateY(s*pi/2),
        oval(0xff8051,.114*s,-.039,.431,.026,.015,.014,12).rotateY(s*.54),
        oval(blue,.504*s,.118,-.18,.028,.031,.033,12),
        part(starGeo(),plastic(P.sun),.034*s,.277,-.355,.084,.084,.046).rotateY(s*pi/2));
      for (let i=0;i<3;i++) g.add(oval(P.ink,s*(.193-i*.003),-.021,.049-i*.038,.007,.036,.009,9).rotateX(-.27));
    }
    g.add(cutout(ruby,[[.17,.122],[.331,.359],[.41,.373],[.429,.096],[.39,.02]],.062,.022).rotateY(pi/2));
  }));
  face(jet,0,.019,.454,.78,eyes);
  const flame = joint(jet,0,0,-.46);
  flame.add(plume().rotateX(pi/2));
  return (t: number, answer: number) => {
    jet.rotation.z = Math.sin(t*2)*.094;
    jet.position.y=.45 + .079*answer;
    flame.scale.z = 1.12 + Math.sin(t*24)*.16 + answer*.55;
  };
}

export function saucer(body: T.Group, eyes: T.Object3D[]) {
  const disc = cast('saucer', g => {
    g.add(turned(0x8538c8, [[0,.189],[.206,.189],[.402,.251],[.536,.311],[.581,.349],[.581,.401],[.562,.434],[.531,.456],[.386,.514],[.273,.538],[0,.538]],48),
      band(0xf5227d,.372,.577,.028,48),band(gold,.401,.574,.017,48),band(gold,.34,.556,.018,48),
      band(aqua,.524,.299,.022),band(blue,.229,.328,.028));
    for (let i = 0; i < 12; i++) {
      const p = joint(g); p.rotation.y = tau*i/12;
      p.add(oval(P.ink,0,.475,.457,.069,.027,.067,12).rotateX(.39),
        oval([P.sun,0x10f8e2,P.pink][i%3],0,.484,.462,.056,.043,.057,14).rotateX(.39),
        oval(P.white,-.017,.527,.464,.013,.008,.011,8));
      const bolt=joint(p); bolt.rotation.y=pi/12;
      bolt.add(oval(0xe1c6ff,0,.488,.454,.015,.009,.014,8).rotateX(.39));
    }
    g.add(band(0xff90e2,.516,.343,.009,36),band(P.ink,.535,.271,.014,36));
  });
  body.add(disc);
  const pilot = joint(body,0,.646);
  pilot.add(cast('martian', g => {
    g.add(oval(0x7eed4a,0,0,0,.166,.137,.151,28));
    for (const s of sides) {
      g.add(oval(0x6cc835,s*.081,.124,0,.014,.052,.014,12).rotateZ(-s*.46),
        oval(gold,s*.099,.168,0,.022,.022,.022,14),
        oval(0x6bd046,s*.13,-.087,.117,.044,.033,.043,14),
        oval(0xff9e83,s*.112,-.027,.114,.025,.014,.012,12).rotateY(s*.67),
        oval(0x57c934,s*.158,-.002,-.021,.039,.059,.06,14),
        oval(0x7348dc,s*.177,-.002,-.021,.038,.056,.054,14),
        oval(aqua,s*.209,-.001,-.018,.012,.033,.03,12));
    }
  }));
  face(pilot,0,.013,.141,.68,eyes);
  const dome = part(geo.ball(32),sharedMaterial('shell', () => film(true)),0,.521,0,.3,.342,.3);
  dome.castShadow = false; body.add(dome);
  return (t: number, answer: number) => {
    disc.rotation.y = t*.79 + answer*1.7;
    pilot.rotation.y = Math.sin(t*1.7)*.33 + answer*Math.sin(t*9)*.77;
    pilot.rotation.z = Math.sin(t*3)*.065;
    pilot.position.y=.646 - .095*answer;
  };
}

export function plane(body: T.Group) {
  body.add(cast('plane', g => {
    const fuselage = joint(g,0,.451);
    fuselage.rotation.x = pi/2;
    fuselage.add(turned(ruby, [[0,-.555],[.056,-.518],[.077,-.39],[.142,-.14],[.194,.052],[.197,.192],[.181,.331],[0,.346]]),
      band(P.white,.302,.18,.015), band(blue,.339,.16,.027), oval(blue,0,.353,0,.153,.034,.153));
    // Open cockpit, padded rim and a little bear in a flying cap.
    const seat=joint(g,0,.614,.01);
    seat.add(oval(P.ink,0,0,0,.153,.051,.176,20),
      part(geo.ring(.133,.016,30),plastic(0x91422b),0,.029,0,1,1.17,1).rotateX(pi/2));
    const pilot=joint(seat,0,.126,0);
    pilot.add(oval(0x84412b,0,.017,-.007,.113,.11,.104,22),
      oval(ruby,0,-.086,-.007,.098,.043,.078,16),
      oval(P.cream,0,-.109,-.007,.1,.023,.081,16),
      oval(0xf9ac56,0,-.004,.041,.099,.086,.079,22),
      oval(0xffefc1,0,-.023,.112,.05,.031,.021),
      oval(P.ink,0,-.016,.13,.019,.012,.01,12));
    for (const s of sides) {
      pilot.add(oval(0xe7933a,.088*s,.087,.006,.041,.041,.024,14),
        oval(0xffc994,.088*s,.086,.026,.022,.022,.009,10),
        oval(0x63331e,.101*s,-.008,-.005,.023,.048,.042,12),
        oval(P.sun,.123*s,-.008,-.005,.009,.033,.028,12),
        oval(P.ink,.044*s,.011,.113,.012,.016,.009,10),
        oval(P.white,.041*s,.018,.12,.004,.004,.004,8));
    }
    pilot.add(cord(0x683019,.01,[[-.097,.073,.012],[-.061,.069,.075],[0,.066,.09],[.061,.069,.075],[.097,.073,.012]],10));
    g.add(oval(blue,0,.496,-.434,.269,.032,.118,24),cutout(blue, [[.23,.495],[.396,.69],[.461,.735],[.526,.732],[.529,.511],[.481,.461]],.054,.019).rotateY(pi/2),
      block(gold,0,.398,.058,1.29,.089,.299,.044),block(0x233572,0,.107,.147,.524,.044,.047));
    const cowl=joint(g,0,.451,.38);
    cowl.add(part(geo.ring(.126,.011,30),plastic(gold)));
    for(let i=0;i<9;i++) {
      const a=tau*i/9;
      cowl.add(oval(0x15274d,.092*Math.cos(a),.092*Math.sin(a),.006,.016,.016,.007,8));
    }
    for (const s of sides) {
      g.add(block(ruby,s*.48,.398,.058,.067,.102,.31,.012),block(P.cream,s*.54,.398,.058,.04,.102,.31,.012),
        cord(0x24457a,.023,[[s*.134,.388,.035],[s*.182,.12,.145],[s*.134,.388,.229]],8),
        part(geo.ring(.077,.033,22),plastic(P.ink),s*.215,.111,.146).rotateY(pi/2),
        oval(gold,s*.215,.111,.146,.044,.067,.067), oval(ruby,s*.255,.111,.146,.017,.031,.031),
        part(geo.ring(.077,.007,24),plastic(P.cream),s*.247,.111,.146).rotateY(pi/2),
        part(starGeo(),plastic(P.cream),s*.028,.616,-.44,.149,.149,.063).rotateY(s*pi/2),
        oval(blue,s*.35,.442,.055,.084,.006,.084,16),
        part(starGeo(),plastic(P.cream),s*.35,.449,.055,.121,.121,.028).rotateX(-pi/2));
    }
  }));
  const prop = cast('prop', g => {
    for (let i = 0; i < 3; i++) {
      const blade = joint(g); blade.rotation.z = i*tau/3;
      blade.add(oval(P.cream,.018,.144,0,.05,.133,.017).rotateZ(-.177),oval(gold,.039,.249,0,.034,.039,.014).rotateZ(-.177));
    }
    g.add(oval(gold,0,0,.014,.084,.084,.082,20),
      oval(ruby,0,0,.088,.051,.051,.028,14));
  });
  prop.position.set(0,.451,.409); body.add(prop);
  return (t: number, answer: number) => {
    prop.rotation.z = t*6 + answer*2.6;
    body.rotation.z = Math.sin(t*1.4)*.049 + Math.sin(t*8)*answer*.18;
    body.rotation.x = -.16*answer;
  };
}

export function copter(body: T.Group, eyes: T.Object3D[]) {
  const heli=joint(body);
  heli.add(cast('copter', g => {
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
    const tail=joint(g,0,.486,-.432); tail.rotation.x=-1.362;
    for (const i of [-1,0,1]) tail.add(part(geo.cyl(.079-i*.006,.082-i*.006,.035,18),plastic(i===0?ruby:P.white),0,.123+.049*i));
    g.add(band(0x18aff1,.736,.049,.014,16),
      cord(0xbdfdff,.016,[[-.111,.674,.276],[-.158,.649,.282],[-.19,.604,.288]],8),
      oval(0xdbffff,-.201,.564,.325,.012,.013,.011,9),
      oval(0x0361a8,0,.241,.105,.16,.093,.139,18));
    for (const s of sides) {
      // Broad turned runners with red shoes and a brass collar on each leg.
      g.add(oval(ruby,s*.206,.117,.388,.036,.036,.036,12),
        oval(ruby,s*.206,.06,-.257,.036,.036,.036,12),
        cord(gold,.035,[[s*.206,.06,-.257],[s*.206,.043,.023],[s*.206,.045,.287],[s*.206,.117,.388]]));
      for (const z of [-.128,.209]) {
        const brace=joint(g,s*.171,.132,z);
        brace.rotation.z=s*.381;
        brace.add(part(geo.cyl(.031,.026,.213,10),plastic(P.ink)),
          part(geo.cyl(.039,.041,.05,10),plastic(blue),0,-.069));
      }
      const badge=joint(g,s*.282,.472,.094);
      badge.rotation.y=s*pi/2;
      badge.add(oval(0xff8304,0,0,0,.113,.112,.044,16),
        oval(P.sun,0,0,.02,.103,.105,.038,16),
        part(starGeo(),plastic(P.white),0,0,.06,.132,.132,.043));
      g.add(oval(0xff7084,s*.123,.349,.393,.031,.018,.009,12).rotateY(s*.48),
        part(geo.cyl(.044,.044,.055,18),plastic(P.ink),s*.044,.556,-.696).rotateZ(pi/2));
      for(let i=0;i<3;i++) {
        const a = .5+.133*i;
        g.add(oval(0x052d66,s*.297*Math.cos(a),.444,.048-.355*Math.sin(a),.012,.056,.01,10).rotateX(-.28));
      }
    }
  }));
  face(heli,0,.388,.409,.68,eyes);
  function rotor(y: number, z: number, size: number) {
    const hub = cast('rotor', g => {
      for (let i = 0; i < 3; i++) {
        const b = joint(g); b.rotation.y = i*tau/3;
        b.add(block(gold,0,0,.308,.104,.036,.654),
          block(ruby,0,0,.551,.108,.038,.067),block(P.white,0,0,.496,.106,.038,.028,.01));
      }
      g.add(oval(ruby,0,.02,0,.083,.064,.083),oval(P.sun,0,.078,0,.042,.018,.042,12));
    });
    hub.position.set(0,y,z); hub.scale.setScalar(size); heli.add(hub); return hub;
  }
  const main = rotor(.799,0,1), tail = rotor(.556,-.696,.25);
  tail.rotation.z = -pi/2; tail.position.x = .081;
  return (t: number, answer: number) => {
    heli.position.y=.084*answer;
    heli.rotation.z=answer*Math.sin(t*10)*.073;
    main.rotation.y = t*5.7 + answer*pi;
    tail.rotation.x = -t*8.4;
  };
}
