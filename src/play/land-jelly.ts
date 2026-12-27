import * as T from 'three';
import { audio } from '../core/audio';
import { cast, turned } from '../world/craft';
import { P, glass, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, bead, clamp, group, handle, mark, plate, rim } from './land-kit';
import type { Activity, Touch } from './types';

function topping(index:number){
  if(index%2)return cast('cream-kiss',g=>{
    // Ridges left by a fluted piping nozzle turn and taper to a little curl.
    const cream=turned(P.cream,[[0,0],[.161,0],[.209,.054],[.213,.093],[.17,.173],[.081,.248],[.036,.313],[0,.362]],36);
    const p=cream.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const r=1+.139*Math.cos(6*Math.atan2(z,x)-11*y);
      p.setXYZ(i,x*r+y*y*.796,y,z*r);
    }
    cream.geometry.computeVertexNormals();
    g.add(cream);
  });
  const berry=index%4===0;
  return cast(berry?'jelly-cherry':'jelly-plum',g=>{
    g.add(bead(berry?0xff1237:0x6627d4,0,.159,0,.216,.204,.224),
      bead(0x13904e,.092,.391,0,.154,.057,.081).rotateZ(.47),
      bead(0x28cb6f,-.043,.37,.041,.116,.041,.074).rotateZ(-.22));
  });
}

