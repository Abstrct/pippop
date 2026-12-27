/** Each side of the Bonk rug has its own four-step display. The lip of
 * each step is low enough to leave the feet on the next one visible. */
import * as T from 'three';
import type { Realm } from '../lore';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { band, cast, oval, sides } from './craft';
import { geo, part, plastic, starGeo } from './kit';

export const ROW: Record<Realm, { y: number; z: number }> = {
  tub: { y:.22, z:4.48 }, grass: { y:1.6, z:1.56 },
  sky: { y:3.47, z:-.593 }, moon: { y:5.35, z:-2.681 },
};

// A bevel is only a few pixels wide at arena scale.
function block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,r:number) {
  return part(new RoundedBoxGeometry(w,h,d,1,r),plastic(c),x,y,z);
}

export function steps() {
  const pair = new T.Group();
  for (const side of sides) {
    const step = cast('rug-steps'+side, g=>{
      // Two dowels down the back. Both sets of pegs carry the team colour.
      const paint=side<0?0x0179db:0xe3154f, rim=side<0?0x53d3f6:0xff91ae;
      for (const dx of sides) {
        const x=2.52*dx;
        g.add(part(geo.cyl(.131,.164,5.13,16),plastic(paint),x,2.63,-2.4),
          part(geo.cyl(.156,.196,1.44,16),plastic(paint),x,.73,2),
          oval(rim,x,.18,-2.4,.37,.22,.37,12));
        for (const y of [.41,2.99,4.92]) {
          const brass=band(0xffb129,y,.161,.054,12);
          brass.position.set(x,y,-2.4);
          g.add(brass);
        }
      }

      // Enamel bath, life-ring stripes and a pair of ripples.
      g.add(block(0x055ab2,0,.111,ROW.tub.z,6.932,.19,2.228,.081),
        block(0xfff9ea,0,.189,ROW.tub.z,6.92,.101,2.231,.051),
        block(0x17c7ee,0,.218,ROW.tub.z,6.722,.067,2.05,.03));
      for (const dx of sides) {
        g.add(block(paint,dx*2.281,.188,ROW.tub.z+1.086,.327,.119,.11,.041));
        for (let j=0;j<3;j++) {
          g.add(oval(0xadf8ff,dx*(1.22+j*.391),.259,ROW.tub.z+.777,.139,.014,.046,8));
        }
      }

      // A garden shelf with daisy studs on the apron.
      const lawn=ROW.grass;
      g.add(block(0x078258,0,lawn.y-.24,lawn.z,7.472,.383,2.426,.173),
        block(0x7ecb23,0,lawn.y-.089,lawn.z,7.5,.192,2.511,.091));
      for(let i=-5;i<=5;i++){
        g.add(oval(i%2?0x9fdd06:0xffec53,i*.61,lawn.y-.272,lawn.z+1.208,.061,.061,.053,8));
      }

      // Soft scalloped clouds and a star-studded night ledge.
      const clouds=ROW.sky;
      g.add(block(0xceeeff,0,clouds.y-.167,clouds.z,7.472,.316,1.865,.144));
      for(let i=-6;i<=6;i++) {
        g.add(oval(i%2?0xe9fbff:0xffffff,i*.56,clouds.y-.154,clouds.z+.643,.463,i%2?.195:.248,.5,11));
      }
      const night=ROW.moon;
      g.add(block(0x613db4,0,night.y-.208,night.z,7.443,.361,1.954,.149),
        block(0x9f6ae6,0,night.y-.066,night.z,7.55,.131,2.022,.059));
      for(let i=-5;i<=5;i++) {
        if(i%2)g.add(oval(0xfff4cf,i*.605,night.y-.24,night.z+.971,.049,.049,.045,8));
        else g.add(part(starGeo(),plastic(0xffce25),i*.605,night.y-.246,night.z+.984,.304,.304,.117));
      }
    });
    step.position.x=side*4.217;
    step.castShadow=false;
    pair.add(step);
  }
  return pair;
}
