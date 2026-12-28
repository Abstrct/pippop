import * as T from 'three';
import { audio } from '../core/audio';
import { cast, sheet } from '../world/craft';
import { P } from '../world/kit';
import { small } from '../world/small';
import { Scene, at, clamp, handle, mix } from './land-kit';
import { recall, remember } from './memory';
import type { Touch } from './types';

const {sin,cos,PI,max,min}=Math;

/** One goldfish with a pair of porcelain stripes peeks out of the next
 * spout. Only the destination is remembered, never a gesture or a clock.
 * Commit when the plug comes out, even if the drawer opens mid-splash. */
export function swimmer(s:Scene) {
  const tank=s.ctx.id===52;
  const next=tank?31:52;
  const fish=s.toy(13,1.36), root=fish.root;
  root.name='striped-fish';
  const shell=fish.body.getObjectByName('goldfish-shell')!;
  shell.add(cast('little-fish-stripes',g=>{
    for(const z of [.127,-.121])g.add(sheet(P.cream,32,4,(u,v)=>{
      const a=2*PI*u;
      const d=z+.077*(v-.5)+.018*sin(a);
      const k=Math.sqrt(1-((d-.026)/.393)**2);
      return [.264*k*cos(a),.282*k*sin(a),d];
    }));
  }));
  root.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry);});
  if(!tank)handle(root,0,.431,0,.661,.518,.683);
  root.visible=false;
  const key=root.userData.pick;
  const start=at(0,0), fall=at(0,0);
  let peeking=recall('pipe')===s.ctx.id, flight=1, dive=1, lead=0, leap=2, fishX=0, turned=0;
  let hand:number|undefined,departed=false;
  function send() {
    if(peeking)return;
    remember('pipe',next);
    start.copy(root.position);
    departed=true;
    dive=root.visible?0:1;
    lead=0;leap=2;
    flight=1;
    hand=undefined;
    s.ctx.invite?.(next);
  }
  function fill(){
    if(peeking){
      peeking=false;
      remember('pipe',null);
      fall.copy(root.position);
      flight=0;
    }
    dive=1;
    departed=false;
  }
  function pat(p:Touch) {
    hand=p.id;
    leap=0;lead=2;fishX=root.position.x;
    fish.squash(.62);
    audio.material('water',.81);
  }
  function move(p:Touch) {
    if(p.id===hand){fishX=clamp(p.x,-2.26,2.26);lead=2;}
  }
  function tick(t:number,dt:number,depth:number,still:boolean,cloudX=0) {
    const p=root.position;
    if(peeking){
      // Peek out and wait. The next press on Fish or the water source
      // releases the swimmer. Keep both silhouettes clear of the friends.
      const wiggle=still?0:.071*sin(t*4.7);
      p.set(tank?cloudX+1.53:-2.026,(tank?3.733:1.929)+wiggle,tank?1.096:.06);
      root.scale.setScalar(1.22);
      root.rotation.set(.32,tank?-.48:-.29,wiggle*2.59+(tank?.31:-.42));
      root.visible=true;
      return;
    }
    if(dive<1){
      dive=still?1:min(1,dive+dt*1.19);
      const k=dive*dive,arc=sin(PI*dive);
      p.set(mix(start.x,tank?0:2.72,k)+.64*arc,
        mix(start.y,tank?.25:.26+depth,k)+.87*arc,
        mix(start.z,tank?4.407:1.21,k)+.87*arc);
      root.scale.setScalar(1.33*(1-k*k));
      root.rotation.set(.56*dive,0,-PI*dive);
      root.visible=dive<1;
      return;
    }
    if(departed)return;
    const land=leap<.78 && leap+dt>=.78;
    leap+=dt;lead=max(0,lead-dt);
    const jump=still||leap>=.78?0:sin(PI*leap/.78);
    const size=T.MathUtils.smoothstep(depth,tank?.43:.58,tank?1.12:1.58);
    const aim=lead?fishX:still?-.31:tank?2.12*sin(t*1.02)-.74:2.03*sin(t*1.02);
    p.x=T.MathUtils.damp(p.x,aim,lead?12:5,dt);
    p.y=(tank?.209:.274)+.068*depth+.053*sin(t*3.6)+jump*(tank?1.57:2.38);
    p.z=tank?.726:3.16-.126*p.x*p.x;
    turned=T.MathUtils.damp(turned,clamp((aim-p.x)*3,-.957,.957),7,dt);
    root.rotation.set(0,turned,jump*cos(leap*4)*1.35);
    let scale=size*(tank?1+.39*T.MathUtils.smoothstep(depth,1.2,1.96):1.39);
    const landed=flight<1 && flight+dt*1.27>=1;
    if(flight<1){
      flight=still?1:min(1,flight+dt*1.27);
      const k=flight*flight;
      p.x=mix(fall.x,aim,k);
      p.y=mix(fall.y,p.y,k)+.38*sin(PI*flight);
      p.z=mix(fall.z,p.z,k);
      scale=mix(1.22,max(1,scale),k);
      root.rotation.z=.82*sin(PI*flight);
    }
    root.scale.setScalar(scale);
    root.visible=scale>.014;
    return !still&&(land||landed);
  }
  return {root,key,send,fill,pat,move,tick,
    get peeking(){return peeking;},
    get swimming(){return !peeking && flight>=1 && dive>=1 && root.visible;},
    get underwater(){return dive>=1 && flight>=1 && leap>=.78 && !peeking;},
    release(p:Touch){if(p.id===hand)hand=undefined;},
  };
}


/** The view ray bounced off the water meets a few soft silhouettes in
 * the actual toy positions. The shallow angle mostly shows tummies and
 * feet. No second render, scene copies, screen textures or extra draws. */
