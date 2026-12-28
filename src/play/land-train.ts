import { bellColours, pattern } from './pegs';
import * as T from 'three';
import { audio } from '../core/audio';
import { cast, turned } from '../world/craft';
import { P, confetti, geo, part, plastic, reducedMotion } from '../world/kit';
import { makeToy } from '../world/toys';
import { Scene, TAU, at, bead, clamp, colors, group, handle, mark, plate, rim, shade, star, studs, cord } from './land-kit';
import type { Activity, Touch } from './types';

const rx=3.43, rz=2.79;

function railway(s: Scene) {
  const track=group(s.root,0,0,0,'track');
  // Custom rail geometry has an independent draw range as the track unfurls.
  const rails=[-.377,.377].map(offset=>{
    const rail=part(new T.TorusGeometry(1,.019,10,96),plastic(P.ink),0,.19,0,rx+offset,rz+offset,3.61);
    rail.rotation.x=Math.PI/2;
    // Order triangles by sleeper, rather than by the rows around a tube's cross-section.
    const ordered:number[]=[], index=rail.geometry.index!.array;
    for(let i=0;i<96;i++) for(let side=0;side<10;side++){
      const start=(side*96+i)*6;
      for(let k=0;k<6;k++)ordered.push(index[start+k]);
    }
    rail.geometry.setIndex(ordered);
    rail.geometry.setDrawRange(0,0);
    track.add(rail); return rail;
  });
  const sleepers=s.batch(42,new T.BoxGeometry(.21,.126,.95),plastic(0xd17f3c),track);
  const stamp=new T.Object3D();
  for(let i=0;i<42;i++){
    const a=i/42*TAU;
    stamp.position.set(rx*Math.cos(a),.091,rz*Math.sin(a));
    stamp.rotation.y=Math.atan2(rz*Math.cos(a),rx*Math.sin(a));
    stamp.updateMatrix();
    sleepers.setMatrixAt(i,stamp.matrix);
  }
  return (k:number)=>{
    sleepers.count=Math.floor(42*k);
    for(const rail of rails)rail.geometry.setDrawRange(0,Math.floor(96*k)*60);
  };
}

