import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, reducedMotion, ease, heartGeo } from '../world/kit';
import { cast } from '../world/craft';
import { chick } from '../world/chick';
import { cropShape, pocketCrop } from './harvest';
import { Scene, TAU, clamp, cord, shade, at as v, mark } from './land-kit';
import { at, box, disc, orb, ring, star } from './network-kit';
import { detail, turned } from './network-finish';
import { favouriteColour, recall, remember } from './memory';
import type { Activity, PlayContext, Touch } from './types';

const {sin,cos,PI,min,max}=Math;
const flavors=[0xff74a6,0x50e8be,0xae552e,0xa787ff];
const chips=[0xe6173d,0x753629,0xffc37c,0x563bbe];
const sugar=[0xff2259,0xffbe02,0x00bfaa,0x2b6eff,0x9717e5,0xfffce7];
const pink=0xff3867, mint=0x10c6b6, brass=0xffb219;

// Recipes contain shelf choices only. A scoop in flight has no place in
// the next visit. The default cone has strawberry with a cherry.
interface Recipe { next:number; scoops:number[]; topping:number | null }
const cherry=-1;
const flavour=(n:unknown):n is number=>typeof n==='number' && Number.isInteger(n) && n>=0 && n<flavors.length;
const crop=(n:unknown):n is number=>n===0 || n===1 || n===2;
function recipe(): Recipe {
  const order=recall('treat') as Partial<Recipe> | null;
  if(order && flavour(order.next) && Array.isArray(order.scoops) && order.scoops.length<=3 &&
      order.scoops.every(flavour) && (order.topping===null || order.topping===cherry || crop(order.topping))) {
    return {next:order.next,scoops:order.scoops,topping:order.topping};
  }
  return {next:1,scoops:[0],topping:cherry};
}

function cart(g:T.Group) {
  shade(g,3.97,0,.021,0).scale.y=3.97;
  detail(g,'scoop-cart',c=>{
    box(c,0x008d99,0,.719,-.22,6.94,1.06,1.77,.236);
    box(c,mint,0,.781,.324,6.87,.811,1.03,.124);
    box(c,P.cream,0,.427,.84,6.96,.075,.053,.021);
    box(c,pink,0,1.226,-.019,7.47,.322,2.06,.16);
    box(c,P.cream,0,1.371,-.019,7.471,.211,2.06,.101);
    for(const d of [-1,1]){
      const x=3.418*d;
      disc(c,brass,x,3.329,-.853,.109,4.285);
      for(const y of [1.62,4.916]) {
        disc(c,0xf73466,x,y,-.853,.174,.361);
        ring(c,P.cream,x,y,-.853,.172,.037).rotation.x=PI/2;
      }
      const wheel=at(c,x,.659,.966);
      disc(wheel,P.cream,0,0,0,.455,.117).rotation.x=PI/2;
      ring(wheel,0xfa2153,0,0,0,.524,.133);
      ring(wheel,0xff79a9,0,0,.117,.529,.024);
      for(let j=0;j<7;j++){
        const a=j*TAU/7;
        orb(wheel,0x18cacc,.303*cos(a),.303*sin(a),.061,.086,.062,.038).rotation.z=a;
      }
      orb(wheel,brass,0,0,.084,.211,.211,.126);
    }
  });
  // A pair of concertina awnings part for a very tall order. The outer
  // edge stays on its post, keeping the little face clear of the stripes.
  return [-1,1].map(d=>{
    const canopy=at(g,d*3.948,0,0);
    detail(canopy,'gelato-awning'+d,c=>{
      for(let i=0;i<6;i++){
        const x=-d*(i+.5)*.658,color=(i+(d>0?1:0))%2?pink:P.cream;
        box(c,color,x,5.652,-1.052,.672,.183,1.78,.083).rotation.x=.232;
        box(c,color,x,5.282,-.214,.672,.456,.172,.084);
        orb(c,color,x,5.081,-.214,.336,.207,.084);
        if(color===pink)orb(c,0xff879f,x,5.107,-.134,.137,.044,.026);
      }
    });
    return canopy;
  });
}

