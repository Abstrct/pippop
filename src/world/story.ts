/* Three moving pages inside the picture book. A pat advances the little
 * mechanism to its next stop. A hand can take it apart, rewind it or
 * take a prop to the next page. Nothing here changes player state. */
import * as T from 'three';
import { audio } from '../core/audio';
import { band, block, cast, cord, cutout, joint, oval, pi, sides, tau, turned } from './craft';
import { P, blob, geo, part, plastic, reducedMotion, starGeo } from './kit';
import { makeToy, type ToyCtl } from './toys';

const { sin, max, min } = Math;
const { smoothstep: step, lerp, clamp } = T.MathUtils;
const red=0xe41843, gold=0xffb80a, blue=0x0a6eee, dark=0x273063;
const floor=.67;
const pulse=(t:number)=>sin(pi*min(1,max(0,t)));
const star=(x:number,y:number,z:number,r:number,c=gold)=>
  part(starGeo(),plastic(c),x,y,z,r,r,r*.53);

function scenery() {
  return cast('story-book',g=>{
    // Two covers, cream page edges, rounded spine and the brass track.
    g.add(block(red,0,-.381,0,11.54,.32,3.91,.148),
      block(0xffd789,0,-.027,0,11.16,.68,3.71,.183),
      block(P.cream,0,.07,0,11.19,.11,3.74,.05),
      block(red,0,.47,0,11.54,.39,3.91,.139),
      block(gold,0,.51,0,11.61,.125,3.979,.056),
      block(0xad2f32,0,floor-.008,.51,9.99,.026,.114),
      block(blue,0,3.47,-1.68,11.246,6.761,.57,.26),
      block(0x51d5fa,0,3.49,-1.407,10.82,6.19,.39,.181));
    for(const s of sides) {
      const x=s*5.512;
      g.add(block(gold,x,3.616,-1.265,.21,6.363,.294,.096),
        oval(red,x,6.78,-1.265,.246),oval(gold,x,6.93,-1.265,.172),
        block(gold,2.55*s,.676,.91,4.784,.028,.044),
        star(x,.019,1.843,.413,gold));
      for(let j=0;j<6;j++)g.add(oval(P.cream,x,1.11+j*.993,-1.101,.085,.085,.054,8));
      const cloud=joint(g,s*(s>0?2.95:3.26),s>0?4.567:5.041,-1.097);
      for(const [x,y,r] of [[-.73,0,.38],[-.19,.153,.647],[.453,.061,.496],[.927,-.051,.338]]) {
        cloud.add(oval(P.cream,x,y,0,r*1.18,r,.167,12));
      }
      cloud.add(oval(P.cream,0,-.13,.013,1.173,.361,.17));
    }
    // Flat-bottomed cutouts seated in slots just behind the track.
    for (const [c,x,z,w,h] of [[0x13bc93,-1.732,-1.069,3.51,1.93],
      [0x63e486,2.357,-.917,2.95,1.32],[0xb1ed56,-2.927,-.81,2.38,.82]]) {
      const hill=cutout(c,Array.from({length:25},(_,j)=>[
        w*Math.cos(pi*j/24),h*sin(pi*j/24)
      ]),.09,.028);
      hill.position.set(x,.532,z);g.add(hill);
    }
    for(let i=0;i<15;i++) {
      const x=(i-7)*.68;
      g.add(oval(P.cream,x,6.632,-1.162,.132,.132,.067,10));
      if(i%3===1)g.add(star(x,5.916-.219*(i%2),-1.002,.329,P.cream));
    }
    for(const s of sides)for(let i=0;i<4;i++) {
      const x=(2.29+i*.791)*s;
      g.add(block(0xffe4a8,x,-.121,1.857,.661,.052,.035));
    }
  },'paper');
}

function stone() {
  return cast('story-stone',g=>{
    g.add(oval(0x635481,0,0,0,.666,.49,.476,8),
      oval(0x8d83ba,-.155,.18,.043,.482,.393,.41,8),
      oval(0xc9bff7,-.268,.36,.32,.129,.083,.051,8),
      oval(0x60547d,.258,.141,.383,.086,.078,.063,8));
  });
}

