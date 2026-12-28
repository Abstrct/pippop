import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, reducedMotion, ease } from '../world/kit';
import { Scene, clamp, TAU, shade } from './land-kit';
import { at, orb, box, disc, star, ring } from './network-kit';
import { maple, detail, printMap, screw, turned } from './network-finish';
import { putAway, unroll, type Drawing } from './paper';
import { easelPin } from './easel-pin';
import { doodles, Stroke } from './doodles';
import { dyes, favouriteColour, remember } from './memory';
import type { Activity, Touch } from './types';

const { sin, cos, min, max, hypot } = Math;
const paintColors=dyes.map(color=>'#'+color.toString(16).padStart(6,'0'));
const width = 8, height = 4.6, floor = 1.02, px = 96;

// The roll is printed with a little landscape. Leave most of the page open
// for finger trails. The three bands suggest stars, flowers and bubbles.
function paper(x: CanvasRenderingContext2D) {
  x.save();
  x.scale(px,px);
  const oval=(fill:string,u:number,v:number,rx:number,ry=rx,angle=0)=>{
    x.fillStyle=fill;
    x.beginPath(); x.ellipse(u,v,rx,ry,angle,0,TAU); x.fill();
  };
  const sky=x.createLinearGradient(0,0,0,2.72);
  sky.addColorStop(0,'#68cfff'); sky.addColorStop(1,'#edfff2');
  x.fillStyle=sky;
  x.fillRect(0,0,width,height+.01);
  for (const [u,v,r] of [[.97,.83,.51],[6.8,1.42,.42]]) {
    for (const d of [-1,1]) oval('#fffef5',u+d*r,v,r*.65,r*.58);
    oval('#fffef5',u,v-.13,r,r*.91);
    oval('#fffef5',u,v+.04,r*1.38,r*.57);
    for(const d of [-1,1]) {
      oval('#ff9aa4',u+.64*d*r,v+.104,.157*r,.077*r);
      oval('#1d2752',u+.42*d*r,v+.018,.099*r,.135*r);
      oval('#ffffff',u+.42*d*r-.011,v,.026*r);
    }
    x.beginPath(); x.arc(u,v+.043,.143*r,.19,2.96);
    x.lineWidth=.032; x.strokeStyle='#1d2752'; x.lineCap='round'; x.stroke();
  }
  for (const [u,v,r] of [[2.25,.48,.09],[5.55,.86,.08],[6.24,.46,.13],[1.36,1.75,.06],[3.41,1.61,.09],[4.55,.61,.05]]) {
    oval('#fffcee',u,v,.34*r,r);
    oval('#fffcee',u,v,r,.34*r);
  }
  oval('#5edaa2',6.74,3.46,3.82,1.12);
  oval('#a5e660',1.64,3.38,3.74,1.24);
  oval('#75dc7e',5.84,3.71,3.21,.81);
  for(const u of [.47,1.86,3.74,5.17,6.42,7.56]) {
    const v=2.93+.25*sin(4*u);
    for(const d of [-1,1]) oval('#36bb77',u+d*.06,v,.051,.099,d*.65);
  }
  x.fillStyle='#47c8fa'; x.fillRect(0,3.72,width,1);
  for(let j=0;j<17;j++) {
    const u=j*.5;
    oval('#fffcdd',u,3.71,.304,.164);
    oval('#47c8fa',u,3.77,.318,.17);
    oval('#b6f8ff',u+.39*sin(j*13),4+.18*sin(j*5.31),.14,.026);
    oval('#99efff',u-.13,4.37+.091*cos(j*11),.074,.023);
  }
  // Scattered small flecks from the tooth of the paper, fixed on every visit.
  for(let i=0;i<1800;i++) {
    x.fillStyle=i%2?'#ffffff35':'#13718a11';
    x.fillRect((i*1871%15881)/1985,(i*389%11831)/2572,.017,.013);
  }
  x.restore();
}

