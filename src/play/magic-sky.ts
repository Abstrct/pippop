/** A pair of puffball clouds, a turning miniature mill and a handful
 * of falling stars. No targets, timers or missed catches to count. */
import * as T from 'three';
import { audio } from '../core/audio';
import { cast, cord, oval, block, sides, tau, turned } from '../world/craft';
import { P, geo, part, plastic, starGeo } from '../world/kit';
import { clamp, group, mix } from './land-kit';
import type { Point } from './types';

const { abs, min, max, sin, cos, PI }=Math;
const ink=0x351747;
const ivory=0xfffefa;

function face(g:T.Group,r:number,y:number,z:number) {
  for(const s of sides) {
    g.add(oval(ink,s*r*.324,y,z,r*.099,r*.142,r*.057,12),
      oval(ivory,s*r*.324-r*.027,y+.05*r,z+.045*r,r*.031,r*.031,r*.014,8),
      oval(0xff7477,s*r*.53,y-.15*r,z,r*.142,r*.076,r*.04,10));
  }
  g.add(part(geo.smile(),plastic(ink),0,y-.12*r,z,r*.129).rotateZ(PI));
}

function puff(side:number) {
  const c=side<0?0xf4ecff:0xe4f6ff;
  const cloud=cast('puff-pair:'+side,g=>{
    for (const [x,y,r] of [[0,.019,.62],[-.493,-.131,.368],[.558,-.088,.438],[.227,.257,.439]]) {
      g.add(oval(c,x*side,y-.15,-.07,r,r*.83,r*.74,20),
        oval(ivory,x*side,y,-.022,r,r*.846,r*.759,20));
    }
    face(g,.609,-.003,.451);
    const b=side<0?0xff3b66:0x087bec;
    const tab=group(g,side*.77,-.18,.038);
    tab.rotation.z=side*.314;
    tab.add(part(geo.ring(.259,.088,20),plastic(b),side*.275,0,-.13),
      block(0xffb51e,0,0,0,.173,.316,.199,.072));
    // The coloured loop and raised chevron repeat the motion of the helping hand.
    g.add(cord(b,.045,[[.555*side,.03,.319],[.69*side,-.061,.319],[.555*side,-.152,.319]],9));
  });
  cloud.castShadow=cloud.receiveShadow=false;
  return cloud;
}

