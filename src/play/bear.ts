/* Bear's little theatre. All the props are toys in the room, including the controls.
 * Timelines live on the room's clock, so leaving can never play a late sound. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { audio } from '../core/audio';
import { rocking } from '../core/rock';
import { cord, sheet } from '../world/craft';
import { soapFilm } from '../world/film';
import { P, blob, ease, felt, geo, glass, heartGeo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { makeToy, type ToyCtl } from '../world/toys';
import { plume } from './plume';
import { cheeks } from './bear-cheeks';
import { favouriteColour, recall, remember } from './memory';
import { detail, turned } from './network-finish';
import type { Activity, PlayContext, Point, Touch } from './types';

const { sin, cos, PI, abs, max, min } = Math;
const clamp = (x: number, lo = 0, hi = 1) => max(lo, min(hi, x));
const smooth = (s: number, dt: number) => reducedMotion() ? 1 : 1 - Math.exp(-s * dt);
const pulse = (x: number) => sin(PI * clamp(x));
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pink = 0xff3971, blue = 0x1383ff, jade = 0x16dfaa, yellow = 0xffbd0a;
function group(parent: THREE.Object3D, key: string, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  if (key) g.userData.pick = key;
  return g;
}
function dot(c: number, x: number, y: number, z: number, w: number, h = w, d = w) {
  return part(geo.ball(16), plastic(c), x, y, z, w, h, d);
}
function badge(shape: 'star' | 'heart', c: number, x: number, y: number, z: number, size: number) {
  const m = part(shape === 'star' ? starGeo() : heartGeo(), plastic(c, { glow: .15 }), x, y, z, size);
  m.castShadow = false;
  return m;
}
function shade(parent: THREE.Object3D, x: number, radius: number, z = 0) {
  const s = blob(radius); s.position.set(x, .025, z); parent.add(s); return s;
}
function smile(parent: THREE.Object3D, x: number, y: number, z: number, r: number) {
  for (const side of [-1, 1]) {
    const eye = dot(P.ink, x + side * r * .28, y, z, r * .09, r * .12, r * .065);
    eye.add(dot(P.white, -.24, .32, .83,.308));
    parent.add(eye,dot(0xff8f84,x+side*r*.436,y-r*.142,z-.026*r,r*.105,r*.058,r*.055));
  }
  parent.add(part(geo.smile(), plastic(P.ink), x, y - .16 * r, z, r * .14).rotateZ(PI));
}

function crescent(parent: THREE.Object3D, x: number, y: number, z:number, size: number) {
  const moon = group(parent,'',x,y,z), shape = new THREE.Shape();
  shape.moveTo(.18,.8);
  shape.bezierCurveTo(-.33,.424,-.221,-.331,.703,-.315);
  shape.bezierCurveTo(.415,-1.127,-.88,-.836,-.878,.067);
  shape.bezierCurveTo(-.881,.622,-.329,.994,.18,.8);
  const shell = new THREE.ExtrudeGeometry(shape,{depth:.131,bevelSegments:4,bevelSize:.064,bevelThickness:.068});
  moon.add(part(shell,plastic(0xffce28,{glow:.19})),
    part(geo.smile(),plastic(P.ink),-.489,.224,.2,.114).rotateZ(PI),
    dot(0xff8674,-.544,-.018,.201,.106,.062,.035),
    badge('star',P.cream,.51,.284,.117,.529).rotateZ(-.19));
  moon.scale.setScalar(size);
  return moon;
}

type Inlay = [color:number, x:number, y:number, z:number, sx:number, sy?:number, sz?:number, spin?:number];
class Theatre {
  readonly ctx: PlayContext;
  readonly root: THREE.Group;
  readonly bear: ToyCtl;
  readonly rig;
  readonly lips;
  readonly toys: ToyCtl[] = [];
  readonly glints: THREE.Mesh[];
  readonly inlays: THREE.InstancedMesh[] = [];
  readonly eyeCenters;
  readonly base: THREE.Mesh;
  hands?: ReturnType<typeof cheeks>;
  resting = false;
  time = 0;
  idleTime = 0;
  private look = new THREE.Vector2();
  private target = new THREE.Vector2();
  private sparkle = 10;
  private origin = v();

  constructor(ctx: PlayContext) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.bear = this.toy(1, 'bear', 2.84);
    this.base = shade(this.root, 0, 1.66);
    this.rig = this.bear.bear!;
    this.eyeCenters = this.rig.eyes.map(eye=>eye.position.clone());
    this.lips = group(this.rig.head, '', 0, -.125, .418);
    this.lips.add(dot(0x67213c, 0, 0, 0, .072, .058, .017), dot(0xff7397, 0, -.026, .013, .046, .022, .006));
    this.lips.visible = false;
    // A bounded pool, even if little fingers drum as fast as they can.
    this.glints = Array.from({ length: 8 }, (_, i) => {
      const m = badge(i % 2 ? 'heart' : 'star', i % 2 ? pink : yellow, 0, 0, 0, .2);
      m.visible = false; this.root.add(m); return m;
    });
  }
  // Stitches, patchwork and little studs stay one draw per material and parent.
  inlay(parent: THREE.Object3D, details: Inlay[], shape: THREE.BufferGeometry = geo.ball(8),
    material: THREE.Material = felt(0xffffff)) {
    const mesh=new THREE.InstancedMesh(shape,material,details.length);
    const stamp=new THREE.Object3D(), tint=new THREE.Color();
    details.forEach(([c,x,y,z,w,h=w,d=w,angle=0],i)=>{
      stamp.position.set(x,y,z);stamp.scale.set(w,h,d);stamp.rotation.z=angle;
      stamp.updateMatrix();mesh.setMatrixAt(i,stamp.matrix);mesh.setColorAt(i,tint.setHex(c));
    });
    parent.add(mesh); this.inlays.push(mesh); return mesh;
  }
  toy(type: number, key: string, size: number, x = 0, y = 0, z = 0, parent: THREE.Object3D = this.root) {
    const toy = makeToy(type, { poseable: key === 'bear' });
    toy.root.userData.playType = type;
    toy.root.userData.pick = key; toy.root.scale.setScalar(size); toy.root.position.set(x, y, z);
    parent.add(toy.root); this.toys.push(toy); return toy;
  }
  eyes(aperture: number) {
    for (const e of this.rig.eyes) e.scale.y = e.scale.x * max(.12, aperture * 1.25);
  }
  mouth(size: number) {
    this.lips.visible = size > .08; this.rig.smile.visible = !this.lips.visible;
    this.lips.scale.set(.9 + size * .18, max(.01, size), 1);
  }
  paws(l: number, r = l) { this.rig.left.rotation.z = -l; this.rig.right.rotation.z = r; }
  pointOn(node: THREE.Object3D, x = 0, y = 0, z = 0) {
    return this.root.worldToLocal(node.localToWorld(v(x, y, z)));
  }
  aim(p: Point) {
    this.idleTime = 0;
    this.gaze(p.x, p.y);
  }
  gaze(x: number, y: number) {
    this.target.set(clamp((x - this.bear.root.position.x) / 2.4, -1, 1), clamp((y - 2.6) / 2.2, -1, 1));
  }
  burst(x: number, y: number, z = .5) {
    this.origin.set(x, y, z); this.sparkle = 0;
  }
  tick(t: number, dt: number) {
    this.time = t; this.idleTime += dt;
    const still = reducedMotion();
    if (this.idleTime > 2 && !this.ctx.guiding?.()) {
      const guest = this.ctx.visitor?.();
      if (guest) this.gaze(guest.x,guest.y);
      else if (this.ctx.id !== 4) this.target.set(0,0);
    }
    if (this.hands?.held) this.target.set(0, 0);
    this.look.lerp(this.target, smooth(10, dt));
    for (const toy of this.toys) if (toy.root.visible) toy.tick(still ? 0 : t, dt);
    const { head, eyes } = this.rig;
    this.rig.left.rotation.z = -.6;
    head.rotation.y = head.rotation.y * .35 + this.look.x * .31;
    head.rotation.x -= this.look.y * .21;
    for (let i = 0; i < eyes.length; i++) {
      const home = this.eyeCenters[i];
      const x = home.x + this.look.x * .024, y = home.y + this.look.y * .018;
      // Slide glass eyes around the face, following its curvature.
      eyes[i].position.set(x,y,home.z + .94*(home.x*home.x-x*x) + 1.37*(home.y*home.y-y*y));
    }
    if (this.sparkle < 1) {
      this.sparkle = min(1, this.sparkle + dt * 1.32);
      const k = still ? .22 : this.sparkle;
      this.glints.forEach((m, i) => {
        m.visible = this.sparkle < (still ? .35 : 1);
        const a = 2 * PI * i / this.glints.length + .22;
        m.position.copy(this.origin);
        m.position.x += cos(a) * (.5 + k * 2.6);
        m.position.y += sin(a) * (.6 + k * 1.2) + k * (1.95 - k * 1.45);
        m.position.z += .7 + .12 * (i % 3);
        m.rotation.z = a * .09 + (i % 2 ? -.45 : .45) * k;
        m.scale.setScalar(.34 * (1 - k * k));
      });
    }
  }
}

export function bear(ctx: PlayContext): Activity {
  const a = new Theatre(ctx);
  const play = ({
    1: pats, 2: peekaboo, 3: bedtime, 4: tickle, 5: follow, 6: sneeze,
    7: pals, 8: pocket, 22: hats, 27: echo,
  }[ctx.id] ?? pats)(a);
  const hands = a.hands = ctx.id === 1 || ctx.id === 4 ? cheeks(a.rig, play) : undefined;
  let chew=10, hiccup=false, snack=false;
  let hiccups: THREE.Object3D[] | undefined;
  function taste(dt:number) {
    if (chew>2.21) return;
    const before=chew;chew+=dt;
    const still=reducedMotion();
    const gulp=pulse(chew/.5);
    const hic=pulse((chew-.46)/.41)+.76*pulse((chew-.97)/.36)+.51*pulse((chew-1.44)/.34);
    if (hiccup) {
      if (!hiccups) hiccups=[pink,blue,yellow].map((color,i)=>{
        const m=detail(a.root,'hiccup-'+i,g=>{
          g.add(dot(color,-.132,0,0,.241,.164,.092).rotateZ(.335),
            part(geo.cyl(.059,.059,.703,10),plastic(color),.044,.356),
            dot(color,.162,.633,0,.217,.109,.092).rotateZ(-.52),
            dot(P.white,-.202,.064,.066,.061,.025,.015));
        });
        m.name='musical-hiccup';
        return m;
      });
      for(let i=0;i<3;i++){
        const when=[.51,1.01,1.486][i];
        if (before<when && chew>=when) audio.material('rubber',1-i*.14);
        const n=hiccups[i], u=clamp((chew-when)/.691);
        n.visible=u>0 && u<1;
        if(!n.visible)continue;
        const side=i===1?-1:1;
        const origin=a.pointOn(a.rig.head,0,-.117,.493);
        n.position.set(origin.x+side*(still?1.3:2.1*u),origin.y+(still?.86:1.36*u+.35*sin(u*PI)),origin.z+.18);
        n.scale.setScalar(still?.81:Math.pow(sin(PI*u),.45));
        n.rotation.z=side*(still?.29:.49*sin(PI*2*u));
      }
    }
    if(chew<.5 || hiccup) {
      const amount=max(gulp,hiccup?hic:0);
      if (amount>.072) a.mouth(amount);
      else if (a.lips.visible) a.mouth(0);
      if (!still) {
        a.rig.head.rotation.x-=.27*amount;
        a.bear.body.scale.y*=1+.088*amount;
        a.paws(.7+.94*amount);
        a.rig.tie.rotation.z+=.28*amount;
      }
    }
    if (before<.5 && chew>=.5 && !hiccup) {
      a.mouth(0); a.ctx.sound(snack?'giggle':'sneeze');
    }
  }
  return {
    ...play,
    lendCrown(borrowed) {
      if (ctx.id!==1) return;
      a.rig.crown.visible = !borrowed;
      return a.rig.crown;
    },
    receive:kind=>({
      action:'bite',size:.894,
      to(out){a.rig.head.localToWorld(out.set(0,-.134,.533));},
      onLand() {
        hiccups?.forEach(n=>n.visible=false);
        hiccup=kind==='trumpet';
        snack=['apple','cone','heart','carrot','radish','turnip'].includes(kind);
        chew=0;
        audio.material(snack?'water':'plush',.83);
        a.bear.squash(.57);
        if (snack) a.burst(0,3.66,1.23);
      },
    }),
    down(p) { a.aim(p); if (!hands?.down(p)) play.down?.(p); },
    move(p) { a.aim(p); if (!hands?.move(p)) play.move?.(p); },
    up(p,cancelled) {
      // A third finger can be holding a button while both cheeks are
      // pulled. Always release its grip, even if the gesture took over.
      const captured = hands?.up(p,cancelled);
      play.up?.(p,cancelled || !!captured);
    },
    hover(p) { a.aim(p); play.hover?.(p); },
    cheekHint: hands ? () => {
      const pose = a.bear.root.rotation;
      if (!a.resting && abs(pose.z)<.2 && cos(pose.y)>.84) return hands.hint();
    } : undefined,
    tick(t, dt) {
      a.tick(t, dt); play.tick(t, dt); taste(dt);
      const pull = hands?.step(dt);
      if (pull) {
        a.paws(.67 + 1.12*pull);
        a.eyes(1 + .23*pull);
        a.rig.tie.rotation.z -= .21*pull;
        a.bear.body.scale.y *= 1 - .066*pull;
      }
    },
    dispose() {
      play.dispose?.();
      for (const mesh of a.inlays) mesh.dispose();
      for (const toy of a.toys) toy.dispose();
    },
  };
}

// A laugh has raised cheeks and a wide, curved mouth. Keep the round mouth for yawns.
function giggle(a: Theatre) {
  const lids = detail(a.rig.head, 'bear-lids', g => {
    for (const s of [-1, 1]) {
      const ink = 0x301936;
      g.add(cord(ink, .012, [[s * .1, .047, .363], [s * .132, .079, .358],
        [s * .164, .086, .35], [s * .194, .076, .34], [s * .22, .048, .331]], 12),
        dot(ink, s * .1, .047, .363, .012), dot(ink, s * .22, .048, .331, .012));
    }
  }, 'rubber');
  const grin = detail(a.rig.head, 'bear-grin', g => {
    const shape = new THREE.Shape();
    shape.moveTo(-.089, .029);
    shape.quadraticCurveTo(0, .009, .089, .029);
    shape.bezierCurveTo(.074, -.071, -.074, -.071, -.089, .029);
    const face = new THREE.ExtrudeGeometry(shape, {
      depth: .009, bevelSize: .005, bevelThickness: .005, bevelSegments: 2, curveSegments: 12,
    });
    g.add(part(face, plastic(0x56162e)), dot(0xff7490, 0, -.026, .014, .052, .018, .005));
  }, 'rubber');
  grin.position.set(0, -.135, .417);
  grin.visible = lids.visible = false;
  return (amount: number) => {
    lids.visible = amount > .28;
    for (const eye of a.rig.eyes) eye.visible = !lids.visible;
    grin.visible = amount > .1;
    a.rig.smile.visible = !grin.visible;
    grin.scale.set(.9 + .27 * amount, .51 + .62 * amount, 1);
  };
}

/** A little glass bubble inflates from the nose on each outbreath.
 * The two glints sit on the surface, so they follow the head and light. */
