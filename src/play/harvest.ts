/* The same smiling crop grows in the garden and sits atop a sundae.
 * Assemble it in the parent's cast, including the tiny eyes and cheeks. */
import type * as T from 'three';
import { geo, part, plastic, P } from '../world/kit';
import { cast, cord, oval, sides, turned } from '../world/craft';

const ink = 0x34203a, cream = 0xfff9df;
const { PI } = Math;

export function smile(g: T.Object3D, r: number, y: number, z: number) {
  for (const s of sides) {
    g.add(oval(ink,s*.419*r,y,z,.117*r,.159*r,.076*r,14),
      oval(P.white,(s*.419-.036)*r,y+.05*r,z+.07*r,.037*r,.044*r,.018*r,8),
      oval(0xff8173,s*.66*r,y-.17*r,z-.061*r,.139*r,.078*r,.051*r,12));
  }
  g.add(part(geo.smile(),plastic(ink),0,y-.082*r,z+.035*r,.207*r,.171*r,.196*r).rotateZ(PI));
}

export function pocketCrop(root:T.Group, kind:number) {
  const crop=cast('pocket-crop-'+kind,g=>{
    cropShape(g,kind);
    for (const side of [-1,0,1]) {
      g.add(oval(side===0?0x77d524:0x14bc56,side*.192,.728,.034,.112,.342,.097).rotateZ(-.696*side));
    }
  });
  crop.scale.setScalar(.68);
  root.add(crop);
}

export function cropShape(g: T.Group, kind: number) {
  if (!kind) {
    g.add(turned(0xff7314, [[0,-.765],[.109,-.693],[.255,-.295],[.447,.154],[.451,.374],[.347,.532],[.214,.566],[0,.555]],28),
      oval(0xffa936,0,.413,.215,.261,.079,.147));
    for (const s of sides) for (let i=0;i<2;i++) {
      g.add(oval(0xe54911,s*(.235-.093*i),-.136-.244*i,.18-.084*i,.113,.025,.042,10).rotateY(s*.54));
    }
    smile(g,.429,.192,.435);
  } else if (kind===1) {
    g.add(oval(0xe71862,0,.057,0,.599,.553,.588,24),
      oval(0xff507f,-.116,.324,.293,.318,.176,.18),
      cord(0xffddcd,.065,[[0,-.391,0],[-.054,-.523,0],[.016,-.651,0],[.129,-.706,0]],11));
    smile(g,.571,.117,.554);
  } else {
    g.add(turned(cream,[[0,-.682],[.097,-.614],[.248,-.416],[.449,-.251],[.544,-.095],[.53,.133],[.311,.31],[0,.367]],28),
      oval(0xaa55eb,0,.267,0,.556,.269,.536,22),
      cord(cream,.049,[[0,-.536,0],[.023,-.727,0],[-.074,-.775,0]],10));
    smile(g,.483,-.029,.557);
  }
}
