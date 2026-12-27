import * as T from 'three';
import { geo, plastic, starGeo } from '../world/kit';
import { Scene, clamp } from './land-kit';

const { abs, sin, max, min, round, sqrt, random } = Math;
const half = 4.09, segments = 42, dx = 2*half/segments;
export const floor = .25;
export const full = 2.36;

/** A little wave tank. One line of springs drives the meniscus, the two
 * faces of the water and the floating toys. No reflections or screen reads. */
export function tank(scene: Scene) {
  const h = new Float32Array(segments+1), v = h.slice();
  const rows = [0x0064eb,0x0baeff,0x18dfef,0xeeffff,0x64ffff,0x00c4ef,0xc1ffff];
  const points = new T.BufferAttribute(new Float32Array((segments+1)*rows.length*3),3);
  points.setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(points.array.length),3);
  const index:number[]=[];
  const dye=new T.Color();
  const depth = h.slice();
  for(let i=0;i<=segments;i++) {
    const x=i*dx-half, z=depth[i]=1.45*sqrt(max(0,1-(x/half)**8));
    for(let j=0;j<rows.length;j++) {
      const a=i*rows.length+j;
      points.setXYZ(a,x,0,j<4 ? z : j===4 ? z*.94 : j===5 ? -z*.8 : -z);
      dye.setHex(rows[j]);colors.setXYZ(a,dye.r,dye.g,dye.b);
      if(i<segments && j<rows.length-1) {
        const b=a+rows.length;
        index.push(a,b,b+1,a,b+1,a+1);
      }
    }
  }
  const water=new T.BufferGeometry().setAttribute('position',points).setAttribute('color',colors).setIndex(index);
  const volume=new T.Mesh(water,new T.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, opacity:.53, side:T.DoubleSide, forceSinglePass:true,
  }));
  volume.name='high-tide'; volume.frustumCulled=false; volume.renderOrder=2;
  scene.root.add(volume);
  const sample=(x:number)=>clamp(round((x+half)/dx),0,segments);
  function push(x:number,power:number){
    const k=sample(x);
    for(let i=max(0,k-4);i<=min(segments,k+4);i++)v[i]=clamp(v[i]+power*(1-abs(k-i)*.225),-4,4);
  }
  function step(dt:number){
    for(let i=0;i<=segments;i++) {
      const laplace=h[max(0,i-1)]+h[min(i+1,segments)]-2*h[i];
      v[i]+=(laplace*356-35*h[i]-4.1*v[i])*dt;
    }
    for(let i=0;i<=segments;i++) h[i]=clamp(h[i]+v[i]*dt,-.31,.31);
  }
  function draw(t:number,dt:number,level:number,still:boolean){
    volume.visible=level>.012;
    if(!volume.visible || still){h.fill(0); v.fill(0)}
    if(!volume.visible)return;
    // Bound the integration step on a slow device, especially after resuming.
    while(dt>0){const f=min(dt,1/60);step(f);dt-=f}
    for(let i=0;i<=segments;i++){
      const y=max(.012,level+h[i]+(still?0:.041*sin(t*2.41+i*.4)+.031*sin(t*4.64-i*.32)));
      const a=rows.length*i;
      points.setY(a,floor-.045);points.setY(a+1,floor+.38*y);
      points.setY(a+2,floor+.95*y);points.setY(a+3,floor+y);
      points.setY(a+4,floor+y+.012);points.setY(a+5,floor+y);
      points.setY(a+6,floor+y+.05);
    }
    points.needsUpdate=true;
  }
  return {draw,push,at:(x:number)=>h[sample(x)]};
}

/** Three kinds of weather. Rain, snow and little golden stars share a
 * single bounded pool. Splashes keep travelling until they hit the surface. */
export function shower(scene: Scene) {
  const rain=scene.batch(72,geo.ball(9),plastic(0xffffff,{glow:.21}));
  const stars=scene.batch(24,starGeo(),plastic(0xffca14,{glow:.32}));
  const item=new T.Object3D(), tint=new T.Color();
  const drops=Array.from({length:72},()=>({x:0,y:0,z:0,vx:0,vy:0,r:0,star:false,color:0}));
  let head=0,drip=0;
  function emit(x:number,y:number,z:number,vx:number,vy:number,r:number,c:number,star=false) {
    const d=drops[head]; head=(head+1)%drops.length;
    d.x=x; d.y=y; d.z=z; d.vx=vx; d.vy=vy;d.r=r;d.color=c;d.star=star;
  }
  function splash(x:number,y:number,strength:number) {
    for(let i=0;i<10;i++)emit(x,y+.01,1.5,(random()-.5)*strength,(.52+random()*.6)*strength,
      .05+.059*random(),i%3?0x58eaff:0xf3ffff);
  }
  function draw(t:number,dt:number,y:number,source:number,mode:number,raining:boolean,still:boolean){
    let n=0, k=0;
    if(raining&&!still){
      drip+=dt*33;
      while(drip>=1){
        drip--;
        emit(source+(random()-.5)*2.78,4.61,.46*random(),(random()-.5)*.73,mode?-1:-4,
          mode?.073+random()*.055:.066,mode?0xfffaff:0x0081f4,mode===2);
      }
    }
    for (const d of drops) {
      if(!d.r)continue;
      d.vy-=dt*(d.z>1?16:mode?6:12); d.y+=d.vy*dt; d.x+=d.vx*dt;
      if(still || d.y<y || abs(d.x)>4.25){d.r=0;continue}
      const star=d.star && k<24;
      const r=d.r*(star?2.65:1);
      item.position.set(d.x,d.y,d.z);
      item.rotation.z=star?t*4+d.x:-d.vx*.07;
      item.scale.set(r,r*(!star&&d.color===0x0081f4?2.55:1),r);
      item.updateMatrix();
      if(star)stars.setMatrixAt(k++,item.matrix);
      else{rain.setColorAt(n,tint.setHex(d.color));rain.setMatrixAt(n++,item.matrix)}
    }
    rain.count=n; rain.visible=n>0; stars.count=k; stars.visible=k>0;
    if(n){rain.instanceMatrix.needsUpdate=true;rain.instanceColor!.needsUpdate=true}
    if(k)stars.instanceMatrix.needsUpdate=true;
  }
  return {draw,splash};
}