function snooze(a: Theatre) {
  const bubble = group(a.rig.head,'');
  bubble.name = 'breath';
  bubble.visible = false;
  return (amount:number, t:number) => {
    bubble.visible = amount > .01;
    if (!bubble.visible) return;
    // Three compiles even hidden materials on the first frame. Let the
    // little iridescent shell wait for the first nap, away from input.
    if (!bubble.children.length) {
      const shell = part(geo.ball(22),glass(0x6adfff,.61));
      shell.castShadow = shell.receiveShadow = false;
      bubble.add(shell, dot(P.white,-.38,.47,.77,.238,.136,.065).rotateZ(.65),
        dot(P.white,.38,-.67,.62,.119,.087,.054));
    }
    const breath = reducedMotion() ? .61 : .5+.5*sin(t*2.39);
    const r = (.052+.072*breath)*amount;
    bubble.position.set(.044+.82*r, -.055+.21*r,.445+.7*r);
    bubble.scale.setScalar(r);
    a.bear.body.scale.y *= 1 + (.5-breath)*.047*amount;
    a.rig.tie.rotation.z -= .12*amount*breath;
  };
}

// The two little preferences on the heart and turn buttons live on this device.
function pats(a: Theatre): Activity {
  const key = 'pippop.pats';
  const grin = giggle(a);
  let pats = 0, turns = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    pats = clamp(Number(saved[0]) || 0, 0, 999); turns = clamp(Number(saved[1]) || 0, 0, 3);
  } catch { /* still playable when storage is disabled */ }
  const welcome = pats > 0;
  const goggles = group(a.rig.head, 'bear', 0, .061, .375);
  const strap = new THREE.TorusGeometry(.386,.025,8,32,PI*1.56);
  const band = part(strap, felt(0x164b91),0,0,-.367,1.104,1,2.04);
  band.rotation.set(PI/2,0,PI*.72);
  goggles.add(band);
  for (const side of [-1, 1]) {
    const lens=group(goggles,'',side * .149,0,.009);
    lens.rotation.y=side*.19;
    lens.add(part(geo.ring(.111,.029,32),plastic(blue)),
      part(geo.ring(.097,.009,32), plastic(0x75e3ff),0,0,.02),
      part(geo.disc(.09,24),plastic(0x36dfff,{opacity:.145}),0,0,.026),
      dot(P.white,-.036,.063,.03,.026,.009,.005).rotateZ(.44));
    goggles.add(part(geo.capsule(.029,.116),plastic(0x164b91),side*.315,0,-.079).rotateX(PI/2).rotateZ(side*.69),
      dot(yellow,side*.282,0,-.018,.03,.036,.027));
  }
  goggles.add(part(geo.box(.071, .038, .038), plastic(yellow), 0, .01, 0));
  const buttons = [-1, 1].map(side => {
    const b = group(a.root, side === 1 ? 'turn' : 'pat', side * 2.89, .87, .3);
    shade(a.root, side * 2.89, .94, .3);
    b.add(dot(P.cream,0,0,0,.91,.91,.409),
      part(geo.ring(.716,.073,48),plastic(side>0?0x1050b8:0xbd1858),0,0,.264),
      dot(side===1?blue:pink,0,0,.23,.721,.721,.352));
    a.inlay(b,Array.from({length:18},(_,i)=>[P.sun,.818*cos(i*PI/9),.818*sin(i*PI/9),.177,.032]),geo.ball(10),plastic(0xffffff));
    if (side < 0) b.add(badge('heart', P.white, 0, .04, .59, .77));
    else {
      b.add(part(new THREE.TorusGeometry(.323, .078, 10, 30, 4.9), plastic(P.white), 0, 0, .555).rotateZ(.42));
      b.add(part(geo.cone(.17, .31, 12), plastic(P.white), .237, -.205, .58).rotateZ(-.94));
    }
    return b;
  });
  const hearts = [-1, 0, 1].map((i) => {
    const m = badge('heart', pink, i * .72, 4.95 - abs(i) * .22, .15, .51);
    a.root.add(m); return m;
  });
  let spin = 0, goal = 0, patAt = -10, turnAt = -10, repeat = 0;
  const save = () => { try { localStorage.setItem(key, JSON.stringify([pats, turns])); } catch { /* private mode */ } };
  function turn(sign: number) {
    turns = min(3, turns + 1); turnAt = a.time;
    goal = Math.round(spin / (2 * PI)) * 2 * PI + sign * 2 * PI;
    audio.chime('whoosh'); save();
  }
  function pat() {
    repeat = a.time - patAt < .71 ? repeat+1 : 0;
    patAt = a.time; pats++; save();
    a.bear.squash(.41); a.burst(0, 3.28, 1.3);
    if (pats % 3 === 0) a.ctx.sound('giggle');
    else if (repeat) audio.material('plush',min(1,.52+.14*repeat));
    else audio.chime('hug');
  }
  let hand: { id: number; key: string; spun: boolean; rubbed: boolean } | null = null;
  return {
    down(p) {
      hand ??= { id: p.id, key:p.key, spun: false, rubbed: false };
      if (p.key === 'turn' || p.key === 'pat') audio.material('rubber',.4);
    },
    move(p) {
      if (!hand || hand.id !== p.id || hand.spun) return;
      if (abs(p.dx) > .68 && abs(p.dx) > abs(p.dy)) {
        turn(Math.sign(p.dx)); hand.spun = true;
      } else if (a.time - patAt > .34 && abs(p.dy) > .22) {
        pat(); hand.rubbed = true;
      }
    },
    up(p, cancelled) {
      if (!hand || hand.id !== p.id) return;
      if (!cancelled && !hand.spun && !hand.rubbed) {
        if (p.key === 'turn' || p.x > 2) turn(1); else pat();
      }
      hand = null;
    },
    tick(t, dt) {
      const love = pulse((t - patAt) / .86), greet = welcome ? pulse(t / 2.3) : 0;
      const u = reducedMotion() ? 0 : pulse((t - turnAt) / .83);
      // Mirror a run of pats, alternating paws. Tapping either button
      // again immediately takes back the beat.
      const answer = repeat && !hand && !reducedMotion() ? pulse((t-patAt-.66)/.52) : 0;
      spin += (goal - spin) * smooth(5.4, dt);
      a.bear.root.rotation.y = spin;
      a.bear.root.position.y = .44 * u;
      a.rig.head.rotation.x += (.44 * greet + .24 * love + .18*answer);
      a.rig.crown.rotation.z += sin(spin)*u*.31;
      goggles.visible = turns >= 3;
      grin(pats % 3 === 0 ? love : 0);
      if (love > .15) { a.eyes(.12); a.paws(1.1 + love); }
      if (answer > .001) {
        const side = repeat % 2 ? 1 : -1;
        a.paws(.65 + (1-side)*.83*answer, .65 + (1+side)*.83*answer);
        a.rig.head.rotation.z -= .23*side*answer;
        if (answer > .55) a.rig.eyes[side > 0 ? 1 : 0].scale.y *= .14;
      }
      buttons[0].scale.setScalar(1 - love * .21); buttons[1].rotation.z = spin;
      if (hand?.key === 'pat') buttons[0].scale.z = .71;
      buttons[1].scale.z = hand?.key === 'turn' ? .71 : 1;
      hearts.forEach((m, i) => {
        m.visible = pats > 0 && (pats - 1) % 3 >= i;
        m.rotation.z = .13 * sin((reducedMotion() ? 0 : t) * 3 + i);
      });
    },
    // Pat the bow so the hand leaves both eyes and the smile visible.
    hint: () => pats > 1 && turns < 3 ? [a.pointOn(buttons[1], 0, 0, .58)] : [a.pointOn(a.rig.tie, 0, -.06, .05)],
  };
}

