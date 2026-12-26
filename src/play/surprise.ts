import * as T from 'three';
import { audio } from '../core/audio';
import { cast } from '../world/craft';
import { P, geo, part, plastic, felt, confetti, reducedMotion, starGeo, ease } from '../world/kit';
import { Scene, clamp, TAU, mix, swipes, shade, studs, cord, at as v } from './land-kit';
import { at, orb, disc, ring, star, box, face } from './network-kit';
import type { Activity, PlayContext, Point, Touch } from './types';
import { cheese, inside } from './secret';
import { garden, treasure } from './visitors';

const {sin,cos,PI,abs,max,min} = Math;
const candy = [0xfb2359,0xff9e11,0x18c983,0x207afb,0x853fdb,0xff699c];

export function surprise(ctx:PlayContext):Activity {
  const s = new Scene(ctx);
  const make = ({9:squish,11:paint,13:clouds,14:hands,15:zip,17:red,18:gifts,19:inside,21:garden,23:treasure,24:cheese})[ctx.id]!;
  return s.finish(make(s));
}

function buzzer(s: Scene, p:T.Group, key:string) {
  const g=at(p,0,0,0,key);
  disc(g,0x152158,0,.075,0,.674,.14,.64);
  ring(g,0x1677cf,0,.094,0,.658,.039).rotation.x=PI/2;
  ring(g,P.sun,0,.164,0,.605,.061).rotation.x=PI/2;
  ring(g,P.cream,0,.184,0,.541,.072).rotation.x=PI/2;
  disc(g,P.ink,0,.177,0,.53,.094);
  studs(s,g,P.cream,24,i=>[.667*sin(i*TAU/24),.058,.667*cos(i*TAU/24),.018]);
  const cap=at(g,0,.18);
  disc(cap,0xc81738,0,.121,0,.45,.25);
  ring(cap,0xff3654,0,.224,0,.437,.037).rotation.x=PI/2;
  orb(cap,P.red,0,.248,0,.456,.165,.456);
  const mark=star(cap,0,.407,0,.319,P.white);
  mark.scale.z=.045;
  mark.rotation.x=-PI/2;
  return cap;
}

// Squash along the contact normal. The plush, rubber, balloon and hard button have
// separate dampers. A quick poke also leaves an impulse after the finger lifts.
function squish(s:Scene):Activity {
  const root=s.root;
  const items=[at(root,-2.7,.024,.05),at(root,0,.024,-.52),at(root,2.84,.72,.1),at(root,0,0,2.51)];
  s.toy(11,2.25,0,0,0,items[0]).root.userData.pick='0';
  s.toy(1,2.56,0,0,0,items[1]).root.userData.pick='1';
  orb(items[2],0xee2860,0,1.65,0,1.18,1.41,1.14);
  face(items[2],1.69,1.08,1.21);
  orb(items[2],P.white,-.56,2.42,.784,.16,.3,.094).rotation.z=-.46;
  items[2].add(part(geo.cone(.27,.43),plastic(P.red),0,.1));
  cord(root,P.cream,.033,[v(2.84,.75,.1),v(2.68,.43,.1),v(2.87,.19,.1)]);
  orb(root,P.sky,2.87,.137,.1,.45,.147,.45);
  ring(root,P.cream,2.87,.14,.1,.39,.049).rotation.x=PI/2;
  for(const item of items) shade(root,1.29,item.position.x,.018,item.position.z);
  const cap=buzzer(s,items[3],'3');
  items[3].scale.setScalar(1.62);
  const springs=items.map((g,i)=>{
    g.userData.pick=String(i);
    return {g,value:0,speed:0,hold:new Set<number>(),scale:g.scale.x};
  });
  const fingers=new Map<number,number>();
  function poke(p:Touch) {
    const i=p.key!=='' ? +p.key : p.x<-1.6 ? 0:p.x>1.57 ? 2 : p.y<.66 ? 3:1;
    if (fingers.get(p.id)===i) return;
    for (const a of springs) a.hold.delete(p.id);
    fingers.set(p.id,i); springs[i].hold.add(p.id);
    springs[i].speed=7.6;
    if(i===0)s.ctx.sound('duck');
    if(i===1)s.ctx.sound('giggle');
    if(i===2)audio.chime('boing');
    if(i===3)audio.percussion();
  }
  return {
    down:poke,move:p=>poke({...p,key:''}),
    up(p){for(const a of springs)a.hold.delete(p.id); fingers.delete(p.id);},
    tick(t,dt) {
      springs.forEach((a,i)=>{
        const target=a.hold.size?.5:0;
        const k=[172,104,208,364][i];
        for(let j=0;j<3;j++) {
          a.speed+=((target-a.value)*k-a.speed*[9,13,6,21][i])*dt/3;
          a.value=clamp(a.value+a.speed*dt/3,-.22,.58);
        }
        const v=reducedMotion()?target*.5:a.value;
        if(i===3) cap.position.y=.18-.39*v;
        else a.g.scale.set(1+.4*v,1-v,1+.4*v);
      });
      items[2].rotation.z=.07*sin(3*t);
    },
    hint:()=>[{x:-2.7,y:1.3}],
  };
}

