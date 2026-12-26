import * as T from 'three';
import { audio } from '../core/audio';
import { P, confetti, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, plate, rim, shade, star, swipes } from './land-kit';
import { bath, jelly, night, snow } from './land-worlds';
import { parade, train } from './land-train';
import type { Activity, PlayContext, Touch } from './types';
import './land.css';

const lands: Record<number, (s: Scene) => Activity> = {
  10: wind, 12: shake, 16: bubbles, 20: ducks, 31: bath, 32: snow, 33: night, 34: jelly, 35: train, 36: parade,
};
export function land(ctx: PlayContext): Activity {
  const s = new Scene(ctx);
  return s.finish(lands[ctx.id](s));
}

function wind(s: Scene): Activity {
  const { root, ctx } = s;
  const box = group(root, 0, 0, .2, 'key');
  box.add(part(geo.box(4.6, 1.86, 1.6, .3), plastic(0xe33354), 0, .95));
  for (const y of [.2, 1.77]) box.add(part(geo.box(4.77, .29, 1.76, .14), plastic(0x2169db), 0, y));
  const lights = Array.from({ length: 5 }, (_, i) => star((i - 2) * .78, 1.48, .82, .34));
  box.add(...lights);
  const gold = plastic(0xffaf00, { rough: .19 });
  const key = group(box, 0, 1.16, 1.34, 'key');
  key.scale.set(.79,.79,1);
  key.add(part(geo.cyl(.3,.3,.78), gold, 0, 0, -.28).rotateX(Math.PI / 2), bead(P.sun,0,0,.06,.4));
  for (const dir of [-1,1]) {
    key.add(part(geo.ring(.51, .18), gold, dir*.72,0), bead(P.cream,dir*.86,.53,.08,.11,.044,.088));
    box.add(star(dir*1.94,.8,.83,.46, P.white));
  }
  const bear = s.toy(1, 1.84, 0, 1.93, 0);
  const cast = [s.toy(2,1.5,-3.14,0,0), s.toy(11,1.93,3.04,0,.34), s.toy(5,1.52,-2,3.2,-.65), s.toy(6,1.27,2,3.1,-.76)];
  let left = 0, angle = 0, held = false, charge = 0, lastAngle = 0;
  const dim = plastic(P.sun, {glow:.16}), bright = plastic(P.white, {glow:.8});
  const release = () => {
    held = false; charge = 0; left = 5;
    ctx.sound('giggle');
    bear.squash(); confetti(root, at(0,3.45), { stars: true, n: 45 });
  };
  return {
    hint: () => [{x:-.85,y:.78},{x:.85,y:1.14}],
    down(p) { held = true; lastAngle = Math.atan2(p.y-1,p.x); audio.chime('tap'); },
    move(p) {
      const next = Math.atan2(p.y-1,p.x);
      const delta = Math.atan2(Math.sin(next-lastAngle),Math.cos(next-lastAngle));
      angle += delta; lastAngle = next; charge += Math.abs(delta);
      if (charge > .7) { charge = 0; audio.chime('tap'); }
    },
    up(_p, cancelled) { if (!cancelled) release(); else held = false; },
    tap() { if (!left) release(); },
    tick(t,dt) {
      if (!held) left = Math.max(0,left-dt);
      const k = Math.min(1,left*2) * (reducedMotion() ? 0 : 1);
      if (!held) angle = left ? angle - dt*k*8 : angle + (Math.round(angle/Math.PI)*Math.PI-angle)*(1-Math.exp(-8*dt));
      key.rotation.z = reducedMotion() ? 0 : angle + Math.sin(t*3)*.12*(1-k);
      lights.forEach((m,i) => { m.material = i < Math.ceil(left) ? bright : dim; });
      bear.root.position.y = 1.93+k*Math.abs(Math.sin(t*7))*.74;
      bear.root.rotation.z = k*Math.sin(t*9)*.26;
      bear.bear!.left.rotation.z = -.6 - k*(1.8+Math.sin(t*17)*.5);
      cast.forEach((toy,i) => {
        const a = i*1.83+t*3.7;
        toy.root.position.x = (i%2 ? 1 : -1)*(i<2 ? 3.1 : 2.42) + k*Math.cos(a)*.4;
        toy.root.position.y = i < 2 ? k*Math.abs(Math.sin(a*1.52))*3.23 : 3.2+.17*Math.sin(a*.4)+.75*k*Math.sin(a);
        toy.root.rotation.z = Math.sin(a)*(k*.51+.08);
        toy.root.rotation.y = (i%2 ? -.32 : .32)+k*Math.sin(a*1.6)*1.6;
      });
    },
  };
}

