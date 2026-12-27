/* A stroke can stand up off the page. The ink stays on the original sheet
 * for the puppet theatre and Duck's undo. No pixel reads or saved gestures. */
import * as T from 'three';
import { audio } from '../core/audio';
import { P, blob, confetti, ease, geo, part, plastic } from '../world/kit';
import { clamp, group, mix, Scene, TAU } from './land-kit';
import type { Hint, Point, Touch } from './types';

const {abs, cos, exp, hypot, max, min, sin} = Math;
const unit = (x:number) => clamp(x,0,1);
const pulse = (x:number) => sin(unit(x)*Math.PI);
const ink = 0x301939;
const cream = 0xfff9d9;
const limit = 3;

/** Only retain a loose centreline. The paper still gets every brush sample.
 * Decimate long strokes in place so a very busy hand never grows the buffer. */
export class Stroke {
  readonly samples: Point[] = [];
  add(x:number,y:number) {
    const a = this.samples;
    const p = a[a.length-1];
    if (p && hypot(p.x-x,p.y-y)<.074) return;
    if (a.length===128) {
      for(let i=1;i<64;i++) a[i]=a[i*2];
      a.length=64;
    }
    a.push({x,y});
  }
}

type Kind = 'puff'|'worm'|'loop';
function shape(a: Point[]) {
  const start=a[0], end=a[a.length-1];
  let left=start.x,right=left,top=start.y,bottom=top,area=0,length=0;
  const distances = [0];
  for(let i=1;i<a.length;i++) {
    const {x,y}=a[i], p=a[i-1];
    left=min(left,x);right=max(right,x);bottom=min(bottom,y);top=max(top,y);
    area+=(p.x-start.x)*(y-start.y)-(p.y-start.y)*(x-start.x);
    length+=hypot(p.x-x,p.y-y);
    distances.push(length);
  }
  const w=right-left, h=top-bottom, span=hypot(w,h);
  const gap=hypot(end.x-start.x,end.y-start.y);
  const kind: Kind = span<.48 ? 'puff' :
    gap<span*.41 && abs(area)>.55*w*h && min(w,h)>span*.22 && length<4.7*span ? 'loop' : 'worm';
  const x=kind==='worm'?end.x:(left+right)/2;
  const y=kind==='worm'?end.y:(top+bottom)/2;
  const path:Point[]=[];
  let scale=1;
  if(kind!=='puff') {
    if(kind==='loop' && gap>.01) {
      a.push(start); length+=gap; distances.push(length);
    }
    // Sample by arc length, so a line drawn with a fast flick has the
    // same round joints as one drawn by slowly dragging a finger.
    // A long back-and-forth scribble can have dozens of turns. Lift
    // its last few bends so the tail stays long enough to wiggle.
    const arc=kind==='worm' && length>9 ? 6 : length;
    const count=kind==='loop'?20:clamp(Math.ceil(arc/.25),4,24);
    let j=1, extent=0;
    for(let i=0;i<count;i++) {
      const at=length-arc+arc*i/count;
      while(j<distances.length-1 && distances[j]<at)j++;
      const u=unit((at-distances[j-1])/max(.001,distances[j]-distances[j-1]));
      const dx=mix(a[j-1].x,a[j].x,u)-x,dy=mix(a[j-1].y,a[j].y,u)-y;
      path.push({x:dx,y:dy});
      extent=max(extent,hypot(dx,dy));
    }
    scale=kind==='loop'?1.12/max(w,h):min(1,3.14/max(.01,extent),6/arc);
  }
  return {kind,x,y,path,scale};
}

/** Each animal is a little jointed marzipan sculpture. All the eyes,
 * shoes, hand-shaped body and highlights share one moving batch. */
