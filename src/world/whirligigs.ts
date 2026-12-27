import * as T from 'three';
import { P, geo, part, plastic, starGeo } from './kit';
import { band, block, cast, cord, joint, oval, pi, sheet, sides, tau, turned } from './craft';
import { face } from './friends';

const blue = 0x095cce, red = 0xf51841, pink = 0xff7fa6, yellow = 0xffc116, sky = 0x30c9ef;

// Rounded ends keep a smile legible as the toy turns to profile.
function smile(g: T.Group, y: number, z: number, width: number, ink=0x351a35) {
  const r = .2267*width;
  g.add(part(geo.smile(),plastic(ink),0,y,z,width).rotateZ(pi));
  for (const s of sides) g.add(oval(ink,s*width,y,z,r,r,r,8));
}

// A squeeze adds speed. Keep the extra angle when it wears off so the blades
// coast in the same direction, even if another tap interrupts the first.
function spinner(hub: T.Group, speed: number, boost: number) {
  let last = 0, extra = 0;
  return (t: number, answer: number) => {
    if (t < last) extra = 0;
    extra = (extra + boost*answer*Math.min(.075, Math.max(0,t-last))) % tau;
    hub.rotation.z = speed*t + extra;
    last = t;
  };
}

export function kite(body: T.Group, eyes: T.Object3D[]) {
  const sail=joint(body);
  sail.add(cast('kite', g => {
    for (const sign of sides) {
      const high = sign === 1, rise = high ? .398 : -.525;
      for (const s of sides) {
        const color = high ? (s > 0 ? yellow : red) : (s > 0 ? blue : 0x14c895);
        // Three taut seams, a shallow pocket of air in each fabric panel.
        const panel = (u:number,v:number): [number,number,number] => {
          const x = u*(1-v), inner=1-x-v;
          return [s*.403*x,.952+v*rise,.069*inner + 1.22*x*v*inner];
        };
        g.add(sheet(color,8,8,panel));
        // Curve the applique with the sail so no tips stick through the back.
        const star = starGeo().clone(), p = star.attributes.position;
        for (let i=0;i<p.count;i++) {
          const v=.254+.062*p.getY(i)/rise, u=(.5+.155*s*p.getX(i))/(1-v);
          const [x,y,z]=panel(u,v);
          p.setXYZ(i,x,y,z+.006+.024*p.getZ(i));
        }
        star.computeVertexNormals();
        g.add(part(star,plastic(P.cream)));
        g.add(cord(P.cream,.011,[[0,high ? 1.35 : .427,0],[s*.403,.952,0]],2));
      }
      const tip=high ? 1.35 : .427;
      g.add(oval(yellow,sign*.404,.952,0,.028,.028,.028,10),oval(yellow,0,tip,0,.024,.024,.024,10));
      // Rounded wooden spars meeting at a wrapped centre knot on the back.
      for (const z of [0,-.016]) {
        const c=z===0 ? P.cream : 0xc0671a;
        g.add(cord(c,.01,[[0,.952,.069+z],[0,tip,z]],2),
          cord(c,.01,[[0,.952,.069+z],[sign*.403,.952,z]],2));
      }
      g.add(oval(0xff8554,sign*.117,.896,.108,.032,.021,.009,10));
    }
    const badge = joint(g,0,.927);
    badge.rotation.x=pi/2;
    badge.add(turned(0xffd23d,[[0,.038],[.149,.038],[.17,.048],[.181,.077],[.174,.091],[.134,.112],[0,.119]],26));
    smile(g,.895,.118,.057);
    g.add(oval(0xe28028,0,.952,.034,.049,.049,.023,12),
      part(geo.ring(.041,.007,16),plastic(yellow),0,.952,.023));
  }, 'paper'));
  face(sail,0,.963,.118,.755,eyes,false);
  let end = joint(sail,0,.427);
  const tail = [blue,red,yellow].map((color,i) => {
    const loop = joint(end);
    loop.add(cast('bow:'+color, g => {
      const length=i===2 ? .104 : .128;
      g.add(part(geo.cyl(.008,.008,length,8),plastic(P.cream),0,-length/2));
      for (const s of sides) g.add(sheet(color,12,5,(u,v)=>{
        const roll=tau*u,f=Math.sin(roll/2);
        return [s*(.012+.072*f-.012*v*v),-.102+(v-.5)*(.026+.062*f),.026*Math.sin(roll)];
      }));
      g.add(oval(P.cream,0,-.102,0,.022,.025,.022,11));
    }));
    end = joint(loop,0,-.128);
    return loop;
  });
  return (t: number, answer: number) => {
    sail.rotation.z = Math.sin(t*1.66)*.16 + answer*Math.sin(t*6)*.12;
    sail.rotation.y = answer*Math.sin(t*8)*.41;
    for (let i=0;i<tail.length;i++) tail[i].rotation.z = Math.sin(t*3.9-i*1.42)*(.64+answer*.31);
  };
}

