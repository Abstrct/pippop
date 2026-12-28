import * as T from 'three';
import { audio } from '../core/audio';
import { block, cast, sides } from '../world/craft';
import { small } from '../world/small';
import { world } from '../world/world';
import { P, confetti, geo, part, plastic, reducedMotion, sharedGeometry } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, mark, plate, shade, star, studs, cord, handle } from './land-kit';
import type { Activity, Touch } from './types';

export function wind(s: Scene): Activity {
  const { root, ctx } = s;
  const box = group(root, 0, 0, .2, 'key');
  box.add(cast('wind-case',g=>{
    g.add(block(0xe33354,0,.95,0,4.6,1.86,1.6,.3),
      block(0xff475b,0,.964,.78,4.29,1.168,.19,.094),
      part(geo.cyl(.58,.58,.154),plastic(P.ink),0,.967,.918).rotateX(Math.PI/2),
      part(geo.ring(.477,.066),plastic(P.cream),0,.967,1.003),
      part(geo.ring(.367,.047),plastic(P.sun),0,.967,1.027));
    for(const y of [.2,1.77])g.add(block(0x2169db,0,y,0,4.77,.29,1.76,.14));
    for(let i=-2;i<=2;i++)g.add(bead(0x1548ae,i*.79,1.816,.89,.234,.234,.086));
    for(const d of sides)g.add(
      block(P.ink,d*1.81,.086,0,.394,.171,1.34,.085),
      bead(P.sun,1.87*d,.96,.861,.213,.226,.071),star(d*1.875,.97,.898,.327,P.white));
  }));
  const lights=Array.from({length:5},(_,i)=>star((i-2)*.79,1.816,1,.34));
  for(const [i,light] of lights.entries())light.name='wind-star'+i;
  box.add(...lights);
  const springs=sides.map(d=>{
    const spring=group(box,d*.71,1.85,-.286);
    const axis=at(d*1.71,1.72,-.611);
    const normal=axis.clone().cross(at(0,0,1)).normalize();
    const side=axis.clone().cross(normal).normalize();
    cord(spring,0xf69712,.038,Array.from({length:61},(_,i)=>{
      const f=i/60,a=f*TAU*6;
      const r=.128*Math.min(1,f*6,(1-f)*6);
      return axis.clone().multiplyScalar(f).addScaledVector(normal,r*Math.cos(a)).addScaledVector(side,r*Math.sin(a));
    }),78);
    spring.add(plate(P.sun,.144,.16,.079));
    studs(s,box,P.cream,12,i=>[d*(.736+(i%6)*.217),i<6 ? .546 : 1.382,.881,.054,.042,.031]);
    return spring;
  });
  shade(root,2.96,0,.02,0).scale.y=3;
  shade(box,1.39,0,1.927,0);
  const gold = plastic(0xffaf00, { rough: .19 });
  const key = group(box, 0, .976, 1.394, 'key');
  const shape=sharedGeometry('wind-bow',()=>{
    const bow=new T.Shape();
    bow.moveTo(0,.246);
    bow.bezierCurveTo(-.345,.277,-.45,.54,-.748,.54);
    bow.bezierCurveTo(-1.516,.54,-1.516,-.54,-.748,-.54);
    bow.bezierCurveTo(-.45,-.54,-.345,-.246,0,-.246);
    bow.bezierCurveTo(.345,-.246,.45,-.54,.748,-.54);
    bow.bezierCurveTo(1.516,-.54,1.516,.54,.748,.54);
    bow.bezierCurveTo(.45,.54,.345,.277,0,.246);
    for (const d of [-1,1]) {
      const hole=new T.Path(); hole.absarc(.748*d,0,.354,0,TAU,true);
      bow.holes.push(hole);
    }
    return new T.ExtrudeGeometry(bow,{depth:.128,bevelThickness:.057,bevelSize:.043,bevelSegments:3});
  });
  key.add(part(shape,gold,0,0,-.077),
    part(geo.cyl(.221,.221,.41),gold,0,0,-.222).rotateX(Math.PI/2),
    part(geo.cyl(.196,.196,.13,8),plastic(P.peach),0,0,.154).rotateX(Math.PI/2),
    bead(P.sun,0,0,.214,.131,.131,.044));
  key.name='wind-key';
  // An asymmetric knob makes a full turn readable even at a glance.
  key.add(bead(P.cream,.748,0,.027,.33,.33,.097),bead(0xf8335e,.748,0,.14,.279,.279,.219),
    star(.748,0,.36,.25,P.white));
  const bear = s.toy(1, 1.84, 0, 1.93, 0);
  const friends = [s.toy(2,1.5,-3.14,0,0), s.toy(11,1.93,3.04,0,.34), s.toy(5,1.52,-2,3.2,-.65), s.toy(6,1.27,2,3.1,-.76)];
  for(const toy of friends)toy.body.traverse(o=>{
    if(o instanceof T.Mesh)o.geometry=small(o.geometry);
  });
  const rig=bear.bear!, hat=rig.crown, rest=hat.position.clone();
  hat.name='wind-crown';
  const chest=group(bear.root,0,.78,.14,'toy0');
  chest.name='wind-hug';
  handle(chest,0,0,0,.61,.795,.52);
  const seat=group(root,0,1.946);
  seat.add(plate(0x1561be,.91,.103,0),plate(P.sun,.83,.055,.052));
  const coil=group(root,0,1.916);
  cord(coil,0xf89811,.077,Array.from({length:81},(_,i)=>{
    const a=i/80*TAU*3;
    return at(.593*Math.cos(a),i/80,.593*Math.sin(a));
  }),86);

  const dim=plastic(0xa5defb), filling=plastic(P.white,{glow:.37}), bright=plastic(0xffc000,{glow:.42});
  const cap=5.4; // duration of a full wind, in seconds
  let drive=0, left=0, phase=0, angle=0, direction=-1;
  let loaded=0, step=0, idle=0, click=0, pop=1, lastAngle=0;
  let hand:number|undefined;
  let winding=0, intent=0;
  let hug:{id:number; x:number; y:number; lift:number; slide:number}|undefined;
  let clear:ReturnType<typeof confetti>|undefined;
  function ratchet(delta:number) {
    winding+=delta;
    // Don't let the last few pixels of a wobbly release reverse the dance.
    intent=clamp(intent+delta,-.14,.14);
    if(Math.abs(intent)>.085)direction=Math.sign(intent);
    loaded=Math.min(1,loaded+Math.abs(delta)/TAU);
    const next=Math.floor(loaded*10);
    if(next===step)return;
    step=next;
    if(!click){audio.material('metal',.41+loaded*.48);click=.05;}
    (friends[Math.floor((step-1)/2)]??bear).squash(.36);
  }
  function release() {
    drive=loaded;left=drive*cap;phase=0;pop=drive>=1?0:1;
    if(drive>.48)ctx.sound('giggle');else ctx.sound('boing');
    if(pop===0){
      clear?.();clear=confetti(root,at(0,4.18),{stars:true,n:40,power:2.7});
    }
    loaded=0;
  }
  // The key projects below its y coordinate because it sticks out of the case.
  function bearing(p:Touch) {
    const cam=world.camera.position;
    const depth=(box.position.z+key.position.z)/cam.z;
    const y=p.y*(1-depth)+cam.y*depth-key.position.y, x=p.x*(1-depth);
    return x*x+y*y<.045 ? undefined : Math.atan2(y,x);
  }
  return {
    receive(kind){
      // The empty half of the crank is exactly one little passenger
      // wide. Taps, turns and holding Bear still control its ride.
      return {
        action:'ride',size:.68,returnToPocket:true,returnDelay:()=>hand!=null?Infinity:2.83,
        to(out){key.localToWorld(out.set(-.748,0,.091));},
        onLand(){
          if(hand!=null)return;
          loaded=Math.max(loaded,left/cap);
          ratchet(direction*(kind==='key'||kind==='gear'?TAU:TAU*.54));
          if(!hug)release();
        },
      };
    },
    targets:()=>[chest],
    dispose(){clear?.();},
    hint() {
      if(left>.19)return [mark(chest),mark(chest,.41,.34)];
      return Array.from({length:13},(_,i)=>{
        const a=key.rotation.z-direction*i*TAU/13;
        return mark(box,.85*Math.cos(a),key.position.y+.85*Math.sin(a),key.position.z+.15);
      });
    },
    down(p) {
      if(p.key==='toy0'&&!hug) {
        const {x,y}=bear.root.position;
        hug={id:p.id,x,y,lift:y,slide:x};
        audio.material('plush',.76);bear.squash(.52);
      } else if(hand===undefined) {
        hand=p.id;idle=0;step=0;winding=angle;intent=0;
        lastAngle=bearing(p)??NaN;
        // One satisfying click even for the briefest pat. Capture energy
        // still in the spring so repeated pats can wind the toy all the way.
        loaded=Math.max(loaded,left/cap);
        ratchet(direction*.92);
        winding=angle+direction*.23;
      }
    },
    move(p) {
      if(hug?.id===p.id){
        hug.lift=clamp(hug.y+p.dy,1.93,3.12);
        hug.slide=clamp(hug.x+p.dx,-1.25,1.25);
      }
      if(hand!==p.id)return;
      const next=bearing(p)??NaN;
      const delta=next-lastAngle;
      lastAngle=next;
      if(!Number.isFinite(delta))return;
      const arc=Math.atan2(Math.sin(delta),Math.cos(delta));
      // Small tremors should never stop the hold-to-wind action.
      if(Math.abs(arc)>.035)idle=0;
      if(Math.abs(arc)>.009)ratchet(arc);
    },
    up(p,cancelled) {
      if(hand===p.id){
        hand=undefined;
        if(cancelled)loaded=0;
        else if(!hug)release();
      }
      if(hug?.id===p.id){
        hug=undefined;
        if(hand===undefined){
          if(cancelled)loaded=0;
          else if(loaded)release();
          else if(left<.5){loaded=.24;release();}
          else ctx.sound('boing');
        }
      }
    },
    tick(t,dt) {
      const still=reducedMotion(), turning=hand!==undefined;
      click=Math.max(0,click-dt);
      if(turning){
        idle+=dt;
        if(idle>.29&&loaded<1)ratchet(direction*dt*3.35);
        angle+=(winding-angle)*(still?1:1-Math.exp(-dt*37));
      }else if(!hug){
        left=Math.max(0,left-dt);
        if(left){
          const travel=dt*(4.35+drive*3.32);
          phase+=travel;
          angle-=direction*travel;
        }else angle+=(Math.round(angle/TAU)*TAU-angle)*(1-Math.exp(-8*dt));
      }
      const tension=loaded;
      const k=still||turning||hug?0:drive*Math.min(1,left*2.55);
      const pulse=Math.sin(phase), sway=direction*Math.sin(phase*.5);
      const ease=still?1:1-Math.exp(-dt*24);
      key.rotation.z=still&&!turning?0:angle+(turning||left||ctx.guiding?.()?0:.134*Math.sin(t*3));
      key.scale.setScalar(1-.306*Math.abs(Math.sin(key.rotation.z))**4);
      const fuel=loaded||left/cap;
      lights.forEach((light,i)=>{
        const rank=direction<0?i:4-i;
        const level=clamp(fuel*5-rank,0,1);
        // A white star is still filling. Five gold stars always earn the crown.
        light.material=level===1?bright:level?filling:dim;
        light.scale.setScalar(.31+.113*level);
      });
      const reach=hug?1:k;
      const wriggle=hug&&!still?Math.sin(t*19):0;
      const squeeze=hug ? .17+tension*.12:tension*.34+.089*k*Math.cos(2*phase);
      bear.root.scale.set(1.84+squeeze,1.84-squeeze*1.6,1.84+squeeze);
      const body=bear.root.position;
      body.x+=((hug?.slide??(.569*sway*k))-body.x)*ease;
      body.y+=((hug?.lift??(2.026+k*(.25+Math.abs(pulse)*.781)))-body.y)*ease;
      bear.root.rotation.z=wriggle*.092+sway*k*.34;
      bear.root.rotation.y=direction*k*Math.sin(phase*.93)*.742;
      rig.left.rotation.z=-.6-reach*(1.34+pulse*.75+wriggle*.36);
      if(reach)rig.right.rotation.z=.6+reach*(1.34-pulse*.75-wriggle*.36);
      rig.head.rotation.z+=.15*tension+.061*wriggle;
      seat.position.set(body.x,body.y-.083,0);
      coil.visible=seat.position.y>2.055;
      if(coil.visible){
        // Stretch the same helix between the fixed axle and the moving seat.
        coil.matrixAutoUpdate=false;
        coil.matrix.set(1,body.x,0,0, 0,seat.position.y-1.916,0,1.916, 0,0,1,0, 0,0,0,1);
        coil.matrixWorldNeedsUpdate=true;
      }
      if(!hug&&!turning)pop=Math.min(1,pop+dt/1.04);
      const fly=4*pop*(1-pop);
      hat.position.copy(rest);
      hat.position.y+=fly*(still ? .17 : .439);
      hat.rotation.z+=direction*fly*(still ? .26 : 1.4*Math.cos(pop*Math.PI));
      friends.forEach((toy,i)=>{
        const side=i%2?1:-1;
        const a=direction*phase*.61+i*1.83;
        const spring=i>=2?springs[i-2]:null;
        toy.root.position.x=side*(spring?2.53:3.39)+k*Math.cos(a)*.213;
        toy.root.position.y=spring?3.32+.126*Math.sin(t*1.9+i)+.52*k*Math.sin(a)-tension*.71:
          k*Math.abs(Math.sin(a))*1.077;
        if(spring){
          spring.scale.x=(Math.abs(toy.root.position.x)-.71)/1.71;
          spring.scale.y=(toy.root.position.y-1.85+(i===2 ? .456 : .321))/1.72;
        }
        toy.root.rotation.z=Math.sin(a)*k*.413+side*.095*(1+tension);
        toy.root.rotation.y=-side*.32+k*Math.sin(a*1.6)*(i===3 ? .53 : .85);
      });
    },
  };
}
