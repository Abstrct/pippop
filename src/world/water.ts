import * as T from 'three';
import { P, geo, part, plastic, sharedMaterial, starGeo } from './kit';
import { band, block, cast, cord, cutout, joint, oval, pi, sheet, sides, tau, turned } from './craft';
import { face } from './friends';
import { film } from './film';

const blue = 0x075ac6, gold = 0xffbd0c, ruby = 0xf32041, teal = 0x05ccb6;

export function squirt(body: T.Group, eyes: T.Object3D[]) {
  body.add(cast('squirt', g => {
    g.add(turned(0x51bf31,[[0,.009],[.262,.009],[.287,.025],[.302,.06],[.302,.111],[.282,.138],[.215,.201],[.216,.257],[0,.257]]),
      band(teal,.071,.292,.023),band(gold,.243,.226,.038),band(blue,.281,.221,.024),
      oval(0x09b3e9,0,.436,0,.269,.259,.269,32));
    for (let i=0;i<10;i++) {
      const tab = joint(g); tab.rotation.y = i*tau/10;
      tab.add(oval(0x95ed46,0,.168,.251,.03,.016,.03,10).rotateX(.7));
    }
    const nozzle = joint(g,0,.526); nozzle.rotation.x = .49;
    nozzle.add(turned(P.peach,[[0,.107],[.116,.107],[.076,.322],[.089,.377],[.052,.38],[0,.329]],24),
      band(gold,.171,.115,.029),band(ruby,.376,.08,.018),
      part(geo.cyl(.064,.064,.012),plastic(blue),0,.372));
    for (let i=0;i<3;i++) nozzle.add(band(0xffa70e,.216+.035*i,.091-.006*i,.012,24));
    g.add(cord(blue,.04,[[-.145,.47,-.1],[-.298,.509,-.184],[-.352,.366,-.182],[-.268,.285,-.134],[-.145,.313,-.096]]));
  }));
  face(body,0,.463,.261,.815,eyes);
  const drops = Array.from({length: 6}, () => {
    const drop = part(geo.ball(14),plastic(0x00bfff,{ rough:.19 }));
    body.add(drop); return drop;
  });
  return (t: number, answer: number) => drops.forEach((drop,i) => {
    const k = (t*.96 + i/drops.length)%1, v = 1.18 + .35*answer;
    drop.position.set(.064*Math.sin(4*t)*k,.854 + k*(v-1.09*k),.181 + k*.579);
    drop.rotation.x = Math.atan2(.579,v-2.18*k);
    const r = .049*Math.min(1,(1-k)*6);
    drop.scale.set(r,r*(1+Math.abs(.5-k)*1.6),r);
  });
}

export function boat(body: T.Group) {
  const hull = joint(body);
  hull.add(cast('boat', g => {
    const keel = joint(g);
    keel.scale.z = .51;
    keel.add(turned(ruby,[[0,.008],[.288,.008],[.367,.035],[.444,.097],[.492,.164],[.527,.271],[0,.269]],48),
      band(P.cream,.128,.47,.021,48),band(blue,.262,.508,.034,48),
      turned(0xffcc77,[[0,.249],[.497,.263],[.47,.296],[0,.296]],48));
    for (const s of sides) {
      for (const i of [-1,0,1]) {
        const port = joint(g,.231*i,.192,s*.255*Math.sqrt(1-(.46*i)**2));
        port.rotation.set(.236*s,.246*i*s,0,'YXZ');
        port.add(part(geo.ring(.037,.011,18),plastic(gold)),oval(0x102950,0,0,0,.036,.035,.012,12));
      }
    }
    g.add(part(geo.cyl(.016,.024,.961,16),plastic(0xc16b2a),0,.734),
      oval(gold,0,1.212,0,.036),block(0xb96727,.219,.361,0,.486,.028,.025,.01));
  }));
  hull.add(cast('sails', g => {
    const panel = (s: number, lo: number, hi: number, color: number) => sheet(color,12,6,(u,v) => {
      const f = lo+(hi-lo)*v;
      const span = s>0 ? .449 : .374;
      return [s*(.024+(1-f)*u*span),.387+f*(s>0 ? .729 : .583) + .045*u*(1-f),(.028 + .106*Math.sin(pi*u))*(1-f)];
    });
    for (let j=0;j<5;j++) g.add(panel(1,j/5,(j+1)/5,j%2 ? ruby : P.cream));
    g.add(panel(-1,0,1,gold));
    const print = starGeo().clone(), p = print.attributes.position;
    for (let i=0;i<p.count;i++) {
      const x = -.136+.137*p.getX(i), y = .585+.137*p.getY(i);
      const f = (y-.387 - .045*(-x-.024)/.374)/.583;
      const u = (-x-.024)/(.374*(1-f));
      p.setXYZ(i,x,y,(.028+.106*Math.sin(pi*u))*(1-f)+.008+.012*p.getZ(i));
    }
    g.add(part(print,plastic(P.white)));
  }, 'paper'));
  const flag = joint(hull,0,1.157);
  flag.add(cast('pennant', g => g.add(cutout(blue,[[0,.042],[-.214,-.016],[0,-.065]],.024,.008))));
  return (t: number, answer: number) => {
    body.rotation.z = Math.sin(t*1.6)*.07 + answer*Math.sin(t*7)*.2;
    hull.rotation.y = .29 + Math.sin(t*.9)*.16;
    flag.rotation.y = Math.sin(t*6)*.42;
  };
}

