import type * as T from 'three';
import { world } from '../world/world';

/** Project in front of the glass, preserving the apparent size of each tool
 * and the point touching the screen, even on the curved lip of the drum. */
export function inFront(o:T.Object3D,x:number,y:number,z=5.38){
  const eye=world.camera.position, s=1-z/eye.z;
  o.position.set(x*s,eye.y+(y-eye.y)*s,z);
  o.scale.setScalar(s);
  return s;
}