function mill(root:T.Group) {
  const island=group(root,0,0,-.58,'mill');
  island.name='pocket-windmill';
  island.add(cast('sugar-island',g=>{
    g.add(turned(0xb05ce0,[[0,-.79],[.51,-.692],[.861,-.528],[1.162,-.375],[1.202,-.297],[0,-.278]],24),
      oval(0x15c98e,0,-.273,0,1.24,.234,.696,24),
      oval(0x83dd39,0,-.207,0,1.11,.192,.604,24));
    for(const side of sides) {
      const tree=group(g,side*.773,-.111,-.059);
      tree.scale.setScalar(side<0?.96:.77);
      tree.add(part(geo.cyl(.063,.074,.361,9),plastic(0x954324),0,.128),
        oval(0x009f8d,0,.406,0,.236,.319,.176,14),
        oval(0x0fc978,0,.619,0,.182,.289,.157,14),
        oval(0x7cdb16,0,.824,0,.115,.155,.119,12));
      for(const [x,y,z] of [[.65,-.079,.339],[.895,-.177,.227],[.49,-.064,.274]]){
        g.add(oval(0xff3a75,x*side,y,z,.063,.072,.06,9));
      }
    }
    const tower=group(g,-.103,-.111,-.051);
    tower.add(turned(0xffe6a2,[[0,0],[.36,0],[.286,.718],[0,.767]],16),
      turned(0xff2645,[[0,.653],[.415,.663],[.42,.733],[.077,1.029],[0,1.055]],16),
      block(0x1569ce,.081,.192,.331,.17,.369,.092,.044),
      oval(P.sun,.133,.16,.379,.023,.023,.024,8),
      oval(P.sun,0,1.056,0,.081,.08,.08,10));
    g.add(part(geo.ring(1.155,.034,40),plastic(0xffbe12),0,-.49,0).rotateX(PI/2));
    for(const i of [-1,0,1])g.add(oval(0xffb226,i*.193,-.565,.82-i*i*.031,.042,.049,.04,10));
  }));
  const rotor=group(island,-.103,.557,.356);
  rotor.name='mill-sails';
  rotor.add(cast('mill-sails',g=>{
    for(let i=0;i<4;i++){
      const sail=group(g);sail.rotation.z=i*.5*PI;
      sail.add(block(0xff9211,0,.31,0,.055,.626,.065),
        block(P.cream,.09,.413,.017,.18,.389,.039,.016),
        block(0xf53d55,.09,.553,.045,.177,.078,.025,.01));
    }
    g.add(oval(0x163fac,0,0,.041,.149,.149,.07),
      oval(P.sun,0,0,.105,.104,.104,.047));
  }));
  // A tiny train runs around the floating island. All six wheels, the
  // bell and the little striped carriage are baked into a single mould.
  const train=group(island);
  train.name='island-train';
  train.add(cast('island-train',g=>{
    const loco=group(g,0,-.431,1.154);
    loco.add(block(0x1742c2,0,0,0,.442,.087,.237),
      block(0xe41949,-.119,.123,0,.192,.209,.177),
      block(0x36d4ff,-.119,.143,.086,.112,.099,.038),
      block(0x1742c2,-.119,.232,0,.233,.064,.211),
      part(geo.cyl(.082,.082,.231,12),plastic(0xff9222),.088,.079,0).rotateZ(PI/2),
      part(geo.cyl(.044,.034,.11,8),plastic(0xe41949),.14,.177,0),
      oval(P.sun,.211,.081,0,.042,.05,.041,8));
    const car=group(g,-.476,-.431,1.051);
    car.rotation.y=-.425;
    car.add(block(0xff3764,0,.054,0,.363,.164,.201),
      block(0xffc413,0,.118,0,.373,.043,.213),
      oval(P.white,0,.041,.104,.04,.04,.016,8));
    for(const unit of [car,loco])for(const x of [-.128,.128]){
      unit.add(part(geo.cyl(.062,.062,.238,10),plastic(0x2a174c),x,-.043).rotateX(PI/2),
        oval(P.sun,x,-.043,.119,.029,.029,.011,8));
    }
  }));
  island.traverse(o=>{o.castShadow=o.receiveShadow=false;});
  return {island,rotor,train};
}

/** The paw appears at the free end when playing alone. Its red and
 * blue cuffs match the loops on the cloud and buttons on the string. */
export function helpingPaw(root:T.Group) {
  const paw=group(root);
  paw.name='helping-paw';
  paw.add(cast('helper-mitt',g=>{
    const fur=0xc47a3b, vanilla=0xffdfa1;
    g.add(oval(fur,0,-.391,-.061,.327,.44,.22,22),
      oval(fur,0,0,0,.427,.436,.244,22),
      oval(vanilla,0,-.044,.22,.221,.177,.052),
      oval(fur,-.376,-.057,.116,.137,.174,.104),
      oval(vanilla,-.392,-.042,.208,.069,.086,.021));
    for(const i of [-1,0,1]){
      const y=.242-i*i*.055;
      g.add(oval(fur,i*.231,y,-.003,.173,.223,.182),
        oval(vanilla,i*.221,y,.164,.077,.082,.047));
    }
  },'plush'));
  paw.add(cast('helper-cuff',g=>{
    g.add(oval(0xe8144b,0,-.609,-.073,.357,.169,.266),
      oval(P.cream,0,-.522,-.069,.371,.087,.268),
      part(starGeo(),plastic(P.sun),0,-.601,.201,.213,.213,.136));
  }));
  paw.visible=false;
  let showing=0;
  return (here:Point|undefined,side:number,z:number,dt:number,still:boolean)=>{
    showing=mix(showing,here?1:0,still?1:1-Math.exp(-dt*(here?14:25)));
    paw.visible=showing>.04;
    if(!paw.visible)return;
    const k=showing*(1+.14*sin(PI*showing));
    paw.scale.set(k*side,k,k);
    if(here) {
      paw.position.set(here.x-.093*side,here.y-.568-(1-showing)*.57,z+.321);
      paw.rotation.z=-.342*side;
    }
  };
}

