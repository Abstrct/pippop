/* Every voice has a face. Lift its bubble onto a friend to trade sounds,
 * drop it onto another bubble to make a duet, or pop it to find home. */
import * as T from 'three';
import { audio } from '../core/audio';
import { cast, oval, turned } from '../world/craft';
import { P, geo, part, plastic, reducedMotion } from '../world/kit';
import { small } from '../world/small';
import { world } from '../world/world';
import { castShadows, controls, slider } from './band-kit';
import { Scene, clamp, TAU, mix, mark, shade, at as v } from './land-kit';
import { at, orb, disc, ring, box, star } from './network-kit';
import { detail } from './network-finish';
import type { PlayContext, Activity, Touch } from './types';

const calls=['duck','giggle','train','roar','cat','moo'] as const;
const colors=[0xff304e,0xffce18,0x03ccdf,0xff5528,0xf6579b,0x9150e6];
const {sin,cos,PI}=Math;

const leftRight=[-1,1];
const headings=[.198,0,-.311];
const mouthY=[-.214,-.326,-.484],mouthZ=[.433,.077,.048];
const harmony=[261.63,327.03,392.445];

function ears(p:T.Group,d:number) {
  const ear=at(p,d*.423,.434,.036);
  ear.rotation.z=-d*.331;
  const tip=(c:number)=>turned(c,[[.213,-.108],[.227,-.032],[.212,.068],
    [.133,.221],[.089,.273],[.049,.307],[0,.317]],16);
  const shell=tip(0xffac39),lining=tip(0xff8a88);
  shell.scale.z=.711;
  lining.scale.set(.54,.682,.315);
  lining.position.set(0,.015,.108);
  ear.add(shell,lining);
}

function portrait(i:number) {
  const face=cast('voice-face-'+i,p=>{
    const color=[0xffcf0d,0xc77a38,P.red,0xffc949,0xffb34a,P.cream][i];
    if(i===2) {
      box(p,P.red,0,0,0,1.25,1.11,.38,.177);
      box(p,P.blue,0,-.432,.16,1.315,.153,.24,.072);
      box(p,P.ink,0,.286,.193,1.06,.366,.073,.035);
      for(const d of leftRight){
        box(p,P.sky,d*.257,.281,.227,.462,.283,.048,.024);
        box(p,P.cream,d*.308,.307,.251,.054,.187,.018,.008).rotateZ(-.616);
        box(p,P.sun,d*.423,-.176,.212,.238,.147,.058,.029);
        box(p,P.ink,d*.406,-.51,0,.263,.283,.257,.071);
      }
    }else p.add(oval(color,0,0,0,.651,.553,.288,24));
    if(i===3)for(let j=0;j<12;j++){
      const a=j*TAU/12;
      orb(p,0xf76910,.619*sin(a),.538*cos(a),-.012,.19,.24,.144).rotation.z=-a;
    }
    for(const d of leftRight){
      if(i===0)orb(p,0xffb800,d*.064,.521,0,.065,.199,.058).rotation.z=-d*.369;
      if(i===1||i===3){
        orb(p,color,d*.479,.365,0,.204,.213,.13);
        orb(p,0xff9d84,d*.484,.364,.109,.128,.116,.048);
      }
      if(i===4)ears(p,d);
      if(i===5){
        orb(p,0x36213a,d*.632,.246,.005,.217,.149,.112).rotation.z=d*.336;
        orb(p,0xffb942,d*.375,.496,.037,.111,.201,.097).rotation.z=-d*.223;
      }
      const x=d*(i===2?.209:.259),y=i===2?-.059:.093;
      orb(p,P.ink,x,y,.269,.079,.097,.051);
      orb(p,P.white,x-.019,y+.03,.315,.022);
      if(i!==2)orb(p,0xff8775,d*.431,-.046,.221,.093,.054,.022);
    }
    if(i===1) {
      for(let j=-1;j<=1;j++)orb(p,P.sun,.155*j,.543,.121,.068,.165,.071).rotation.z=-j*.368;
      box(p,0xffcf00,0,.461,.143,.479,.139,.147,.047);
      orb(p,P.red,0,.464,.221,.053);
    }
    if(i===5)orb(p,0x40354a,-.28,.343,.19,.154,.106,.045).rotation.z=-.58;
    if(i===4)for(let j=-1;j<=1;j++)orb(p,0xe06726,.135*j,.41,.166,.041,.099,.032).rotation.z=-j*.177;
    if(i===5){
      orb(p,0xffadb5,0,-.101,.276,.346,.145,.103);
      for(const d of leftRight)orb(p,0x633147,d*.137,-.091,.369,.042,.048,.026);
    }else if(i===0){
      orb(p,0xff7610,0,-.083,.319,.32,.093,.126);
      orb(p,0xff6611,0,-.188,.289,.259,.077,.087);
    }else if(i!==2){
      for(const d of leftRight)orb(p,P.cream,d*.112,-.123,.284,.165,.12,.071);
      orb(p,i===4?0xbb2c43:P.ink,0,-.058,.347,.078,.059,.042);
    }
  });
  face.castShadow=false;
  return face;
}

