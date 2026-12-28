/* Moving parts of the music toys. Pick the chunky, child-sized control once,
 * instead of testing every seam and thread on every pointer. */
import * as T from 'three';
import { cast, turned } from '../world/craft';
import { P, geo, plastic, part, reducedMotion } from '../world/kit';
import { at, box, disc, orb, ring } from './network-kit';
import { detail } from './network-finish';
import { mark, type Scene } from './land-kit';

export function castShadows(s:Scene){
  // Feet, muzzles and little moving handles catch the key light. Keep
  // shadow passes on the large silhouettes that fall across the players.
  const size=new T.Vector3();
  for(const {body} of s.toys)body.traverse(o=>{
    if(!o.castShadow||!(o instanceof T.Mesh))return;
    const shape:T.BufferGeometry=o.geometry;
    if(!shape.boundingBox)shape.computeBoundingBox();
    shape.boundingBox!.getSize(size).multiply(o.scale);
    if(size.x*size.y*size.z<.1)o.castShadow=false;
  });
}

export function controls() {
  const hit = new T.MeshBasicMaterial({ visible: false });
  const parts: T.Mesh[] = [];
  return {
    add(parent:T.Object3D,key:string,x:number,y:number,z:number,w:number,h:number,d:number,shape:T.BufferGeometry=geo.ball(10)) {
      const volume = new T.Mesh(shape,hit);
      volume.position.set(x,y,z); volume.scale.set(w,h,d);
      volume.userData.pick=key;
      parent.add(volume); parts.push(volume);
      return volume;
    },
    targets:()=>parts,
  };
}

/** One lacquered piece in a range of colours. The tail wraps over the stem. */
export function note(parent:T.Object3D,x:number,y:number,c:number) {
  const mesh=cast('band-note',g=>{
    orb(g,c,-.124,0,0,.243,.166,.134).rotation.z=.36;
    g.add(part(geo.cyl(.059,.059,.728,10),plastic(c),.048,.36));
    orb(g,c,.177,.674,0,.219,.114,.094).rotation.z=-.48;
  });
  mesh.material=plastic(c,{rough:.21});
  mesh.position.set(x,y,.3); mesh.castShadow=false;
  parent.add(mesh);
  return mesh;
}

/** Two detents. The visible picture shows what a tap will do next. */
export function slider(parent:T.Object3D,hits:ReturnType<typeof controls>,animals=false) {
  const track=animals?at(parent,0,.799,2.29,'switch'):at(parent,0,5.51,-1.66,'switch');
  const gap=animals?.96:.838;
  detail(track,'band-switch-'+animals,p=>{
    // One rolled outline per layer gives the track a continuous radius
    // even where the moulding is much thinner than the end caps.
    function casing(color:number,r:number,z:number,thickness:number,y=0) {
      const outline=new T.Shape();
      outline.absarc(gap,0,r,-Math.PI/2,Math.PI/2,false);
      outline.absarc(-gap,0,r,Math.PI/2,Math.PI*1.5,false);
      outline.closePath();
      const bevel=Math.min(.052,thickness*.25);
      const layer=new T.ExtrudeGeometry(outline,{curveSegments:12,depth:thickness,
        bevelThickness:bevel,bevelSize:bevel,bevelSegments:3});
      p.add(part(layer,plastic(color),0,y,z-thickness));
    }
    casing(0x0954be,.672,.164,.577,-.075);
    casing(P.cream,.637,.308,.544);
    casing(0x5a7fc4,.582,.41,.112,-.032);
    casing(P.ink,.535,.479,.081);
    if(animals){
      box(p,0x165194,0,-.61,0,3.461,.373,1.046,.185);
      // A tiny cat on the button, echoed by the portrait above the bear.
      const cat=at(p,gap,0,.52);
      for(const d of [-1,1]){
        cat.add(part(geo.cone(.149,.316,12),plastic(0xffb648),d*.205,.22).rotateZ(-d*.26));
        orb(cat,P.ink,d*.146,.04,.178,.045,.062,.033);
      }
      orb(cat,0xffb648,0,-.029,0,.376,.317,.183);
      orb(cat,0xe81b5d,0,-.04,.178,.063,.04,.027);
      cat.add(part(geo.smile(),plastic(P.ink),0,-.077,.185,.076).rotateZ(Math.PI));
    } else for(const d of [-1,1])box(p,P.white,-gap+d*.159,.015,.514,.158,.574,.103,.05);
    for(let i=-1;i<=1;i++)orb(p,0x9cc8fa,0,i*.203,.517,.044);
  });
  const sign=note(track,animals?-gap:gap,-.237,P.white);
  sign.scale.setScalar(.77);sign.position.z=.549;
  const knob=at(track,-gap,0,.548);
  const off=animals?P.sun:P.red, on=animals?P.pink:0x22c86a;
  const button=turned(off,[[0,-.096],[.44,-.096],[.503,-.047],[.521,.071],[.504,.14],
    [.423,.208],[.306,.245],[0,.265]],40).rotateX(Math.PI/2);
  knob.add(button);
  detail(knob,'band-knob',p=>{
    disc(p,0x08194a,0,-.065,-.085,.527,.065).rotation.x=Math.PI/2;
    ring(p,0xffe581,0,0,.132,.483,.028);
    for(let i=0;i<7;i++){
      const a=i*Math.PI/3;
      orb(p,0xfff0b9,i?.214*Math.sin(a):0,i?.214*Math.cos(a):0,i?.249:.265,.051,.051,.032);
    }
  });
  hits.add(track,'switch',0,0,.28,gap+1,.806,.708);
  let velocity=0;
  return {
    hint:()=>mark(knob,0,0,.283),
    tick(active:boolean,dt:number) {
      const x=active?gap:-gap;
      if(reducedMotion()){knob.position.x=x;velocity=0;}
      // Solve a damped spring in small steps so the fast switch cannot
      // overshoot the housing even on long frames.
      if(Math.abs(x-knob.position.x)+Math.abs(velocity)<.001){knob.position.x=x;velocity=0;}
      else for(let time=dt;time>0;time-=.01){
        const h=Math.min(.01,time);
        velocity+=(665*(x-knob.position.x)-37*velocity)*h;
        knob.position.x+=velocity*h;
      }
      button.material=plastic(active?on:off,{rough:.22});
      knob.position.z=.586-.033*Math.min(1,Math.abs(velocity)/15);
    },
  };
}
