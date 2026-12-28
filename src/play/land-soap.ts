/* Bubble wand. The loop, jar foam and every floating passenger share a single
 * animated film. Everything stays in the playroom, including the pop effects. */
import * as T from 'three';
import { audio } from '../core/audio';
import { soapFilm } from '../world/film';
import { P, geo, part, plastic, reducedMotion } from '../world/kit';
import { Scene, TAU, at, bead, clamp, group, mark, plate, rim, shade, star, studs } from './land-kit';
import type { Activity, Point, Touch } from './types';

/** The film tears at the old circumference. All ten pops share one draw,
 * with a fixed set of droplets even when several fingers sweep together. */
function spray(s:Scene,capacity:number){
  const n=12;
  const drops=s.batch(capacity*n,geo.ball(8),plastic(P.white,{glow:.23}));
  const shape=new T.Object3D();
  const colors=[0x7f73ff,0xfffff4,0xff6292,0x258dff,0xfffff4,0x11dcae];
  const bursts=Array.from({length:capacity},()=>({age:1,r:0,centre:at(0,0)}));
  const rays=Array.from({length:n},(_,i)=>{
    const a=i*TAU/n+.19;
    return {x:Math.cos(a),y:Math.sin(a),a};
  });
  const color=new T.Color();
  for(let i=0;i<capacity*n;i++)drops.setColorAt(i,color.setHex(colors[i%colors.length]));
  drops.visible=false;
  let next=0;
  return {
    pop(centre:T.Vector3,r:number){
      if(reducedMotion())return;
      const puff=bursts[next];
      next=(next+1)%capacity;
      puff.age=0;puff.r=r;puff.centre.copy(centre);
      drops.visible=true;
    },
    tick(dt:number){
      if(!drops.visible)return;
      let count=0;
      for(const b of bursts){
        if(b.age>=1)continue;
        const k=b.age=Math.min(1,b.age+dt*2.63);
        const size=(1-k)*(.091+.03*b.r);
        for(let i=0;i<n;i++){
          const ray=rays[i];
          const d=b.r*.85+k*(2-k)*(i%2?.926:.586);
          shape.position.set(b.centre.x+d*ray.x,b.centre.y+d*ray.y-k*k*.54,b.centre.z+.53);
          shape.scale.set(size*(i%2?2.72:1.21),size,size);
          shape.rotation.z=ray.a;
          shape.updateMatrix();drops.setMatrixAt(count++,shape.matrix);
        }
      }
      drops.count=count;drops.visible=count>0;
      drops.instanceMatrix.needsUpdate=true;
    },
  };
}