export function reflectedWater(kind:'tank'|'bath'|'wall'){
  const bear=new T.Vector4(),duck=new T.Vector4();
  // One expanding wavefront stays where the hand hit, even as its rider
  // bobs away. The spray pool supplies the smaller overlapping ripples.
  const ring=new T.Vector4(0,0,0,0);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,forceSinglePass:true,
    side:kind==='tank'?T.DoubleSide:T.FrontSide,
    uniforms:{clock:{value:0}, bear:{value:bear}, duck:{value:duck}, tide:{value:0},ring:{value:ring}},
    defines:{[kind.toUpperCase()]:1},
    vertexShader:`
      varying vec3 p;
      varying float height;
      void main() {
        p=(modelMatrix*vec4(position,1.)).xyz;
        height=uv.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      varying float height;
      uniform vec4 duck, bear, ring;
      uniform float tide, clock;
      float oval(vec2 xy, vec2 r) {
        vec2 d=xy/r;
        return 1.-smoothstep(.66,1.26,dot(d,d));
      }
      vec3 reflectToy(vec3 water, vec2 ray, vec4 toy, vec3 tint) {
        vec3 relative=(p-toy.xyz)/max(.01,toy.w);
        float dist=length(relative.xz);
        vec2 spot=relative.xy+ray*relative.z;
        float body=oval(spot-vec2(0.,.399),vec2(.452,.368));
        float head=oval(spot-vec2(0.,.876),vec2(.404,.40));
        float warm=smoothstep(-.07,.109,relative.z)*max(body,head);
        // A contact shadow and a fine, discontinuous meniscus.
        float waterline=1.-smoothstep(.53,.84,abs(relative.y-.36));
        float edge=1.-smoothstep(.006,.044,abs(dist-.449));
        water=mix(water,tint,.81*warm);
        water*=1.-.46*(1.-smoothstep(.31,.756,dist))*waterline;
        return mix(water,vec3(.86,1.,1.),edge*waterline*clamp(.55+ray.y,.24,.86));
      }
      void main(){
        vec2 wave=sin(p.xz*vec2(5.2,8.1)+clock*vec2(2.4,-2.7)+p.zx*3.);
        #if !defined(BATH)
        #ifdef TANK
        if(height<=1.){
        #endif
          float y=height;
          float band=sin(7.*y+wave.x+clock*.55)+sin(p.x*4.+p.z*3.+3.*wave.y+clock);
          vec3 deep=mix(vec3(.011,.204,.89),vec3(.047,.895,.932),smoothstep(.02,.97,y));
          float shimmer=smoothstep(.99,1.97,band);
          deep+=vec3(.21,.34,.17)*shimmer;
          float rim=smoothstep(.928,1.,y);
          deep=mix(deep,vec3(.74,1.,1.),rim);
          #ifdef WALL
            float fresnel=smoothstep(3.56,4.16,abs(p.x));
            gl_FragColor=vec4(deep,(.221+.19*shimmer+.24*rim+.26*fresnel)*smoothstep(.04,.68,tide));
          #else
            gl_FragColor=vec4(deep,.401+.121*shimmer+.30*rim);
          #endif
        #ifdef TANK
        } else
        #endif
        #endif
        #ifndef WALL
        {
          vec3 eye=cameraPosition-p;
          vec2 ray=vec2(-eye.x,eye.y)/max(1.,eye.z);
          ray+=wave*vec2(.053,.093);
          vec2 offset=p.xz-ring.xy;
          float crest=(1.-smoothstep(.01,.28,abs(length(offset)-ring.z)))*ring.w;
          ray+=offset*vec2(.113,.227)*crest;
          float glint=.5*(wave.x+wave.y);
          vec3 water=mix(vec3(.017,.471,.859),vec3(.177,.934,.975),.48+.31*glint);
          #ifdef TANK
            // The bent bands in the glass follow the rising rainbow.
            float hoop=length(p.xy+ray*(p.z+1.77)-vec2(0.,1.98));
            float band=smoothstep(2.98,3.19,hoop)*(1.-smoothstep(3.85,4.08,hoop));
            water=mix(water,mix(vec3(.135,.174,.976),vec3(1.,.291,.099),smoothstep(3.14,3.89,hoop)),
              .73*band*smoothstep(1.96,2.34,tide));
          #else
            float pipe=1.-smoothstep(.065,.324,abs(p.x+3.10+wave.y*.098));
            water=mix(water,vec3(.937,.969,1.),pipe*.53);
          #endif
          water=reflectToy(water,ray,bear,vec3(.611,.246,.077));
          water=reflectToy(water,ray,duck,vec3(1.,.699,.041));
          water=mix(water,vec3(.778,.99,1.),crest*.72);
          gl_FragColor=vec4(mix(water,vec3(.932,1.,1.),smoothstep(.854,.995,glint)),.702+.17*smoothstep(.85,.99,glint));
        }
        #endif
        #include <colorspace_fragment>
      }`,
  });
  return {material,
    ripple(x:number,z:number){ring.set(x,z,.24,1);},
    tick(t:number,dt:number,depth:number,friend:T.Group,bird:T.Group){
      material.uniforms.clock.value=t;
      material.uniforms.tide.value=depth;
      if(kind==='wall')return;
      if(ring.w>0){ring.z+=dt*4.74;ring.w=max(0,ring.w-dt*1.39);}
      bear.set(friend.position.x,friend.position.y,friend.position.z,friend.scale.x);
      duck.set(bird.position.x,bird.position.y,bird.position.z,bird.scale.x);
    },
  };
}