function easel(s: Scene) {
  const frame=at(s.root), wood=maple();
  const backing=part(geo.box(8.74,5.16,.41,.18),wood,0,3.05,-.284);
  // Keep the disposable grain out of the shared shadow program on room changes.
  backing.castShadow=false;
  frame.add(backing);
  detail(frame,'easel',g=>{
    for(const d of [-1,1]) {
      box(g,0xef5640,4.14*d,3,-.219,.388,5.66,.543,.18);
      box(g,0xffb016,4.14*d,.222,-.134,.59,.388,1.43,.143);
      for(const y of [1.36,5.18]) screw(g,4.14*d,y,.064,.127);
      disc(g,P.sun,d*4.051,5.67,-.111,.255,.281).rotation.z=TAU/4;
    }
    box(g,P.cream,0,3.31,-.064,8.054,4.72,.112,.053);
    disc(g,P.cream,0,5.68,-.111,.191,7.98).rotation.z=TAU/4;
    box(g,0x126ada,0,.26,.76,8.04,.46,1.79,.217);
    box(g,0xffab13,0,.401,.82,8.17,.247,1.81,.116);
    box(g,P.cream,0,.39,1.721,7.86,.052,.042,.02);
  });
  const map=printMap(width*px,Math.round(height*px),paper);
  map.generateMipmaps=false; map.minFilter=T.LinearFilter; map.anisotropy=1;
  // z=0 is the playroom's touch plane. Strokes land on the finger at every aspect ratio.
  const page=part(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}),0,floor+height/2);
  page.castShadow=false; frame.add(page);
  const wells=dyes.map((color,i)=>{
    const cup=at(frame,-1.99+1.284*i,.68,.914,'paint'+i);
    cup.rotation.x=1.012;
    detail(cup,'paint-well'+i,g=>{
      g.add(turned(color,[[0,-.29],[.401,-.29],[.515,-.189],[.56,.091],[.525,.18],[0,.18]],28));
      ring(g,P.cream,0,.167,0,.507,.061).rotation.x=TAU/4;
      orb(g,color,0,.179,0,.453,.119,.453);
      orb(g,P.white,-.206,.27,-.147,.104,.026,.044).rotation.y=.69;
      orb(g,P.white,-.062,.288,-.243,.038,.023,.035);
      orb(g,color,.205,.126,.457,.098,.104,.122);
      orb(g,color,.205,.008,.491,.077,.158,.078);
    });
    const rim=ring(cup,0xffea60,0,.14,0,.574,.054);
    rim.rotation.x=TAU/4;
    return {cup,rim,press:0};
  });
  // The little duck on the sponge can scrub a small area or wash the entire paper.
  const sponge=at(frame,-3.29,.58,.983,'wash');
  box(sponge,0x19c9bc,0,.057,0,1.19,.266,1.021,.125);
  box(sponge,P.cream,0,.159,0,1.21,.127,1.041,.061);
  const duck=s.toy(11,1.06,0,.19,0,sponge);
  shade(sponge,.67,0,.231,0);
  for(const [u,v,r] of [[-.447,.343,.165],[-.35,.528,.105],[.489,.362,.131]]) {
    s.bubble(sponge,r).position.set(u,v,.418);
  }
  return {wells,sponge,duck,map,wood};
}