// Costumes have two seams. A mixed voice can wear one friend's ears
// and the other one's nose. Each sits on the actual moving head joint.
function costume(i:number) {
  const top=cast('voice-ears-'+i,p=>{
    if(i===3)for(let k=0;k<13;k++){
      const a=k*TAU/13;
      orb(p,k%2?0xf87a18:0xff9823,sin(a),cos(a)*.94,-1,.334,.42,.323).rotation.z=-a;
    }
    if(i===2){
      box(p,P.red,0,.77,-.35,1.65,.25,.887,.117);
      for(const d of leftRight)orb(p,P.sun,d*.523,.967,-.23,.138,.161,.164);
    }
    for(const d of leftRight){
      if(i===0)orb(p,0xffc500,d*.136,1,-.612,.153,.376,.125).rotation.z=-d*.361;
      if(i===1){
        orb(p,0xc77a38,d*.731,.61,-.764,.409,.417,.274);
        orb(p,0xffb188,d*.731,.61,-.52,.266,.276,.069);
      }
      if(i===4){
        const tip=at(p,d*.266,.313,-.764);
        tip.scale.setScalar(1.14);ears(tip,d);
      }
      if(i===5){
        orb(p,0x36213a,.974*d,.427,-.697,.35,.203,.166).rotation.z=.234*d;
        orb(p,0xffba30,.576*d,.836,-.534,.152,.381,.147).rotation.z=-.43*d;
      }
    }
  });
  const snout=cast('voice-snout-'+i,p=>{
    if(i===0){
      orb(p,0xff7b0e,0,0,0,.467,.134,.253);
      orb(p,0xff610f,0,-.148,-.058,.361,.136,.163);
      for(const d of leftRight)orb(p,0xbd4116,d*.118,.075,.197,.031,.019,.034);
    }else if(i===2){
      box(p,P.ink,0,0,0,.795,.254,.27,.11);
      for(let k=-2;k<=2;k++)box(p,P.sky,k*.128,0,.134,.057,.135,.031,.015);
    }else if(i===5){
      orb(p,0xffa4b9,0,0,0,.489,.22,.191);
      for(const d of leftRight)orb(p,0x73263f,d*.179,.015,.174,.068,.083,.043);
    }else{
      for(const d of leftRight){
        orb(p,i===1?0xffdfa8:P.cream,d*.163,-.055,0,.225,.159,.163);
        if(i===4)for(const j of [-1,1]) orb(p,0x6f2827,d*.545,-.035+j*.096,.093,.228,.021,.023).rotation.z=d*j*.141;
      }
      orb(p,i===4?0xff2e5a:P.ink,0,.049,.122,.125,.083,.104);
    }
  });
  return {top:small(top.geometry), snout:small(snout.geometry), material:top.material};
}