export function goldfish(body: T.Group, eyes: T.Object3D[]) {
  const coral = 0xff741a;
  const fish = joint(body,0,.425);
  fish.add(cast('goldfish', g => {
    for (const [top,bottom,color] of [[0,.619,coral],[.619,1,0xffde79]]) {
      const shell = new T.SphereGeometry(1, 40, top ? 10 : 16, 0,tau,pi*top,pi*(bottom-top));
      g.add(part(shell,plastic(color),0,0,.026,.256,.275,.393));
    }
    g.add(oval(gold,0,.234,-.062,.049,.109,.19,20).rotateX(.36));
    for (const s of sides) {
      g.add(oval(0xff5952,s*.187,-.001,.279,.042,.028,.014).rotateY(s*.83));
      for (let i=0;i<3;i++) g.add(oval(0xffad24,s*.213,.079-i*.034,-.117-i*.048,.043,.069,.064,12));
    }
    g.add(part(geo.ring(.05,.022,24),plastic(0xf74429),0,-.043,.417,1.1,.85,1),
      oval(0x8a212e,0,-.043,.418,.042,.035,.018));
  }));
  face(fish,0,.065,.359,1,eyes,false,.13);
  const tail = joint(fish,0,0,-.276);
  tail.add(cast('fins', g => {
    for (const s of sides) {
      g.add(oval(0xff9121,0,s*.096,-.136,.057,.089,.213,22).rotateX(s*.607),
        oval(gold,0,s*.066,-.16,.061,.048,.14).rotateX(s*.47));
    }
  }));
  const fins = sides.map(s => {
    const fin = joint(fish,s*.192,-.051,.083);
    fin.add(oval(gold,s*.087,0,-.086,.079,.04,.145).rotateY(-s*.731));
    return fin;
  });
  return (t: number, answer: number) => {
    tail.rotation.y = Math.sin(t*7)*(.5 + answer*.5);
    fish.rotation.y = Math.sin(t*1.2)*.45 + answer*Math.sin(t*13)*.4;
    fins[0].rotation.z = -(fins[1].rotation.z = Math.sin(t*5)*.47);
  };
}

export function bubble(body: T.Group) {
  body.add(cast('wand', g => {
    g.add(turned(0x824cdd,[[0,.01],[.056,.01],[.079,.038],[.083,.092],[.057,.293],[.054,.44],[.043,.488],[0,.497]],22),
      band(gold,.104,.074,.017),band(0xfa3e92,.417,.054,.017),
      part(geo.ring(.248,.036,48),plastic(0x8237c2),0,.714));
    for (let i=0;i<24;i++) {
      const p = joint(g,0,.714); p.rotation.z = tau*i/24;
      p.add(oval(0xd485fa,0,.221,0,.014,.022,.022,10));
    }
    g.add(part(starGeo(),plastic(gold),0,.456,.052,.14,.14,.1));
  }));
  const soap = sharedMaterial('soap',film);
  const bubbles = [[.423,.035,1.16,40],[.137,-.351,1.017,22],[.082,.326,.883,16]].map(([radius,x,y,segments]) => {
    const m = new T.Mesh(geo.ball(segments), soap); body.add(m); return {m,radius,x,y};
  });
  return (t: number, answer: number) => {
    bubbles.forEach(({m,radius,x,y},i) => {
      const size = radius*(1 + answer*.2);
      m.position.set(x+.044*Math.sin(t*2+i),y+Math.cos(t*1.66+i)*.055,.054*i);
      m.scale.set(size*(1+.032*Math.sin(t*5)),size*(1-.032*Math.sin(t*5)),size);
    });
  };
}