export function jelly(s: Scene): Activity {
  const {ctx,root}=s;
  ctx.sky(0xffb5ec); ctx.drum.visible=false;
  s.style('land-jelly');
  const slab=group(root,0,0,0,'jelly');
  // Concentric loops keep a ripple local. A single fan would crease across the centre.
  const profile=[[0,-.44],[4.07,-.44],[4.28,-.35],[4.36,-.04],[4.18,.98],[4.04,1.11],[3.74,1.19]];
  for(let i=10;i>=0;i--)profile.push([.34*i,1.19]);
  const segments=120;
  const geoJelly=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),segments);
  // The lathe duplicates a whole strip for texture coordinates. These
  // layers have no texture, so share that strip to keep reflections smooth.
  const index=geoJelly.index!,seam=segments*profile.length;
  for(let i=0;i<index.count;i++){
    const n=index.getX(i);
    if(n>=seam)index.setX(i,n-seam);
  }
  const points=geoJelly.getAttribute('position');
  for(let i=0;i<points.count;i++){
    const f=1+.036*Math.cos(12*Math.atan2(points.getX(i),points.getZ(i)));
    points.setX(i,points.getX(i)*f);points.setZ(i,points.getZ(i)*f);
  }
  geoJelly.computeVertexNormals();
  const rest=points.array.slice();
  // Both layers share the same vertices, so the fruit centre never pokes
  // through the glaze. The dish itself stays put when the jelly wobbles.
  const colour=new T.Color(),bottom=new T.Color(0xd20853),top=new T.Color(0xff437e);
  const gradient=new Float32Array(points.count*3);
  for(let i=0;i<points.count;i++){
    colour.copy(bottom).lerp(top,(points.getY(i)+.44)/1.63).toArray(gradient,i*3);
  }
  geoJelly.setAttribute('color',new T.BufferAttribute(gradient,3));
  const filling=plastic(P.white).clone();filling.vertexColors=true;
  const centre=part(geoJelly,filling,0,-.046,0,.894);
  slab.add(part(geoJelly,glass(0xff3e95,.61)),centre);
  root.add(plate(0xffffdf,4.52,.199,-.501),rim(P.sun,4.471,.115,-.427));
  const toys=[1,11,18].map((id,i)=>{
    const x=[0,-2.54,2.48][i], size=[1.92,1.57,1.64][i];
    const podium=group(root,x,1.19,.14);
    const toy=s.toy(id,size,0,0,0,podium);
    // Clone per material so the shared toy paint stays opaque everywhere else.
    const glazes=new Map<T.Material,T.MeshPhysicalMaterial>();
    toy.body.traverse(o=>{
      if(!(o instanceof T.Mesh) || !(o.material instanceof T.MeshPhysicalMaterial))return;
      if(o.material.color.getHex()===P.ink || o.material.transparent)return;
      let m=glazes.get(o.material);
      if(!m){
        m=o.material.clone() as T.MeshPhysicalMaterial;
        // Casts combine many overlapping pieces. Keep the plush opaque to avoid
        // seeing the inside through the muzzle when Bear stretches.
        m.transparent=!m.vertexColors;m.opacity=m.vertexColors?1:.8;m.clearcoat=1;m.roughness=.16;
        glazes.set(o.material,m);
      }
      o.material=m;
    });
    const shell=s.bubble(podium,1);
    shell.position.y=toy.height*size*.466;
    shell.scale.set(size*.595,size*toy.height*.569,size*.57);
    podium.userData.pick=toy.root.userData.pick;
    return {toy,podium,x,offset:0,lift:0,vy:0,press:0,held:false};
  });
  const fruit=Array.from({length:20},(_,i)=>{
    const a=i/20*TAU, x=Math.sin(a)*3.49, z=Math.cos(a)*3.49;
    const mount=group(slab,x,1.19,z,'fruit'+i);
    mount.add(topping(i));
    handle(mount,0,.19,0,.357,.363,.357);
    return {mount,x,z};
  });
  const waves=Array.from({length:3},()=>({x:0,z:0,age:3}));
  const hands=new Map<number,{index:number,x:number,y:number}>();
  let next=0,age=10,first=0,spin=3,dirty=false;
  const tint=new T.Color(), strawberry=new T.Color(0xffb5ec), grape=new T.Color(0xaf94ff);
  function poke(p:Touch){
    if(age>.15)audio.material(p.key.startsWith('fruit')?'water':'rubber',.57+Math.abs(p.dy)*.17);
    age=0;
    const wave=waves[next++%waves.length];
    const sweet=fruit.find(c=>c.mount.userData.pick===p.key);
    wave.age=0;wave.x=sweet?.x??clamp(p.x,-4,4);wave.z=sweet?.z??0;
    if(sweet){first=fruit.indexOf(sweet);spin=0;}
    s.style('land-wobble',true);
  }
  function sample(x:number,z:number){
    let d=0;
    for(const wave of waves){
      if(wave.age>2.34)continue;
      const u=wave.age-Math.hypot(wave.x-x,wave.z-z)*.076;
      if(u>0)d+=Math.sin(u*14)*Math.exp(-u*2.87);
    }
    for(const c of toys)if(c.press){
      d+=c.press/(1+.84*((c.x-x)**2+z*z));
    }
    return clamp(d,-1,1);
  }
  return {
    hint:()=>Math.floor(next/2)%2?[mark(fruit[0].mount,0,.19)]:[mark(toys[1].podium,0,.84),mark(toys[1].podium,.31,2.4)],
    down(p){
      const index=toys.findIndex(c=>!c.held && c.podium.userData.pick===p.key);
      hands.set(p.id,{index,x:p.x,y:p.y});
      if(index>=0){
        const c=toys[index];
        c.held=true;c.press=.49;c.vy=0;c.lift=0;
      }
      poke(p);
    },
    move(p){
      const h=hands.get(p.id);
      if(!h)return;
      if(h.index>=0){
        const c=toys[h.index];
        c.offset=clamp(p.dx,-.83,.83);
        c.press=clamp(.49-.82*p.dy,-.91,.9);
        c.lift=clamp(p.dy*.37,0,.76);
      }
      if(Math.hypot(p.x-h.x,p.y-h.y)>.82){poke(p);h.x=p.x;h.y=p.y;}
    },
    up(p,cancelled){
      const h=hands.get(p.id);
      hands.delete(p.id);
      if(!h || h.index<0)return;
      const c=toys[h.index];
      c.held=false;c.press=0;
      if(cancelled||reducedMotion()){c.lift=0;c.offset=0;}
      else c.vy=3.32+clamp(Math.abs(p.dy)*1.63,0,2.25);
    },
    tick(t,dt){
      const still=reducedMotion();
      age+=dt;spin+=dt;
      for(const wave of waves)wave.age+=dt;
      if(age>.72&&age-dt<=.72)s.style('land-wobble',false);
      const active=age<2.38 || toys.some(c=>c.held);
      if(active || dirty){
        dirty=active;
        ctx.sky(tint.copy(strawberry).lerp(grape,still?Number(age<.32)*.32:Math.abs(sample(0,0))).getHex());
        for(let i=0;i<points.count;i++){
          const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
          const d=still?0:sample(x,z)*(y+.44)/1.63;
          points.setXYZ(i,x*(1+d*.062),y-d*.459,z*(1+d*.062));
        }
        points.needsUpdate=true;
        geoJelly.computeVertexNormals();
      }
      fruit.forEach(({mount,x,z},i)=>{
        const d=still?0:sample(x,z);
        const gap=Math.abs(first-i);
        const u=clamp((spin-.061*Math.min(gap,fruit.length-gap))/.49,0,1);
        const hop=still?0:Math.sin(u*Math.PI);
        mount.position.set(x*(1+d*.062),1.174-d*.459+hop*.83,z*(1+d*.062));
        mount.rotation.z=d*.47+(i%2?1:-1)*hop*.56;
      });
      for(const c of toys){
        const {podium,x}=c;
        const d=still?0:sample(x,.14);
        if(!c.held){
          c.offset=T.MathUtils.damp(c.offset,0,6,dt);
          if(c.vy||c.lift){
            c.vy-=16*dt;c.lift+=c.vy*dt;
            if(c.lift<=0||still){
              if(c.vy< -2){
                c.toy.squash(.48);
                if(!still)audio.material('rubber',-c.vy*.12);
              }
              c.vy=c.lift=0;
            }
          }
        }
        const squeeze=d*(1-.84*Math.min(c.lift,1));
        podium.position.set(x*(1+d*.062)+c.offset,1.19-d*.459+c.lift+Math.max(0,-squeeze)*.36,.14);
        podium.scale.set(1+squeeze*.189,1-squeeze*.31,1+squeeze*.189);
        podium.rotation.z=d*.159+.025*Math.sin(t*2+x)-c.offset*.29;
      }
    },
  };
}