export function paint(s: Scene):Activity {
  const {wells,sponge,duck,map,wood}=easel(s);
  const pets=doodles(s);
  const ink=map.image.getContext('2d')! as CanvasRenderingContext2D;
  const blank=document.createElement('canvas');
  blank.width=ink.canvas.width; blank.height=ink.canvas.height;
  blank.getContext('2d')!.drawImage(ink.canvas,0,0);
  const clean=ink.createPattern(blank,'no-repeat')!;
  const roll=unroll();
  let painted=!!roll && !roll.washed;
  let colour=roll?.colour;
  let undo:Drawing|undefined=roll?.washed ? roll : roll?.draft;
  if (roll && painted) ink.drawImage(roll.sheet,0,0);
  const rainbow=detail(sponge,'easel-memory',g=>{
    dyes.forEach((color,i)=>{
      const a=(i-2)*.68;
      orb(g,color,.627*sin(a),.671+.724*cos(a),.19,.138);
      orb(g,P.cream,.627*sin(a)-.042,.724+.724*cos(a),.298,.026);
    });
  });
  rainbow.visible=!!undo;
  const home=sponge.position.clone(), picks=[sponge,...wells.map(w=>w.cup)];
  const marks=Array.from({length:7},(_,i)=>{
    const spark=star(s.root,0,0,0,1,i%2?P.cream:P.sun);
    const blossom=at(s.root);
    detail(blossom,'easel-petal'+i,g=>{
      for(let j=0;j<5;j++) {
        const a=j*TAU/5;
        orb(g,[0xff4a83,0xfff4ee,0x9e43fb][i%3],.299*sin(a),.299*cos(a),0,.237,.24,.112);
      }
      orb(g,P.sun,0,0,.122,.245,.245,.109);
    });
    const foam=s.bubble(s.root, .5);
    const trio=[spark,blossom,foam];
    for(const m of trio)m.visible=false;
    return {trio,age:8,active:0,y:0};
  });
  const favourite=dyes.indexOf(favouriteColour(-1));
  let count=0,chosen=max(0,favourite),dipped=favourite>=0,elapsed=0,last=-1,washed=-1;
  function clearPets() {
    pets.clear();
    for(const m of marks)m.trio[m.active].visible=false;
  }
  // Duck also rescues the working drawing if the child opens a print
  // over it. Only one step back, and only until the next brush stroke.
  function rememberPage() {
    const sheet=document.createElement('canvas');
    sheet.width=blank.width; sheet.height=blank.height;
    sheet.getContext('2d')!.drawImage(ink.canvas,0,0);
    undo={sheet,colour,pinned:clip.matched};
  }
  function restorePage(drawing:Drawing) {
    ink.drawImage(drawing.sheet,0,0);
    map.needsUpdate=true;
    colour=drawing.colour;
    clip.matched=!!drawing.pinned;
    painted=true; undo=undefined; rainbow.visible=false;
  }
  const clip=easelPin(s,ink.canvas,!!roll?.pinned,!roll,card=>{
    clearPets();
    if(painted)rememberPage();
    else if(undo?.pinned){restorePage(undo);return;}
    ink.drawImage(card,0,0,blank.width,blank.height);
    painted=true; washed=-1; colour=undefined;
    map.needsUpdate=true;
  });
  picks.push(clip.pin,clip.frame);
  function print(u:number,v:number,fresh=false) {
    const j=v<2.49?0:v<3.6?1:2;
    const m=marks[count++%marks.length];
    m.trio[m.active].visible=false;
    m.active=j; m.age=fresh?0:-1; m.y=floor+height-v;
    const toy=m.trio[j];
    toy.visible=true; toy.position.set(u-width/2,m.y,j===2?.39:.143);
    toy.scale.setScalar(fresh?.373:j===2?.31:.592);
    if(fresh && elapsed-last>.104) {
      audio.bell([889,640,390][j],.078,.31); last=elapsed;
    }
  }
  if(!painted && !undo) {
    for (const [x,y] of [[2.66,1.13],[5.17,.54],[1.08,2.67],[6.81,3.06],[5.38,4.08]]) print(x,y);
  }
  type Brush={color:number; x:number; y:number; painting:boolean; distance:number; stroke?:Stroke};
  const brushes=new Map<number,Brush>();
  let scrubber:number|undefined;
  function draw(p:Touch) {
    const b=brushes.get(p.id);
    if(!b || (!b.painting && (p.y<floor || b.color<0 && hypot(p.dx,p.dy)<.19)))return;
    const x=clamp(p.x+width/2,0,width),y=clamp(floor+height-p.y,0,height);
    const dist=hypot(x-b.x,y-b.y);
    if(b.painting && dist<.018)return;
    clip.matched=false;
    const color=b.color<0?clean:paintColors[b.color];
    const size=(b.color<0?.878:b.painting?.227:.386)*px;
    ink.beginPath();
    if(b.painting) {
      ink.lineCap='round'; ink.lineWidth=size; ink.strokeStyle=color;
      ink.moveTo(b.x*px,b.y*px); ink.lineTo(x*px,y*px); ink.stroke();
    } else {
      ink.fillStyle=color;
      ink.arc(x*px,y*px,size/2,0,TAU); ink.fill();
    }
    if(b.color<0) {
      sponge.position.set(x-width/2,floor+height-y-.17,.687);
      if(!b.painting) {pets.clear(); audio.material('brush',.67);}
    } else {
      (b.stroke??=new Stroke()).add(x-width/2,floor+height-y);
      pets.watch(p);
      painted=true; undo=undefined; rainbow.visible=false;
      if(!b.painting) {
        for(const [u,v,r] of [[.253,.104,.063],[-.169,-.22,.039],[.157,.236,.028]]) {
          ink.beginPath(); ink.arc((x+u)*px,(y+v)*px,px*r,0,TAU); ink.fill();
        }
        ink.fillStyle='#ffffff88';
        ink.beginPath(); ink.ellipse((x-.064)*px,(y-.081)*px,.061*px,.024*px,-.51,0,TAU); ink.fill();
      }
      b.distance+=dist;
      if(!b.painting || b.distance>1.78){ print(x,y,true); b.distance=0; }
    }
    b.painting=true; b.x=x; b.y=y;
    map.needsUpdate=true;
  }
  const wash=(to:number)=>{
    ink.drawImage(blank,0,0,blank.width*to,blank.height,0,0,blank.width*to,blank.height);
    map.needsUpdate=true;
    washed=to>=1?-1:to;
  };
  return {
    targets:()=>picks,
    down(p) {
      if(washed>=0)wash(1);
      if(clip.down(p))return;
      const dip=p.key.startsWith('paint');
      const wipe=p.key==='toy0'||p.key==='wash';
      if(!dip && !wipe && pets.grab(p))return;
      if(dip) {
        chosen=+p.key.slice(-1); dipped=true;
        remember('colour',dyes[chosen]);
        audio.material('water',.59);
      }
      if(wipe) {
        if(scrubber!=null)return;
        scrubber=p.id; s.ctx.sound('duck'); duck.squash();
      }
      const color=wipe?-1:chosen;
      if(color>=0)wells[color].press=1;
      brushes.set(p.id,{color,x:0,y:0,painting:false,distance:0});
      if(!dip && !wipe)draw(p);
      if(!dipped && !wipe)chosen=(chosen+1)%dyes.length;
    },
    move:draw,
    hover:p=>pets.watch(p),
    up(p,cancelled) {
      if(clip.up(p,cancelled,!!brushes.size,painted))return;
      const b=brushes.get(p.id);
      if(!b){pets.release(p,cancelled);return;}
      if(!cancelled && hypot(p.dx,p.dy)>.16)draw(p);
      brushes.delete(p.id);
      if(!cancelled && b.stroke && scrubber==null) {
        colour=dyes[b.color];
        pets.hatch(b.stroke,colour);
        s.ctx.invite?.(48);
      }
      if(scrubber===p.id)scrubber=undefined;
      if(!cancelled && b.color<0 && !b.painting && !brushes.size && hypot(p.dx,p.dy)<.37) {
        clearPets();
        if(undo) {
          restorePage(undo);
          audio.chime('boing');
          return;
        }
        if(painted) {
          rememberPage();
          painted=false;
        }
        washed=0; dipped=false; audio.material('brush',.96);
      }
    },
    tick(t,dt) {
      const still=reducedMotion();
      elapsed+=dt;
      clip.tick(t,dt,still,painted);
      pets.tick(t,dt,still);
      if(washed>=0) {
        const prev=washed;
        wash(still?1:min(1,washed+dt*1.29));
        if(washed>=0){
          sponge.position.set((washed-.5)*7.64,2.87+.91*sin(washed*TAU),.69);
          if(Math.floor(prev*8)!==Math.floor(washed*8))print(width*washed,3.62+sin(washed*17)**2*.67,true);
        }
      }
      if(washed<0 && scrubber==null) {
        sponge.position.lerp(home,still?1:1-Math.exp(-dt*16));
      }
      rainbow.visible=!!undo && washed<0;
      if(rainbow.visible && !still)rainbow.position.y=.044*sin(t*5.8);
      duck.root.rotation.y=.25+.18*sin(t*1.85);
      wells.forEach(({cup,rim,press},i)=>{
        wells[i].press=max(0,press-dt*2.91);
        const selected=dipped && chosen===i;
        rim.visible=selected;
        cup.position.y=.781+(selected?.157:0)+(still?0:press*.174*sin(press*TAU));
        cup.scale.setScalar(1+(selected?.055:0)-(still?0:press*.172));
      });
      marks.forEach((m,i)=>{
        const toy=m.trio[m.active];
        if(!toy.visible || m.age<0)return;
        m.age+=dt;
        if(m.age>1.47){toy.visible=false;return;}
        const k=still?1:min(ease.back(min(m.age*4.5,1)),(1.47-m.age)*2.4);
        toy.scale.setScalar((m.active===2?.328:.565)*k);
        toy.rotation.z=.32*sin(t*3+i);
        if(!still)toy.position.y=m.y+m.age*(m.active===2?1.43:.33);
      });
    },
    hint:()=>painted && !clip.matched && Math.floor(elapsed/5)%5===3 ? clip.hint():pets.hint(elapsed),
    dispose(){
      // Release the erase pattern and its pristine backing sheet.
      ink.strokeStyle=ink.fillStyle='#000';
      if(painted)putAway({sheet:ink.canvas,colour,pinned:clip.matched,washed:false,draft:undo});
      else if(undo)putAway({...undo,washed:true});
      clip.dispose();
      map.dispose();wood.map?.dispose();
    },
  };
}
