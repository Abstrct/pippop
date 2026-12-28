/* Three independent wheels. Slide the whole animal row or pat a smaller
 * neighbour to bring it in. The piece that moved out can be pulled right
 * back, even after coming home another day. */
import * as T from 'three';
import { audio } from '../core/audio';
import { blob, ease, geo, heartGeo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { cast, cutout, joint, oval, sides, tau, turned } from '../world/craft';
import { small } from '../world/small';
import { head, middle, feet, seats, voices, type Pose } from './factory-parts';
import { factoryChoice, remember } from './memory';
import type { Activity, PlayContext, Point, Touch } from './types';

const { abs, sin, cos, PI } = Math;
const { clamp, lerp } = T.MathUtils;
const pulse = (x: number) => x>0 && x<1 ? sin(x*PI) : 0;
const rail = 3.292, windows = [4.484,2.776,1.132];
const mini = [.368,.326,.393], names = ['head','body','feet'];
const ink = 0x313974, honey = 0xffb41e, cream = 0xfffaeb, ruby = 0xff1546;
const colours = [0xff5386,0x008aff,0x7942e4];
const duration = 2.52;

function station(parent: T.Group, sign: number) {
  const stand = joint(parent,sign*rail,0,-.136);
  const shade = blob(1.213); shade.position.y = .021; stand.add(shade);
  const tower = cast('factory:station',g => {
    g.add(turned(0xf76a22,[[0,.01],[.793,.01],[.888,.088],[.88,.15],[.793,.202],[0,.204]],26),
      turned(honey,[[0,.166],[.815,.166],[.782,.323],[.658,.429],[0,.429]],26),
      part(geo.cyl(.51,.51,4.932,14),plastic(ink),0,2.566,-.488),
      part(geo.cyl(.414,.414,4.932,14),plastic(honey),0,2.566,-.326),
      part(geo.cyl(.196,.196,4.932,12),plastic(cream),0,2.566,-.072));
    g.add(part(geo.ring(.823,.05,28),plastic(cream),0,.16).rotateX(PI/2));
  });
  stand.add(tower);
  return windows.map((y,i) => {
    const holder = joint(stand,0,y,0);
    const pad = cast('factory:socket:'+i,g => {
      g.add(part(geo.cyl(.819,.762,.289,24),plastic(colours[i])).rotateX(PI/2),
        part(geo.ring(.731,.097,26),plastic(colours[i]),0,0,.124),
        part(geo.cyl(.678,.678,.059,26),plastic(cream),0,0,.151).rotateX(PI/2));
    });
    pad.castShadow = false;
    holder.add(pad);
    return holder;
  });
}

function playButton(root: T.Group) {
  const stand = joint(root,0,.04,4.78);
  stand.scale.setScalar(.839);
  const press = joint(stand); press.rotation.x = -.43;
  const button = cast('factory:key',g => {
    g.add(oval(ink,0,0,-.058,.804,.76,.344,24),
      oval(honey,0,0,.026,.789,.74,.336,24),
      oval(ruby,0,0,.158,.682,.66,.36,26),
      part(geo.ring(.672,.042,32),plastic(cream),0,0,.229),
      oval(0xff7d8c,-.273,.418,.397,.162,.046,.033).rotateZ(.512));
    const tip = cutout(cream,[[-.157,.262],[.294,0],[-.157,-.262]],.168,.054);
    tip.position.z = .518; g.add(tip);
  });
  button.castShadow = false;
  press.add(button);
  return press;
}

type Hold = { id: number; side: number; dx: number };

export function make(ctx: PlayContext): Activity {
  const { root } = ctx;
  const friend = joint(root);
  friend.userData.pick = 'factory-friend';
  const shadow = blob(2.315); shadow.position.y = .028; friend.add(shadow);
  const left = station(root,-1), right = station(root,1);
  const key = playButton(root);
  // Ten simple shapes for the ten large targets. Don't trace a tap through
  // every feather, screw head, face and tentacle in the side windows.
  const targets: T.Mesh[] = [];
  const invisible = new T.MeshBasicMaterial({visible:false});
  function handle(name: string,x: number,y: number,z: number,w: number,h: number) {
    const hit = part(geo.ball(10),invisible,x,y,z,w,h,.398);
    hit.name = hit.userData.pick = 'factory-'+name;
    hit.castShadow = hit.receiveShadow = false;
    root.add(hit); targets.push(hit); return hit;
  }
  handle('play',0,.103,4.967,.917,.811);
  let partner = factoryChoice();
  const selected = partner?.slice() ?? [0,0,0];
  const rows = [head,middle,feet].map((build,i) => {
    const parts = [0,1,2,3].map(k => {
      const piece = build(k);
      piece.root.name = 'factory-'+names[i]+'-'+k;
      root.add(piece.root);
      // Keep the original shapes so that a piece coming out of a window
      // is full detail even after many trips back and forth.
      const shapes: { mesh:T.Mesh; full:T.BufferGeometry }[] = [];
      piece.root.traverse(o=>{
        if (o instanceof T.Mesh) shapes.push({mesh:o,full:o.geometry});
      });
      return { ...piece, shapes, slot:2, from:new T.Vector3(), size:0 };
    });
    const hit = handle(names[i],0,seats[i],.59,[1.57,1.838,1.649][i],[1.179,1.036,.735][i]);
    for (const s of sides) handle((s<0?'left-':'right-')+names[i],s*rail,windows[i],.282,1.052,.891);
    return { parts, hit, hold:null as Hold | null, start:-10, slide:-10, dir:1 };
  });
  function setSlots(i: number) {
    const row = rows[i];
    for (let k=0;k<4;k++) {
      const piece = row.parts[k];
      const slot = (k-selected[i]+5)%4-1;
      piece.from.copy(piece.root.position); piece.size = piece.root.scale.x;
      if (piece.slot===2) {
        piece.size = .015;
        piece.from.set(slot*rail,windows[i],.085);
      }
      piece.slot = slot;
      piece.root.visible = slot!==2;
      // Silhouettes in the small windows don't need a second draw
      // into the shadow map. Only the animal casts a floor shadow.
      for (const {mesh,full} of piece.shapes) {
        mesh.castShadow=slot===0;
        mesh.geometry = slot===0 || slot===2 ? full : small(full);
      }
      const parent = slot===0 ? friend : root;
      if (piece.root.parent!==parent) parent.add(piece.root);
    }
  }
  for (let i=0;i<3;i++) setSlots(i);
  const emblems = [starGeo(), small(heartGeo()), geo.box(.75,.75,.36,.034), geo.ring(.388,.094,16)];
  const sparks = Array.from({length:12},(_,n) => {
    const m = part(starGeo(),plastic([honey,cream,0xff619d,0x31f6df][n%4]));
    m.name='factory-spark'; m.castShadow = m.receiveShadow = false; root.add(m); return m;
  });
  const pose: Pose = { t:0,step:0,drive:0,gazeX:0,gazeY:0,blink:0,talk:0 };
  const gaze = new T.Vector2(), eyes = new T.Vector2();
  let time=0, lookAt=-10, show=-10, next=0, changed=0, sung=false, beat=0;
  let button: number | undefined;
  function look(p: Point) {
    gaze.set(clamp(p.x/2.8,-1,1),clamp((p.y-3.289)/3,-1,1)); lookAt=time;
  }
  function perform(assembled=false) {
    show=time; beat=0; sung=true; changed=0; next=assembled ? 3 : 0;
    partner=selected.slice();
    remember('factory',selected);
    ctx.invite?.(48);
    for (const m of sparks) m.geometry=emblems[selected[1]];
    ctx.sound(voices[selected[0]]);
  }
  function change(i: number, dir: number) {
    // Keep the last complete animal for a duet. Spinning through several
    // parts on the way to the new one shouldn't keep replacing its friend.
    if(partner) {
      remember('factory.friend',partner);
      partner=undefined;
    }
    rows[i].start = rows[i].slide = time; rows[i].dir = dir;
    selected[i] = (selected[i]+dir+4)%4;
    setSlots(i); remember('factory',selected);
    show=-10;
    changed |= 1<<i;
    if (changed===7) { perform(true); return; }
    next = (i+1)%3;
    if (changed & (1<<next)) next=(next+1)%3;
    if (i===0) ctx.sound(voices[selected[0]]);
    else if (i===1) audio.material((['brush','breath','metal','wood'] as const)[selected[i]],.84);
    else if (selected[i]===3) audio.chime('boing');
    else audio.material((['rubber','water','rattle'] as const)[selected[i]],.84);
  }
  function start(p: Touch) {
    look(p);
    const { x,y,key:pick } = p;
    const hit = targets.findIndex(o=>o.userData.pick===pick);
    if (hit===0 || (hit<0 && (y<-.2 || y>6.034 || abs(x)>4.452))) {
      if (button!==undefined) return;
      button=p.id; perform(); return;
    }
    const i = hit>=1 ? Math.floor((hit-1)/3) : y>3.032 ? 0 : y>1.23 ? 1 : 2;
    const side = hit>=1 ? [0,-1,1][(hit-1)%3] : abs(x)>2.283 ? Math.sign(x) : 0;
    if (rows[i].hold) return;
    rows[i].hold = {id:p.id,side,dx:0};
    audio.material('plush',.61);
  }
  function release(p: Touch,cancel: boolean) {
    if (button===p.id) button=undefined;
    const i = rows.findIndex(row=>row.hold?.id===p.id);
    if (i<0) return;
    const hold = rows[i].hold!;
    rows[i].hold = null;
    if (cancel) {
      rows[i].slide=time;
      setSlots(i);
      return;
    }
    change(i,hold.side || (abs(p.dx)>.388 ? -Math.sign(p.dx) : 1));
  }
  function tick(t: number,dt: number) {
    time=t;
    const still = reducedMotion(), now = still?0:t;
    const age = t-show, playing = age<duration;
    const rhythm = playing ? age*tau*3/duration : 0;
    const power = playing ? Math.min(1,age*7,(duration-age)*5) : 0;
    if (playing && beat<5 && age>(beat+1)*duration/6) {
      beat++;
      audio.material((['rubber','water','rattle','metal'] as const)[selected[2]],beat%2 ? .62:.44);
    }
    const bob = still?0:.055*sin(now*2.37);
    const feetAge = t-rows[2].start;
    const dance = still?0:Math.max(power,pulse(feetAge/.917));
    const step = playing?rhythm:feetAge*tau/.866;
    const roll = selected[2]===2;
    const spring = selected[2]===3;
    const flying = selected[1]===1 || selected[1]===0;
    const stride = dance*sin(step);
    const travel = roll?sin(step*.5)*dance*.648:stride*(selected[2]===1 ? .473:.211);
    const lift = dance*(spring ? .563*abs(sin(step)) : roll ? 0 : .102*abs(sin(step)))
      + (flying && !still ? power*.169*(1-cos(rhythm*2/3)) : 0);
    shadow.position.x = travel; shadow.scale.setScalar(4.63-.83*lift);
    if (t-lookAt>1.6) gaze.set(0,0);
    const follow = still ? 1 : 1-Math.exp(-17*dt);
    eyes.lerp(gaze,follow);
    const mouthAge = playing ? age : t-rows[0].start;
    for (let i=0;i<3;i++) {
      const row = rows[i], since = t-row.start;
      const u = still ? 1 : clamp((t-row.slide)/.303,0,1);
      const local = pulse(since/.882);
      const drive = still ? (playing || since<.52 ? 1:0) : Math.max(power,local);
      const press = row.hold;
      const side = press ? press.side || -Math.sign(press.dx) : 0;
      const drag = press ? clamp(-side*press.dx/rail,0,1) : 0;
      const arc = pulse(u);
      const seat = seats[i]+lift+(i===2?0:bob)-.072*abs(stride);
      for (let k=0;k<4;k++) {
        const piece = row.parts[k], { root:g, slot:s, from } = piece;
        if (s===2) continue;
        const on = s===0;
        const held = press?.side===s;
        // Reveal the swap while a finger is still on the animal. Keep
        // the direction reversible until release. No missed drop zones.
        const leaving = s!==0 && s===-side;
        const focus = on ? 1-drag : leaving ? 0 : drag;
        const size = lerp(mini[i],1,focus)*(held ? .923 : 1)*(leaving ? 1-drag : 1);
        const x = (leaving ? s : s-side*drag)*rail+travel*focus;
        const y = lerp(windows[i]-(i===0&&k===0 ? .13:0),seat,focus);
        const z = lerp(.295,i===2 ? .093:0,focus);
        g.position.set(lerp(from.x,x,ease.out(u)),lerp(from.y,y,u)+.227*arc,
          lerp(from.z,z,u)+.606*arc+(held ? .197:0));
        g.scale.setScalar(Math.max(.001,lerp(piece.size,size,ease.out(u))+.113*arc));
        g.rotation.set(0,0,.074*row.dir*arc);
        pose.t = on ? now : 0;
        pose.gazeX = on ? eyes.x : 0;
        pose.gazeY = on ? eyes.y : 0;
        pose.blink = on && !still ? pulse(((t+.285)%3.897)/.152) : 0;
        pose.drive = on ? drive : 0;
        pose.step = still ? .92 : playing ? rhythm : since*tau/.866;
        pose.talk = on && mouthAge<1 ? (still?1:pulse(mouthAge)*(.66+.34*sin(mouthAge*28))) : 0;
        if (on) {
          g.rotation.z += (i===0 ? .085:i===1 ? .051:0)*stride + (i===0 ? .044*sin(now*2):0);
          if (i===0) {
            g.rotation.y = .146*pose.gazeX + .14*stride;
            g.rotation.x = -.052*pose.gazeY-.132*pose.talk;
          }
          if (i===1 && k===2) g.rotation.y = .32*stride;
        }
        piece.pose(pose);
      }
      left[i].position.z = press?.side===-1 ? -.102 : 0;
      right[i].position.z = press?.side===1 ? -.102 : 0;
      row.hit.position.set(travel,seats[i]+lift+(i===2?0:bob),.59);
    }
    key.position.z = button!=null?-.166:0;
    key.scale.setScalar(button!=null ? .917:still?1:1+.036*sin(t*4.4)+.083*power*abs(sin(rhythm)));
    for (let i=0;i<sparks.length;i++) {
      const m = sparks[i];
      m.visible = playing && (!still || i<6);
      if (!playing) continue;
      const q = still ? .682:(age*.914+i*.437)%1;
      const a = (i%6)*PI/5+(still?0:.14*sin(t*2+i));
      m.position.set(travel*.3+(2.311+q*.372)*cos(a),.858+q*2.482+2.661*sin(a),-.792);
      m.scale.setScalar((still ? .314:power*.418)*sin(q*PI));
      m.rotation.z = selected[1]===1 ? .45*sin(i+q*tau) : q*4.2;
    }
  }
  tick(0,0);
  return {
    down:start, hover:look, up:release, tick,
    move(p) {
      look(p);
      for (const row of rows) if (row.hold?.id===p.id) row.hold.dx=p.dx;
    },
    targets:()=>targets,
    canExplore:()=>sung && time-show>duration,
    hint() {
      if (time-show<duration || next===3) return [targets[0].position];
      return [{x:rail,y:windows[next],z:.37},{x:0,y:seats[next],z:.56}];
    },
  };
}