function platform(s: Scene) {
  const station=group(s.root,0,.025,-.36);
  station.add(cast('ticket-platform',g=>{
    g.add(part(geo.box(4.32,.74,1.69,.139),plastic(0x0873c9),0,.36),
      part(geo.box(4.43,.184,1.79,.091),plastic(P.sun),0,.751),
      part(geo.box(4.36,.132,1.73,.064),plastic(0x133894),0,.115),
      part(geo.box(4.76,.225,1.641,.111),plastic(0xde163a),0,3.261,-.519));
    for(const d of [-1,1]){
      const pillar=group(g,d*1.89,.837,-.62);
      pillar.add(part(geo.cyl(.097,.114,2.41),plastic(P.cream),0,1.177),plate(0x1786d5,.181,.401,.174),
        rim(P.sun,.152,.043,.386),plate(0x1786d5,.168,.276,2.131),rim(P.sun,.151,.036,2.014));
      cord(pillar,0x1772ce,.079,[at(0,1.84),at(.13*d,2.14),at(.38*d,2.31),at(.52*d,3.05),at(.75*d,3.29),at(1.18*d,3.29)]);
      cord(pillar,0x1772ce,.055,[at(0,1.84),at(-.19*d,2.19),at(-.57*d,2.34)]);
      pillar.add(part(geo.ring(.203,.048,18),plastic(P.sun),.784*d,3.039));
      for(let j=1;j<=3;j++)g.add(star(j*.59*d,.36,.86,.194,P.cream));
    }
    g.add(star(0,.36,.86,.286));
  }));
  station.add(cast('station-awning',g=>{
    for(let j=0;j<11;j++){
      const material=plastic(j%2?P.white:P.red);
      g.add(part(geo.cyl(.212,.212,1.637,12),material,(j-5)*.41,3.366,-.506).rotateX(Math.PI/2),
        part(geo.ball(12),material,(j-5)*.41,3.211,.278,.212,.252,.116));
    }
  }));

  // A striped semaphore blade pivots down for a clear line. The coloured
  // lens makes the change visible even when the passing train hides the post.
  const post=group(station,-3.035,4.095,-.62,'signal');
  handle(post,0,0,0,.55,.55,.2);
  post.add(cast('semaphore',g=>{
    g.add(part(geo.cyl(.407,.407,.264,28),plastic(P.ink)).rotateX(Math.PI/2),
      part(geo.ring(.338,.049,28),plastic(P.sun),0,0,.14),
      bead(P.sun,0,.364,0,.116));
  }));
  const blade=group(post,0,0,-.115);
  blade.add(cast('semaphore-blade',g=>{
    g.add(part(geo.box(1.28,.338,.157,.07),plastic(P.red),-.633),
      part(geo.box(.209,.349,.171,.041),plastic(P.cream),-.905));
  }));
  const stop=plastic(0xff0824,{glow:.52}), go=plastic(0x0ddd61,{glow:.58});
  const lamp=part(geo.ball(20),stop,0,0,.116,.269,.269,.154);
  post.add(lamp);

  // A brass bell with a flared lip, an independently suspended clapper and
  // a loop big enough to pull with a thumb on a small phone.
  const bell=group(station,3.043,4.096,-.62,'bell');
  bell.scale.setScalar(1.09);
  bell.add(cast('platform-bell',g=>{
    g.add(turned(0xffb50b,[[0,-.51],[.38,-.64],[.446,-.632],[.45,-.576],
      [.389,-.534],[.317,-.402],[.287,-.202],[.246,-.119],[.155,-.066],[0,-.047]]),
      rim(0xffe365,.371,.034,-.498),plate(P.ink,.105,.182,.018),bead(P.sun,0,.111,0,.122));
  },'brass'));
  const rope=group(bell,0,-.51);
  const line=plate(P.cream,.048,.57,-.345);
  rope.add(bead(0xf97815,0,-.123,0,.157),line);
  const ring=group(rope,0,-.784);
  handle(ring,0,.14,0,.438,.69,.19);
  ring.add(cast('bell-pull',g=>{
    g.add(bead(P.sun,0,.233,0,.113),part(geo.ring(.224,.084,24),plastic(P.red)));
  }));
  const whistle=group(station,0,3.806,.41,'whistle');
  whistle.add(cast('station-clock',g=>{
    g.add(part(geo.cyl(.627,.627,.264,32),plastic(P.ink)).rotateX(Math.PI/2),
      part(geo.cyl(.57,.57,.134,32),plastic(P.cream),0,0,.108).rotateX(Math.PI/2),
      part(geo.ring(.574,.08,32),plastic(P.sun),0,0,.156),
      bead(P.red,0,0,.279,.086));
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      g.add(bead(P.blue,.426*Math.sin(a),.426*Math.cos(a),.177,i%3?.035:.059));
    }
  }));
  const hands=[.143,.186].map((r,i)=>{
    const pivot=group(whistle,0,0,.201+i*.038);
    pivot.add(part(geo.box(.067,r*2,.046,.022),plastic(P.ink),0,r));
    return pivot;
  });
  return {bell,rope,line,ring,whistle,hands,lamp,stop,go,blade};
}