function peekaboo(a: Theatre): Activity {
  const blanket = group(a.root, 'blanket', 0, .01, 1.42);
  blanket.add(part(geo.box(6.4,3.98,.27,.13),felt(0x7554c3),0,2));
  const stars:Inlay[]=[],hearts:Inlay[]=[],patches:Inlay[]=[],stitches:Inlay[]=[];
  for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
    const x=i*1.242,y=.701+1.265*j;
    const color=[0x6b51cc,0x9584f8,0x8761e9,0x7a77ec][(i+2+j*3)%4];
    patches.push([color,x,y,.097,1]);
    if(i && (j!==1 || abs(i)>1)) {
      const star=(j+i)%2;
      (star?stars:hearts).push([star?0xffdb7a:0xffa5de,x,y,.305,.548,.548,.302,.16*i]);
    }
    for(let k=0;k<5;k++){
      if(j<2) stitches.push([0xc7b9ff,x-.48+k*.24,y+.549,.247,.072,.017,.023]);
      if(i<2) stitches.push([0xc7b9ff,x+.534,y-.48+k*.24,.254,.017,.072,.023]);
    }
  }
  a.inlay(blanket,patches,new RoundedBoxGeometry(1.241,1.266,.354,2,.171));
  a.inlay(blanket,stitches);
  const badges=[a.inlay(blanket,stars,starGeo()),a.inlay(blanket,hearts,heartGeo())];
  const embroidery=group(blanket,'',0,1.876,.294);
  crescent(embroidery,-.098,.074,0,.932);
  const fluff:Inlay[]=[];
  for(let i=0;i<5;i++)fluff.push([i===0||i===4?0xcbefff:P.cream,(i-2)*.327+.27,-.576,.242,
    .316,.371-.099*abs(i-2),.125]);
  a.inlay(embroidery,fluff,geo.ball(14));
  for(const side of [-1,1])blanket.add(part(geo.capsule(.082,3.84),felt(0xf9a0df),side*3.115,2,.147));
  const hem = group(a.root, 'blanket', 0, 4, 1.44);
  hem.add(part(geo.box(6.59, .36, .49, .17), plastic(0xff8fc1)));
  a.inlay(hem,Array.from({length:13},(_,i)=>[P.cream,(i-6)*.495,-.21,.241,.275,.224,.116]),geo.ball(16));
  const tab = group(hem, '', 0, -.47, .454);
  tab.add(dot(P.white, 0, 0, 0, .61, .61, .17), dot(pink, 0, 0, .08, .51, .51, .19));
  for (const s of [-1, 1]) tab.add(part(geo.capsule(.057, .282), plastic(P.white), s * .125, 0, .29).rotateZ(s * -.85));
  const paws = [-1, 1].map(s => {
    const paw = detail(hem, 'peek-grip', g => {
      g.add(dot(0xc9793b, 0, .059, -.145, .359, .332, .316),
        dot(0xc9793b, 0, .002, .021, .336, .322, .247),
        dot(0xffdfa8, 0, .06, .227, .137, .115, .043));
      for (const i of [-1, 0, 1]) {
        g.add(dot(0xffdfa8, i * .113, -.122 + i * i * .017, .225, .042, .055, .03));
      }
    }, 'plush');
    paw.position.x = 1.52 * s; paw.rotation.z = s * .18;
    return paw;
  });
  const grin = giggle(a);
  const guest = a.toy(1, 'pal', 2.43, 1.36, 0, -.42); guest.root.visible = false;
  const secondShadow = shade(a.root, 1.36, 1.2, -.42);
  let cover = 1, target = 1, reveals = 0, until = 0, together = false;
  let opened = -10, hidden = 0, peek = 0, sag = 0;
  let pull: { id: number; from: number; moved: boolean; tilt:number } | null = null;
  function reveal() {
    target = 0; reveals++; opened = a.time; until = a.time + (together ? 2.45 : 3.1);
    a.ctx.sound('giggle'); a.bear.squash(.38); a.burst(0, 4.14, .5);
  }
  function hide() { target = 1; hidden = a.time; audio.chime('whoosh'); }
  return {
    down(p) {
      pull ??= { id: p.id, from: cover, moved: false, tilt:0 };
      if (p.key==='blanket') audio.material('plush',.43);
    },
    move(p) {
      if (!pull || p.id !== pull.id || (!pull.moved && abs(p.dy) < .36)) return;
      pull.moved = true; cover = clamp(pull.from + p.dy / 3);
      pull.tilt = clamp(p.x*p.dy*.053,-.13,.13);
    },
    up(p, cancelled) {
      if (!pull || p.id !== pull.id) return;
      const moved = pull.moved;
      pull = null;
      if (cancelled) return;
      if (moved && abs(p.dy) < .3) return;
      if (moved ? p.dy < 0 : target > .5) reveal(); else hide();
    },
    tick(t, dt) {
      const still = reducedMotion();
      if (!pull && target === 0 && t > until) hide();
      if (!pull?.moved) cover += (target - cover) * smooth(10, dt);
      if (cover > .986 && target === 1) together = reveals % 3 === 1;
      // The paws hook over the hem. A brief peek invites the child to pull it down.
      const grip = clamp((cover - .73) / .23);
      const invite = still || pull ? 0 : pulse(((t - hidden) % 5.4 - .87) / 1.38) ** 2;
      peek += (invite * grip - peek) * smooth(13, dt);
      // The corner being pulled dips first. Registered to one pivot so
      // the paw, the fabric and the pink piping stay stitched together.
      sag += ((pull?.tilt ?? 0)-sag)*smooth(pull ? 18 : 10,dt);
      const wiggle = still ? 0 : sin(t * 12) * .014 * grip + sag*clamp(cover*3);
      const h = 1.04 + 3.38 * cover - .61 * peek;
      for (let i=0;i<paws.length;i++) {
        const paw=paws[i];
        paw.visible = grip > .01;
        const curl = pull ? .55 : invite*pulse(clamp((t-hidden-.86)%5.4/.68-.6*i));
        paw.scale.set(max(.001,grip*(1+.12*curl)),max(.001,grip*(1-.18*curl)),max(.001,grip));
        paw.position.set(paw.position.x, .057-.054*curl, .33 - .55 * (1 - grip));
      }
      const jump = still ? 0 : pulse((t - opened - .09) / .63);
      grin(target === 0 ? pulse((t - opened - .08) / .9) : 0);
      guest.root.visible = secondShadow.visible = together && cover < .975;
      const split = together ? ease.inOut(clamp((1 - cover) * 2.5)) : 0;
      a.bear.root.position.set(-1.29 * split, .49 * grip + .59 * peek + .32 * jump, -.45);
      a.base.position.x = a.bear.root.position.x;
      // Fold the appliqué behind the hem as the quilt bunches at Bear's feet.
      embroidery.scale.setScalar(clamp((cover-.22)*2.4,.001,1));
      for(const badge of badges) badge.visible=cover>.28;
      blanket.scale.y = h / 4; hem.position.y = h; tab.rotation.z = (1 - cover) * PI;
      blanket.rotation.z = hem.rotation.z = wiggle;
      hem.position.x=-sin(hem.rotation.z)*h;
      if (together) {
        const turn = still ? 0 : pulse((t - opened) / 2.45);
        guest.root.rotation.y = -.71 * turn;
        a.bear.root.rotation.y = .71 * turn;
        guest.root.position.y = still ? 0 : .41 * pulse((t - opened - .34) / .63);
        a.paws(1.76 + .45 * jump);
      } else { a.bear.root.rotation.y = 0; a.paws(1.53 + cover * .8 + .66 * jump); }
    },
    hint: () => target ? [a.pointOn(tab), { x: 0, y: .73, z: 1.94 }] : [a.pointOn(tab)],
  };
}

function bedtime(a: Theatre): Activity {
  const duck = a.toy(11, 'duck', 1.87, -2.65, .52, .38);
  const pig = a.toy(18, 'pig', 1.82, 2.6, .52, .38);
  const sun = a.toy(22, 'sun', 1.54, 2.63, 2.78, -1.33);
  a.bear.root.scale.setScalar(2.25); a.bear.root.position.y = .48;
  const friends = [a.bear, duck, pig, sun];
  const bubble = snooze(a);
  const lids = friends.map(c => c.eyes.map(eye => {
    const { x, y, z } = eye.position, r = eye.scale.x;
    const lid = part(geo.smile(), plastic(0x341832), x, y + .24 * r, z + .26 * r, r, .62 * r, r)
      .rotateY(Math.sign(x) * .36).rotateZ(PI);
    lid.visible = lid.castShadow = false; eye.parent!.add(lid); return lid;
  }));
  function sleepy(i: number, closed: boolean) {
    friends[i].look({ sleep: closed });
    lids[i].forEach((lid, j) => { lid.visible = closed; friends[i].eyes[j].visible = !closed; });
  }
  const moon=crescent(a.root,-2.76,4.38,-.78,1.075);
  moon.userData.pick='moon';
  const stars = Array.from({ length: 11 }, (_, i) => {
    const m = badge('star', i % 2 ? P.sun : P.white, i * .74 - 3.7, 4.5 + .88 * sin(i * 2.11), -1.9, .32);
    a.root.add(m); return m;
  });
  const pillows = [pink, blue, jade];
  const cushion = new RoundedBoxGeometry(2.21,.56,1.94,4,.275);
  const p = cushion.getAttribute('position');
  for(let j=0;j<p.count;j++) {
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const dimples=.24*Math.pow(abs(x*z),2);
    p.setY(j,y*(1-dimples)-.065*(1-min(1,x*x+z*z)));
    p.setZ(j,z*(1+.054*x*x));
  }
  cushion.computeVertexNormals();
  for (const [i, toy] of friends.entries()) {
    const { x, z } = toy.root.position;
    if (i === 3) {
      a.inlay(a.root,Array.from({length:5},(_,j)=>[P.white,x+(j-2)*.443,2.72,z+.18,.479,.46-.119*abs(j-2),.55]),geo.ball(16));
    } else {
      const pillow = group(a.root, toy.root.userData.pick, x, .29, z);
      pillow.add(part(cushion,felt(pillows[i])));
      const seam=new THREE.CatmullRomCurve3([v(-1.06,0,-.93),v(-1.126,0,0),v(-1.06,0,.93),
        v(-.74,0,1.02),v(0,0,.998),v(.74,0,1.02),v(1.06,0,.93),v(1.126,0,0),v(1.06,0,-.93),
        v(.74,0,-1.02),v(0,0,-.972),v(-.74,0,-1.02)],true);
      pillow.add(part(new THREE.TubeGeometry(seam,56,.035,6,true),felt(P.cream)));
      a.inlay(pillow,Array.from({length:11},(_,j)=>{
        const x=(j-5)*.166;return [P.cream,x,.125,.951+.043*x*x,.056,.017,.035];
      }));
      shade(a.root, x, 1.62, z);
    }
  }
  let order: number[] = [], start = 0, index = 0, night = false, bearAsleep = false;
  function wake() {
    friends.forEach((c, i) => { sleepy(i, false); c.squash(.48); });
    a.ctx.sky(); order = []; index = 0; night = bearAsleep = false;
    audio.chime('wake'); a.burst(1, 3, .5);
  }
  function startYawning(p: Touch) {
    if (night) return wake();
    if (order.length) { start = min(start, a.time - .81); return; }
    const pick = friends.findIndex(c => c.root.userData.pick === p.key);
    const first = pick < 0 || pick === 3 ? 0 : pick;
    order = [first, (first + 1) % 3, (first + 2) % 3, 3];
    start = a.time; audio.chime('nap');
  }
  return {
    down: startYawning,
    tick(t) {
      if (order.length && !night) {
        const i = order[index], c = friends[i];
        const k = pulse((t - start) / .98);
        c.body.scale.y *= 1 + .12 * k;
        c.body.rotation.z = -.12 * k;
        for (const e of c.eyes) e.scale.y *= 1 - .89 * k;
        if (c === a.bear) { a.mouth(k); a.paws(.52 + 1.58 * k); a.rig.head.rotation.x -= .21 * k; }
        if (t - start >= .98) {
          sleepy(i, true); c.body.rotation.z = .22;
          if (c === a.bear) { a.mouth(0); a.paws(.55); bearAsleep = true; }
          index++; start = t;
          if (index === order.length) {
            night = true; a.ctx.sky(0x364488); audio.chime('nap');
          } else audio.chime('boop');
        }
      }
      // Sleeping toys pause their idle animation so hold the head in its resting pose.
      if (bearAsleep) a.rig.head.rotation.set(.06, -.12, .18);
      bubble(bearAsleep ? 1 : 0, t);
      stars.forEach((m, j) => {
        m.visible = night || j < index * 2;
        m.scale.setScalar(reducedMotion() ? .32 : .28 + .092 * sin(t * 2.9 + j));
      });
    },
    hint: () => night ? [a.pointOn(sun.body, 0, .95)] : [a.pointOn(a.rig.tie, 0, -.06, .05)],
    dispose() { a.ctx.sky(); },
  };
}

