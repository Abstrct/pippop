import * as T from 'three';
import { band, block, cast, cutout, joint, oval, sides, tau, turned } from './craft';
import { small } from './small';
import { blob, geo, part, plastic, P, starGeo } from './kit';

/** The little dig spots are pockets in the fabric. Each stone can pop
 * out of its own eyelet, even when several taps land in quick succession. */
export function digSpot() {
  const spot=new T.Group();
  const earth=cast('mat-pocket',g=>{
    g.add(turned(0xad642e,[[.32,-.037],[.348,-.018],[.336,.027],[.269,.083],[.144,.07],[0,.071]],20),
      band(0xe29445,.045,.292,.035,20));
    for (let i=0;i<8;i++) {
      const a=i*tau/8;
      g.add(oval(0xffc572,.313*Math.sin(a),.057,.313*Math.cos(a),.026,.014,.023,7));
    }
    g.add(oval(0x199042,.232,.096,-.119,.068,.148,.038,10).rotateZ(-.851),
      oval(0x62c725,.239,.087,.028,.056,.137,.036,10).rotateZ(-1.13));
  });
  const stone=cast('mat-nugget',g=>{
    g.add(oval(0x9b8a7c,-.04,.097,-.027,.207,.157,.183,11).rotateZ(-.17),
      oval(0xd7b381,.105,.054,.056,.132,.105,.113,10),
      oval(0xffd692,.121,.1,.144,.032,.021,.013,7),
      oval(0x695953,-.137,.114,.118,.033,.028,.022,7),
      oval(0x695953,-.053,.084,.15,.023,.024,.02,7),
      oval(0xeae5d1,-.12,.201,.067,.049,.022,.033,9).rotateX(.36));
  });
  spot.add(earth,stone,part(starGeo(),plastic(P.sun,{glow:.352}),-.062,.255,.031,.142));
  return spot;
}

/** Rolled enamel rim, rubber tyres, ivory hubcaps and a hinged drawbar.
 * The hubs turn with the distance travelled rather than a clock. */
export function pullWagon() {
  const wagon=new T.Group();
  wagon.userData.pick='deco:wagon';
  const carriage=cast('mat-cart',g=>{
    g.add(block(0xdc0832,0,.237,0,.965,.107,.599,.044),
      block(0xae0d29,0,.275,0,.929,.065,.58,.032));
    for(const s of sides) {
      g.add(block(0xf21a3f,0,.397,s*.285,1,.338,.065,.032),
        block(0xff4762,0,.55,s*.3,1.035,.074,.072,.035),
        block(0xff2047,s*.469,.4,0,.075,.332,.595,.036),
        block(0xff4762,s*.483,.55,0,.078,.075,.629,.037),
        part(starGeo(),plastic(P.cream),0,.424,s*.319,.205,.205,.087),
        part(geo.cyl(.041,.041,.743,10),plastic(P.ink),.346*s,.176).rotateX(Math.PI/2));
      for(const end of sides){
        g.add(oval(0xffc34c,end*.393,.445,s*.322,.03,.03,.018,9),
          block(P.cream,end*.202,.426,s*.323,.103,.017,.009,.004));
      }
    }
    g.add(oval(P.sun,.505,.282,0,.071,.071,.073,12));
  });
  wagon.add(carriage);
  const shadow=blob(.804);
  shadow.scale.y=.964;
  shadow.position.y=.009;
  wagon.add(shadow);
  const wheels:T.Mesh[]=[];
  for(const s of sides) for(const z of sides) {
    const wheel=cast('mat-hub',p=>{
      p.add(part(geo.ring(.128,.048,20),plastic(P.ink)),
        part(geo.cyl(.129,.129,.062,22),plastic(P.cream)).rotateX(Math.PI/2));
      for (const f of sides){
        p.add(part(geo.ring(.096,.011,16),plastic(P.sun),0,0,.033*f),
          oval(P.red,0,0,.037*f,.056,.056,.031,12));
        for(let j=0;j<3;j++){
          const a=tau*j/3;
          p.add(oval(0x817664,.073*Math.sin(a),.073*Math.cos(a),.034*f,.009,.009,.005,7));
        }
      }
    });
    wheel.position.set(s*.346,.176,z*.349);
    wagon.add(wheel);
    wheels.push(wheel);
  }
  const handle=joint(wagon,.5,.286,0);
  handle.add(cast('wagon-handle',p=>{
    p.add(part(geo.cyl(.029,.037,.697,12),plastic(P.ink),0,.365),
      part(geo.cyl(.042,.04,.117,12),plastic(P.red),0,.587),
      part(geo.ring(.116,.039,22),plastic(P.ink),0,.815,0,1.17,1,1),
      block(P.red,0,.928,0,.198,.08,.085,.038));
  }));
  return {
    wagon,
    roll(distance:number){
      handle.rotation.z=-.744+distance*.337;
      for(const w of wheels)w.rotation.z=-distance/.176;
    },
  };
}

export function pennant() {
  const flag=new T.Group();
  const cloth=cutout(P.red,[[0,.194],[.741,.17],[.569,-.013],[.739,-.209],[0,-.181]],.046,.017);
  flag.add(cloth,cast('mat-flag',g=>{
    g.add(part(geo.cyl(.052,.052,.407,14),plastic(P.cream),0,0));
    for (const s of sides) {
      g.add(oval(P.sun,0,s*.181,0,.067,.045,.068,12),
        part(starGeo(),plastic(P.cream),.267,0,s*.024,.247,.247,.05));
    }
  }));
  return {flag,cloth};
}

/** A push button on the stationary front of the bath. Its skirt hides
 * inside the gold socket when held. All detail costs two rigid draws. */
export function makeWinder(parent:T.Group) {
  const collar=joint(parent);
  const socket=joint(collar,0,-.48,6.54);
  socket.rotation.x=-.44;
  socket.userData.pick='deco:wind';
  const seat=cast('mat-wind-seat',g=>{
    g.add(turned(0x0564c1,[[0,-.46],[.89,-.46],[1.06,-.4],[1.16,-.23],
      [1.16,-.14],[1.09,.01],[0,.01]],48),
      band(P.cream,-.123,1.096,.083,48),band(P.sun,.004,1.025,.118,48),
      band(0x9e3916,.058,.895,.052,48));
  }).rotateX(Math.PI/2);
  const cap=cast('mat-wind-cap',g=>{
    g.add(turned(0xe80635,[[0,-.44],[.79,-.44],[.852,-.32],[.852,-.071],
      [.836,.012],[.766,.106],[.58,.16],[0,.186]],48).rotateX(Math.PI/2),
      part(starGeo(),plastic(0xffda29),0,-.02,.199,1.268,1.268,.59),
      oval(P.white,-.47,.537,.128,.135,.041,.028).rotateZ(.584),
      oval(P.white,-.276,.637,.132,.04,.032,.025));
    for(const s of sides){
      g.add(oval(P.ink,s*.149,.015,.281,.051,.083,.026),
        oval(P.white,s*.149-.009,.051,.305,.016,.016,.007,8),
        oval(0xff8260,s*.221,-.07,.276,.061,.036,.014,10));
    }
    for(let i=-3;i<=3;i++)
      g.add(oval(P.ink,i*.021,-.122+.004*i*i,.28,.021,.021,.012,8));
  });
  cap.name='mat-winder';
  // This fixed front button casts out into empty air. Keep its relief
  // lighting but spare the shadow pass on the crowded overview.
  for(const piece of [seat,cap]){
    piece.castShadow=false;
    piece.geometry=small(piece.geometry);
    socket.add(piece);
  }
  return {cap,collar,socket};
}
