import * as T from 'three';
import { audio } from '../core/audio';
import { remember } from './memory';
import { thankYou } from './thank-you';
import { P, confetti, plastic, ease, reducedMotion } from '../world/kit';
import { small } from '../world/small';
import { world } from '../world/world';
import { Scene, clamp, TAU, mix, shade, at as v, handle, mark } from './land-kit';
import { detail } from './network-finish';
import { at, orb, disc, ring, star, box, face } from './network-kit';
import type { PlayContext, Activity, Touch } from './types';

const {sin,cos,PI}=Math;
const unit=(n:number)=>clamp(n,0,1);
const keepsakes=['marble','flower','train','pig','heart'];
const candy=[0xfb2359,0xff9e11,0x18c983,0x207afb,0x853fdb];
const hop=(n:number)=>4*n*(1-n);

// The parcel and lid are separate moulds. The bow can be tugged from
// either end without stretching the star stitching on the box.
function parcel(g:T.Group,i:number) {
  const color=candy[i],size=1.115-i*.155;
  const gift=at(g),top=at(gift,0,2.81);
  gift.name='parcel-'+i;
  detail(gift,'wrapping-'+i,b=>{
    box(b,color,0,1.36,0,3.75,2.69,2.72,.25);
    box(b,P.sun,0,1.36,0,.59,2.7,2.8,.08);
    box(b,P.sun,0,1.36,0,3.81,2.7,.56,.053);
    for(const d of [-1,1]){
      box(b,P.cream,d*.198,1.25,1.411,.042,2.406,.018,.008);
      star(b,d*1.013,1.3,1.39,.69);
      for(let j=0;j<12;j++)orb(b,P.cream,d*(.563+(j%3)*.427),.414+Math.floor(j/3)*.56,1.36,.064);
    }
  });
  detail(top,'gift-top-'+i,b=>{
    box(b,0xa51646,0,-.331,0,3.876,.132,2.909,.062);
    box(b,color,0,0,0,4.04,.68,3.04,.19);
    box(b,P.sun,0,0,0,.62,.735,3.15,.088);
    box(b,P.sun,0,.025,0,4.103,.731,.594,.069);
    box(b,0xffaf12,0,.652,.063,.59,.622,.755,.216);
    for(const d of [-1,1])box(b,P.cream,d*.198,-.01,1.589,.042,.665,.018,.008);
  });
  const loops=[-1,1].map(d=>{
    const knot=at(top,d*.138,.557,.008);
    detail(knot,'gift-loop'+d,b=>{
      const loop=ring(b,P.sun,.506*d,.278,0,.43,.111);
      loop.scale.set(1.52,.846,2.71);loop.rotation.z=.46*d;
      box(b,P.sun,d*.34,-.097,.649,.38,.093,1.422,.037).rotation.y=.642*d;
      box(b,P.cream,d*.364,-.047,.729,.058,.023,1.011,.008).rotation.y=.642*d;
    },'silk');
    return knot;
  });
  return {gift,top,size,loops};
}

function prizes(s:Scene) {
  const [ball,flower,train,pig]=Array.from({length:4},()=>at(s.root));
  ball.name='beach-ball';flower.name='jack-flower';train.name='tiny-train';pig.name='blimp';
  detail(ball,'play-ball',b=>{
    orb(b,P.sky,0,0,0,.784);
    for(const d of [-1,1]){
      orb(b,0xf62b5a,0,d*.497,0,.601,.314,.602);
      ring(b,P.sun,0,d*.437,0,.641,.055).rotateX(PI/2);
    }
    star(b,0,0,.786,.72,P.cream);
  });
  const stem=at(flower,0,-.68,0);
  detail(stem,'jack-coil',g=>{
    const path=Array.from({length:41},(_,j)=>v(.149*sin(TAU*j/10),j*.024,.149*cos(TAU*j/10)));
    const spring=new T.TubeGeometry(new T.CatmullRomCurve3(path),54,.054,6);
    g.add(new T.Mesh(spring,plastic(0x18d08c)));
    disc(g,0x138149,0,0,0,.431,.121);
  });
  const blossom=at(flower,0,.269);
  detail(blossom,'jack-bloom',b=>{
    for(let j=0;j<8;j++)orb(b,j%2?0xfb2364:0xff6192,.5*sin(j*PI/4),.5*cos(j*PI/4),0,.26,.26,.188);
    orb(b,P.sun,0,0,.107,.443,.441,.208);
  });
  face(blossom,.081,.319,.491);
  // Keep the little train and inflatable pig out of the opening frame.
  const toys=Array.from({length:2},()=>undefined as ReturnType<Scene['toy']>|undefined);
  const heart=at(s.root);heart.name='bear-heart';
  // Bear ties a bow on his own little thank-you, ready to give back.
  thankYou(heart);
  const prizes=[ball,flower,train,pig,heart];
  function unpack(i:number){
    if(i<2||toys[i-2])return;
    const toy=toys[i-2]=s.toy(i===2?8:18,i===2?1.58:1.691,0,-.644,0,prizes[i]);
    toy.root.rotation.y=i===2?-.774:-.244;
    toy.body.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry);});
  }
  return {
    prizes,unpack,
    tick(t:number){
      const spring=.72+.24*sin(t*6);
      stem.scale.y=spring;blossom.position.y=-.68+.96*spring;
      for(let i=0;i<toys.length;i++){
        const toy=toys[i];
        if(toy)toy.root.visible=prizes[i+2].visible;
      }
    },
  };
}