function tickle(a: Theatre): Activity {
  const grin = giggle(a);
  const bubble = snooze(a);
  const sleeping = detail(a.rig.head,'bear-nap',g=>{
    for (const s of [-1,1]) g.add(cord(0x311931, .012,
      [[s*.097,.06,.366],[s*.131,.031,.364],[s*.172,.028,.355],[s*.208,.046,.339],[s*.221,.061,.329]],12));
  },'rubber');
  sleeping.visible = false;
  // Swing the handle around the tip so it stays on the ticklish spot.
  const feather = group(a.root, 'feather', 1.8, 3, 1.45);
  const quill = group(feather, '', 0, -1.525);
  plume(quill);
  quill.add(part(geo.capsule(.127, .386), plastic(0xffac14), -.019, -.955, .076),
    part(geo.ring(.123, .037, 20), plastic(P.cream), -.019, -.854, .075).rotateX(PI / 2));
  const tears = [-1, 1].map(s => {
    const m = dot(0x42d6ff, .238 * s, .024, .33, .032, .05, .031);
    m.add(dot(P.white, -.23, .32, .86, .246, .19, .22));
    a.rig.head.add(m); return m;
  });

  const meter = group(a.root, '', -3.03, 0, .12);
  const count = 5;
  const level = (i: number) => .8 + i * .709;
  detail(meter, 'tickle-gauge', g => {
    g.add(turned(0xffb229, [[0, .031], [.604, .031], [.66, .095], [.66, .16], [.552, .324], [.49, .35], [0, .35]]),
      part(geo.ring(.616, .033, 30), plastic(P.cream), 0, .191).rotateX(PI / 2),
      part(geo.box(1.047, 3.917, .38, .18), plastic(0xffae2d), 0, 2.163),
      part(geo.box(.925, 3.756, .228, .11), plastic(0xff9cbb), 0, 2.17, .14));
    for (let i = 0; i < count; i++) g.add(badge('heart', 0xb82d61, 0, level(i), .267, .628));
  }).castShadow = true;
  const on = plastic(0xff1550, { glow: .14 }), off = plastic(P.cream, { glow: .12 });
  const hearts = Array.from({ length: count }, (_, i) => {
    const m = badge('heart', P.cream, 0, level(i), .314, .55);
    meter.add(m); return m;
  });
  let laughs = 0, last = -10, since = -10, voice = -10;
  let borrowing = false;
  let rolled = false, restAt = Infinity, woke = -10, brushes = 0;
  const curious = new THREE.Vector2(), grip = v();
  let leftReach = 0, rightReach = 0, leftAngle = 1, rightAngle = 1;
  function wake() {
    if (a.time > restAt + .5) {
      woke = a.time;
      a.burst(.28,4.43,.64);
    }
    restAt = Infinity;
  }
  function watch(p:Point) {
    curious.set(p.x,p.y);
  }
  const spot = new THREE.Vector2();
  let brush: { id: number; moved: boolean; over: boolean; next: number; tickled: boolean } | null = null;
  const onBear = (p: Touch) => abs(p.x) < 1.94 && p.y > -.4 && p.y < 4.42;
  const brushAt = (p: Touch) => ({ id: p.id, moved: false, over: true, next: a.time + .09, tickled: false });
  function aim(x: number, y: number) {
    // When the tip reaches an ear, let the handle hang to that side of the grin.
    if (y > 2.25 && abs(x) < .88) x = x < -.26 ? -.88 : .88;
    spot.set(clamp(x, -3.17, 2.5), clamp(y, .9, 4.96));
  }
  function laugh() {
    if (!brush || laughs === count) return;
    wake();
    if (a.time - last > .51) since = a.time;
    brush.tickled = true;
    laughs++; last = a.time;
    brush.next = laughs === count ? Infinity : last + .36;
    if (laughs === count) {
      rolled = true; restAt = last + 2.61;
      a.burst(0, 4.58, .7);
    }
    // The giggle is a full second long. Keep a fluttering finger from stacking voices.
    if (last - voice >= (laughs === count ? .62 : 1.21)) {
      a.ctx.sound('giggle'); voice = last;
    } else audio.material(++brushes % 2 ? 'brush' : 'plush',.5 + laughs*.085);
  }
  return {
    down(p) {
      watch(p);
      // A thumb holding the edge of the screen mustn't own the feather.
      if (laughs === count || (brush && !onBear(p) && p.key !== 'feather')) return;
      wake();
      brush = brushAt(p);
      if (p.key === 'feather') audio.material('brush');
      else if (onBear(p)) audio.material('plush',.33);
      // A tap or a still hand anywhere works, including on the feather itself.
      if (abs(p.x) > 1.58 || p.y < -.2 || p.y > 4.3) spot.set(.08, 1.17);
      else aim(p.x * .79, min(p.y + .32, 3.52));
    },
    move(p) {
      if (laughs === count) return;
      if (p.id !== brush?.id) {
        if (brush?.over || !onBear(p)) return;
        wake();
        brush = brushAt(p);
      }
      watch(p);
      if (!brush.moved && Math.hypot(p.dx, p.dy) < .36) return;
      brush.moved = true;
      brush.over = onBear(p);
      aim(p.x, p.y + .32);
      if (brush.over && a.time - last > .235) laugh();
    },
    hover: watch,
    up(p, cancelled) {
      if (!brush || p.id !== brush.id) return;
      if (!cancelled && !brush.moved && !brush.tickled) laugh();
      brush = null;
    },
    tick(t, dt) {
      const still = reducedMotion();
      if (brush?.over && t >= brush.next) laugh();
      const age = t - last;
      if (laughs === count && age >= 1.3 && age - dt < 1.3) audio.chime('boing');
      if (laughs === count && age >= 1.93) laughs = 0;
      const full = laughs === count;
      const tired = t - restAt;
      a.resting = full || tired>0;
      const yawn = still ? 0 : pulse(tired/1.24);
      const sleepy = still ? Number(tired>0) : ease.inOut(clamp((tired-.55)/.95));
      const surprise = still ? 0 : pulse((t-woke)/.54);
      const stretch = a.hands?.held;
      // When left alone Bear borrows the feather. Its handle really
      // sits in the paw through the lift, the wiggle and the release.
      const idle = a.idleTime;
      const demo = idle%10 - 5.62;
      const borrow = brush || stretch || still || full || tired>0 || a.ctx.guiding?.() ? 0 :
        ease.inOut(clamp(demo/.51)) * (1-ease.inOut(clamp((demo-1.37)/.58)));
      borrowing = borrow > .02;
      a.resting ||= borrowing;
      const wiggle = borrow * sin(demo*10.5);
      if (idle > 2 && !brush && !a.ctx.guiding?.()) a.gaze(feather.position.x*.71,feather.position.y);

      // Track a finger as it approaches. Reach up with the nearer arm
      // and lean into the touch before the laugh takes over.
      const xGap = abs(curious.x)-.86, yGap = curious.y-1.53;
      const nearby = !stretch && !full && !borrow && idle < 1.37 && tired < 0 &&
        abs(curious.x) > .29 && xGap*xGap+yGap*yGap < 2.41;
      const paw = nearby ? Math.sign(curious.x) : 0;
      const lift = smooth(17,dt);
      if (paw) {
        const angle = clamp(Math.atan2(max(.17,xGap),-yGap),.21,2.59);
        if (paw<0) leftAngle += (angle-leftAngle)*lift;
        else rightAngle += (angle-rightAngle)*lift;
      }
      leftReach += (Number(paw<0)-leftReach)*lift;
      rightReach += (Number(paw>0)-rightReach)*lift;
      const chuckle = ease.out(clamp((t - since) / .14)) *
        (1 - ease.inOut(clamp(full ? (age - 1.42) / .49 : (age - .29) / .35)));
      const phase = (t - since) * 17.45;
      const shake = still ? 0 : chuckle * sin(phase) * (.49 + .11 * laughs);

      // Gather, roll onto the left paw, bounce once, then rock back up.
      const fall = full && !still ? ease.inOut(clamp((age - .1) / .51)) *
        (1 - ease.back(clamp((age - 1.3) / .61))) : 0;
      const bounce = full && !still ? .15 * pulse((age - .61) / .26) : 0;
      const roll = 1.48 * fall + .048 * shake + .072*sleepy - .03*borrow;
      a.bear.root.rotation.z = roll;
      a.bear.root.position.set(1.99 * sin(roll), 1.13 * abs(sin(1.48*fall)) + bounce + .093 * abs(shake) + .195*surprise, 0);
      a.bear.body.scale.y *= 1 - .055 * shake * (1 - fall) + .073*yawn - .068*sleepy;
      a.bear.body.scale.x *= 1 + .032 * shake;
      a.base.scale.x = 3.32 + 2 * fall;
      a.rig.head.rotation.z += .12 * shake + .19*sleepy + .083*wiggle;
      a.rig.head.rotation.x += .254*sleepy - .26*yawn - (still ? 0 : .145*chuckle);
      a.rig.head.rotation.y *= 1-sleepy;
      a.rig.crown.rotation.z -= .19 * shake + .083*sleepy + .18*surprise;
      a.rig.tie.rotation.z += .28 * shake;
      const up = .68 + 1.39*yawn - .38*sleepy + 1.21*surprise;
      a.paws(up + .83 * chuckle - 1.77 * fall + .24 * shake, up + 1.14 * chuckle + .31 * shake + borrow+.12*wiggle);
      a.rig.left.rotation.x = -.99 * fall;
      a.rig.left.rotation.z += (-leftAngle-a.rig.left.rotation.z)*leftReach;
      a.rig.right.rotation.z += (rightAngle-a.rig.right.rotation.z)*rightReach;
      a.rig.left.scale.setScalar(1 + .16*leftReach);
      a.rig.right.scale.setScalar(1 + .16*rightReach);
      grin(max(chuckle * (still ? 1 : .96 + .17 * shake),borrow*.19));
      sleeping.visible = sleepy > .52 || yawn > .61;
      if (tired>0) {
        a.mouth(yawn);
        a.eyes(1-.82*yawn);
        for (const eye of a.rig.eyes) eye.visible = !sleeping.visible;
      } else a.lips.visible = false;
      bubble(sleepy,tired);
      for (let i=0;i<tears.length;i++) {
        const m = tears[i];
        m.visible = laughs >= 3 && chuckle > .32;
        m.position.y = .017 - (still ? 0 : .046 * abs(sin(phase * .44 + i)));
        m.rotation.z = i ? .41 : -.41;
      }
      for (let i=0;i<hearts.length;i++) {
        const m = hearts[i];
        const pop = still ? 0 : i === laughs - 1 ? pulse(age / .33) : 0;
        m.material = i < laughs ? on : off;
        m.scale.setScalar(.55 + .114 * pop);
        m.position.z = .314 + .12 * pop;
      }

      const press = !full && !stretch && (brush ? brush.next !== Infinity : age < .38);
      const follow = smooth(press ? 22 : 10, dt);
      const bob = still ? 0 : sin(t * 2.61);
      const x = press ? spot.x + .14 * shake : 1.71 + .32*fall - .31*sleepy;
      const y = press ? spot.y + .21 * shake : 3 + .094*bob + .24*fall - .78*sleepy;
      const angle = y > 2.14 && x < -.65 ? -.14 : clamp(1.53 - y * .276, .37, 1.36);
      const tilt = press ? min(angle + .15 * shake, (3.44 - x) * .41) : .54 + .046*bob - .21*fall + .22*sleepy;
      feather.rotation.z += (tilt - feather.rotation.z) * follow;
      feather.scale.setScalar(feather.scale.x + ((press ? .86 : 1 - .14*sleepy) - feather.scale.x) * follow);
      feather.position.x += (x - feather.position.x) * follow;
      feather.position.y += (max(y, 2.75 * cos(tilt) * feather.scale.x) - feather.position.y) * follow;
      feather.position.z += (1.45-feather.position.z)*follow;
      if (borrow) {
        a.rig.right.localToWorld(grip.set(0,-.168,.186));
        a.root.worldToLocal(grip);
        const angle = .193+.159*wiggle;
        grip.x -= 2.48*.84*sin(angle);
        grip.y += 2.48*.84*cos(angle);
        feather.position.lerp(grip,borrow);
        feather.rotation.z += (angle-feather.rotation.z)*borrow;
        feather.scale.setScalar(feather.scale.x + (.84-feather.scale.x)*borrow);
      }
    },
    hint: () => {
      if (borrowing) return null;
      if (a.time>restAt) return [a.pointOn(a.rig.nose)];
      if (!a.hands?.learned && laughs > 0 && laughs < count && a.time-last<9) return [a.pointOn(a.rig.head,-.254,-.039,.294), { x:-1.95, y:2.68, z:1 }];
      return [a.pointOn(quill, -.019, -.78, .076), a.pointOn(a.bear.body, 0, .331, .355)];
    },
    canExplore: () => rolled,
  };
}

function follow(a: Theatre): Activity {
  const grin = giggle(a);
  const duck = a.toy(11, 'duck', 2.23, -2.66, 0, -.34);
  const pig = a.toy(18, 'pig', 2.13, 2.66, 0, -.34);
  a.bear.root.scale.setScalar(2.44);
  const friends = [duck, a.bear, pig];
  const pairs = friends.map(c => c.eyes.map(e => e.position.clone()));
  for (const x of [-2.66, 2.66]) shade(a.root, x, 1.39, -.34);
  const star = group(a.root, 'star', 0, 4.39, 1.33);
  star.add(badge('star',0xf98413,0,0,0,1.14),badge('star',P.sun,0,0,.068,1.044));
  smile(star,0,.042,.213,.542);
  star.add(dot(P.cream,-.127,.189,.211,.053,.026,.014).rotateZ(.46));
  const path = [pink, yellow, jade, blue, P.plum].map((c, i) => {
    const dot = badge('star', c, 0, 4.39, 1.29, .26 - .028 * i);
    a.root.add(dot); return dot;
  });
  let time = -10, near = -1, all = -10, owner: number | null = null;
  const wave = [-10, -10, -10];
  const tops = [3.26, 4.68, 2.96];
  const greeted = new Set<number>();
  const target = new THREE.Vector2(0, 4.39);
  function closest(x: number) { return x < -1.33 ? 0 : x > 1.33 ? 2 : 1; }
  function track(p: Point) {
    time = a.time;
    target.set(clamp(p.x, -3.68, 3.68), clamp(p.y + .51, .53, 5));
    const i = closest(target.x);
    if (owner == null || near === i) return;
    near = i;
    if (time - wave[i] < .35) return;
    wave[i] = time;
    friends[i].squash(.46);
    greeted.add(i);
    if (greeted.size === friends.length) {
      all = time; greeted.clear();
      a.burst(0, 4.32, .7); a.ctx.sound('giggle');
    } else if (!i) a.ctx.sound('duck');
    else audio.chime(i === 1 ? 'boop' : 'squeak');
  }
  return {
    hover(p) { if (owner == null) track(p); },
    down(p) { if (owner == null) { owner = p.id; near = -1; track(p); } },
    move(p) { if (p.id === owner) track(p); },
    up(p, cancel) {
      if (p.id !== owner) return;
      owner = null; time = a.time;
      if (cancel) near = -1;
    },
    tick(t, dt) {
      const still = reducedMotion();
      if (owner == null && t - time > 2.72 && !still) {
        target.set(3.25 * sin(t * 1.39), 3.12 + 1.55 * cos(t * 1.56)); near = -1;
      }
      // Let the star perch above a friend's face when the hand comes to rest.
      const i = closest(target.x);
      const perch = near === i && target.y > (i === 1 ? 1.85 : .83) ?
        (still ? 1 : ease.out(clamp((t - wave[i]) / .27))) : 0;
      const lift = max(tops[i] - target.y, 0) * perch;
      const hop = still ? 0 : pulse((t - all - .33) / .51);
      const k = smooth(14, dt);
      star.position.x += (target.x - star.position.x) * k;
      star.position.y += (target.y + lift + .51 * hop - star.position.y) * k;
      star.rotation.z = still ? 0 : .17 * sin(t * 3.9) + .29 * pulse((t - wave[i]) / .41);
      let prev: THREE.Object3D = star;
      for (const m of path) {
        m.visible = !still;
        m.position.lerp(prev.position, smooth(18, dt)); prev = m;
      }
      const { x, y } = star.position;
      grin(pulse((t - all) / .94));
      friends.forEach((c, i) => {
        const dx = x - c.root.position.x, turn = clamp(dx / 2, -1, 1), dy = clamp((y - (i === 1 ? 2.52 : 1.51)) / 2, -1, 1);
        const greet = still ? 0 : pulse((t - wave[i] - .09) / .48);
        c.root.position.y = .31 * greet + .51 * hop;
        if (i === 1) {
          c.root.rotation.z = -.15 * turn;
          a.rig.head.rotation.set(-.24 * dy, .44 * turn, -.06 * turn);
          a.paws(.6 + 1.44 * max(hop, greet), .6 + 1.54 * max(hop, greet));
        } else c.root.rotation.set(-dy * .18, turn * .51, -.23 * turn + greet * (i ? -.18 : .18));
        c.eyes.forEach((e, j) => {
          const home = pairs[i][j], d = i === 1 ? .024 : .014;
          e.position.set(home.x + turn * d, home.y + dy * d, home.z + (j ? -turn : turn) * d * .41);
        });
      });
    },
    hint: () => [a.pointOn(duck.root, 0, 1.17), a.pointOn(pig.root, 0, 1.15)],
  };
}

