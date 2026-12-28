import * as T from 'three';
import { audio } from '../core/audio';
import { cast, oval } from '../world/craft';
import { world } from '../world/world';
import { P, felt, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, mark, mix, plate, rim, star, studs } from './land-kit';
import { recall, remember } from './memory';
import type { Activity, Touch } from './types';

const size=1.09, white=0xf6fcff;
const unit=(v:number)=>clamp(v,0,1);
const ease=(v:number)=>v*v*(3-2*v);

export function snow(s: Scene): Activity {
  const {root,ctx}=s;
  ctx.sky(0x78c8fa);
  const globe=group(root,0,0,0,'globe');
  globe.scale.setScalar(size);
  globe.add(cast('snow-plinth',g=>{
    g.add(plate(P.red,2.74,.78,.41),rim(P.sun,2.68,.12,.15),rim(P.sun,2.64,.13,.72),
      rim(0x8f1441,2.734,.059,.039),plate(white,2.45,.28,.86));
    for(let i=0;i<13;i++) {
      const a=TAU*i/13;
      g.add(star(2.742*Math.sin(a),.44,2.742*Math.cos(a),.38).rotateY(a));
    }
  }));
  studs(s,globe,P.cream,39,i=>{
    const a=(i+1)*TAU/39;
    return [2.742*Math.sin(a),.44,2.742*Math.cos(a),i%3===2?.001:.046];
  });
  const shell=s.bubble(globe,3.03); shell.position.y=2.71;
  const bear=s.toy(1,1.98,-.05,.94,.51,globe);
  const rig=bear.bear!;
  // A bubble tossed off Jelly fits inside this much bigger bubble.
  // Land on the treetops, out of the way of the rolling snowballs.
  const guest=recall('snowGuest');
  const rider=guest===1||guest===11||guest===18 ? group(globe,0,0,0,'snow-guest') : undefined;
  let sail=0, side=-1;
  if(rider && typeof guest==='number'){
    rider.name='snow-guest-'+guest;
    const friend=s.toy(guest,.927,0,-.476,0,rider);
    friend.root.userData.pick='snow-guest';
    const orb=s.bubble(rider,.672);
    orb.userData.pick='snow-guest';
    remember('snowGuest',null);
  }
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
    tree.add(cast('snow-pine',g=>{
      g.add(part(geo.cyl(.14,.19,.58),felt(P.brown),0,.22));
      for(let j=0;j<3;j++) {
        const r=.81-.16*j, y=.92+j*.51;
        g.add(part(geo.cone(r,1.21,16),felt(0x018a74),0,y),part(geo.cone(r*.9,1.13,16),felt(P.white),0,y+.135));
      }
      g.add(star(0,2.62,0,.42));
    }));
    for(let level=0;level<3;level++) {
      const y=.568+level*.51, r=.62-level*.144;
      studs(s,tree,level%2?P.sun:0xff3f50,9,i=>{
        const a=i*TAU/9+level;
        return [r*Math.sin(a),y,r*Math.cos(a),.087];
      });
    }
  }

  // One loose ball at a time. The next ball comes up as soon as a hand
  // lets go, even if the first one is still rolling into place.
  const seats=[1.39,1.99,2.53], radii=[.48,.393,.354];
  const home=1.39;
  const snowballs=radii.map((r,i)=>{
    const ball=group(globe,home,seats[i],1.14);
    ball.name=['snow-base','snow-middle','snow-head'][i];
    const trim=group(ball);
    trim.rotation.y=-.31;
    const badge=cast('snow-stamp',g=>{
      g.add(oval(P.blue,0,0,.9,.71,.71,.19),star(0,0,1.09,1.14));
      for(const d of [-1,1])g.add(oval(0x60d3ff,d*.73,.34,.63,.136),oval(0x60d3ff,d*.73,-.34,.63,.136));
    });
    badge.scale.setScalar(r);
    ball.add(bead(white,0,0,0,r),badge);
    return {ball,trim,badge,start:ball.position.clone(),radius:r,flight:1,scale:0,turn:0};
  });
  const head=snowballs[2].ball;
  const topHat=group(snowballs[2].trim,0,.235);
  topHat.add(cast('snowman-hat',g=>{
    g.add(plate(P.ink,.364,.086,.036),part(geo.cyl(.236,.209,.294),plastic(P.ink),0,.2),
      plate(P.red,.231,.093,.133),star(0,.145,.233,.128));
  }));
  snowballs[2].trim.add(cast('snowman-face',g=>{
    for(const d of [-1,1])g.add(bead(P.ink,.115*d,.075,.284,.04,.052,.043),
      bead(P.pink,.174*d,-.026,.252,.058,.029,.026));
    g.add(part(geo.cone(.071,.246,16),plastic(0xf9670e),0,.001,.405).rotateX(Math.PI/2),
      part(geo.smile(),plastic(P.ink),0,-.082,.302,.055).rotateZ(Math.PI));
  }));
  snowballs[1].trim.add(cast('snowman-scarf',g=>{
    g.add(rim(0x056ae0,.218,.069,.248),
      part(geo.box(.126,.334,.086,.041),plastic(P.blue),.161,.133,.278).rotateZ(.31));
    for(const y of [.108,-.074])g.add(bead(P.ink,0,y,.331,.044));
  }));
  const arms=[-1,1].map(d=>{
    const arm=group(snowballs[1].trim,.252*d,.045,0);
    arm.add(part(geo.cyl(.032,.04,.416,8),plastic(P.brown),0,.201),
      bead(P.red,0,.43,0,.091,.127,.094),bead(P.red,.078*d,.404,0,.057));
    return arm;
  });

  const weather=weatherIn(globe,shell);
  const drifts=cast('snow-banks',g=>{
    for(const d of [-1,1])for(let j=0;j<4;j++)
      g.add(oval(white,d*(.8+j*.41),0,.38*Math.sin(j*2),.46,.43+.14*Math.cos(j*4),.66,12));
    for(const d of [-1,1])g.add(oval(white,d*.79,0,1.27,.84,.47,.59));
    g.add(oval(white,0,0,1.69,1.25,.39,.61));
  },'rubber');
  drifts.position.y=.99;
  globe.add(drifts);
  // The last drift has two familiar eyes and a little crown sticking out.
  const mound=group(globe,-.06,.96,.76);
  mound.name='peekaboo';
  mound.add(cast('snow-bear',g=>{
    g.add(oval(white,0,.24,0,1.17,1.16,1.18),oval(white,0,1.27,0,.94,1.18,1.01,22));
    for(const d of [-1,1])g.add(oval(white,d*.6,1.7,-.1,.42,.5,.51),
      oval(white,d*.73,.28,.42,.62,.54,.57,12),oval(white,d*.37,.2,.8,.64,.54,.44,12));
  },'rubber'));
  const peepers=rig.eyes.map((eye,i)=>{
    const copy=eye.clone();
    copy.position.set(i?.31:-.31,1.71,.89);
    mound.add(copy);
    return copy;
  });
  const crown=rig.crown.clone();
  crown.position.set(0,2.36,0);
  crown.scale.setScalar(1.95);
  crown.rotation.z=-.19;
  mound.add(crown);
  const runway=studs(s,globe,0x1396fa,10,i=>[.433*Math.cos(i*TAU/10),0,.433*Math.sin(i*TAU/10),.047]);
  runway.position.set(home,1.12,1.14);
  const dots=s.batch(24,geo.ball(8),plastic(white),globe);
  const pin=new T.Object3D();
  let puff=1;
  const burst=at(0,0);
  function poof(x:number,y:number,z:number){
    burst.set(x,y,z);
    puff=0;
  }

  const fingers=new Map<number,{x:number,y:number,age:number,path:number,build:boolean}>();
  let holding:number|undefined,rolled=0,packed=0,fetch=2,tip=1,breakup=1;
  let wind=0,spin=0,fall=0,depth=0,cover=0,reveal=1,rest=0;
  let invite:'head'|'shake'|'rebuild'='head';
  function beReady(){
    const next=snowballs[packed];
    if(!next)return;
    rolled=0;
    next.ball.position.set(-1.34,1.42,1.22);
    next.ball.rotation.z=0;
    next.ball.scale.setScalar(.358/next.radius);
  }
  beReady();
  function stack(delay=0){
    const ball=snowballs[packed++];
    ball.start.copy(ball.ball.position);
    ball.scale=ball.ball.scale.x;
    ball.turn=ball.ball.rotation.z;
    ball.flight=-delay;
    invite='head';
    beReady();
  }
  function uncover(){
    depth=0;reveal=0;
    invite='rebuild';
    bear.squash(.92);ctx.sound('sneeze');
    poof(0,2.41,1.69);
  }
  function sprinkle(amount:number){
    if(reveal>=1&&fetch>=2){
      depth+=amount;
      if(depth>.91)depth=1;
    }
  }
  // The camera and all fingers share the plane z=0. Intersect at the
  // rolling depth too, so a ball sticks to its finger on a tall phone.
  const hand=at(0,0);
  function follow(p:Touch){
    const eye=world.camera.position;
    hand.set(p.x,p.y,0).lerp(eye,size*1.38/eye.z);
    globe.worldToLocal(hand);
  }
  const launch=at(0,0);
  function fetchHead(){
    if(depth>.72||cover>.72)uncover();
    else ctx.sound('boing');
    launch.copy(head.position);
    fetch=0;tip=0;
    invite='shake';
    poof(launch.x,launch.y,launch.z+.29);
  }
  function move(p:Touch){
    const a=fingers.get(p.id);
    if(!a)return;
    const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy);
    if(d<.007)return;
    // A missed frame can fold a whole swipe into one event. Bound that
    // sample and blend by distance so 60 and 120 Hz hands feel alike.
    const speed=unit(d/clamp(p.age-a.age,.005,.18)/14);
    const dir=Math.abs(dx)>.01?Math.sign(dx):Math.sign(dy);
    wind=mix(wind,dir*(.44+speed*7.8),1-Math.exp(-d*7));
    if(a.path<.43&&a.path+d>=.43)audio.material('brush',.4+.5*speed);
    sprinkle(d*(.009+.045*speed));
    weather.wipe(a.x,a.y,p.x,p.y,holding!==p.id&&speed>.66&&a.path+d>1.18);
    a.path+=d;a.age=p.age;a.x=p.x;a.y=p.y;
    if(holding===p.id){
      follow(p);
      rolled=unit(rolled+d*.41);
      const {ball,radius}=snowballs[packed];
      const r=mix(.358,radius,rolled);
      const x=clamp(hand.x,-1.69,1.69), y=clamp(hand.y,1+r,3.44);
      const pull=1-unit(Math.hypot(x-home,y-seats[packed])/.92);
      ball.position.set(mix(x,home,pull),mix(y,seats[packed],pull),1.38);
      ball.scale.setScalar(r/radius);
      ball.rotation.z-=dx/r;
    }
  }
  return {
    receive:()=>({
      action:'bounce',beats:2,size:.91,returnToPocket:true,
      to(out,i){globe.localToWorld(out.set(i?1.243:-1.211,i?1.43:2.28,1.34));},
      onLand(i){
        const x=i?1.243:-1.211;
        poof(x,i?1.43:2.28,1.34);
        wind=i?6.1:-4.6;rest=0;
        if(i && depth===1)uncover();
        else {sprinkle(.18);audio.material('plush',.83);}
      },
    }),
    targets:()=>rider?[rider]:[],
    hint(){
      if(depth===1)return [mark(mound,0,1.71,.89)];
      if(packed<3)return [mark(snowballs[packed].ball),mark(globe,home,seats[packed],1.14)];
      if(fetch<2)return null;
      if(invite==='shake')return [mark(globe,-1.94,3.94),mark(globe,1.97,4.04),mark(globe,-1.85,3.35)];
      if(invite==='rebuild')return [mark(snowballs[0].ball)];
      return [mark(head)];
    },
    down(p){
      if(rider && p.key==='snow-guest'){
        if(sail>=1){side=-side;sail=0;}
        ctx.sound('boing');ctx.invite?.(34);
        sprinkle(.14);
        return;
      }
      follow(p);rest=0;
      const {x,y}=hand;
      // The hand at the loose ball has priority over hands stirring the
      // sky. Only one release may stack a ball, in either touch order.
      const build=packed<3&&holding===undefined&&(y<2.14||!fingers.size);
      fingers.set(p.id,{x:p.x,y:p.y,age:0,path:0,build});
      weather.wipe(p.x,p.y,p.x,p.y,false);
      if(Math.abs(wind)<2)wind=x>0?-1.73:1.73;
      if(depth===1&&Math.abs(x)<1.18&&y<3.8)uncover();
      else if(packed===3&&snowballs[2].flight===1&&Math.hypot(x-head.position.x,y-head.position.y-.15)<.72)fetchHead();
      else if(packed===3&&Math.hypot(x-home,y-1.49)<.64){
        breakup=0;packed=0;fetch=2;
        poof(home,1.66,1.19);
        ctx.sound('pop');beReady();
      } else {
        if(Math.abs(wind)<2)ctx.sound('giggle');
        else audio.material('glass',.52);
        if(build&&y<2.14){
          holding=p.id;
          for(const [id,other] of fingers)if(id!==p.id)other.build=false;
        }
        if(packed===3&&tip>.57)tip=0;
        sprinkle(.11);
        bear.squash(.54);
      }
    },
    move,
    up(p,cancelled){
      const a=fingers.get(p.id);
      if(!a)return;
      if(!cancelled)move(p);
      fingers.delete(p.id);
      if(holding!==undefined&&holding!==p.id)return;
      const carried=holding===p.id;
      holding=undefined;
      if(cancelled){
        if(carried)beReady();
      }else if(a.build&&packed<3){
        stack();
        // A broad sweep over the glass can roll all three in a row.
        if(!carried&&a.path>3.25)for(let i=1;packed<3;i++)stack(i*.54);
      }
    },
    tick(t,dt){
      const still=reducedMotion();
      wind*=Math.exp(-dt*1.39);
      const gust=unit(Math.abs(wind)/7);
      if(!still){fall+=dt*(1-3.77*gust);spin+=dt*(wind+.065);}
      weather.tick(dt,fall,spin,gust,fingers.size>0);
      if(rider){
        const flying=sail<1;
        sail=still?1:unit(sail+dt*1.09);
        const f=ease(sail),arc=Math.sin(Math.PI*f);
        rider.position.set(side*1.414*(f*2-1),mix(3.9-side*.286,3.9+side*.286,f)+.904*arc,.036+.532*arc);
        rider.rotation.set(0,-side*.255,still?0:.093*Math.sin(t*3)+arc*side*.452);
        if(flying && sail===1)poof(rider.position.x,rider.position.y-.461,.19);
      }
      globe.rotation.z=still?0:Math.sin(t*8)*.041*gust;

      rest=fingers.size?0:rest+dt;
      if(rest>9&&depth<1)depth=Math.max(0,depth-dt*.095);
      const previous=cover;
      cover=still?depth:T.MathUtils.damp(cover,depth,depth===0?16:5,dt);
      if(cover>=.96&&previous<.96){
        poof(0,3.16,1.18);
        audio.material('plush',.95);
      }
      reveal=still?1:unit(reveal+dt*1.61);
      drifts.scale.y=.39+cover;
      mound.visible=cover>.07;
      mound.position.y=.96-1.07*(1-cover);
      mound.scale.y=.44+.56*cover;
      const covered=cover>.95;
      crown.visible=covered;
      bear.body.visible=!covered;
      for(let i=0;i<2;i++){
        peepers[i].visible=covered;
        const blink=still?0:unit(1-Math.abs((t+i*.032)%1.62-.7)/.138);
        peepers[i].scale.set(.133,.165-.148*blink,.089);
      }
      rig.head.rotation.x=-.15-.35*gust;
      tongue.visible=gust>.13;
      tongue.scale.y=.092*gust;
      bear.root.position.y=.94+.72*Math.sin(reveal*Math.PI);

      // Roll across the front and hop onto the last ball.
      breakup=still?1:unit(breakup+dt*1.9);
      runway.visible=packed<3;
      for(let i=0;i<3;i++){
        const b=snowballs[i],{ball,trim,badge}=b;
        ball.visible=i<=packed||breakup<1;
        if(i===packed){
          if(holding===undefined){
            ball.position.y=1.42+.086*cover+.09*Math.max(0,Math.sin(t*4));
            ball.rotation.z=.17*Math.sin(t*3);
          }
          trim.visible=false;badge.visible=true;
          runway.position.y=seats[i]-.24+.034*Math.sin(5*t);
          runway.scale.setScalar(holding===undefined?.93:1.19);
          runway.rotation.y=t*1.29;
          continue;
        }
        if(i>packed){
          ball.position.set(home-breakup*i,seats[i]+Math.sin(breakup*Math.PI)*.58,1.2+breakup*.45);
          ball.scale.setScalar(1-breakup);
          continue;
        }
        const flying=b.flight<1;
        b.flight=still?1:Math.min(1,b.flight+dt*1.95);
        const f=unit(b.flight), hop=Math.sin(f*Math.PI);
        const scale=mix(b.scale,1,unit(f*1.71));
        ball.position.lerpVectors(b.start,hand.set(home,seats[i],1.14),f);
        ball.position.y+=hop*(.21+i*.27);
        ball.position.z+=.61*hop;
        ball.rotation.z=f<.5?b.turn-5*f:hop*(1-f);
        ball.scale.set(scale,scale,scale);
        badge.visible=f<.5;
        trim.visible=f>=.5;
        trim.scale.setScalar(1.15*unit((f-.35)*2.25));
        if(f===1&&flying){
          audio.material('plush',.7);
          poof(home,seats[i]-.15,1.38);
        }
      }
      if(fetch<2){
        // Bounce into Bear's left paw, scoop up and lob back to the scarf.
        const f=still?1:unit(fetch/.62),lift=still?1:ease(unit((fetch-.62)/.52));
        const back=still?0:unit((fetch-1.26)/.74);
        const catchIt=f*(1-back);
        rig.left.rotation.z=-.6-catchIt*lift*1.45;
        rig.head.rotation.y=-.48*catchIt;
        rig.head.rotation.x=.19*catchIt;
        head.position.copy(launch).lerp(hand.set(-1.25,1.6+lift*1.12,1.24),f)
          .lerp(hand.set(home,seats[2],1.14),back);
        head.position.y+=.56*Math.sin(Math.PI*f)+1.45*Math.sin(Math.PI*back);
        head.position.z+=.71*Math.sin(Math.PI*Math.max(1-f,back));
        head.rotation.z=.38*catchIt+(still?0:TAU*f);
        fetch=still?Math.min(2,fetch+4*dt):Math.min(2,fetch+dt);
        if(fetch===2)ctx.sound('giggle');
      }else rig.left.rotation.z=-.6;
      tip=still?1:tip+dt;
      const toss=Math.sin(Math.PI*unit(tip/.64));
      topHat.position.y=.235+toss*.61;
      topHat.rotation.z=-.081-.39*toss;
      arms.forEach((arm,i)=>{arm.rotation.z=(i?-1:1)*(.835+Math.sin(t*9)*gust*.47);});

      puff=still?1:unit(puff+dt*1.52);
      dots.visible=puff<1;
      if(dots.visible){
        for(let i=0;i<dots.count;i++){
          const a=i*2.4,r=.2+puff*(.48+.17*(i%5));
          pin.position.set(burst.x+Math.sin(a)*r,burst.y+puff*(1.4+.48*(i%7)-4.1*puff),burst.z+Math.cos(a)*r*.54);
          pin.scale.setScalar((1-puff)*(.041+i%3*.034));
          pin.updateMatrix();dots.setMatrixAt(i,pin.matrix);
        }
        dots.instanceMatrix.needsUpdate=true;
      }
    },
    dispose:weather.dispose,
  };
}

