import * as T from 'three';
import { P, geo, part, plastic, reducedMotion, sharedMaterial, starGeo } from './kit';
import { band, block, cast, cord, joint, oval, pi, sheet, sides, tau, turned } from './craft';
import { face } from './friends';
import { soapFilm } from './film';

const blue = 0x075ac6, gold = 0xffbd0c, ruby = 0xf32041, teal = 0x05ccb6;

// Narrow rings cast into a bigger toy don't need a full-size torus profile.
function trim(c:number, radius:number, tube:number, segments=16, arc=tau) {
  return part(new T.TorusGeometry(radius,tube,6,segments,arc),plastic(c));
}
function thinBand(c:number, y:number, r:number, tube:number) {
  const ring=trim(c,r,tube,20);
  ring.rotation.x=pi/2; ring.position.y=y;
  return ring;
}

export function squirt(body: T.Group, eyes: T.Object3D[]) {
  const pitch=.524, turn=-.632;
  const y=.526+.379*Math.cos(pitch), reach=.379*Math.sin(pitch);
  const x=reach*Math.sin(turn), z=reach*Math.cos(turn);
  body.add(cast('squirt', g => {
    g.add(turned(0x51bf31,[[0,.009],[.262,.009],[.287,.025],[.302,.06],[.302,.111],[.282,.138],[.215,.201],[.216,.257],[0,.257]]),
      band(teal,.071,.292,.023),band(gold,.243,.226,.038),band(blue,.281,.221,.024),
      oval(0x09b3e9,0,.436,0,.269,.259,.269,32));
    for (let i=0;i<10;i++) {
      const tab = joint(g); tab.rotation.y = i*tau/10;
      tab.add(oval(i%2?0x95ed46:0xfff085,0,.168,.251,.03,.016,.03,9).rotateX(.7));
    }
    const nozzle = joint(g,0,.526); nozzle.rotation.set(pitch,turn,0,'YXZ');
    nozzle.add(turned(P.peach,[[0,.107],[.116,.107],[.076,.322],[.089,.377],[.052,.38],[0,.329]],24),
      band(gold,.171,.115,.029,24),band(ruby,.376,.08,.021,24),
      part(geo.cyl(.063,.063,.012),plastic(0x003995),0,.372),
      oval(0x0acbf6,0,.376,0,.046,.027,.046,14));
    for (let i=0;i<3;i++) nozzle.add(thinBand(0xffb816,.22+.035*i,.095-.006*i,.014));
    g.add(cord(blue,.042,[[-.145,.47,-.1],[-.286,.527,-.165],[-.363,.414,-.21],[-.302,.301,-.169],[-.168,.313,-.096]]));
    for(const s of sides) g.add(oval(0xff8298,s*.145,.425,.228,.033,.019,.012,12).rotateY(s*.612));
    // The filler cap on the back is set into the blue shell.
    const lid=joint(g,0,.464,-.256);
    lid.rotation.x=-pi/2+.1;
    lid.add(turned(blue,[[0,-.034],[.121,-.034],[.12,.005],[.107,.021],[0,.021]],22),
      thinBand(teal,.014,.108,.012),
      part(starGeo(),plastic(gold),0,.027,0,.128,.128,.102).rotateX(-pi/2));
  }));
  face(body,0,.463,.261,.815,eyes);
  const drops = Array.from({length: 6}, () => {
    const drop = cast('squirt-drop',g=>g.add(
      turned(0x00bfff,[[0,-1.25],[.38,-.82],[.8,-.48],[.98,-.08],[.95,.36],[.72,.73],[.39,.93],[0,1]],14),
      oval(0xdcffff,-.54,.259,.777,.175,.286,.089,8).rotateY(-.61).rotateX(-.23)));
    drop.castShadow = drop.receiveShadow = false;
    drop.rotation.order='YXZ';
    body.add(drop);
    return {drop,cycle:NaN,angle:turn,v:0,d:0};
  });
  return (t: number, answer: number) => {
    for (let i=0;i<drops.length;i++) {
      const bead=drops[i], age=t*.96+i/drops.length;
      const cycle=Math.floor(age), k=age-cycle;
      // Sample the pressure at release so a squeeze sends new drops farther
      // without moving water that already left the nozzle.
      if (cycle!==bead.cycle) {
        bead.cycle=cycle;
        bead.angle=turn+.135*Math.sin(3.3*(t-k/.96))-.2*answer;
        bead.v=1.122+answer*.259;
        bead.d=.687+answer*.106;
      }
      const {drop,v,d,angle}=bead;
      drop.position.set(x+d*k*Math.sin(angle),y+k*(v-1.26*k),z+d*k*Math.cos(angle));
      drop.rotation.set(Math.atan2(d,v-2.52*k),angle,0);
      const r=.047*Math.min(1,k*18,(1-k)*6);
      drop.scale.set(r,r*(1+Math.abs(.5-k)*1.4),r);
    }
  };
}