function shake(s: Scene): Activity {
  const {root,ctx} = s;
  const mat = group(root);
  mat.add(plate(0x28c894,4.38,.2,.1),rim(P.sun,4.28,.14,.23));
  for (const d of [-1,1]) {
    const grip = group(mat, d*3.86,.43,0,'grip');
    grip.add(part(geo.ring(.53,.17),plastic(P.red)), star(0,.05,.02,.45));
  }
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
  const jerk = (dir: number) => {
    speed = clamp(speed + dir*4.2,-6,6); grip = 1;
    for (const b of toys) {
      b.vy = Math.max(b.vy, Math.sqrt(36*Math.max(.38,1.35/b.mass + dir*b.x*.32 - b.y)));
      b.toy.squash(.5);
    }
    if (!chime) { audio.chime('shake'); chime=.36; }
  };
  return {
    hint: () => [{x:-3.78,y:.57},{x:-2.3,y:1.43}],
    ...swipes(.49, (_p,dx,dy) => jerk(Math.sign(Math.abs(dx)>Math.abs(dy)?dx:dy))),
    tap(p) { jerk(p.x>0 ? 1 : -1); },
    tick(t,dt) {
      chime=Math.max(0,chime-dt); grip=Math.max(0,grip-dt*.7);
      const hold = Math.min(1,grip*4);
      for (let i=0; i<4; i++) {
        speed -= (roll*126 + speed*6)*dt/4;
        roll += speed*dt/4;
      }
      mat.rotation.z = reducedMotion() ? 0 : roll*.48;
      ctx.drum.rotation.z = mat.rotation.z;
      raised.visible=hold>.16;
      rig.left.visible=rig.right.visible=!raised.visible;
      rig.crown.rotation.z += hold*Math.sin(t*15)*.19;
      toys.forEach(b => {
        b.vy -= 18*dt; b.y += dt*b.vy;
        if (b.y <= 0) {
          if (b.vy < -5) b.toy.squash(.63);
          b.y=0; b.vy = b.vy < -1.8 ? -b.vy*.34 : 0;
        }
        b.toy.root.position.y = .24+(reducedMotion()?0:b.y);
        b.toy.root.rotation.z = reducedMotion()?0:Math.sin(t*9+b.x)*.22*Math.min(1,b.y*2)-roll*.38;
        b.shadow.scale.setScalar(1.7/(1+b.y*.42));
      });
    },
  };
}

