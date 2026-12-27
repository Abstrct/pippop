/** Seven individually pluckable beads on a spring, with a woven rainbow.
 * The cloth follows the spring centres even when the string folds over. */
import * as T from 'three';
import { cast, oval, block, sides, tau } from '../world/craft';
import { P, geo, part, plastic, heartGeo, starGeo, sharedMaterial } from '../world/kit';
import { clamp, group, mix, type Scene } from './land-kit';

const { sin, cos, PI, max, min, abs } = Math;
const stripes=[0xff134c,0xff8125,0xffdf24,0x10d999,0x1aa3ff,0x9545eb];
const beadColours=[0,0xff8011,0xffc613,0xff1756,0x01c48e,0x8532ed,0];
const high=1.24, edge=2.94;
export const depth=.91;

/** One indexed mesh for six rounded cords. The coloured cross sections are
 * fixed. Only the path and normals need updating when a handle moves. */
function silk(root:T.Group, points:T.Vector3[], overhead=false) {
  const along=36, around=7, stride=around*stripes.length;
  const pos=new T.BufferAttribute(new Float32Array(3*(along+1)*stride),3).setUsage(T.DynamicDrawUsage);
  const normal=pos.clone();
  const tint=pos.clone().setUsage(T.StaticDrawUsage);
  const faces:number[]=[];
  const cross=Array.from({length:around},(_,i)=>({x:cos(tau*i/around),z:sin(tau*i/around)}));
  for(let j=0;j<stripes.length;j++){
    const color=new T.Color(stripes[j]);
    for(let i=0;i<=along;i++)for(let k=0;k<around;k++){
      const a=i*stride+j*around+k,b=a+1-(k===around-1?around:0);
      tint.setXYZ(a,color.r,color.g,color.b);
      if(i)faces.push(a-stride,b-stride,b,b,a,a-stride);
    }
  }
  const shape=new T.BufferGeometry().setIndex(faces);
  shape.setAttribute('position',pos);
  shape.setAttribute('normal',normal);
  shape.setAttribute('color',tint);
  const coat=sharedMaterial('magic:cord',()=>new T.MeshPhysicalMaterial({
    vertexColors:true,roughness:.32,clearcoat:.36,clearcoatRoughness:.22,
  }));
  const ribbon=part(shape,coat);
  ribbon.name=overhead?'rainbow':'elastic';
  ribbon.frustumCulled=false;
  ribbon.castShadow=ribbon.receiveShadow=false;
  root.add(ribbon);
  const stars=Array.from({length:5},(_,i)=>{
    const sparkle=part(geo.ball(8),plastic(i%2?P.white:0xfff8bd,{glow:.51}));
    sparkle.castShadow=sparkle.receiveShadow=false;
    root.add(sparkle);
    return sparkle;
  });
  const curve=new T.CatmullRomCurve3(points,false,'catmullrom',.54);
  const samples=Array.from({length:along+1},()=>new T.Vector3());
  return function weave(t:number,k:number) {
    const width=overhead?.124*k:.052+.034*k;
    const radius=width*.603;
    for(let i=0;i<=along;i++)curve.getPoint(i/along,samples[i]);
    for(let i=0;i<=along;i++){
      const v=samples[i],a=samples[max(i-1,0)],b=samples[min(i+1,along)];
      const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy);
      const nx=n>.0001?-dy/n:0, ny=n>.0001?dx/n:1;
      for(let j=0;j<stripes.length;j++){
        const centre=(2.5-j)*width;
        for(let l=0;l<around;l++){
          const index=i*stride+j*around+l;
          const p=cross[l];
          const y=centre+radius*p.x;
          pos.setXYZ(index,v.x+y*nx,v.y+y*ny,v.z-.04+radius*p.z);
          normal.setXYZ(index,nx*p.x,ny*p.x,p.z);
        }
      }
    }
    pos.needsUpdate=normal.needsUpdate=true;
    stars.forEach((spark,i)=>{
      const u=(i*.2+t*.31)%1;
      const r=(overhead?.138:.067)*k*sin(u*PI)*(.58+.42*cos(t*9+i));
      spark.visible=r>.012;
      if(!spark.visible)return;
      curve.getPoint(u,spark.position);
      spark.position.z+=.103;
      spark.position.y+=cos(i*2.44)*.19*k;
      spark.scale.set(r*.64,r*1.43,r*.6);
      spark.rotation.z=t*2+i;
    });
  };
}

/** Three dimensional arc. The tips stay under the fingertips while the
 * middle curls up and behind the animals, leaving their faces clear. */
