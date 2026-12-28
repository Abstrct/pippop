import type * as T from 'three';
import { P } from '../world/kit';
import { type Scene, studs, TAU } from './land-kit';
import { at, disc, ring, orb, star } from './network-kit';

const {sin,cos,PI}=Math;

export function buzzer(s: Scene, p:T.Group, key:string) {
  const g=at(p,0,0,0,key);
  disc(g,0x152158,0,.075,0,.674,.14,.64);
  ring(g,0x1677cf,0,.094,0,.658,.039).rotation.x=PI/2;
  ring(g,P.sun,0,.164,0,.605,.061).rotation.x=PI/2;
  ring(g,P.cream,0,.184,0,.541,.072).rotation.x=PI/2;
  disc(g,P.ink,0,.177,0,.53,.094);
  studs(s,g,P.cream,24,i=>[.667*sin(i*TAU/24),.058,.667*cos(i*TAU/24),.018]);
  const cap=at(g,0,.18);
  disc(cap,0xc81738,0,.121,0,.45,.25);
  ring(cap,0xff3654,0,.224,0,.437,.037).rotation.x=PI/2;
  orb(cap,P.red,0,.248,0,.456,.165,.456);
  const mark=star(cap,0,.407,0,.319,P.white);
  mark.scale.z=.045;
  mark.rotation.x=-PI/2;
  return cap;
}
