import * as T from 'three';
import { audio } from '../core/audio';
import { cast } from '../world/craft';
import { world } from '../world/world';
import { P, felt, geo, glass, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, handle, mark, plate, rim, star, swipes, studs, shade } from './land-kit';
import type { Activity, Touch } from './types';

/** The rim of a splash opens into droplets. A ring follows the displaced
 * water, even when the plug is pulled before the droplets fall back. */
function splashes(s:Scene) {
  const count=16;
  const pool=Array.from({length:3},()=>({x:0,z:0,age:2,force:0}));
  const beads=s.batch(pool.length*count,geo.ball(10),plastic(0xabf5ff,{glow:.18}));
  const ripples=s.batch(pool.length,geo.ring(1,.025,32),plastic(0xe2ffff));
  const pin=new T.Object3D();
  let next=0;
  return {
    splash(x:number,z:number,force:number){
      const b=pool[next++%pool.length];
      b.x=x;b.z=z;b.force=force;b.age=0;
    },
    tick(dt:number,level:number){
      let drops=0,waves=0;
      for(const b of pool){
        b.age+=dt;
        if(b.age>=.77||reducedMotion())continue;
        const {x,z,age,force}=b;
        const radius=.24+age*2.38;
        pin.position.set(x,level+.055,z);
        pin.scale.set(radius,radius,1-age/.77);
        pin.rotation.set(Math.PI/2,0,0);pin.updateMatrix();
        ripples.setMatrixAt(waves++,pin.matrix);
        for(let i=0;i<count;i++){
          const a=i*TAU/count;
          const vy=(4.9+(i*7%5)*.73)*force;
          const y=age*(vy-age*10.5);
          if(y<=0)continue;
          const r=.643+age*(1.31+(i%3)*.49);
          const size=.056+(i%4)*.018;
          pin.position.set(x+r*Math.cos(a),level+y,z+r*Math.sin(a));
          pin.scale.set(size,size*(1+Math.abs(vy-21*age)*.13),size);
          pin.rotation.set(Math.sin(a)*.54,0,-Math.cos(a)*.54);pin.updateMatrix();
          beads.setMatrixAt(drops++,pin.matrix);
        }
      }
      ripples.count=waves;beads.count=drops;
      ripples.visible=!!waves;beads.visible=!!drops;
      if(waves)ripples.instanceMatrix.needsUpdate=true;
      if(drops)beads.instanceMatrix.needsUpdate=true;
    },
  };
}

