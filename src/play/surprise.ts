import * as T from 'three';
import { audio } from '../core/audio';
import { paint } from './paint';
import { P, geo, part, plastic, felt, heartGeo, reducedMotion, ease } from '../world/kit';
import { Scene, clamp, TAU, mix, shade, studs, cord, at as v } from './land-kit';
import { detail } from './network-finish';
import { at, orb, disc, ring, star, box, face } from './network-kit';
import type { Activity, PlayContext, Touch } from './types';
import { cheese, inside } from './secret';
import { buzzer } from './buzzer';
import { garden, treasure } from './visitors';

const {sin,cos,PI,abs,max,min} = Math;
const candy = [0xfb2359,0xff9e11,0x18c983,0x207afb,0x853fdb,0xff699c];

export function surprise(ctx:PlayContext):Activity {
  const s = new Scene(ctx);
  const make = ({9:squish,11:paint,13:clouds,15:zip,19:inside,21:garden,23:treasure,24:cheese})[ctx.id]!;
  return s.finish(make(s));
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
    return {g,value:0,speed:0,hold:new Set<number>(),press:0};
  });
  const fingers=new Map<number,number>();
  let last=-1;
  function press(i:number) {
    last=i;
    springs[i].speed=7.6;
    springs[i].press=.211;
    if(i===0)s.ctx.sound('duck');
    if(i===1)s.ctx.sound('giggle');
    if(i===2)audio.chime('boing');
    if(i===3) {
      audio.percussion();
      for(const a of springs.slice(0,3))if(!a.hold.size){a.speed=4.57;a.press=.135;}
    }
  }
  function poke(p:Touch,first=false) {
    const i=first && /^[0-3]$/.test(p.key)?+p.key:p.x<-1.6?0:p.x>1.57?2:p.y<.66?3:1;
    if (fingers.get(p.id)===i) return;
    for (const a of springs) a.hold.delete(p.id);
    fingers.set(p.id,i); springs[i].hold.add(p.id);
    press(i);
  }
  cap.name='squish-cap';
  return {
    receive(){
      // Skip across three different springs, then ring the big button.
      const tops=[2.57,4.02,3.28];
      return {
        action:'bounce',size:.87,beats:4,returnToPocket:true,returnDelay:.28,
        to(out,i){
          if(i===3)cap.localToWorld(out.set(0,.643,0));
          else items[i].localToWorld(out.set(0,tops[i],.16));
        },
        onLand:press,
      };
    },
    down:p=>poke(p,true),move:p=>{if(Math.hypot(p.dx,p.dy)>.232)poke(p);},
    up(p){for(const a of springs)a.hold.delete(p.id); fingers.delete(p.id);},
    tick(t,dt) {
      springs.forEach((a,i)=>{
        a.press=max(0,a.press-dt);
        const target=a.hold.size?.5:a.press*.519;
        const k=[172,104,208,364][i];
        for(let j=0;j<3;j++) {
          a.speed+=((target-a.value)*k-a.speed*[9,13,6,21][i])*dt/3;
          a.value=clamp(a.value+a.speed*dt/3,-.22,.58);
        }
        const v=reducedMotion()?(a.hold.size||a.press?.198:0):a.value;
        if(i===3) cap.position.y=.18-.39*v;
        else a.g.scale.set(1+.4*v,1-v,1+.4*v);
      });
      items[2].rotation.z=.07*sin(3*t);
    },
    hint() {
      const duck={x:-2.7,y:1.31,z:.05};
      if(last<0)return [duck];
      if(last!==3)return [{x:0,y:.88,z:2.51}];
      return [duck,{x:2.84,y:2.34,z:.1}];
    },
  };
}

function cloud(g:T.Group,x:number,y:number,z:number,r:number) {
  const p=at(g,x,y,z); p.scale.setScalar(r);
  detail(p,'pull-cloud',tuft=>{
    for(const dir of [-1,1])orb(tuft,P.white,.79*dir,0,0,.74,.63,.67);
    orb(tuft,P.white,0,.34,0,.85,.88,.75);
  },'plush');
  face(p,.19,.71,.84); return p;
}