function stage(s:Scene,hits:ReturnType<typeof controls>) {
  const pals=[s.toy(11,2.204,-2.844,.319,.54),s.toy(1,2.589,0,.319,-.63),s.toy(9,2.219,2.844,.319,.54)];
  const faces=calls.map((_,i)=>portrait(i)), masks=calls.map((_,i)=>costume(i));
  return pals.map((toy,i)=>{
    const key='toy'+i;
    const {x,z}=toy.root.position,r=i===1?1.478:1.189,c=colors[i];
    const foot=at(s.root,x,0,z,key);
    shade(foot,r*1.237,0,.017,0);
    detail(foot,'band-seat-'+i,p=>{
      p.add(turned(0x163479,[[0,0],[r-.108,0],[r-.014,.072],[r,.155],[r-.028,.184],[0,.184]],48));
      disc(p,0xffc72a,0,.125,0,r+.008,.042);
    });
    const spring=at(foot,0,.223);
    const pad=disc(spring,c,0,0,0,r-.089,.181);
    pad.castShadow=false;
    ring(spring,P.cream,0,.034,0,r-.106,.076).rotation.x=PI/2;
    shade(spring,r*.955,0,.094,0);
    hits.add(foot,key,0,.149,0,r,.381,r,geo.cyl(1,1,1,16));
    hits.add(toy.root,key,0,toy.height*.505,0,.54,toy.height*.56,.521);
    if(i!==1)toy.body.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry);});
    const face=toy.bear?.head??toy.body;
    const bill=toy.body.getObjectByName('duck-bill');
    const head=at(face,0,[.673,0,.486][i],[.421,.398,.549][i]);
    head.scale.setScalar([.307,.41,.297][i]);
    const ears=new T.Mesh(masks[i].top,masks[i].material);
    const nose=new T.Mesh(masks[i].snout,masks[i].material);
    nose.position.set(0,[-.213,-.222,-.428][i],[.055,.138,.06][i]);
    ears.name='ears'+i;nose.name='snout'+i;
    if(i===2)ears.position.set(0,.321,.419);
    head.add(ears,nose);
    const lips=at(head,0,mouthY[i],mouthZ[i]);
    lips.name='lips'+i;
    detail(lips,'voice-song',p=>{
      orb(p,0x641034,0,0,0,.197,.149,.081);
      orb(p,0xff6b99,0,-.073,.059,.116,.058,.019);
    });
    const y=[3.942,5.219,3.814][i];
    const bubble=at(s.root,x,y,0,key);
    bubble.name='voice'+i;
    const rim=ring(bubble,c,0,0,-.015,.949,.072);
    rim.castShadow=false;
    const shell=s.bubble(bubble,1);
    shell.scale.set(1,1,.943);
    const tail=at(s.root,x+(i===1?.432:0),y-.966,0);
    detail(tail,'voice-bubbles',p=>{
      orb(p,P.white,0,0,0,.129);
      orb(p,P.white,-.142,-.218,0,.078);
    });
    hits.add(bubble,'voice'+i,0,0,.128,1.16,1.19,.782);
    const pair=[faces[i].clone(),faces[i].clone()];
    bubble.add(...pair);
    const tongue=at(bubble,0,-.252,.461);
    detail(tongue,'voice-laugh',p=>{
      p.add(part(geo.smile(),plastic(0x451839),0,.049,0,.128).rotateZ(PI));
      orb(p,0x451839,0,-.033,0,.113,.074,.029);
      orb(p,0xff6586,0,-.054,.027,.074,.036,.013);
    });
    function dress(a:number,b:number) {
      pair[0].geometry=faces[a].geometry;
      pair[1].visible=b>=0;
      pair[0].scale.setScalar(b>=0 ? .731 : 1);
      pair[0].position.set(b>=0?-.312:0,b>=0?.171:0,.138);
      if(b>=0){
        pair[1].geometry=faces[b].geometry;
        pair[1].scale.setScalar(.701);pair[1].position.set(.291,-.179,.311);
      }
      rim.material=plastic(colors[a]);
      ears.geometry=masks[b<0?a:b].top;
      nose.geometry=masks[a].snout;
      ears.visible=(b<0?a:b)!==i;
      nose.visible=a!==i;
      if(bill)bill.visible=a===i;
      if(toy.bear)toy.bear.nose.visible=toy.bear.smile.visible=a===i;
      tongue.visible=b<0;
    }
    dress(i,-1);
    return {toy,x,y,spring,pad,c,bubble,tail,dress,nose,lips,tongue,head,
      a:i,b:-1,pitch:1,life:0,surprise:0,catching:false,mixing:false,scale:1,from:v(x,y,0),flight:1};
  });
}

type Friend=ReturnType<typeof stage>[number];
type Grip={
  i:number; p:Touch; mode:'bubble'|'toy'|'brush'|'carry'|'stretch';
  mate?:Touch; span:number; age:number; pitch:number; heard:number; wait:number;
};

export function make(ctx: PlayContext): Activity {
  const scene = new Scene(ctx);
  const game = animals(scene);
  castShadows(scene);
  return scene.finish(game);
}