function chicken(g:T.Group){
  const bird=at(g),head=at(bird,0,4.03),eyes=at(head);
  detail(bird,'squeaker-belly',b=>{
    orb(b,P.sun,0,1.55,0,1.38,1.343,1.122);
    orb(b,0xffec88,0,1.36,.725,.997,.939,.528);
    for(const d of [-1,1]) {
      disc(b,P.peach,d*.592,.48,0,.131,.57);
      for(const j of [-1,0,1])orb(b,0xff7422,d*.611+j*.215,.182,.308,.199,.181,.62-.12*j*j).rotation.y=j*.31;
    }
    ring(b,P.red,0,2.77,0,.577,.128).rotation.x=PI/2;
    ring(b,P.peach,0,2.624,.754,.151,.031);
    orb(b,0xff9617,0,2.44,.889,.204);
    orb(b,P.sun,0,2.46,.919,.199,.19,.198);
    orb(b,P.ink,0,2.397,1.112,.042,.061,.018);
    orb(b,P.cream,-.067,2.534,1.086,.061,.031,.016).rotation.z=.361;
  },'rubber');
  const neck=disc(bird,P.sun,0,3.04,0,.493,1);
  const wings=[-1,1].map(d=>{
    const wing=at(bird,d*1.091,2.079,.297);
    detail(wing,'squeaker-wing'+d,b=>{
      orb(b,0xffad13,d*.129,-.304,0,.497,.713,.39);
      for(let i=0;i<3;i++){
        orb(b,0xffbd1e,d*(i*.23-.083),-.687+i*.121,.104,.207,.573-i*.049,.27);
        orb(b,0xffed82,d*(i*.23-.083),-.721+i*.121,.357,.061,.129,.057);
      }
    });
    return wing;
  });
  detail(head,'squeaker-head',b=>{
    orb(b,P.sun,0,0,0,1.198,1.083,1.027);
    for(let i=-1;i<=1;i++)orb(b,P.red,i*.341,.994,0,.233,.521-.14*i*i,.237).rotation.z=-i*.46;
    for(const d of [-1,1]){
      orb(b,0xff7e67,d*.801,-.185,.77,.222,.136,.069);
      orb(b,P.red,d*.136,-.883,.608,.191,.432,.178);
    }
    orb(b,0xff7214,0,-.293,1.036,.481,.226,.552).rotation.x=.094;
    for(const d of [-1,1])orb(b,0x8e3714,d*.152,-.121,1.31,.047,.029,.061);
  });
  for(const d of [-1,1]) {
    orb(eyes,P.white,d*.426,.213,.848,.371,.447,.271);
    orb(eyes,P.ink,d*.392,.184,1.076,.161,.208,.093);
    orb(eyes,P.white,d*.392-.045,.267,1.154,.051);
  }
  const beak=at(head,0,-.33,.888);
  orb(beak,0xa0232f,0,-.034,.233,.481,.077,.404);
  orb(beak,P.peach,0,-.115,.228,.509,.122,.412);
  orb(beak,P.pink,0,-.02,.436,.241,.056,.157);
  bird.name='squeaker';
  return {bird,head,beak,neck,eyes,wings};
}