export function boat(body: T.Group) {
  const hull = joint(body);
  hull.add(cast('boat', g => {
    const keel = joint(g);
    keel.scale.z = .51;
    keel.add(turned(ruby,[[0,.008],[.288,.008],[.367,.035],[.444,.097],[.492,.164],[.527,.271],[0,.269]],40),
      band(P.cream,.121,.466,.021,40),band(blue,.262,.508,.034,40),
      turned(0xffcc77,[[0,.249],[.497,.263],[.47,.296],[0,.296]],40));
    for (const i of [-3,-2,-1,1,2,3]) {
      const z=i*.067, span=.455*Math.sqrt(1-(z/.239)**2);
      g.add(part(new T.BoxGeometry(span*2,.002,.005),plastic(0xd49244),0,.297,z));
    }
    // Brass-framed portholes, with a little reflection on the glass.
    for (const s of sides) {
      for (const i of [-1,0,1]) {
        const port = joint(g,.231*i,.192,s*.255*Math.sqrt(1-(.46*i)**2));
        port.rotation.set(.236*s,.246*i*s,0,'YXZ');
        port.add(trim(gold,.037,.011,18),
          part(geo.cyl(.036,.036,.018,12),plastic(0x102950)).rotateX(pi/2),
          oval(0x5acdf3,-.009,.011,s*.01,.011,.005,.002,7).rotateZ(.7*s));
      }
    }
    g.add(part(geo.cyl(.016,.024,.961,16),plastic(0xb96b28),0,.734),
      oval(gold,0,1.212,0,.036),block(0xb96727,.219,.382,.012,.486,.028,.025,.01).rotateZ(.099),
      part(geo.cyl(.047,.063,.031,18),plastic(blue),0,.306),band(gold,.322,.047,.009,16));
    for(const y of [.417,.652,.903,1.066]) {
      const loop=trim(gold,.036,.006);
      loop.rotation.x=pi/2; loop.position.y=y; g.add(loop);
    }
    for (const x of [.064,.434]) {
      const loop=trim(P.cream,.03,.005,12);
      loop.rotation.y=pi/2;
      loop.position.set(x,.377+x*.1,.026); g.add(loop);
    }
    // Running rigging from each sail corner to the two deck cleats.
    for(const s of sides) {
      const x=s*.414;
      g.add(part(geo.cyl(.015,.022,.052,10),plastic(gold),x,.32),
        oval(blue,x,.346,0,.03,.012,.024,10),
        cord(P.cream,.007,[[x,.324,0],[s*.421,.374,.03],[s*(s>0?.464:.393),.429,.028]],6));
    }
    // A soft striped life ring laid down beside the mast.
    const buoy = joint(g,-.182,.323,.082);
    buoy.rotation.x=pi/2;
    for(let i=0;i<8;i++) buoy.add(trim(i%2 ? ruby : P.white,.077,.023,5,pi/4).rotateZ(i*pi/4));
  }));
  hull.add(cast('sails', g => {
    const panel = (s: number, lo: number, hi: number, color: number) => sheet(color,12,s>0?2:8,(u,v) => {
      const f = lo+(hi-lo)*v;
      const span = s>0 ? .449 : .374;
      return [s*(.024+(1-f)*u*span),.387+f*(s>0 ? .729 : .583) + .045*u*(1-f),(.028 + .106*Math.sin(pi*u))*(1-f)];
    });
    for (let j=0;j<5;j++) g.add(panel(1,j/5,(j+1)/5,j%2 ? ruby : P.cream));
    g.add(panel(-1,0,1,gold));
    // The hem follows the curve of the foot of each sail.
    for(const s of sides) {
      const span=s>0?.449:.374;
      g.add(cord(s>0?0xffddab:0xf78315,.004,Array.from({length:13},(_,i)=>{
        const u=i/12;
        return [s*(.024+u*span),.387+.045*u,.028+.106*Math.sin(pi*u)];
      }),12));
    }
    // Bend the printed star with the fabric. A second print on the back
    // keeps it visible when a child turns the boat around.
    for (const side of sides) {
      const print = starGeo().clone(), p = print.attributes.position;
      for (let i=0;i<p.count;i++) {
        const x = -.136+.148*p.getX(i), y = .585+.148*p.getY(i);
        const f = (y-.387 - .045*(-x-.024)/.374)/.583;
        const u = (-x-.024)/(.374*(1-f));
        p.setXYZ(i,x,y,(.028+.106*Math.sin(pi*u))*(1-f)+side*.006+.012*p.getZ(i));
      }
      g.add(part(print,plastic(P.white)));
    }
  }, 'paper'));
  const flag = joint(hull,0,1.157);
  flag.add(cast('pennant', g => {
    for (const [lo,hi,c] of [[0,.22,blue],[.22,.34,P.white],[.34,1,blue]]) {
      g.add(sheet(c,6,1,(u,v)=>{
        const l=lo+u*(hi-lo);
        return [-.234*l,(v-.5)*.124*(1-l)-l*.02,Math.sin(l*tau)*.026];
      }));
    }
  },'paper'));
  return (t: number, answer: number) => {
    body.rotation.z = Math.sin(t*1.6)*.07 + answer*Math.sin(t*7)*.2;
    hull.position.y=.27*Math.abs(body.rotation.z);
    hull.rotation.y = .29 + Math.sin(t*.9)*.16;
    flag.rotation.y = Math.sin(t*6)*.42+Math.sin(t*15)*.38*answer;
  };
}