export function rainbow(root:T.Group) {
  const sky=group(root);
  sky.name='two-hands';
  const path=Array.from({length:19},()=>new T.Vector3());
  const draw=silk(sky,path,true);
  const caps=sides.map(()=>{
    const tip=part(starGeo(),plastic(0xffdd2a,{glow:.47}));
    tip.castShadow=tip.receiveShadow=tip.visible=false;
    sky.add(tip);return tip;
  });
  let strength=0;
  const start=new T.Vector3(),end=start.clone();
  sky.visible=false;
  return function arc(t:number,dt:number,still:boolean,a?:T.Vector3,b?:T.Vector3) {
    const pair=a && b && a.distanceTo(b)>.67;
    strength=mix(strength,+!!pair,still?1:1-Math.exp(-dt*(pair?15:7)));
    sky.visible=strength>.056;
    if(!sky.visible)return;
    if(a&&b&&pair) {
      start.copy(a.x<b.x?a:b);
      end.copy(a.x<b.x?b:a);
    }
    const span=Math.hypot(end.x-start.x,end.y-start.y);
    const rise=max(.08,min(3.063,span*.58,4.567-(start.y+end.y)*.5))*strength;
    path.forEach((p,i)=>{
      const u=i*PI/(path.length-1);
      const bend=sin(u);
      p.lerpVectors(start,end,.5-.5*cos(u));
      p.y+=rise*bend;
      p.z-=min(2.61,span*.723)*bend;
      // High, narrow arcs sweep behind the pair to leave the hug visible.
      if(p.y>1.652 && abs(p.x)<2.08){
        p.z-=min(2.63,max(0,p.y-1.652)*2.41)*clamp((2.08-abs(p.x))*1.92,0,1);
      }
    });
    caps.forEach((cap,i)=>{
      cap.position.copy(i?path[path.length-1]:path[0]);
      cap.scale.setScalar(strength*(.673+.046*sin(t*9)));
      cap.visible=true;
      cap.rotation.z=.334*sin(t*7+i);
    });
    draw(t*1.786,strength);
  };
}

/** A single soft, pleated jumping mat stretched to the rainbow string.
 * The leading edge follows each bead, including under the feet. */
function trampoline(g:T.Group, points:T.Vector3[]) {
  const rows=6, cols=42;
  const n=(rows+1)*(cols+1);
  const pos=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
  const tint=pos.clone().setUsage(T.StaticDrawUsage);
  const faces:number[]=[];
  const blue=new T.Color(0x186de2),mint=new T.Color(0x16c5df),trim=new T.Color(0x1145ca);
  for(let i=0;i<=cols;i++){
    for(let j=0;j<=rows;j++) {
      const v=i*(rows+1)+j;
      const c=j===0 || j===rows?trim:i%6<3?blue:mint;
      tint.setXYZ(v,c.r,c.g,c.b);
      if(i&&j)faces.push(v-rows-2,v-1,v,v-rows-2,v,v-rows-1);
    }
  }
  const cloth=new T.BufferGeometry().setIndex(faces);
  cloth.setAttribute('position',pos);
  cloth.setAttribute('color',tint);
  const fabric=sharedMaterial('magic:canvas',()=>new T.MeshStandardMaterial({
    vertexColors:true,roughness:.74,side:T.DoubleSide,
  }));
  const net=part(cloth,fabric);
  net.name='trampoline';
  net.frustumCulled=net.castShadow=false;
  g.add(net);
  const path=new T.CatmullRomCurve3(points,false,'catmullrom',.54);
  const point=new T.Vector3();
  return ()=>{
    for(let i=0;i<=cols;i++){
      const t=i/cols;
      path.getPoint(t,point);
      const length=sin(PI*t)**.41;
      for(let j=0;j<=rows;j++) {
        const v=j/rows;
        const dip=sin(PI*v)*length;
        pos.setXYZ(i*(rows+1)+j,point.x,point.y+.102*v-.114*dip,point.z-.069-2.315*length*v);
      }
    }
    pos.needsUpdate=true;
    cloth.computeVertexNormals();
  };
}

function smiling(g:T.Group) {
  for(const side of sides){
    g.add(oval(0x391440,side*.155,.04,.23,.048,.066,.028,12),
      oval(P.white,side*.155-.012,.062,.253,.017,.017,.012,8),
      oval(0xff8b83,side*.242,-.035,.231,.06,.025,.012,10));
  }
  g.add(part(geo.smile(),plastic(0x391440),0,-.039,.238,.062).rotateZ(PI));
}
function medallion(side:number) {
  const c=side<0?0xff183f:0x0777f8;
  return cast('stargazer:'+side,g=>{
    g.add(part(geo.ring(.551,.168,32),plastic(c)),
      part(geo.ring(.415,.036,30),plastic(side<0?0xa80d35:0x1944bd),0,0,.069),
      part(geo.cyl(.418,.418,.142,32),plastic(P.cream)).rotateX(PI/2),
      part(starGeo(),plastic(P.peach),0,-.024,.122,.565,.565,.49),
      part(starGeo(),plastic(0xffcf0b),0,.007,.154,.563,.563,.49),
      oval(P.white,-.036,.184,.219,.022,.043,.009,10).rotateZ(-.42),
      block(0xffb726,-side*.713,0,-.057,.244,.393,.351,.106));
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      g.add(oval(P.cream,.552*sin(a),.552*cos(a),.154,.042,.042,.032,8));
    }
  });
}

