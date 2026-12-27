/* A wordless game on the lip of the drum. The little brass stud belongs
 * to Duck's set, never to the child's drawing, marble run or village. */
import * as T from 'three';
import { audio } from '../core/audio';
import { block, cast, joint, oval, sides } from '../world/craft';
import { P, blob, confetti, geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { makeToy } from '../world/toys';
import { crown } from './souvenir';
import type { Activity, Touch } from './types';

const {PI,sin,abs}=Math;
const clamp=(v:number)=>T.MathUtils.clamp(v,0,1);
const ease=(u:number)=>{const t=clamp(u); return t*t*(3-2*t);};
const blue=0x036df3, red=0xff2859, butter=0xffc417, ink=0x432259;
// Duck needs a clear strip of drum for the house and star. Avoid a
// second Duck, raised floors and stealing touches from loose treasure,
// the front of the mobile or a vegetable waiting to be replanted.
const rooms=[1,17,19,21,24,26,32,41,42,43,44,45];
let disguises=0;

function props(layer:T.Group) {
  const stage=joint(layer);
  stage.name='little-theatre';
  const duck=makeToy(11);
  const actor=joint(stage);
  actor.name='tiptoe';
  actor.add(duck.root);
  const hat=cast('borrowed-crown',crown,'brass');
  hat.name='borrowed-crown';
  const feet=sides.map(side=>{
    const foot=cast('tiptoe-feet',g=>{
      g.add(oval(0xee670e,0,0,0,.106,.04,.116));
      for (let i=-1;i<=1;i++)g.add(oval(0xff8e08,.056*i,.012,.071,.062,.046,.093,10).rotateY(.3*i));
    });
    foot.position.set(.157*side,.039,.036);actor.add(foot);return foot;
  });
  const feathers=cast('tail-tuft',g=>{
    for (let i=-1;i<=1;i++)g.add(oval(i?butter:0xffde34,.096*i,0,0,.093,.211,.081).rotateZ(i*.54));
  });
  duck.body.add(feathers); feathers.position.set(0,.55,-.483);
  const crate=cast('block-costume',g=>{
    // Like a building brick with a hollow centre. The big yellow head
    // looks over one edge and the webbed feet poke out underneath.
    g.add(block(blue,0,0,0,1.19,.657,1.137,.102),
      block(0x19dbb0,0,.271,0,1.218,.089,1.162,.042),
      part(geo.ring(.226,.042,24),plastic(P.white),0,0,.563),
      part(starGeo(),plastic(butter),0,.01,.601,.342));
    for (const s of sides) for(const j of sides) g.add(oval(P.cream,s*.465,j*.188,.572,.036));
  });
  crate.name='duck-block';
  crate.position.y=.364;actor.add(crate);
  const hide=joint(stage);
  hide.add(cast('hide-and-seek',g=>{
    g.add(block(0xff515b,0,.477,0,1.135,.954,.69,.103),
      block(red,0,.481,.325,.95,.768,.092,.042),
      block(P.cream,0,.493,.379,.863,.722,.091,.045),
      block(0x0f85ff,0,.488,.415,.773,.634,.094,.045));
    // A tiny pitched roof, chimney and a round attic light.
    g.add(block(blue,0,.955,0,1.238,.082,.821,.041),
      block(0x12d2b8,0,1.037,0,.729,.221,.58,.084),
      block(red,.411,1.232,-.1,.178,.456,.189,.03),
      block(P.cream,.411,1.421,-.1,.211,.116,.236,.035),
      oval(P.cream,0,1.124,.299,.115,.115,.028),
      oval(butter,0,1.124,.324,.078,.078,.028));
    for (const s of sides) g.add(block(0x034ada,s*.29,1.189,0,.806,.146,.858,.069).rotateZ(-s*.634),
      block(blue,s*.287,1.235,0,.818,.137,.883,.06).rotateZ(-s*.634));
    for(const i of sides) g.add(oval(0x24bd8b,.106*i,.391,.481,.138,.072,.046).rotateZ(i*.56));
    for(let j=0;j<6;j++)g.add(oval(P.white,.133*sin(j*PI/3),.562+.133*Math.cos(j*PI/3),.481,.084));
    g.add(oval(butter,0,.562,.546,.118));
  }));
  hide.rotation.y=-.17;hide.visible=false;
  const plinth=cast('button-saucer',g=>{
    g.add(oval(blue,0,.083,0,.47,.119,.414),
      oval(P.cream,0,.141,0,.449,.084,.414));
  });
  const prize=cast('borrowed-star',g=>{
    g.add(part(starGeo(),plastic(0xff912d),0,0,-.031,.884),
      part(starGeo(),plastic(0xffd425),0,0,.016,.802));
    for(const s of sides)g.add(oval(ink,s*.083,.024,.107,.032,.047,.022,10),
      oval(0xff6768,s*.135,-.042,.108,.044,.024,.016,10));
    g.add(part(geo.smile(),plastic(ink),0,-.041,.116,.056).rotateZ(PI));
  },'brass');
  prize.name='stolen-star';
  const shade=blob(.88);stage.add(plinth,prize,shade);
  const rays=cast('oops',g=>{
    for(let i=-1;i<=1;i++)g.add(block(P.cream,i*.294,-abs(i)*.084,0,.094,.32,.089,.042).rotateZ(-i*.594));
  });
  stage.add(rays);
  stage.traverse(o=>{o.castShadow=o.receiveShadow=false;});
  return {stage,actor,duck,feet,hat,crate,hide,prize,shade,rays,plinth,feathers};
}

export function mischief(id:number,layer:T.Group,camera:T.PerspectiveCamera,lendCrown:Activity['lendCrown']) {
  if(!rooms.includes(id))return;
  let p:ReturnType<typeof props>|undefined;
  const origin=new T.Vector3(), beak=new T.Vector3(), glance=new T.Vector3();
  let wait=id===41||id===1?3.45:4.8+id%5;
  let t=0,caught=0,foot=-1,side=1,style=0,appeared=false;
  let myTurn=0, pop=false;
  let lender:T.Object3D|undefined;
  const target=new T.Vector3();
  let burst:(()=>void)|undefined;
  function show() {
    p??=props(layer);
    const first=id===41?2:id===1?1:0;
    style=(first+disguises+myTurn)%3;
    side=(id+myTurn)%2?1:-1;
    appeared=true;myTurn++;t=caught=0;foot=-1;pop=false;
    p.stage.visible=true;
    p.hide.visible=style===0;
    p.hat.visible=style===1;
    lender=p.hat.visible?lendCrown?.(true):undefined;
    p.duck.body.add(p.hat);
    p.hat.position.set(-.063,.984,.109);
    p.hat.scale.setScalar(.628);
    p.crate.visible=style===2;
    p.hide.position.set(side*2.24,.008,3.09);
    p.plinth.position.set(-side*2.07,.012,2.99);
    p.stage.userData.act='sneak';
  }
  function point() {
    if (!p||!appeared||caught)return;
    const q=p.actor.position;
    const m=camera.position.z/(camera.position.z-q.z);
    return glance.set(q.x*m,camera.position.y+(q.y+.824-camera.position.y)*m,0);
  }
  return {
    get active(){return appeared;},
    // Duck pauses by the saucer for just long enough for one pat.
    invitation(){if(t>=4.78 && t<6.17)return point();},
    point,
    tick(dt:number, quiet:boolean) {
      const still=reducedMotion();
      if (!appeared) {
        if ((wait-=dt)>0 || !quiet) return;
        show();
      }
      const {stage,actor,duck,feet,hat,crate,hide,prize,shade,rays,feathers}=p!;
      if(caught)caught+=dt;
      else t+=dt;
      if (caught>2.53 || t>10.47) {
        if (lender) { lendCrown?.(false); lender=undefined; }
        stage.visible=appeared=false;
        wait=18.4;
        return;
      }
      const walk=still?.59:ease((t-1.15)/3.6);
      const run=still?0:ease((t-6.17)/3.22);
      const turn=still?0:ease((t-5.61)/.66);
      const steal=still?1:ease((t-4.58)/.59);
      const surprise=still?0:sin(PI*clamp(caught/.42));
      const reveal=still?Number(!!caught):ease((caught-.87)/.53);
      const hideIt=still?0:ease(caught/.29)*(1-reveal);
      const out=still?0:caught?ease((caught-1.99)/.54):ease((t-9.92)/.55);
      const v=(still?1:ease(t/.35))*(1-out);
      const behind=style===0 && !still ? (1-ease((t-.35)/1.65))+ease((t-8.66)/1.08):0;
      const peek=behind*(1-ease(caught/.28));
      const movement=sin(PI*walk)+sin(PI*run);
      const phase=walk*PI*9+run*PI*12;
      const rocking=still||caught?0:movement;
      const x=side*(2.36-3.887*walk+3.887*run-.584*peek);
      const z=2.977+.694*movement-.74*peek;
      actor.position.set(x,.035+.11*abs(sin(phase))*rocking+.21*surprise,z);
      const facing=(-side*1.15+side*(turn*2.27+.39*sin(t*4)))*(1-ease(caught/.145));
      actor.rotation.y=still?0:facing*(1-peek)+side*peek*1.986;
      actor.rotation.x=.37*peek;
      actor.rotation.z=still?0:.119*sin(phase)*rocking+side*.13*sin(t*15)*peek-.17*side*surprise;
      actor.scale.setScalar(1.286*v);
      duck.tick(still||caught?0:t,dt);
      duck.root.position.y=style===2?.164:.053;
      duck.root.rotation.z=still?0:.049*sin(phase)*rocking;
      hat.rotation.z=still?-.227:-.24+.19*surprise+.122*sin(t*7);
      // Fly the crown back onto Bear's moving head before Duck leaves.
      if (lender) {
        const flyIn=!still && !caught && t<.68;
        const u=flyIn?1-ease(t/.68):still?Number(!!caught):ease(caught?(caught-1.36)/.72:(t-9.35)/.69);
        if (u>=1 && !flyIn) {
          lendCrown?.(false); lender=undefined; hat.visible=false;
        } else if (u>0) {
          duck.body.localToWorld(target.set(-.063,.984,.109));
          if (hat.parent!==stage) stage.add(hat);
          hat.position.copy(stage.worldToLocal(target));
          hat.position.lerp(stage.worldToLocal(lender.getWorldPosition(target)),u);
          hat.position.y+=sin(PI*u)*1.49;
          hat.scale.setScalar(.81+u*.66); hat.rotation.z=sin(PI*u)*.33;
        } else if (hat.parent!==duck.body) {
          duck.body.add(hat);hat.position.set(-.063,.984,.109);hat.scale.setScalar(.628);
        }
      }
      feathers.rotation.z=still?0:.55*sin(t*21);
      for(const eye of duck.eyes) if(caught)eye.scale.y=eye.scale.x*(1.55-.42*reveal);
      feet.forEach((f,i)=>{
        const k=sin(phase+i*PI)*rocking;
        f.position.y=.039+Math.max(0,k)*.183;
        f.position.z=.036+.157*k;
        f.rotation.x=k*.443;
      });
      if (!still && !caught && rocking>.37 && foot!==Math.floor(phase/PI)) {
        foot=Math.floor(phase/PI);
        if (foot%2===0) audio.material('plush',.25);
      }
      if (!caught && steal>.5 && !pop) {pop=true;audio.material('metal',.48);stage.userData.act='escape';}
      shade.position.set(x,.018,z);shade.scale.setScalar(v*(.891-.215*surprise));
      crate.rotation.z=still?0:.07*sin(phase+.4)*rocking;
      hide.scale.setScalar(v);
      p!.plinth.scale.setScalar(v);
      rays.visible=!!caught && caught<.74;
      rays.position.set(x,2.198+surprise*.24,z+.089);
      rays.scale.setScalar(still?.84:1+surprise*.35);
      duck.body.localToWorld(beak.set(0,.58,.696));
      layer.worldToLocal(beak);
      if(!caught) {
        prize.position.set(-side*2.07,.528,2.99).lerp(beak,steal);
        prize.position.y+=still?0:.289*sin(PI*steal)+.072*sin(t*4);
      } else {
        // Freeze on the very frame the finger caught, then tuck the stud
        // behind one wing. Give it back with a little flourish.
        prize.position.set(x+side*.38,.52,z-.641).lerp(origin,1-ease(caught/.29));
        prize.position.lerp(beak.set(-side*2.07,.528,2.99),reveal);
        prize.position.y+=still?0:sin(PI*reveal)*1.87;
        if (reveal===1 && caught-dt<(still?.01:1.4)) {
          burst?.(); burst=confetti(layer,prize.position.clone(),{stars:true,n:12,power:2.13});
          audio.material('glass',.83);
          duck.squash(.816);
        }
      }
      prize.rotation.z=still?0:.134*sin(t*4)-side*2*PI*reveal;
      prize.scale.setScalar(v*(1-.391*steal*(1-reveal))*(1-.47*hideIt));
    },
    catch(f:Touch) {
      if (!p || !appeared || caught || f.count>1 || t<.26 || t>10.09) return false;
      const near=(q:T.Vector3,h:number,r:number)=>{
        const k=1-q.z/camera.position.z;
        return Math.hypot(f.x*k-q.x,camera.position.y+(f.y-camera.position.y)*k-q.y-h)<r;
      };
      if (!near(p.actor.position,.775,f.key?.808:1.02) && !near(p.prize.position,0,f.key?.452:.53)) return false;
      p.stage.userData.act='caught';
      disguises=(disguises+1)%3;
      origin.copy(p.prize.position);
      caught=.001;
      audio.chime('squeak');p.duck.squash(.82);
      return true;
    },
    dispose(){burst?.();p?.duck.dispose();},
  };
}