export function rattle(body: T.Group, eyes: T.Object3D[]) {
  const r = joint(body,0,.041);
  r.add(cast('rattle',g => {
    g.add(part(geo.ring(.16,.039,38),plastic(sky),0,.212),
      turned(yellow,[[0,.307],[.061,.307],[.08,.379],[.073,.511],[.126,.545],[0,.582]],24),
      band(0xff7948,.41,.081,.019,18),band(P.cream,.459,.082,.019,18),
      oval(pink,0,.787,0,.314,.31,.314,32),
      band(yellow,.669,.29,.028,30),band(sky,.931,.272,.032,30),band(P.cream,.959,.256,.012,30));
    smile(g,.777,.316,.061);
    for (let i=0;i<10;i++) {
      const p = joint(g); p.rotation.y = tau*i/10;
      p.add(oval(i%2 ? P.cream : yellow,0,1.016,.208,.031,.023,.028,9));
    }
    for (const s of sides) g.add(oval(0xf23467,s*.16,.781,.262,.046,.03,.017,12).rotateY(s*.55));
    g.add(part(starGeo(),plastic(yellow),0,1.127,0,.152,.152,.187),
      oval(0xffb605,0,1.086,0,.074,.033,.074,12));
    // A sound grille on the back of the bell, curved round the shell.
    const bell=joint(g,0,.787);
    bell.rotation.y=pi;
    bell.add(part(starGeo(),plastic(P.cream),0,.012,.315,.107,.107,.048));
    for(let i=0;i<8;i++) {
      const a=i*tau/8, x=.115*Math.sin(a), y=.016+.08*Math.cos(a);
      const vent = joint(bell,x,y,Math.sqrt(.314*.314-x*x-y*y));
      vent.rotation.set(-Math.asin(y/.31),Math.asin(x/.314),0,'YXZ');
      vent.add(part(geo.disc(.024,12),plastic(0xffbfd1),0,-.003,.002),
        part(geo.disc(.02,12),plastic(0x9b1b45),0,0,.004));
    }
  }));
  face(r,0,.843,.3,.861,eyes,false);
  // Rotate the beads on the same circle as the grip. Shake the toy and
  // they follow a little late, then settle back against one another.
  const beads = cast('rattle-beads',g => {
    [yellow,0xfc4462,0x81e049].forEach((c,i)=>{
      const bead=joint(g); bead.rotation.z=(i-1)*.703;
      bead.add(oval(c,0,-.16,0,.056,.065,.065,14));
    });
  });
  beads.position.y=.212;
  beads.castShadow=false;
  r.add(beads);
  return (t: number, answer: number) => {
    const swing = .032+.138*Math.min(1,Math.max(0,(Math.sin(t*.8)-.35)*5));
    r.rotation.z = Math.sin(t*9)*swing + answer*Math.sin(t*17)*.39;
    beads.rotation.z = -swing*Math.sin(t*9-.7)*1.25 - answer*Math.sin(t*17-.95)*.46;
  };
}