export function band(s:Scene) {
  const chain=Array.from({length:7},(_,i)=>{
    const side=i===0?-1:i===6?1:0;
    const x=side?side*edge:(i-3)*.731;
    const h=group(s.root,x,high,depth,side?side<0?'left':'right':'bead'+i);
    if(side)h.add(medallion(side));
    else if(i===3)h.add(cast('magic-heart',g=>{
      g.add(part(heartGeo(),plastic(0xff1652),0,0,0,.849,.849,1.63));smiling(g);
    }));
    else h.add(cast('magic-bead:'+i,g=>{
      g.add(oval(beadColours[i],0,0,0,.266,.326,.336,20),
        part(geo.ring(.319,.026,22),plastic(P.cream)).rotateY(PI/2));
    }));
    return {h,p:h.position,side,r:side?.714:i===3?.45:.289,held:false,aim:new T.Vector2(),v:new T.Vector2()};
  });
  const points=chain.map(a=>a.p);
  const weave=silk(s.root,points), stretch=trampoline(s.root,points);
  let width=0,idle=0,quiet=false;
  // Fixed radii protect the little face. Springs between the centres
  // carry a tug around corners, including when two hands cross.
  function step(dt:number) {
    for(const a of chain) {
      if(a.held) {
        a.p.x=mix(a.p.x,a.aim.x,1-Math.exp(-dt*46));
        a.p.y=mix(a.p.y,a.aim.y,1-Math.exp(-dt*46));
        a.v.set(0,0);
      } else if(a.side) {
        a.v.x+=dt*((a.side*edge-a.p.x)*182-14*a.v.x);
        a.v.y+=dt*((high-a.p.y)*182-14*a.v.y);
      } else {
        a.v.multiplyScalar(Math.exp(-dt*6.4));
        a.v.y-=dt*16;
      }
    }
    for(let i=0;i<6;i++) {
      const a=chain[i],b=chain[i+1],dx=b.p.x-a.p.x,dy=b.p.y-a.p.y;
      const length=Math.hypot(dx,dy);
      if(length<.001)continue;
      const rest=a.side||b.side?.946:i===2||i===3?.603:.477;
      const f=clamp(397*(length-rest),-256,740)*dt/length;
      if(!a.side && !a.held){a.v.x+=dx*f;a.v.y+=dy*f;}
      if(!b.side && !b.held){b.v.x-=dx*f;b.v.y-=dy*f;}
    }
    for(const a of chain) if(!a.held) {
      a.p.x=clamp(a.p.x+dt*a.v.x,-3.63,3.63);
      a.p.y=clamp(a.p.y+dt*a.v.y,a.side?.69:.42,4.95);
    }
    for(let i=0;i<6;i++)for(let j=i+1;j<7;j++) {
      const a=chain[i],b=chain[j],lockA=a.side||a.held,lockB=b.side||b.held;
      if(lockA && lockB)continue;
      const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,length=Math.hypot(dx,dy);
      if(length>=a.r+b.r || length<.001)continue;
      const nx=dx/length,ny=dy/length,m=lockA||lockB?1:.5;
      const gap=m*(a.r+b.r-length),v=m*max(0,(a.v.x-b.v.x)*nx+(a.v.y-b.v.y)*ny);
      if(!lockA){a.p.x-=nx*gap;a.p.y=max(.42,a.p.y-ny*gap);a.v.x-=nx*v;a.v.y-=ny*v;}
      if(!lockB){b.p.x+=nx*gap;b.p.y=max(.42,b.p.y+ny*gap);b.v.x+=nx*v;b.v.y+=ny*v;}
    }
  }
  return {
    chain,
    tension(x:number,y:number) {
      idle=0;
      let nearest=1,d=Infinity;
      for(let i=1;i<6;i++) {
        const p=chain[i].p;
        const distance=abs(x-p.x)+.47*abs(y-p.y);
        if(distance<d && !chain[i].held){nearest=i;d=distance;}
      }
      return chain[nearest];
    },
    tick(t:number,dt:number,active:boolean,still:boolean){
      // While the elastic is at rest the GPU can keep the existing
      // buffers. Touch, an impact or a motion change wakes it immediately.
      if(active || still!==quiet)idle=0;
      quiet=still;
      if(idle>2.35)return;
      idle+=dt;
      if(still) {
        // Lay out the cord directly between each pair of held beads.
        let prev=0;
        for(const [i,a] of chain.entries()) {
          a.v.set(0,0);
          if(!a.held && !a.side)continue;
          a.p.x=a.held?a.aim.x:a.side*edge; a.p.y=a.held?a.aim.y:high;
          for(let j=prev+1;j<i;j++)chain[j].p.lerpVectors(chain[prev].p,a.p,(j-prev)/(i-prev));
          prev=i;
        }
      } else {
        const n=max(1,Math.ceil(dt*300));
        for(let i=0;i<n;i++)step(dt/n);
      }
      for(let i=0;i<7;i++) {
        const a=chain[max(0,i-1)].p,b=chain[min(6,i+1)].p;
        const angle=clamp(Math.atan2(b.y-a.y,b.x-a.x),-1.37,1.37);
        chain[i].h.rotation.z=angle*(i===3?.29:chain[i].side?.54:1);
      }
      width=mix(width,+active,still?1:1-Math.exp(-dt*(active?18:6)));
      weave(t,width);
      stretch();
    }
  };
}
