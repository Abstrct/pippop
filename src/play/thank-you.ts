import type { Group } from 'three';
import { P, heartGeo, part, plastic } from '../world/kit';
import { detail } from './network-finish';
import { face, orb, ring } from './network-kit';

// The very same smile and gold bow on Bear’s present and on the quilt.
export function thankYou(heart: Group) {
  detail(heart,'bear-heart',b=>{
    b.add(part(heartGeo(),plastic(P.red),0,0,0,1.18));
    b.add(part(heartGeo(),plastic(0xff6085),0,0,.087,.951));
    for(const d of [-1,1]){
      const loop=ring(b,P.sun,d*.211,.623,0,.172,.061);
      loop.scale.set(1.34,.727,2.02);loop.rotation.z=d*.538;
    }
    orb(b,P.sun,0,.536,.04,.131);
    orb(b,P.cream,-.32,.343,.22,.11,.043,.044).rotateZ(.481);
  });
  face(heart,-.034,.227,.44);
}
