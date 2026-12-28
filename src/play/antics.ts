import type * as T from 'three';
import type { Activity, Touch } from './types';
import { mischief } from './mischief';
import { thread, type Fingers } from './thread';
import { pocket } from './pocket';

export function antics(id:number,root:T.Group,layer:T.Group,head:HTMLElement,
    camera:T.PerspectiveCamera,activity:Activity,wake:()=>void,invite:()=>void,fromTrain:boolean) {
  const patch=pocket(id,root,layer,head,camera,activity,wake,invite,fromTrain);
  const rainbow=thread(id,layer);
  const duck=mischief(id,layer,camera,activity.lendCrown);
  return {
    patch,duck,
    tick(dt:number,quiet:boolean,fingers:Fingers) {
      rainbow?.tick(dt,fingers);
      patch.tick(dt);
      duck?.tick(dt,quiet && !patch.busy);
    },
    down(p:Touch) { return duck?.catch(p) || patch.lap(p); },
    cancel() { patch.cancel();rainbow?.clear(); },
    dispose() { patch.dispose();duck?.dispose(); },
  };
}
