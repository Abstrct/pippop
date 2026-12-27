import * as T from 'three';
import { cast, cord, joint, oval, sides, tau } from '../world/craft';
import { geo, part, P, plastic, starGeo } from '../world/kit';

const {sin,cos,PI}=Math;
const fur=0xe47e42, biscuit=0xffdfad, plum=0x49203c, coral=0xfd7788, gold=0xffae18;

export function bearFace(root:T.Group) {
  const head=joint(root,0,2,-.86);
  head.name='peep';
  head.add(cast('peek-fleece',g=>{
    g.add(oval(fur,0,0,0,3.18,2.55,1.63,52),
      oval(biscuit,0,-.686,1.44,1.352,.916,.55,36));
    for (const s of sides){
      const ear=joint(g,2.46*s,1.668,-.42);
      ear.rotation.y=s*.25;
      ear.add(oval(0xdb6637,0,0,0,1.096,1.081,.61,28),
        part(geo.ring(.722,.252,32),plastic(0xec8d48),0,.02,.28),
        oval(0xbc433f,0,0,.423,.71,.72,.218,22),
        oval(0xfe8c88,0,-.114,.534,.588,.589,.157,24));
      const cheek=joint(g,1.984*s,-.365,1.274);
      cheek.rotation.y=s*.462;
      cheek.add(oval(0xff9383,0,0,0,.574,.356,.092,24));
      for(const [x,y] of [[-.204,.032],[.045,.135],[.197,-.068]]){
        cheek.add(oval(0xffcc94,s*x,y,.093,.053,.046,.031,10));
      }
      g.add(cord(0x994630,.066,[[s*.913,1.43,1.284],[s*1.218,1.465,1.205],[s*1.476,1.395,1.143]]));
    }
    // Blanket stitching follows the curved muzzle instead of a flat decal.
    for(let i=0;i<32;i++){
      const a=tau*i/32;
      g.add(oval(0xe7a86e,1.188*cos(a),-.686+.803*sin(a),1.705,.072,.021,.023,8)
        .rotateZ(Math.atan2(.803*cos(a),-1.188*sin(a))));
    }
  },'plush'));
  const shoulders=joint(root,0,.815,-.54);
  shoulders.add(cast('peek-sweater',g=>{
    g.add(oval(fur,0,0,0,2.331,1.36,1.484,30),
      oval(biscuit,0,-.143,.598,1.475,.868,1.047,24));
    for(const sign of sides){
      g.add(oval(0xdb143d,sign*.442,.527,1.721,.526,.438,.213,20).rotateZ(.309*sign),
        oval(0xff4463,sign*.513,.631,1.792,.371,.304,.157,18));
    }
    g.add(oval(0xffc520,0,.558,1.886,.289,.307,.269,20));
  }));
  const tuft=joint(head,-.12,2.32,.416);
  tuft.add(cast('peek-tuft',g=>{
    for(let j=-1;j<2;j++)g.add(oval(0xffac52,j*.362,-.109*j*j,0,.274,.524-.06*j*j,.225,21).rotateZ(-.46-j*.143));
  },'plush'));
  const eyes=sides.map(s=>{
    const orbit=joint(head,s*1.146,.524,1.462);
    orbit.rotation.set(-.103,s*.18,0);
    const open=joint(orbit);
    open.add(oval(P.cream,0,0,0,.623,.756,.226,30));
    const pupil=joint(open,0,0,.164);
    pupil.add(cast('peek-iris',g=>{
      g.add(oval(0x692342,0,0,0,.469,.586,.209,30),
        oval(0x2b1737,0,.061,.106,.422,.481,.171,28),
        oval(0xf0a870,.065,-.421,.131,.164,.045,.026,12),
        oval(P.white,-.136,.254,.257,.128,.157,.035,18),
        oval(P.white,.201,.012,.262,.054,.053,.022,10));
    }));
    const lid=cast('peek-wink',g=>{
      g.add(cord(plum,.071,[[-.416,-.059,.086],[-.17,.102,.106],[0,.128,.096],[.188,.096,.106],[.416,-.059,.086]],16));
    });
    orbit.add(lid);
    return {open,pupil,lid};
  });
  const nose=joint(head,0,-.333,1.98);
  nose.name='button-nose';
  nose.add(cast('peek-nose',g=>{
    g.add(oval(0xb81d50,0,-.059,0,.586,.407,.316,32),
      oval(0xff315a,0,.04,.04,.589,.37,.309,32),
      oval(0xffc7b4,-.146,.203,.318,.147,.073,.032,16).rotateZ(.21));
  }));
  const smile=cast('peek-smile',g=>{
    g.add(cord(plum,.059,[[0,-.55,2.004],[0,-.862,1.99],[0,-.961,1.969]],8));
    for(const s of sides)g.add(cord(plum,.058,[[0,-.967,1.97],[s*.184,-1.058,1.946],
      [s*.426,-1.015,1.92],[s*.556,-.894,1.926]]));
  },'rubber');
  head.add(smile);
  const laugh=joint(head,0,-.966,1.936);
  laugh.rotation.x=.22;
  laugh.add(cast('peek-laugh',g=>{
    g.add(oval(0x45162e,0,0,0,.506,.376,.115,28),
      oval(coral,0,-.194,.094,.321,.141,.05,22));
  },'rubber'));
  return {head,nose,eyes,smile,laugh,tuft,shoulders};
}