export function train(s: Scene): Activity {
  const {root,ctx}=s;
  const layTrack=railway(s);
  const {bell,rope,line,ring:loop,whistle,hands,lamp,stop,go,blade}=platform(s);
  // Drive the engine's crank and wheels by distance rolled, even in reverse.
  const engine=makeToy(8);
  const loco=engine.root;
  loco.userData.pick='choo';
  loco.scale.setScalar(1.68);
  root.add(loco);
  const cars=[1,11,18].map((id,i)=>{
    const color=[P.blue,P.red,0x1daa6e][i];
    const cart=group(root,0,0,0,'wagon'+i);
    cart.add(part(geo.box(.81,.296,1.113,.091),plastic(color),0,.356),
      part(geo.box(.84,.092,1.12,.043),plastic(P.sun),0,.238));
    cart.add(cast('station-bogie',g=>{
      for(const d of [-1,1]) {
        g.add(star(.44*d,.535,0,.345).rotateY(Math.PI/2*d));
        for(const z of [-.33,.33]){
          g.add(part(geo.cyl(.175,.175,.133,16),plastic(P.ink),.351*d,.179,z).rotateZ(Math.PI/2),
            part(geo.ball(10),plastic(P.sun),.426*d,.179,z,.04,.083,.083));
        }
      }
    }));
    for(const d of [-1,1])cart.add(part(geo.box(.115,.4,1.13,.05),plastic(color),d*.381,.58));
    const x=(i-1)*1.21;
    const rider=s.toy(id,i===0?1.06:1.27,x,.869,-.26);
    const joint=part(geo.cyl(.067,.067,1,10),plastic(P.ink));
    root.add(joint);
    return {cart,rider,x,joint,a:0,hop:1};
  });
  const axis=at(0,1), segment=at(0,0), stamp=new T.Object3D();
  const steam=s.batch(14,geo.ball(12),plastic(P.white));
  const puffs=Array.from({length:steam.count},()=>({origin:at(0,0),age:2,size:0,color:new T.Color()}));
  let nextPuff=0, untilPuff=0;
  let time=0, angle=.9, boost=0, board=-1, toots=0, paused=false;
  let speed=0, wheels=1000, lastAngle=angle, rainbow=0, bellTime=10, pull=0;
  let tug:number|undefined;
  let drag:{id:number; start:number; previous:number; age:number; moved:boolean}|undefined;
  let clear:ReturnType<typeof confetti>|undefined;
  const aboard=1.85;
  const tangent=(a:number)=>Math.hypot(rx*Math.sin(a),rz*Math.cos(a));
  function place(object:T.Object3D,a:number) {
    object.position.set(rx*Math.cos(a),.255,rz*Math.sin(a));
    object.rotation.y=Math.atan2(rx*Math.sin(a), -rz*Math.cos(a));
  }
  function toot() {
    paused=false;
    if(toots<=0){
      ctx.sound('train');
      if(time>=1){
        clear?.();
        clear=confetti(root,at(0,3.6,-.5),{n:12,power:1.6,stars:true});
      }
    }
    toots=.21; boost=1;engine.squash(.5);
    if(board<0)board=0;
  }
  function ring() {
    if(bellTime>.16)audio.bell(904,.17,1.65);
    bellTime=0; rainbow=4.2; untilPuff=0;
    cars.forEach((car,i)=>{car.hop=-i*.15;});
    if(board<0)board=0;
  }
  function smoke(dt:number,still:boolean) {
    steam.visible=!still||!!rainbow;
    if(still){
      if(!rainbow)return;
      steam.count=colors.length;
      for(let i=0;i<colors.length;i++){
        stamp.position.set(0,1.76+i*.291,.467).applyQuaternion(loco.quaternion).add(loco.position);
        stamp.position.x-=i*i*.041;
        stamp.scale.setScalar(.187);
        stamp.updateMatrix();
        steam.setMatrixAt(i,stamp.matrix);
        steam.setColorAt(i,puffs[i].color.setHex(colors[i]));
      }
      steam.instanceMatrix.needsUpdate=true;
      steam.instanceColor!.needsUpdate=true;
      return;
    }
    untilPuff-=dt;
    if(untilPuff<=0){
      const b=puffs[nextPuff%puffs.length];
      // Record the chimney position at emission. A puff then hangs in the
      // air while the engine pulls away, rather than turning with the track.
      b.origin.set(0,.931*engine.body.scale.y,.275*engine.body.scale.z)
        .multiplyScalar(loco.scale.x).applyQuaternion(loco.quaternion).add(loco.position);
      b.age=0;
      b.color.setHex(rainbow?colors[nextPuff%colors.length]:P.white);
      b.size=rainbow?.287:.167+boost*.082;
      nextPuff++;
      untilPuff=rainbow?.103:.263-.063*Math.min(2,Math.abs(speed));
    }
    let n=0;
    puffs.forEach((b,i)=>{
      b.age+=dt;
      const f=b.age/1.38;
      if(f>=1)return;
      stamp.position.copy(b.origin);
      stamp.position.x+=f*(.2*Math.sin(i*2)-.28)-f*f*.825;
      stamp.position.y+=f*(1.87+b.size*2);
      stamp.scale.setScalar(b.size*Math.sin(Math.PI*f)**.55);
      stamp.updateMatrix();
      steam.setMatrixAt(n,stamp.matrix);
      steam.setColorAt(n++,b.color);
    });
    steam.count=n;
    steam.instanceMatrix.needsUpdate=true;
    if(steam.instanceColor)steam.instanceColor.needsUpdate=true;
  }
  return {
    receive: kind=>({
      action:'ride', size:1.17,
      to(out) { loco.localToWorld(out.set(0,1.174,-.237)); },
      onLand() {
        toot();
        if (kind==='cone' || kind==='trumpet' || kind==='star') ring();
        else cars.forEach(({rider})=>rider.squash(.67));
      },
    }),
    hint:()=>paused?[mark(lamp)]:board<aboard||rainbow?[mark(whistle)]:[mark(loop),mark(loop,0,-.96)],
    down(p) {
      if(p.key==='bell'){
        if(tug===undefined){tug=p.id;pull=.12;}
      } else if(p.key==='signal'){
        paused=board>=0 && !paused;
        if(paused){audio.material('metal');boost=0;}
        else toot();
      } else if(board>=aboard && !drag && /^(choo|wagon|toy|track)/.test(p.key)){
        const car=cars.find(c=>c.cart.userData.pick===p.key || c.rider.root.userData.pick===p.key);
        const start=p.key==='track'?Math.atan2((.2-p.y)/(rz*.295),p.x/rx):car?.a??angle;
        drag={id:p.id,start,previous:start,age:0,moved:false}; speed=0;
      }
    },
    move(p){
      if(p.id===tug){pull=clamp(.12-p.dy,.06,.85);return;}
      if(p.key==='signal'||p.key==='bell')return;
      if(drag && drag.id===p.id){
        if(!drag.moved && Math.hypot(p.dx,p.dy)<.23)return;
        // The track forms a shallow ellipse on screen. Preserve the initial
        // grip offset so a child can pull any car from either end.
        const x=Math.cos(drag.start)+p.dx/rx, z=Math.sin(drag.start)-p.dy/(rz*.295);
        if(x*x+z*z<.065)return;
        const a=Math.atan2(z,x);
        const da=a-drag.previous;
        const delta=clamp(Math.atan2(Math.sin(da),Math.cos(da)),-.47,.47);
        if(!drag.moved)toot();
        drag.moved=true;angle+=delta;
        speed=clamp(delta/Math.max(.016,p.age-drag.age),-2.6,2.6);
        // Wooden sleepers pass under the wheels in either direction.
        if(Math.floor(angle*42/TAU)!==Math.floor((angle-delta)*42/TAU))
          audio.material('wood',.19+.18*Math.abs(speed));
        drag.age=p.age;drag.previous=a;
      } else if(Math.hypot(p.dx,p.dy)>.67 && boost<.61)toot();
    },
    up(p,cancelled) {
      if(p.id===tug){tug=undefined;pull=0;if(!cancelled)ring();}
      if(drag?.id===p.id){
        if(cancelled||p.age-drag.age>.1||reducedMotion())speed=0;
        drag=undefined;
      }
    },
    tap(p){
      if(p.key==='signal'||p.key==='bell')return;
      const car=cars.find(c=>c.cart.userData.pick===p.key || c.rider.root.userData.pick===p.key);
      if(car){car.hop=0;car.rider.squash(.58);}
      toot();
    },
    tick(t,dt) {
      time+=dt;toots=Math.max(0,toots-dt);boost=Math.max(0,boost-dt*.56);
      rainbow=Math.max(0,rainbow-dt);bellTime+=dt;
      const still=reducedMotion();
      const unfold=still?1:clamp(time/.95,0,1);
      if(time<=.95+dt || still)layTrack(unfold);
      if(time>2.6 && board<0)board=0;
      if(board>=0 && unfold>=1)board=still?aboard:Math.min(aboard,board+dt);
      const ready=board>=aboard&&!paused;
      if(!drag){
        const target=ready?-(.54+boost*1.03)*(still?.26:1):0;
        speed=still?target:T.MathUtils.damp(speed,target,ready?3.4:11,dt);
        angle+=speed*dt;
      }
      wheels-=(angle-lastAngle)*tangent(angle)/(.144*loco.scale.x*2.8);
      lastAngle=angle;
      place(loco,angle);
      engine.tick(still?0:wheels,dt);
      whistle.rotation.z=still?0:Math.sin(t*9)*boost*.184;
      hands[0].rotation.z=.901-t*.04;
      hands[1].rotation.z=-.65-t*.48;
      const clearLine=board>=0 && !paused;
      blade.rotation.z=still?Number(clearLine)*.78:T.MathUtils.damp(blade.rotation.z,clearLine?.78:0,12,dt);
      lamp.material=clearLine?go:stop;
      const shake=still?0:Math.exp(-2.9*bellTime);
      bell.rotation.z=Math.sin(bellTime*18)*.51*shake;
      rope.rotation.z=Math.sin(bellTime*18-1)*.32*shake;
      line.position.y=-.345-pull*.5;
      line.scale.y=1+pull/.57;
      loop.position.y=-.784-pull;
      let a=angle;
      cars.forEach((car,i)=>{
        const {cart,rider,x,joint}=car;
        // Equal chord lengths all the way round the oval keep the magnetic
        // couplers short on straight sections and the wagons apart on bends.
        const gap=i?1.364:1.71;
        a+=2*Math.asin(gap/(2*tangent(a+.5*gap/tangent(a))));
        car.a=a;
        place(cart,a);
        const prev=i?cars[i-1].cart:loco;
        segment.subVectors(prev.position,cart.position);
        joint.scale.y=segment.length();
        joint.position.lerpVectors(prev.position,cart.position,.5);
        joint.position.y+=.27;
        joint.quaternion.setFromUnitVectors(axis,segment.normalize());
        const progress=clamp((board-i*.49)/.72,0,1);
        const k=T.MathUtils.smoothstep(progress,0,1);
        if(progress>=1 && board-dt<i*.49+.72)rider.squash(.48);
        car.hop+=dt;
        const cheer=still?0:Math.sin(Math.PI*clamp(car.hop/.59,0,1));
        const bob=still?0:.038*Math.min(1,Math.abs(speed)*1.7)*Math.sin(a*21);
        rider.root.position.set(x,.869,-.26).lerp(cart.position,k);
        rider.root.position.y+=(.48+bob)*k+(still?0:Math.sin(progress*Math.PI)*1.36)+cheer*.73;
        rider.root.rotation.y=k*Math.sin(cart.rotation.y)*.47;
        rider.root.rotation.z=still?0:cheer*(i===1?-.23:.23)+bob*.58;
      });
      smoke(dt,still);
    },
    dispose(){engine.dispose();clear?.();},
  };
}