export function bath(s: Scene): Activity {
  const { root,ctx } = s;
  const bear = s.toy(1,1.93,-.38,.25,-.24);
  const duck = s.toy(11,1.65,1.64,.34,.82);
  root.add(plate(0xfffbef,4.43,.22,.14),rim(0x6ce4fd,4.32,.24,.34));
  const tub = group(root,0,.21,0);
  // A pale liner and a clear side wall leave the tiny swimmer visible,
  // while the denser blue surface still covers a submerged paw.
  root.add(plate(0x91eafb,4.15,.034,.247));
  const pool=part(new T.CylinderGeometry(4.15,4.15,1,72,1,true),glass(0x8be4fd,.215),0,.5);
  const surface=part(geo.disc(4.15,72),glass(0x1ccfff,.48),0,1).rotateX(-Math.PI/2);
  pool.castShadow=surface.castShadow=false;
  tub.add(pool,surface);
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
  handle(plug,0,.601,0,.527,.577,.17);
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
  const spray=splashes(s);
  // The last bit of water reveals a surprise beneath the rubber duck.
  const fish=s.toy(13,1.38,0,.28,2.43);
  fish.root.visible=false;
  handle(fish.root,0,.431,0,.679,.551,.713);
  const trail=[.121,.093,.071].map(r=>s.bubble(root,r));
  const cap=group(bear.bear!.head,0,.334,.081);
  studs(s,cap,P.white,32,i=>{
    const r=.286*(1-i/35),a=i*2.4;
    return [r*Math.sin(a),.003+i*.009,r*Math.cos(a),.073+(i%5)*.013];
  });
  for(const [x,y,z,r] of [[.214,.128,.185,.107],[-.12,.24,.19,.139],[.082,.357,.09,.079]]){
    s.bubble(cap,r).position.set(x,y,z);
  }
  let full=false, depth=.38, swirl=0, puddle=0, suds=0;
  let leap=2, lead=0, fishX=0, duckX=1.72;
  const swimmers=[bear,duck].map(toy=>({toy,dip:0,speed:0}));
  const wait=new Map<number,number>();
  // Two fingers that land together should agree on which way the water goes.
  const pats=new Map<number,boolean>();
  function bounce(index:number){
    const b=swimmers[index];
    b.speed=6.8;
    b.toy.squash(.55);
    const {x,z}=b.toy.root.position;
    spray.splash(x,z,1);
    if(index===0)suds=5;
    ctx.sound(index?'duck':'giggle');
  }
  function change(fill: boolean) {
    full=fill; knob.rotation.z+=Math.PI/2;
    if(fill)ctx.sound('giggle'); else audio.material('water',.94);
    bear.squash(.7);duck.squash();
    if(fill)spray.splash(-1.92,-.67,.75);
    else {spray.splash(2.52,1.19,.61);suds=0;}
  }
  const choose=(p: Touch)=>pats.set(p.id,p.key==='tap' || (p.key!=='plug' && !full));
  return {
    receive:kind=>({
      action:'ride',size:.89,
      to(out) { duck.body.localToWorld(out.set(.17,.68,.605)); },
      onLand(){ if (!full) change(true); bounce(1); if (kind==='duck') bounce(0); },
    }),
    hint:()=>full?[mark(plug,0,.64),mark(plug,0,1.92)]:[mark(knob,0,0,.369)],
    down(p) {
      if(!full){choose(p);audio.material('metal',.46);return;}
      const index=swimmers.findIndex(b=>b.toy.root.userData.pick===p.key);
      if(index>=0){wait.set(p.id,index);audio.material('water',.48);return;}
      if(p.key===fish.root.userData.pick){
        leap=0;lead=2;fishX=fish.root.position.x;
        fish.squash(.62);audio.material('water',.81);
        spray.splash(fishX,fish.root.position.z,.91);
        return;
      }
      choose(p);audio.material(p.key==='plug'?'rubber':'metal',.48);
    },
    move(p) {
      if(wait.has(p.id)){
        if(wait.get(p.id)===1)duckX=clamp(p.x,.91,2.18);
        return;
      }
      if(full && p.key===fish.root.userData.pick){
        fishX=clamp(p.x,-2.26,2.26);lead=2;
        return;
      }
      if(Math.abs(p.dy)>.7){
        pats.delete(p.id);
        const fill=p.key==='tap'||(p.key!=='plug'&&p.dy>0);
        if(fill!==full)change(fill);
      }
    },
    up(p,cancelled){
      const fill=pats.get(p.id);
      pats.delete(p.id);
      if(!cancelled && fill!==undefined)change(fill);
      const index=wait.get(p.id);
      wait.delete(p.id);
      if(index!==undefined && !cancelled && full)bounce(index);
    },
    tick(t,dt) {
      const still=reducedMotion();
      const goal=full?1.92:.065;
      depth = still ? goal : T.MathUtils.damp(depth,goal,1.25,dt);
      const flow=full && depth<goal-.03;
      const drainSpeed=full?0:clamp((depth-.09)*3,0,1);
      if(!still) swirl+=dt*drainSpeed*4.76;
      puddle=T.MathUtils.damp(puddle,full?0:1,7,dt);
      tub.scale.y=depth;
      spray.tick(dt,depth+.21);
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
      const held=[false,false];
      for(const i of wait.values())held[i]=true;
      swimmers.forEach((b,i)=>{
        const target=held[i]&&full?-Math.min(.72,depth*.54):0;
        if(still){b.dip=0;b.speed=0;return;}
        const above=b.dip>0;
        for(let n=0;n<3;n++){
          b.speed+=((target-b.dip)*84-b.speed*6.8)*dt/3;
          b.dip+=b.speed*dt/3;
        }
        if(above && b.dip<=0 && b.speed< -1.1 && full)audio.material('water',-b.speed*.29);
      });
      suds=Math.max(0,suds-dt);
      cap.visible=suds>0;bear.bear!.crown.visible=!cap.visible;
      cap.scale.setScalar(still?1:Math.min(1,suds*3)*(1+.045*Math.sin(t*6)));
      bear.root.position.y=.23+.8*depth+.055*Math.sin(3*t)+swimmers[0].dip;
      bear.root.rotation.z=Math.sin(2.7*t)*.09;
      if(!held[1])duckX=T.MathUtils.damp(duckX,1.53+.493*Math.cos(swirl),4.8,dt);
      duck.root.position.set(duckX,.21+depth*.91+.059*Math.sin(2*t)+swimmers[1].dip,.23+.84*Math.sin(swirl));
      duck.root.rotation.y=-.45-.34*Math.cos(t*1.5)+Math.sin(swirl)*.61;
      if(leap<.78 && leap+dt>=.78 && full)spray.splash(fish.root.position.x,fish.root.position.z,.86);
      leap+=dt;lead=Math.max(0,lead-dt);
      const jump=still||leap>=.78?0:Math.sin(Math.PI*leap/.78);
      const size=T.MathUtils.smoothstep(depth,.58,1.58);
      const f=fish.root.position;
      const aim=lead?fishX:2.03*Math.sin(t*1.02);
      f.x=T.MathUtils.damp(f.x,aim,lead?12:5,dt);
      f.y=.274+.057*depth+.071*Math.sin(t*3.6)+jump*2.38;
      f.z=3.16-.126*f.x*f.x;
      fish.root.scale.setScalar(size*1.39);
      fish.root.rotation.y=T.MathUtils.damp(fish.root.rotation.y,clamp((aim-f.x)*3,-.957,.957),7,dt);
      fish.root.rotation.z=jump*Math.cos(leap*4)*1.35;
      fish.root.visible=size>.01;
      trail.forEach((bubble,i)=>{
        const u=(i/3+t*.73)%1;
        bubble.visible=size>.27 && !jump;
        bubble.position.set(f.x+.67*Math.sin(fish.root.rotation.y)+u*.23,f.y+.62+u,f.z+.34);
      });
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
  // Packing the snow takes several taps or one generous sweep. This little
  // friend grows out of the snowbank and tips his hat on the next shake.
  const snowman=group(globe,1.427,1.02,1.06);
  snowman.rotation.y=-.35;
  const snowballs=[.419,.34,.309].map((r,i)=>{
    const ball=group(snowman,0,[.359,.876,1.357][i],0);
    ball.add(bead(P.white,0,0,0,r));
    ball.scale.setScalar(0);
    return ball;
  });
  const topHat=group(snowballs[2],0,.235);
  topHat.add(cast('snowman-hat',g=>{
    g.add(plate(P.ink,.364,.086,.036),part(geo.cyl(.236,.209,.294),plastic(P.ink),0,.2),
      plate(P.red,.231,.093,.133),star(0,.145,.233,.128));
  }));
  snowballs[2].add(cast('snowman-face',g=>{
    for(const d of [-1,1])g.add(bead(P.ink,.115*d,.075,.284,.04,.052,.043),
      bead(P.pink,.174*d,-.026,.252,.058,.029,.026));
    g.add(part(geo.cone(.071,.246,16),plastic(0xf9670e),0,.001,.405).rotateX(Math.PI/2),
      part(geo.smile(),plastic(P.ink),0,-.082,.302,.055).rotateZ(Math.PI));
  }));
  snowballs[1].add(cast('snowman-scarf',g=>{
    g.add(rim(0x056ae0,.218,.069,.248),
      part(geo.box(.126,.334,.086,.041),plastic(P.blue),.161,.133,.278).rotateZ(.31));
    for(const y of [.108,-.074])g.add(bead(P.ink,0,y,.331,.044));
  }));
  const arms=[-1,1].map(d=>{
    const arm=group(snowballs[1],.252*d,.045,0);
    arm.add(part(geo.cyl(.032,.04,.416,8),plastic(P.brown),0,.201),
      bead(P.red,0,.43,0,.091,.127,.094),bead(P.red,.078*d,.404,0,.057));
    return arm;
  });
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
  let speed=0,spin=0,clock=0,packed=0,fresh=0,tip=1;
  function gust(dir:number) {
    if(Math.abs(speed)<2)ctx.sound('giggle');
    else if(Math.sign(speed)!==dir)audio.material('glass',.52);
    speed=dir*7;bear.squash(.53);
    if(packed===3 && tip>.57)tip=0;
    packed=Math.min(3,packed+1);fresh=7;
  }
  return {
    hint:()=>[mark(globe,1.65,3,2.37),mark(globe,-1.65,3,2.37)],
    ...swipes(.58,p=>gust(p.x>0?-1:1),(_p,dx)=>gust(dx<0?-1:1)),
    tick(t,dt){
      speed*=Math.exp(-dt*.86);
      const k=Math.min(1,Math.abs(speed)*.5);
      const still=reducedMotion();
      if(!still){clock+=dt*(1+k*2);spin+=dt*(speed+.09);}
      fresh=Math.max(0,fresh-dt);tip+=dt;
      if(!fresh)packed=0;
      snowman.visible=!!packed||snowballs[0].scale.x>.012;
      for(const [i,ball] of snowballs.entries()){
        const goal=packed>i?1:0;
        const scale=still?goal:T.MathUtils.damp(ball.scale.x,goal,13,dt);
        ball.visible=scale>.012;
        ball.scale.setScalar(scale);
      }
      arms.forEach((arm,i)=>{arm.rotation.z=(i?-1:1)*(.835+Math.sin(t*9)*k*.47);});
      const toss=still?0:Math.sin(Math.PI*clamp(tip/.64,0,1));
      topHat.position.y=.235+toss*.683;
      topHat.rotation.z=-.081-.39*toss;
      uniforms.clock.value=clock;uniforms.gust.value=k;uniforms.spin.value=spin;
      globe.rotation.z=Math.sin(t*8)*.06*k;
      rig.head.rotation.x=-.15-.4*k;
      tongue.visible=k>.12;
      tongue.scale.y=.092*k;
    },
    dispose(){geometry.dispose();material.dispose();},
  };
}

function blanket(s:Scene){
  const quilt=group(s.root,.493,0,0,'quilt');
  quilt.visible=false;
  const fabric=felt(P.white).clone();
  fabric.vertexColors=true;fabric.side=T.DoubleSide;
  const cloth=part(new T.PlaneGeometry(4.59,1,72,24),fabric);
  quilt.add(cloth);
  const {position,uv}=cloth.geometry.attributes;
  const shades=[0x5246cb,0x8a77e9,0x7160da,0x577dee];
  const rgb=new Float32Array(position.count*3),colour=new T.Color();
  const tufts=new Float32Array(position.count);
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    const edge=v>.846||u<.033||u>.967||v<.046;
    const square=(Math.floor(u*7.995)+Math.floor(v*2.38)*3)%4;
    tufts[i]=Math.abs(Math.sin(u*8*Math.PI)*Math.sin(v*2.38*Math.PI));
    colour.setHex(edge?0xffeed2:shades[square]).multiplyScalar(.847+.153*tufts[i]).toArray(rgb,i*3);
  }
  cloth.geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
  const patch=group(quilt,0,1.2,1.593);
  patch.add(bead(0x322191,0,0,0,.314,.313,.081),star(0,0,.091,.469));
  handle(patch,0,0,.05,.48,.395,.14);
  let fold=.129,goal=.129,held:number|undefined,start=0,last=-1;
  return {
    quilt,patch,
    drag(p:Touch){
      if(held===p.id)goal=clamp(start+p.dy,.05,1);
    },
    hold(p:Touch){held=p.id;start=fold;audio.material('brush',.51);},
    release(p:Touch,cancelled:boolean){
      if(held!==p.id)return;
      held=undefined;
      if(cancelled)goal=start;
      else {
        goal=Math.abs(p.dy)<.23?Number(start<.72):Number(goal>.51);
        audio.material(goal?'breath':'brush',.76);
      }
    },
    tick(visible:boolean,dt:number){
      if(visible && !quilt.visible)goal=.52;
      quilt.visible=visible;
      if(!visible){fold=.129;return;}
      fold=reducedMotion()?goal:T.MathUtils.damp(fold,goal,held===undefined?6.6:16,dt);
      if(Math.abs(last-fold)<.0007)return;
      last=fold;
      // Raise the padded binding over two different-sized sleepers. The
      // stitches lie in shallow channels while the squares puff outward.
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),u=uv.getX(i),v=uv.getY(i);
        const arch=Math.exp(-((x+1.124)**2)*1.26)+.52*Math.exp(-((x-1.09)**2)*1.77);
        const lip=v>.84?Math.sin((v-.84)*Math.PI/.16)*.072:0;
        position.setY(i,.784+v*(.421+fold*(.58+.467*arch))+.017*v*Math.sin(u*TAU*8));
        position.setZ(i,1.57-.255*v+.059*tufts[i]+.085*Math.sin(v*Math.PI)+lip);
      }
      position.needsUpdate=true;cloth.geometry.computeVertexNormals();
      patch.position.y=1.04+.357*fold;
      patch.scale.setScalar(.77+.23*fold);
    },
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
  moon.add(part(geo.smile(),plastic(P.ink),-.72,.144,.259,.089).rotateZ(Math.PI),
    bead(P.pink,-.823,-.017,.253,.102,.051,.029),
    part(geo.smile(),plastic(P.ink),-.599,-.101,.256,.067).rotateZ(Math.PI));
  const stars=[[-4,2.2],[-3.65,2.8],[-3.8,5.2],[-2.03,5.43],[-1.04,4.65],[.13,5.25],
    [.8,2.4],[1.14,4.49],[1.43,3.41],[2.57,3.53],[2.13,5.26],[3.16,4.52],
    [3.55,2.51],[4.05,3.76],[4.1,5.27]].map(([x,y],i)=>{
    const m=star(x,y,-2.11,.23+(i%4)*.116);
    m.userData.pick='star'+i;
    handle(m,0,0,0,.978,.975,.472);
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
  const cover=blanket(s);
  const trail=s.batch(12,starGeo(),plastic(0xffdf39,{glow:.63}));
  const pin=new T.Object3D();
  const source=at(0,0),destination=at(-2.422,1.731,.63);
  let shoot=2;
  function twinkle(p:Touch){
    const star=stars.find(m=>m.userData.pick===p.key);
    if(!star)return;
    source.copy(star.position);shoot=0;
    audio.material('glass',.41+star.position.y*.064);
  }
  const light=new T.PointLight(0xffc854,0,6);light.position.set(-2.01,1.74,1.26);root.add(light);
  // A point light changes the shader for every lit material, even at zero
  // intensity. Draw the day with the usual lighting and queue the lamp's
  // shaders together before the child pulls down the sun.
  light.visible=false;
  requestAnimationFrame(()=>{
    if(ctx.gone() || !world.ok || light.visible)return;
    light.visible=true;
    try { world.renderer.compile(world.scene,world.camera); }
    finally { light.visible=false; }
  });
  let amount=0, target=0, dim=false;
  const tint=new T.Color(), day=new T.Color(0x72dbff), nightColor=new T.Color(0x171656);
  const pats=new Map<number,number>();
  let previous=-1;
  function set(next:number) {
    if(target!==next)audio.chime(next?'nap':'wake');
    target=next;
    bear.look({sleep:!!next});duck.look({sleep:!!next});
  }
  return {
    hint:()=>target?[mark(moon,-.69,.09)]:[mark(sun.root,0,.91),mark(sun.root,0,-.62)],
    down(p){
      if(target && p.key==='quilt')cover.hold(p);
      else if(target && p.key.startsWith('star'))twinkle(p);
      else if(target && p.key==='lamp'){dim=!dim;audio.material('metal',dim?.36:.58);}
      else pats.set(p.id,1-target);
    },
    move(p){
      if(p.key==='quilt')cover.drag(p);
      else if(!p.key.startsWith('star') && Math.abs(p.dy)>.73) {
        pats.delete(p.id);
        set(p.dy<0?1:0);
      }
    },
    up(p,cancelled){
      const next=pats.get(p.id);
      pats.delete(p.id);
      if(!cancelled && next!==undefined)set(next);
      if(p.key==='quilt')cover.release(p,cancelled);
    },
    tick(t,dt){
      amount=reducedMotion()?target:T.MathUtils.damp(amount,target,3.7,dt);
      const color=tint.copy(day).lerp(nightColor,amount).getHex();
      if(color!==previous){ctx.sky(color);previous=color;}
      const k=amount;
      sun.root.position.y=2.73-3*k;
      sun.root.scale.setScalar(2.18*(1-k));sun.root.visible=k<.99;
      moon.position.y=.64+3.24*k; moon.scale.setScalar(k);moon.visible=k>.01;
      lamp.visible=pj.visible=cap.visible=duckCap.visible=k>.46;
      cover.tick(lamp.visible,dt);
      shoot+=dt;
      const still=reducedMotion();
      trail.visible=lamp.visible && !still && shoot<1.12;
      if(trail.visible){
        for(let i=0;i<trail.count;i++){
          const u=clamp((shoot-i*.032)/.761,0,1);
          pin.position.lerpVectors(source,destination,u);
          pin.position.y+=.58*Math.sin(u*Math.PI);
          pin.position.z+=2.15*Math.sin(u*Math.PI);
          pin.scale.setScalar(Math.sin(u*Math.PI)*(i===0?.472:.211-i*.013));
          pin.rotation.z=u*TAU;
          pin.updateMatrix();trail.setMatrixAt(i,pin.matrix);
        }
        trail.instanceMatrix.needsUpdate=true;
      }
      const glow=still?Number(shoot<.5):Math.max(0,1-Math.abs(shoot-.801)*2.36);
      lamp.scale.setScalar((dim?.576:.812)+glow*.126);
      bear.bear!.crown.visible=k<=.46;
      bear.bear!.right.rotation.z=.6*(1-k);
      light.intensity=((dim?.64:8)+glow*6)*k;
      light.visible=light.intensity>0;
      for(const [i,m] of stars.entries()) {
        m.visible=k>.01;
        m.scale.setScalar(k*(.23+(i%4)*.116)*(.91+.18*Math.sin(i+t*3)));
        m.rotation.z=Math.sin(t+i)*.25;
      }
    },
  };
}
