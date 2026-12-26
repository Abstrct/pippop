import * as T from 'three';
import { audio } from '../core/audio';
import { P, felt, geo, glass, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, plate, rim, star, swipes, studs, shade } from './land-kit';
import type { Activity, Touch } from './types';

export function bath(s: Scene): Activity {
  const { root,ctx } = s;
  const bear = s.toy(1,1.93,-.38,.25,-.24);
  const duck = s.toy(11,1.65,1.64,.34,.82);
  root.add(plate(0xfffbef,4.43,.22,.14),rim(0x6ce4fd,4.32,.24,.34));
  const tub = group(root,0,.21,0);
  const pool = plate(0x26cffb,4.15,1,.5);
  pool.material=glass(0x40dfff,.64);
  pool.castShadow=false;
  tub.add(pool);
  const foam = rim(0x9bf2ff,4.09,.093,1);
  tub.add(foam);
  const tap = group(root,-3.1,0,-.67,'tap');
  const pipe = new T.CatmullRomCurve3([at(0,.322),at(0,2.9),at(.1,3.45),at(.57,3.72),at(1.09,3.43),at(1.18,3.01)]);
  tap.add(part(new T.TubeGeometry(pipe,64,.199,16),plastic(0xdeebff)),bead(P.blue,0,2.81,0,.34),
    plate(0x0987da,.418,.248,.396),rim(P.sun,.319,.082,.541),rim(P.blue,.213,.059,2.374));
  const spout=group(tap,1.18,3.01);
  spout.add(plate(P.blue,.278,.234,0),rim(P.sun,.252,.065,-.084));
  const drop=bead(0x2eccff,0,-.197,0,.106,.152,.106);
  spout.add(drop);
  const knob=group(tap,0,2.81,.39);
  for(let i=0;i<3;i++)knob.add(part(geo.capsule(.133,1),plastic(P.sun)).rotateZ(i*Math.PI/3));
  knob.add(bead(P.peach,0,0,.11,.277),star(0,0,.369,.289,P.white));
  const water = part(geo.cyl(.15,.19,1),plastic(0x3faeff),-1.92,2,-.67);root.add(water);
  const drain=group(root,2.7,.45,1.19,'plug');
  drain.add(plate(P.ink,.56,.14,0),rim(P.white,.53,.095,.05));
  studs(s,drain,0x9ccadc,6,i=>[.3*Math.cos(i*TAU/6),.074,.3*Math.sin(i*TAU/6),.071,.024]);
  const eddy=new T.CatmullRomCurve3(Array.from({length:48},(_,i)=>{
    const f=i/47, a=f*TAU*2.16, r=.52+f*1.03;
    return at(r*Math.cos(a),f*.23,r*Math.sin(a));
  }));
  const foamTrail=part(new T.TubeGeometry(eddy,74,.055,6),plastic(P.white));
  drain.add(foamTrail);
  const plug=group(drain);
  plug.add(plate(P.red,.56,.19,.14),part(geo.ring(.37,.114),plastic(P.red),0,.64),
    rim(P.ink,.491,.073,.05),rim(P.sun,.518,.042,.219));
  // Tether the stopper while the level changes. Slack falls into the basin.
  const chain=s.batch(18,geo.ball(8),plastic(0xdbeaff));
  root.add(bead(P.blue,3.94,.487,1.722,.176));
  const rings=[0,1].map(()=>rim(0xc8faff,.508,.024,0));
  root.add(...rings);
  for(const dir of [-1,1]) {
    const band=group(bear.root,dir*.387,.48,.05);
    band.add(rim(0xff7422,.139,.093,0),rim(P.sun,.189,.046,.039),
      bead(P.cream,0,.026,.205,.067,.054,.041));
  }
  const dots = s.batch(42, geo.ball(12), plastic(0xedffff),root);
  const dot = new T.Object3D();
  let full=false, depth=.38, swirl=0, puddle=0;
  function change(fill: boolean) {
    full=fill; knob.rotation.z+=Math.PI/2;
    ctx.sound(fill?'giggle':'pop'); if(!fill)audio.chime('whoosh');
    bear.squash(.7);duck.squash();
  }
  const choose=(p: Touch)=>change(p.key==='tap' || (p.key!=='plug' && !full));
  return {
    hint:()=>full?[{x:2.74,y:depth+.92},{x:2.74,y:depth+2}]:[{x:-3.04,y:2.93}],
    tap:choose,
    move(p) { if (Math.hypot(p.dx,p.dy)>.43) { const fill=p.key==='tap'||(p.key!=='plug'&&p.dy>0);if(fill!==full)change(fill); } },
    tick(t,dt) {
      const still=reducedMotion();
      const goal=full?1.92:.065;
      depth = still ? goal : T.MathUtils.damp(depth,goal,1.25,dt);
      const flow=full && depth<goal-.03;
      const drainSpeed=full?0:clamp((depth-.09)*3,0,1);
      if(!still) swirl+=dt*drainSpeed*4.76;
      puddle=T.MathUtils.damp(puddle,full?0:1,7,dt);
      tub.scale.y=depth;
      water.visible=flow;water.scale.y=2.8-depth; water.position.y=(3.01+.21+depth)/2;
      drop.visible=!flow;
      drop.scale.y=.126+Math.sin(t*3)*.048;
      drop.position.y=-.133-drop.scale.y*.61;
      rings.forEach((ring,i)=>{
        const u=(t*1.8+.5*i)%1;
        ring.visible=flow;
        ring.position.set(-1.92,.236+depth,-.67);
        ring.scale.set(.543+u,.543+u,1-u);
      });
      if(flow&&!still)knob.rotation.z+=dt*3;
      bear.root.position.y=.23+.8*depth+.055*Math.sin(3*t);
      bear.root.rotation.z=Math.sin(2.7*t)*.09;
      duck.root.position.set(1.5+.52*Math.cos(swirl),.21+depth*.91+.059*Math.sin(2*t),.23+.84*Math.sin(swirl));
      duck.root.rotation.y=-.45-.34*Math.cos(t*1.5)+Math.sin(swirl)*.61;
      drain.position.y=.27+depth;
      foamTrail.rotation.y=-swirl*1.6;
      foamTrail.scale.setScalar(drainSpeed);foamTrail.visible=drainSpeed>.02;
      plug.position.y=puddle*.47;
      plug.position.x=puddle*.42;
      plug.rotation.z=-puddle*.28;
      for(let i=0;i<18;i++){
        const u=i/17;
        const a=drain.position.y+plug.position.y+.157;
        dot.position.set(2.78+plug.position.x+u*(1.16-plug.position.x)+.216*Math.sin(Math.PI*u),
          a+(.493-a)*u-.415*Math.sin(Math.PI*u),1.19+.53*u+.221*Math.sin(Math.PI*u));
        dot.scale.setScalar(.064);dot.updateMatrix();chain.setMatrixAt(i,dot.matrix);
      }
      chain.instanceMatrix.needsUpdate=true;
      for(let i=0;i<42;i++){
        const u=(i*.618+t*.46)%1, a=i*2.4+swirl;
        const r=i<25 ? 3.97 : .67+u*.92;
        const x=i<25?Math.cos(a)*r:2.5+Math.cos(a)*r;
        dot.position.set(x, .27+depth+.042*Math.sin(t*3+i), (i<25?0:1.14)+Math.sin(a)*r);
        dot.scale.setScalar((.085+(i%4)*.036)*(i<25?1:drainSpeed));
        dot.updateMatrix();dots.setMatrixAt(i,dot.matrix);
      }
      dots.instanceMatrix.needsUpdate=true;
    },
  };
}