function prizeStar() {
  return cast('prize-star',g=>{
    g.add(star(0,0,0,1.012),cord(dark,.009,[[-.063,-.03,.092],[0,-.074,.092],[.062,-.03,.092]]));
    for(const d of sides) {
      g.add(oval(dark,d*.096,.044,.084,.035,.057,.028),
        oval(P.cream,d*.096-.007,.059,.11,.011,.016,.009,8),
        oval(0xff6044,d*.143,-.025,.083,.041,.027,.016,10));
    }
  });
}

function actor(parent:T.Group, castList:ToyCtl[], type:number, x:number, size:number) {
  const toy=makeToy(type,{poseable:type===1});
  toy.root.position.set(x,floor,0);
  toy.root.scale.setScalar(size);
  parent.add(toy.root);
  if(type!==11) {
    const shade=blob(size*.691);shade.position.set(x,floor+.018,0);parent.add(shade);
  }
  castList.push(toy);
  return toy;
}

// The scoop lifts a stone. It hops across into the popper and comes
// out as a spinning star, at the same instant the last picture lights.
function dig(g:T.Group,toys:ToyCtl[]) {
  const digger=actor(g,toys,14,-3.21,2.46),popper=actor(g,toys,15,3.25,2.16);
  digger.root.rotation.y=.91;popper.root.rotation.y=-.43;
  const rock=stone(),prize=prizeStar();
  const bucket=digger.root.getObjectByName('scoop')!;
  const boom=bucket.parent!.parent!;
  const point=new T.Vector3();
  g.add(rock,prize);
  function pose(t:number,beat:number) {
    if(beat===0)digger.squash(.85);
    if(beat===2)popper.squash(1);
    const scoop=step(t,.29,1.335),toss=step(t,1.43,2.44),pop=step(t,2.53,3.46);
    digger.root.rotation.z=-.081*pulse(t*1.35)+.249*pulse(t-.83);
    // A pivot above the little scoop. Even with automatic motion off,
    // lifting the stone raises the arm as the first picture gives way.
    boom.rotation.x-=.58*scoop*(1-step(t,1.43,2.52));
    // Carry the rock on the working bucket through the scoop and release.
    g.worldToLocal(bucket.localToWorld(point.set(0,.024,.12)));
    rock.position.set(lerp(point.x,3.203,toss),
      lerp(max(1.088,point.y+.147*scoop),1.573,toss)+sin(pi*toss)*2.297,
      lerp(point.z,.517,toss));
    rock.rotation.z=-toss*5.6;
    rock.scale.setScalar((.91+.39*scoop)*(1-step(t,2.22,2.51)));
    rock.visible=t<2.5;
    const spring=pulse((t-2.25)*2.4);
    popper.root.rotation.z=.112*spring;
    popper.root.scale.set(2.16+.33*spring,2.16-.6*spring,2.16);
    prize.position.set(3.249*(1-pop),2.002+2.126*pop+1.109*sin(pop*pi),.961);
    prize.rotation.z=(1-pop)*5.9-.082;
    prize.visible=pop>0;
    prize.scale.setScalar(3.06*pop+.303*pulse((t-3.3)*2.42));
  }
  return { pose, first:rock, prize };
}

