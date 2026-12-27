import * as T from 'three';
import { confetti, part, plastic, reducedMotion } from './kit';
import { cast, cord, oval, sides } from './craft';
import type { ToyCtl } from './toys';

const clamp = (v:number) => Math.min(1,Math.max(0,v));
const bump = (t:number) => Math.sin(Math.PI*clamp(t)) ** 2;

/** The rounded silhouette, icing highlights and cheek spacing from star.svg.
 * The entire button is a single mould, including the little eye glints. */
export function starClasp() {
  const star=cast('parcel-star',g=>{
    const outline=new T.Shape();
    outline.moveTo(66,15);
    outline.quadraticCurveTo(72,5,80,5).quadraticCurveTo(88,5,94,15).lineTo(110,43).lineTo(141,49);
    outline.bezierCurveTo(155,52,160,65,149,77).lineTo(127,100).lineTo(130,131);
    outline.bezierCurveTo(132,145,120,153,107,147).lineTo(80,134).lineTo(53,147);
    outline.bezierCurveTo(40,153,28,145,30,131).lineTo(33,100).lineTo(11,77);
    outline.bezierCurveTo(0,65,5,52,19,49).lineTo(50,43).closePath();
    const shape=new T.ExtrudeGeometry(outline,{curveSegments:7,depth:17,bevelSize:4,bevelThickness:4,bevelSegments:3});
    shape.translate(-80,-80,-8.5).rotateX(Math.PI).scale(.0066,.0066,.007);
    const pos=shape.attributes.position, normal=shape.attributes.normal, v=new T.Vector3();
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i);
      pos.setZ(i,pos.getZ(i)-(x*x+y*y)*.09);
      // Keep the enamel continuous across the wide front triangles.
      v.fromBufferAttribute(normal,i);
      v.x+=.18*x*v.z; v.y+=.18*y*v.z; v.normalize();
      normal.setXYZ(i,v.x,v.y,v.z);
    }
    g.add(part(shape,plastic(0xffd414)));
    for(const s of sides) {
      g.add(oval(0x352552,s*.174,.019,.084,.052,.073,.024),
        oval(0xff665b,s*.247,-.085,.078,.062,.038,.016),
        oval(0xffffff,s*.174-.015,.049,.105,.018,.018,.008,10));
    }
    g.add(cord(0x45204a,.018,[[-.079,-.057,.09],[-.048,-.103,.09],[0,-.118,.09],[.048,-.103,.09],[.079,-.057,.09]],12),
      cord(0xfffce1,.021,[[-.132,.25,.077],[-.074,.348,.072],[-.029,.406,.065],[0,.415,.064]],9),
      oval(0xfffce1,-.156,.186,.08,.021,.021,.015,8));
  });
  star.name='parcel-star';
  return star;
}

/** The real 3D latch begins where the squashable loading star left off.
 * The screen is already playable throughout its short flight. */
export function catchStar(badge:T.Object3D) {
  const image = document.querySelector<HTMLImageElement>('#boot:not(.gone) .boot-buddy img');
  if (!image || reducedMotion()) return;
  const r = image.getBoundingClientRect();
  if (r.width < 1) return;
  const end = badge.position.clone(), start = new T.Vector3();
  const parent = badge.parent!;
  let scale = 1, age = -1;
  return {
    fit(camera:T.PerspectiveCamera) {
      // A plane just ahead of the parcel keeps the star clear of the bow.
      const latch = parent.localToWorld(start.copy(end));
      const distance = -latch.applyMatrix4(camera.matrixWorldInverse).z * .72;
      const z = start.set(0,0,-distance).applyMatrix4(camera.projectionMatrix).z;
      start.set((r.left+r.right)/innerWidth-1, 1-(r.top+r.bottom)/innerHeight,z).unproject(camera);
      parent.worldToLocal(start);
      scale = Math.min(4, .91*r.width*2*distance/(innerWidth*camera.projectionMatrix.elements[0]));
      badge.position.copy(start);
      badge.scale.setScalar(scale);
      badge.rotation.y = .23;
      age = 0;
      image.style.visibility = 'hidden';
    },
    step(dt:number) {
      if (age<0) return;
      age += dt;
      const p = reducedMotion() ? 1 : clamp(age/.54);
      const t = p*p*(3-2*p);
      badge.position.lerpVectors(start,end,t);
      badge.position.y += bump(p)*1.05;
      badge.position.x += .32*Math.sin(Math.PI*p);
      badge.rotation.set(-.25*bump(p), .23*(1-t)+.58*Math.sin(Math.PI*2*t), (t-1)*Math.PI*2);
      const k = 1 + (scale-1)*(1-t);
      const squash = reducedMotion() ? 0 : bump((age-.49)/.15) - .38*bump((age-.64)/.16);
      badge.scale.set(k*(1+.24*squash), k*(1-.32*squash),k);
      if (age>=.8 || reducedMotion()) {
        badge.position.copy(end);
        badge.rotation.set(0,0,0);
        badge.scale.setScalar(1);
        age=-1;
      }
    },
  };
}