function flower(c:number) {
  return cast('paint-flower-'+c,g=>{
    for(let j=0;j<5;j++)g.add(part(geo.ball(10),plastic(c),.41*sin(j*TAU/5),.41*cos(j*TAU/5),0,.31,.32,.14));
    orb(g,P.sun,0,0,.14,.32,.32,.16);
  });
}
function cloud(g:T.Group,x:number,y:number,z:number,r:number) {
  const p=at(g,x,y,z); p.scale.setScalar(r);
  for(const dir of [-1,1]) orb(p,P.white,.79*dir,0,0,.74,.63,.67);
  orb(p,P.white,0,.34,0,.85,.88,.75); face(p,.19,.71,.84); return p;
}

// A shallow diorama. Recycle the paint so a long scribble cannot grow the scene.
function paint(s:Scene):Activity {
  const g=s.root;
  const panel=at(g,0,2.78,-.88);
  box(panel,0xffca29,0,0,0,8.46,5.48,.58,.3);
  box(panel,0x4cbeff,0,0,.31,8.14,5.19,.37,.18);
  for(const d of [-1,1]){
    box(panel,0xff9217,d*3.72,-2.55,.228,.678,.46,1.75,.194);
    box(panel,0xf57826,d*4.07,0,0,.405,5.42,.648,.196);
    for(const sign of [-1,1]){
      orb(panel,P.sun,d*4.06,sign*2.38,.344,.142,.142,.09);
      box(panel,0xab5618,d*4.06,sign*2.38,.428,.154,.045,.03).rotation.z=d*.71;
    }
  }
  // Embossed wavelets, grasses and a tray give the easel three distinct drawing areas.
  studs(s,panel,P.cream,22,i=>[(i-10.5)*.35,2.609,.478,.105,.025,.026]);
  for(const x of [-3.59,-.82,.89,3.58]) {
    const tile=at(panel,x,-.998,.915);
    for(const d of [-1,0,1]) orb(tile,0x078564,.159*d,.133,0,.091,.254+.064*(d===0?1:0),.077).rotation.z=-d*.51;
  }
  cloud(panel,-2.37,1.67,.48,.58); cloud(panel,2.5,1.45,.49,.65);
  for(const d of [-1,1]) orb(panel,d>0?0x26bf72:0x70d742,1.16*d,-.82+.164*d,.58-.093*d,2.9,1.27,.42);
  box(panel,0x1596f4,0,-1.85,1,8.08,1.53,.49,.24);
  for(let i=0;i<11;i++) orb(panel,0x1596f4,i*.716-3.58,-1.04,1,.48,.21,.24);
  studs(s,panel,0x9ff9ff,22,i=>[(i%11-5)*.699,-1.49-.42*Math.floor(i/11)+.064*sin(i),1.253,.193,.031,.035]);
  box(panel,0xffa10f,0,-2.578,1,8.13,.191,1.039,.089);
  box(panel,0xffba1f,-2.98,-2.578,1.532,1.394,.201,1.184,.097);
  s.toy(11,1,-2.98,.321,.825);
  shade(g,.691,-2.98,.328,.825);
  const pool=Array.from({length:42},(_,i)=>{
    const type=i%3, obj=at(g);
    if(!type) obj.add(part(starGeo(),plastic(i%2 ? P.sun:P.cream,{glow:.27})));
    if(type===1) obj.add(flower(candy[Math.floor(i/3)%candy.length]));
    if(type===2) { s.bubble(obj,.63); orb(obj,P.cream,-.25,.22,.53,.094); }
    obj.visible=false;
    return {obj,age:10};
  });
  let cursor=0,last=-2,elapsed=0;
  const stroke=(p:Point)=>{
    const j=p.y>3.18?0:p.y>1.4?1:2;
    const item=pool[(cursor++%14)*3+j];
    item.obj.position.set(clamp(p.x,-3.72,3.72),clamp(p.y,.62,5.22),.54);
    item.obj.visible=true; item.age=0;
    if(elapsed-last>.09) {audio.bell([880,659,392][j]*(cursor%2?1:1.5),.09,.5);last=elapsed;}
  };
  const draw=swipes(.31,stroke);
  // A few planted marks show what each layer makes before the first tap.
  for (const [x,y,j] of [[-1.23,4.76,0],[.19,4.64,0],[-2.21,2.58,1],[1.97,2.31,1],[2.65,.88,2],[1.7,1.11,2]]) {
    const item=pool[(cursor++%14)*3+j];
    item.obj.visible=true; item.obj.position.set(x,y,.54);
    item.obj.scale.setScalar(.61);item.age=-1;
  }
  return {
    ...draw,
    down(p){draw.down(p);stroke(p);},
    tick(_,dt) {
      elapsed+=dt;
      pool.forEach((b,i)=>{
        if(!b.obj.visible || b.age<0) return;
        const k=b.age+=dt;
        if(k>3.8){b.obj.visible=false;return;}
        b.obj.scale.setScalar(max(.001,min(.61,.67*ease.back(min(1,k*4)),3.8-k)));
        if(!reducedMotion()) {
          b.obj.rotation.z=.32*sin(k*3+i);
          if(i%3===2) b.obj.position.y+=dt*.72;
        }
      });
    },
    targets:()=>[], hint:()=>[{x:-2.84,y:4.82},{x:2.98,y:.53}],
  };
}