export function cloudBox(root:T.Group) {
  const pair=sides.map(side=>{
    const h=group(root,side*.787,5.12,-.37,side<0?'cloudL':'cloudR');
    h.add(puff(side));
    return h;
  });
  const {island,rotor,train}=mill(root);
  let k=0,goal=0,stay=0,whirl=0;
  island.visible=false;
  return {
    pair,
    get spread(){return k;},
    pull(amount:number) {goal=clamp(amount,0,1);stay=0;},
    close() {goal=stay=0;},
    open() {goal=1;stay=7.4;whirl=1;},
    tick(t:number,dt:number,held:boolean,still:boolean) {
      if(!held && stay>0) {
        stay=max(0,stay-dt);
        if(!stay)goal=0;
      }
      k=mix(k,goal,still?1:1-Math.exp(-dt*(held?24:goal?13:6)));
      const hint=held||still?0:(1-k)*.154*(.5+.5*sin(t*2.63))**6;
      for(let i=0;i<2;i++) {
        const side=sides[i],h=pair[i];
        h.position.set(side*(.782+1.65*k+hint),5.367+sin(t*1.96+i)*.069,-.37);
        h.rotation.z=side*(.084+.175*k+.047*sin(t*3.18));
      }
      island.visible=k>.13;
      if(island.visible){
        whirl=max(0,whirl-dt*.71);
        const pop=still?0:sin(PI*whirl);
        const u=clamp((k-.13)/.87,0,1);
        island.scale.setScalar(u*(1+.165*sin(PI*u)+.08*pop));
        island.position.y=5.196-1.06*(1-u)+pop*.19;
        island.rotation.y=.174+sin(t*1.68)*.142;
        if(!still){
          rotor.rotation.z-=dt*(1.74+whirl*10);
          train.rotation.y+=dt*(1.496+whirl*1.27);
        }
      }
    },
  };
}

/** Collision against the current curved band rather than a fixed height.
 * Catching a star squashes its matching bead and flicks the star back up. */
