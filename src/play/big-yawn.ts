import * as THREE from 'three';
import { audio } from '../core/audio';
import { soapFilm } from '../world/film';
import { P, geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { small } from '../world/small';
import { world } from '../world/world';
import { cushion, quilt, dreamCloud, dreamToy, sleepyStar } from './yawn-props';
import { detail } from './network-finish';
import { bear, badge, clamp, crescent, dot, group, pink, pulse, shade, smooth, snooze, v, type Inlay, type Theatre } from './bear';
import type { Activity, PlayContext, Touch } from './types';

const wishes=['rocket','fish','cone'];
const { sin, PI, abs, max, min } = Math;

export function make(ctx:PlayContext) {
  return bear(ctx,bedtime);
}

function bedtime(a: Theatre): Activity {
  const duck = a.toy(11, 'duck', 1.86, -2.54,.49,.33);
  const pig = a.toy(18, 'pig', 1.86, 2.54,.49,.33);
  const sun = a.toy(22, 'sun', 1.48, 2.93,3.558,-.82);
  sun.body.getObjectByName('stand')!.visible=false;
  for (const toy of [duck,pig,sun]) toy.body.traverse(o=>{
    if(o instanceof THREE.Mesh)o.geometry=small(o.geometry);
  });
  a.bear.root.scale.setScalar(2.22); a.bear.root.position.y=.49;
  const moon=crescent(a.root,-2.93,4.91,-.78,1.023);
  moon.userData.pick='moon';
  const stars = a.inlay(a.root,Array.from({length:11},(_,i):Inlay=>[
    i%2 ? P.sun : P.white, i*.74-3.7, 4.62+1.06*sin(i*2.11),-1.9,.27,
  ]),starGeo(),plastic(P.white,{glow:.15}));
  const bubble=snooze(a);
  const grips:THREE.Mesh[]=[], clear=new THREE.MeshBasicMaterial({visible:false});
  function grip(parent:THREE.Object3D,key:string,x:number,y:number,z:number,w:number,h:number,r:number) {
    const m = new THREE.Mesh(geo.ball(8),clear);
    m.userData.pick=m.name=key;
    m.position.set(x,y,z); m.scale.set(w,h,r);
    grips.push(m); parent.add(m);
    return m;
  }
  grip(moon,'moon',0,0,0,1,1,.34);
  const sky = group(a.root,'',2.93,4.31,-.485);
  detail(sky,'nap-sun-bed',g=>{
    for(let i=-2;i<=2;i++)g.add(dot(P.white,i*.414,-.052*abs(i),.1,.448,.319-.056*abs(i),.522));
    g.add(dot(0x75cbff,0,-.161,.319,.932,.194,.261),
      dot(P.cream,0,-.114,.589,.216,.208,.071),
      badge('heart',pink,0,-.126,.644,.247));
  },'plush');
  grip(sky,'sun-quilt',0,-.119,.531,1.13,.361,.27);
  const sunGrip=grip(sun.root,'sun',0,.95,0,.76,.77,.55);
  const cast=[a.bear,duck,pig,sun];
  const sleepers=cast.map((toy,i)=>{
    const lids=toy.eyes.map(eye=>{
      const { x, y, z } = eye.position, r = eye.scale.x;
      const lid=part(geo.smile(),plastic(0x341832),x,y+.24*r,z+.26*r,r,.62*r,r).rotateZ(PI);
      lid.visible=lid.castShadow=false;eye.parent!.add(lid);
      return lid;
    });
    const home=toy.root.position.clone();
    const face=i===3?sunGrip:grip(toy.root,'nap'+i,0,[.855,.643,.526][i],.061,.584,i===0?.733:.58,.491);
    return {toy,lids,home,face,asleep:false,nap:0,rock:0,kick:0};
  });

  const beds = sleepers.slice(0,3).map(({home:{x,z}},i)=>{
    const pad=cushion(i);
    a.root.add(pad); pad.position.set(x,.289,z);
    grip(pad,'foot'+i,0,-.1,1.261,1.18,.368,.398);
    const shadow=i?shade(a.root,x,1.62,z):a.base;
    const roll=group(a.root,'',x,.239,z+1.291);
    const {hem,fabric}=quilt(i,roll);
    grip(hem,'quilt'+i,0,0,.187,.842,i===2?.32:.402,.193);
    const cloud=dreamCloud();
    a.root.add(cloud);
    const dream=grip(cloud,'dream'+i,0,0,.247,1.068,.731,.322);
    return {pad,shadow,hem,fabric,cloud,dream,cover:0,goal:0,fluff:0,image:i};
  });
  const dreams=beds.map((_,i)=>{
    const image=dreamToy(i);
    image.name='wish'+i; a.root.add(image);
    return {image,fly:1,from:v()};
  });
  const pillow=cushion(1);
  a.root.add(pillow);
  grip(pillow,'hush',0,0,0,1.24,.586,.926);
  const puff=group(a.root,'');
  const shell=part(geo.ball(24),soapFilm(),0,0,0,.657);
  shell.castShadow=shell.receiveShadow=false; shell.renderOrder=3;
  puff.add(shell,sleepyStar());
  grip(puff,'yawn',0,0,0,.827,.827,.691);
  type Mode='puff'|'face'|'quilt'|'foot'|'dream'|'sun';
  type Hold={mode:Mode;i:number;base:number;drag:boolean;awake:boolean};
  const hands=new Map<number,Hold>();
  let source=-1, age=0, carrier:number|undefined, quiet=0, prank=-1;
  let dawn=0, dim=0, guide=0;
  const flight=v(),home=v(),skyDay=new THREE.Color(0x71c4ff),night=new THREE.Color(0x313170),tint=new THREE.Color();
  function retreat(){
    prank=-1;quiet=0;
  }
  function nap(i:number,value:boolean){
    const s=sleepers[i];
    if(i<3)beds[i].goal=+value;
    if(s.asleep===value)return;
    s.asleep=value;
    if(!value)retreat();
  }
  function wake(){
    for(let i=0;i<4;i++){
      nap(i,false); cast[i].squash(.414);
    }
    hands.clear(); carrier=undefined; source=-1; guide=0; dawn=0;
    audio.chime('wake'); a.burst(1,3,.5);
  }
  // Pass the little star to the next awake friend. A child can intercept
  // it as it leaves the mouth and choose a different pillow.
  function next(){
    for(let j=1;j<=3;j++){
      const i=(source+j)%3;
      if(i!==source&&!sleepers[i].asleep)return i;
    }
    return source!==3&&!sleepers[3].asleep?3:-1;
  }
  function begin(i:number) {
    source=i;age=0;
    cast[i].squash(.37);
    audio.chime('nap');
  }
  function deliver(i:number){
    if(source<0)return;
    nap(source,true);
    if(i===source||i<0||sleepers[i].asleep)i=next();
    source=i;age=0;carrier=undefined;
    audio.chime(i<0?'nap':'boop');
  }
  function point(p:Touch,out:THREE.Vector3){
    const camera=world.camera.position;
    out.set(p.x,p.y,0).lerp(camera,1.92/camera.z);
    out.x=clamp(out.x,-3.56,3.56); out.y=clamp(out.y,.62,5.47);
  }
  function landing(p:Touch){
    if(p.y>3.94&&p.x>1.59)return 3;
    return p.x < -1.27 ? 1 : p.x>1.27 ? 2 : 0;
  }
  function move(p:Touch){
    const f=hands.get(p.id);
    if(!f)return;
    f.drag ||= Math.hypot(p.dx,p.dy)>.297;
    if(!f.drag)return;
    const {i,mode}=f;
    if(mode==='puff'&&carrier===p.id)point(p,puff.position);
    if(mode==='quilt')beds[i].goal=clamp(f.base+p.dy/[1.38,.86,.682][i]);
    if(mode==='foot')beds[i].fluff=1;
    if(mode==='face')sleepers[i].rock=clamp(p.dx,-1,1);
    if(mode==='sun')dawn=clamp(p.dy,-1.1,.66);
    if(mode==='dream')point(p,dreams[beds[i].image].image.position);
  }
  const held=(i:number,mode:Mode)=>{
    for(const h of hands.values())if(h.i===i&&h.mode===mode)return true;
    return false;
  };
  return {
    targets:()=>grips,
    down(p){
      quiet=0;
      const key=p.key;
      if(key==='hush'){
        retreat();a.burst(0,3.88);audio.material('plush',.6);
        return;
      }
      let i=Number(key.at(-1));
      let mode:Mode;
      if(key==='yawn'&&carrier===undefined&&source>=0){
        i=source;mode='puff'; carrier=p.id;
        point(p,puff.position);audio.chime('grab');
      }else if(key==='sun'||key==='sun-quilt'){
        mode='sun';i=3;audio.material('plush',.57);
      }else if(key.startsWith('dream')){
        mode='dream';guide=2;
        const d=dreams[beds[i].image];d.fly=1;
        audio.chime('grab');
      }else if(key.startsWith('quilt')){
        mode='quilt';guide=1;
        audio.material('plush',.83);
      }else if(key.startsWith('foot')){
        mode='foot';beds[i].fluff=1;sleepers[i].kick=1;
        if(sleepers[i].asleep)a.ctx.sound('giggle'); else audio.material('rubber',.63);
      }else if(key.startsWith('nap')&&sleepers[i].asleep){
        mode='face';sleepers[i].rock=.42;
        audio.material('plush',.53);
      }else{
        if(source>=0){
          if(carrier===undefined)deliver(key.startsWith('nap')?i:next());
          return;
        }
        if(!key.startsWith('nap'))i=sleepers.findIndex(s=>!s.asleep);
        if(i<0){wake();return;}
        begin(i);
        // The first pat can grow straight into a carry with no re-grab.
        mode='puff';carrier=p.id;
      }
      hands.set(p.id,{mode,i,base:beds[i]?.cover??0,drag:key==='yawn',awake:!sleepers[i].asleep});
    },
    move,
    up(p,cancelled){
      const f=hands.get(p.id);
      if(!f)return;
      if(!cancelled)move(p);
      hands.delete(p.id);
      const {i,mode,drag}=f;
      if(mode==='puff'&&p.id===carrier){
        carrier=undefined;
        if(cancelled)source=-1;
        else if(drag)deliver(landing(p));
      }
      if(mode==='quilt'){
        const b=beds[i];
        b.goal=cancelled?f.base:drag?+(b.goal>.49):+(b.goal<.5);
        if(!cancelled){
          nap(i,!!b.goal);
          if(source===i&&!b.goal){source=-1;carrier=undefined;}
          if(source===i)deliver(next());
          else audio.chime(b.goal?'nap':'wake');
        }
      }
      if(mode==='face'&&!cancelled&&!drag&&p.age<.55){
        nap(i,false); cast[i].squash(.52); a.ctx.sound(i===1?'duck':'giggle');
      }
      if(mode==='foot'&&f.awake&&!cancelled&&!drag&&source<0)begin(i);
      if(mode==='sun'){
        dawn=0;
        if(cancelled)return;
        if(drag?p.dy<-.33:p.key==='sun-quilt'&&!sleepers[3].asleep) {
          nap(3,true);
          if(source===3)deliver(next());
          else audio.chime('nap');
        }else if(sleepers.some(s=>s.asleep)||source>=0)wake();
        else begin(0);
      }
      if(mode==='dream'){
        const d=dreams[beds[i].image];
        d.from.copy(d.image.position);
        if(!cancelled){
          const j=landing(p);
          if(drag&&j<3&&j!==i&&!held(j,'dream')){
            const b=beds[i], dest=beds[j];
            [dest.image,b.image]=[b.image,dest.image];
            nap(j,true);a.burst(dest.cloud.position.x,dest.cloud.position.y);
          }
          d.fly=0;audio.chime('whoosh');
        }
      }
    },
    tick(t,dt){
      const still=reducedMotion(), ease=smooth(14,dt);
      if(source>=0){
        age+=dt;
        if(carrier!==undefined)age=min(age,.87);
        else if(age>=1.51)deliver(next());
      }
      const all=sleepers.every(s=>s.asleep);
      if(all&&!hands.size)quiet+=dt;
      if(all&&prank<0&&quiet>1.12){
        prank=0; audio.material('breath',1.18);
      }
      // Duck waddles across on the snore, deposits a pillow and sneaks
      // back. Tapping the pillow frees the crown and invites a repeat.
      if(prank>=0){
        const prev=prank;
        prank=min(5,prank+dt);
        if(prev<.68&&prank>=.68)a.ctx.sound('duck');
        if(prev<2.49&&prank>=2.49)audio.material('plush',.83);
      }
      const outing=still?0:clamp((prank-.61)/1.27)-clamp((prank-2.85)/1.22);
      const walking=prank>.53&&prank<3.99;
      const snore=still?0:pulse(prank/.78);
      pillow.visible=prank>.87;
      if(pillow.visible){
        const k=still?1:clamp((prank-.87)/1.62);
        pillow.position.set(-2.54+2.19*k,.47+2.946*k+1.52*sin(k*PI),1.41-.88*k);
        const bounce=still?0:pulse((prank-2.49)/.39);
        pillow.scale.setScalar(.796*clamp(k*6)*(1+.085*bounce));
        pillow.scale.y*=1.235-.39*bounce;
        pillow.rotation.x=.151+.13*bounce;
        pillow.rotation.z=-.21*sin(k*PI)+.102;
      }
      let count=0;
      for(const s of sleepers)if(s.asleep)count++;
      const shade=clamp(count*.25-dawn);
      if(dim!==shade){
        dim=shade;
        a.ctx.sky(dim?tint.copy(skyDay).lerp(night,dim).getHex():undefined);
      }
      stars.visible=count>0;
      if(stars.visible){
        stars.count=all?11:count*2;
        const matrices=stars.instanceMatrix.array;
        for(let i=0;i<stars.count;i++){
          const n=i*16;
          matrices[n]=matrices[n+5]=matrices[n+10]=still?.25:.221+.056*sin(2*t+i);
        }
        stars.instanceMatrix.needsUpdate=true;
      }
      const yawning=source<0?0:pulse(age/1.04);
      sleepers.forEach((s,i)=>{
        const {toy,home:pos}=s;
        s.nap+=(+s.asleep-s.nap)*ease;
        s.kick=max(0,s.kick-1.83*dt);
        if(!held(i,'face'))s.rock*=1-ease;
        const asleep=s.asleep&&!(i===1&&walking);
        const k=i===source?yawning:0;
        const kick=still?0:s.kick*sin(s.kick*PI*4);
        toy.root.position.copy(pos);
        toy.body.rotation.z=still?0:-.136*k+(i===1?-.118:.125)*s.nap+kick*.19-.169*s.rock;
        toy.body.scale.y*=1+(still?0:.129*k+.013*s.nap*sin(t*2.18+i));
        if(i===1){
          toy.root.position.x+=1.139*outing;
          toy.root.position.y+=.625*sin(PI*outing)+(.127*abs(sin(14*prank))-.451)*outing;
          toy.root.position.z+=1.92*outing;
          toy.root.rotation.y=.691*outing;
          toy.body.rotation.z+=sin(14*prank)*.245*outing;
        }
        if(i===3){
          toy.root.position.y+=dawn-.179*s.nap;
          sky.position.y=4.31+dawn-.09*s.nap;
        }
        for(let j=0;j<toy.eyes.length;j++){
          const eye=toy.eyes[j];
          eye.visible=!asleep;s.lids[j].visible=asleep;
          eye.scale.y*=1-.92*k;
        }
        if(i===0){
          a.mouth(max(k,snore));a.paws(.597+1.53*k+1.03*abs(kick));
          if(s.asleep)a.rig.head.rotation.set(.101-.194*snore,.181*s.rock,.127);
          else a.rig.head.rotation.x-=.21*k;
          a.rig.crown.visible=prank<2.07;
          bubble(s.asleep?1+snore*2.29:0,t);
        }
      });
      const caught=carrier!==undefined&&hands.get(carrier)?.drag;
      puff.visible=source>=0&&(age>.19||!!caught);
      if(puff.visible){
        const i=source,j=next();
        const from=sleepers[i].home;
        if(!caught){
          const fly=still?0:clamp((age-.72)/.79);
          const to=sleepers[j<0?i:j].home;
          const rise=clamp((age-.19)/.56);
          const y=from.y+[1.88,1.19,.78,1.36][i];
          puff.position.set(from.x+rise*.8*(i===1||i===0?1:-1),y+rise*(i===3?.3:.79),1.94);
          home.set(to.x,to.y+[1.88,1.19,.78,1.36][j<0?i:j],1.94);
          puff.position.lerp(home,fly);
          puff.position.y+=.74*sin(fly*PI);
          puff.scale.setScalar(still?1:.024+.976*rise-.65*fly**4);
        }else puff.scale.setScalar(1);
        puff.rotation.z=still?0:.178*sin(t*3);
      }
      beds.forEach((b,i)=>{
        const s=sleepers[i];
        b.cover+=(b.goal-b.cover)*(held(i,'quilt')?smooth(28,dt):ease);
        b.fluff=max(0,b.fluff-2.17*dt);
        const fluff=still?0:sin(b.fluff*2*PI)*b.fluff;
        b.pad.scale.set(1+.21*fluff,1-.38*fluff,1+.091*fluff);
        s.toy.root.position.y-=.114*fluff;
        b.shadow.position.set(s.toy.root.position.x,.025,s.toy.root.position.z);
        const peek=still?0:.83*pulse(1-s.kick);
        const h=.133+b.cover*(1-peek)*[1.365,.776,.451][i];
        b.fabric.scale.y=h;b.hem.position.y=h;
        b.hem.rotation.z=still?0:.057*s.rock;
        b.dream.userData.keepsake=wishes[b.image];
        const img=dreams[b.image],picked=held(i,'dream');
        const show=s.nap*(i===1?1-outing:1);
        b.cloud.visible=show>.059;
        b.cloud.position.set([0,-2.38,2.244][i],[5.051,3.45,3.138][i],.486);
        if(!still)b.cloud.position.y+=.062*sin(2*t+i);
        b.cloud.scale.setScalar(.918*show);
        img.image.visible=b.cloud.visible||picked||img.fly<1;
        if(!img.image.visible)return;
        if(picked)img.image.scale.setScalar(1.78);
        else{
          img.fly=min(1,img.fly+dt*.747);
          const arc=still?0:pulse(img.fly);
          flight.copy(b.cloud.position);flight.z+=.499;
          if(img.fly<1&&!still){
            flight.lerp(img.from,1-img.fly);
            flight.x+=arc*(i===1?1:-1)*1.302;
            flight.y+=arc*(i===0?-.911:1.632);
            flight.z+=arc;
          }
          img.image.position.copy(flight);
          img.image.scale.setScalar(1.091*show+.931*arc);
          img.image.rotation.y=still?0:sin(2*t+i)*.221+arc*.44;
        }
      });
    },
    hint(){
      if(source>=0||sleepers.every(s=>s.asleep)&&prank<4.1)return null;
      if(!sleepers.some(s=>s.asleep))return [a.pointOn(a.rig.tie,0,0,.061)];
      if(guide===0){
        const {hem,goal}=beds[0];
        return [a.pointOn(hem,0,0,.187),a.pointOn(hem,0,goal?-1.31:1.31,.187)];
      }
      const i=sleepers.findIndex(s=>s.asleep);
      if(guide===1&&i<3)return [a.pointOn(beds[i].dream),a.pointOn(sleepers[(i+1)%3].face)];
      return [a.pointOn(sunGrip),a.pointOn(sunGrip,0,.64)];
    },
    dispose(){a.ctx.sky();},
  };
}