export function mitten(root:T.Group) {
  const palm=joint(root);
  palm.add(cast('peek-palm',g=>{
    g.add(oval(fur,0,-.06,0,.876,.959,.436,28),
      oval(0xffb56d,0,-.085,.256,.738,.751,.243,24),
      oval(0xe95565,0,-.264,.457,.458,.349,.155,24),
      oval(coral,0,-.191,.504,.433,.288,.127,20));
    for(let i=-1;i<=1;i++){
      const pad=joint(g,.521*i,.712-.189*i*i,.074);
      pad.rotation.z=-i*.377;
      pad.add(oval(fur,0,0,0,.35,.491,.337,24),
        oval(coral,0,.007,.31,.192,.255,.106,18));
    }
  },'plush'));
  return palm;
}

/** A porthole in the clouds. The cloud bank sinks when invited and rises
 * again to hide the bear. A small star on each end catches the light. */
export function windowSeat(root:T.Group) {
  const arch=cast('peek-porthole',g=>{
    // Two semicircular mouldings with radiused corners and brass fasteners.
    for(const [color,r,depth,z] of [[0x1060c0,4.01,.289,-1.915],[0x32d6de,4.055,.214,-1.723],[P.sun,3.83,.064,-1.637]]){
      const path:[number,number,number][]=[];
      for(let i=0;i<=36;i++){
        const a=PI*i/36;path.push([r*cos(a),2.212+r*sin(a),z]);
      }
      g.add(cord(color,depth,path,56));
      for(const s of sides)g.add(part(geo.cyl(depth,depth,2.20,14),plastic(color),s*r,1.113,z));
    }
    for(let i=0;i<=12;i++){
      const a=PI*i/12;
      g.add(oval(0x1773c8,4.055*cos(a),2.212+4.055*sin(a),-1.521,.115,.115,.073,12),
        oval(P.cream,4.055*cos(a),2.212+4.055*sin(a),-1.48,.084,.084,.065,12));
    }
  });
  arch.castShadow=false;
  root.add(arch);
  const bank=joint(root,0,1.564,1.40);
  bank.name='cloud-bank';
  bank.add(cast('peek-mist',g=>{
    for(let j=-3;j<=3;j++){
      g.add(oval(0xe4f7ff,j*1.07,.025+(j%2?.104:-.068),
        .042*cos(j*2),.987,.736+.022*j*j,.705,16));
    }
  },'rubber'));
  const rail=joint(root,0,.56,1.25);
  rail.add(cast('peek-window',g=>{
    for(let i=-3;i<=3;i++){
      g.add(oval(0x98d8ff,i*1.044,-.093,0,.932,.703,.626,14),
        oval(P.white,i*1.039,.082+.09*cos(2.71*i),.567,1.072,.578+.14*sin(i*1.65),.539,16));
    }
    for(const s of sides) {
      const edge=joint(g,s*3.067,.027,1.155);
      edge.rotation.z=s*.17;
      edge.add(part(starGeo(),plastic(gold),0,0,0,.636),
        part(starGeo(),plastic(0xffe04c),0,.023,.062,.56));
    }
  }));
  return bank;
}