export function stars(root:T.Group) {
  const pool=Array.from({length:5},(_,i)=>{
    const sprite=group(root,0,0,1.47,'star'+i);
    sprite.add(cast('wishing-star',g=>{
      g.add(part(starGeo(),plastic(0xe78415),0,-.039,-.037,.769),
        part(starGeo(),plastic(0xffdc16),0,.014,.008,.764),
        oval(ivory,-.037,.247,.11,.024,.054,.012,9).rotateZ(-.42));
      face(g,.313,.048,.105);
    }));
    sprite.children[0].castShadow=sprite.children[0].receiveShadow=false;
    sprite.visible=false;
    return {sprite,p:sprite.position,v:0,x:0,age:0,wait:0,flash:0,launch:new T.Vector3()};
  });
  const glints=Array.from({length:8},(_,i)=>{
    const m=part(starGeo(),plastic(i%2?P.sun:P.white,{glow:.39}));
    m.castShadow=m.receiveShadow=m.visible=false;
    root.add(m);return m;
  });
  let sequence=0,blink=0;
  const burst=new T.Vector3();
  function drop(count:number,from:number) {
    for(let i=0;i<count;i++){
      const seed=sequence++;
      const a=pool[seed%pool.length];
      a.wait=.035+i*.337;
      a.x=from===0?[-2.4,2.49,.17,2.03,-2.37][seed%5]:from*(i%2?-1:1)*2.431;
      a.v=0;a.age=0;a.flash=0;
      a.p.set(a.x,4.61,1.47);
      a.sprite.visible=false;
    }
  }
  function catchStar(i:number,still:boolean) {
    const a=pool[i];
    if(!a.sprite.visible || a.flash) return;
    a.flash=.001;
    a.launch.copy(a.p);
    burst.copy(a.p);blink=still?0:1;
    audio.material('glass',.62);
    if(still)a.sprite.visible=false;
  }
  function tick(t:number,dt:number,still:boolean,cord:readonly Point[],tips:Point[]|undefined,hit:(x:number,y:number)=>void) {
    if(blink){
      blink=still?0:max(0,blink-dt*2.175);
      glints.forEach((m,i)=>{
        const a=i*PI*.25+blink*.244,r=.272+(1-blink)*.667;
        m.visible=blink>.001;
        m.position.set(burst.x+cos(a)*r,burst.y+sin(a)*r,burst.z+.166);
        m.rotation.z=a+blink*PI;
        m.scale.setScalar(.222*sin(PI*blink));
      });
    }
    for(let i=0;i<pool.length;i++){
      const a=pool[i], node=a.sprite;
      if(a.wait>0){
        a.wait=still?0:max(0,a.wait-dt);
        if(a.wait) continue;
        node.visible=true;
      }
      if(!node.visible) continue;
      a.age+=dt;
      if(a.flash) {
        a.flash+=dt;
        const k=min(a.flash/.858,1);
        node.scale.setScalar((1-k*k)*(1+.23*sin(PI*k*4)));
        node.rotation.z=sin(k*PI)*.24+k*tau;
        a.p.copy(a.launch);
        a.p.y+=k*(5.32-1.74*k);
        a.p.x+=.395*sin(k*PI)*Math.sign(a.x);
        if(k===1||still)node.visible=false;
        continue;
      }
      if(still){
        a.p.set(a.x,3.834,1.47);
        node.scale.setScalar(1);
        node.rotation.z=0;
        if(a.age>3.1)node.visible=false;
        continue;
      }
      const last=a.p.y;
      a.v+=dt*4.16;
      a.p.y-=a.v*dt;
      a.p.x=a.x+.235*sin(t*3.472+i);
      const u=clamp(a.age*5.2,0,1);
      node.scale.setScalar(u*(1+.12*sin(PI*u)));
      node.rotation.z=.258*sin(t*4.44+i);
      if(a.age<.26)continue;
      // A second chance to catch a star before it reaches the spring.
      // The short chord between hands also works on steep diagonal pulls.
      if(tips) {
        const [a0,b0]=tips;
        const dx=b0.x-a0.x,dy=b0.y-a0.y;
        const x=a.p.x-a0.x,y=a.p.y-a0.y;
        const u=clamp((dx*x+dy*y)/max(.001,dx*dx+dy*dy),0,1);
        if(Math.hypot(x-u*dx,y-u*dy)<.57) {
          hit(a.p.x,a.p.y);catchStar(i,false);continue;
        }
      }
      for(let j=1;j<cord.length;j++){
        const l=cord[j-1],r=cord[j];
        if(a.p.x<min(l.x,r.x)-.213||a.p.x>max(l.x,r.x)+.213)continue;
        const f=abs(r.x-l.x)<.001?.5:clamp((a.p.x-l.x)/(r.x-l.x),0,1);
        const y=mix(l.y,r.y,f)+.483;
        if(last>=y-.496 && a.p.y<=y+.159) {
          a.p.y=y;hit(a.p.x,y);catchStar(i,false);
          break;
        }
      }
      if(a.p.y<.366){a.p.y=.366;catchStar(i,false);}
    }
  }
  return {drop,catchStar,tick};
}