function make(g:T.Group,toys:ToyCtl[]) {
  const gift=joint(g,2.81,floor);
  const duck=actor(g,toys,11,2.81,1.81);
  const sun=prizeStar(),lid=joint(gift,0,2.04);
  g.add(sun,cast('story-fridge',p=>{
    // A tiny enamel fridge with a silver handle, rubber feet and a star slot.
    p.add(block(0xf3353d,-3.217,2.799,0,2.814,4.314,1.79,.368),
      block(0xffedef,-3.217,2.816,.735,2.611,3.934,.511,.25),
      block(0x0e95db,-3.217,3.969,.917,2.381,1.382,.482,.196),
      block(0x36d6ff,-3.217,2.034,.94,2.381,2.167,.463,.196),
      block(P.cream,-4.008,2.48,1.257,.158,.85,.211,.072),
      star(-3.217,3.98,1.17,.969,P.cream),
      cord(blue,.123,[[-1.992,3.272,0],[-1.078,3.262,0],[-.47,3.14,0],[-.41,2.75,0]]),
      block(gold,-.408,2.749,0,.475,.23,.477,.073));
    for(const d of sides)p.add(oval(dark,-3.21+d*.8,.82,.517,.268,.197,.225));
    const cup=joint(p,-.418,floor,.014);
    cup.add(turned(P.cream,[[0,0],[.624,0],[.683,.15],[.696,1.092],[.644,1.174],[0,1.174]],24),
      band(blue,1.159,.625,.089,24),band(gold,.069,.621,.071,24),
      block(blue,0,.56,.664,.879,.79,.11,.052));
  }));
  const juice=part(geo.cyl(.143,.148,1,16),plastic(P.peach),-.408,2.104,.04);
  const level=block(0xff8600,-.418,.84,.759,.769,.71,.132,.057);
  g.add(juice,level,star(-.418,1.239,.848,.452,P.cream));
  // The fourth picture is a stack of building blocks. Let the three
  // pieces spring from the juice cup before the wrapping folds around them.
  const blocks=[red,blue,gold].map(c=>{
    const cube=block(c,0,0,0,.993,.993,.993,.112);
    g.add(cube);return cube;
  });
  gift.add(cast('story-gift',p=>{
    p.add(block(blue,0,.93,0,2.722,1.86,2.328,.216),
      block(gold,0,.93,1.156,.514,1.817,.067,.027));
    for(const d of sides)p.add(star(.829*d,1.11,1.152,.54,0xfffbd3));
  }));
  lid.add(cast('story-bow',p=>{
    p.add(block(0x2188ff,0,0,0,2.855,.588,2.442,.142),
      block(gold,0,.021,0,.53,.618,2.469,.039),oval(red,0,.546,0,.27));
    for(const s of sides)p.add(cord(gold,.109,[[s*.091,.553,0],[s*.493,.991,0],[s*.947,.891,0],[s*.878,.53,0],[s*.138,.431,0]],20));
  }));
  function pose(t:number,beat:number) {
    const slide=step(t,.494,1.426),pour=step(t,1.646,2.117)*(1-step(t,2.55,2.834));
    const rise=step(t,2.65,3.044),open=step(t,3.35,3.875);
    sun.position.set(.194-3.414*slide,4.447+sin(pi*slide)*.832-.466*slide,1.457);
    sun.scale.setScalar(2.239-1.39*slide);
    sun.rotation.z=-.147*(1-slide)+tau*slide;
    juice.visible=pour>0;juice.scale.y=.962*pour;juice.position.y=2.75-.488*pour;
    level.scale.y=.015+.985*step(t,1.91,2.512);
    level.position.y=.89+.355*level.scale.y;
    blocks.forEach((cube,i)=>{
      const u=step(t-i*.115,1.975,2.36);
      cube.visible=u>0 && rise<.95;
      const x=i===2 ? 0 : i ? .52 : -.52;
      cube.position.set(lerp(-.41,2.81+x,u),lerp(2.02,i===2?2.19:1.17,u)+1.55*sin(pi*u),.207);
      cube.rotation.set(.061,.19,-pi*(1-u)+.145*pulse((t-2.595)*6));
      cube.scale.setScalar(u*(1-rise));
    });
    gift.scale.setScalar(rise+.119*pulse((t-3.036)*3));gift.visible=rise>0;
    // A tiny bill peeks out. The lid settles, then springs wide open.
    const peek=pulse((t-3.023)*2.54);
    lid.rotation.z=1.916*open+.405*peek;
    lid.position.set(1.378*(Math.cos(lid.rotation.z)-1),2.04+1.378*sin(lid.rotation.z),0);
    const hop=step(t,3.39,3.886);
    duck.root.scale.setScalar(1.7+.343*hop);
    duck.root.visible=peek>0||hop>0;
    duck.root.position.set(3.058,1.27+.38*peek+1.248*hop+.441*pulse((t-3.576)*2.067),.29);
    duck.root.rotation.y=-.416;
    if(beat===3)duck.squash(.69);
  }
  return { pose, first:sun, prize:duck.root };
}