function bubbles(s: Scene): Activity {
  const {root,ctx} = s;
  // Reuse a small pool even when many fingers blow bubbles at once.
  const wand = group(root, 0,1.04,1.23,'wand');
  const loop=part(geo.ring(.64,.095),plastic(P.sun));
  const stick=part(geo.capsule(.15,1.44),plastic(P.red),0,-.83);
  wand.add(stick,loop);
  const jar = group(root,-2.78,0,.15,'jar');
  jar.add(plate(0x19b1db,.71,1.29,.75),rim(P.sun,.68,.12,1.42),rim(0x2a6bff,.63,.15,.14),star(0,.78,.72,.68));
  const cast = [s.toy(1,1.57,2.25,.01,.2),s.toy(11,1.55,-1.45,.02,-.15)];
  const pool = Array.from({length:10},(_,i)=>{
    const shell = group(root,0,0,0,'bubble'+i);
    s.bubble(shell,1); shell.visible = false;
    return {shell, r:0, age:0, flying:false, toy:-1, vx:0, example:false};
  });
  const home = cast.map(c=>c.root.position.clone());
  // Two drifting examples, with room in the middle for the first press.
  for(const [i,x] of [[8,-2.12],[9,2.08]]) {
    const b=pool[i]; b.r=i===8?.63:.42; b.shell.visible=true; b.example=true;
    b.shell.position.set(x,i===8?3.21:4.28,-.41);
  }
  let hand = -1, held = -1, next = 0;
  function pop(i: number) {
    const b=pool[i]; if (!b?.shell.visible) return;
    b.shell.visible=false; b.toy=-1;
    confetti(root,b.shell.position,{colors:[P.pink,P.white,P.mint,P.sky],n:14,power:1.45});
    ctx.sound('pop');
  }
  function start(p: Touch) {
    if (hand>=0) return;
    hand=p.id;
    const i = p.key.startsWith('bubble') ? Number(p.key.slice(6)) : -1;
    if (i>=0 && pool[i]?.shell.visible) { pop(i); return; }
    held=next++ % pool.length;
    const b=pool[held]; b.r=.62; b.age=0; b.toy=-1; b.flying=false; b.example=false; b.shell.visible=true;
    b.shell.position.set(clamp(p.x,-2.3,2.3),clamp(p.y,1.36,3.13),.42);
    b.shell.scale.setScalar(b.r); audio.chime('boop');
  }
  return {
    hint:()=>[{x:wand.position.x,y:wand.position.y}],
    down:start,
    move(p) { if(p.id===hand && held>=0) pool[held].shell.position.set(clamp(p.x,-2.5,2.5),clamp(p.y,1.35,4),.42); },
    up(p,cancelled) {
      if (hand!==p.id) return;
      hand=-1; if (held<0) { return; }
      const b=pool[held]; held=-1;
      if(cancelled){b.shell.visible=false;return;}
      b.flying=true; b.vx=clamp(p.dx,-1,1)*.46;
      if (b.r>=1.3) {
        b.toy=cast.findIndex((_c,i)=>!pool.some(x=>x.toy===i));
        ctx.sound('giggle');
      } else audio.chime('whoosh');
    },
    tick(t,dt) {
      pool.forEach((b,i)=>{
        if(!b.shell.visible) return;
        const p=b.shell.position;
        if (b.example) {
          p.x=(i===8?-2.27:2.16)+.36*Math.sin(t*.87+i);
          p.y=(i===8?3.32:4.13)+Math.sin(t*1.24+i)*.37;
        } else if(b.flying) {
          b.age+=dt;
          p.y += dt*(b.toy>=0?.54:1.12);
          p.x += dt*(b.vx+Math.sin(t*1.63+i)*.39);
          if(p.y>5.85 || b.age>5.6) pop(i);
        } else b.r=Math.min(1.78,b.r+dt*1.13);
        const w=Math.sin(t*4+i)*.027;
        b.shell.scale.set(b.r*(1+w), b.r*(1-w), b.r);
      });
      cast.forEach((c,i)=>{
        const b=pool.find(x=>x.toy===i);
        if(b) {
          const pos=b.shell.position;
          const v=1-Math.exp(-9*dt);
          c.root.position.x += (pos.x-c.root.position.x)*v;
          c.root.position.y += (pos.y-c.height*.76-c.root.position.y)*v;
          c.root.position.z += (pos.z-c.root.position.z)*v;
        } else c.root.position.lerp(home[i],1-Math.exp(-6*dt));
        c.root.rotation.z = b ? Math.sin(t*3)*.23 : 0;
      });
      const b=pool[held];
      wand.position.x += ((b?.shell.position.x??0)-wand.position.x)*(1-Math.exp(-14*dt));
      wand.position.y += ((b?.shell.position.y??1.58)-wand.position.y)*(1-Math.exp(-14*dt));
      wand.rotation.z = Math.sin(t*1.5)*.18;
      const radius=b ? b.r : .64;
      loop.scale.setScalar(radius/.64);
      stick.position.y=-.82-radius;
    },
  };
}