export function make(ctx: PlayContext): Activity {
  const scene = new Scene(ctx);
  return scene.finish(gifts(scene));
}

function gifts(s:Scene):Activity {
  const {root:g,ctx}=s;
  const boxes=candy.map((_,i)=>parcel(g,i));
  const shadow=shade(g,2.66,0,.018,0);
  const bear=s.toy(1,1.736,2.851,.07,-.18);
  const rig=bear.bear!;
  const paw=rig.right.position.clone();
  const tongue=orb(rig.head,0xff667f,0,-.181,.52,.062,.081,.036);
  tongue.name='little-lick';tongue.visible=false;
  let dessert=false;
  bear.body.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry);});
  const mat=shade(g,1.34,2.84,.017,-.18);
  const peep=at(g);
  peep.name='gift-peek';
  box(peep,0x422357,0,0,.064,3.44,1.16,2.507,.22);
  const peekEyes=at(peep,0,.074,1.326);
  for(const d of [-1,1]){
    orb(peekEyes,P.cream,d*.466,0,0,.278,.274,.106);
    orb(peekEyes,P.ink,d*.434,0,.088,.164,.18,.086);
    orb(peekEyes,P.white,d*.434-.059,.067,.161,.055);
  }
  const {bird,head,beak,neck,eyes,wings}=chicken(g);
  const egg=at(g);egg.name='chicken-egg';
  detail(egg,'chicken-egg',b=>{
    orb(b,P.cream,0,0,0,.756,.976,.756);
    for(let i=0;i<9;i++){
      const a=i*TAU/9;
      star(b,.758*sin(a),.071*cos(a*3),.758*cos(a),.318,candy[i%5]).rotateY(a);
    }
  });
  const {prizes:items,unpack,tick}=prizes(s);
  const spot=shade(g,.876,-2.54,.015,.41);
  const hits:T.Object3D[]=[];
  function grip(parent:T.Group,key:string,x:number,y:number,z:number,w:number,h:number,d:number){
    const target=at(parent,x,y,z,key);
    target.name=key;
    handle(target,0,0,0,w,h,d);hits.push(target);
    return target;
  }
  const friend=grip(bear.root,'give',0,.79,.18,.607,.822,.433);
  const bow=grip(g,'ribbon',0,0,0,1.74,.94,.863);
  const prize=grip(g,'trinket',0,0,0,1.016,1.014,.726);
  const squeeze=grip(bird,'squeeze',0,2.794,.543,2.12,3.29,1.28);
  const shell=grip(egg,'crack',0,0,0,.917,1.088,.898);

  let index=0,age=10,open=0,twist=0,wiggle=0,squash=0,speed=0;
  let hatch=-1,shake=0,wait=0;
  let wrap=3,delivery=false,pocket=false,prizeAge=0,toss=1,sendBack=false;
  let gift=-1,clue:'bow'|'present'|'shake'='bow';
  let owner:number|undefined,carrier:Touch|undefined;
  const ribbons=new Map<number,{lift:number;side:number;last:number;shake:boolean}>();
  let extra=0;
  const pos=v(0,0),source=v(0,0),carry=v(0,0),pocketPoint=v(0,0),vault=v(0,.74,.08),mouth=v(0,0);
  let shower:ReturnType<typeof confetti>|undefined;
  function sparkle(y:number,n=19,x=0){
    shower?.();shower=confetti(g,v(x,y,.84),{n,power:2.39,stars:true});
  }
  function next(){
    if(index===5)return;
    const i=index++;
    age=prizeAge=0;shake=0;toss=1;sendBack=false;
    gift=i<4?i:-1;
    if(gift>=0){unpack(gift);clue='present';}
    if(index===5){ctx.sound('duck');audio.chime('yay');}
    else audio.material((['rubber','metal','wood','rattle'] as const)[i],.88);
    sparkle(index===5?2.59:1.91,index===5?39:19);
  }
  function reset(){
    index=0;age=0;gift=-1;hatch=-1;owner=undefined;
    open=twist=0;speed=squash=0;
    clue='bow';sparkle(1.61);ctx.sound('pop');
  }
  function give(fromPocket:boolean){
    sendBack=fromPocket||gift!==4;
    delivery=fromPocket;wrap=0;carrier=undefined;ribbons.clear();
    if(index===5){index=0;age=5;hatch=-1;owner=undefined;}
    if(delivery){pocket=true;gift=-1;source.copy(pocketPoint);}
    else source.copy(pos);
    clue='shake';audio.material('paper',.88);
  }
  function tug(p:Touch){
    const r=ribbons.get(p.id);
    if(!r)return;
    // Pull either loop away from the knot, or use opposite hands.
    if(!r.side&&Math.abs(p.dx)>.09)r.side=Math.sign(p.dx);
    r.lift=clamp(Math.max(p.dy*.76,p.dx*r.side*.531),0,1.27);
    if(Math.abs(p.dx-r.last)>.684){
      if(r.last&&Math.sign(p.dx-r.last)!==Math.sign(r.last))r.shake=true;
      r.last=p.dx;
      shake=clamp(p.dx,-1,1);
      if(!wiggle){
        if(index===4)ctx.sound('duck',1.36);
        else audio.material((['rubber','metal','wood','rattle'] as const)[index],.72);
      }
      wiggle=.28;
    }
  }
  return {
    targets:()=>hits,
    receive(kind){
      pocketPoint.set(0,2.32,2.26);
      return {
        action:'ride',size:.89,
        to(out){out.copy(pocketPoint);},
        onLand(){dessert=kind==='cone';give(true);},
      };
    },
    hint(){
      if(wrap<2.31)return null;
      if(hatch>=0)return [mark(shell)];
      if(index===5)return [mark(squeeze)];
      if(clue==='present'&&gift>=0)return [mark(prize),mark(friend)];
      const p=mark(bow);
      if(clue==='shake')return [p,v(-1.27,p.y),v(1.17,p.y),p];
      return [mark(bow,.69),v(p.x+2.31,Math.min(5.44,p.y+1.21),p.z)];
    },
    down(p){
      // Excited extra taps make Bear bounce without losing the parcel.
      if(wrap<2.31){bear.squash(.84);audio.material('plush',.72);return;}
      if(hatch>=0){reset();return;}
      if(index===5){
        if(owner==null){owner=p.id;speed=6.21;audio.chime('squeak');}
        return;
      }
      if(p.key==='trinket'&&gift>=0&&!carrier){
        carrier=p;carry.copy(pos);audio.material('rubber',.77);return;
      }
      if(p.key==='give'&&gift>=0){give(false);return;}
      if(carrier){give(false);return;}
      if(!ribbons.size){wait=extra=0;audio.material('paper',.62);shake=0;}
      ribbons.set(p.id,{lift:0,side:Math.abs(p.x-bow.position.x)<.253?0:Math.sign(p.x-bow.position.x),last:0,shake:false});
    },
    move(p){
      if(owner===p.id)speed+=clamp(-p.dy,-1,1);
      else tug(p);
    },
    up(p,cancelled){
      if(owner===p.id){
        owner=undefined;
        if(!cancelled){hatch=0;audio.chime('boing');}
        return;
      }
      if(carrier?.id===p.id){
        carrier=undefined;
        if(!cancelled&&(Math.hypot(p.dx,p.dy)<.43||p.x>-1.62))give(false);
        else if(!cancelled){toss=0;ctx.sound(gift===2?'train':'boing');}
        return;
      }
      const r=ribbons.get(p.id);
      if(!r)return;
      if(!cancelled)tug(p);
      ribbons.delete(p.id);
      if(cancelled||index===5)return;
      if(ribbons.size){
        extra+=r.lift;
        return;
      }
      if(!r.shake&&((wait<.41&&Math.hypot(p.dx,p.dy)<.38)||r.lift+extra>.737)){
        next();
      }else{
        clue='bow';bear.squash(.44);ctx.sound('giggle');
      }
    },
    tick(t,dt){
      const still=reducedMotion(),damp=still?1:1-Math.exp(-dt*17);
      const prev=wrap;
      wrap=Math.min(3,wrap+dt);
      const wrapping=wrap<2.31;
      if(prev<1.17&&wrap>=1.17){
        bear.squash(.743);ctx.sound('giggle');sparkle(2.05,15,-1.99);
      }
      if(prev<2.31&&!wrapping){
        gift=sendBack?4:-1;
        if(sendBack){
          remember('quilt',true);
          clue='present';prizeAge=0;toss=1;
          sparkle(1.5,12,2.45);audio.chime('pop');
        }
      }
      const pass=ease.inOut(unit((wrap-.44)/.736));
      const handoff=wrapping?pass*(1-ease.inOut(unit((wrap-1.57)/.74))):0;
      const hug=wrapping?unit((wrap-1.02)*5)*unit((2.26-wrap)*4):0;
      age+=dt;
      const entering=still?1:unit(age/.51);
      const n=boxes[Math.min(index,4)];
      const peek=ribbons.size>0;
      if(peek)wait+=dt;
      let tension=0,lean=0;
      for(const r of ribbons.values()){
        tension+=r.lift;lean+=r.lift*r.side;
      }
      const gap=peek ? .672+.421*Math.min(1,tension) : wrapping ? unit(1-wrap*2.51)+hug : 0;
      open+=(gap-open)*damp;twist+=(lean-twist)*damp;
      wiggle=Math.max(0,wiggle-dt);
      const jolt=still?0:wiggle*shake*Math.sin(wiggle*23);
      // Leave room for the recipient. Bear steps forward to unwrap the
      // miniature box, and the child gets the big one back.
      const centre=index===0?-.631:0;
      const x=mix(centre,.489,handoff)-1.483*hug+jolt;
      const y=.037+handoff*.474+hop(entering)*.797;
      const size=mix(n.size,.337,handoff)*Math.max(.002,still?1:ease.back(entering));
      boxes.forEach(({gift:box,top,size:old,loops},i)=>{
        const outgoing=i===index-1&&entering<1;
        box.visible=i===index||outgoing;
        if(!box.visible)return;
        box.scale.setScalar(outgoing?old*(1-entering*entering):size);
        box.position.set(outgoing?(i===0?-.631:0):x,outgoing?0:y,handoff*1.16);
        box.rotation.y=still?0:sin(t*1.73)*.096;
        box.rotation.z=outgoing?entering*.18:jolt*.41-twist*.094;
        top.position.y=2.81+(outgoing?2.18*entering:open*1.185);
        top.position.x=outgoing?(i%2?1:-1)*entering*4.06:twist*.187;
        top.rotation.z=outgoing?(i%2?1:-1)*entering*1.53:twist*.165;
        loops.forEach((loop,j)=>{
          const d=j?1:-1;
          const stretch=outgoing?0:unit(tension+(wiggle*.4))*unit(1+twist*d);
          loop.scale.set(1+stretch*.941,1-stretch*.756,1);
          loop.rotation.z=-d*.31*stretch;
          loop.position.y=.557+stretch*.177;
        });
      });
      bow.visible=index<5;
      bow.position.set(x,y+(3.52+open)*size,.42);bow.scale.setScalar(Math.max(.59,size));
      shadow.scale.set(5.11*size,3.19*size,1);
      shadow.position.x=x;
      peep.visible=peek&&index<5&&open>.09;
      peep.position.set(x,y+size*(2.43+open*.541),.008);
      peep.rotation.copy(n.gift.rotation);
      peep.scale.set(size,size*open,size);
      peekEyes.scale.y=still?1:.17+.83*unit(Math.abs((t+.26)%2.48-.187)*12);
      peekEyes.position.x=twist*.273;
      const watching=index!==5;
      bear.root.visible=mat.visible=watching;
      bear.root.position.set(2.96-2.19*handoff,.047+(still?0:hug*.184),-.18);
      mat.position.x=bear.root.position.x;
      bear.root.scale.setScalar(1.736+1.19*handoff);
      bear.root.rotation.y=-.534+.48*handoff;
      rig.head.rotation.x=.071*Math.sin(t*3)+.149*hug;
      rig.head.rotation.z+=.166*open-.29*hug;
      // Look at the unlikely topping, glance up at the child, try a lick.
      const taste=delivery && dessert && wrapping;
      tongue.visible=taste && wrap>1.24 && wrap<1.63;
      if(taste) {
        const turn=still?0:hop(unit((wrap-.47)/.78));
        rig.head.rotation.y+=.45*turn;
        rig.head.rotation.z+=.27*turn;
        tongue.scale.y=.081*(still?1:.61+.78*hop(unit((wrap-1.24)/.39)));
      }
      rig.left.position.set(-paw.x+.103*hug,paw.y,paw.z+.298*hug);
      rig.right.position.set(paw.x-.103*hug,paw.y,paw.z+.298*hug);
      rig.left.rotation.z=-.698+1.291*hug-.524*open;
      if(wrapping)rig.right.rotation.z=.69-.977*hug;
      tick(t);
      prizeAge+=dt;
      toss=unit(toss+dt*1.24);
      const k=still?1:unit(prizeAge/.883);
      if(carrier){
        const depth=1-1.756/world.camera.position.z;
        pos.set(clamp(carry.x+carrier.dx*depth,-3.36,3.36),clamp(carry.y+carrier.dy*depth,.66,4.72),1.756);
      }else if(wrapping){
        vault.set(mix(centre,.74,pass),.771+pass*.204+hug*.436,.08+pass*1.01+hug*.53);
        pos.lerpVectors(source,vault,unit(wrap/.49));
        if(taste){
          const lift=ease.inOut(unit(wrap/.716))*(1-ease.inOut(unit((wrap-1.59)/.68)));
          rig.head.localToWorld(mouth.set(-.067,-.424,.621));
          mouth.x-=.326*(1-hug);
          pos.lerp(mouth,lift);
        }
        if(delivery)pocketPoint.copy(pos);
      }else if(gift>=0){
        const bounce=still?0:1.319*hop(k)+1.57*hop(toss)+.271*Math.abs(sin(4*t))*(gift===0?1:.26);
        const follow=prizeAge<.883||still?1:damp;
        pos.x+=(mix(gift===4?2.54:0,-2.758,k)-pos.x)*follow;
        pos.y+=(mix(gift===4?1.41:2.474,.91,k)+bounce-pos.y)*follow;
        pos.z+=(.64+1.94*hop(k)-pos.z)*follow;
      }
      if(pocket&&!wrapping)pocketPoint.set(2.873,.59,1.042);
      // While the toy is tiny and still in the box, its full-size grab
      // volume would steal the next pat from a fast pair of hands.
      prize.visible=gift>=0&&!wrapping&&k>=.225;
      prize.userData.keepsake=keepsakes[gift];
      prize.position.copy(pos);
      spot.visible=prize.visible;
      spot.position.x=pos.x;
      items.forEach((item,i)=>{
        item.visible=gift===i;
        if(!item.visible)return;
        item.position.copy(pos);
        const amount=wrapping?1-.621*unit(wrap*2)+.31*hug:Math.max(.001,ease.back(k));
        const size=amount*(i===3?carrier?1.73:1.24:1);
        const press=carrier&&i!==3?.165:0;
        item.scale.set(size*(1+press),size*(1-press),size);
        item.rotation.z=still?0:.19*sin(4.5*t)+(1-k)*1.37+hop(toss)*(i===0?2.64:.49);
      });
      if(hatch>=0){
        hatch+=dt;
        if(hatch>=1.47)reset();
      }
      const lay=hatch<0?0:unit(hatch/.966);
      egg.visible=hatch>=.236;
      egg.scale.setScalar(Math.max(.01,ease.back(unit((hatch-.236)*2.49))));
      egg.position.set(0,.996+(still?0:2.26*hop(unit((hatch-.26)/.846))),1.721);
      egg.rotation.z=still?0:.212*Math.sin(16*t);
      bird.visible=index===5;
      if(!bird.visible)return;
      for(let i=0;i<3;i++){
        speed+=dt*((owner!=null ? .926 : 0)*161-squash*161-speed*8)/3;
        squash=clamp(squash+speed*dt/3,-.28,1);
      }
      const q=still?+(owner!=null)*.594:squash;
      shadow.scale.set(3.8,2.92,1);
      const growth=still?1:.15+.784*ease.back(unit(age*1.59));
      bird.scale.setScalar(Math.max(.003,growth*(1-unit((lay-.48)*1.97))));
      bird.position.y=still?0:.89*hop(lay);
      head.position.y=4.064+.109*sin(5*t)-.928*q;
      head.rotation.z=.139*sin(t*4.89)+.19*q;
      neck.position.y=(2.58+head.position.y)/2;
      neck.scale.y=head.position.y-2.58;
      eyes.scale.y=.12+.88*Math.min(1,Math.abs((t+1)%3.92-.273)*12);
      beak.rotation.x=.432+.28*sin(t*9.51)+.39*q;
      wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.485+.17*sin(t*6.28)+1.48*q+.738*(1-entering)));
    },
    dispose(){shower?.();},
  };
}