function clouds(s:Scene):Activity {
  const g=s.root;
  const cords=candy.slice(0,4).map((c,i)=>{
    const x=(i-1.5)*2.14;
    const top=cloud(g,x,5.06+.27*(i%2),0,.735); top.userData.pick=String(i);
    const handle=at(g,x,2.41,.14,String(i));
    ring(handle,c,0,0,0,.53,.143);
    disc(handle,P.cream,0,0,0,.421,.092).rotation.x=PI/2;
    ring(handle,P.sun,0,0,.052,.383,.036);
    if(i===0) {
      orb(handle,P.blue,0,-.068,.107,.184,.178,.075);
      handle.add(part(geo.cone(.18,.345),plastic(P.blue),0,.079,.109));
    }else if(i===1){
      for(const [j,col] of [P.red,P.sun,P.leaf].entries()) {
        handle.add(part(new T.TorusGeometry(.291-j*.078,.045,6,16,PI),plastic(col),0,-.121,.087));
      }
    }else if(i===2){
      orb(handle,0xffb300,0,-.067,.114,.259,.147,.093);
      orb(handle,P.sun,-.119,.091,.145,.146);
      orb(handle,P.ink,-.15,.124,.276,.033);
      orb(handle,P.peach,-.263,.062,.159,.091,.042,.091);
    }else{
      orb(handle,c,0,-.054,.103,.135,.19,.072);
      for(let j=0;j<4;j++)orb(handle,c,j*.092-.132,.17-.012*j,.099,.056);
    }
    disc(handle,P.sun,0,.677,0,.16,.211,.19);
    ring(handle,P.cream,0,.694,0,.159,.037).rotation.x=PI/2;
    const line=disc(g,c,x,4,.152,.058,1);
    return {top,handle,line,x,dy:0};
  });
  const drops=s.batch(68,geo.ball(10),plastic(0x0874ee));
  const m=new T.Matrix4();
  const rainbow=at(g,0,.064,-1.14);
  for (let i=0;i<6;i++) rainbow.add(part(new T.TorusGeometry(3.76-i*.258,.145,10,42,PI),plastic([P.red,P.peach,P.sun,P.leaf,P.blue,P.plum][i])));
  const ducks=Array.from({length:5},()=>s.toy(11,1.22));
  const foot=at(g,0,7,1.4);
  disc(foot,0xffd3a1,.12,1.46,0,.7,2.64);
  disc(foot,P.blue,.12,2.76,0,.85,1.22);
  for (const y of [2.19,2.62,3.05]) ring(foot,P.cream,.12,y,0,.84,.09).rotation.x=PI/2;
  cloud(foot,.12,3.47,0,1.18);
  orb(foot,0xffc798,0,-.08,0,1.53,1.28,.77);
  for (let i=0;i<5;i++) orb(foot,0xffb584,(i-2)*.53,-1.06+.07*i,.29,.36-.027*i,.48-.037*i,.36);
  face(foot,.1,.74,1.03);
  let active=-1,age=18;
  const held=new Map<number,number>();
  function release(i:number) {
    active=i; age=0;
    if(i===2)s.ctx.sound('duck'); else audio.chime((['shake','open','yay','bonk'] as const)[i]);
  }
  return {
    down(p){
      // Passing ducks have their own pick IDs. Let a pat replay their parade.
      const i = p.key.startsWith('toy') ? 2 : /^[0-3]$/.test(p.key) ? +p.key : clamp(Math.floor(p.x/2.14+2),0,3);
      held.set(p.id,i); cords[i].dy=.53;
    },
    move(p){const i=held.get(p.id);if(i!=null)cords[i].dy=clamp(-p.dy,0,1.6);},
    up(p,cancel){const i=held.get(p.id);held.delete(p.id);if(i!=null&&!cancel)release(i);},
    tick(t,dt){
      age+=dt;
      const k=min(1,age*3,max(0,(4.5-age)*2));
      cords.forEach(({top,handle,line,x},i)=>{
        const c=cords[i];
        if(![...held.values()].includes(i)) c.dy*=Math.exp(-dt*8);
        const rest=2.61+.17*sin(t*2.44+i);
        handle.position.set(x+.12*sin(2*t+i),rest-c.dy,.2);
        top.position.y=5.06+.27*(i%2)-c.dy*.18;
        line.scale.y=top.position.y-handle.position.y-.747;
        line.position.y=top.position.y-line.scale.y/2;
        line.position.x=(x+handle.position.x)/2;
        line.rotation.z=(handle.position.x-x)/line.scale.y;
      });
      drops.visible=active===0&&k>0;
      if(drops.visible){
        for(let i=0;i<68;i++)drops.setMatrixAt(i,m.makeScale(.072*k,.176*k,.072*k).setPosition((i*7.76)%8-4,4.59-(age*6.1+3.734*i)%4.56,.96));
        drops.instanceMatrix.needsUpdate=true;
      }
      rainbow.visible=active===1&&k>0;
      rainbow.scale.y=max(.001,k);
      ducks.forEach((d,i)=>{
        d.root.visible=active===2&&k>0;
        d.root.position.set((age*2.8+i*1.91)%9.9-4.95,.08+.32*abs(sin(t*5+i)),1.09);
        d.root.scale.setScalar(max(.01,1.22*k));d.root.rotation.y=.51;
      });
      foot.visible=active===3&&k>0;
      foot.position.set(sin(t*4)*.39,7.38-4.91*ease.back(k),1.4);
      foot.rotation.z=.23*sin(t*4);
    },
    hint:()=>[{x:cords[(active+1)%4].x,y:2.63},{x:cords[(active+1)%4].x,y:.84}],
  };
}