function clouds(s:Scene):Activity {
  const g=s.root;
  const cords=candy.slice(0,4).map((c,i)=>{
    const x=(i-1.5)*2.14;
    const top=cloud(g,x,5.06+.27*(i%2),0,.735); top.userData.pick=String(i);
    const handle=at(g,x,2.41,.14,String(i));
    handle.name='rain-pull'+i;
    detail(handle,'cloud-pull'+i,h=>{
      ring(h,c,0,0,0,.53,.143);
      disc(h,P.cream,0,0,0,.421,.092).rotation.x=PI/2;
      ring(h,P.sun,0,0,.052,.383,.036);
      if(i===0) {
        orb(h,P.blue,0,-.068,.107,.184,.178,.075);
        h.add(part(geo.cone(.18,.345),plastic(P.blue),0,.079,.109));
      }else if(i===1){
        for(const [j,col] of [P.red,P.sun,P.leaf].entries()) {
          h.add(part(new T.TorusGeometry(.291-j*.078,.045,6,16,PI),plastic(col),0,-.121,.087));
        }
      }else if(i===2){
        orb(h,0xffb300,0,-.067,.114,.259,.147,.093);
        orb(h,P.sun,-.119,.091,.145,.146);
        orb(h,P.ink,-.15,.124,.276,.033);
        orb(h,P.peach,-.263,.062,.159,.091,.042,.091);
      }else{
        orb(h,c,0,.064,.103,.154,.19,.072);
        for(let j=0;j<5;j++)orb(h,candy[j],j*.087-.174,-.136+.009*j,.135,.053,.071,.06);
      }
      disc(h,P.sun,0,.677,0,.16,.211,.19);
      ring(h,P.cream,0,.694,0,.159,.037).rotation.x=PI/2;
    });
    const line=disc(g,c,x,4,.152,.058,1);
    return {top,handle,line,x,dy:0,v:0,level:0,until:0};
  });
  const drops=s.batch(48,geo.ball(8),plastic(0x0e99fa));
  const ripples=s.batch(48,geo.ring(.201,.028,16),plastic(0xdefbff));
  const m=new T.Matrix4(),spot=new T.Object3D();
  spot.rotation.x=-PI/2;
  const arcs=Array.from({length:6},(_,i)=>{
    const arc=part(new T.TorusGeometry(3.81-i*.244,.136,12,50,PI),plastic([P.red,P.peach,P.sun,P.leaf,P.blue,P.plum][i]),0,.045,-1.31);
    arc.castShadow=false; g.add(arc); return arc;
  });
  // Water and sunshine together make a pair of flowers grow.
  const sprouts=[-1,1].map(d=>{
    const sprout=at(g,d*3.19,.03,.22);
    sprout.name='rain-flower'+d;
    detail(sprout,'rain-flower'+d,flower=>{
      disc(flower,0x06996d,0,.476,0,.067,.94);
      for(const side of [-1,1]) orb(flower,0x60c82b,.159*side,.374,0,.272,.122,.087).rotation.z=.528*side;
      for(let i=0;i<6;i++) {
        const a=i*TAU/6;
        orb(flower,d<0?P.pink:P.cream,.305*sin(a),1.04+.305*cos(a),0,.197,.208,.158);
      }
      orb(flower,P.sun,0,1.04,.122,.295,.295,.162);
    });
    face(sprout,1.049,.278,.275);return sprout;
  });
  const ducks=Array.from({length:5},()=>{
    const toy=s.toy(11,1.22);
    toy.root.traverse(m=>{m.castShadow=false;});
    return {toy,shadow:shade(g,.61,0,.022,1.53),hop:0};
  });
  // Five brightly coloured toe pockets make the silly sock ticklish.
  const foot=at(g,0,7,1.18,'tickle');
  detail(foot,'toe-sock',sock=>{
    disc(sock,0x1886f7,.12,1.19,-.127,.76,2.24,.832);
    disc(sock,0x1b58d1,.12,2.03,-.127,.85,.844);
    for (const y of [1.2,1.42,1.78,2.07]) ring(sock,P.cream,.12,y,-.127,y<1.6?.782:.84,.058).rotation.x=PI/2;
    ring(sock,P.sun,.12,2.36,-.127,.851,.133).rotation.x=PI/2;
    for(const d of [-1,0,1])orb(sock,P.white,.12+d*.571,2.486-.049*d*d,-.119,.52,.377,.69);
    orb(sock,0x0575ec,0,.21,0,1.28,1.39,.754);
    orb(sock,0x21b6ef,0,-.425,.151,1.457,.914,.716);
    orb(sock,0x52ddfa,0,-.129,.391,1.26,.963,.553);
  },'plush');
  face(foot,-.052,.934,1.24);
  const toes=candy.slice(0,5).map((c,i)=>orb(foot,c,(i-2)*.524,-.936,.737,.358-.024*i,.503-.038*i,.392));
  let active=-1,elapsed=0,kick=0,flow=0,grow=0;
  let tug=-1,weight=0;
  const held=new Map<number,{cord:number;dx:number;dy:number}>();
  function release(i:number) {
    const c=cords[i];
    active=i; c.until=elapsed+4.48;
    c.v=-5.4;
    if(i===2)s.ctx.sound('duck'); else audio.chime((['shake','open','yay','bonk'] as const)[i]);
  }
  return {
    receive(kind){
      // A duck knows its own ring. A flower needs both rain and sun,
      // so the second pull follows the first before the shower stops.
      const garden=['flower','carrot','turnip','radish'].includes(kind);
      const first=garden?0:kind==='duck'?2:kind==='feather'||kind==='sock'?3:(active+1)%4;
      return {
        action:'bounce',size:.94,beats:garden?2:1,returnToPocket:true,returnDelay:.64,
        to(out,i){cords[first+i].handle.localToWorld(out.set(0,0,.57));},
        onLand(i){
          if(weight)release(tug);
          tug=first+i;weight=.297;
          audio.material('rattle',.41);
        },
      };
    },
    down(p){
      if(p.key==='tickle'){
        kick=1; s.ctx.sound('giggle'); cords[3].until=elapsed+3; return;
      }
      if(p.key.startsWith('toy')) {
        const duck=ducks[+p.key.slice(3)];
        if(duck){duck.hop=1;duck.toy.squash(.79);s.ctx.sound('duck');cords[2].until=elapsed+4.2;}
        return;
      }
      const i=/^[0-3]$/.test(p.key)?+p.key:clamp(Math.floor(p.x/2.14+2),0,3);
      held.set(p.id,{cord:i,dx:0,dy:.471});
      cords[i].v=4.9;
    },
    move(p){
      const h=held.get(p.id);
      if(!h)return;
      h.dx=clamp(p.dx,-.448,.448);h.dy=clamp(.26-p.dy,.104,1.79);
    },
    up(p,cancel){
      const h=held.get(p.id);
      held.delete(p.id);
      if(h&&!cancel)release(h.cord);
    },
    tick(t,dt){
      const still=reducedMotion();
      elapsed+=dt;
      if(weight){
        weight=max(0,weight-dt);
        if(!weight){release(tug);tug=-1;}
      }
      kick=max(0,kick-1.69*dt);
      cords.forEach((c,i)=>{
        const {top,handle,line,x}=c;
        let pull=tug===i?1.31:0,sway=0;
        for(const h of held.values())if(h.cord===i && h.dy>=pull){pull=h.dy;sway=h.dx;}
        if(still){c.dy=pull;c.v=0;}
        else for(let n=0;n<4;n++){
          c.v+=((pull-c.dy)*(pull?529:226)-c.v*(pull?39:11))*dt/4;
          c.dy=clamp(c.dy+c.v*dt/4,-.447,1.8);
        }
        const target=elapsed<c.until?1:0;
        c.level=still?target:clamp(c.level+(target?dt*1.94:-dt*1.68),0,1);
        const k=still?0:sin(PI*c.level);
        const rest=2.61+(still?0:.123*sin(t*2.44+i));
        handle.position.x=mix(handle.position.x,x+sway+(still?0:.112*sin(t*2+i)),still?1:1-Math.exp(-24*dt));
        handle.position.y=rest-c.dy;
        handle.scale.setScalar(1+.098*k-.052*pull);
        top.position.y=5.06+.196*(i%2)-c.dy*.183;
        top.scale.set(.704+.059*k,.735-.063*k+.074*c.dy,.735);
        const dx=handle.position.x-x,dy=top.position.y-handle.position.y;
        const a=handle.rotation.z=line.rotation.z=Math.atan2(dx,dy);
        line.position.set(x+dx/2,top.position.y-dy/2,.139);
        line.scale.y=Math.hypot(dx,dy);
        // The cord terminates in the gold ferrule, even on a diagonal pull.
        const inset=.706*handle.scale.y;
        line.position.x-=sin(a)*inset/2;line.position.y+=cos(a)*inset/2;
        line.scale.y-=inset;
      });
      const rain=cords[0].level;
      drops.visible=rain>0;
      let nr=0,nd=0;
      if(rain>0) {
        for(let i=0;i<48;i++){
          const x=(i*3.779)%7.93-3.965, z=-.373+.473*sin(1.63*i);
          const f=(t*.978+i*.4053+.26*sin(i*19.77))%1;
          if(f<.78){
            const size=rain*(i%3?.79:1);
            drops.setMatrixAt(nd++,m.makeScale(.078*size,.187*size,.078*size).setPosition(x,4.68-4.55*(f/.78)**2,z));
          }else{
            const k=(f-.78)/.22;
            spot.position.set(x,.044,z);spot.scale.setScalar(rain*sin(PI*k));
            spot.updateMatrix();ripples.setMatrixAt(nr++,spot.matrix);
          }
        }
        drops.instanceMatrix.needsUpdate=ripples.instanceMatrix.needsUpdate=true;
      }
      drops.count=nd; ripples.count=nr; ripples.visible=nr>0;
      const bow=cords[1].level;
      arcs.forEach((arc,i)=>{
        const k=clamp((bow-i*.072)*1.563,0,1);
        arc.visible=k>0;arc.scale.y=still?1:max(.002,ease.back(k));
      });
      const blooming=min(rain,bow);
      grow=still?blooming:clamp(grow+(blooming>.58?dt*1.894:-dt*1.2),0,1);
      sprouts.forEach((sprout,i)=>{
        sprout.visible=grow>0;
        sprout.scale.setScalar(ease.back(grow));
        sprout.rotation.z=.129*sin(3*t+i);
      });
      const parade=cords[2].level;
      if(parade)flow+=dt*2.67;
      ducks.forEach((duck,i)=>{
        const d=duck.toy.root;
        const x=still?(i-2)*1.698:(flow+i*1.978)%9.89-4.945;
        const k=parade*clamp((4.772-abs(x))*1.79,0,1);
        d.visible=duck.shadow.visible=k>0;
        if(!d.visible)return;
        duck.hop=max(0,duck.hop-dt*1.52);
        const hop=still?0:sin(duck.hop*PI);
        d.position.set(x,.061+(still?0:.237*abs(sin(t*6+i)))+hop*1.11,1.53);
        duck.shadow.position.x=x;
        duck.shadow.scale.setScalar(k*1.4/(1+d.position.y));
        d.scale.setScalar(max(.01,1.219*k));
        d.rotation.set(0,.54-.29*hop,-.171*hop);
      });
      const sock=cords[3].level;
      foot.visible=sock>0;
      foot.position.set(sin(t*3)*.189,2.1+.98*parade+(still?0:5.18*(1-ease.back(sock))+.38*kick),.972);
      foot.rotation.z=.116*sin(t*2.92)+.149*kick*sin(t*19);
      toes.forEach((toe,i)=>{
        toe.position.y=-1.12+.068*i+(still?0:(.082+.161*kick)*sin(t*10+i*1.39));
      });
    },
    hint:()=>{
      const p=cords[(active+1)%4].handle.position;
      return [p,{x:p.x,y:.84,z:p.z}];
    },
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
  const show=at(g);
  const troupe=[-1,0,1].map(d=>{
    const x=d*2.117,y=d?1.404:1.02;
    const toy=s.toy(d?11:1,d?1.56:1.92,x,y,d?0:-.176,show);
    const stand=at(show,x,y);
    detail(stand,'zip-stage',b=>{
      box(b,0x087bc7,0,-.372,0,1.827,.69,1.38,.18);
      box(b,P.sun,0,-.113,0,1.881,.201,1.44,.1);
      for(let j=-2;j<=2;j++)orb(b,P.cream,j*.281,-.374,.695,.047);
    });
    shade(stand,.948,0,.009,0);
    const heart=part(heartGeo(),plastic(d?P.pink:P.red),x,3.6,.503,.43);
    show.add(heart);
    return {toy,heart,y,bounce:0};
  });
  const tab=at(g,-3.55,2.51,1.52,'pull');
  box(tab,0xffb015,0,0,0,.87,.89,.39,.17);
  ring(tab,0xbf6400,0,-.04,.217,.271,.054);
  orb(tab,P.cream,0,-.04,.235,.231);
  const pull=at(tab,0,0,.34);
  box(pull,P.sun,0,-.48,0,.36,.99,.19,.09);
  const loop=ring(pull,P.sun,0,-1.1,0,.5,.193);
  loop.name='zip-loop';
  studs(s,pull,P.cream,12,i=>[.5*cos(TAU*i/12),-1.1+.5*sin(TAU*i/12),.174,.044]);
  const cloth=[-1,1].map(dir=>{
    const sheet = new T.PlaneGeometry(width,2.21,64,8);
    const mesh=part(sheet,felt(dir===1?0x127ff0:0x00c9b1),0,2.51,1.04);
    const pos=sheet.getAttribute('position');
    g.add(mesh);
    const teeth=s.batch(27,geo.box(.165,.279,.15,.042),plastic(P.cream));
    const badges=Array.from({length:7},(_,i)=>star(g,i-3,2.51+dir*1.42,1.08,.49,i%2?P.cream:P.sun));
    const stitches=s.batch(39,geo.ball(8),plastic(P.cream));
    const tape=s.batch(64,new T.BoxGeometry(1,1,1),felt(0x172c69));
    return {dir,pos,teeth,sheet,badges,stitches,tape};
  });
  for(const d of [-1,1]){
    box(g,P.red,d*3.75,2.5,.49,.44,4.76,1.62,.21);
    box(g,P.red,0,2.5+d*2.31,.48,7.74,.46,1.74,.22);
    for(const side of [-1,1])orb(g,P.sun,d*3.67,2.5+side*2.27,1.26,.21);
  }
  let fraction=0,target=0,start=0,ticks=-1,prev=-1,finger:number|undefined;
  const gap=(x:number)=>1.77*ease.inOut(clamp((tab.position.x+.202-x)*.741,0,1));
  const picks=[tab,...troupe.map(a=>a.toy.root)];
  const pin=new T.Object3D();
  function sew() {
    tab.position.x=mix(-3.48,3.48,fraction);
    show.visible=fraction>.01;
    for(const {dir,pos,teeth,sheet,badges,stitches,tape} of cloth) {
      for (let i=0;i<pos.count;i++) {
        const x=pos.getX(i), v=1-Math.floor(i/65)/8, edge=dir===1?v:1-v;
        const drape=gap(x);
        pos.setY(i,dir*mix(.059+drape,2.28,edge));
        pos.setZ(i,(.044+.032*sin(x*9.33))*sin(edge*PI)*drape);
      }
      pos.needsUpdate=true; sheet.computeVertexNormals();
      for(const row of [stitches,tape]){
        const dx=width/row.count, line=row===stitches;
        // Feed the two offset rows from the still-fastened end. Even on the
        // steep curve into the slider, the pitch is measured along the tape.
        let distance=0,next=.18-dir*.086,n=0;
        for(let i=row.count-1;i>=0;i--){
          const x=dx*(i+.5)-width/2, left=gap(x-dx/2), right=gap(x+dx/2);
          const length=Math.hypot(right-left,dx);
          pin.position.set(x,2.51+dir*((left+right)/2+(line?.283:.121)),line?1.163:1.092);
          pin.rotation.z=Math.atan2(dir*(right-left),dx);
          pin.scale.set(length*(line?.35:1.35),line?.024:.257,line?.026:.038);
          pin.updateMatrix();row.setMatrixAt(i,pin.matrix);
          if(!line && next<=distance+length){
            const u=(next-distance)/length;
            pin.position.set(x+dx*(.5-u),2.51+dir*(mix(right,left,u)+.06),1.158);
            pin.scale.setScalar(1);pin.updateMatrix();teeth.setMatrixAt(n++,pin.matrix);
            next+=.348;
          }
          distance+=length;
        }
        if(!line){teeth.count=n;teeth.instanceMatrix.needsUpdate=true;}
        row.instanceMatrix.needsUpdate=true;
      }
      for(const m of badges) {
        const k=gap(m.position.x);
        m.position.y=2.51+dir*(1.4+k*.38);m.scale.setScalar(max(.001,.48-k*.274));
        m.visible=k<1.56;
        m.position.z=1.11+k*.06;
      }
    }
  }
  return {
    receive(){
      // A charm on the pull travels with the actual tab, even when
      // someone takes over and reverses the zip half way through.
      return {
        action:'ride',size:.79,returnToPocket:true,returnDelay:()=>finger!=null?Infinity:2.86,
        to(out){loop.localToWorld(out.set(0,0,.124));},
        onLand(){
          if(finger!=null)return;
          target=+(fraction<.5);
          if(target)for(const friend of troupe)friend.bounce=1;
          audio.material('metal',.64);
        },
      };
    },
    down(p){
      if(p.key.startsWith('toy') && gap(p.x)>.96) {
        const i=+p.key.slice(-1),a=troupe[i];
        a.bounce=1; a.toy.squash(.79);
        s.ctx.sound(i===1?'giggle':'duck');
      }
      if(finger!=null)return;
      finger=p.id;start=fraction;
    },
    move(p){if(finger===p.id)target=clamp(start+p.dx/7.52,0,1);},
    up(p,cancel){
      if(finger!==p.id)return;
      finger=undefined;
      if(cancel){target=+(start>.5);return;}
      if(abs(p.dx)<.37){
        if(!p.key.startsWith('toy') || start<.8 || gap(p.x)<.96)target=+(start<.5);
      }else target=+(p.dx>0);
    },
    tick(t,dt){
      const still=reducedMotion();
      fraction=mix(fraction,target,still?1:1-Math.exp(-dt*(finger!=null?34:10)));
      if(abs(fraction-prev)>.0004){sew();prev=fraction;}
      const n=Math.floor(fraction*11);
      if(ticks!==n){if(ticks!==-1)audio.bell(180+n*43,.077,.14);ticks=n;}
      pull.rotation.z=.1*sin(t*3.2)+(target-fraction)*.68;
      pull.rotation.x=finger!=null?-.29:0;
      troupe.forEach((a,i)=>{
        a.bounce=max(0,a.bounce-dt*1.58);
        const jump=still?0:sin(PI*a.bounce);
        a.toy.root.visible=show.visible && gap(a.toy.root.position.x-1)>.05;
        a.toy.root.position.y=a.y+.291*jump;
        a.toy.root.rotation.z=.103*sin(3*t+i)+.17*jump;
        a.heart.visible=a.bounce>0;
        a.heart.position.y=(i===1?4.046:3.443)+.368*jump;
        a.heart.scale.setScalar(still?.502:max(.001,.574*jump));
      });
    },
    targets:()=>picks,
    hint:()=>{
      const ring=loop.getWorldPosition(new T.Vector3());
      return [ring,{x:target>.5?-3.48:3.48,y:ring.y,z:ring.z}];
    },
  };
}