export function piggy(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('piglet', g => {
    const coil = Array.from({length:25},(_,i): [number,number,number] => {
      const a = i*tau/15;
      return [.049*Math.sin(a),.506-.055*Math.cos(a),-.376-i*.006];
    });
    g.add(oval(0xff95ae,0,.426,0,.424,.361,.404,36),
      block(0x9d344f,0,.781,-.021,.227,.022,.054,.01),
      cord(0xff7497,.021,coil,29),oval(0xff7497,...coil[24],.021,.021,.021,9));
    for (const s of sides) {
      const ear = joint(g,s*.216,.695,.096);
      ear.rotation.set(-.1,.24*s,-.5*s);
      ear.scale.z = .61;
      ear.add(turned(pink,[[0,-.083],[.079,-.061],[.115,-.019],[.114,.029],[.088,.093],[.044,.144],[.021,.155],[0,.159]],18),
        oval(0xed4576,0,.044,.09,.069,.085,.035,14).rotateX(-.39));
      g.add(oval(0xfa5872,s*.231,.441,.334,.052,.034,.014).rotateY(.592*s));
      for (const z of [-.167,.162]) {
        const hoof = joint(g,s*.193,0,z);
        hoof.add(turned(pink,[[0,.004],[.066,.004],[.084,.036],[.089,.144],[.102,.219],[.099,.257],[0,.264]],16),band(0xec537b,.042,.078,.014,14));
      }
      // Daisies painted onto the curved sides of the ceramic bank.
      const dot = (c:number, y0:number, z0:number, r:number, depth=.002) => {
        g.add(sheet(c,14,2,(u,v)=>{
          const y=y0+s*r*v*Math.sin(tau*u),z=z0+r*v*Math.cos(tau*u);
          const x=.424*Math.sqrt(1-(y/.361)**2-(z/.404)**2)+depth;
          return [s*x,y+.426,z];
        }));
      };
      for (let i=0;i<5;i++) {
        dot(P.cream,.032+.062*Math.cos(i*tau/5),-.094+.062*Math.sin(i*tau/5),.039);
      }
      dot(yellow,.032,-.094,.036,.005);
      dot(P.cream,.16,-.22,.02);
      dot(P.cream,-.061,.024,.014);
    }
  }));
  face(body,0,.552,.36,.8,eyes,false,.182);
  const snout = joint(body,0,.425,.393);
  snout.add(cast('snout', g => {
    g.add(oval(0xff658a,0,0,0,.153,.112,.079,24));
    for (const s of sides) g.add(oval(0x9f274f,s*.058,0,.069,.022,.037,.012,14));
    smile(g,-.109,-.014,.052,0x692744);
  }));
  const coin = cast('coin', g => {
    g.add(part(geo.cyl(.098,.098,.025,28),plastic(yellow)).rotateX(pi/2));
    for (const s of sides) g.add(
      part(geo.ring(.083,.011,20),plastic(0xf89700),0,0,s*.011),
      part(starGeo(),plastic(P.cream),0,0,s*.016,.097,.097,.042));
  }, 'brass');
  body.add(coin);
  return (t: number, answer: number) => {
    coin.position.set(0,.806+.016*Math.sin(t*2)-.143*answer,-.021);
    coin.rotation.z=answer*pi/2;
    snout.rotation.z = Math.sin(t*18)*answer*.28; snout.scale.x = 1 + answer*.15;
  };
}

