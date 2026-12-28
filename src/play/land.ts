import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, mark, plate, rim, shade, star, swipes, studs } from './land-kit';
import { bath, night, snow } from './land-worlds';
import { bubbles } from './land-soap';
import { ducks } from './land-ducks';
import { wind } from './land-wind';
import { parade, train } from './land-train';
import type { Activity, PlayContext } from './types';

const lands: Record<number, (s: Scene) => Activity> = {
  10: wind, 12: shake, 16: bubbles, 20: ducks, 31: bath, 32: snow, 33: night, 35: train, 36: parade,
};
export function land(ctx: PlayContext): Activity {
  const s = new Scene(ctx);
  return s.finish(lands[ctx.id](s));
}

function shake(s: Scene): Activity {
  const {root,ctx} = s;
  const mat = group(root);
  mat.add(plate(0x28c894,4.38,.2,.1),rim(P.sun,4.28,.14,.23),rim(0x068f87,3.96,.048,.201));
  studs(s,mat,P.cream,56,i=>[3.812*Math.sin(i*TAU/56),.204,3.812*Math.cos(i*TAU/56),.062,.022]);
  const handles=[-1,1].map(d=>{
    const grip = group(mat, d*3.82,.91,.79,'grip');
    grip.add(part(geo.ring(.49,.156),plastic(P.red)), star(0,0,.093,.431),
      plate(P.blue,.43,.224,-.611),part(geo.cyl(.371,.371,.081),plastic(P.cream)).rotateX(Math.PI/2));
    studs(s,grip,0xff9d82,10,i=>[.494*Math.sin(i*TAU/10),.494*Math.cos(i*TAU/10),.145,.049]);
    return grip;
  });
  const ids = [1,18,11,9,2];
  const toys = ids.map((type,i) => {
    const [x,z,size,mass] = [[0,.2,2.27,1.95],[-1.85,1.04,1.55,1.25],[1.86,1.08,1.48,.66],[-2.97,-1.24,1.5,1],[2.92,-1.23,1.5,.7]][i];
    const toy = s.toy(type,size,x,.24,z,mat);
    return {toy, x, mass, shadow: shade(mat,.86,x,.205,z), y:0, vy:0};
  });
  const rig = toys[0].toy.bear!;
  // Bent arms go around the ears, with the paw pads gripping either side of the crown.
  const raised=group(toys[0].toy.root);
  for(const d of [-1,1]) {
    const reach=new T.CatmullRomCurve3([at(.31*d,.5,.07),at(.49*d,.69,.15),
      at(.49*d,1.09,.22),at(.19*d,1.32,.18)]);
    raised.add(part(new T.TubeGeometry(reach,14,.097,12),plastic(0xc47b43)),
      bead(0xc47b43,.19*d,1.32,.18,.124),bead(0xffdb9f,.19*d,1.32,.281,.071,.065,.036));
  }
  let roll = 0, speed = 0, grip = 0, chime = 0;
  // There's a little space in front of Bear for a sixth passenger.
  let ride=0,x=0,vx=0,y=0,vy=0,mass=1;
  const jerk = (dir: number) => {
    speed = clamp(speed + dir*4.2,-6,6); grip = 1;
    if(ride){
      vx=dir*3.45;
      vy=Math.max(vy,Math.sqrt(36*Math.max(0,Math.min(3,1.6/mass)-y)));
    }
    for (const b of toys) {
      // A repeated swipe can top up a jump, but never add velocity past
      // its apex and send a toy off the screen.
      const height=clamp(1.35/b.mass+dir*b.x*.32,.38,3.08);
      if(b.y<height)b.vy=Math.max(b.vy,Math.sqrt(36*(height-b.y)));
      b.toy.squash(.5);
    }
    if (!chime) { audio.material('rattle',.42+Math.abs(speed)*.087); chime=.24; }
  };
  return {
    receive(kind){
      ride=x=y=vy=0;
      return {
        action:'ride',returnToPocket:true,returnDelay:3.5,size:1.06,
        to(out){mat.localToWorld(out.set(x,.727+y,2.89));},
        orient(r){r.z=mat.rotation.z-x*.8;},
        onLand(){
          ride=3.5;
          mass=kind==='bowling ball'||kind==='brick'?2.76:kind==='balloon'||kind==='feather'?.48:1;
          jerk(1);
        },
      };
    },
    hint: () => [mark(mat,-3.82,.91,.94),mark(mat,-2.43,1.89,.94)],
    ...swipes(.49, p=>jerk(p.x>0 ? 1 : -1), (_p,dx,dy) => jerk(Math.sign(Math.abs(dx)>Math.abs(dy)?dx:dy))),
    tick(t,dt) {
      chime=Math.max(0,chime-dt); grip=Math.max(0,grip-dt*.7);
      const hold = Math.min(1,grip*4);
      for (let i=0; i<4; i++) {
        speed -= (roll*126 + speed*6)*dt/4;
        roll += speed*dt/4;
        if(Math.abs(roll)>.447){roll=clamp(roll,-.447,.447);speed*=-.34;}
      }
      mat.rotation.z = reducedMotion() ? 0 : roll*.48;
      ctx.drum.rotation.z = mat.rotation.z;
      if(ride){
        ride=Math.max(0,ride-dt);
        if(reducedMotion())x=y=vy=vx=0;
        else{
          vy-=18*dt;y+=vy*dt;
          if(y<0){
            if(vy< -3.1)audio.material('rubber',Math.abs(vy)*.058);
            vy=vy< -1.8?-vy*.52:0;y=0;
          }
          x+=dt*vx;vx-=(x*8+vx*2.2+roll*7)*dt;
        }
      }
      handles.forEach((g,i)=>{
        const twist=mat.rotation.z*(i?1:-1);
        g.rotation.z=twist*2.6;
        g.scale.setScalar(1+.71*Math.max(0,twist));
      });
      raised.visible=hold>.16;
      rig.left.visible=rig.right.visible=!raised.visible;
      rig.crown.rotation.z += hold*Math.sin(t*15)*.19;
      toys.forEach(b => {
        b.vy -= 18*dt; b.y += dt*b.vy;
        if (b.y <= 0) {
          if (b.vy < -5) {
            b.toy.squash(.63);
            // Let the heaviest passenger land the beat for the group.
            if (b===toys[0] && !reducedMotion()) audio.material('plush',-b.vy*.097);
          }
          b.y=0; b.vy = b.vy < -1.8 ? -b.vy*.34 : 0;
        }
        b.toy.root.position.y = .24+(reducedMotion()?0:b.y);
        b.toy.root.rotation.z = reducedMotion()?0:Math.sin(t*9+b.x)*.22*Math.min(1,b.y*2)-roll*.38;
        b.shadow.scale.setScalar(1.7/(1+b.y*.42));
      });
    },
  };
}