/** Each flake has its own orbit, but only the wind and the clock cross
 * the GPU boundary. A second draw puts breath on the front of the glass. */
function weatherIn(globe:T.Group,shell:T.Mesh) {
  const seeds=new Float32Array(1800*3);
  for(let i=0;i<seeds.length;i++)seeds[i]=Math.random();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(seeds,3));
  const uniforms={clock:{value:0},spin:{value:0},gust:{value:0}};
  const material = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`
      uniform float clock,spin,gust;
      varying float fade,spark;
      void main() {
        float a = 6.283*position.x+spin*(.45+.65*position.z);
        float f = fract(position.y-clock*(.066+.065*position.z));
        float y = -1.68+4.62*f;
        float r = sqrt(max(0.,8.65-y*y)*position.z);
        vec3 p = vec3(r*cos(a),2.71+y,r*sin(a));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        spark=step(.979,fract(position.z*29.));
        gl_PointSize=1.57+position.x*3.3+gust*1.55+spark*7.;
        fade=(.26+gust*.58+spark*.48)*smoothstep(0.,.12,min(f,1.-f));
      }`,
    fragmentShader:`
      varying float fade,spark;
      void main(){
        vec2 p=abs(gl_PointCoord-.5);
        float r=mix(length(p),max(p.x,p.y)+4.7*min(p.x,p.y)*max(p.x,p.y),spark);
        float alpha = 1.-smoothstep(.22,.5,r);
        gl_FragColor=vec4(.94,.99,1.,alpha*fade);
      }`,
  });
  const flakes=new T.Points(geometry,material);
  flakes.name='flurry';flakes.frustumCulled=false;globe.add(flakes);

  // Keep the wipe in the same plane as the fingers. Even two players
  // scribbling together only upload one 9 KiB texture per changed frame.
  const side=96, pixels=new Uint8Array(side*side);
  const ink=new T.DataTexture(pixels,side,side,T.RedFormat);
  ink.magFilter=ink.minFilter=T.LinearFilter;
  const veil=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{cover:{value:0},mask:{value:ink}},
    vertexShader:`
      varying vec2 spot;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vec2 xy=p.xy+(p.xy-cameraPosition.xy)*(p.z/(cameraPosition.z-p.z));
        spot=(xy-vec2(0.,2.94))/8.;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float cover;
      uniform sampler2D mask;
      varying vec2 spot;
      void main(){
        float d=length(spot*2.38);
        float glass=texture2D(mask,spot+.5).r;
        vec3 color=mix(vec3(.79,.94,1.),vec3(1.),d);
        // A bright bead of water collects around the edge of the clean path.
        float rim=4.*glass*(1.-glass);
        gl_FragColor=vec4(mix(color,vec3(1.),rim),cover*(glass*(.31+.48*d)+.48*rim));
      }`,
  });
  const fog=new T.Mesh(shell.geometry,veil);
  fog.name='frost';fog.renderOrder=2;fog.visible=false;shell.add(fog);
  let life=0;
  return {
    wipe(x:number,y:number,toX:number,toY:number,mist:boolean){
      if(!life&&mist){
        life=9;
        pixels.fill(255);
        audio.material('breath',.42);
      }
      if(!life)return;
      const steps=clamp(Math.ceil(Math.hypot(x-toX,y-toY)*5),1,48);
      for(let i=0;i<=steps;i++){
        const cx=Math.round((mix(x,toX,i/steps)+4)*12);
        const cy=Math.round((mix(y,toY,i/steps)+1.06)*12);
        for(let j=Math.max(0,cy-6);j<=Math.min(side-1,cy+6);j++){
          for(let k=Math.max(0,cx-6);k<=Math.min(side-1,cx+6);k++){
            const d=(j-cy)**2+(k-cx)**2;
            pixels[j*side+k]=Math.min(pixels[j*side+k],Math.max(0,(d-20)*16));
          }
        }
      }
      ink.needsUpdate=true;
    },
    tick(dt:number,fall:number,spin:number,gust:number,held:boolean){
      uniforms.clock.value=fall;uniforms.gust.value=gust;uniforms.spin.value=spin;
      if(!held)life=Math.max(0,life-dt);
      fog.visible=life>0;
      veil.uniforms.cover.value=.78*unit(life*.5);
    },
    dispose(){geometry.dispose();material.dispose();ink.dispose();veil.dispose();},
  };
}