export function snow(s: Scene): Activity {
  const {root,ctx}=s;
  ctx.sky(0x78c8fa);
  const globe=group(root,0,0,0,'globe');
  globe.add(plate(P.red,2.74,.78,.41),rim(P.sun,2.68,.12,.15),rim(P.sun,2.64,.13,.72),
    rim(0x8f1441,2.734,.059,.039),plate(P.white,2.45,.28,.86));
  studs(s,globe,P.cream,39,i=>{
    const a=(i+1)*TAU/39;
    return [2.742*Math.sin(a),.44,2.742*Math.cos(a),i%3===2?.001:.046];
  });
  for(let i=0;i<13;i++) {
    const a=TAU*i/13;
    globe.add(star(2.742*Math.sin(a),.44,2.742*Math.cos(a),.38).rotateY(a));
  }
  const shell=s.bubble(globe,3.03); shell.position.y=2.71;
  const bear=s.toy(1,1.98,-.05,.94,.51,globe);
  const rig=bear.bear!;
  const scarf=rim(0xef264b,.295,.087,.62);
  const scarfEnd=group(bear.body,-.15,.433,.32);
  scarfEnd.rotation.z=-.21;
  bear.body.add(scarf);
  rig.tie.visible=false;
  scarfEnd.add(part(geo.box(.16,.42,.12,.059),felt(P.red)));
  for(const y of [-.151,-.071])scarfEnd.add(part(geo.box(.164,.036,.128,.017),felt(P.cream),0,y));
  studs(s,scarfEnd,P.red,5,i=>[(i-2)*.034,-.216,0,.016,.052,.018]);
  const tongue=bead(0xff6485,0,-.177,.436,.055,.084,.05);
  rig.head.add(tongue);
  for(const d of [-1,1]) {
    const tree=group(globe,1.43*d,.96,-.56);
    tree.scale.setScalar(d<0?.82:1.05);
    tree.add(part(geo.cyl(.14,.19,.58),felt(P.brown),0,.22));
    for(let j=0;j<3;j++) {
      const r=.81-.16*j, y=.92+j*.51;
      tree.add(part(geo.cone(r,1.21,16),felt(0x018a74),0,y),part(geo.cone(r*.9,1.13,16),felt(P.white),0,y+.135));
    }
    tree.add(star(0,2.62,0,.42));
    for(let level=0;level<3;level++) {
      const y=.568+level*.51, r=.62-level*.144;
      studs(s,tree,level%2?P.sun:0xff3f50,9,i=>{
        const a=i*TAU/9+level;
        return [r*Math.sin(a),y,r*Math.cos(a),.087];
      });
    }
    for(let j=0;j<4;j++) globe.add(bead(P.white,d*(.83+j*.4),1,.38*Math.sin(j*2),.48,.3,.57));
  }
  // Every flake has its own orbit inside the glass. A single draw animates all 2,400.
  const seeds=new Float32Array(2400*3);
  for(let i=0;i<seeds.length;i++)seeds[i]=Math.random();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(seeds,3));
  const uniforms={clock:{value:0},spin:{value:0},gust:{value:0}};
  const material = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`
      uniform float clock,spin,gust;
      varying float fade;
      void main() {
        float a = 6.283*position.x+spin*(.45+.65*position.z);
        float f = fract(position.y-clock*(.066+.065*position.z));
        float y = -1.68+4.62*f;
        float r = sqrt(max(0.,8.65-y*y)*position.z);
        vec3 p = vec3(r*cos(a),2.71+y,r*sin(a));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=1.3+position.x*3.35;
        fade=(.16+gust*.53)*smoothstep(0.,.12,min(f,1.-f));
      }`,
    fragmentShader:`
      varying float fade;
      void main(){
        float alpha = 1.-smoothstep(.21,.5,distance(gl_PointCoord,vec2(.5)));
        gl_FragColor=vec4(1.,1.,1.,alpha*fade);
      }`,
  });
  const flakes=new T.Points(geometry,material);flakes.frustumCulled=false;flakes.raycast=()=>{};globe.add(flakes);
  let speed=0, spin=0, clock=0;
  function gust(dir:number) {
    if(Math.abs(speed)<2)ctx.sound('giggle');
    speed=dir*7;bear.squash(.53);
  }
  return {
    hint:()=>[{x:1.7,y:3},{x:-1.8,y:3}],
    ...swipes(.58,(_p,dx)=>gust(dx<0?-1:1)),
    tap:p=>gust(p.x>0?-1:1),
    tick(t,dt){
      speed*=Math.exp(-dt*.86);
      const k=Math.min(1,Math.abs(speed)*.5);
      if(!reducedMotion()){clock+=dt*(1+k*2);spin+=dt*(speed+.09);}
      uniforms.clock.value=clock;uniforms.gust.value=k;uniforms.spin.value=spin;
      globe.rotation.z=Math.sin(t*8)*.06*k;
      rig.head.rotation.x=-.15-.4*k;
      tongue.visible=k>.12;
      tongue.scale.y=.092*k;
    },
    dispose(){geometry.dispose();material.dispose();},
  };
}

