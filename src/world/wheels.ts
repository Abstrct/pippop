import * as T from 'three';
import { P, geo, part, plastic, starGeo, sharedGeometry, sharedMaterial } from './kit';
import { band, block, cast, cord, cutout, joint, oval, pi, sides, tau, turned } from './craft';
import { face } from './friends';
import { film } from './film';

const blue = 0x045bc6, steel = 0x223261, cherry = 0xe81233, mango = 0xffaf08, windowBlue = 0x18b8e3;

// Narrow pressed ribs. An octagonal profile catches light without
// the six subdivided faces of the large moulded blocks.
function rib(color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
  return part(geo.cyl(1,1,1,8),plastic(color),x,y,z,h*.5,w,d*.5).rotateZ(pi/2);
}

function stripes(g:T.Group, y:number, z:number, count:number, w:number) {
  for(let i=0;i<count;i++) {
    const slash=part(new T.BoxGeometry(.53*w,.927*w,.009),plastic(steel),(i-(count-1)/2)*w,y,z);
    g.add(slash.rotateZ(-.41));
  }
}
function glint(g:T.Group, x:number, y:number, z:number, size=1) {
  const s=joint(g,x,y,z);s.scale.setScalar(size);
  s.add(oval(0x87ecff,0,0,0,.012,.061,.004,10).rotateZ(-.53),
    oval(0xbff8ff,.034,.009,0,.006,.041,.004,9).rotateZ(-.53));
}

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
        oval(mango,s*.204,.26,.523,.048,.048,.04),
        oval(P.cream,s*.204,.266,.554,.03,.03,.017,12),
        oval(cherry,s*.197,.276,-.532,.041,.041,.024,12),
        part(starGeo(),plastic(mango),s*.243,.437,-.307,.111,.111,.038).rotateY(s*pi/2));
      const side=joint(g,s*.265,.64,-.292); side.rotation.y=s*pi/2;
      glint(side,0,0,0,.92);
    }
    g.add(block(P.cream,0,.638,-.494,.367,.204,.027),
      block(windowBlue,0,.639,-.509,.328,.166,.024),
      block(cherry,0,.638,-.526,.035,.188,.015,.006),
      oval(steel,0,.252,-.548,.049,.045,.061,14),
      block(steel,0,.243,.533,.172,.039,.045));
    glint(g,.074,.639,-.522,.86);
    for(const i of [-1,0,1]) g.add(rib(mango,0,.405+i*.025,-.493,.162,.012,.013));
    // A pair of brass whistles peeping over the cab.
    for(const s of sides) {
      const whistle=joint(g,s*.115,.919,-.361);
      whistle.add(part(geo.cyl(.022,.024,.115,12),plastic(mango)),
        part(geo.cyl(.035,.024,.036,14),plastic(mango),0,.061),
        oval(steel,0,.08,0,.023,.006,.023,10));
    }
    const boiler = joint(g,0,.5); boiler.rotation.x = pi/2;
    boiler.add(part(geo.cyl(.18,.18,.563),plastic(blue),0,.143),
      band(mango,.018,.179,.017), band(mango,.249,.179,.017),
      band(steel,.422,.177,.026), band(mango,.448,.169,.026), oval(P.cream,0,.456,0,.157,.044,.157,26));
    const chimney = joint(g,0,0,.275);
    chimney.add(turned(steel,[[0,.649],[.086,.649],[.066,.779],[.108,.854],[.122,.875],[.121,.911],[.095,.922],[.071,.91],[.055,.843],[0,.835]],24),
      band(cherry,.874,.111,.019),band(mango,.714,.073,.012));
    g.add(oval(mango,0,.683,-.016,.077,.087,.077),
      oval(P.cream,0,.69,.053,.041,.044,.022,12));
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
      g.add(block(steel,s*.294,.578,.27,.032,.213,.274),block(windowBlue,s*.305,.578,.27,.031,.177,.242),
        block(mango,s*.298,.44,.197,.024,.028,.071),
        block(mango,s*.21,.38,.507,.112,.079,.028),
        block(P.cream,s*.21,.38,.52,.088,.058,.024),oval(mango,s*.186,.791,.305,.035,.025,.039),
        oval(cherry,s*.265,.342,-.473,.061),
        oval(cherry,s*.204,.24,-.523,.039,.037,.018,12),
        oval(P.cream,s*.19,.252,-.541,.009,.008,.005,8));
      glint(g,s*.119-.029,.592,.521,.93);
      const pane=joint(g,s*.321,.581,.27); pane.rotation.y=s*pi/2;
      glint(pane,0,0,0,.91);
    }
    g.add(block(mango,0,.246,-.532,.276,.062,.018,.006),
      block(P.ink,0,.261,.556,.19,.051,.022,.01));
    stripes(g,.246,-.542,5,.046);
    for(const x of [-1,0,1])g.add(oval(0x69b5dc,.041*x,.26,.566,.008,.014,.005,8));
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
    // Slow tipping shows the ribbed bed, tailgate and working hinge.
    const gate=joint(g,0,.153,-.104);gate.rotation.x=-.327;
    for(let i=-2;i<=2;i++) {
      g.add(rib(0xffc12f,.105*i,.059,.225,.396,.018,.027).rotateX(pi/2));
      gate.add(rib(0xffc51b,.112*i,0,-.007,.196,.04,.034).rotateZ(pi/2));
    }
    for (const s of sides) gate.add(part(geo.cyl(.029,.029,.107,14),plastic(0xdd7402),s*.196,-.105,-.025).rotateZ(pi/2));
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
      block(steel,-.301,.644,-.066,.02,.254,.29),block(windowBlue,-.306,.644,-.066,.028,.218,.251),
      oval(cherry,-.211,.901,-.143,.048,.055,.048));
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
    // A real excavator has a broad counterweight across its back.
    g.add(block(0xffcc21,0,.381,-.382,.493,.118,.029),
      block(steel,0,.464,-.377,.302,.026,.019),
      block(steel,-.108,.642,-.258,.313,.238,.034),
      block(windowBlue,-.108,.642,-.276,.279,.204,.021),
      part(geo.cyl(.057,.063,.035,16),plastic(steel),-.211,.886,-.143),
      oval(0xff9a60,-.226,.93,-.12,.011,.017,.013,8));
    glint(g,-.149,.656,.184,1.14);
    glint(g,-.067,.651,-.287);
    const side=joint(g,-.321,.644,-.024);side.rotation.y=-pi/2;
    glint(side,0,0,0);
    stripes(g,.382,-.398,5,.074);
    for(const s of sides) {
      g.add(oval(cherry,.227*s,.404,-.398,.016,.027,.008,10));
    }
    for (let i=0;i<3;i++) {
      g.add(rib(steel,.317,.397,-.17+i*.073,.09,.028,.03).rotateZ(pi/2),
        rib(steel,.192,.514,-.231+i*.059,.139,.015,.023));
    }
  }));
  face(body,-.076,.403,.314,.723,eyes);
  const arm = joint(body,.203,.426,.114);
  arm.add(cast('boom', g => {
    const plate = cutout(mango,[[-.068,-.025],[-.066,.059],[.081,.369],[.154,.414],[.451,.394],[.48,.303],[.193,.268],[.059,-.034]],.117,.02);
    plate.rotation.y = -pi/2; g.add(plate);
    g.add(cord(steel,.019,[[0,.07,.102],[0,.221,.203],[0,.302,.399]]),oval(0xff8b0d,0,.356,.148,.074,.075,.075));
    pin(g,0,0,0); pin(g,0,.341,.439);
    for(const s of sides) {
      g.add(part(starGeo(),plastic(P.cream),s*.062,.333,.289,.116,.116,.041).rotateY(s*pi/2),
        cord(steel,.008,[[s*.06,.021,.007],[s*.061,.17,.063],[s*.062,.273,.106]],7));
    }
  }));
  const fore = joint(arm,0,.341,.439);
  fore.add(cast('stick', g => {
    g.add(block(0xff9007,0,-.21,.041,.101,.502,.098,.043).rotateX(-.189),
      cord(steel,.015,[[0,.005,.072],[0,-.175,.132],[0,-.39,.112]],9));
    pin(g,0,-.422,.081);
  }));
  const scoop = joint(fore,0,-.422,.081);
  scoop.name = 'scoop';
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
    const grip = joint(g,0,.185,-.292);
    grip.rotation.x = -.57;
    grip.add(part(geo.cyl(.035,.044,1.15,16),plastic(blue),0,.637),
      oval(mango,0,.029,0,.093,.116,.094,16),
      part(geo.cyl(.055,.071,.122,16),plastic(blue),0,.131),
      oval(mango,0,1.19,0,.061,.082,.061,14),
      block(cherry,0,1.299,0,.359,.111,.122,.054),block(blue,0,1.226,0,.114,.113,.082));
    for (const s of sides) {
      grip.add(oval(P.cream,.175*s,1.299,0,.017,.042,.042,12));
      for(let j=0;j<2;j++)grip.add(part(geo.cyl(.059,.059,.014,14),plastic(0xff5362),
        (.086+.036*j)*s,1.299,0).rotateZ(pi/2));
    }
    for (const y of [.21,1.087,1.14])grip.add(part(geo.cyl(.043,.044,.024,16),plastic(P.cream),0,y));
    g.add(part(geo.cyl(.312,.312,.009,32),plastic(0x57d7db),0,.328),
      part(starGeo(),plastic(0xffe45a),0,.335,0,.241,.241,.031).rotateX(-pi/2));
    for(let i=-3;i<=3;i++) {
      const lights=joint(g); lights.rotation.y=i*.293;
      lights.add(oval(i%2?P.white:P.sun,0,.26,.361,.024,.027,.011,9));
    }
  }));
  const dome = part(sharedGeometry("dome", () => new T.SphereGeometry(1,40,16,0,tau,0,pi/2)),sharedMaterial('shell', () => film(true)),0,.323,0,.347,.399,.347);
  dome.castShadow = false; body.add(dome);
  const wheels = axle(body,.404,.241,-.046,blue,mango);
  const pops = [P.red,P.sun,P.leaf,P.plum,P.peach,P.pink].map(c => {
    const m = oval(c,0,0,0,.069,.069,.069,14); body.add(m); return m;
  });
  let last=0, angle=0;
  return (t: number, answer: number) => {
    // The axle only turns forwards. Three cam lobes flick pairs of balls
    // in turn. Give each one a ballistic hop and a short rebound.
    if(t===0)angle=.53;
    else angle=(angle+Math.min(.08,Math.max(0,t-last))*(2+4.8*answer))%(2*tau);
    last=t;
    wheels.rotation.x = angle;
    pops.forEach((m,i) => {
      const a = i*tau/6 + angle*.5;
      const phase=(angle*3/tau + i*.43)%1;
      const u = phase<.7 ? phase/.7 : (phase-.7)/.3;
      const arc=4*u*(1-u)*(phase<.7?1:.21);
      const r=.175-.023*arc;
      m.position.set(Math.sin(a)*r,.401 + arc*(.155+answer*.027),Math.cos(a)*r);
    });
  };
}

