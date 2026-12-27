/* A little echo of Two Hands in the looser, free-play rooms. The ribbon
 * follows the first pair of real fingers without claiming either gesture.
 * One dynamic mesh, made only on the first chord. */
import * as T from 'three';
import { reducedMotion } from '../world/kit';
import type { Touch } from './types';

const segments=32;
const stripes=[0xff3461,0xffca27,0x39e5ab,0x308aff,0xbd6fff];
const {sin,PI}=Math;

function makeRibbon(layer:T.Group) {
  const geometry=new T.BufferGeometry();
  const colors:number[]=[], indices:number[]=[];
  const color=new T.Color();
  const vertex=()=>colors.push(color.r,color.g,color.b);
  for(const hex of stripes) {
    color.setHex(hex);
    for(let i=0;i<=segments;i++) {
      const k=colors.length/3;
      vertex();vertex();
      if (i<segments) indices.push(k,k+2,k+1,k+1,k+2,k+3);
    }
  }
  // Two highlights in the same buffer as the five stripes.
  color.setHex(0xfffdeb);
  for(let j=0;j<2;j++) {
    const k=colors.length/3;
    vertex();
    for(let i=0;i<8;i++) {
      vertex();
      indices.push(k,k+1+i,k+1+(i+1)%8);
    }
  }
  const position=new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',position);
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,depthTest:false,depthWrite:false,transparent:true,opacity:.92,
  }));
  mesh.material.forceSinglePass=true;
  mesh.name='finger-rainbow';mesh.frustumCulled=false;mesh.renderOrder=200;
  layer.add(mesh);
  return {position,mesh};
}

export type Fingers = ReadonlyMap<number,{point:Touch;guest:boolean}>;
export function thread(id:number,layer:T.Group) {
  if (![5,7,9,10,12,13,16,17,18,20,21,23,24,31,32,34,36,37].includes(id)) return;
  let ribbon:ReturnType<typeof makeRibbon>|undefined, time=0, direction=1;
  function clear() { if (ribbon) ribbon.mesh.visible=false; time=0; }
  function tick(dt:number,fingers:Fingers) {
    if(fingers.size<2 || reducedMotion()) return clear();
    let a:Touch|undefined,b:Touch|undefined;
    for(const f of fingers.values()) {
      if(f.guest)continue;
      if(!a)a=f.point;
      else {b=f.point;break;}
    }
    if(!a || !b) return clear();
    const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy);
    if (d<.27) return clear();
    const {mesh,position}=ribbon??=makeRibbon(layer);
    if(!time)direction=dx<0?-1:1;
    time+=dt;mesh.visible=true;
    const nx=-direction*dy/d, ny=direction*dx/d;
    const arch=.156*Math.min(5,d)*Math.min(1,time*8)*(1+.12*sin(time*7));
    const width=.217*Math.min(1,d*.73);
    let n=0;
    for(let j=0;j<stripes.length;j++) {
      for(let i=0;i<=segments;i++) {
        const u=i/segments, w=sin(u*PI);
        const offset=w*arch+(j/stripes.length-.5)*width*(.43+w*.57);
        const x=a.x+dx*u+nx*offset, y=a.y+dy*u+ny*offset;
        const step=width*(.43+w*.57)/stripes.length;
        position.setXYZ(n++,x,y,0);
        position.setXYZ(n++,x+nx*step,y+ny*step,0);
      }
    }
    for(let j=0;j<2;j++) {
      const u=(time*.66+.5*j)%1, w=sin(u*PI);
      const x=a.x+dx*u+nx*w*arch, y=a.y+dy*u+ny*w*arch;
      position.setXYZ(n++,x,y,0);
      for(let i=0;i<8;i++) {
        const r=w*width*(i%2?.21:1);
        position.setXYZ(n++,x+r*Math.cos(i*PI/4),y+r*sin(i*PI/4),0);
      }
    }
    position.needsUpdate=true;
  }
  return {tick,clear};
}