// Show a bit of fabric in the paw during the first breath. Catching the
// sneeze brings both paws up with it. Bow the hem around the muzzle.
function hankie(a: Theatre, grip: THREE.Mesh) {
  const { left, right } = a.rig;
  const cloth = detail(a.bear.body, 'achoo-cloth', g => {
    function fold(u: number, v: number): [number,number,number] {
      const w = 2*u-1;
      return [w*(.233-.068*v), .225*v-.129+.03*(1-v)*cos(4*PI*w)+.061*v*(1-w*w),
        .056-.065*w*w+.028*(1-v)*cos(4*PI*w)];
    }
    g.add(sheet(0x199efa,32,6,fold),sheet(P.cream,32,1,(x,y)=>{
      const p = fold(x,.04*y+.07);
      p[2] += .003;
      return p;
    }),
      badge('heart', pink, 0,.023,.079,.124));
    for (const x of [.15,.23,.77,.85]) for (const y of [.29,.57,.81]) {
      g.add(dot(P.white, ...fold(x,y), .011, .011, .007));
    }
  }, 'silk');
  cloth.add(grip);
  cloth.name = 'hankie'; cloth.userData.pick = 'hankie'; cloth.visible = false;
  function raise(paw: THREE.Group, s: number, lift: number) {
    paw.position.set(s*(.305-.04*lift), .536+.138*lift, .085+.39*lift);
    paw.rotation.z += (s*3.48 - paw.rotation.z)*lift;
  }
  return (lift: number, show: number) => {
    cloth.visible = max(lift,show) > .06;
    cloth.scale.setScalar(lift + 1.074*show*(1-lift));
    cloth.position.set((.469+.129*sin(right.rotation.z))*(1-lift),
      (.468-.18*cos(right.rotation.z))*(1-lift)+.862*lift, .222+.271*lift);
    cloth.rotation.z = -.29*(1-lift);
    raise(left,-1,lift); raise(right,1,lift);
  };
}

// The hat changes edge-on during the somersault. The tilt and landing both
// belong to the crown joint, so the brim follows even a very wiggly Bear.
function sneezeHats(a: Theatre) {
  const joint = a.rig.crown;
  const hats = [
    joint.children[0],
    detail(joint,'party-cone', g => {
      for (let i=0; i<5; i++) {
        g.add(part(geo.cyl(.156-i*.031,.187-i*.031,.064,24), plastic(i%2 ? P.cream : pink), 0,-.012+i*.063));
      }
      g.add(dot(P.sun,0,.271,0,.058),part(geo.ring(.183,.022,24),plastic(yellow),0,-.04).rotateX(PI/2));
    }),
    detail(joint,'froggy-cap', g => {
      g.add(dot(0x21cf74,0,.01,0,.257,.152,.221),
        dot(0x119960,0,-.023,.144,.259,.026,.144));
      for (const s of [-1,1]) {
        g.add(dot(0x2eda7e,s*.107,.118,.05,.079), dot(P.white,s*.107,.125,.086,.068),
          dot(P.ink,s*.098,.126,.145,.034), dot(P.white,s*.098-.01,.136,.177,.011),
          dot(P.pink,s*.13,.042,.179,.031,.016,.008));
      }
      g.add(part(geo.smile(),plastic(P.ink),0,.056,.214,.046).rotateZ(PI));
    }),
  ];
  hats[0].name = 'coronet'; hats[1].name = 'party'; hats[2].name = 'froggy';
  return (round: number, age: number, big: boolean) => {
    const u = reducedMotion() ? 1 : clamp(age/.94);
    const flip = u*u*(3-2*u);
    const which = (round + (flip < .25 ? -1 : 0)) % hats.length;
    for (let i=0; i<hats.length; i++) hats[i].visible = which===i;
    const jump = pulse(u);
    joint.position.y = (which===2 ? .337 : .364) + jump*(big ? .294 : .185);
    joint.position.x = -.015 + jump*(round%2 ? -.19 : .19);
    joint.rotation.x = flip===1 ? 0 : -2*PI*flip;
    joint.rotation.z += jump*.51 + (which===1 ? -.24 : 0);
  };
}

// Each bubble stays within a thumb's reach after the puff. Keep them
// off the face and out of the butterfly's flight path.
function sneezeBubbles(a: Theatre, grips: THREE.Object3D[]) {
  const film = soapFilm();
  const smiles: THREE.Mesh[] = [];
  const bubbles = Array.from({length:6},(_,i)=>{
    const shell = new THREE.Mesh(geo.ball(22),film);
    shell.userData.pick = shell.name = 'puff'+i;
    shell.visible = false; shell.renderOrder = 3;
    if (i<2) smiles.push(detail(shell,'puff-grin',g=>smile(g,0,.094,.52,1.13)));
    a.root.add(shell); grips.push(shell); return shell;
  });
  const origin = v();
  return {
    blow(p: THREE.Vector3, n: number) {
      origin.copy(p);
      bubbles.forEach((m,i)=>{ m.visible=i<n; });
      for (const face of smiles) face.visible = n===6;
    },
    pop(p: Touch, key?: string) {
      const hit = key && bubbles.find(m=>m.visible && m.scale.x>.14 && m.name===key);
      const bubble = hit || bubbles.find(m=>m.visible && m.scale.x>.26 &&
        Math.hypot(m.position.x-p.x*.9,m.position.y-p.y-.19)<m.scale.x+.15);
      if (!bubble) return false;
      bubble.visible = false;
      const {x,y,z}=bubble.position;
      a.burst(x,y,z); audio.chime('pop');
      return true;
    },
    tick(age: number, still: boolean) {
      if (age>5) return;
      film.uniforms.clock.value = still ? 0 : age;
      bubbles.forEach((m,i)=>{
        if (!m.visible) return;
        const step = age - .036*i;
        if (step>4.6) { m.visible=false; return; }
        const k = still ? 1 : ease.out(clamp(step/.86));
        const travel = still ? .46 : clamp(step/4.5);
        const x = i<2 ? 2.42 : i<4 ? 2.69 : 1.36;
        const y = i<2 ? .67 : i<4 ? 2 : .27;
        const r = i<2 ? .596 : i<4 ? .438 : .354;
        m.position.set(origin.x*(1-k) + k*(i%2 ? 1 : -1)*(x+(still?0:.125*sin(3*step+i))),
          origin.y*(1-k) + k*(y+.72*travel), 1.58);
        m.scale.setScalar(max(.001,r*k*(still ? 1 : clamp((4.6-step)/.27))));
      });
    },
  };
}

function sneeze(a: Theatre): Activity {
  const bug = group(a.root, 'flutter', -2.56, 3.92, .81);
  detail(bug,'flutter-body',g=>{
    g.add(dot(P.ink,0,-.092,.085,.131,.345,.106),dot(0xffb03e,0,.171,.161,.205,.198,.165));
    smile(g,0,.206,.318,.232);
    for (const y of [-.099,-.224]) g.add(dot(P.sun,0,y,.191,.112,.03,.027));
    for (const s of [-1,1]) g.add(part(geo.capsule(.02, .22), plastic(P.ink), .093*s,.425,.063).rotateZ(-s*.54),
      dot(P.sun,.166*s,.543,.06,.056));
  });
  const wings = [-1, 1].map(s => {
    const wing = group(bug, '');
    detail(wing, 'flutter:'+s, g=>{
      g.add(dot(0xc32564,s*.366,.196,0,.343,.492,.135).rotateZ(-s*.75),
        dot(0xff5697,s*.365,.196,.041,.307,.447,.119).rotateZ(-s*.75),
        dot(0x7544ce,s*.321,-.243,-.033,.283,.304,.107),
        dot(0xa76dfb,s*.327,-.249,.018,.247,.263,.098),
        dot(P.sun,s*.442,.319,.157,.157,.164,.047),
        dot(P.cream,s*.327,-.273,.119,.094,.095,.03),
        dot(P.cream,s*.594,.113,.121,.048),
        dot(P.cream,s*.473,-.007,.121,.037));
    });
    return wing;
  });
  const { head, nose, eyes, tie } = a.rig;
  const dark = nose.material, pinkNose = plastic(0xfb3761, {rough:.23});
  const size = nose.scale.clone();
  bug.name = 'flutter'; nose.name = 'itch';
  a.bear.root.scale.setScalar(3.33);
  // Only the two moving grips and the bubbles need a hit test. The whole
  // stage answers a missed pat, without tracing Bear's fur or the drum.
  const feeling = new THREE.MeshBasicMaterial({visible:false});
  const wingsHit = new THREE.Mesh(geo.ball(8),feeling);
  const clothHit = new THREE.Mesh(geo.ball(8),feeling);
  wingsHit.scale.set(.94,.79,.3);
  clothHit.scale.set(.302,.236,.159);
  bug.add(wingsHit);
  const grips:THREE.Object3D[] = [wingsHit, clothHit];
  const cloth = hankie(a,clothHit), grin = giggle(a);
  let hats: ReturnType<typeof sneezeHats> | undefined;
  let bubbles: ReturnType<typeof sneezeBubbles> | undefined;

  // The fingertip drives the tickle, the wings settle on the actual nose.
  // Keep detection separate from the moving perch so a big breath can't
  // push a perfectly still finger away.
  const target = v(), start = bug.position.clone(), nostril = v(0,3.15,1.57);
  const perch = bug.position.clone(), landing = v();
  let mode: 'home' | 'held' | 'land' | 'fly' = 'home';
  let owner: number | null = null, cover: number | null = null;
  let moved = 0, breath = 0, near = false, teases = 0, snubbed = -8;
  let round = 0, blew = -10, big = false, lift = 0, tickle = 0, show = 0;
  const swiping = new Set<number>();

  function fly(to: typeof mode) {
    start.copy(bug.position); moved = a.time; mode = to;
  }
  function follow(p: Touch) {
    target.set(clamp(p.x*.91,-2.66,2.66),clamp(p.y+.21,.57,5.16),1.94);
  }
  function distanceToNose() {
    return Math.hypot(target.x-nostril.x, target.y-clamp(nostril.y,3.07,3.49));
  }
  function retreat() {
    // Back off to save a breath. On the third try it simply won't stay in.
    near = false; snubbed = a.time; teases++; breath = 0;
    if (teases===3) sneezeNow();
    else audio.material('rubber',.54+.14*teases);
  }
  function sneezeNow() {
    blew = a.time; round++;
    big = teases>=3 || cover!==null;
    a.ctx.sound('sneeze');
    if (!reducedMotion()) a.burst(nostril.x,nostril.y,.87);
    bubbles?.blow(nostril,big ? 6 : round%2 ? 2 : 4);
    owner = cover = null;
    near = false; breath = teases = 0; snubbed = -8;
    perch.x *= -1; fly('fly');
  }
  return {
    targets: () => grips,
    down(p) {
      if (p.key!=='flutter' && p.key!=='hankie' && bubbles?.pop(p,p.key)) { swiping.add(p.id); return; }
      if (cover!==null) return;
      // A second hand can catch the sneeze, or one hand can tap to
      // send the butterfly, then hold the cloth over the nose.
      if (owner!==null || mode==='land' && (p.key==='hankie' ||
          p.key!=='flutter' && Math.hypot(p.x-nostril.x,p.y-nostril.y)<1.25)) {
        cover = p.id;
        audio.material('plush',.79);
        return;
      }
      owner = p.id;
      fly('held');
      if (p.key==='flutter') target.copy(bug.position);
      else follow(p);
      audio.chime('tap');
    },
    move(p) {
      if (p.id===owner) {
        follow(p);
        // A quick flick and release can both arrive before the next frame.
        if (near && cover===null && distanceToNose()>=1.52) retreat();
      } else if (swiping.has(p.id)) bubbles?.pop(p);
    },
    up(p,cancelled) {
      swiping.delete(p.id);
      if (p.id!==owner && p.id!==cover) return;
      if (cancelled) {
        owner = cover = null; near = false; breath = teases = 0;
        fly('home'); return;
      }
      if (p.id===cover) {
        if (near) sneezeNow();
        else cover = null;
        return;
      }
      owner = null;
      if (snubbed>=moved && !near) { cover = null; fly('home'); }
      else fly('land');
    },
    tick(t,dt) {
      const still = reducedMotion();
      const elapsed = t-moved;
      if (mode==='home' && elapsed>4) teases=0;
      const waiting = cover!==null;
      const distance = distanceToNose();
      const dock = mode==='land' ? still ? 1 : ease.out(clamp(elapsed/.43)) : 0;
      const close = waiting || (mode==='held' ? distance < (near ? 1.52 : 1.04) : mode==='land' && (dock>.84 || near));
      if (near && !close) retreat();
      near = close;
      if (near) {
        const prev = breath;
        breath = min(1,breath+dt*(still ? 1.5 : .74+.11*teases));
        if (!prev || prev<.34 && breath>=.34 || prev<.68 && breath>=.68) audio.chime('boop');
        // Prepare the next trick during the breath, out of the opening frame.
        hats ??= sneezeHats(a);
        bubbles ??= sneezeBubbles(a,grips);
        if (breath===1 && cover===null) sneezeNow();
      }
      const age = t-blew;
      const puff = still ? +(age<.33) : pulse(age/.43);
      const laugh = still ? +(age>.33 && age<.82) : pulse((age-.34)/.87);
      const shy = near ? 0 : still ? +(t-snubbed<.31) : pulse((t-snubbed)/.59);
      const inhale = still ? .65*+near : breath*(.36+.64*breath) + .47*pulse((breath*3)%1);
      const invite = mode==='home' && !still && !a.ctx.guiding?.() ? pulse((elapsed-.39)/1.56)**2 : 0;
      const approach = near ? 1 : mode==='held' ? clamp((2.51-distance)/1.69) : max(dock,.55*invite);
      tickle += (approach-tickle)*smooth(19,dt);
      lift += (+waiting-lift)*smooth(waiting ? 17 : 36,dt);
      show += (+(near || mode==='land' || mode==='held' && distance<2)-show)*smooth(18,dt);
      const shimmy = still ? 0 : sin(t*38)*(inhale+.34*tickle);
      const flinch = .68*shy + (big ? 1.2 : 1)*puff;
      a.aim(bug.position);
      if (!still) {
        a.bear.body.scale.y *= 1+.075*inhale-.146*flinch+.031*laugh;
        head.rotation.x += .36*flinch-.19*inhale;
        head.rotation.z += .037*shimmy + (teases%2 ? -.22 : .22)*shy;
        tie.rotation.z += .29*shimmy+.39*flinch;
      }
      head.rotation.x *= 1-.69*lift;
      head.rotation.y *= 1-.86*lift;
      if (tickle>.02 || flinch || laugh) {
        a.eyes(1+.27*tickle-.84*inhale-.95*flinch);
        a.paws(.6+.86*inhale+1.57*flinch+.25*laugh);
      }
      cloth(lift,show);
      grin(near ? 0 : max(shy,laugh));
      if (!near && max(shy,laugh)>.1) a.lips.visible=false;
      else a.mouth(max(.16*tickle,1.14*inhale,puff*1.29));
      for (let i=0;i<eyes.length;i++) {
        eyes[i].position.x += (i ? -1 : 1)*.045*tickle;
        eyes[i].position.z += .014*tickle;
      }
      nose.material = near || teases ? pinkNose : dark;
      nose.position.x = .014*shimmy;
      nose.scale.copy(size).multiplyScalar(1+.25*tickle+.13*teases+.23*inhale);
      hats?.(round,age,big);
      bubbles?.tick(age,still);

      a.root.worldToLocal(nose.getWorldPosition(nostril));
      const docked = mode==='land' || near;
      const flap = still ? 0 : sin(t*(docked ? 10 : 21));
      wings[0].rotation.y = -(.31+.52*flap);
      wings[1].rotation.y = -wings[0].rotation.y;
      const pos = bug.position;
      bug.rotation.z = still ? 0 : .118*sin(t*3);
      if (docked) {
        landing.set(nostril.x+1.19*lift,nostril.y+.166+.7*lift,nostril.z+.241);
        if (mode==='land') pos.lerpVectors(start,landing,dock);
        else pos.lerp(landing,smooth(31,dt));
      } else if (mode==='held') {
        pos.lerp(target,smooth(29,dt));
      } else {
        const travel = mode==='fly' ? 1.13 : .49;
        // The last sniff can start a new flight on this same frame.
        const k = still ? 1 : clamp((t-moved)/travel);
        pos.lerpVectors(start,perch,ease.out(k));
        if (!still) {
          pos.x += k*.145*sin(t*2.8); pos.y += k*.23*sin(t*3);
          pos.x += 1.13*invite;
          pos.y -= .61*invite;
          if (mode==='fly') {
            pos.y += (big ? 1.36 : 1.06)*pulse(k);
            bug.rotation.z += 2*PI*ease.out(k);
          }
        }
      }
      bug.scale.setScalar(1.11 - .695*tickle+.19*lift);
    },
    hint() {
      const from = a.pointOn(bug), tip = a.pointOn(nose);
      return round && !reducedMotion() ? [from,tip,v(-perch.x*.86,2.93),tip] : [from,tip];
    },
  };
}