function hands(s:Scene):Activity {
  const g=s.root,bear=s.toy(1,3.04,0,.041,-.48);
  shade(g,2,0,.022,-.48);
  const handles=[-1,1].map(d=>{
    const h=at(g,d*2.53,1.11,1.29,d<0?'left':'right');
    ring(h,d<0?P.red:P.blue,0,0,0,.54,.16);
    disc(h,P.cream,0,0,0,.416,.112).rotation.x=PI/2;
    star(h,0,0,.095,.546);
    studs(s,h,P.cream,12,j=>[.54*sin(j*TAU/12),.54*cos(j*TAU/12),.15,.045]);
    box(h,P.sun,-d*.73,0,0,.241,.392,.323,.094);
    return h;
  });
  const band=at(g,0,0,1.26);
  box(band,0xff5278,0,0,0,1,.23,.24,.11);
  box(band,P.cream,0,.02,.116,1,.057,.06);
  for(let i=-2;i<=2;i++){
    const bead=at(band,i*.094);
    orb(bead,candy[i+2],0,0,0,.038,.191,.186);
  }
  const touches=new Map<number,{hand:number;p:Point}>();
  let bounce=0,pats=0,boost=0,last=-1,timer=0;
  function react(p:Touch) {
    const i=touches.get(p.id);
    if (!i)return;
    if (i.hand<0 || touches.size>=2) {
      if(timer-last>.32){s.ctx.sound('giggle');bear.squash(.72);last=timer;}
      boost=1;
    }
    if(i.hand>=0)i.p={x:clamp(p.x,-3.86,3.86),y:clamp(p.y,.4,4.84)};
  }
  return {
    down(p){
      const hand=abs(p.x)<1.34?-1:p.x<0?0:1;
      touches.set(p.id,{hand,p});react(p);
      if(p.count>=4 || ++pats%4===0){bounce=1; audio.chime('boing');}
    },
    move:react,
    up(p,cancel){
      const entry=touches.get(p.id);
      if(entry&&entry.hand>=0&&!cancel){audio.chime('boing');boost=1;}
      touches.delete(p.id);
    },
    tick(t,dt){
      timer+=dt; bounce=max(0,bounce-dt*.83);boost=max(0,boost-dt*1.88);
      const v=reducedMotion()?0:abs(sin(bounce*TAU))*bounce;
      s.ctx.drum.position.y=g.position.y=v*.92;
      bear.root.position.y=.041+.69*v;
      bear.bear!.head.rotation.z=.12*sin(t*20)*boost;
      handles.forEach((h,i)=>{
        const touch=[...touches.values()].find(a=>a.hand===i);
        const x=(i?1:-1)*(2.53+.48*boost);
        h.position.x=mix(h.position.x,touch?.p.x??x,1-Math.exp(-20*dt));
        h.position.y=mix(h.position.y,touch?.p.y??(1.11+.42*boost*sin(t*13)),1-Math.exp(-20*dt));
      });
      const a=handles[0].position,b=handles[1].position;
      band.position.x=(a.x+b.x)/2;band.position.y=(a.y+b.y)/2;
      band.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);
      band.scale.x=max(.02,a.distanceTo(b)-1.36);
    },
    hint:()=>[{x:-2.53,y:1.1},{x:-3.6,y:3.8}],
  };
}