// Two intersecting families of raised ridges wrap the tapered wafer.
function waffle(g:T.Group) {
  const cone=at(g,0,1.461,.056,'cone');
  detail(cone,'waffle-cone',c=>{
    c.add(turned(0xdf781f,[[0,0],[.12,0],[.782,1.722],[.758,1.782],[0,1.782]],44));
    for(let i=0;i<11;i++)for(const d of [-1,1]) {
      const points=Array.from({length:10},(_,j)=>{
        const u=j/9,r=.178+.588*u,a=i*TAU/11+2.833*u*d;
        return v(r*cos(a),.153+u*1.537,r*sin(a));
      });
      cord(c,0xffbd57,.026,points,16);
    }
    disc(c,0xf59328,0,1.654,0,.803,.264,.744);
    ring(c,0xffc564,0,1.762,0,.773,.079).rotation.x=PI/2;
    ring(c,0xffbf52,0,1.529,0,.742,.041).rotation.x=PI/2;
    disc(c,0x96481b,0,1.789,0,.706,.021);
    disc(c,0xf5245a,0,.107,0,.377,.214,.566);
    ring(c,P.cream,0,.104,0,.465,.056).rotation.x=PI/2;
  },'rubber');
  return cone;
}

function spoon(g:T.Group,i:number) {
  return detail(g,'gelato'+i,ice=>{
    const c=flavors[i];
    orb(ice,c,0,.056,0,.84,.742,.839);
    // Ruffled edges and the odd drip, just as a scoop leaves the disher.
    for(let j=0;j<13;j++){
      const a=j*TAU/13, r=.219+.047*sin(j*9.604);
      ice.add(part(geo.ball(11),plastic(c),.684*sin(a),-.238+.045*cos(j*3.821),.683*cos(a),r,r*.813,r));
    }
    orb(ice,c,-.305,-.335,.714,.135,.263,.124);
    // A ribbon of sauce follows the dome. The berries and chocolate pieces
    // stay exposed between the turns.
    const swirl=Array.from({length:40},(_,j)=>{
      const a=4.73*PI*j/39+i,y=.242+.713*j/39,r=Math.sqrt(1-y*y);
      return v(.839*r*sin(a),.056+.742*y,.839*r*cos(a));
    });
    cord(ice,[0xffbac4,0xc7ffcf,0x6b2e12,0xe1afff][i],.049,swirl,57);
    for(let j=0;j<16;j++){
      const y=.221+.759*((.673*j)%1),r=Math.sqrt(1-y*y),a=2.4*j+i;
      const chunk=orb(ice,chips[i],.827*r*sin(a),.056+.737*y,.828*r*cos(a),.086,.056,.049);
      chunk.rotation.set(0,a,j*1.974);
    }
  },'rubber');
}

function tubs(g:T.Group) {
  return flavors.map((color,i)=>{
    const tub=at(g,(i-1.5)*1.576,1.528,1.079,'tub'+i);
    detail(tub,'gelato-pot'+i,p=>{
      p.add(turned(P.cream,[[0,-.793],[.475,-.793],[.539,-.739],[.674,-.075],[.655,0],[0,0]],28));
      disc(p,[pink,0x00af85,0x9a432c,0x873dda][i],0,-.388,0,.672,.533,.566);
      orb(p,color,0,-.392,.607,.22,.211,.063);
      star(p,0,-.395,.681,.244,P.cream);
      ring(p,brass,0,-.032,0,.627,.081).rotation.x=PI/2;
    });
    const ice=spoon(tub,i);
    ice.scale.setScalar(.743);
    ice.position.y=.139;
    return {tub,ice,squash:0};
  });
}