export function parade(s:Scene): Activity {
  const {root,ctx}=s;
  const flag=group(root,2.03,4.16,.3,'flag');
  flag.add(cast('flagstaff',g=>{
    g.add(part(geo.capsule(.062,2.26),plastic(P.white),0,-.52),bead(P.sun,0,.71,0,.157),
      part(geo.capsule(.108,.398),plastic(P.red),0,-1.516),bead(P.sun,0,-1.749,0,.113),
      rim(P.sun,.095,.029,-1.326),rim(P.sun,.095,.029,-1.68));
  }));
  const clothMaterial=plastic(P.white).clone();
  clothMaterial.vertexColors=true;
  const cloth=part(new T.PlaneGeometry(1.64,1.08,24,14),clothMaterial,-.82,0,0);
  const badge=star(-.82,.01,.064,.658);
  flag.add(cloth,badge);
  const position=cloth.geometry.getAttribute('position');
  const uv=cloth.geometry.getAttribute('uv');
  const trim=new Float32Array(position.count*3), color=new T.Color();
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    color.setHex(u===0 || v===0 || v===1?0xffbd24:0xe70d39).toArray(trim,i*3);
  }
  cloth.geometry.setAttribute('color',new T.BufferAttribute(trim,3));
  root.add(cast('parade-gantry',g=>{
    for(const dir of [-1,1]){
      const mast=group(g,3.48*dir,0,-1.27);
      mast.add(part(geo.capsule(.07,4.097),plastic(P.white),0,2.082),star(0,4.13,0,.59),
        plate(P.red,.255,.297,.149),rim(P.sun,.193,.058,.285));
    }
    cord(g,0x935124,.035,Array.from({length:11},(_,i)=>{
      const x=(i-5)*.698;
      return at(x,3.298+x*x*.068,-1.29);
    }),32);
  }));
  // Folded pennants all share one mesh but each swings about its own edge.
  const paper=new T.BufferGeometry();
  paper.setAttribute('position',new T.Float32BufferAttribute([-.213,0,0,0,-.56,.117,0,0,.037,.213,0,0],3));
  paper.setIndex([0,1,2,2,1,3]);paper.computeVertexNormals();
  const bunting=s.batch(15,paper,new T.MeshStandardMaterial({side:T.DoubleSide}));
  for(let i=0;i<bunting.count;i++)bunting.setColorAt(i,color.setHex(colors[i%colors.length]));
  const pin=new T.Object3D();
  const walkers=[9,11,1,18,2].map((type,i)=>{
    const size=[1.23,1.46,1.61,1.31,1.13][i];
    const toy=s.toy(type,size);
    if(toy.bear)toy.bear.crown.visible=false;
    const y=[.723,.986,.357,.844,1.351][i];
    const hat=group(type===1?toy.bear!.head:toy.body,0,y,type===11?.102:0);
    hat.add(cast('parade-shako',g=>{
      g.add(part(geo.cyl(.247,.223,.304,24),plastic(P.red),0,.087),
        rim(P.sun,.231,.031,.034),rim(0xf97710,.24,.017,.224),
        bead(P.ink,0,-.07,.172,.222,.038,.138),star(0,.133,.224,.14),
        bead(P.sun,0,.256,0,.079));
      for(const d of [-1,1]){
        g.add(bead(P.sun,.216*d,.035,.116,.035));
        cord(g,P.sun,.013,[at(.218*d,.042,.116),at(.142*d,.011,.204),at(0,-.017,.231)],7);
      }
    }));
    const shadow=shade(root,.84,0,.022,0);
    // Each plume is the colour of its own row in the music box.
    const plume=bead(bellColours[i],.082,.398,0,.134,.203,.125).rotateZ(-.57);
    plume.name='parade-plume-'+i;
    plume.castShadow=false;
    hat.add(plume);
    return {toy,hat,plume,y,shadow,age:2};
  });
  // Keep the drum harness under Bear's arms even during a squash.
  const bear=walkers[2].toy;
  const drum=group(bear.body,0,.295,.53);
  drum.add(cast('parade-drum',g=>{
    g.add(plate(P.red,.302,.34,0),plate(P.white,.298,.042,.179),rim(P.sun,.298,.03,.17),rim(P.sun,.298,.032,-.164));
    for(const d of [-1,1]){
      cord(g,P.blue,.037,[at(.258*d,.128,-.11),at(.273*d,.216,-.249),at(.179*d,.37,-.396)]);
    }
  }));
  studs(s,drum,P.cream,12,i=>[.308*Math.sin(i*TAU/12),0,.308*Math.cos(i*TAU/12),.018,.164,.018]);
  const sticks=[-1,1].map(d=>{
    const club=group(drum,.334*d,.18,-.298);
    cord(club,P.tan,.021,[at(.023*d,-.02,-.045),at(-.113*d,.063,.137),at(-.253*d,.132,.307)]);
    club.add(bead(P.sun,-.253*d,.132,.307,.06));
    return club;
  });
  const horn=group(walkers[1].toy.body,0,.637,.517);
  horn.add(cast('parade-bugle',g=>{
    cord(g,0xffb600,.034,[at(0,0),at(0,0,.244),at(0,-.124,.32),at(0,-.181,.159),
      at(0,-.087,.091),at(0,-.046,.271)]);
    g.add(turned(P.sun,[[0,0],[.041,0],[.063,.125],[.12,.206],[.184,.245],[.191,.273],[.163,.278],[.094,.222],[0,.165]],28)
      .rotateX(Math.PI/2).translateY(.215).translateZ(.048),
      part(geo.disc(.118),plastic(0x993c14),0,-.049,.454));
  },'brass'));
  const hands=new Map<number,number>();
  let x=1.86,y=4.16,lead=0,phase=0,burst=0,march=0,wind=0;
  const steps=pattern();
  let column=-1;
  let showSalute=false;
  let clear:ReturnType<typeof confetti>|undefined;
  function steer(p:Touch){
    x=clamp(p.x+.82,-2.27,3.84);y=clamp(p.y,4.06,4.93);lead=3.1;
  }
  function salute(i:number){
    const w=walkers[i];
    w.age=0;w.toy.squash(.4);
  }
  return {
    receive:()=>({
      action:'bounce',beats:3,size:.837,returnToPocket:true,
      to(out,i){walkers[1+i].hat.localToWorld(out.set(0,.592,.085));},
      onLand(i){march=16;salute(i+1);audio.material('wood',.74);},
    }),
    hint:()=>showSalute ? [mark(drum)] : [mark(badge),at(flag.position.x>0?-1.83:1.83,4.09,.3)],
    down(p){
      showSalute=p.key==='flag';
      steer(p);
      hands.set(p.id,p.x);
      if(march<=0){march=16;column=-1;}
      audio.material('wood',.56);
      const i=walkers.findIndex(w=>w.toy.root.userData.pick===p.key);
      if(i>=0)salute(i);
    },
    move(p){
      steer(p);
      const before=hands.get(p.id)??p.x;
      hands.set(p.id,p.x);
      wind=clamp(wind+(p.x-before)*.63,-1,1);
      walkers.forEach((w,i)=>{
        const end=w.toy.root.position.x;
        if((before-end)*(p.x-end)<=0 && w.age>.43)salute(i);
      });
    },
    up(p){hands.delete(p.id);},
    tap(p){
      const i=walkers.findIndex(w=>w.toy.root.userData.pick===p.key);
      ctx.sound(i===1?'duck':'giggle');
      walkers.forEach((w,k)=>{
        const d=Math.abs(k-(i<0?2:i));
        if(d===0)salute(k);
        else w.age=-d*.116;
      });
    },
    tick(t,dt){
      const still=reducedMotion();
      march=Math.max(0,march-dt);
      if(steps && march>0){
        const now=Math.floor((16-march)/.321);
        if(now!==column) {
          column=now;
          const row=steps[now%steps.length];
          for(let i=0;i<5;i++)if(row&(1<<i))salute(i);
        }
      }
      const parade=lead>0||march>0||t%12>7.4;
      phase+=dt*(parade?TAU:4.2);
      if(parade && burst<=0){
        clear?.();clear=confetti(root,at(0,3.9,-1),{n:32,power:2,stars:true});burst=2.9;
      }
      burst-=dt;if(!hands.size)lead=Math.max(0,lead-dt);
      wind*=Math.exp(-dt*4.3);
      if(!lead){x=Math.sin(t*.66)*2.1+.82;y=4.28+Math.sin(t*2)*.09;}
      flag.position.x=still?x:T.MathUtils.damp(flag.position.x,x,16,dt);
      flag.position.y=still?y:T.MathUtils.damp(flag.position.y,y,16,dt);
      flag.rotation.z=still?0:clamp((flag.position.x-x)*.14,-.34,.34)+Math.sin(phase)*.057;
      for(let i=0;i<position.count;i++){
        const u=1-uv.getX(i),v=uv.getY(i)-.5;
        position.setY(i,v*1.08-.133*u*u+.069*u*Math.cos(6*t-6*u));
        position.setZ(i,u*.197*Math.sin(6*t-7*u+v*.49));
      }
      position.needsUpdate=true;cloth.geometry.computeVertexNormals();
      badge.position.set(-.82,-.033+.034*Math.cos(6*t-3),.097+.099*Math.sin(6*t-3.5));
      badge.rotation.y=-.39*Math.cos(6*t-3.5);
      for(let i=0;i<bunting.count;i++){
        const q=(i-7)*.44;
        pin.position.set(q,3.298+q*q*.068,-1.29);
        pin.rotation.set(still?0:Math.sin(t*3+i)*.134,0,q*.131+(still?0:wind*.79+.071*Math.sin(t*4+i*.7)));
        pin.updateMatrix();bunting.setMatrixAt(i,pin.matrix);
      }
      bunting.instanceMatrix.needsUpdate=true;
      walkers.forEach((w,i)=>{
        const {toy,hat,shadow}=w;
        const a=still?0:phase*(1+.05*i)+i*3.3;
        const hop=still?0:Math.abs(Math.sin(a))*(parade?.437:.135);
        w.age+=dt;
        if(w.age>=0 && w.age<dt)toy.squash(.39);
        const u=clamp(w.age/.702,0,1),air=still?0:4*u*(1-u);
        const center=(i-2)*1.53;
        const lateral=clamp((flag.position.x-.82)*.22,-.47,.47);
        const pos=toy.root.position;
        pos.x=center+lateral+Math.cos(a)*.083;
        pos.z=1.33-Math.abs(i-2)*.47+.28*Math.sin(t*1.4+i);
        pos.y=hop*(i===4?1.66:i===0?.52:1)+(i===4?.18:0)+air*(i===4?.76:.367);
        toy.root.rotation.y=lateral+.19*Math.sin(a);
        toy.root.rotation.z=[.32,-.28,.16,.36,-.42][i]*Math.sin(a);
        if(i===3||i===0)toy.root.rotation.x=.24*Math.cos(a*2);
        const accent=still||w.age<0?0:Math.sin(Math.PI*clamp(w.age/.336,0,1));
        w.plume.scale.set(.134+.075*accent,.203+.086*accent,.125+.046*accent);
        hat.position.y=w.y+air*(i===2?.315:.52);
        hat.rotation.z=.17*Math.sin(a*2)+air*.57*(i%2?1:-1);
        shadow.position.set(pos.x,.024,pos.z);
        shadow.scale.setScalar(1.52-pos.y*.57);
      });
      const rig=bear.bear!;
      rig.right.rotation.z=.33;rig.left.rotation.z=-.33;
      sticks.forEach((club,i)=>{
        const stroke=still?0:Math.sin(phase*2+i*Math.PI);
        club.rotation.x=.034+.193*stroke;
        club.rotation.z=(i?-1:1)*(.18+.27*stroke);
      });
      horn.rotation.y=-.689+.125*Math.sin(t*5);
      horn.rotation.x=still?0:Math.min(0,-Math.sin(Math.PI*clamp(walkers[1].age/.64,0,1)))*.65;
    },
    dispose(){clear?.();},
  };
}