/** A flexible, scalloped paddle. Build the raised ribs into its section so
 * both colours meet on the same curved seam, even along the thin edge. */
function paddle(parent:T.Group, length:number, depth:number, width:number, base:number, tip:number) {
  const group = joint(parent);
  const cols=28;
  for (const [lo,hi,n,color] of [[0,.639,8,base],[.639,1,5,tip]]) {
    const normals:number[]=[];
    const mesh=sheet(color,cols,n,(u,v)=>{
      const a=u*tau, t=lo+(hi-lo)*v, w=Math.cos(a), s=Math.sin(a);
      const r=Math.sin(t*pi), d=Math.cos(t*pi), l=(1-d)*.5;
      const rib = .09*r*r*Math.cos(2.5*pi*w);
      // Tangents to the perimeter and to the length are shared by the
      // two bands. There is no hard edge at the change of paint.
      const dx=depth*(w*(1+rib)+s*s*.09*r*r*2.5*pi*Math.sin(2.5*pi*w)), dz=-width*s*(.4+l);
      const x=depth*s*d*(1+3*rib), y=length*r*.5, z=width*w*(d*(.4+l)+.5*r*r);
      normals.push(-dz*y,dz*x-dx*z,dx*y);
      return [depth*r*s*(1+rib),length*l,width*r*w*(.4+l)];
    });
    mesh.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    mesh.geometry.normalizeNormals();
    group.add(mesh);
  }
  return group;
}

