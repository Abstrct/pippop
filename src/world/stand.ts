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
  // A pair of glossy exclamation marks answers a pat even with the
  // sound off. Their separate pivot keeps them facing the child.
  const cheers=cast('display-cheers',g=>{
    for(const s of [-1,1]) for(let i=-1;i<=1;i++) {
      const a=i*.74;
      const x=s*(.29+.51*Math.cos(a)),y=.54*Math.sin(a);
      const r=i===0?.201:.15;
      g.add(oval(P.white,x,y,0,r+.032,.082,.038,12).rotateZ(s*a),
        oval(i===0?0xff5472:P.sun,x,y,.036,r,.055,.039,12).rotateZ(s*a));
    }
  });
  cheers.castShadow=cheers.receiveShadow=cheers.visible=false;
  return {base,cushion,cheers};
}
export function displayStand(room:T.Group, mat:T.Group, slots:T.Group) {
  const mount=joint(room);
  const seat=joint(mount);
  seat.matrixAutoUpdate=false;
  mount.visible=false;
  let join: ReturnType<typeof turntable> | undefined;
  let angle=0;
  let time=0, answer=1, side=1;
  function pat() {
    answer=0;
    side=-side;
  }
  let shown: ToyCtl | undefined;
  let tint: number | undefined;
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
    if(!join){join=turntable();mount.add(join.base,join.cheers);}
    angle=room.rotation.y;
    seat.add(toy.root);
    time=0; answer=1;
    mount.scale.setScalar(.001);
  }
  function tick(realm:Realm,building:boolean,off:boolean,busy:boolean,t:number,dt:number) {
    if(!shown || !join)return;
    answer=Math.min(1,answer+dt*1.45);
    const color=answer<.22 ? P.sun : paint[realm];
    if (tint!==color) { tint=color; join.cushion.material=plastic(color); }
    // A squeeze, followed by a jump that settles back onto the cushion.
    // Keep the toy's own animation, sleep pose and progress independent.
    const still=reducedMotion();
    const k=still || building || off ? 0 : Math.sin(Math.PI*answer)**2;
    const lift=realm==='moon' || realm==='sky' ? .317 : realm==='tub' ? .109 : .196;
    shown.body.position.y+=k*lift;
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
    mount.rotation.y=-angle-.31+(1-turn)*.563+side*k*(realm==='tub'?.86:.452);
    mount.position.y=2.37-(h*.5-.299)*scale-.68*(1-pop);
    mount.scale.setScalar(scale*(.744+.256*pop));
    join.base.rotation.y=Math.sin(t*.4)*.056-spin*.07;
    join.cheers.visible=answer<.806 && !off;
    if (join.cheers.visible) {
      join.cheers.position.y=h*.54+lift*k;
      join.cheers.rotation.y=-room.rotation.y-mount.rotation.y;
      join.cheers.scale.setScalar(still ? 1.076 : .95+.269*Math.sin(answer*3.84));
      join.cheers.scale.y*=still ? 1 : Math.min(1,(.806-answer)*6);
    }
  }
  return {mount,choose,tick,pat};
}