// Two flexible fabric panels meet along the line of teeth. Only the vertices
// behind the slider part, with a curved lip that follows the pull tab.
function zip(s:Scene):Activity {
  const g=s.root, width=7.35;
  box(g,0x3034af,0,2.53,-1.17,7.96,5.02,.78,.38);
  box(g,0x232975,0,2.53,-.74,7.45,4.56,.34,.16);
  cord(g,0xffb214,.142,[v(-1.25,4.76),v(-1.04,5.56),v(0,5.749),v(1.04,5.56),v(1.25,4.76)],28);
  for(const d of [-1,1])box(g,P.ink,1.208*d,5.039,0,.46,.236,.43,.115);
  studs(s,g,P.cream,58,i=>[(i%29-14)*.241,2.51+(i<29?-2.319:2.319),1.347,.072,.021,.022]);
  const troupe=[s.toy(11,1.68,-2.3,1.41),s.toy(1,2.01,0,1,-.21),s.toy(11,1.68,2.3,1.41)];
  for(const toy of troupe){
    const {x,y}=toy.root.position;
    box(g,0x087bc7,x,y-.39,0,1.85,.769,1.38,.18);
    box(g,P.sun,x,y-.111,0,1.91,.211,1.44,.1);
    shade(g,.967,x,y,0);
  }
  const tab=at(g,-3.55,2.51,1.52,'pull');
  box(tab,0xffb015,0,0,0,.87,.89,.39,.17);
  ring(tab,0xbf6400,0,-.04,.217,.271,.054);
  orb(tab,P.cream,0,-.04,.235,.231);
  const pull=at(tab,0,0,.34);
  box(pull,P.sun,0,-.48,0,.36,.99,.19,.09);
  ring(pull,P.sun,0,-1.1,0,.5,.193);
  studs(s,pull,P.cream,12,i=>[.5*cos(TAU*i/12),-1.1+.5*sin(TAU*i/12),.174,.044]);
  const cloth=[-1,1].map(dir=>{
    const sheet = new T.PlaneGeometry(width,2.21,32,4);
    const mesh=part(sheet,felt(dir===1?0x127ff0:0x00c9b1),0,2.51,1.04);
    const pos=sheet.getAttribute('position');
    g.add(mesh);
    const teeth=Array.from({length:21},(_,i)=>{
      const x=(i-10)*.348+dir*.083;
      return box(g,P.cream,x,2.5,1.1,.166,.278,.15,.065);
    });
    const badges=Array.from({length:7},(_,i)=>star(g,i-3,2.51+dir*1.42,1.08,.49,i%2?P.cream:P.sun));
    const stitches=s.batch(39,geo.ball(8),plastic(P.cream));
    const tape=s.batch(32,new T.BoxGeometry(1,1,1),felt(0x172c69));
    return {dir,pos,teeth,sheet,badges,stitches,tape};
  });
  for(const d of [-1,1]){
    box(g,P.red,d*3.75,2.5,.49,.44,4.76,1.62,.21);
    box(g,P.red,0,2.5+d*2.31,.48,7.74,.46,1.74,.22);
    for(const side of [-1,1])orb(g,P.sun,d*3.67,2.5+side*2.27,1.26,.21);
  }
  let fraction=0,target=0,start=0,ticks=-1,prev=-1;
  const gap=(x:number)=>1.79*ease.inOut(clamp((fraction*8.98-3.63-x)*.48,0,1));
  const pin=new T.Object3D();
  function sew() {
    tab.position.x=mix(-3.48,3.48,fraction);
    for(const {dir,pos,teeth,sheet,badges,stitches,tape} of cloth) {
      for (let i=0;i<pos.count;i++) {
        const x=pos.getX(i), v=1-Math.floor(i/33)/4, edge=dir===1?v:1-v;
        pos.setY(i,dir*mix(.059+gap(x),2.28,edge));
        pos.setZ(i,.08*sin(edge*PI)*gap(x));
      }
      pos.needsUpdate=true; sheet.computeVertexNormals();
      for(const row of [stitches,tape]){
        const dx=width/row.count, line=row===stitches;
        for(let i=0;i<row.count;i++){
          const x=dx*(i+.5)-width/2, left=gap(x-dx/2), right=gap(x+dx/2);
          pin.position.set(x,2.51+dir*((left+right)/2+(line?.283:.121)),line?1.163:1.092);
          pin.rotation.z=Math.atan2(dir*(right-left),dx);
          pin.scale.set(Math.hypot(right-left,dx)*(line?.35:1.35),line?.024:.257,line?.026:.038);
          pin.updateMatrix();row.setMatrixAt(i,pin.matrix);
        }
        row.instanceMatrix.needsUpdate=true;
      }
      for(const m of teeth) {
        m.position.y=2.51+dir*(gap(m.position.x)+.06);
        m.position.z=1.158;
      }
      for(const m of badges) {
        const k=gap(m.position.x);
        m.position.y=2.51+dir*(1.4+k*.38);m.scale.setScalar(.48-k*.155);
        m.position.z=1.11+k*.06;
      }
    }
  }
  return {
    down(){ start=fraction; },
    move(p){target=clamp(start+p.dx/6.96,0,1);},
    up(p,cancel){target=cancel?start:abs(p.dx)<.37 ? +(start<.5) : +(target>.5);},
    tick(t,dt){
      fraction=mix(fraction,target,reducedMotion()?1:1-Math.exp(-dt*12));
      if(abs(fraction-prev)>.0004){sew();prev=fraction;}
      const n=Math.floor(fraction*11);
      if(ticks!==n){if(ticks!==-1)audio.bell(180+n*43,.077,.14);ticks=n;}
      pull.rotation.z=.1*sin(t*3.2)+(target-fraction)*.74;
      troupe.forEach((toy,i)=>{toy.root.rotation.z=.14*sin(3*t+i);});
    },
    targets:()=>[],
    hint:()=>[{x:tab.position.x,y:1.28},{x:target>.5?-3.45:3.45,y:1.28}],
  };
}