export function goldfish(body: T.Group, eyes: T.Object3D[]) {
  const coral = 0xff741a;
  const fish = joint(body,0,.425);
  fish.name='goldfish-shell';
  fish.add(cast('goldfish', g => {
    for (const [top,bottom,color] of [[0,.619,coral],[.619,1,0xffde79]]) {
      const shell = new T.SphereGeometry(1, 40, top ? 10 : 16, 0,tau,pi*top,pi*(bottom-top));
      g.add(part(shell,plastic(color),0,0,.026,.256,.275,.393));
    }
    const crest = paddle(g,.232,.044,.159,0xff9a15,0xffcd29);
    crest.position.set(0,.16,-.007); crest.rotation.x=-.606;
    for (const s of sides) {
      g.add(oval(0xff5456,s*.184,-.006,.299,.045,.026,.014).rotateY(s*1.019));
      // Little printed crescents follow the egg shape of the tummy.
      for (let row=0;row<3;row++) for (let col=0;col<3-row%2;col++) {
        const y0=.117-row*.086, z0=-.009-.09*col-.045*(row%2);
        g.add(sheet(row===0?0xffca39:0xffa322,10,1,(u,v)=>{
          const a=s*(.5-u)*pi;
          const y=y0+.042*Math.sin(a), z=z0-Math.cos(a)*(.032+.017*v);
          const d=1-(y/.275)**2-((z-.026)/.393)**2;
          return [s*(.256*Math.sqrt(d)+.003), y, z];
        }));
      }
    }
    g.add(part(geo.ring(.05,.022,24),plastic(0xf74429),0,-.043,.419,1.1,.85,1),
      oval(0x62172d,0,-.043,.418,.042,.035,.006),
      oval(0xff6a64,0,-.065,.426,.019,.006,.004,9));
  }));
  face(fish,0,.065,.359,1,eyes,false,.13);
  const tail = joint(fish,0,0,-.281);
  tail.add(cast('fins', g => {
    for (const s of sides) {
      const fan = paddle(g,.352,.051,.111,0xff9121,0xffcf3e);
      fan.rotation.x=-pi/2+s*.566;
    }
  }));
  const fins = sides.map(s => {
    const fin = joint(fish,s*.211,-.048,.127);
    fin.add(cast('fish-fin-'+s, g => {
      paddle(g,.215,.039,.096,0xffa00e,0xffd63e).rotation.set(0,s*.812,-s*pi/2,'YXZ');
    }));
    return fin;
  });
  return (t: number, answer: number) => {
    tail.rotation.y = Math.sin(t*7)*(.47 + answer*.48);
    fish.rotation.y = Math.sin(t*1.2)*.45 + answer*Math.sin(t*13)*.4;
    fish.rotation.x = .064*Math.sin(t*2.41)-.21*answer;
    fish.position.y=.425+.018*Math.sin(t*2.41)+.052*answer;
    fins[0].rotation.z = -(fins[1].rotation.z = Math.sin(t*5)*(.46+.29*answer));
  };
}

export function bubble(body: T.Group) {
  body.add(cast('wand', g => {
    g.add(turned(0x8739d5,[[0,.01],[.062,.01],[.088,.032],[.103,.068],[.098,.112],[.069,.209],[.065,.331],[.079,.408],[.054,.476],[0,.485]],20),
      thinBand(gold,.094,.094,.018),thinBand(0xff418c,.128,.087,.014),
      thinBand(gold,.368,.071,.016),thinBand(0xff418c,.401,.079,.019),
      part(geo.ring(.248,.041,40),plastic(0x8237c2),0,.714));
    for(let i=0;i<4;i++) g.add(thinBand(0xc579ff,.198+i*.043,.066,.009));
    for (let i=0;i<24;i++) {
      const p = joint(g,0,.714); p.rotation.z = tau*i/24;
      p.add(oval(0xe9a5ff,0,.216,0,.014,.023,.023,7));
      if(i%3===0) p.add(oval(0xff8acd,0,.255,0,.025,.025,.055,10));
    }
    g.add(part(starGeo(),plastic(gold),0,.494,0,.197,.197,.49));
    for (const s of sides) g.add(oval(0xf80c6e,0,.494,s*.067,.029,.029,.013,10));
  }));
  const soap = sharedMaterial('wand-film',soapFilm);
  const bubbles = [[.356,.063,1.229,-.294,36],[.137,-.334,1.044,.089,22],[.093,.359,.87,.112,16]].map(([radius,x,y,z,segments]) => {
    const m = new T.Mesh(geo.ball(segments), soap); m.renderOrder=3; body.add(m); return {m,radius,x,y,z};
  });
  return (t: number, answer: number) => {
    soap.uniforms.clock.value = reducedMotion() ? 0 : t*.93;
    bubbles.forEach(({m,radius,x,y,z},i) => {
      const size = radius*(1 + answer*.096);
      const sway = Math.sin(t*1.89+i);
      m.position.set(x*(1+.264*answer)+.029*sway,y+.029*Math.cos(t*1.66+i)+answer*.11,z);
      const squash = .033*Math.sin(t*4+i) + answer*.08*sway;
      m.scale.set(size*(1+squash),size*(1-squash),size);
    });
  };
}
