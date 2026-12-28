import * as T from 'three';
import { audio } from '../core/audio';
export { snow } from './snow';
import { world } from '../world/world';
import { P, felt, geo, heartGeo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, handle, mark, plate, rim, star, studs, shade } from './land-kit';
import { recall } from './memory';
import { sailorCap } from './sailor-cap';
import { thankYou } from './thank-you';
import { reflectedWater, swimmer } from './water-play';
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
  const sailor = recall('captain') === true ? sailorCap(duck.body) : undefined;
  if (sailor) {
    sailor.position.set(-.041,.947,.145);
    sailor.scale.setScalar(.496);
  }
  root.add(plate(0xfffbef,4.43,.22,.14),rim(0x6ce4fd,4.32,.24,.34));
  const tub = group(root,0,.21,0);
  // A pale liner and a clear side wall leave the tiny swimmer visible,
  // while the denser blue surface still covers a submerged paw.
  root.add(plate(0x91eafb,4.15,.034,.247));
  const mirror=reflectedWater('bath'), side=reflectedWater('wall');
  const pool=part(new T.CylinderGeometry(4.15,4.15,1,72,1,true),side.material,0,.5);
  const surface=part(geo.disc(4.15,72),mirror.material,0,1).rotateX(-Math.PI/2);
  surface.name='bath-mirror';surface.renderOrder=1;pool.renderOrder=2;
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
  const fish=swimmer(s);
  const trail=[.121,.093,.071].map(r=>s.bubble(root,r));
  const cap=group(bear.bear!.head,0,.334,.081);
  studs(s,cap,P.white,32,i=>{
    const r=.286*(1-i/35),a=i*2.4;
    return [r*Math.sin(a),.003+i*.009,r*Math.cos(a),.073+(i%5)*.013];
  });
  for(const [x,y,z,r] of [[.214,.128,.185,.107],[-.12,.24,.19,.139],[.082,.357,.09,.079]]){
    s.bubble(cap,r).position.set(x,y,z);
  }
  let full=false, depth=.38, swirl=0, puddle=0, suds=0, salute=0;
  let duckX=1.72;
  const swimmers=[bear,duck].map(toy=>({toy,dip:0,speed:0}));
  const wait=new Map<number,number>();
  // Reach across the bath with one hand, take turns, or press both friends
  // together. Duck blows a crown of suds over Bear, then gets one in return.
  const froth=s.batch(32,geo.ball(10),plastic(P.white,{rough:.153,glow:.2}));
  froth.name='foam-toss';
  const tint=new T.Color();
  for(let i=0;i<32;i++)froth.setColorAt(i,tint.setHex([0xd5faff,0xffe2ff,0x8fe7ff,0xfff7b6][i%4]));
  const tuft=group(duck.body,0,1.01,.18);
  tuft.name='duck-suds';
  studs(s,tuft,0xe9fdff,21,i=>{
    const r=.237*(1-i/22),a=i*2.4;
    return [r*Math.sin(a),i*.011,r*Math.cos(a),.064+(i%5)*.018];
  });
  let last=-1, echo=0, volley=0, bubbles=0;
  function toss(){
    if(volley>1)return;
    volley=2.22;
    audio.material('water',.48);
  }
  function foamGame(dt:number,still:boolean){
    echo=Math.max(0,echo-dt);
    const age=2.22-volley;
    if(volley>0){
      if(age<.57 && age+dt>=.57){suds=5;bear.squash(.49);ctx.sound('giggle',1.2);}
      if(age<1.56 && age+dt>=1.56){bubbles=4;duck.squash(.57);ctx.sound('duck',1.17);}
      volley=Math.max(0,volley-dt);
    }
    bubbles=Math.max(0,bubbles-dt);
    tuft.visible=bubbles>0;
    tuft.scale.setScalar(still?1:Math.min(1,bubbles*2.5));
    if(sailor)sailor.visible=!tuft.visible;
    froth.visible=volley>0 && !still;
    if(!froth.visible)return;
    const back=age>=1, d=duck.root.position, b=bear.root.position;
    for(let i=0;i<32;i++){
      const u=clamp((age-(back?1:0)-i*.011)/.638,0,1);
      const k=back?1-u:u;
      const high=Math.sin(Math.PI*u);
      dot.position.lerpVectors(d,b,k);
      dot.position.x+=.133*Math.sin(i*4.5)*high;
      dot.position.y+=(1-k)*(back?1.71:1.051)+k*(back?1.52:2.74)+high*(1.58+.256*Math.cos(i*2.336));
      dot.position.z+=.84+.14*Math.sin(i*1.7);
      dot.scale.setScalar((.068+.029*(i%4))*Math.min(1,high*4.7));dot.updateMatrix();
      froth.setMatrixAt(i,dot.matrix);
    }
    froth.instanceMatrix.needsUpdate=true;
  }
  // Two fingers that land together should agree on which way the water goes.
  const pats=new Map<number,boolean>();
  function bounce(index:number){
    const b=swimmers[index];
    b.speed=6.8;
    b.toy.squash(.55);
    const {x,z}=b.toy.root.position;
    spray.splash(x,z,1);
    if(!reducedMotion())mirror.ripple(x,z);
    if(index===0)suds=5;
    else salute=1;
    ctx.sound(index?'duck':'giggle');
  }
  function change(fill: boolean) {
    if(full&&!fill)fish.send();
    if(fill)fish.fill();
    full=fill; knob.rotation.z+=Math.PI/2;
    if(fill)ctx.sound('giggle'); else audio.material('water',.94);
    bear.squash(.7);duck.squash();
    if(fill)spray.splash(-1.92,-.67,.75);
    else {spray.splash(2.52,1.19,.61);suds=volley=bubbles=echo=0;}
  }
  const choose=(p: Touch)=>pats.set(p.id,p.key==='tap' || (p.key!=='plug' && !full));
  return {
    receive(kind) {
      // Hold it off one cheek so a large flower never hides both eyes.
      const stem=kind==='flower'||kind==='feather';
      return {
        action:'ride', size:.86,
        to(out) { duck.body.localToWorld(out.set(.324,.492,.55)); },
        orient(r) { if (stem) r.z=-1.14; },
        onLand(){ if (!full) change(true); bounce(1); if (kind==='duck') bounce(0); },
      };
    },
    hint:()=>full?[mark(plug,0,.64),mark(plug,0,1.92)]:[mark(knob,0,0,.369)],
    cheekHint:()=>full?[mark(bear.root,0,.91),mark(duck.root,0,.62)]:undefined,
    down(p) {
      if(!full){choose(p);audio.material('metal',.46);return;}
      const index=swimmers.findIndex(b=>b.toy.root.userData.pick===p.key);
      if(index>=0){
        if((echo>0 && index!==last)||[...wait.values()].includes(1-index))toss();
        last=index;echo=1.45;
        wait.set(p.id,index);audio.material('water',.48);return;
      }
      if(p.key===fish.key){
        fish.pat(p);
        spray.splash(fish.root.position.x,fish.root.position.z,.91);
        return;
      }
      choose(p);audio.material(p.key==='plug'?'rubber':'metal',.48);
    },
    move(p) {
      if(wait.has(p.id)){
        if(wait.get(p.id)===1){
          duckX=clamp(p.x,.91,2.18);
          if(p.dx< -1.11 && full)toss();
        }else if(p.dx>1.11 && full)toss();
        return;
      }
      if(full && p.key===fish.key){
        fish.move(p);
        return;
      }
      if(Math.abs(p.dy)>.7){
        pats.delete(p.id);
        const fill=p.key==='tap'||(p.key!=='plug'&&p.dy>0);
        if(fill!==full)change(fill);
      }
    },
    up(p,cancelled){
      fish.release(p);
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
      drop.visible=!flow&&!fish.peeking;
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
      if (sailor) {
        // Duck dips out from under the cap. It catches up just after his splash.
        salute=Math.max(0,salute-1.68*dt);
        const hop=still?0:Math.sin(Math.PI*salute);
        sailor.position.y=.947+hop*.232-Math.min(swimmers[1].dip,0)*.36;
        sailor.rotation.z=.145-.392*hop+(held[1] ? .19 : 0);
      }
      foamGame(dt,still);
      mirror.tick(t,dt,depth,bear.root,duck.root);
      side.tick(t,dt,depth,bear.root,duck.root);
      const f=fish.root.position;
      if(fish.tick(t,dt,depth,still) && full){
        spray.splash(f.x,f.z,.86);
        mirror.ripple(f.x,f.z);
      }
      trail.forEach((bubble,i)=>{
        const u=(i/3+t*.73)%1;
        bubble.visible=fish.underwater && fish.root.scale.x>.36;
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
  if (recall('quilt') === true) {
    const heart=group(patch,0,-.024,.09);
    heart.name='quilt-heart';
    thankYou(heart);
    heart.scale.setScalar(.48);
    patch.add(bead(0x322191,0,0,0,.433,.411,.081));
    studs(s,patch,P.cream,16,i=>{
      const a=i*TAU/16;
      return [.374*Math.cos(a),.357*Math.sin(a),.043,.043,.015,.013,a+Math.PI/2];
    });
  } else patch.add(bead(0x322191,0,0,0,.314,.313,.081),star(0,0,.091,.469));
  handle(patch,0,0,.05,.48,.395,.14);
  let fold=.129,goal=.129,held:number|undefined,start=0,last=-1;
  return {
    quilt,patch,
    tuck(){if(held===undefined)goal=.88;},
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
        return goal===1;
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
  moon.name='crescent';
  handle(moon,-.227,.032,0,1.07,1.103,.344);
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
  const pats=new Map<number,'pat'|'sleep'|'wake'>();
  const kiss=part(heartGeo(),plastic(0xff6e9a,{glow:.27}));
  kiss.name='goodnight-kiss';
  root.add(kiss);
  let previous=-1,age=3;
  function settle(x:number,tucked=false) {
    // One extra pat feels like tucking in, even if a hand lands wide.
    // The moon and a big upward sweep are the two ways back to morning.
    if(!tucked){
      cover.tuck();
      if(age>.37)audio.material('breath',.51);
    }
    age=0;
    kiss.position.x=x>.56?1.35:-1.324;
  }
  function set(next:number) {
    if(target!==next)audio.chime(next?'nap':'wake');
    target=next;
    if(!next)age=3;
    bear.look({sleep:!!next});duck.look({sleep:!!next});
  }
  return {
    hint:()=>target?[mark(moon,-.69,.09)]:[mark(sun.root,0,.91),mark(sun.root,0,-.62)],
    down(p){
      if(target && p.key==='quilt')cover.hold(p);
      else if(target && p.key.startsWith('star'))twinkle(p);
      else if(target && p.key==='lamp'){dim=!dim;audio.material('metal',dim?.36:.58);}
      else pats.set(p.id,target?(p.key==='moon'?'wake':'pat'):'sleep');
    },
    move(p){
      if(p.key==='quilt')cover.drag(p);
      else if(!p.key.startsWith('star') && (p.dy<-.73||p.dy>1.12)) {
        pats.delete(p.id);
        set(p.dy<0?1:0);
      }
    },
    up(p,cancelled){
      const next=pats.get(p.id);
      pats.delete(p.id);
      if(!cancelled && next!==undefined){
        if(next!=='pat')set(Number(next==='sleep'));
        else if(target)settle(p.x);
      }
      if(p.key==='quilt'&&cover.release(p,cancelled)&&target)settle(p.x,true);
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
      age+=dt;
      kiss.visible=!!target && age<1.52;
      if(kiss.visible) {
        const u=still?.47:age/1.52;
        kiss.position.set(kiss.position.x,(kiss.position.x>0?3.27:4.038)+u*.787,.81);
        kiss.scale.setScalar(.456*Math.min(1,u*5,(1-u)*4));
        kiss.rotation.z=.27*Math.sin(u*TAU);
      }
      const nestle=still||age>.93?0:Math.sin(Math.PI*age/.93);
      duck.root.position.y=.913-.118*nestle;
      bear.root.position.y=.914-.109*nestle;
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