function ducks(s: Scene): Activity {
  const {root,ctx}=s;
  const cast = [s.toy(1,1.68,-2.52,.02,.4),s.toy(11,3.28,0,.09,.45),s.toy(9,2.1,2.52,.02,.43)];
  const changed=[s.toy(11,2.46,-2.52,.02,.43),s.toy(11,2.17,2.52,.02,.44)];
  const portal = group(root,0,2.46,-1.2);
  portal.add(part(geo.disc(2.27),plastic(0x4b31ba)), part(geo.ring(2.27,.18),plastic(P.sun)));
  for(let j=0;j<3;j++) portal.add(part(geo.ring(2.08-j*.41,.085),plastic([P.pink,P.sky,P.white][j]),.09*j,0,.03));
  const orbit = Array.from({length:5}, ()=>s.toy(11,.94,0,0,0,portal));
  const clouds=[-1,1].map(dir=>{
    const g=group(root,3.54*dir,4.14,-1.68);
    g.add(bead(P.white,0,0,0,.89,.44,.4),bead(P.white,-dir*.38,.33,0,.5),
      bead(P.white,dir*.55,.14,0,.48,.31,.38));
    const bill=group(g);
    bill.add(bead(P.ink,-dir*.47,.47,.45,.067),
      bead(P.peach,-dir*.87,.31,.23,.27,.111,.24),bead(P.pink,-dir*.31,.31,.454,.11,.048,.044));
    return {g,bill};
  });
  const off=plastic(P.white,{glow:.37}), on=plastic(P.sun,{glow:.37});
  const pips = [-1,0,1].map(i=>star(i*.89,4.18-Math.abs(i)*.2,0,.65));
  root.add(...pips);
  let taps=0, timer=0, open=0;
  function quack() {
    ctx.sound('duck'); cast[1].squash();
    if(timer>0) {
      changed.forEach(c=>c.squash());
      confetti(root,at(0,3),{n:20,colors:[P.sun,P.white,P.peach]});
      return;
    }
    if (++taps === 3) {
      timer=60; taps=0;
      s.style('land-ducks'); ctx.sky(0x89dfff);
      confetti(root,at(0,3),{n:54,stars:true,power:4});
    }
  }
  return {
    hint:()=>[{x:0,y:1.95}],
    tap:quack,
    ...swipes(1.45,quack),
    tick(t,dt) {
      if(timer>0 && (timer=Math.max(0,timer-dt))===0) { s.style('land-ducks',false); ctx.sky(); }
      open += ((timer?1:0)-open)*(1-Math.exp(-7*dt));
      portal.visible=open>.01;
      portal.scale.setScalar(open);
      portal.rotation.z=t*.6;
      orbit.forEach((c,i)=>{
        const a=i/5*TAU;
        c.root.position.set(Math.sin(a)*2.24,Math.cos(a)*2.24-.35,.4);
        c.root.rotation.z=-portal.rotation.z;
      });
      clouds.forEach(({g,bill},i)=>{
        g.position.y=4.09+Math.sin(t*1.7+i*3)*.18;g.rotation.z=Math.sin(t*2.6+i)*.14*open;
        bill.visible=open>.05;bill.scale.setScalar(open);
      });
      pips.forEach((m,i)=>{m.visible=!timer;m.material=i<taps?on:off;});
      for(const [i,c] of changed.entries()) {
        const old = cast[i*2];
        c.root.visible=open>.05; old.root.visible=open<.96;
        c.root.scale.setScalar(open*(i?2.17:2.46));
        old.root.scale.setScalar((1-open)*(i?2.1:1.68));
        c.root.rotation.y=old.root.rotation.y=(i?-1:1)*.4;
        c.root.position.y=.03+open*Math.abs(Math.sin(t*4+i))*.39;
      }
    },
  };
}