function shaker(g:T.Group) {
  const jar=at(g,-2.279,2.68,-.013,'sprinkle');
  detail(jar,'sugar-pot',c=>{
    c.add(turned(P.cream,[[0,-.993],[.452,-.993],[.579,-.934],[.629,-.821],[.629,.329],[.591,.431],[.474,.509],[.44,.67],[0,.67]],32));
    disc(c,0xffcf3f,0,-.218,0,.636,.99);
    for(let i=0;i<27;i++){
      const a=i*2.4;
      orb(c,sugar[i%6],.631*sin(a),.22-.878*((i*.773)%1),.631*cos(a),.059,.12,.056).rotation.set(0,a,i*1.79);
    }
    ring(c,0x00b3b1,0,-.871,0,.524,.103).rotation.x=PI/2;
    disc(c,pink,0,.679,0,.573,.294);
    orb(c,pink,0,.819,0,.579,.27,.577);
    for(let j=0;j<10;j++){
      const a=TAU*j/10;
      orb(c,0x881839,.421*sin(a),1.014,.421*cos(a),.063,.033,.066);
      orb(c,0xff88a8,.567*sin(a),.673,.567*cos(a),.031,.095,.034);
    }
    orb(c,0x881839,0,1.09,0,.067,.029,.068);
    c.add(part(heartGeo(),plastic(pink),0,-.197,.646,.598));
  });
  shade(g,.812,-2.279,1.489,-.01);
  return jar;
}

function topIt(kind:number) {
  const top=cast('sundae-top'+kind,b=>{
    for(let j=0;j<33;j++){
      const y=.261+.702*((j*.697)%1),r=Math.sqrt(1-y*y),a=j*2.4;
      orb(b,sugar[j%sugar.length],.872*r*sin(a),.067+.771*y,.872*r*cos(a),.036,.121,.039).rotation.set(-Math.asin(y),a,j*1.133);
    }
    if(kind>=0) {
      const fruit=at(b,0,.984,.036);
      fruit.rotation.z=-.149;
      fruit.scale.setScalar(.691);
      cropShape(fruit,kind);
      for(const d of [-1,0,1]) {
        orb(fruit,d?0x18ab54:0x78d532,.172*d,.644-.063*Math.abs(d),0,.117,.255,.105).rotation.z=-d*.838;
      }
      return;
    }
    orb(b,0xee164b,.054,.879,0,.294,.286,.279);
    orb(b,P.cream,-.077,.986,.223,.073,.039,.029).rotation.z=.631;
    cord(b,0x6c6532,.029,[v(.06,1.069),v(.116,1.264),v(.351,1.416)],9);
    orb(b,0x24c86b,.218,1.229,0,.193,.083,.098).rotation.z=.348;
  });
  top.castShadow=false;
  return top;
}