// A little rotating cast. Only the toys on stage are animated or picked.
function pals(a: Theatre): Activity {
  const sets = ['ride', 'fly', 'dig'].map(key => group(a.root, key));
  const [ride, fly, dig] = sets;
  a.bear.root.position.set(0, 0, -1.5); a.base.position.z = -1.5;
  const truck = a.toy(9, 'truck', 1.9, 0, 0, 1.19, ride);
  const duck = a.toy(11, 'duck', 1.4, 0, 1.12, 1.19, ride);
  const underTruck = shade(ride, 0, 1.65, 1.19);
  const road=group(ride,'',0,.018,1.19);
  road.add(part(geo.capsule(.74,5.345),felt(0x6b86d7),0,0,0,1,1,.02).rotateX(PI/2).rotateZ(PI/2));
  a.inlay(road,Array.from({length:11},(_,i)=>[P.cream,.556*(i-5),.03,0,.173,.012,.055]));
  const string = part(geo.cyl(.026, .026, 1, 8), felt(0xff6d41)); fly.add(string);
  const spool=group(fly,'');
  spool.add(part(geo.cyl(.132,.132,.26,16),plastic(P.red)));
  for(const side of [-1,1]) spool.add(part(geo.cyl(.179,.179,.072,20),plastic(P.sun),0,.12*side));
  spool.rotation.z=.52;
  const paw = v(), end = v(), axis = v(0, 1, 0), delta = v();
  shade(dig, -1.68, 1.45, 1.29);
  shade(dig, 1.26, 1.41, 1.43);
  const pebbles = Array.from({ length: 9 }, (_, i) => {
    const m = part(geo.box(.94,.89,.94,.224),plastic([0xffbb33,0xff8349,0xffda65][i%3]));
    m.add(badge('star',P.cream,0,0,.482,.495));
    dig.add(m); return m;
  });
  const cast: ToyCtl[][] = [[truck, duck], [], []];
  let scene = 0, since = 0, entered = 0, reacted = false;
  let hand: { id: number; moved: boolean; x: number; y: number; sign: number } | null = null;
  function change(next: number) {
    scene = next; entered = since = a.time; reacted = false;
    // Let the truck ride out before making the other two casts. Each
    // friend is built once, on the first visit to its scene.
    if (scene === 1 && !cast[1].length) cast[1].push(a.toy(6, 'fly', 1.72, 3, 3.6, 0, fly));
    if (scene === 2 && !cast[2].length) {
      const digger = a.toy(14, 'digger', 2, -1.68, 0, 1.29, dig);
      digger.root.rotation.y = 1.12;
      cast[2].push(digger, a.toy(18, 'pig', 1.87, 1.26, 0, 1.43, dig));
    }
    sets.forEach((set, i) => {
      set.visible = scene === i; for (const c of cast[i]) c.root.visible = set.visible;
    });
  }
  change(0);
  return {
    down(p) { hand ??= { id: p.id, moved: false, x: p.x, y: p.y, sign: 1 }; },
    move(p) {
      if (!hand || p.id !== hand.id || (!hand.moved && Math.hypot(p.dx, p.dy) < .37)) return;
      if (abs(p.x - hand.x) > .04) hand.sign = Math.sign(p.x - hand.x);
      hand.moved = true; hand.x = p.x; hand.y = p.y;
    },
    up(p, cancelled) {
      if (!hand || p.id !== hand.id) return;
      const moved = hand.moved; hand = null;
      if (cancelled || moved) return;
      if (a.time - since < 1.52) since = a.time - 1.52;
      else change((scene + 1) % sets.length);
      a.bear.squash(.55); audio.chime('squeak');
    },
    tick(t, dt) {
      const still = reducedMotion();
      if (hand?.moved) {
        // Drive the truck along the same road, so it rolls on from the release point.
        if (scene === 0) {
          const u = Math.acos(clamp(-hand.x / 2.74, -1, 1)) / (2 * PI);
          since = t - 6.7 * (hand.sign > 0 ? u : 1 - u);
        } else if (scene === 1) since = min(since + dt, t - 1.98);
        else since = t - .25 - 4.85 * clamp((hand.x + 2.37) / 4.76);
      }
      if (!hand && !still && t - since > 6.7) change((scene + 1) % 3);
      const age = t - since;
      const k = age / 6.7;
      const intro = still ? 1 : ease.back(clamp((t - entered) / .5));
      sets[scene].scale.setScalar(max(.001, intro));
      a.bear.root.position.x = scene === 1 ? -1.11 : 0;
      a.base.position.x = a.bear.root.position.x;
      a.bear.root.scale.setScalar(scene === 1 ? 2.57 : 2.4);
      if (scene === 0) {
        const x = still && !hand?.moved ? 0 : -2.66 * cos(k * PI * 2);
        const facing = hand?.moved ? 1.16 * hand.sign : still ? 1.08 : 1.16 * Math.tanh(sin(k * PI * 2) * 6);
        const turn = truck.root.rotation.y + (facing - truck.root.rotation.y) * smooth(16, dt);
        const jump = still || hand?.moved ? 0 : pulse((age - 1.5) / .84);
        // Duck jumps up to meet Bear's raised paw. Lean to the side to
        // make room for the passenger and keep both faces visible.
        const greet = still ? 0 : pulse((age-1.22)/1.53);
        a.bear.root.position.x = a.base.position.x = -1.57*greet;
        a.rig.right.rotation.z += (2.18-a.rig.right.rotation.z)*greet;
        a.rig.head.rotation.z += .13*greet;
        truck.root.position.set(x, jump * .61, 1.19);
        truck.root.rotation.set(0, turn, -.15 * jump);
        duck.root.position.set(x - sin(turn) * .56, 1.12 + jump * 1.3, 1.19 - cos(turn) * .56);
        duck.root.rotation.y = turn * .43 - .84*greet;
        underTruck.position.x = x;
        a.rig.head.rotation.y = (x - a.bear.root.position.x) * .18;
      } else if (scene === 1) {
        const [kite] = cast[1];
        const catchIt = hand?.moved ? 1 : ease.inOut(clamp(age / 1.98));
        a.paws(.73, 1.58 + .59 * catchIt);
        a.rig.right.localToWorld(paw.set(0, -.21, .1)); a.root.worldToLocal(paw);
        spool.position.copy(paw);spool.position.z+=.16;
        const x = hand?.moved ? clamp(hand.x, .01, 3.52) : 3.33 - 2.1 * catchIt + (still ? 0 : .39 * sin(t * 3));
        const y = hand?.moved ? clamp(hand.y - .72, 1.35, 3.79) : 3.3 - .36 * catchIt + (still ? 0 : .41 * sin(t * 2.24));
        kite.root.position.lerp(end.set(x, y, -.4), smooth(16, dt));
        end.copy(kite.root.position); end.y += .51;
        delta.subVectors(end, paw);
        string.position.lerpVectors(end, paw, .5);
        string.scale.y = delta.length() * catchIt;
        string.quaternion.setFromUnitVectors(axis, delta.normalize());
        a.rig.head.rotation.y = .44;
      } else {
        const [,piggy] = cast[2];
        const bury = clamp(age / 3.42), leap = pulse((age - 3.52) / 1.48);
        piggy.root.position.y = leap * 1.55;
        pebbles.forEach((m, i) => {
          const u = clamp(bury * 3.5 - i * .31), h = Math.floor(i / 3);
          const scatter = ease.out(clamp((age - 3.52) / 1.12));
          const side = i % 3 - 1;
          m.position.set(-.64+(1.85+side*.473)*u+(side||1)*scatter,
            .77+(h*.474-.526)*u+pulse(u)*.67+leap*.56,1.72+.57*u);
          m.rotation.set(0,.037*side,still?0:PI*(u-1)+scatter*2);
          m.scale.setScalar(max(.001,.495*(1-scatter)*clamp(u*4)));
        });
        a.rig.head.rotation.y = .24;
      }
      if (age > 1.65 && !reacted) {
        reacted = true;
        a.burst(scene === 1 ? 1.37 : 0, scene === 1 ? 3.92 : 1.87, 1.37);
        if (scene === 0) a.ctx.sound('duck'); else audio.chime(scene === 1 ? 'hug' : 'dig');
      }
    },
    hint: () => a.time - since >= 1.52 ? [a.pointOn(a.rig.tie, 0, -.06, .05)] :
      scene === 0 ? [a.pointOn(truck.root, 0, .37), { x: 2.46, y: .72, z: 1.19 }] :
      scene === 1 ? [a.pointOn(cast[1][0].root, 0, .86), { x: 3, y: 4.4 }] :
      [{ x: -1.68, y: 1, z: 1.29 }, { x: 2.33, y: 1.6, z: 1.43 }],
  };
}