function puppet(s: Scene) {
  const root=group(s.root);
  root.visible=false;
  const beads = s.batch(64,geo.ball(15),plastic(0xffffff),root);
  const smile=part(geo.smile(),plastic(ink),0,-.101,.326,.101,.079,.112).rotateZ(Math.PI);
  smile.castShadow=false;
  root.add(smile);
  const shadow=blob(.82);
  shadow.rotation.x=0;
  s.root.add(shadow);
  shadow.visible=false;
  const stamp=new T.Object3D(), tint=new T.Color(), swatches:number[]=[];
  let n=0, changed=false;
  function bead(c:number,x:number,y:number,z:number,w:number,h=w,d=w,angle=0) {
    stamp.position.set(x,y,z); stamp.scale.set(w,h,d);
    stamp.rotation.z=angle; stamp.updateMatrix();
    beads.setMatrixAt(n,stamp.matrix);
    if(swatches[n]!==c) {
      beads.setColorAt(n,tint.setHex(c)); swatches[n]=c; changed=true;
    }
    n++;
  }
  function render(a:ReturnType<typeof shape>,color:number,light:number,t:number,k:number,
    gaze:Point,step:number,sneeze:number,held:boolean) {
    n=0;
    const open = 1-.93*max(pulse((t%3.45-2.77)/.159),pulse((sneeze-.29)/.28));
    const caught = pulse((sneeze-.11)/.56);
    const {kind,path}=a;
    const puff=kind==='puff', loop=kind==='loop';
    // Offset the first layer against the head's squash so the coloured
    // beads rise directly out of the line, then pull into a smaller pet.
    const sx=max(.01,root.scale.x),sy=max(.01,root.scale.y);
    const fromX=(1-k)/sx, fromY=(1-k)/sy;
    if (puff) {
      // Soft scallops puff up one by one around a single dot.
      for(let i=0;i<10;i++) {
        const p=TAU*i/10;
        const r=.172+.026*sin(p*3+t*5);
        bead(i%2?light:color,.441*cos(p),.385*sin(p),-.046,r,r,.154);
      }
      for(let d=-1;d<=1;d+=2) {
        const lean=.41*d+.127*sin(t*4);
        bead(d===1?color:light,d*.105,.497,-.035,.083,.198,.083,-lean);
        const wing=-d*(.41+.37*sin(t*14));
        bead(cream,d*.531,-.025,.104,.172,.092,.098,-wing);
        bead(cream,d*.528,-.118,.104,.129,.08,.079,-wing);
      }
    } else if(loop) {
      // Follow the actual outline, even when the child drew a lopsided loop.
      for(let i=0;i<path.length;i++) {
        const p=path[i], d=Math.atan2(p.y,p.x);
        const x=p.x*fromX+k*(p.x*a.scale*.85+.115*cos(d));
        const y=p.y*fromY+k*(p.y*a.scale*.85+.115*sin(d));
        bead(i%2?color:light,x,y,-.066,.114*fromX+.144*k,.114*fromY+.144*k,.136);
        if(i%4===0)bead(cream,x,y,.049,.048,.048,.031);
      }
      for(let d=-1;d<=1;d+=2) {
        const boot=d*step;
        bead(ink,d*.236,-.607,-.06,.058,.208,.056,-boot*.4);
        const x=d*(.267+.097*boot), y=-.774+.209*max(0,boot), angle=d*.1-step*.3;
        bead(cream,x,y-.043,.062,.197,.093,.142,angle);
        bead(0xff3743,x,y+.023,.062,.191,.111,.145,angle);
        bead(P.white,x-.046,y+.074,.188,.038,.019,.023,-.33);
      }
    } else {
      // A travelling compression wave runs from the head to the tail.
      // At birth the spine lies exactly over the stroke on the paper.
      for(let i=0;i<path.length;i++){
        const p=path[i], u=i/path.length;
        const phase=t*7-u*9;
        const r=(.174+.058*u)*(1+.059*sin(phase));
        const dx=p.x*a.scale+.053*(1-u)*sin(phase);
        const dy=p.y*a.scale+.125*(1-u)*cos(phase);
        // Curl the tail back when the head is towed to a page edge.
        const wx=root.position.x+dx, wy=root.position.y+dy;
        const wrapX=clamp(wx,-3.46,3.46)-wx, wrapY=clamp(wy,1.54,5.14)-wy;
        const x=p.x*fromX+k*(dx+1.67*wrapX);
        const y=p.y*fromY+k*(dy+1.67*wrapY);
        const z=-.109+.041*u;
        bead(i%2?color:light,x,y,z,.129*fromX+r*k,.129*fromY+r*k,r*.88);
        if(i%3===1)bead(cream,x-.019,y+.055,z+r*.794,.05,.036,.026);
      }
      for(let d=-1;d<=1;d+=2) {
        const lean=d*.37+.084*sin(t*6);
        bead(ink,d*.215,.426,-.035,.027,.18,.028,-lean);
        bead(P.sun,d*.215+.157*sin(lean),.426+.16*cos(lean),-.035,.088);
      }
    }
    const base=loop?cream:color;
    bead(base,0,0,0,.493,.445,.311);
    if(!loop) {
      bead(0xfff8dc,-.194,.318,.168,.078,.031,.022,.448);
      bead(0xfff8dc,-.078,.351,.18,.025);
    }
    const irisX=gaze.x*.044, irisY=gaze.y*.039;
    for(let d=-1;d<=1;d+=2) {
      const x=d*.177;
      if(open>.48) {
        bead(P.white,x,.078,.273,.135,.155*open,.086);
        bead(ink,x+irisX,.073+irisY,.342,.094,.112*open,.05);
        bead(P.white,x-.031+irisX,.11+irisY,.388,.029,.031,.015);
        bead(0xa6d8ff,x+.035+irisX,.033+irisY,.39,.015);
      } else {
        bead(ink,x-.044,.066,.303,.072,.022,.024,.49);
        bead(ink,x+.044,.066,.303,.072,.022,.024,-.49);
      }
      bead(loop?0xff7e84:0xff92a2,d*.312,-.101,.237,.082,.05,.037);
    }
    smile.visible=!held && caught<.22;
    if(!smile.visible) {
      const o=held?.09:.054;
      bead(ink,0,-.146,.301,o,.068+.016*caught,.016);
      bead(0xff6788,0,-.178,.316,o*.68,.029,.008);
    }
    beads.count=n;
    beads.instanceMatrix.needsUpdate=true;
    if(changed) {
      beads.instanceColor!.needsUpdate=true;
      changed=false;
    }
    const {x,y}=root.position;
    shadow.position.set(x+.03,y-(loop?.72:.33),.025);
    shadow.scale.set(1.68*root.scale.x,.498*root.scale.y,1);
  }
  return {root,render,show(value:boolean) {root.visible=shadow.visible=value;}};
}