function red(s:Scene):Activity {
  const {root:g,ctx}=s;
  const bear=s.toy(1,2.84,0,.029,-1.12);
  const rig=bear.bear!;
  const big=at(g,0,.012,1.63,'press');big.scale.setScalar(3.03);
  const cap=buzzer(s,big,'press');
  const glasses=at(rig.head,0,.01,.39);
  for(const d of [-1,1]) {
    ring(glasses,P.red,d*.19,0,0,.166,.042);
    orb(glasses,0x282852,d*.19,0,.01,.15,.15,.04);
    orb(glasses,0x98eaff,d*.19-.035,.05,.052,.07,.017,.016).rotation.z=.5;
  }
  const flock=Array.from({length:6},(_,i)=>s.toy(i===0?1:11,.9));
  const whiskers=at(rig.head,0,-.139,.429);
  for(const d of [-1,1]) {
    orb(whiskers,P.ink,.16*d,0,0,.2,.077,.047).rotation.z=-.26*d;
    orb(whiskers,P.ink,.345*d,-.008,0,.086,.042,.046).rotation.z=.53*d;
  }
  const caper=at(g);
  const rocket=s.toy(2,1.55,0,0,0,caper);
  let trick=-1,age=6,stop:ReturnType<typeof confetti>|undefined;
  function press(){
    age=0; trick=(trick+1+Math.floor(Math.random()*4))%5;
    audio.chime('bonk');bear.squash(.8);
    stop?.();stop=confetti(g,new T.Vector3(0,2,1.4),{stars:true,n:26,power:2.6});
  }
  return {
    down:press,
    tick(t,dt){
      age+=dt;
      const k=min(1,max(0,age-.23)*3,max(0,4-age)*2);
      cap.position.y=.18-.196*max(0,1-age*2.75);
      rig.head.rotation.y=age<.83?.47*sin(t*20):.17*sin(t*3)*k;
      rig.head.rotation.x=.18*max(0,1-age/2.82);
      glasses.visible=trick===1&&k>0; whiskers.visible=trick===3&&k>0;
      glasses.scale.setScalar(max(.001,k));whiskers.scale.setScalar(max(.001,k));
      bear.root.rotation.z=trick===4?sin(t*3)*.25*k:0;
      rig.head.scale.setScalar(1+(trick===4?.74*k:0));
      flock.forEach((d,i)=>{
        d.root.visible=trick===0&&k>0;
        const a=i*TAU/flock.length+t*1.9;
        d.root.position.set(3.43*sin(a),2.74+2.2*cos(a),.34);
        d.root.scale.setScalar(max(.01,k));d.root.rotation.z=-.36*sin(a);
      });
      rocket.root.visible=trick===2&&k>0;
      caper.position.set(2.63*sin(4*t),1.66+2.05*abs(cos(t*4)),.79);
      caper.rotation.z=-sin(t*5)*1.13;
      if(age-dt<.46&&age>=.46) ctx.sound((['duck','giggle','train','sneeze','boing'] as const)[trick]);
    },
    targets:()=>[],hint:()=>[{x:0,y:1.13}],dispose(){stop?.();},
  };
}