export function pinwheel(body: T.Group) {
  body.add(cast('pin-stick', g => {
    g.add(part(geo.cyl(.026,.033,.67,14),plastic(P.cream),0,.63),
      turned(sky,[[0,.013],[.051,.013],[.066,.037],[.064,.089],[.05,.239],[.052,.327],[.049,.359],[.038,.375],[0,.375]],22),
      band(blue,.331,.05,.014,20),band(yellow,.043,.061,.012,20),band(P.cream,.079,.061,.008,20));
    g.add(cord(red,.008,Array.from({length:49},(_,i): [number,number,number] => {
      const r=.031-i*.00013;
      return [r*Math.cos(i*pi/6),.362+i*.012,r*Math.sin(i*pi/6)];
    }),72));
    // The bearing spans the gap between the folded corners and the dowel.
    const bearing = joint(g,0,.95);
    bearing.rotation.x = pi/2;
    bearing.add(turned(blue,[[0,-.076],[.036,-.072],[.049,-.051],[.05,.031],[.042,.057],[0,.057]],18),
      band(yellow,-.044,.047,.008,16),part(geo.cyl(.023,.024,.205,12),plastic(yellow),0,.146));
  }));
  const hub = joint(body,0,.95,.063);
  // Each petal has one free corner. The other two meet on the pin, one
  // behind and one in front, rolling the two-tone paper into a scoop.
  hub.add(cast('folds', g => {
    [[red,0xff7863],[blue,sky],[0xff9907,0xffdc21],[0x06977c,0x2fedb9]].forEach(([back,front],i) => {
      const petal = joint(g); petal.rotation.z = i*pi/2;
      const at = (k:number,v:number): [number,number,number] => {
        const roll=Math.sin(k*pi);
        const f=1-.992*v;
        return [(1-f)*.378 - f*(.137+.082*Math.cos(pi*k))*roll,
          (1-f)*.297 + f*.301*roll,
          (1-f)*.024 + f*(.103-.103*Math.cos(pi*k))];
      };
      petal.add(sheet(back,11,4,(u,v)=>at(.5*u,v)),sheet(front,11,4,(u,v)=>at(.5+.5*u,v)));
      for (let j=0;j<3;j++) {
        petal.add(sheet(P.cream,13,2,(a,b)=>{
          const [x,y,z] = at(.804+Math.sin(tau*a)*b*.067,.432+.175*j+Math.cos(tau*a)*b*(.058-.015*j));
          return [x,y,z+.003];
        }));
      }
    });
  }, 'paper'));
  hub.add(cast('pin-button', g => g.add(
    oval(yellow,0,0,.195,.101,.101,.044,20),oval(red,0,0,.227,.075,.075,.024,18),
    part(starGeo(),plastic(P.cream),0,0,.251,.091,.091,.047))));
  return spinner(hub,2.84,10);
}

export function windmill(body: T.Group) {
  // Slim painted pieces can share a square profile. Save the roundovers
  // for the door, eaves and blade ends that break the silhouette.
  const trim = (c:number,x:number,y:number,z:number,w:number,h:number,d:number) =>
    part(new T.BoxGeometry(w,h,d),plastic(c),x,y,z);
  body.add(cast('windmill', g => {
    g.add(turned(0x9054c0,[[0,0],[.353,0],[.351,.07],[.231,.911],[0,.963]],32),
      band(blue,.057,.341,.036),band(P.cream,.365,.347,.031),band(yellow,.481,.365,.014),
      turned(red,[[0,.884],[.297,.884],[.308,.917],[.294,.955],[.23,1.104],[.161,1.192],[.082,1.258],[0,1.292]],32),
      band(yellow,.921,.296,.021),oval(yellow,0,1.282,0,.044),
      block(P.cream,0,.198,.321,.211,.269,.061,.03),block(0xfe6244,0,.185,.34,.161,.243,.052,.025),
      oval(yellow,.046,.176,.37,.019),part(geo.disc(.034,18),plastic(P.cream),0,.252,.368),
      part(geo.disc(.025,18),plastic(sky),0,.252,.371));
    for (let i=0;i<18;i++) {
      const post=joint(g); post.rotation.y=i*tau/18;
      post.add(trim(P.cream,0,.429,.364,.021,.103,.022));
    }
    for (let i=0;i<6;i++) {
      const bay = joint(g); bay.rotation.y = i*tau/6;
      const window = joint(bay,0,.674,.267);
      window.rotation.x=-.142;
      window.add(block(P.cream,0,0,0,.133,.183,.036),
        trim(sky,0,.028,.019,.098,.068,.012),trim(blue,0,-.036,.019,.098,.065,.012),
        trim(P.cream,0,0,.027,.013,.152,.009),trim(P.cream,0,0,.027,.103,.012,.009),
        trim(yellow,0,-.082,.019,.155,.023,.055));
      bay.add(cord(0xcd1845,.008,[[0,.94,.301],[0,1.102,.231],[0,1.197,.155],[0,1.28,.032]],9));
      const tulip=joint(bay); tulip.rotation.y=pi/6;
      tulip.add(oval(0x00ae77,0,.133,.354,.016,.07,.012,8),
        oval(0x73d951,-.033,.149,.351,.022,.05,.015,8).rotateZ(.7),
        oval(0x22c46c,.033,.161,.351,.021,.041,.014,8).rotateZ(-.83));
      for(const s of sides) tulip.add(oval(i%2?red:yellow,s*.022,.23,.342,.031,.057,.021,10).rotateZ(-s*.33));
    }
  }));
  const hub = joint(body,0,.926,.439);
  hub.add(cast('mill-sails', g => {
    for (let i=0;i<4;i++) {
      const vane = joint(g); vane.rotation.set(0,-.14,i*pi/2,'ZYX');
      vane.add(block(0xb05524,0,.363,0,.043,.735,.044),
        trim(P.cream,.096,.457,0,.165,.521,.025),
        block(yellow,.091,.69,.003,.192,.066,.04),
        trim(0xe59f50,.171,.438,0,.022,.457,.034));
      for (let j=0;j<5;j++) vane.add(trim(0xe59f50,.096,.209+.095*j,0,.162,.014,.032));
    }
    g.add(part(geo.cyl(.066,.066,.187,18),plastic(blue),0,0,-.068).rotateX(pi/2),oval(yellow,0,0,.038,.094,.094,.054),
      oval(red,0,0,.076,.056,.056,.048));
  }));
  return spinner(hub,1.18,5.24);
}