function pocket(a: Theatre): Activity {
  a.bear.root.scale.setScalar(2.88); a.bear.root.position.z = -.64;
  const grin = giggle(a);
  const pouch = group(a.root, 'pocket', 0, .85, .61);
  const cut = new THREE.Shape();
  cut.moveTo(-.874,.515);cut.lineTo(.874,.515);cut.lineTo(.787,-.335);
  cut.quadraticCurveTo(.767,-.456,0,-.652);
  cut.quadraticCurveTo(-.767,-.456,-.787,-.335);cut.closePath();
  const heart = badge('heart',favouriteColour(pink),0,-.054,.307,.54);
  pouch.add(part(new THREE.ExtrudeGeometry(cut,{depth:.224,bevelSize:.081,bevelThickness:.094,bevelSegments:4}),felt(0x1762d5),0,0,-.077),
    part(geo.box(2,.258,.55,.12),felt(0x3fd0ff),0,.53),
    dot(0x19408e,0,.646,0,.811,.052,.134),
    badge('heart',P.cream,0,-.046,.264,.633),heart);
  const thread:Inlay[]=[];
  for (const side of [-1, 1]) {
    pouch.add(dot(P.sun,side*.74,.55,.285,.105,.105,.055),
      part(geo.ring(.076,.015,16),plastic(P.peach),side*.74,.55,.312));
    for (let i=0;i<5;i++) {
      thread.push([P.cream,(.733-.012*i)*side,.315-i*.151,.244,.016,.05,.017,-.09*side],
        [P.cream,(.61-i*.132)*side,-.36-.041*i,.244,.047,.016,.018,.299*side]);
    }
  }
  a.inlay(pouch,thread);
  const presents = Array.from({ length: 6 }, () => group(a.root, 'prize'));
  const [sock, spoon, bear, duck, fruit, star] = presents;
  sock.add(part(geo.capsule(.26, .62), plastic(0xff418a), 0, .12),
    part(geo.capsule(.243, .41), plastic(0xff418a), .21, -.24).rotateZ(PI / 2),
    part(geo.cyl(.319, .319, .24), plastic(P.cream), 0, .55),
    dot(yellow, .51, -.24, .01, .211, .24, .23), badge('heart', P.white, 0, .09, .264, .25));
  sock.add(part(geo.ring(.319,.036,24),plastic(P.pink),0,.58).rotateX(PI/2));
  const bowl=turned(0xc9eaff,[[0,-.112],[.171,-.079],[.28,-.013],[.324,.072],[.304,.104],[.267,.081],[.192,.003],[0,-.047]]);
  bowl.rotation.x=PI/2;bowl.scale.z=1.28;bowl.position.y=.46;
  spoon.add(part(geo.capsule(.108,.79),plastic(jade),0,-.234),
    part(geo.ring(.109,.035,20),plastic(yellow),0,-.011).rotateX(PI/2),bowl);
  smile(spoon,0,.494,-.013,.42);
  const cub = a.toy(1, 'prize', .99, 0, -.67, 0, bear);
  const duckling = a.toy(11, 'prize', 1.42, 0, -.58, 0, duck);
  fruit.add(dot(0xff294c, 0, -.014, 0, .51, .55, .47),
    dot(P.leaf, .17, .552, 0, .294, .128, .12).rotateZ(.52),
    part(geo.capsule(.047, .236), plastic(P.brown), -.02, .53).rotateZ(.21));
  smile(fruit, 0, .02, .484, .57);
  star.add(badge('star', P.sun, 0, 0, 0, 1.38)); smile(star, 0, .067, .191, .73);
  presents.forEach(m => { m.visible = false; });
  // See every surprise before a repeat, even with a long run of taps.
  const bag: number[] = [];
  const kept = recall('pocket');
  let saved = typeof kept==='number' && Number.isInteger(kept) && kept>=0 && kept<presents.length ? kept : -1;
  const pos = v(), aim = v();
  let prize = -1, pulled = -20, announced = false, direction = 1, pop = -10, until = -10, tucked = false;
  let hand: { id: number; gift: boolean; moved: boolean } | null = null;
  // Shake a present and three little buttons tumble out. They bounce
  // on the drum, answer a pat, then hop back into the pocket on their own.
  const stars = [pink,yellow,blue].map((color,i)=>{
    const star = detail(a.root,'pocket-button-'+i,g=>{
      g.add(badge('star',P.cream,0,0,-.06,1.13),badge('star',color,0,0,0,1));
      for (const side of [-1,1]) {
        g.add(part(geo.ball(8),plastic(P.ink),side*.125,.044,.13,.055,.077,.039),
          part(geo.ball(8),plastic(P.white),side*.125-.018,.075,.164,.017));
      }
      g.add(part(geo.smile(),plastic(P.ink),0,-.05,.136,.076).rotateZ(PI));
    });
    star.userData.pick = 'button'+i;
    star.visible = false;
    return { star, x:0, y:0, vx:0, vy:0, hit:-10, start:-10, target:(i-1)*2.36 };
  });
  let prev = 0;
  const shake = rocking(.54, () => {
    for (let i=0;i<stars.length;i++) {
      const b=stars[i];
      b.star.visible = true;
      b.x = pos.x;
      b.y = pos.y;
      b.vy = 2.78 + .51*i;
      const flight = (b.vy+Math.sqrt(b.vy*b.vy+32*max(0,b.y-.34)))/16;
      b.vx = (b.target-b.x)/flight;
      b.start = a.time;
      b.hit = -10;
    }
    audio.material('rattle');
    pop = a.time;
  });
  function draw() {
    if (!tucked && a.time - pulled < .6) return false;
    if (prize >= 0) presents[prize].visible = false;
    if (!bag.length) presents.forEach((_, i) => bag.push(i));
    if (saved >= 0) {
      // Retrieve exactly what went into the pocket, even after leaving.
      // Then pick up the shuffled bag where it left off.
      prize = saved; saved = -1;
      const index = bag.indexOf(prize);
      if (index>=0) bag.splice(index,1);
      remember('pocket',null);
    } else {
      let i = Math.floor(Math.random() * bag.length);
      if (bag[i] === prize) i = (i + 1) % bag.length;
      prize = bag.splice(i, 1)[0];
    }
    direction *= -1; announced = tucked = false; pop = -10;
    pulled = a.time; until = pulled + 3.45;
    pos.set(0, 1.24, .38);
    audio.material('rattle'); return true;
  }
  function bounce() {
    if (a.time - pop < .26) return;
    pop = a.time; until = pop + 2.8;
    if (prize === 2) { cub.squash(.74); a.ctx.sound('giggle'); }
    else if (prize === 3) { duckling.squash(.85); a.ctx.sound('duck'); }
    else audio.chime(prize === 1 ? 'tap' : prize === 5 ? 'hug' : 'boing');
  }
  return {
    down(p) {
      if (p.key.startsWith('button')) {
        const b = stars[+p.key.slice(6)];
        if (b?.star.visible) {
          b.vy = 5.96;
          b.vx = (b.target-b.x)*1.4;
          b.start = b.hit = a.time;
          audio.material('glass');
          return;
        }
      }
      if (hand) return;
      shake.reset(); prev = p.x;
      const gift = p.key === 'prize' && a.time < until && a.time - pulled > .48;
      hand = { id: p.id, gift, moved: false };
    },
    move(p) {
      if (!hand || p.id !== hand.id || (!hand.moved && Math.hypot(p.dx, p.dy) < .4)) return;
      if (!hand.gift && !hand.moved) hand.gift = draw();
      hand.moved = true;
      aim.set(clamp(p.x, -3.23, 3.23), clamp(p.y + .46, .93, 4.74), 1.57);
      if (hand.gift) shake.push(p.x-prev);
      prev = p.x;
      if (abs(aim.x) > .54) direction = Math.sign(aim.x);
    },
    up(p, cancelled) {
      if (!hand || p.id !== hand.id) return;
      const { gift, moved } = hand; hand = null;
      if (cancelled) return;
      if (!moved) { if (gift) bounce(); else draw(); }
      else if (gift && abs(p.x) < .96 && p.y < 1.31) {
        // Give it back by tucking it into the pocket.
        until = a.time; announced = tucked = true;
        saved = prize; remember('pocket',prize);
        audio.material('plush',.91);
      }
    },
    tick(t, dt) {
      const still = reducedMotion(), carrying = hand?.gift && hand.moved;
      if (hand?.gift) until = t + 2.8;
      const age = t - pulled, digging = still ? 0 : pulse(age / .72);
      const appear = still ? 1 : ease.out(clamp((age - .26) / .52));
      const hold = appear * (1 - ease.inOut(clamp((t - until) / (still ? .11 : .65))));
      const jump = pulse((t - pop) / .69);
      const rummage = .064 * sin(t * 28) * digging;
      const invite = still || t < until ? 0 : pulse((t % 4.6) / .91) ** 2;
      const over = carrying && abs(aim.x)<.96 && aim.y<1.77;
      heart.scale.setScalar(over ? .715 : .54+.071*invite);
      pouch.scale.x += ((over ? 1.13 : 1)-pouch.scale.x)*smooth(13,dt);
      pouch.rotation.z = rummage;
      pouch.scale.y = 1 + .086 * invite - .085 * digging;
      a.bear.root.rotation.z = -.09 * digging + rummage;
      const offer = tucked ? 0 : hold * (1 + .48 * jump);
      a.paws(.55 + (direction < 0 ? offer : 0), .55 + (direction > 0 ? offer : 0));
      a.rig.right.position.z = .085 + .15 * digging;
      a.rig.right.rotation.x = -digging * .61;
      a.rig.right.rotation.z -= 1.17 * digging;
      a.rig.head.rotation.x += .29 * digging + .28 * invite;
      a.rig.head.rotation.y += direction * hold * (carrying ? .08 : .36);
      grin(jump);
      if (prize < 0) return;
      for (let i=0;i<stars.length;i++) {
        const b = stars[i], star = b.star;
        if (!star.visible) continue;
        const retreat = clamp((t-b.start-3.46-i*.18)/.63);
        if (retreat >= 1) { star.visible = false; continue; }
        if (still) { b.x = b.target; b.y = .34; }
        else {
          b.vy -= 16*dt;
          b.x += b.vx*dt;
          b.y += b.vy*dt;
          if (b.y < .34) {
            b.y = .34;
            if (b.vy < -1) b.hit = t;
            b.vy = b.vy < -1 ? -b.vy*.49 : 0;
            b.vx *= .12;
          }
        }
        const squash = pulse((t-b.hit)/.19), back = still ? 0 : ease.inOut(retreat);
        star.position.set(b.x*(1-back),b.y*(1-back)+1.46*back+1.22*pulse(back),2.39-.088*b.x*b.x-1.5*back);
        star.rotation.z = still ? 0 : clamp(b.vy*.261,-.93,.71)*(i===1?-1:1);
        const s = .69*(1-back);
        star.scale.set(s*(1+.18*squash),s*(1-.28*squash),s);
      }
      const item = presents[prize];
      item.visible = t < until + (still ? .11 : .65);
      if (!item.visible) return;
      const flight = still ? 0 : .97 * pulse(appear) + .73 * jump;
      if (carrying && t < until) pos.lerp(aim, smooth(21, dt));
      else {
        if (tucked) aim.set(0, 1.24, .38);
        else aim.set(direction * 2.31 * hold, 1.24 + .94 * hold + flight, .38 + hold * .64);
        pos.lerp(aim, smooth(24, dt));
      }
      item.position.copy(pos);
      item.scale.setScalar(max(.001, hold * 1.26));
      // Offer a little back-and-forth shake to invite the same gesture.
      const wiggle = still || carrying ? 0 : .28*sin(age*16)*pulse((age-1.2)/1.22);
      item.rotation.z = direction * (.2 * hold + rummage + wiggle + (still ? 0 : .51 * jump));
      if (!announced && age > .68) {
        announced = true; a.burst(pos.x, pos.y, 1);
        a.ctx.sound(prize === 3 ? 'duck' : 'pop');
      }
    },
    hint: () => [a.pointOn(pouch, 0, 0, .31), { x: 1.6, y: 2.65, z: 1.57 }],
  };
}