function animals(s:Scene):Activity {
  const hits=controls();
  const pals=stage(s,hits);
  const button=slider(s.root,hits,true);
  const hands=new Map<number,Grip>();
  let silly=false, which=1;
  let guide:'trade'|'switch'|'mix'|'pop'|'sweep'|'stretch'='trade';
  let last=0;
  let encore=0,chorus=0;
  const sparks=Array.from({length:3},()=>{
    const burst=at(s.root);
    const rays=Array.from({length:7},(_,i)=>star(burst,0,0,0,.25,i%2?P.sun:P.white));
    return {burst,rays,age:1};
  });
  function pop(i:number) {
    const b=sparks[i];
    b.age=0;
    b.burst.position.copy(pals[i].bubble.position);
    b.burst.position.z+=.888;
    audio.chime('pop');
  }
  function sound(friend:Friend,pitch=friend.pitch) {
    s.ctx.sound(calls[friend.a],pitch);
    if(friend.b>=0)s.ctx.sound(calls[friend.b],pitch*1.172);
  }
  function sing(i:number,emit=true,harmony=false){
    const f=pals[i];
    f.life=1;
    f.toy.squash(.656);
    if(emit){
      f.lips.getWorldPosition(f.from);
      f.from.z+=.44;
      f.flight=0;
    }
    sound(f,f.pitch*(harmony?1.25:1));
  }
  function assign(f:Friend,a:number,b=-1,pitch=1){
    f.a=a;f.b=b;f.pitch=pitch;
    f.surprise=1;
    f.dress(a,b);
  }
  function home(i:number){
    const f=pals[i];
    pop(i);
    assign(f,i);
    f.flight=0;
    f.from.copy(f.bubble.position);
    if(pals.every((p,k)=>p.a===k&&p.b<0))silly=false;
    guide='sweep';
  }
  function toggle() {
    hands.clear();
    silly=!silly;
    pals.forEach((f,i)=>{
      assign(f,i+(silly?3:0));
      f.flight=0;
      f.lips.getWorldPosition(f.from);f.from.z+=.44;
    });
    // Bear cocks his head at that unexpected meow, then tries it again.
    sing(which);
    if(silly&&which===1)encore=.994;
    which=(which+1)%3;
    guide='trade';
  }
  const lane=(x:number)=>x< -1.403?0:x>1.403?2:1;
  const span=(h:Grip)=>h.mate?Math.hypot(h.mate.x-h.p.x,h.mate.y-h.p.y):0;
  function pitch(h:Grip,next:number){
    const f=pals[h.i];
    h.pitch=clamp(next,.64,1.55);
    if(h.wait>0||Math.abs(h.pitch-h.heard)<.143)return;
    h.heard=h.pitch;h.wait=.213;
    sound(f,h.pitch);
    f.life=.74;
  }
  function aim(h:Grip){
    // Two moving bubbles can meet anywhere, even between the toys.
    for(const mate of hands.values())if(mate.i!==h.i&&mate.mode==='carry'&&
        Math.hypot(h.p.x-mate.p.x,h.p.y-mate.p.y)<1.27){
      return {f:pals[mate.i],j:mate.i,mix:true,mate};
    }
    const j=lane(h.p.x);
    if(j===h.i)return;
    const f=pals[j];
    return {f,j,mix:h.p.y>f.y-1.12};
  }
  function drop(h:Grip) {
    const source=pals[h.i];
    const dest=aim(h);
    source.from.copy(source.bubble.position);
    source.flight=0;
    if(!dest){
      source.pitch=h.pitch;
      sing(h.i,false);
      guide='trade';
      return;
    }
    const {f,j}=dest;
    // Give the incoming voice to the mouth. If it lands on the bubble,
    // keep its old voice as well. Two pictures are always enough to read.
    const {a,b,pitch}=f;
    if(dest.mix){
      if(dest.mate)hands.delete(dest.mate.p.id);
      pop(j);
      assign(f,source.a,a===source.a?b:a,source.pitch);
      guide='pop';
    }else{
      assign(f,source.a,source.b,source.pitch);
      assign(source,a,b,pitch);
      source.from.copy(f.bubble.position);
      guide=silly?'mix':'switch';
    }
    last=j;
    sing(j);
    if(j===1&&f.a!==1)encore=.994;
  }

  function down(p:Touch) {
    encore=0;
    chorus=0;
    if(p.key==='switch'){toggle();return;}
    const bubble=p.key.startsWith('voice');
    const i=bubble||p.key.startsWith('toy')?Number(p.key.at(-1)):lane(p.x);
    const f=pals[i];
    for(const h of hands.values())if(h.i===i&&h.mode!=='brush'){
      if(h.mate)return;
      h.mate=p; h.span=Math.max(.42,span(h)); h.mode='stretch';
      h.wait=0;
      return;
    }
    hands.set(p.id,{p,i,mode:bubble?'bubble':'toy',age:0,pitch:f.pitch,heard:f.pitch,wait:.198,span:0});
    sing(i,!bubble,p.count>1);
    if(!bubble&&guide==='sweep')guide='stretch';
  }
  function move(p:Touch) {
    for(const h of hands.values())if(h.mate?.id===p.id||h.mode==='stretch'&&h.p.id===p.id){
      pitch(h,pals[h.i].pitch*Math.pow(h.span/Math.max(.165,span(h)),.73));
      return;
    }
    const h=hands.get(p.id);
    if(!h)return;
    if(h.mode==='bubble'||h.mode==='toy'){
      if(Math.hypot(p.dx,p.dy)<.247)return;
      h.mode=h.mode==='toy'&&Math.abs(p.dx)>Math.abs(p.dy)*1.13&&h.age<.5?'brush':'carry';
    }
    if(h.mode==='brush'){
      const i=lane(p.x),dir=Math.sign(i-h.i);
      // A coalesced swipe can cross both boundaries before the next frame.
      while(h.i!==i)sing(h.i+=dir);
    }else if(h.mode==='carry'&&Math.abs(p.dx)<1.17){
      pitch(h,pals[h.i].pitch-p.dy*.267);
    }
  }
  function up(p:Touch,cancelled:boolean){
    for(const h of hands.values())if(h.p.id===p.id||h.mate?.id===p.id) {
      hands.delete(h.p.id);
      if(cancelled||h.mode==='brush')return;
      const f=pals[h.i];
      if(h.mode==='carry')drop(h);
      else if(h.mode==='bubble'&&h.age<.44)home(h.i);
      else if(h.mode==='stretch'||h.mode==='bubble'){
        f.pitch=h.pitch;sing(h.i,false);guide='trade';
      }
      return;
    }
  }
  function pose(f:Friend,i:number,t:number,dt:number,still:boolean){
    const {bubble,nose,tail,lips,toy,c,head,spring,tongue,pad}=f;
    let grip:Grip|undefined;
    for(const h of hands.values())if(h.i===i&&h.mode!=='brush')grip=h;
    const carried=grip?.mode==='carry';
    const pressed=grip?.mode==='toy';
    const k=still?0:f.life, beat=sin(k*PI*3)*k, lift=Math.max(0,beat);
    const delight=still?0:sin(f.surprise*PI*4)*f.surprise;
    const call=still?0:Math.abs(sin(PI*k*3))*.81*k+.23*k;
    spring.position.y=.223-.077*(pressed?1:k**9)+.039*lift;
    toy.root.position.y=spring.position.y+.095+.147*lift;
    toy.root.rotation.y=headings[i]+.13*beat;
    toy.root.rotation.z=.066*beat+.075*delight;
    const squeeze=pressed ? .125 : 0;
    toy.body.scale.x*=1+squeeze;toy.body.scale.y*=1-squeeze;
    pad.material=plastic(f.catching?P.white:c,{glow:f.life>.43?.39:0});
    if(toy.bear){
      const rig=toy.bear;
      const puzzled=still?0:Math.max(0,1-Math.abs(encore-.255)*4);
      rig.head.rotation.z+=delight*.337+.34*puzzled;
      rig.head.rotation.y-=.344*puzzled;
      rig.head.rotation.x-=.115*lift;
      rig.head.rotation.y+=delight*.462;
      rig.left.rotation.z=-.6-f.surprise*1.03;
      if(f.surprise>.61)rig.right.rotation.z+=delight*.57;
    }
    const wrong=f.a!==i;
    nose.scale.set(1+.12*call,1+.32*call,1);
    lips.visible=f.life>.017||f.catching;
    lips.scale.y=f.catching?1.35:.29+call+.36*f.life;
    lips.position.y=wrong?nose.position.y-.212:mouthY[i];
    lips.position.z=wrong?nose.position.z+.052:mouthZ[i];
    if(carried&&grip) {
      const cam=world.camera.position;
      bubble.position.set(grip.p.x,grip.p.y,0).lerp(cam,2.42/cam.z);
      bubble.position.x=clamp(bubble.position.x,-3.71,3.71);
      bubble.position.y=clamp(bubble.position.y,.633,5.68);
      f.flight=1;
    }else{
      const y=f.y+(still||s.ctx.guiding?.()?0:.084*sin(t*2.53+i*.85));
      const r=1-(1-f.flight)**3;
      bubble.position.set(mix(f.from.x,f.x,r),mix(f.from.y,y,r)+.41*sin(f.flight*PI),f.from.z*(1-r));
    }
    const stretch=grip?.mode==='stretch'||grip?.mode==='bubble'||carried;
    const pitch=grip&&stretch?grip.pitch:f.pitch;
    const size=1+.605*(1-pitch);
    const pull=grip?.mode==='stretch'?clamp((span(grip)-grip.span)*.163,-.27,.6):0;
    f.scale=mix(f.scale,size,still?1:1-Math.exp(-dt*19));
    const rise=carried?1:.21+.79*clamp(f.flight*3,0,1);
    const factor=f.scale*rise*(f.mixing?1.15:i===1?.921:1)*(1+.066*beat);
    bubble.scale.set(factor*(1+pull),factor*(1-pull*.31),factor);
    // Leave a little sky above even the biggest bubbles in landscape.
    if(!carried)bubble.position.y=Math.min(bubble.position.y,6.119-bubble.scale.y);
    bubble.rotation.z=still?0:.057*sin(t*2+i)+.123*beat;
    tail.visible=!carried&&f.flight>.66&&(i!==1||factor<1.107);
    tail.position.y=bubble.position.y-factor-.09;
    tongue.scale.y=.919+call+.488*f.life;
    head.scale.y=head.scale.x*(1+call*.076);
    f.flight=still?1:Math.min(1,f.flight+dt*2.62);
    f.life=Math.max(0,f.life-dt*1.29);
    f.surprise=Math.max(0,f.surprise-dt*1.17);
  }
  return {
    receive:kind=>({
      action:'bounce',size:.794,beats:kind==='duck'?3:2,
      to(out,i){pals[i].toy.root.localToWorld(out.set(0,pals[i].toy.height,.11));},
      onLand:i=>sing(i),
    }),
    targets:hits.targets, down,move,up,
    tick(t,dt) {
      const still=reducedMotion();
      button.tick(silly,dt);
      if(s.ctx.paused?.())encore=0;
      if(encore>0&&(encore-=dt)<=0){
        encore=0;
        sing(1);
      }
      for(const f of pals)f.catching=f.mixing=false;
      let held=0;
      for(const h of hands.values()){
        h.age+=dt;h.wait=Math.max(0,h.wait-dt);
        if(h.mode==='toy')held++;
        if(h.mode==='carry'){
          const target=aim(h);
          if(target){
            if(target.mix)target.f.mixing=true;
            else target.f.catching=true;
          }
        }
        if(h.mode==='bubble'&&h.age>.29)pitch(h,pals[h.i].pitch+(h.age-.29)*.8);
      }
      if(held<2)chorus=0;
      else if(chorus<.437&&(chorus+=dt)>=.437){
        for(const h of hands.values())if(h.mode==='toy'){
          audio.hum(harmony[h.i]);
          pals[h.i].life=1;
        }
      }
      pals.forEach((f,i)=>pose(f,i,t,dt,still));
      for(const b of sparks){
        b.age=still?1:Math.min(1,b.age+dt*2);
        b.burst.visible=b.age<1;
        if(!b.burst.visible)continue;
        b.rays.forEach((r,i)=>{
          const a=i*TAU/b.rays.length,d=.5+1.07*b.age;
          r.position.set(d*cos(a),d*sin(a)-.53*b.age**2,0);
          r.scale.setScalar(.32*(1-b.age));
          r.rotation.z=a-b.age*2;
        });
      }
    },
    hint(){
      const start=silly?2:0,end=silly?0:1;
      if(guide==='switch')return [button.hint()];
      if(guide==='pop')return [mark(pals[last].bubble)];
      if(guide==='sweep')return [mark(pals[0].head),mark(pals[2].head)];
      if(guide==='stretch')return [mark(pals[0].bubble),mark(pals[0].bubble,0,1.37)];
      if(guide==='mix')return [mark(pals[1].bubble),mark(pals[2].bubble)];
      return [mark(pals[start].bubble),mark(pals[end].head)];
    },
    cheekHint:()=>[mark(pals[1].bubble,-.682),mark(pals[1].bubble,.682)],
  };
}