export function sunshine(body: T.Group, eyes: T.Object3D[]) {
  const stand = joint(body);
  stand.name = 'stand';
  stand.add(cast('cloud-stand', g => {
    g.add(oval(P.white,0,.192,0,.22,.188,.201,20),
      oval(0xfff6e7,0,.128,0,.312,.12,.203,18));
    for (const s of sides) g.add(oval(P.white,s*.211,.157,0,.18,.136,.162,16),
      oval(P.white,s*.107,.143,.132,.139,.128,.113,14));
  }, 'plush'),cast('sun-spindle',g=>g.add(
    part(geo.cyl(.057,.081,.417,18),plastic(sky),0,.417),
    band(blue,.392,.07,.014,16),band(yellow,.432,.067,.014,16),
    part(starGeo(),plastic(yellow),0,.155,.222,.119,.119,.091))));
  const sun = joint(body,0,.951);
  sun.add(cast('sun', g => {
    g.add(oval(0xffc11d,0,0,0,.432,.423,.342,36));
    // Running stitches around a reversible plush. Turn the sun over to
    // find the same friend fast asleep under the stars.
    for (const side of sides) {
      const half=joint(g); half.rotation.y=side===1 ? 0 : pi;
      for (const s of sides) half.add(oval(0xff7660,s*.248,-.052,.278,.079,.042,.019,12).rotateY(s*.545));
      for (let i=0;i<22;i++) {
        const a=i*tau/22;
        half.add(cord(0xffe692,.007,[a-.068,a,a+.068].map(t=>
          [.385*Math.sin(t),.377*Math.cos(t),.156]),2));
      }
      if (side===-1) {
        for (const s of sides) {
          const star=part(starGeo(),plastic(P.cream),s*.142,.193,.287,.071,.071,.045);
          star.rotation.set(-.4,.305*s,0,'YXZ');
          half.add(star,cord(0x452049,.015,[[s*.077,.044,.335],[s*.129,.018,.328],[s*.194,.052,.302]],8),
            oval(0x452049,s*.077,.044,.335,.015,.015,.015,8),oval(0x452049,s*.194,.052,.302,.015,.015,.015,8));
        }
        half.add(oval(0x872454,0,-.087,.334,.027,.035,.008,12),
          part(starGeo(),plastic(P.cream),0,.238,.279,.103,.103,.042).rotateX(-.5));
      }
    }
    for (const s of sides) g.add(oval(0x351a35,s*.093,-.064,.328,.021,.021,.021,8));
    g.add(cord(0x351a35,.021,[[-.093,-.064,.328],[-.069,-.121,.325],[0,-.153,.322],
      [.069,-.121,.325],[.093,-.064,.328]],16));
  }, 'plush'));
  face(sun,0,.056,.319,1.31,eyes,false,.111);
  const rays = cast('rays', g => {
    for (let i=0;i<12;i++) {
      const petal = joint(g); petal.rotation.z = tau*i/12;
      petal.add(oval(i%2 ? 0xff9014 : 0xffad17,0,.476,0,.096,i%2 ? .154 : .191,.081,14).rotateZ(.28));
    }
  }, 'plush');
  sun.add(rays);
  return (t: number, answer: number) => {
    rays.rotation.z = t*.376 + answer;
    rays.scale.setScalar(1 + answer*.12);
    sun.position.y = .95 + Math.sin(t*1.5)*.04;
  };
}