function hats(a: Theatre): Activity {
  a.bear.root.scale.setScalar(1.93); a.rig.crown.visible = false;
  const grin = giggle(a);
  // Turned uprights make the shelves read as a pair of toy stands.
  detail(a.root, 'hat-stand', g=>{
    for(const d of [-1,1]) {
      const x=d*3.444;
      g.add(part(geo.cyl(.092,.127,3.99,18),plastic(0xf9ad49),x,2,-.51),
        dot(P.sun,x,4.02,-.51,.168),dot(0x1880d7,d*2.85,.169,0,.731,.168,.676));
    }
  });
  const slots = Array.from({ length: 6 }, (_, i) => {
    const x = i < 3 ? -2.85 : 2.85, y = .42 + (i % 3) * 1.57;
    const peg = group(a.root, 'slot' + i, x, y, 0);
    detail(peg, 'hat-shelf-' + i, g => {
      g.add(turned([pink,blue,jade,yellow,P.plum,P.peach][i],[[0,-.224],[.763,-.224],[.863,-.191],[.894,-.144],[.894,-.069],[.857,-.031],[0,-.031]],28));
      g.add(part(geo.cyl(.833,.849,.089,28),plastic(P.cream)));
    }).castShadow = true;
    return peg.position;
  });
  const rack = [2, 15, 8, 11, 22, 18, 12, 20, 6, 5, 3, 9, 1, 4, 10, 13, 7, 19, 14, 16, 17, 21];
  // Build only the six hats in view. New arrivals stay in the theatre
  // for subsequent turns and share its normal animation and disposal.
  const toys: ToyCtl[] = [];
  const hatAt = (i: number) => toys[i] ??= a.toy(rack[i], 'hat' + i, 1);
  const choices = [0, 1, 2, 3, 4, 5];
  choices.forEach(hatAt);
  let cursor = 6;
  const stack: { id: number; at: number; from: THREE.Vector3; size: number; seated: boolean }[] = [];
  const refill = slots.map(() => -10), balance = v();
  const button = group(a.root, 'shuffle', 0, .33, 1.79);
  button.add(part(geo.box(1.977,.61,.61,.23),plastic(0xffae28)),
    part(geo.box(1.816,.497,.279,.129),plastic(P.cream),0,.024,.212));
  for (let i = -1; i <= 1; i++) button.add(dot([pink,blue,jade][i+1],i*.475,.05,.359,.151,.151,.068));
  let drag: { pointer: number; id: number; moved: boolean } | null = null;
  let falling = -10, dropAt = -10, shuffle = -10;
  const debris: { pos: THREE.Vector3; vel: THREE.Vector3 }[] = [];
  const next = () => {
    while (stack.some(hat => hat.id === cursor) || choices.includes(cursor)) cursor = (cursor + 1) % rack.length;
    const id = cursor; cursor = (cursor + 1) % rack.length;
    hatAt(id).root.visible = true;
    return id;
  };
  function slot(p: Touch) {
    if (p.key.startsWith('hat')) return choices.indexOf(Number(p.key.slice(3)));
    if (p.key.startsWith('slot')) return Number(p.key.slice(4));
    if (abs(p.x) > 1.91) return (p.x < 0 ? 0 : 3) + clamp(Math.round((p.y - .88) / 1.57), 0, 2);
    return -1;
  }
  function collapse() {
    falling = a.time;
    debris.length = 0;
    stack.forEach(({ id }, i) => {
      // Launch from each toy's centre. Clear Bear's ears before tumbling forward.
      const { root, height } = toys[id];
      const pos = root.position.clone(); pos.y += height * root.scale.y * .46;
      debris.push({ pos, vel: v((i % 2 ? 1 : -1) * (3.61 + i * .17), 1.37, 1.49 + .23 * i) });
    });
    a.ctx.sound('boing'); a.burst(0, 3.66);
  }
  function place(i: number) {
    if (i < 0 || i >= choices.length || stack.length >= 5 || a.time - falling < 1.52) return;
    const id = choices[i], { root } = toys[id];
    stack.push({ id, at: a.time, from: root.position.clone(), size: root.scale.x, seated: false });
    refill[i] = dropAt = a.time;
    choices[i] = next(); audio.chime('boop');
  }
  return {
    down(p) {
      const i = slot(p);
      if (!drag && i >= 0 && a.time - falling > 1.52) drag = { pointer: p.id, id: choices[i], moved: false };
    },
    move(p) {
      if (!drag || drag.pointer !== p.id || (!drag.moved && Math.hypot(p.dx, p.dy) < .37)) return;
      drag.moved = true;
      toys[drag.id].root.position.set(clamp(p.x, -3.6, 3.6), clamp(p.y, 0, 4.75), 1.37);
    },
    up(p, cancel) {
      if (!drag || drag.pointer !== p.id) return;
      if (drag.moved && !cancel && abs(p.x) < 1.9) place(choices.indexOf(drag.id));
      drag = null;
    },
    tap(p) {
      if (a.time - falling < 1.52 || drag) return;
      if (p.key === 'shuffle') {
        shuffle = a.time;
        for (let i = 0; i < 6; i++) {
          toys[choices[i]].root.visible = false; choices[i] = next();
          refill[i] = shuffle + i * .035;
        }
        audio.chime('whoosh'); return;
      }
      const i = slot(p);
      if (i < 0 && stack.length) collapse(); else place(i < 0 ? 0 : i);
    },
    tick(t, dt) {
      const still = reducedMotion(), age = t - falling;
      const rock = still || debris.length ? 0 : .079 * sin(t * 3.3) * stack.length;
      button.scale.z = still ? 1 : 1 - .37 * pulse((t - shuffle) / .33);
      choices.forEach((id, i) => {
        const toy = toys[id]; toy.root.visible = true;
        const held = drag?.id === id && drag.moved;
        if (!held) toy.root.position.copy(slots[i]);
        toy.root.rotation.set(0, i < 3 ? .21 : -.21, held && !still ? .09 * sin(t * 8) : 0);
        const grow = still || held ? 1 : max(.001, ease.back(clamp((t - refill[i] - .11) / .36)));
        toy.root.scale.setScalar(min(1.29, 1.23 / toy.height) * grow);
      });
      if (debris.length && age >= 1.5) {
        for (const { id } of stack) toys[id].root.visible = false;
        debris.length = stack.length = 0;
      }
      const stretch = still ? 0 : pulse((t - dropAt) / .65);
      const raise = .62 + .134 * stack.length + .67 * stretch + .9 * pulse(age / .81);
      a.paws(raise + rock, raise - rock);
      a.rig.head.rotation.z -= rock * .24;
      a.rig.head.rotation.x -= .28 * stretch;
      grin(pulse(age / 1.24));
      // Seat the stack on the actual nodding head, including its scale and squash.
      a.rig.head.localToWorld(balance.set(0, .353, 0)); a.root.worldToLocal(balance);
      let h = balance.y;
      stack.forEach((hat, i) => {
        const { id, at, from, size } = hat;
        const { root, height } = toys[id], scale = min(1.12, .786 / height);
        if (debris.length) {
          const { pos, vel } = debris[i];
          if (!still) {
            const r = height * scale * .46;
            vel.y -= 15 * dt; pos.addScaledVector(vel, dt);
            if (pos.y < r) { pos.y = r; vel.y = abs(vel.y) * .43; }
            const edge = 1.79 + i * .29;
            if (abs(pos.x) > edge) { pos.x = Math.sign(pos.x) * edge; vel.x *= -.17; }
            root.rotation.z += (i % 2 ? -1 : 1) * dt * 5.5;
            root.position.set(pos.x + r * sin(root.rotation.z), pos.y - r * cos(root.rotation.z), pos.z);
          }
          root.scale.setScalar(scale * max(.001, clamp((1.5 - age) / .39)));
        } else {
          const travel = t - at, u = still ? 1 : clamp(travel / .46), arc = pulse(u);
          const x = balance.x + rock * i * .27;
          root.position.set(x, h, 0).lerp(from, (1 - u) ** 2);
          root.position.y += min(1.18, 5.86 - h, .55 + abs(from.x) * .24) * arc;
          root.position.z += .67 * arc;
          root.rotation.set(0, i % 2 ? -.27 : .32, -rock * .25 - from.x * arc * .13);
          root.scale.setScalar(size + (scale - size) * ease.out(u));
          if (!hat.seated && u === 1) {
            hat.seated = true; a.bear.squash(.23); a.burst(x, min(4.85, h + .59));
          }
          h += height * scale * .86;
        }
      });
      if (!debris.length && stack.length === 5 && t - dropAt > 1.19) collapse();
    },
    hint: () => [{ x: -2.85, y: .92 }, { x: balance.x, y: balance.y + .16, z: balance.z }],
  };
}

function echo(a: Theatre): Activity {
  const drum = group(a.bear.body, 'belly', 0, .368, .339);
  drum.add(dot(0xff8d10, 0, 0, 0, .291, .264, .059), dot(P.cream, 0, 0, .024, .256, .235, .068));
  drum.add(part(geo.ring(.254,.014,40),plastic(yellow),0,0,.046,1,.927,1));
  a.inlay(drum,Array.from({length:20},(_,i)=>[P.peach,.219*cos(i*PI/10),.199*sin(i*PI/10),.061,.006,.018,.006,i*PI/10]));
  const stamp = badge('star', pink, 0, 0, .105, .295); drum.add(stamp);
  const lights = Array.from({ length: 8 }, (_, i) => {
    const x = (i - 3.5) * .79;
    const light = dot(P.cream, x, .12, 2.29 - x * x * .114, .308, .158, .308);
    light.userData.pick = 'belly'; a.root.add(light); return light;
  });
  const pads = [-1, 1].map(side => {
    const drum = group(a.root, side > 0 ? 'right' : 'left', side * 2.78, .58, -.57);
    drum.add(part(geo.cyl(.79,.79,.884),plastic(side>0?blue:pink)));
    for(const sign of [-1,1]) {
      drum.add(part(geo.ring(.766,.086,38),plastic(yellow),0,sign*.423).rotateX(PI/2));
    }
    drum.add(part(geo.cyl(.756,.756,.108),felt(P.cream),0,.422));
    drum.add(badge('star',P.cream,0,0,.806,.49));
    detail(drum, 'echo-lacing', g=>{
      for(let i=0;i<11;i++) {
        const angle=(i+1)*PI/6;
        const s=i%2 ? -1:1;
        const pos=v(.803*sin(angle),.349*s,.803*cos(angle));
        g.add(dot(0xffcb48,pos.x,pos.y,pos.z,.081));
        if(i===10)continue;
        const end=v(.803*sin(angle+PI/6),-.349*s,.803*cos(angle+PI/6));
        const wire=part(geo.cyl(.027,.027,pos.distanceTo(end),8),plastic(P.cream));
        wire.position.lerpVectors(pos,end,.5);
        wire.quaternion.setFromUnitVectors(v(0,1,0),end.sub(pos).normalize());
        g.add(wire);
      }
    });
    shade(a.root, side * 2.78, 1.06, -.57);
    return drum;
  });
  const beats: { at: number; right: boolean }[] = [];
  let start = 0, last = -10, replayAt = 0, play = false, cursor = 0, round = 0, bashful = -10;
  let right = true, hit = -10;
  function strike(side: boolean) {
    right = side; hit = a.time;
    audio.chime(right ? 'boop' : 'bonk');
    stamp.material = plastic(right ? blue : pink);
  }
  return {
    down(p) {
      if (play || beats.length === 8) { beats.length = 0; play = false; }
      if (!beats.length) start = a.time;
      last = a.time; bashful = -10;
      const side = abs(p.x) < .45 ? !right : p.x > 0;
      beats.push({ at: a.time - start, right: side }); strike(side);
    },
    tick(t) {
      if (!play && beats.length && (t - last > .91 || (beats.length === 8 && t - last > .45))) {
        play = true; replayAt = t; cursor = 0; round++;
      }
      if (play && cursor < beats.length && t - replayAt >= beats[cursor].at) {
        const step = beats[cursor++];
        const wrong = round % 4 === 3 && cursor > 1 && cursor === beats.length;
        strike(wrong ? !step.right : step.right);
        if (wrong) { bashful = t; audio.chime('uh'); }
        else if (cursor === beats.length) a.burst(0, 2.45, 1.02);
      }
      if (play && cursor === beats.length && t - hit > 1.4) { play = false; beats.length = 0; }
      lights.forEach((lamp, i) => {
        const beat = beats[i];
        const on = play && i === cursor - 1;
        lamp.material = plastic(!beat ? P.cream : on ? yellow : beat.right ? blue : pink, { glow: on ? .41 : .07 });
        lamp.position.y = on ? .26 : .12;
      });
      const change = pulse((t - hit) / .25);
      const shy = pulse((t - bashful) / 1.35);
      const reach = play ? change : 0;
      const leftHit = right ? 0 : reach, rightHit = right ? reach : 0;
      a.rig.left.position.set(-.305 + leftHit * .08, .536, .085 + leftHit * .215);
      a.rig.right.position.set(.305 - rightHit * .08, .536, .085 + rightHit * .215);
      a.rig.left.rotation.set(-.83 * leftHit, 0, -.55 + leftHit * 1.45, 'ZXY');
      a.rig.right.rotation.set(-.83 * rightHit, 0, .55 - rightHit * 1.45, 'ZXY');
      a.rig.head.rotation.x += .33 * shy + .17 * reach; a.rig.head.rotation.z += .29 * shy;
      a.rig.crown.rotation.z += .34 * shy;
      if (shy > .26) a.eyes(.16);
      drum.scale.setScalar(1 + change * .14);
      pads.forEach((d, i) => {
        const strike = i === Number(right) ? change : 0;
        d.scale.y = 1 - strike * .25;
        d.position.y = .58 - strike * .125;
      });
    },
    hint: () => [a.pointOn(pads[round % 2], 0, .46)],
  };
}
