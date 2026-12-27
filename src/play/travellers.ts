/* Playroom visitors occupy the air just in front of the stage. Their
 * coordinates are on the same plane as a finger, even after a rotation. */
import * as T from 'three';
import { audio } from '../core/audio';
import { rocking } from '../core/rock';
import { cast, cord, joint, oval, sides } from '../world/craft';
import { P, confetti, geo, part, plastic, reducedMotion } from '../world/kit';
import { makeToy } from '../world/toys';
import { favouriteColour, finishedWings, recall, remember } from './memory';
import type { Touch } from './types';

const {sin,cos,PI} = Math;
const clamp = T.MathUtils.clamp;
const mix = T.MathUtils.lerp;
function ease(x:number) {
  const k=clamp(x,0,1);
  return k*k*(3-2*k);
}

function paintedLady() {
  const root = new T.Group();
  root.name='bead-butterfly';
  const [top,tail]=finishedWings() ?? [favouriteColour(0xff4276),0xffb718];
  const ink=0x48215b;
  const wing=cast('wing:'+top+':'+tail,g=>{
    // Quilted drop-shaped panels in a dark stitched binding. The lower
    // lobe folds under its neighbour at the hinge.
    for (const [x,y,w,h,a,c] of [[.265,-.134,.225,.175,-.65,tail],[.3,.166,.331,.203,.71,top]]) {
      const lobe=joint(g,x,y,y*.12);
      lobe.rotation.z=a;
      lobe.add(oval(ink,0,0,0,w,h,.056),oval(c,-.025,.004,.033,w*.77,h*.79,.056),
        oval(0xfff4cf,w*.63,.015,.067,.044,.039,.018,10),
        oval(P.white,w*.33,h*.56,.073,.025,.022,.012,10),
        oval(0xffcd7a,-w*.47,0,.081,w*.26,.024,.013,10));
    }
  });
  const wings = sides.map(s=>{
    const hinge=joint(root,s*.013,0,0);
    const side=wing.clone(); side.scale.x=s;
    hinge.add(side);
    return hinge;
  });
  root.add(cast('butterfly-button',g=>{
    g.add(oval(ink,0,-.045,.084,.074,.197,.068),oval(0xffbf32,0,.108,.105,.118,.103,.101));
    for(const s of sides) {
      g.add(cord(ink,.013,[[s*.025,.163,.102],[s*.077,.263,.103],[s*.156,.294,.097]],7),
        oval(0xff6758,s*.156,.294,.097,.031),oval(ink,s*.052,.128,.196,.018,.027,.012,10));
    }
  }));
  return {root, step(time:number,rest:number) {
    const flap=(1+sin(time*26))*.5;
    for (let i=0;i<2;i++) wings[i].rotation.y=-sides[i]*(.15+mix(flap*1.04,.18+.16*sin(time*5),rest));
  }};
}

function bubbleDuck() {
  const root=new T.Group();
  root.name='travelling-duck';
  const duck=makeToy(11);
  duck.root.scale.setScalar(.89);
  duck.root.position.set(0,-.44,.014);
  root.add(duck.root);
  const soap=joint(root);
  // No transmission pass. An almost clear shell and moulded crescents
  // catch the same sky light as the rest of the toy.
  const film=new T.MeshBasicMaterial({color:0x91f6ff,opacity:.105,transparent:true,depthWrite:false});
  const edge=favouriteColour(0xff87dd);
  soap.add(part(geo.ball(24),film,0,0,0,.648),
    cast('bubble-scallop:'+edge,g=>{
      g.add(part(geo.ring(.645,.031,40),plastic(0xc5ffff)),
        oval(0xffffff,-.423,.365,.344,.059,.138,.031,14).rotateZ(-.76),
        oval(P.white,-.515,.175,.363,.034));
      for(const s of sides) {
        const line:[number,number,number][]=[];
        for(let i=0;i<=10;i++) {
          const a=s*1.4-.55+i*.113;
          line.push([.587*cos(a),.587*sin(a),.271]);
        }
        g.add(cord(s<0?edge:P.white,.022,line,10));
      }
    }));
  return {root, step(time:number,freed:number,dt:number,side:number) {
    duck.tick(time,dt);
    soap.visible=freed<=0;
    duck.root.rotation.y=side*.53+.28*sin(time*3);
    duck.root.rotation.z=.068*sin(time*7);
  }, flap:()=>duck.squash(.79), dispose:()=>duck.dispose()};
}

