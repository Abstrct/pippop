import * as T from 'three';
import { cast, oval, sides } from '../world/craft';
import { soapFilm } from '../world/film';
import { geo, reducedMotion } from '../world/kit';
import { world } from '../world/world';

const { sin, cos, random } = Math;
const blue = 0x3abbff, pale=0xaeffff, snow=0xfffdf1;

/** Project in front of the glass, preserving the apparent size of each tool
 * and the point touching the screen, even on the curved lip of the drum. */
export function inFront(o:T.Object3D,x:number,y:number,z=5.38){
  const eye=world.camera.position, s=1-z/eye.z;
  o.position.set(x*s,eye.y+(y-eye.y)*s,z);
  o.scale.setScalar(s);
  return s;
}

/** Droplets, soap and flour share a fixed pool. A busy child's two hands
 * cost two draws for the spray and a handful of larger rainbow bubbles. */
export function suds(root:T.Group){
  const paint=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false});
  function batch(n:number){
    const mesh=new T.InstancedMesh(geo.ball(9),paint,n);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,new T.Color(snow));
    mesh.castShadow=false;mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.renderOrder=5;
    root.add(mesh);
    return mesh;
  }
  const particles=Array.from({length:96},()=>({x:0,y:0,dx:0,dy:0,r:0,c:0,age:1,life:1}));
  const glints=Array.from({length:6},()=>({x:0,y:0,r:0,age:1}));
  const plume=batch(particles.length+2*glints.length),jets=batch(85);
  const pearl=soapFilm();
  const bubbles=Array.from({length:10},()=>{
    const m=new T.Mesh(geo.ball(16),pearl);
    m.visible=false; m.renderOrder=6;
    root.add(m);
    return {m,x:0,y:0,r:0,age:0,v:0,phase:0};
  });
  // A small scrub lathers the rim. Scrub back and forth and two whole
  // mountains of soap grow up until Bear's toes peek between them.
  const piles=sides.map(s=>{
    const m=cast('mess-lather',g=>{
      for(let i=0;i<21;i++) {
        const a=i*2.4, t=i/21, r=.271+.094*sin(3*a);
        const x=cos(a)*(.92-.708*t), y=1.68*t, z=.352*sin(a);
        g.add(oval([0x9fe4ff,0xf7fffd,0xd3fcff][i%3],x,y,z,r,r*.96,r,11),
          oval(snow,x-r*.29,y+r*.44,z+.853*r,r*.24,r*.111,r*.051,8).rotateZ(.549));
      }
    });
    m.castShadow=m.visible=false;
    m.position.set(s*1.637,.425,.4);
    root.add(m);
    return m;
  });
  let next=0,foam=0,lather=0,shine=0;
  const stamp=new T.Object3D(),rgb=new T.Color();
  function drop(x:number,y:number,dx:number,dy:number,r:number,life:number,c:number){
    const p=particles[next++%particles.length];
    p.x=x;p.y=y;p.dx=dx;p.dy=dy;p.r=r;p.age=0;p.life=life;p.c=c;
  }
  function glob(x:number,y:number,r:number){
    if(reducedMotion())return;
    const b=bubbles[foam++%bubbles.length];
    b.m.visible=true;b.x=x;b.y=y;b.r=r;b.age=0;b.v=.74+random()*.84;b.phase=foam;
  }
  function spray(x:number,y:number,c:number,n:number,power=1) {
    if(reducedMotion())return;
    for(let i=0;i<n;i++){
      const a=random()*6.283, v=power*(1.71+random()*3);
      drop(x,y,cos(a)*v,sin(a)*v*.64+2.38,.041+random()*.098,.29+random()*.36,i%5?c:snow);
    }
  }
  function scrub(x:number,y:number) {
    lather=Math.min(1,lather+.078);
    if(reducedMotion())return;
    for(let i=0;i<4;i++){
      const a=6.283*random();
      drop(x+.49*cos(a),y+.316*sin(a),cos(a)*1.46,1.22+sin(a),.076+random()*.126,.29+random()*.12,i%3?snow:pale);
    }
    glob(x+random()-.5,y+.218,.161+.257*random());
  }
  function put(mesh:T.InstancedMesh,i:number,x:number,y:number,w:number,h:number,a:number,c:number) {
    const s=inFront(stamp,x,y,5.012);
    stamp.rotation.z=a;
    stamp.scale.set(s*w,s*h,s*w);
    stamp.updateMatrix();
    mesh.setMatrixAt(i,stamp.matrix);mesh.setColorAt(i,rgb.setHex(c));
  }
  function finish(mesh:T.InstancedMesh,n:number) {
    mesh.visible=!!n;
    if(!n)return;
    mesh.count=n;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor!.needsUpdate=true;
  }
  // Each ray narrows at the shower rose and falls in broken strands.
  let rays=0;
  function rinse(x:number,y:number,t:number,rain:boolean) {
    if(reducedMotion())return;
    const n=rain?8:4, segments=rain?5:3;
    for(let j=-n;j<=n;j++){
      const u=j/n;
      for(let i=0;i<segments;i++){
        const f=((t*2.37+i+j*.683+16)%segments)/segments;
        const spread=.2+f*(rain?2.86:.61);
        const px=x+u*spread-(rain?0:f*.49);
        const py=y-(rain?(.18+6.74*f*f):.86*f);
        const r=.033+.021*f;
        put(jets,rays++,px,py,r,r*(rain?1+5*f:2.32),rain?u*.304:Math.atan2(-.47+u*.571,.86),(i+j)%2?blue:pale);
      }
    }
  }
  return {
    spray,scrub,rinse,
    gleam(x:number,y:number,r:number){
      if(reducedMotion())return;
      const star=glints[shine++%glints.length];
      star.x=x;star.y=y;star.r=r;star.age=0;
    },
    drain(){lather=0;},
    pop(x:number,y:number) {
      for(const b of bubbles){
        if(!b.m.visible || Math.hypot(x-b.x-.277*sin(b.phase+3*b.age),y-b.y-b.v*b.age)>b.r+.22)continue;
        b.m.visible=false;
        spray(x,y,pale,12,.742);
        return true;
      }
      return false;
    },
    tick(t:number,dt:number) {
      let n=0;
      const still=reducedMotion();
      for(const p of particles){
        if(p.age>=p.life)continue;
        p.age+=dt;
        if(still || p.age>=p.life){p.age=p.life;continue;}
        p.x+=p.dx*dt; p.y+=p.dy*dt;p.dy-=12.4*dt;
        const size=p.r*(1-(p.age/p.life)**3);
        const length=size*(1+.097*(Math.abs(p.dx)+Math.abs(p.dy)));
        put(plume,n++,p.x,p.y,size,length,Math.atan2(-p.dx,p.dy),p.c);
      }
      for(const star of glints){
        if(star.age>=1)continue;
        star.age=still?1:Math.min(1,star.age+dt*2.153);
        const r=star.r*sin(Math.PI*star.age), y=star.y+.198*star.age;
        put(plume,n++,star.x,y,r*.119,r,.223*star.age,snow);
        put(plume,n++,star.x,y,r*.838,r*.119,.223*star.age,snow);
      }
      finish(plume,n);finish(jets,rays);rays=0;
      lather=Math.max(0,lather-dt*.121);
      for(let i=0;i<piles.length;i++){
        const m=piles[i];
        m.visible=lather>.094;
        if (!m.visible)continue;
        const s=Math.sqrt(lather);
        m.scale.set(s,s*(still?1:.941+.059*cos(t*5.39+2*i)),s);
      }
      pearl.uniforms.clock.value=t;
      for(const b of bubbles){
        if(!b.m.visible)continue;
        b.age+=dt;
        if(still || b.age>1.466){b.m.visible=false;continue;}
        const s=inFront(b.m,b.x+.277*sin(b.phase+3*b.age),b.y+b.v*b.age,5.132);
        const size=b.r*Math.min(1,.47+6*b.age,6*(1.466-b.age));
        b.m.scale.setScalar(s*size);
      }
    },
    dispose(){plume.dispose();jets.dispose();},
  };
}
