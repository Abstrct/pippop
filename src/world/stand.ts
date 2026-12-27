/* Bring a toy to the front without flying through another tier of the
 * carousel. This is its actual articulated model, including the live state. */
import * as T from 'three';
import { band, cast, joint, oval, tau, turned } from './craft';
import { P, blob, geo, part, plastic, reducedMotion, starGeo } from './kit';
import type { ToyCtl } from './toys';
import type { Realm } from '../lore';

const paint = { grass:0x0abd89, sky:0x2da9f7, tub:0x0074e0, moon:0x7546cc };
function turntable() {
  const base=new T.Group();
  base.userData.pick='deco:stand';
  // One mould for the studded enamel trim in all four colours.
  const belt=cast('display-trim',g=>{
    g.add(turned(0xff3554,[[0,-.513],[1.037,-.513],[1.115,-.486],[1.184,-.409],
      [1.184,-.16],[1.128,-.074],[0,-.074]],72),
      band(0x223366,-.463,1.091,.064,72),
      band(P.sun,-.394,1.157,.046,72),band(P.sun,-.177,1.167,.044,72),
      band(0xfff6d4,-.078,1.096,.073,72),band(P.sun,-.059,1.003,.028,72));
    for(let j=0;j<32;j++){
      const a=tau*j/32;
      const x=Math.sin(a),z=Math.cos(a);
      if(j%2) g.add(oval(P.cream,1.18*x,-.284,1.18*z,.037,.037,.037,10));
      else g.add(part(starGeo(),plastic(P.cream),1.187*x,-.284,1.187*z,.151,.151,.103).rotateY(a));
    }
  });
  const cushion=part(geo.cyl(1.047,1.11,.123,72),plastic(paint.sky));
  cushion.position.y=-.061;
  const shade=blob(.793);
  shade.position.y=.005;
  const stitching=cast('display-stitch',g=>{
    for(let j=0;j<48;j++){
      const a=tau*j/48;
      g.add(oval(P.cream,.94*Math.sin(a),.003,.94*Math.cos(a),.035,.006,.009,8).rotateY(a));
    }
  });
  base.add(belt,cushion,shade,stitching);
  return {base,cushion};
}
export function displayStand(room:T.Group, mat:T.Group, slots:T.Group) {
  const mount=joint(room);
  const seat=joint(mount);
  seat.matrixAutoUpdate=false;
  mount.visible=false;
  let join: ReturnType<typeof turntable> | undefined;
  let angle=0;
  let time=0;
  let shown: ToyCtl | undefined;
  let tint: Realm | undefined;
  function choose(toy:ToyCtl | undefined) {
    if(shown===toy)return;
    if(shown) {
      slots.add(shown.root);
      room.rotation.y=angle;
    }
    shown=toy;
    mat.visible=!toy;
    mount.visible=!!toy;
    if(!toy)return;
    if(!join){join=turntable();mount.add(join.base);}
    angle=room.rotation.y;
    seat.add(toy.root);
    time=0;
    mount.scale.setScalar(.001);
  }
  function tick(realm:Realm,building:boolean,off:boolean,busy:boolean,t:number,dt:number) {
    if(!shown || !join)return;
    if(tint!==realm){ tint=realm; join.cushion.material=plastic(paint[realm]); }
    // Its slot coordinates can keep changing during a hop. Cancel just
    // that transform, leaving its real arms, eyes and progress on display.
    shown.root.updateMatrix();
    seat.matrix.copy(shown.root.matrix).invert();
    seat.matrixWorldNeedsUpdate=true;
    time+=dt;
    const h=(building?.94:shown.height)+(off?.326:0)+(busy?.48:0);
    const turn=reducedMotion()?1:Math.min(1,time/.354);
    const pop=1-(1-turn)**3;
    const scale=Math.min(4.657,10.339/(h+.633));
    const spin=room.rotation.y-angle;
    // Face the child on arrival. Turning the plinth leaves the Mat where it was.
    mount.rotation.y=-angle-.31+(1-turn)*.563;
    mount.position.y=2.37-(h*.5-.299)*scale-.68*(1-pop);
    mount.scale.setScalar(scale*(.744+.256*pop));
    join.base.rotation.y=Math.sin(t*.4)*.056-spin*.07;
  }
  return {mount,choose,tick};
}