function gifts(s:Scene):Activity {
  const g=s.root;
  const shadow=shade(g,2.66,0,.02,0);
  const boxes=candy.slice(0,5).map((color,i)=>{
    const gift=at(g),top=at(gift,0,2.81);
    box(gift,color,0,1.36,0,3.75,2.69,2.72,.25);
    box(gift,P.sun,0,1.36,0,.59,2.7,2.8,.08);
    box(gift,P.sun,0,1.36,0,3.81,2.7,.56,.053);
    studs(s,gift,0xffddd9,24,j=>[(j%6-2.5)*.531,.38+Math.floor(j/6)*.611,1.36,.069,.069,.032]);
    box(top,0xa51646,0,-.331,0,3.876,.132,2.909,.062);
    box(top,color,0,0,0,4.04,.68,3.04,.19);
    box(top,P.sun,0,0,0,.62,.735,3.15,.088);
    box(top,P.sun,0,.025,0,4.103,.731,.594,.069);
    for(const d of [-1,1]) {
      const bow=ring(top,P.sun,.613*d,.888,0,.426,.105);
      bow.scale.set(1.53,.874,2.78); bow.rotation.z=.44*d;
      box(top,P.sun,d*.442,.422,.661,.361,.094,1.442,.041).rotation.y=.642*d;
      box(top,P.cream,d*.198,-.01,1.589,.042,.665,.018,.008);
      box(gift,P.cream,d*.198,1.25,1.411,.042,2.406,.018,.008);
      star(gift,d*1.013,1.3,1.39,.64);
    }
    box(top,0xffaf12,0,.652,.063,.59,.622,.755,.216);
    return {gift,top,size:1.17-i*.222};
  });
  const bird=at(g);
  for(const d of [-1,1]) {
    orb(bird,P.peach,d*.55,.27,.32,.55,.24,.71);
    orb(bird,P.sun,d*1.28,1.68,0,.43,.97,.61).rotation.z=d*.62;
  }
  orb(bird,P.sun,0,1.46,0,1.38,1.36,1.12);
  disc(bird,P.sun,0,3,0,.47,2.56);
  orb(bird,P.sun,0,4.35,0,1.03,1.07,1.01);
  for(let i=0;i<3;i++)orb(bird,P.red,(i-1)*.32,5.29,0,.23,.41-.08*abs(i-1),.25);
  for(const d of [-1,1]) {
    orb(bird,P.white,d*.42,4.55,.85,.34,.44,.24);
    orb(bird,P.ink,d*.37,4.5,1.08,.101,.14,.067);
    orb(bird,P.red,d*.15,3.45,.75,.19,.42,.19);
  }
  orb(bird,P.peach,0,4,1.07,.53,.39,.44);
  orb(bird,P.ink,0,3.98,1.43,.34,.26,.1);
  let index=0,age=10,stop:ReturnType<typeof confetti>|undefined;
  return {
    down(){
      index=(index+1)%6; age=0;
      if(index===5){s.ctx.sound('duck');audio.chime('yay');}
      else audio.bell(392+index*170,.2,.71);
      stop?.();stop=confetti(g,new T.Vector3(0,index===5?2.75:1.53,0),{n:index===5?48:14,stars:true,power:2.2});
    },
    tick(t,dt){
      age+=dt;
      const k=reducedMotion()?1:min(1,age*2.48);
      boxes.forEach(({gift,top,size},i)=>{
        const opening=i===index-1;
        gift.visible=i===index||(opening&&k<1);
        if(!gift.visible)return;
        gift.scale.setScalar(max(.001,size*(opening?1-k: ease.back(k))));
        gift.position.y=opening?0:.026+1.28*sin(k*PI);
        if(!opening) shadow.scale.set(6.33*size,4.11*size,1);
        gift.rotation.y=sin(t*1.98)*.19;
        top.position.y=2.81+(opening?6*k:.084*abs(sin(t*4)));
        top.rotation.z=opening?k*.95:0;
      });
      bird.visible=index===5; bird.rotation.z=.114*sin(t*6);
      if(bird.visible)shadow.scale.set(3.8,2.92,1);
      bird.scale.setScalar(max(.001,ease.back(k)));bird.scale.y*=1+.063*sin(t*9);
    },
    targets:()=>[],hint:()=>[{x:0,y:index===5?3.74:1.85*boxes[index].size+.14}],
    dispose(){stop?.();},
  };
}