export function make(ctx:PlayContext):Activity {
  const s=new Scene(ctx),g=s.root;
  const canopies=cart(g);
  const cone=waffle(g),pots=tubs(g),jar=shaker(g),bear=s.toy(1,1.927,2.266,1.481,-.15);
  const remembered=recall('chick');
  const guest=typeof remembered==='number' && Number.isInteger(remembered) && remembered>=0 && remembered<9
    ? chick(remembered) : undefined;
  let peck=2;
  if(guest) {
    guest.name='cart-chick-'+remembered;
    guest.userData.pick='chick';
    guest.scale.setScalar(.666);
    g.add(guest);
  }
  const harvest=recall('harvest');
  if (crop(harvest)) {
    const badge=at(jar,0,-.218,.683);
    badge.name='shaker-crop-'+harvest;
    badge.scale.setScalar(.673);
    pocketCrop(badge,harvest);
  }
  const rig=bear.bear!;
  bear.root.userData.pick='hungry';
  rig.crown.visible=false;
  detail(rig.head,'pastry-chef',hat=>{
    disc(hat,P.cream,0,.364,0,.261,.138);
    ring(hat,pink,0,.33,0,.247,.023).rotation.x=PI/2;
    for(let i=-1;i<=1;i++)orb(hat,P.white,i*.156,.466+.052*(1-i*i),0,.174,.121,.224);
  });
  const mouth=at(rig.head,0,-.14,.423);
  detail(mouth,'pastry-mouth',b=>{
    orb(b,0x591827,0,0,0,.108,.085,.029);
    orb(b,0xff4870,0,-.04,.021,.072,.039,.019);
    orb(b,0xff9491,-.031,-.031,.039,.016,.009,.008);
  });
  const love=part(heartGeo(),plastic(favouriteColour(pink)),3.018,4.239,.467,.614);
  g.add(love);
  // A passing customer perches on the awning. His picture and his beak
  // both accept a single tap. Any flavour is delicious.
  const duck=s.toy(11,1.56,-2.412,5.677,-.932);
  duck.root.userData.pick='customer';
  duck.root.name='cart-duck';
  const wish=at(g,-.548,6.663,-.439,'customer');
  wish.name='duck-order';
  detail(wish,'duck-thought',p=>{
    orb(p,0x39bfed,0,0,0,.809,.835,.172);
    orb(p,P.cream,0,.014,.052,.754,.774,.211);
    orb(p,P.cream,-.709,-.241,0,.211,.188,.139);
    orb(p,P.white,-.989,-.434,0,.103,.11,.089);
  });
  const wafer=detail(wish,'duck-wafer',p=>{
    p.add(turned(0xed8d1a,[[0,-.556],[.051,-.568],[.318,.091],[0,.092]],16));
    ring(p,0xffc14a,0,-.019,0,.27,.033).rotation.x=PI/2;
  });
  wafer.position.z=.23;
  const dream=pots[1].ice.clone();
  dream.scale.setScalar(.512);
  dream.position.set(0,.216,.288);
  wish.add(dream);
  const thanks=love.clone();
  thanks.position.set(0,0,.211);
  wish.add(thanks);
  let ask=1, happy=3, same=false, arrival=0, hint=0;
  dream.name='duck-wants-1';
  const picks:T.Object3D[]=[...pots.map(p=>p.tub),cone,jar,bear.root,duck.root,wish];
  if (guest) picks.push(guest);
  // Three scoops fit on the cone. Four children can drag different flavours
  // even while Bear is finishing the previous mouthfuls.
  const standard=topIt(cherry);
  const scoops=Array.from({length:10},()=>{
    const node=at(g,0,0,0,'serve');
    const ice=pots[0].ice.clone();
    ice.scale.setScalar(1); ice.position.y=0;
    node.add(ice); node.visible=false;
    const top=standard.clone();
    node.add(top);
    top.visible=false;
    picks.push(node);
    return {node,ice,top,from:v(0,0),size:1,age:0,feeding:false,customer:false,flavour:0,garnish:cherry};
  });
  type Scoop=typeof scoops[number];
  const tower:Scoop[]=[];
  const fingers=new Map<number,{i:number;scoop:Scoop}>();
  const drops=s.batch(36,geo.ball(7),plastic(P.white));
  const crumb=new T.Object3D(),goal=new T.Vector3();
  for(let i=0;i<drops.count;i++)drops.setColorAt(i,new T.Color(sugar[i%6]));
  let next=1,pour=9,lick=9,decorated:Scoop|undefined;
  let gazeX=0,gazeY=0,reach=0;
  const height=(n:number)=>3.504+n*.676;
  function take(i:number) {
    const b=scoops.find(a=>!a.node.visible)??scoops.find(a=>a.feeding)!;
    b.flavour=i;
    b.ice.geometry=pots[i].ice.geometry;
    b.node.visible=true;b.node.position.set(pots[i].tub.position.x,1.911,1.49);
    b.node.scale.setScalar(.744);
    b.top.visible=b.feeding=false;
    b.age=0;
    return b;
  }
  function garnish(b:Scoop,kind:number){
    if(b.garnish===kind)return;
    b.garnish=kind;
    b.top.geometry=kind===cherry?standard.geometry:topIt(kind).geometry;
  }
  // Keep the next flavour, each scoop and its garnish. A scoop still
  // held by a finger hasn't been eaten yet.
  function save(){
    const cone=tower.slice();
    for(const f of fingers.values())if(f.i<0 && cone.length<3)cone.push(f.scoop);
    const last=cone.at(-1);
    const topping=last && (last.top.visible || last===decorated) ? last.garnish : null;
    remember('treat',{next:next%4,scoops:cone.map(b=>b.flavour),topping} satisfies Recipe);
  }
  function taste(b:Scoop,customer=false){
    b.customer=customer;
    b.from.copy(b.node.position); b.size=b.node.scale.x; b.feeding=true; b.age=0;
    if(decorated===b)decorated=undefined;
    audio.chime('whoosh');
  }
  function stack(b:Scoop){
    if(tower.length===3)taste(tower.pop()!);
    b.from.copy(b.node.position); b.size=b.node.scale.x; b.age=0;
    tower.push(b);
  }
  function shake(delivered?:number) {
    if(!tower.length)stack(take(next++%4));
    decorated=tower[tower.length-1]; pour=0;
    // The most recent harvest joins Bear at the cart. Another shake
    // brings back the cherry, without disturbing the ice cream.
    garnish(decorated,delivered ?? (crop(harvest) && (!decorated.top.visible || decorated.garnish!==harvest)?harvest:cherry));
    peck=0;
    save();
    audio.material('rattle',.87);
  }
  function move(p:Touch) {
    const f=fingers.get(p.id);
    if(!f || Math.hypot(p.dx,p.dy)<.163)return;
    const {node}=f.scoop;
    node.position.set(clamp(p.x*.92,-3.49,3.49),clamp(p.y+.424,.961,6.619),1.86);
    // A little bite nestles against Bear's cheek when a finger reaches
    // his face. Leave both eyes clear so the child can see him react.
    const {x,y}=node.position;
    const near=clamp((1.61-Math.hypot(1.19*(x-2.183),y-3.867))*1.27,0,1);
    node.scale.setScalar(.938-.38*near);
    node.position.x+=(1.324-x)*near*.89;
    node.position.y+=(3.122-y)*near*.92;
  }
  const saved=recipe();
  next=saved.next;
  for(const i of saved.scoops) {
    const scoop=take(i);
    tower.push(scoop);scoop.age=1;
  }
  const last=tower.at(-1);
  if(last && saved.topping!==null) {
    last.top.visible=true;
    garnish(last,saved.topping);
  }
  let span=tower.length>1?.681:1;
  return s.finish({
    receive(kind) {
      const topping=['carrot','radish','turnip'].indexOf(kind);
      if(topping>=0)return {
        action:'drop',size:.68,exchangeForCone:true,
        to(out){out.set(0,height(max(0,tower.length-1))+.797,.591);},
        onLand(){shake(topping);},
      };
      return {
        action:'bite',size:.81,
        to(out){rig.head.localToWorld(out.set(0,-.144,.535));},
        onLand() {lick=0;bear.squash(.72);ctx.sound(kind==='cone'?'giggle':'sneeze');},
      };
    },
    targets:()=>picks,
    down(p){
      if(p.key==='customer') {
        taste(tower.pop() ?? take(ask),true);
        save();
        return;
      }
      if(p.key==='chick'){ctx.sound('duck',1.46);shake();return;}
      if(p.key==='sprinkle'){shake();return;}
      if(p.key==='serve'||p.key==='cone'){
        if(tower.length){
          // A single taste or a hand-carried scoop both reach Bear's mouth.
          for(const f of fingers.values())if(f.i<0)return;
          fingers.set(p.id,{i:-1,scoop:tower.pop()!});
          audio.material('rubber',.37);
        } else {stack(take(next++%4));save();audio.chime('pop');}
        return;
      }
      if(p.key==='hungry') {
        if(tower.length)taste(tower.pop()!);
        else {stack(take(next++%4));audio.chime('pop');}
        save();
        return;
      }
      const i=p.key.startsWith('tub')?+p.key.slice(3):clamp(Math.round(p.x/1.576+1.5),0,3);
      for(const f of fingers.values())if(f.i===i)return;
      pots[i].squash=1;
      fingers.set(p.id,{i,scoop:take(i)});
      audio.material('rubber',.62);
    },
    move,
    up(p,cancelled){
      const f=fingers.get(p.id);
      if(!f)return;
      if(!cancelled)move(p);
      fingers.delete(p.id);
      if(cancelled){
        if(f.i<0 && tower.length<3)stack(f.scoop);
        else f.scoop.node.visible=false;
      }
      else if(p.y>5.11 && p.x<.55 && Math.hypot(p.dx,p.dy)>.457)taste(f.scoop,true);
      else if(f.i<0)taste(f.scoop);
      else if(p.y>2.146 && p.x>1.531 && Math.hypot(p.dx,p.dy)>.698)taste(f.scoop);
      else stack(f.scoop);
      if(!cancelled){
        if(f.i>=0)next=f.i+1;
        save();
      }
    },
    hint(){
      if(++hint%3===2 && happy>=1.19 && wish.visible)return [mark(pots[ask].tub,0,.13),mark(duck.root,0,.56,.45)];
      const top=tower[tower.length-1];
      if(crop(harvest) && top?.garnish!==harvest && pour>1.37)return [mark(jar)];
      if(!top || tower.length===1)return [mark(pots[next%4].tub,0,.11,0),v(0,height(tower.length))];
      if(!top.top.visible)return [mark(jar)];
      return [mark(bear.root,0,.89,.378)];
    },
    tick(t,dt){
      const still=reducedMotion();
      if(still)t=0;
      const width=tower.length>1 || (fingers.size && tower.length) ? .681 : 1;
      span=still?width:span+(width-span)*(1-Math.exp(-14*dt));
      canopies[0].scale.x=canopies[1].scale.x=span;
      pour+=dt;lick+=dt;
      arrival+=dt; happy+=dt;
      const joy=happy<1.19;
      const hop=still ? 0 : sin(PI*min(1,happy*(same?3.6:2.7)))*(same?.46:.237);
      const rise=still ? 1 : ease.out(clamp((arrival-.476)*2,0,1));
      duck.root.visible=rise>0;
      duck.root.position.y=5.677+hop;
      duck.root.scale.setScalar(1.56*rise);
      duck.root.rotation.set(joy ? .14*sin(t*14) : .038,.394+.134*sin(t*3),.22*hop);
      wish.visible=arrival>.917;
      wish.scale.setScalar(still?1:.001+clamp((arrival-.917)*4,0,1)*(1+.052*sin(t*5)));
      wish.rotation.z=.08*sin(t*3);
      thanks.visible=joy;
      thanks.scale.setScalar(.88+hop*.35);
      wafer.visible=dream.visible=!joy;

      if(guest) {
        peck+=dt;
        const hop=still?0:sin(PI*min(1,peck*1.53));
        const tilt=still?0:sin(PI*min(1,max(0,peck-.58)*3));
        guest.position.set(-2.96+.429*hop,4.146+.486*hop-.16*tilt+.044*sin(t*3),.643);
        guest.rotation.set(.034+.539*tilt,.396+.212*sin(t*2),-.235*hop+.078*sin(t*3));
      }
      pots.forEach(p=>{
        p.squash=max(0,p.squash-dt*2.22);
        const k=still?0:p.squash*sin(TAU*p.squash);
        p.ice.scale.set(.743-.13*k,.743+.41*k,.743);
      });
      const shake=still?0:min(1,pour*4.7,max(0,1.168-pour)*3.8);
      jar.rotation.z=-.054-.04*sin(2*t)-shake*(1.696+.164*sin(t*29));
      const y=height(max(0,decorated?tower.indexOf(decorated):tower.length-1));
      jar.position.set(-2.279+.081*shake,2.588+shake*(y*.474+.346),.081+shake*.99);
      let n=0;
      if(pour<1.37 && decorated && !still)for(let i=0;i<36;i++){
        const k=(pour-.174-.012*i)*2.074;
        if(k<0 || k>1)continue;
        const spout=2.779+y*.474;
        crumb.position.set(-1.235*(1-k)+.702*sin(i*8.02)*k,spout+(y+.36-spout)*k+sin(k*PI)*.51,1.103-.418*k+.18*cos(i*4.1));
        crumb.rotation.z=k*8+i*1.327;
        crumb.scale.set(.052,.091,.054);
        crumb.updateMatrix();drops.setMatrixAt(n++,crumb.matrix);
      }
      drops.count=n;drops.visible=n>0;
      if(n)drops.instanceMatrix.needsUpdate=true;
      if(decorated && (still||pour>.611)){
        if(tower[tower.length-1]===decorated)decorated.top.visible=true;
        if(still||pour>1.36)decorated=undefined;
      }
      // Chef follows the nearest spoonful and offers a paw as it comes
      // within reach. A committed bite lands on the moving mouth.
      let turn=-.193+.114*sin(2*t),nod=0,want=0;
      if(fingers.size) {
        let nearest=Infinity;
        for(const f of fingers.values()){
          const p=f.scoop.node.position,dx=p.x-2.266,dy=p.y-3.149;
          const gap=dx*dx+dy*dy;
          if(gap>=nearest)continue;
          nearest=gap;
          turn=clamp(dx*.31,-.534,.454);
          nod=clamp(-dy*.27,-.27,.249);
          want=clamp(1.43-gap*.319,0,1);
        }
      }
      const follow=still?1:1-Math.exp(-dt*13);
      gazeX+=(turn-gazeX)*follow;gazeY+=(nod-gazeY)*follow;
      reach+=(want-reach)*follow;
      rig.left.rotation.set(-.71*reach,0,-.6-reach*.924,'ZXY');
      rig.head.rotation.set(gazeY-.075,gazeX,.071*sin(t*4));
      let hungry=reach;
      for(const b of scoops) {
        if(!b.node.visible)continue;
        const i=tower.indexOf(b);
        if(i<0&&!b.feeding)continue;
        b.age+=dt;
        const k=still?1:min(1,b.age/.39);
        const jump=sin(k*PI);
        if(b.feeding){
          if(b.customer)goal.set(-2.218,duck.root.position.y+.839,-.227);
          else {
            hungry=max(hungry,min(1,k*3));
            g.worldToLocal(rig.head.localToWorld(goal.set(0,-.14,.451)));
          }
          b.node.position.lerpVectors(b.from,goal,ease.inOut(k));
          b.node.position.y+=jump*.487;
          b.node.scale.setScalar(max(.001,b.size*(1-k*k)));
          if(k===1) {
            b.node.visible=false;
            if(b.customer){
              if(!joy && happy>0){
                same=b.flavour===ask;
                ask=(ask+1)%flavors.length;
                dream.geometry=pots[ask].ice.geometry;
                dream.name='duck-wants-'+ask;
              }
              happy=0; duck.squash(.72); ctx.sound('duck',same?1.43:1.1);
            } else {
              lick=0; bear.squash(.638); ctx.sound('giggle');
            }
          }
        }else{
          const wobble=still?0:.041*sin(t*3.26)*(i+1);
          goal.set(wobble,height(i),.091);
          b.node.position.lerpVectors(b.from,goal,ease.out(k));
          b.node.position.y+=jump*.779;
          const q=still?0:sin(PI*clamp((b.age-.298)*3.5,0,1));
          b.node.scale.set(1+.074*q,1-.208*q,1).multiplyScalar(b.size+(1-b.size)*ease.out(k));
          b.top.visible &&= i===tower.length-1;
        }
      }
      const yum=still?+(lick<.67):max(0,1-lick*1.42);
      const opening=max(hungry,yum);
      mouth.visible=opening>.083;
      rig.smile.visible=!mouth.visible;
      mouth.scale.y=.32+.806*opening;
      love.visible=yum>0;
      love.scale.setScalar(still?.61:min(.661,yum*2.33));
      love.position.y=4.68-.619*yum;
      rig.head.rotation.z+=.29*yum*sin(t*12);
    },
  });
}