export function doodles(s:Scene) {
  type Pet = ReturnType<typeof puppet> & {
    body:ReturnType<typeof shape>; color:number; light:number;
    age:number; since:number; time:number; sneeze:number; guide:number;
    x:number; y:number; home:Point; eye:Point; grip?:Touch;
  };
  const pets:Pet[]=[];
  const focus={x:0,y:3};
  let wonder=0, turn=0, quiet=0;
  const parked=(p:Pet)=>{p.show(false);p.grip=undefined;};
  function hatch(stroke:Stroke,color:number) {
    if(!stroke.samples.length)return;
    const body=shape(stroke.samples);
    let pet=pets.find(p=>!p.root.visible);
    if (!pet && pets.length<limit) {
      pet={...puppet(s),body,color,light:0,age:0,since:0,time:0,sneeze:0,guide:0,
        x:0,y:0,home:{x:0,y:0},eye:{x:0,y:0}};
      pets.push(pet);
    } else {
      if(!pet)for(const p of pets)if(!p.grip && (!pet||p.age>pet.age))pet=p;
      if(!pet)return;
      pet.body=body;
    }
    const {kind,x,y}=pet.body;
    pet.x=x;pet.y=y;pet.home={x:clamp(x,-3.04,3.04),y:clamp(y,2.32,4.65)};
    pet.time=++turn*.82;
    pet.color=color;
    pet.light=new T.Color(color).lerp(new T.Color(0xffef8b),.176).getHex();
    pet.eye.x=pet.eye.y=pet.age=pet.since=pet.guide=0;
    pet.sneeze=10;
    pet.root.name='doodle-'+kind;
    pet.show(true);
    if(quiet<=0) {audio.material(kind==='worm'?'brush':kind==='loop'?'wood':'water',.59);quiet=.14;}
  }
  function grab(p:Touch) {
    let pet:Pet|undefined, distance=.728;
    for(const a of pets) {
      if(!a.root.visible || a.age<.28 || a.grip)continue;
      const dist=hypot(a.root.position.x-p.x,a.root.position.y-p.y);
      if(dist<distance){distance=dist;pet=a;}
    }
    if(!pet)return false;
    pet.grip=p;
    pet.since=pet.guide=0;
    audio.material('plush',.8);
    return true;
  }
  function release(p:Touch, cancelled:boolean) {
    const pet=pets.find(a=>a.grip?.id===p.id);
    if(!pet)return;
    pet.grip=undefined;
    if(cancelled)return;
    if(hypot(p.dx,p.dy)<.35) {
      pet.sneeze=0;
      if(quiet<=0){s.ctx.sound('sneeze');quiet=.56;}
    } else {
      pet.home.x=pet.x; pet.home.y=pet.y;
      audio.material('rubber',.63);
    }
  }
  function tick(t:number,dt:number,still:boolean) {
    wonder=max(0,wonder-dt); quiet=max(0,quiet-dt);
    for(const a of pets){
      if(!a.root.visible) continue;
      a.age+=dt; a.time+=dt; a.guide=max(0,a.guide-dt);
      if(!a.grip)a.since+=dt;
      if(a.since>=15){parked(a);continue;}
      const {kind,x,y}=a.body;
      const closing=still?0:unit(a.since-14);
      const grow=still?1:unit(a.age/.76);
      const k=ease.inOut(grow);
      const gaze=a.grip??focus;
      const watch=!!a.grip || wonder>0;
      const follow=watch&&!a.grip&&!still&&a.age>.65&&a.guide<=0;
      let tx=a.home.x,ty=a.home.y;
      if(a.grip) {tx=gaze.x;ty=gaze.y+.16;}
      else if(follow) {
        const d=max(1,hypot(tx-gaze.x,ty-gaze.y));
        const lean=min(.81,max(0,1-1.01/d));
        tx=mix(tx,gaze.x,lean);ty=mix(ty,gaze.y,lean);
      } else if(!still && a.guide<=0) {
        tx+=(kind==='loop'?.73:.42)*sin(a.time*1.54)*k;
        ty+=.122*sin(a.time*2.27)*k;
      }
      if(!still && !a.grip && a.guide<=0)for(const b of pets){
        if(a===b||!b.root.visible)continue;
        const dx=tx-b.x,dy=ty-b.y,r=max(.01,hypot(dx,dy));
        if(r<1.58) {
          tx+=dx/r*(1.58-r)*.8;
          ty+=dy/r*(1.58-r)*.8;
        }
      }
      const speed=still?1:1-exp(-dt*(a.grip?33:follow?6:5));
      const old=a.x;
      a.x=mix(a.x,clamp(tx,-3.05,3.05),speed);
      a.y=mix(a.y,clamp(ty,kind==='loop'?2.27:1.96,4.72),speed);
      const walk=still?0:unit(abs(a.x-old)/max(.001,dt)+.23);
      const beat=still?0:sin(a.time*12);
      const hop=kind==='puff'&&!still?pulse((a.time%1.88)/.69):0;
      const lift=kind==='loop'?.125*abs(beat)*walk:.055*beat+.456*hop;
      const pop=still?0:pulse(grow)*.264;
      // Give a lone doodle a chance to demonstrate the sneeze. Keep
      // spontaneous reactions quiet and away from active brushes.
      if(!a.grip && !watch && a.since>=8.55 && a.since-dt<8.55 && !still &&
          pets.every(b=>a===b||!b.root.visible))a.sneeze=0;
      // With less motion, a pat still gets a closed-eye expression.
      const sneeze=still ? (a.sneeze<.48?.42:10) : a.sneeze;
      const sniff=still?0:pulse(sneeze/.31), sneezePop=still?0:pulse((sneeze-.31)/.29);
      if(!still && sneeze<.32 && sneeze+dt>=.32) {
        confetti(s.root,a.root.position.clone(),{n:9,stars:true,power:1.6,colors:[a.color,a.light,P.sun]});
      }
      a.sneeze+=dt;
      a.eye.x=mix(a.eye.x,watch?clamp((gaze.x-a.x)*.74,-1,1):0,speed);
      a.eye.y=mix(a.eye.y,watch?clamp((gaze.y-a.y)*.74,-1,1):0,speed);
      const squash=.234*sniff-.216*sneezePop+.08*walk*beat-.09*hop;
      const size=still?1:max(.023,ease.back(unit(a.age/.37)))*(1-closing);
      a.root.position.set(mix(x,a.x,k),mix(y,a.y,k)+k*(pop+lift+.12*sniff),.18+.204*k);
      a.root.rotation.z=.12*beat*walk*k;
      a.root.scale.set(size*(1+squash),size*(1-squash),size);
      a.render(a.body,a.color,a.light,still?0:t+a.time*.34,k,a.eye,beat*walk,sneeze,!!a.grip);
    }
  }
  function hint(t:number):Hint[] {
    const a=pets.find(p=>p.root.visible && !p.grip && p.age>.3 && p.since<8);
    if(a) {
      a.guide=3.2;
      a.home.x=a.x;a.home.y=a.y;
      return [{x:a.x,y:a.y,z:.65},{x:a.x+(a.x>0?-1.7:1.7),y:3.46}];
    }
    // Every type has a wordless demonstration. Stop the loop just
    // before it closes so the endpoint never covers the fingertip.
    switch(Math.floor(t/5)%3) {
      case 0:return Array.from({length:19},(_,i)=>{
        const a=2.12-i*.306;
        return {x:1.43*cos(a),y:3.34+1.34*sin(a)};
      });
      case 1:return [{x:-1.84,y:3.78}];
      default:return Array.from({length:17},(_,i)=>({x:-2.73+i*.346,y:3.04+.63*sin(i*.75)}));
    }
  }
  return {
    hatch,tick,grab,release,hint,
    watch(p:Point){focus.x=p.x;focus.y=p.y;wonder=.74;},
    clear(){for(const a of pets)parked(a);},
  };
}
