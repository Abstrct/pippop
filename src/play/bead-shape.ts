import type * as T from 'three';
import { P } from '../world/kit';
import { ring, orb } from './network-kit';
import { detail, turned } from './network-finish';
import { beadColours as colors } from './memory';

const {sin,cos,PI,hypot}=Math;
const petals=[0,6,0,4,0,5];

// Turn each bead around its bore. The interior is bare wood. A few have
// fluted sides, like the petal shapes in a box of wooden lacing beads.
export function bead(parent:T.Group,i:number) {
  return detail(parent,'lacing-bead'+i,g=>{
    const radius=i===4?.561:.546;
    const wood=turned(colors[i],[
      [.171,-.317],[.207,-.39],[.269,-.418],[.378,-.396],[.477,-.313],
      [radius,-.174],[radius+.016,0],[radius,.174],[.477,.313],
      [.378,.396],[.269,.418],[.207,.39],[.171,.317],[.171,-.317],
    ],36);
    if(i%2) {
      const p=wood.geometry.getAttribute('position');
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),z=p.getZ(j);
        const f=1+.118*Math.min(1,Math.max(0,(hypot(x,z)-.22)*4))*cos(petals[i]*Math.atan2(x,z));
        p.setX(j,x*f); p.setZ(j,z*f);
      }
      wood.geometry.computeVertexNormals();
    }
    g.add(wood);
    g.add(turned(0xffcc82,[[.212,.401],[.151,.338],[.151,-.338],[.212,-.401]],24));
    for(const d of [-1,1])ring(g,P.cream,0,d*.411,0,.212,.024).rotation.x=PI/2;
    for(let j=0;j<12;j++){
      const a=j*(2*PI)/12;
      if(j%2===0)orb(g,P.cream,.352*sin(a),.397,.352*cos(a),.044,.024,.043);
      const r=radius+.013+(i%2?.063*cos(petals[i]*a):0);
      orb(g,i===2?0xff782b:P.cream,r*sin(a),0,r*cos(a),.056,.086,.056);
    }
  });
}