/** The two animals notice each other's antics, glance at the lid just
 * before it moves, then hop at slightly different times. */
export function parcelFriends(bear:ToyCtl, duck:ToyCtl, box:T.Group, hinge:T.Group) {
  const head = bear.bear!.head;
  let next = 9.4, clock = 0, duckHop = 10, bearHop = 10, notice = 0, target = 0;
  let sneeze = 10, reply = 0;
  function look(id:string|null) {
    if (!id) return;
    target = id==='left'||id==='bear'||id==='key0' ? -1 : id==='right'||id==='duck'||id==='key2' ? 1 : 0;
    notice = 1;
  }
  function greet(id:string|null) {
    look(id);
    if (reducedMotion()) return;
    if (id==='bear' || id==='duck') {
      duckHop=id==='bear'?-.29:0;
      bearHop=id==='duck'?-.31:0;
      reply=1;
    } else if (id==='box'||id==='guest'||id==='drum'||id==='left'||id==='right') {
      bearHop = -.14; duckHop = -.22; reply=.53;
    }
  }
  function tick(dt:number, closed:boolean, opened:boolean) {
    const still = reducedMotion();
    clock+=dt;
    if (still || !closed) {
      sneeze=10;
      next=clock+9;
    } else if (clock>=next) {
      sneeze=0;
      next=clock+17+4*Math.sin(clock);
    }
    const last=sneeze;
    sneeze+=dt;
    const inhale = bump(sneeze/.59)+.72*bump((sneeze-.6)/.37);
    const tuck = bump((sneeze-.99)/.235);
    const pop = bump((sneeze-1.14)/.32);
    if (closed && !opened) {
      box.scale.set(1-.043*inhale+.12*tuck-.067*pop,1+.046*inhale-.19*tuck+.12*pop,1+.06*tuck);
      hinge.rotation.x = -.12*inhale-.51*pop;
      box.position.y += .32*pop;
    } else if (!opened) box.scale.setScalar(1);
    if (last<1.17 && sneeze>=1.17) {
      confetti(box,new T.Vector3(0,2.07,1.12),{n:13,power:2.2,stars:true});
      greet('box');
    }
    if (opened) return;
    notice=Math.max(0,notice-dt*.58);
    bearHop+=dt; duckHop+=dt;
    const b = still ? 0 : bump(bearHop/.51)*reply;
    const d = still ? 0 : bump(duckHop/.42)*reply;
    bear.root.position.y=.04+.33*b;
    duck.root.position.y=.04+.47*d;
    const glance=still ? 0 : Math.max(notice,inhale,pop);
    head.rotation.y+=glance*(target*.44+.18);
    head.rotation.x-=.26*inhale+.19*b;
    duck.root.rotation.y=-.53+glance*(target*.57-.14);
    duck.root.rotation.z=-.24*d;
    bear.bear!.crown.rotation.z += .26*b*Math.sin(14*bearHop);
    bear.bear!.left.rotation.z = -.6-b;
  }
  return { tick, look, greet };
}