export function bubbles(s: Scene): Activity {
  const {root,ctx} = s;
  const film=soapFilm();
  const small=geo.ball(24),large=geo.ball(40);
  function sud(parent:T.Object3D,r:number){
    const m=new T.Mesh(r<.35?geo.ball(16):small,film);
    m.scale.setScalar(r);m.renderOrder=3;
    parent.add(m);return m;
  }
  const wand = group(root, 0,1.91,1.23,'wand');
  const loop=part(geo.ring(.64,.095),plastic(P.sun));
  const stick=group(wand,0,-1.29);
  stick.add(part(geo.capsule(.17,.882),plastic(P.red)),rim(P.sun,.151,.061,.433),rim(P.sun,.151,.061,-.406));
  const ribs=s.batch(4,geo.ring(.163,.027,20),plastic(0xff7194),stick);
  const rib=new T.Matrix4().makeRotationX(Math.PI/2);
  for(let j=0;j<4;j++)ribs.setMatrixAt(j,rib.setPosition(0,.19-.131*j,0));
  ribs.instanceMatrix.setUsage(T.StaticDrawUsage);
  wand.add(loop);
  const teeth=studs(s,wand,0xffa900,32,i=>[.55*Math.sin(i*TAU/32),.55*Math.cos(i*TAU/32),0,.035]);
  const primer=sud(wand,.543);
  const jar = group(root,-3.17,0,.15,'jar');
  jar.add(plate(0x19b1db,.73,1.24,.796),rim(P.sun,.68,.12,1.42),rim(0x2a6bff,.65,.15,.14),
    plate(0x1268bc,.59,.123,1.378),rim(P.cream,.704,.051,1.171),star(0,.708,.755,.549),
    bead(P.blue,0,.721,.661,.42,.42,.083),part(geo.ring(.401,.028,32),plastic(P.cream),0,.721,.708));
  jar.rotation.y=.18;
  studs(s,jar,0x92e9ff,10,i=>{
    const a=(i<5?1:-1)*(.782+(i%5)*.24);
    return [.727*Math.sin(a),i%2?.87:.563,.727*Math.cos(a),i%2?.056:.085];
  });
  for(const [x,y,r] of [[-.29,1.49,.27],[.28,1.514,.211],[.076,1.722,.161]]){
    sud(jar,r).position.set(x,y,0);
  }
  const cast = [s.toy(1,1.57,2.23,.01,.2),s.toy(11,1.55,-1.45,.02,-.15)];
  // Only the jar, friends and bubble centres need an exact target. Pressing
  // anywhere else catches the wand, even when the fingertip misses the loop.
  const targets:T.Mesh[]=[];
  const touch=new T.MeshBasicMaterial({visible:false});
  function target(obj:T.Object3D,y:number,xr:number,yr:number,zr:number){
    const m=new T.Mesh(geo.ball(12),touch);
    m.scale.set(xr,yr,zr);m.position.y=y;
    obj.add(m);targets.push(m);
  }
  target(jar,.78,.931,1.086,.92);
  target(cast[0].root,.714,.574,.876,.52);
  target(cast[1].root,.504,.55,.626,.568);
  // Reuse a small pool even when many fingers blow bubbles at once.
  const pool = Array.from({length:10},(_,i)=>{
    const shell=group(root,0,0,0,'bubble'+i);
    const sheet=sud(shell,1);
    target(shell,0,1.07,1.07,1.07);
    shell.visible=false;
    return {shell,sheet,r:0,age:0,toy:-1,vx:0,example:false,hand:undefined as number|undefined};
  });
  const riders=cast.map(toy=>({
    toy,size:toy.root.scale.y,home:toy.root.position.clone(),shadow:shade(root,1,toy.root.position.x,.02,toy.root.position.z),vy:0,
  }));
  // Two drifting examples, with room in the middle for the first press.
  for(const [i,x] of [[8,-2.12],[9,2.08]]) {
    const b=pool[i]; b.r=i===8?.687:.526; b.shell.visible=true; b.example=true;
    b.shell.position.set(x,i===8?3.21:4.28,-.41);
  }
  type Bubble=typeof pool[number];
  const sprayRing=spray(s,pool.length);
  const sweep=new Map<number,{x:number,y:number}>();
  let passenger:Bubble|undefined;
  let fountain=0,jet=0,burst=10,blown=0;
  function pop(b:Bubble) {
    if(passenger===b)passenger=undefined;
    b.shell.visible=false; b.toy=-1;
    sprayRing.pop(b.shell.position,b.r);
    if(burst>.066){ctx.sound('pop');burst=0;}
  }
  // Prefer a free shell. Then reuse the oldest unoccupied bubble. Never
  // replace a bubble another finger is growing or one carrying a friend.
  function fresh(x:number,y:number,r:number) {
    let b=pool.find(c=>!c.shell.visible);
    if(!b)for(const c of pool){
      if(c!==passenger && c.hand===undefined && c.toy<0 && (!b || c.age>b.age))b=c;
    }
    if(!b)return;
    b.r=r; b.age=0; b.vx=0; b.example=false;
    b.shell.visible=true;
    b.shell.position.set(x,y,.72);
    b.shell.scale.setScalar(r);
    return b;
  }
  function guide(b:Bubble,p:Point){
    const bound=4.04-1.17*b.r;
    b.shell.position.set(clamp(p.x,-bound,bound),clamp(p.y,b.r*1.08+1.229,4.25),.72);
  }
  // Segment tests also catch a fast flick when the browser combines moves.
  function brush(p:Touch){
    const a=sweep.get(p.id);
    if(!a)return;
    const dx=p.x-a.x,dy=p.y-a.y,d2=dx*dx+dy*dy;
    if(d2<.017)return;
    for(const c of pool){
      if(!c.shell.visible || c.hand!==undefined)continue;
      const {x,y}=c.shell.position;
      const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/d2,0,1);
      if(Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<c.r+.17)pop(c);
    }
    a.x=p.x;a.y=p.y;
  }
  return {
    receive(){
      // Slip the gift through the wand. The new bubble shares all the
      // ordinary pop, brush and collision behaviour of the other nine.
      if(passenger)pop(passenger);
      return {
        action:'ride',size:.94,returnToPocket:true,returnDelay:()=>passenger?Infinity:0,
        to(out){(passenger?.shell??wand).getWorldPosition(out);},
        onLand(){
          const b=fresh(wand.position.x,wand.position.y,.64);
          if(!b)return;
          passenger=b;
          b.shell.position.z=wand.position.z+.16;
          if(reducedMotion())b.shell.position.set(0,3.67,b.shell.position.z);
          audio.material('breath',.64);
        },
      };
    },
    targets:()=>targets,
    hint(){
      if(!blown)return [mark(wand),mark(wand,.86,1.72)];
      const b=pool.find(c=>c.shell.visible && !c.example && c.hand===undefined);
      if(b)return [mark(b.shell)];
      return [blown%3===1?mark(jar,0,.737,.79):mark(cast[blown%3===2?1:0].root,0,.625)];
    },
    down(p){
      const hit=pool.find(b=>b.shell.visible && b.shell.userData.pick===p.key);
      if(hit && hit.hand===undefined){
        pop(hit);sweep.set(p.id,{x:p.x,y:p.y});return;
      }
      const b=fresh(p.x,p.y,.62);
      if(!b)return;
      b.hand=p.id;guide(b,p);
      audio.material('water',.47);
    },
    move(p){
      const b=pool.find(c=>c.hand===p.id);
      if(b)guide(b,p);
      else brush(p);
    },
    up(p,cancelled) {
      if(!cancelled)brush(p);
      sweep.delete(p.id);
      const b=pool.find(c=>c.hand===p.id);
      if(!b)return;
      b.hand=undefined;
      if(cancelled){b.shell.visible=false;return;}
      blown++;
      b.vx=clamp(p.dx,-1,1)*.58;
      const tap=p.age<.5 && Math.hypot(p.dx,p.dy)<.55;
      const pet=tap ? cast.findIndex(toy=>toy.root.userData.pick===p.key) : -1;
      if(p.key==='jar' && tap){
        b.r=.434;b.vx=.96;
        b.shell.position.set(jar.position.x,reducedMotion()?2.25:1.64,.21);
        fountain=4; jet=.11;
      }
      // A pat invites that friend aboard. Allow one frame of slack when
      // lifting by hand too. At 20 fps the keyboard drag grows to 1.298.
      if(b.r>=1.28 || pet>=0){
        // Let the little examples drift away once a friend takes off.
        for(const c of pool)if(c.example){
          c.example=false;c.vx=Math.sign(c.shell.position.x)*.86;
          if(reducedMotion())c.shell.visible=false;
        }
        const near=pet>=0?pet:b.shell.position.x<-.42?1:0;
        const free=(i:number)=>!pool.some(c=>c.toy===i);
        b.toy=free(near)?near:free(1-near)?1-near:-1;
        if(b.toy>=0){
          if(pet>=0)b.shell.position.set(riders[b.toy].home.x,1.97,.72);
          if(reducedMotion())b.shell.position.set(b.toy===0?1.94:-1.94,4.16,.72);
          ctx.sound('giggle');
        }
      } else if(b.r>.76) audio.material('breath',b.r*.61);
    },
    tick(t,dt) {
      const still=reducedMotion();
      film.uniforms.clock.value=t*.93;
      sprayRing.tick(dt);
      burst+=dt;
      if(fountain && (jet-=dt)<=0){
        const b=fresh(jar.position.x,1.59,.238+fountain*.037);
        if(b){
          b.vx=fountain%2?1.28:-.39;
          if(still)b.shell.position.set(fountain%2?-3.57:-2.5,5.3-fountain*.63,.72);
        }
        jet=.17;fountain--;
      }
      const foam=.775;
      let seats=2;
      for(const b of pool)if(b.toy>=0 || (b.hand!==undefined && b.r>foam))seats--;
      pool.forEach((b,i)=>{
        if(!b.shell.visible)return;
        const p=b.shell.position;
        if(b.example){
          p.x=(i===8?-2.27:2.16)+.36*Math.sin(t*.87+i);
          p.y=(i===8?3.32:4.13)+Math.sin(t*1.24+i)*.37;
        } else if(b.hand===undefined){
          b.age+=dt;
          if(b===passenger){
            b.r=still?.98:Math.min(.98,b.r+dt*1.34);
            if(!still)p.y+=dt*(.54+Math.max(0,3.06-p.y)*3.5);
          }else if(b.toy>=0){
            if(b.r<1.55)b.r=still?1.55:Math.min(1.55,b.r+dt*4.1);
            // The last puff of air slows before the crown reaches the logo.
            const room=6.21-b.r-p.y;
            if(!still)p.y+=dt*(clamp(room*.93,0,.53)+Math.max(0,3.64-p.y)*4.1);
          }else p.y+=dt*1.12*(still?.48:1);
          if(!still){
            p.x+=dt*(b.vx+Math.sin(t*1.63+i)*.28);
            b.vx*=Math.exp(-dt*.39);
            // Air cushions neighbouring bubbles. Resolve overlaps sideways
            // so the smaller ones can still rise past the two big ones.
            for(const other of pool){
              if(!other.shell.visible || other===b)continue;
              const dx=p.x-other.shell.position.x,dy=p.y-other.shell.position.y;
              const overlap=b.r+other.r-Math.hypot(dx,dy);
              if(overlap<=0)continue;
              if(b.toy>=0){
                // Let a pair of passengers part company even when both
                // little fingers started on the same side of the wand.
                if(other.toy>=0){
                  const side=dx===0?(b.toy===0?1:-1):Math.sign(dx);
                  p.x+=(side*(b.r+.36)-p.x)*(1-Math.exp(-dt*8));
                }
              }else{
                b.vx=clamp(b.vx+(dx<0?-1:1)*overlap*dt*8,-1.8,1.8);
                if(other.toy>=0)p.y+=dt*overlap*1.83;
              }
            }
            const edge=4.17-b.r;
            if(Math.abs(p.x)>edge){p.x=Math.sign(p.x)*edge;b.vx*=-.52;}
          }
          if(p.y>5.85 || b.age>(b===passenger?3.8:b.toy>=0?4.8:6.2))pop(b);
        } else {
          // Keep two big bubbles for the passengers and room for foam.
          const max=b.r>foam || seats>0 ? 1.78 : foam;
          const next=Math.min(max,b.r+dt*1.13);
          if(b.r<=foam && next>foam)seats--;
          b.r=next;
          guide(b,b.shell.position);
        }
        b.sheet.geometry=b.r>.8?large:small;
        const w=still?0:Math.sin(t*4+i)*.027;
        b.shell.scale.set(b.r*(1+w),b.r*(1-w),b.r);
      });
      riders.forEach((r,i)=>{
        const {toy,home,shadow}=r, pos=toy.root.position;
        const b=pool.find(c=>c.toy===i);
        const target=b?.shell.position??home;
        const v=still?1:1-Math.exp(-(b?13:7)*dt);
        const tilt=b?Math.sin(t*3)*.194:0;
        const size=b?Math.min(r.size,Math.max(1.22,b.r)*(i?1.25:.9)):r.size;
        toy.root.scale.setScalar(toy.root.scale.y+(size-toy.root.scale.y)*v);
        const centre=toy.height*toy.root.scale.y*.469;
        pos.x+=(target.x+Math.sin(tilt)*centre-pos.x)*v;
        pos.z+=(target.z-pos.z)*v;
        if(b){
          pos.y+=(target.y-centre-pos.y)*v;
          r.vy=0;
        } else if(still){
          pos.y=home.y;r.vy=0;
        } else if(pos.y>home.y || r.vy){
          r.vy-=24*dt;pos.y+=r.vy*dt;
          if(pos.y<=home.y){
            if(r.vy< -5)toy.squash(.66);
            r.vy=r.vy< -2?-r.vy*.24:0;
            pos.y=home.y;
          }
        }
        shadow.position.set(pos.x,.022,pos.z);
        shadow.scale.setScalar(1.93/(1+pos.y*.45));
        toy.root.rotation.z=tilt;
        if(toy.bear && b)toy.bear.right.rotation.z=2.12+Math.sin(t*8)*.37;
      });
      const held=pool.find(b=>b.hand!==undefined);
      const rising=pool.some(b=>b.toy>=0 && b.age<1.15);
      primer.visible=!held;
      primer.scale.z=.335+.059*Math.sin(t*2.5);
      const v=still?1:1-Math.exp(-(held?28:12)*dt);
      const rest=!still&&!held&&rising?.77:1;
      wand.scale.setScalar(held?1:wand.scale.x+(rest-wand.scale.x)*v);
      wand.position.x+=((held?.shell.position.x??0)-wand.position.x)*v;
      wand.position.y+=((held?.shell.position.y??1.91*rest)-wand.position.y)*v;
      wand.rotation.z=Math.sin(t*1.5)*.18;
      const radius=held?held.r*1.08:.64;
      wand.position.y=Math.max(wand.position.y,(radius+1.208)*wand.scale.y);
      loop.scale.setScalar(radius/.64);teeth.scale.copy(loop.scale);
      stick.position.y=-.534-radius;
      const pump=still?0:Math.sin((fountain+jet/.17)*Math.PI);
      jar.scale.set(1+.051*pump,1-.11*pump,1+.051*pump);
    },
  };
}