type Friend = 'duck'|'wings';
/** One guest at a time. No timers or global event handlers. Keep the
 * next visitor with the playroom, not with any discarded stage. */
export function travellingFriends() {
  let invited: Friend | undefined=recall('traveller')===true?'duck':undefined;
  let last: Friend|undefined;
  let count=0;
  return (id:number, group:T.Group, camera:T.PerspectiveCamera) => {
    // Keep the drawing surface, precision music keys, puppet recording
    // and the dark bedtime sky clear. Don't double the sneeze butterfly.
    if (id>=48 || [3,6,8,11,14,20,27,28,30,33,36,38,46].includes(id)) return;
    const layer=new T.Group();
    group.add(layer);
    const pos=new T.Vector3(), perch=new T.Vector2(), start=new T.Vector2(), target=new T.Vector2();
    let wing:ReturnType<typeof paintedLady>|undefined, bath:ReturnType<typeof bubbleDuck>|undefined;
    let friend:Friend|undefined, body:T.Group|undefined;
    let flight=0, since=0, rest=0, escape=0, slide=0, side=1;
    let timer=invited ? 1.3 : 6.8 + (id%4)*.97;
    let held:number|undefined, lastX=0, lastY=0, vx=0, vy=0;
    let landing=false;
    let width=0,height=0,top=0,rail=0;
    let moving=false, active=true;
    function bounds() {
      // Map the free sky strip through the actual fitted camera. Portrait
      // layouts have spare sky, short landscape ones have more room at the sides.
      if (width===innerWidth && height===innerHeight) return;
      width=innerWidth; height=innerHeight;
      pos.set(.71,.54,.5).unproject(camera).sub(camera.position);
      pos.multiplyScalar(-camera.position.z/pos.z).add(camera.position);
      rail=clamp(pos.x,2.42,4.67);
      top=clamp(pos.y,3.81,6.07);
    }
    function place(x:number,y:number) {
      if (!body) return;
      // Work in exactly the same z=0 projection as Touch. Bring the
      // visitor towards the camera without pulling it away from a finger.
      const f=1-2.62/camera.position.z;
      body.position.set(x*f, mix(camera.position.y,y,f),2.62);
      pos.set(x,y,0);
      const r=f*(friend==='duck'?1:1.23);
      const spring=held==null?1:1-.13*sin(Math.min(PI/2,slide*13));
      body.scale.set(r/Math.sqrt(spring),r*spring,r);
    }
    function visit(which:Friend) {
      bounds();
      if (which==='duck') bath ??= bubbleDuck();
      else wing ??= paintedLady();
      friend=last=which;
      body=which==='duck'?bath!.root:wing!.root;
      if (!body.parent) {
        body.traverse(n=>{n.castShadow=n.receiveShadow=false;});
        layer.add(body);
      }
      side=++count%2 ? 1 : -1;
      body.visible=true;
      flight=escape=slide=rest=vx=vy=0;
      landing=false;
      place(side*(rail+3),top);
      if (invited) {
        if (invited==='duck') remember('traveller',false);
        invited=undefined;
      }
    }
    function lift() {
      if (escape || !body || !friend) return;
      start.set(pos.x,pos.y);
      if (Math.abs(vx)>3.4) side=-Math.sign(vx);
      escape=.001;
      invited=friend;
      confetti(group,body.position.clone(),{n:9,stars:true,power:2.15});
      if (friend==='duck') {
        bath?.flap();
        audio.material('rubber',.9);
        remember('traveller',true);
      } else audio.material('paper',.85);
    }
    const shake=rocking(1.22,()=>{
      if (id<=8 || reducedMotion()) return;
      if (!body) visit(last==='duck'?'wings':'duck');
      else if (held==null) lift();
      audio.material('rattle',.8);
      confetti(group,new T.Vector3(clamp(lastX,-2.9,2.9),clamp(lastY,1,3.5),1.72),{n:16,stars:true,power:3.35});
    });
    return {
      position: () => body?.visible ? pos : undefined,
      arriving: () => body?.visible && flight<2,
      tick(dt:number,demo:boolean,guideDue:boolean) {
        if (!active || reducedMotion()) {
          if (body) body.visible=false;
          return;
        }
        since+=dt;
        if (!body) {
          timer-=dt;
          // Duck invited from home gets the first turn. Spontaneous
          // visits wait for a gap between demonstrations.
          if (timer>0 || moving || demo || (!invited && guideDue)) return;
          visit(invited ?? (last==='duck'||!last?'wings':'duck'));
        }
        bounds();
        const b=body!;
        b.visible=true;
        const isDuck=friend==='duck';
        flight+=dt;
        let x=pos.x,y=pos.y;
        if (held!=null) {
          slide+=dt;
          const dx=(target.x-x)*(1-Math.exp(-dt*26)),dy=(target.y-y)*(1-Math.exp(-dt*26));
          x+=dx;y+=dy;
          const blend=1-Math.exp(-dt*17);
          vx=mix(vx,clamp(dx/Math.max(dt,.001),-18,18),blend);
          vy=mix(vy,clamp(dy/Math.max(dt,.001),-12,12),blend);
        } else if (escape) {
          escape+=dt;
          const u=clamp(escape/1.25,0,1);
          const coast=.19*(1-Math.exp(-6*u));
          x=start.x+vx*coast+side*(.55*sin(u*PI)-u*u*(rail+8));
          y=start.y+vy*coast+sin(PI*u)*1.64+u*u*4;
          if (u===1) {
            b.visible=false; body=undefined; friend=undefined;
            timer=23; return;
          }
        } else {
          const perched=landing && !isDuck && since<5;
          rest=mix(rest,perched?1:0,1-Math.exp(-dt*3.6));
          const enter=ease(flight/1.57);
          const cruise=ease((flight-2.6)/4.8);
          const leave=ease((flight-8.8)/1.8);
          const arc=sin(PI*enter);
          const skyX=side*(rail*(1-2*cruise)+3.1*(1-enter)-6*leave+.24*sin(flight*2.3));
          const skyY=top+.52*arc+.21*sin(flight*3.2)+.35*sin(PI*cruise)-.64*leave;
          x=mix(skyX,perch.x,rest);
          y=mix(skyY,perch.y+.25+.032*sin(flight*5),rest);
          if (flight>=10.6 && rest<.04) {
            b.visible=false;body=undefined;friend=undefined;timer=19;return;
          }
        }
        place(x,y);
        const t=flight;
        b.rotation.z=isDuck?.082*sin(t*3.1):.24*sin(t*3.8)*(1-rest)+.11*side;
        b.rotation.x=isDuck?0:-.15+.29*rest;
        if (isDuck) bath!.step(t,escape,dt,-side);
        else wing!.step(t,rest);
      },
      down(p:Touch) {
        if (reducedMotion() || !active) return false;
        if (p.count===1) {
          shake.reset(); lastX=p.x;lastY=p.y; moving=true;
          if (body?.visible && !escape && Math.hypot(p.x-pos.x,p.y-pos.y)<.81) {
            // A visitor may sit on a lever. The lever always wins.
            if (p.key) { lift();return false; }
            held=p.id;
            target.set(p.x,p.y);
            slide=0;
            audio.material(friend==='duck'?'water':'brush',.79);
            return true;
          }
        }
        return false;
      },
      move(p:Touch) {
        if (held===p.id) target.set(p.x,p.y+.18);
        else if (p.count===1 && held==null && moving) {
          shake.push(p.x-lastX);
          lastX=p.x;lastY=p.y;
        }
      },
      up(p:Touch,cancelled:boolean) {
        if (p.count===1) moving=false;
        if (held===p.id) {
          held=undefined;
          if (!cancelled) lift();
          else { vx=vy=0; }
        } else if (!cancelled && body && friend==='wings' && p.key && !escape && flight<7.5) {
          landing=true;
          since=0;
          perch.set(clamp(p.x,-rail,rail),clamp(p.y+.37,.64,top-.5));
        }
      },
      cancel() { held=undefined;moving=false;vx=vy=0;shake.reset(); },
      dispose() { active=false; bath?.dispose(); },
    };
  };
}