function roll(g:T.Group,toys:ToyCtl[]) {
  const bear=actor(g,toys,1,3.021,2.637);
  const {head,crown}=bear.bear!;
  bear.root.rotation.y=-.356;
  const cart=joint(g,-3.266,floor,.557);
  cart.add(cast('story-wagon',p=>{
    p.add(block(red,0,1,0,2.864,.875,1.963,.204),
      block(gold,0,1.473,0,2.963,.199,2.061,.086),
      star(0,1.029,1.019,.663,P.cream),
      cord(dark,.087,[[-1.415,.879,0],[-1.899,1.543,0],[-2.124,2.129,0]]),
      block(red,-2.124,2.129,0,.309,.287,.918,.126));
  }));
  const wheels=sides.map(d=>{
    const wheel=joint(cart,.913*d,.466,.986);
    wheel.add(cast('story-wheel',p=>{
      p.add(oval(dark,0,0,0,.513,.513,.264),oval(P.cream,0,0,.132,.414,.414,.184),
        oval(blue,0,0,.243,.287,.287,.133),oval(gold,0,.115,.353,.109));
    }));return wheel;
  });
  const hammer=joint(g,-2.64,2.481,1.338);
  const post=part(geo.cyl(.112,.143,1,12),plastic(blue),.145,0,.593);
  cart.add(post);
  hammer.add(cast('story-mallet',p=>{
    p.add(part(geo.cyl(.167,.174,2.222,16),plastic(gold),0,1.112),
      part(geo.cyl(.581,.581,1.677,24),plastic(blue),0,2.117).rotateZ(pi/2),
      oval(red,0,.114,0,.258),oval(P.cream,0,.114,.199,.121));
    for(const d of sides)p.add(part(geo.cyl(.661,.661,.343,24),plastic(red),d*.843,2.117).rotateZ(pi/2));
    p.add(star(0,2.122,.568,.781,P.cream));
  }));
  const rock=stone();g.add(rock);
  const duck=actor(g,toys,11,-3.1,1.59);
  function pose(t:number,beat:number,passenger:boolean) {
    const drive=step(t,.741,1.779),bonk=pulse((t-1.934)*1.233);
    const grab=step(t,2.877,3.72),back=step(t,3.75,4.35);
    cart.position.x=-3.12+3.295*drive-2.926*back;
    for(const w of wheels)w.rotation.z=-cart.position.x*2.09;
    hammer.position.x=cart.position.x+.145;
    hammer.position.y=2.156+1.469*drive-2.281*step(t,2.58,3.03);
    post.scale.y=max(.01,hammer.position.y-1.972);
    post.position.y=1.36+post.scale.y/2;
    hammer.rotation.z=.274+.135*sin(drive*tau)-1.108*bonk;
    hammer.scale.setScalar(1-step(t,2.66,3.064));
    hammer.visible=t<3.06;
    bear.root.rotation.z=-.246*bonk;
    bear.root.position.y=floor+.534*pulse((t-2.29)*1.69);
    head.rotation.y-=.238*drive+.18*grab;
    head.rotation.x+=.173*grab;
    crown.rotation.z-=.49*pulse((t-2.205)*2.18);
    for(const eye of bear.eyes)eye.scale.y*=1-.93*pulse((t-2.129)*2.442);
    if(beat===2)bear.squash(.966);
    rock.position.set(lerp(2.011,cart.position.x,grab),1.137+1.375*grab+sin(grab*pi)*2.018,.949);
    rock.rotation.z=grab*tau;
    rock.scale.setScalar(1+.23*grab);
    // Duck rides at the front, ducks the bonk and makes room for the rock.
    duck.root.visible=passenger;
    duck.root.position.set(cart.position.x+.73-1.62*grab,2.05+.56*sin(pi*grab),1.26);
    duck.root.rotation.set(0,.55-1.1*grab,.16*sin(drive*tau));
    duck.root.scale.set(1.59,1.59-.65*bonk,1.59);
  }
  return { pose, first:duck.root, prize:rock };
}