export function corkCannon(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('carriage', g => {
    g.add(block(mango,0,.249,-.034,.488,.209,.571,.086),block(cherry,0,.181,-.177,.405,.103,.402));
    for (const s of sides) g.add(oval(mango,s*.202,.357,-.038,.076,.168,.197),oval(cherry,s*.269,.397,-.04,.044,.063,.062),
      part(geo.cyl(.035,.035,.019,16),plastic(P.cream),s*.314,.397,-.04).rotateZ(pi/2),
      oval(steel,s*.323,.397,-.04,.006,.024,.007,8).rotateX(-.76));
    g.add(block(mango,0,.207,-.374,.213,.079,.029,.011),
      part(starGeo(),plastic(P.cream),0,.209,-.39,.074,.074,.033));
  }));
  face(body,0,.277,.252,.64,eyes);
  const wheels = axle(body,.28,.18,-.088,cherry,mango);
  const barrel = joint(body,0,.417,-.047); barrel.rotation.x = -.524;
  barrel.add(cast('pop-barrel', g => {
    g.rotation.x = pi/2;
    g.add(turned(blue,[[0,-.314],[.097,-.287],[.16,-.223],[.181,-.11],[.16,.317],[.191,.421],[.182,.49],[.121,.49],[.094,.412],[0,.299]]),
      band(mango,.456,.177,.031),band(P.cream,.357,.164,.021),band(steel,-.129,.171,.022),
      band(0x35c6e6,.284,.166,.009,24),
      part(geo.cyl(.091,.083,.038,20),plastic(mango),0,-.289),
      oval(cherry,0,-.316,0,.064,.039,.064,12),
      part(geo.cyl(.122,.12,.024),plastic(P.ink),0,.463));
    for (const s of sides) g.add(part(starGeo(),plastic(P.cream),s*.169,.161,0,.156,.156,.067).rotateY(s*pi/2));
    for(let i=0;i<8;i++)g.add(oval(P.cream,Math.cos(tau*i/8)*.17,.486,Math.sin(tau*i/8)*.17,.014,.013,.014,8));
  }));
  const cork = cast('cork', g => {
    g.rotation.x = pi/2;
    g.add(turned(0xe5a164,[[0,-.131],[.083,-.131],[.116,.047],[.108,.061],[0,.061]],24),
      band(cherry,.028,.11,.014),oval(cherry,0,.059,0,.081,.016,.081),
      part(starGeo(),plastic(P.sun),0,.076,0,.116,.116,.048).rotateX(-pi/2));
    for(let i=0;i<18;i++) {
      const a=i*2.37,y=(i%4)*.029-.089,r=.093+(y+.089)*.18;
      g.add(oval(0xb96636,Math.cos(a)*r,y,Math.sin(a)*r,.009,.004,.009,8));
    }
  }, 'rubber');
  barrel.add(cork);
  // The ends of the cord stay tied. It droops when the cork returns
  // and pulls almost straight as the barrel tips back.
  const string = cast('cork-string', g => g.add(cord(P.cream,.009,[[0,0,0],[0,-.172,.133],[0,-.21,.27],[0,-.172,.407],[0,0,.54]])));
  const knot = joint(barrel,0,-.156,.482); knot.add(string);
  return (t: number, answer: number) => {
    const pop = Math.max(answer,Math.sin(pi*Math.min(1,(t*.35)%1*4)));
    wheels.rotation.x = -pop*.43;
    cork.position.z = .559 + pop*.461;
    const length=cork.position.z-knot.position.z;
    knot.rotation.x=-Math.atan2(.047,length);
    knot.scale.z = Math.hypot(.047,length)/.54;
    knot.scale.y = Math.sqrt(1.06-knot.scale.z*knot.scale.z)*1.26;
    barrel.rotation.x = -.524 - pop*.104;
  };
}