export function night(s: Scene): Activity {
  const {root,ctx}=s;
  const sun=s.toy(22,2.18,2.42,2.31,-1.19);
  // Lift the smiling disk off its tabletop stand.
  sun.body.getObjectByName('stand')!.visible = false;
  const moon=group(root,-2.65,1,-1.52,'moon');
  const shape=new T.Shape();
  shape.moveTo(.31,1.03);
  shape.bezierCurveTo(-1.6,.99,-1.31,-1.64,.72,-.77);
  shape.bezierCurveTo(-.28,-.83,-.52,.48,.31,1.03);
  moon.add(part(new T.ExtrudeGeometry(shape,{depth:.16,bevelThickness:.08,bevelSize:.07,bevelSegments:4}),plastic(P.sun,{glow:.72})));
  const stars=[[-4,2.2],[-3.65,2.8],[-3.8,5.2],[-2.03,5.43],[-1.04,4.65],[.13,5.25],
    [.8,2.4],[1.14,4.49],[1.43,3.41],[2.57,3.53],[2.13,5.26],[3.16,4.52],
    [3.55,2.51],[4.05,3.76],[4.1,5.27]].map(([x,y],i)=>{
    const m=star(x,y,-2.11,.23+(i%4)*.116);
    root.add(m);return m;
  });
  const bear=s.toy(1,2.01,-.62,.09,.04);
  const duck=s.toy(11,1.73,1.53,.17,.7);
  // A cloud-shaped sleigh bed with a piped cushion and turned finials.
  const mat=group(root);
  mat.add(part(geo.box(6.66,.58,2.95,.284),plastic(0x633da3),0,.395),
    part(geo.box(6.49,.433,2.857,.215),felt(0xb59dff),0,.711),
    part(geo.box(6.766,.128,2.974,.061),plastic(P.sun),0,.311));
  shade(root,3.803,0,.023,0).scale.y=4.3;
  for(const d of [-1,1]) {
    const post=group(mat,d*3.06,0,-1.127);
    post.add(plate(0x7443be,.181,1.595,.851),bead(P.sun,0,1.728,0,.258));
    mat.add(bead(P.cream,1.79*d,1.142,-.94,1.324,.841,.593));
    for(const z of [-1,1]) mat.add(bead(P.ink,2.832*d,.136,z,.231,.163,.231));
  }
  mat.add(bead(P.cream,0,1.39,-1.001,1.542,1.054,.613));
  studs(s,mat,P.cream,32,i=>[(i-15.5)*.19,.714,1.427,.056,.028,.027]);
  for (let i=-3;i<=3;i++)mat.add(star(i*.759,.48,1.491,.247,i%2?P.white:P.sun));
  bear.root.position.set(-.582,.914,.036);
  duck.root.position.set(1.603,.913,.364);
  const pj=group(bear.body);
  pj.add(bead(0x7151bf,0,.38,.026,.378,.367,.366));
  for (const x of [-.16,.16]) for(const y of [.26,.44]) pj.add(star(x,y,.357,.099));
  const cap=group(bear.bear!.head,0,.32,0);
  cap.add(part(geo.cone(.35,.45),plastic(0x7151bf),.08,.16).rotateZ(-.5),rim(P.white,.33,.067,0),bead(P.white,.21,.34,.03,.097));
  const duckCap=cap.clone();duckCap.scale.setScalar(.69);duckCap.position.set(0,.91,.12);duck.body.add(duckCap);
  const lamp=group(root,-2.422,.935,.204,'lamp');
  lamp.add(plate(0x6846ab,.58,.24,.12),part(geo.cyl(.34,.57,.63),plastic(0xffc174,{glow:.77}),0,.54),star(0,1.05,0,.7));
  s.bubble(lamp,.79).position.y=.68;
  const light=new T.PointLight(0xffc854,0,6);light.position.set(-2.01,1.74,1.26);root.add(light);
  let amount=0, target=0, dim=false;
  const tint=new T.Color(), day=new T.Color(0x72dbff), nightColor=new T.Color(0x171656);
  let previous=-1;
  function set(next:number) {
    if(target!==next)audio.chime(next?'nap':'wake');
    target=next;
    bear.look({sleep:!!next});duck.look({sleep:!!next});
  }
  return {
    hint:()=>target?[{x:-2.5,y:4.2}]:[{x:2.38,y:4.28},{x:2.19,y:1.54}],
    tap(p) { if(target && p.key==='lamp'){dim=!dim;audio.chime('tap');}else set(1-target); },
    move(p){ if(Math.abs(p.dy)>.45)set(p.dy<0?1:0); },
    tick(t,dt){
      amount=reducedMotion()?target:T.MathUtils.damp(amount,target,3.7,dt);
      const color=tint.copy(day).lerp(nightColor,amount).getHex();
      if(color!==previous){ctx.sky(color);previous=color;}
      const k=amount;
      sun.root.position.y=2.73-3*k;
      sun.root.scale.setScalar(2.18*(1-k));sun.root.visible=k<.99;
      moon.position.y=.64+3.24*k; moon.scale.setScalar(k);moon.visible=k>.01;
      lamp.visible=pj.visible=cap.visible=duckCap.visible=k>.46;
      lamp.scale.setScalar(dim?.576:.812);
      bear.bear!.crown.visible=k<=.46;
      bear.bear!.right.rotation.z=.6*(1-k);
      light.intensity=dim?.64*k:8*k;
      for(const [i,m] of stars.entries()) {
        m.visible=k>.01;
        m.scale.setScalar(k*(.23+(i%4)*.116)*(.91+.18*Math.sin(i+t*3)));
        m.rotation.z=Math.sin(t+i)*.25;
      }
    },
  };
}