export function storybook(parent:T.Group) {
  const root=joint(parent);
  root.add(scenery());
  const bulbs=[0,1,2,3].map(i=>{
    const lamp=oval(gold,(i-1.5)*.767,.038,1.891,.196,.196,.083);
    root.add(lamp);return lamp;
  });
  const stars=new T.InstancedMesh(starGeo(),plastic(0xffec50,{glow:.2}),7);
  const spark=new T.Object3D();
  stars.frustumCulled=false;
  root.add(stars);
  // At the pop, the bow opening or the little knock, spring a few gold
  // stars from the point of contact, clear of the active toy's face.
  const accents=[[.38,4.193,3.287],[3.075,3.709,3.669],[2.638,4.416,2.237]];
  function sparkle(t:number) {
    const [x,y,when]=accents[index],age=(t-when)*1.359;
    stars.visible=age>0 && age<1;
    if(!stars.visible)return;
    for(let i=0;i<stars.count;i++){
      const a=tau*i/stars.count, r=(.521+2.05*(1-(1-age)**2))*(.954+.168*sin(i*4.62));
      spark.position.set(x+r*Math.cos(a),y+r*sin(a)+age*.215,-.554);
      spark.rotation.z=a+age*3;
      spark.scale.setScalar((i%2?.289:.463)*pulse(age));
      spark.updateMatrix();
      stars.setMatrixAt(i,spark.matrix);
    }
    stars.instanceMatrix.needsUpdate=true;
  }
  // A locket at the last stop shows where the treasure can go. Its
  // picture matches the next row, and it doubles as a big tap target.
  const homes=[[-3.3,4.94],[-.66,5.06],[-2.02,4.9]];
  function openPage(i:number) {
    const scene=joint(root),toys:ToyCtl[]=[];
    const play=[dig,make,roll][i](scene,toys);
    const [x,y]=homes[i];
    const ring=joint(scene,x,y,1.22);
    ring.name='story-port';
    ring.add(cast('story-frame',p=>{
      p.add(oval(gold,0,0,0,1.37,1.37,.191,32),oval(P.cream,0,0,.123,1.213,1.213,.169,32));
      for(let j=0;j<14;j++){
        const a=tau*j/14;
        p.add(oval(P.cream,1.27*sin(a),1.27*Math.cos(a),.093,.063,.063,.042,8));
      }
    }));
    if(i===0)ring.add(cast('next-fridge',p=>{
      p.add(block(red,0,0,.318,1.353,1.872,.237,.113),
        block(blue,0,.455,.422,1.199,.782,.168,.084),
        block(0x49d2fc,0,-.426,.422,1.199,.854,.168,.084),
        star(0,.45,.521,.564,P.cream),block(P.cream,-.376,-.34,.553,.128,.336,.128,.061));
    }));
    if(i===1)ring.add(cast('next-wagon',p=>{
      p.add(block(red,0,0,.346,1.653,.724,.268,.106),
        block(gold,0,.331,.373,1.825,.15,.264,.063),
        star(0,0,.487,.469,P.cream),
        cord(dark,.071,[[-.81,-.017,.379],[-.93,.224,.379],[-.991,.667,.379]]));
      for(const s of sides)p.add(oval(blue,.524*s,-.506,.472,.276,.276,.097),
        oval(P.cream,.524*s,-.506,.561,.124,.124,.09));
    }));
    if(i===2) {
      const next=makeToy(14);
      next.root.scale.setScalar(1.61);
      next.root.position.set(-.21,-.69,.62);
      next.root.rotation.y=.83;
      toys.push(next);ring.add(next.root);
    }
    play.first.name=['story-stone','story-star','story-passenger'][i];
    play.prize.name=['story-star','story-duck','story-stone'][i];
    return {scene,toys,ring,...play};
  }
  type Point=(page:number,step:number,ready:boolean)=>void;
  const pages:ReturnType<typeof openPage>[]=[];
  const holds=[[.248,1.893,2.163,4.13],[.387,1.565,2.519,4.063],[.17,1.53,2.317,4.324]];
  const endings=[3.47,3.9,4.28];
  const sounds=['tap','boop','pop','boing'] as const;
  let index=0,time=0,last=-1,wait=0,passenger=false,ready=false;
  let point:Point|undefined;
  // Give the last prop a couple of seconds in reach after it lands.
  const pace=1.48, end=5.94;
  let held=false, near=false, ticket=0;
  type Flight={item:T.Object3D; x:number; y:number; age:number};
  let flight:Flight|undefined;
  function rest() {
    ticket++;held=near=false;flight=undefined;wait=0;
  }
  function close() {
    rest();
    point?.(-1,-1,false);point=undefined;root.visible=false;
  }
  function next() {
    if(last===3)close();
    else {
      rest();
      time=Math.max(0,last+1);
    }
  }
  function open(i:number,show:Point,from?:T.Vector3) {
    rest();
    index=i; time=from ? .28 : 0; last=-1; ready=false;
    passenger=i===2 && !!from;
    point=show;root.visible=true;
    pages[i]??=openPage(i);
    pages.forEach((p,j)=>p.scene.visible=j===i);
    pages[i].ring.visible=false;
    if(from && !reducedMotion()){
      flight={item:pages[i].first,x:from.x,y:from.y,age:0};
      wait=.45;
    }
  }
  function send() {
    if(!point)return;
    const prize=pages[index].prize;
    open((index+1)%3,point,prize.position);
    audio.chime('whoosh');
  }
  // Keep the same piece of the story underneath a finger, even while
  // the mechanism is paused. The slop before the first move is handled
  // by the shared canvas. A second finger lets go without turning a page.
  function grab(x:number,y:number,px:number) {
    const mine=++ticket;
    held=true;
    const {first,prize}=pages[index];
    const from=reducedMotion()?holds[index][max(0,last)]:time;
    time=from;
    const [hx,hy]=homes[index];
    const over=ready && Math.hypot(x-hx,y-hy)<max(1.43,23/px);
    const cargo=ready || (index===2 && from>2.84);
    const carrying=index===0 && from<2.2 || index===1 && from<1.43;
    const item=cargo ? prize : carrying ? first : undefined;
    const ax=item?.position.x??0,ay=item?.position.y??0;
    let moved=false, handX=ax, handY=ay;
    return {
      move(dx:number,dy:number) {
        if(mine!==ticket)return;
        moved=true;
        const right=dx/px, up=-dy/px;
        if(item) {
          handX=clamp(ax+right,-5,5);handY=clamp(ay+up+.29,1.19,5.68);
          if(ready) {
            // Drag into the matching locket, or carry the prize off
            // the stage and onto the paper below/beside it.
            const onTarget=Math.hypot(handX-hx,handY-hy)<2 || Math.hypot(x+right-hx,y+up-hy)<2 ||
              y+up<.4 || x+right>5.55;
            if(onTarget&&!near)audio.chime('boop');
            near=onTarget;
          } else if(index===0) {
            time=clamp(.45+(handX+2.15)*.369+up*.135,.28,2.19);
            // The dome helps catch a small hand that just missed.
            const snap=1-step(Math.hypot(handX-3.25,handY-2.4),.69,1.67);
            handX=lerp(handX,3.25,snap);handY=lerp(handY,2.56,snap);
          } else if(index===1) {
            time=clamp(.36-(handX-.19)*.296,.28,1.39);
            const snap=1-step(Math.hypot(handX+3.22,handY-3.98),.69,1.67);
            handX=lerp(handX,-3.22,snap);handY=lerp(handY,3.98,snap);
          } else time=clamp(from-right*.41+up*.14,2.86,4.4);
          if(flight?.item!==item)flight={item,x:handX,y:handY,age:0};
          else {flight.x=handX;flight.y=handY;flight.age=0;}
        } else {
          // Press the spring, pour, lift the lid, or wheel the wagon
          // forwards and back. Each movement is reversible.
          const press=index===0 || (index===1 && from<2.53);
          const vertical=press ? -up : up;
          const travel=Math.abs(up)>Math.abs(right) ? vertical : right;
          if(index===2 && from<1.9) {
            // Invert the eased wheel travel so the axle follows the hand.
            const u=clamp(step(from,.741,1.779)+travel/3.295,0,1);
            time=.741+1.038*(.5-sin(Math.asin(1-2*u)/3));
          } else {
            const start=index===0 ? 2.27 : index===1 ? 1.38 : .74;
            time=clamp(from+travel*.382,start,endings[index]);
          }
        }
      },
      release(cancelled:boolean) {
        if(mine!==ticket)return;
        held=false;
        if(!moved) {
          // onPick follows a real tap. It will consume the invitation
          // instead of closing this page.
          near=over&&!cancelled;
          return;
        }
        if(!cancelled && near){send();return;}
        near=false;
        if(!cancelled && !ready && item) {
          if(index===0 && handX>1.36)time=2.2;
          if(index===1 && handX< -1.5)time=1.433;
          if(index===2 && handX<.55)time=max(time,3.62);
        }
        if(!cancelled && !ready && index===2 && time>1.68 && time<1.91)time=1.94;
        // A free piece lands softly back on its own path, then the
        // chain of events takes over again from the child's last pose.
        wait=ready?1.12:.28;
        if(reducedMotion())flight=undefined;
      },
    };
  }
  return {
    root,close,grab,
    tell(i:number,show:Point) {
      if(point && index===i)next();
      else if(ready && point && i===(index+1)%3)send();
      else open(i,show);
    },
    next() { if(near)send();else next(); },
    tick(t:number,dt:number) {
      const still=reducedMotion();
      if(!held && !still){
        if(wait>0)wait-=dt;
        else time+=dt/pace;
      }
      if(time>=end){close();return;}
      const n=min(3,Math.floor(time)),beat=n===last?-1:n;
      const now=still&&!held?holds[index][n]:time;
      const finished=now>=endings[index];
      if(beat!==-1 || (!held && finished!==ready)){
        if(!held)ready=finished;
        point?.(index,n,ready);last=n;
        if(beat!==-1){
          audio.chime(index===2 && n===2 ? 'bonk' : sounds[n]);
          bulbs.forEach((b,i)=>b.material=plastic(i<=n?gold:dark));
        }
      }
      const {toys,pose,ring}=pages[index];
      root.rotation.x=still?0:-.496*(1-step(time,0,.23))+.036*pulse((time-.23)*7);
      sparkle(still?0:time);
      for(const toy of toys)toy.tick(still?0:t,dt);
      pose(now,beat,passenger);
      ring.visible=ready;
      if(ready) {
        const k=still?1:step(now,endings[index]-.02,endings[index]+.193);
        ring.scale.setScalar(k*(near?1.19:still?1:1+.046*sin(t*6)));
        ring.rotation.z=still?0:.071*sin(t*5);
      }
      if(flight) {
        const f=flight;
        if(!held)f.age+=dt;
        const u=still&&!held?1:step(f.age,0,.324);
        f.item.position.x=lerp(f.x,f.item.position.x,u);
        f.item.position.y=lerp(f.y,f.item.position.y,u)+.57*sin(pi*u);
        f.item.position.z=lerp(1.99,f.item.position.z,u);
        if(u===1)flight=undefined;
      }
    },
    dispose(){
      stars.dispose();
      pages.forEach(page=>page.toys.forEach(toy=>toy.dispose()));
    },
  };
}
