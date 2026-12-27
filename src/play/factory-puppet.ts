import * as T from 'three';
import { reducedMotion } from '../world/kit';
import { small } from '../world/small';
import type { Puppet } from './build-stage';
import { feet, head, middle, seats, voices, type Pose } from './factory-parts';

// Reuse the three working joints, at the same level of detail as the little
// windows on the press. No unused animals or machinery come to the theatre.
export function puppet(choice:number[]): Puppet {
  const root=new T.Group();
  root.name='animal-puppet';
  const parts=[head,middle,feet].map((build,i)=>{
    const piece=build(choice[i]);
    piece.root.name='puppet-'+['head','body','feet'][i]+'-'+choice[i];
    piece.root.position.set(0,seats[i],i===2?.093:0);
    piece.root.traverse(o=>{ if(o instanceof T.Mesh)o.geometry=small(o.geometry); });
    root.add(piece.root);
    return piece;
  });
  const pose:Pose={t:0,step:0,drive:0,blink:0,gazeX:0,gazeY:0,talk:0};
  let age=2;
  return {
    root,height:5.51,typeId:0,voice:voices[choice[0]],
    squash(){age=0;},
    tick(t,dt) {
      const still=reducedMotion();
      age=Math.min(1,age+dt);
      const pulse=age<1?Math.sin(Math.PI*age):0;
      pose.t=still?0:t;
      pose.step=still?.92:age*Math.PI*4;
      pose.drive=still?0:pulse;
      pose.gazeX=still?0:Math.sin(t*1.65)*.51;
      pose.blink=still?0:Math.sin(Math.PI*Math.min(1,((t+.285)%3.897)/.152));
      pose.talk=still?Number(age<.54):pulse*(.68+.32*Math.sin(age*28));
      const stride=Math.sin(pose.step)*pose.drive;
      parts[0].root.rotation.set(-.13*pose.talk,.17*pose.gazeX,.085*stride+.044*Math.sin(pose.t*2));
      parts[1].root.rotation.z=.06*stride;
      for(const piece of parts)piece.pose(pose);
    },
    dispose(){ /* The stage owns these meshes. */ },
  };
}