export function jelly(s: Scene): Activity {
  const {ctx,root}=s;
  ctx.sky(0xffb5ec); ctx.drum.visible=false;
  s.style('land-jelly');
  const slab=group(root,0,0,0,'jelly');
  // Concentric loops keep a ripple local. A single fan would crease across the centre.
  const profile=[[0,-.44],[4.07,-.44],[4.28,-.35],[4.36,-.04],[4.18,.98],[4.04,1.11],[3.74,1.19]];
  for(let i=10;i>=0;i--)profile.push([.34*i,1.19]);
  const geoJelly=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),80);
  const points=geoJelly.getAttribute('position');
  for(let i=0;i<points.count;i++){
    const f=1+.036*Math.cos(12*Math.atan2(points.getX(i),points.getZ(i)));
    points.setX(i,points.getX(i)*f);points.setZ(i,points.getZ(i)*f);
  }
  geoJelly.computeVertexNormals();
  const rest=points.array.slice();
  slab.add(part(geoJelly,glass(0xff3e95,.76)),plate(0xf43e7b,3.83,.24,.54),rim(0xff84cd,3.78,.14,.866));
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
    return {toy,podium,x};
  });
  slab.add(plate(0xffffdf,4.52,.199,-.501),rim(P.sun,4.471,.115,-.427));
  for(let i=0;i<20;i++){
    const a=i/20*TAU;
    const fruit=group(slab,Math.sin(a)*3.54,1.198,Math.cos(a)*3.54);
    fruit.add(bead([0xff3153,0xffedd3,0x6f25d6,0xffedd3][i%4],0,.032,0,.19,.197,.19));
    if(i%2===0)fruit.add(bead(0x16ac67,.093,.225,0,.115,.046,.068).rotateZ(.34));
  }
  let age=10,origin=0;
  const tint=new T.Color(), strawberry=new T.Color(0xffb5ec), grape=new T.Color(0xaf94ff);
  function poke(p:Touch){
    if(age>.15)ctx.sound('boing');
    age=0; origin=clamp(p.x,-4,4);
    toys.forEach(({toy})=>toy.squash());
    s.style('land-wobble',true);
  }
  return {
    hint:()=>[{x:-2.19,y:1.22}],
    tap:poke,...swipes(.82,poke),
    tick(t,dt){
      age+=dt;
      if(age>.72&&age-dt<=.72)s.style('land-wobble',false);
      const wave=(x:number)=>{
        if(reducedMotion())return 0;
        const u=age-Math.abs(origin-x)*.075;
        return u<0?0:Math.sin(u*15)*Math.exp(-u*2.5);
      };
      const w=wave(0);
      if(age<=3+dt){
        ctx.sky(tint.copy(strawberry).lerp(grape,Math.abs(w)).getHex());
        for(let i=0;i<points.count;i++){
          const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
          const side=wave(x);
          points.setXYZ(i,x*(1+side*.063),y+side*.26,z*(1+side*.063));
        }
        points.needsUpdate=true;
        geoJelly.computeVertexNormals();
      }
      slab.scale.set(1+w*.09,1-w*.25,1+w*.09);
      slab.rotation.z=(wave(3)-wave(-3))*.077;
      for(const {podium,x} of toys){
        const d=wave(x);
        podium.position.y=1.19*slab.scale.y+slab.rotation.z*x+Math.max(0,-d)*1.39;
        podium.scale.set(1+d*.27,1-d*.41,1+d*.27);
        podium.rotation.z=d*.23+.025*Math.sin(t*2+x);
      }
    },
  };
}
