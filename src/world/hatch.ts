/* A guest toy for the empty shelves. Each egg has a hinged lid, one
 * spring-loaded bird and a large, stationary touch target. These shapes
 * exist only in the toy box. They never enter the list of club jars. */
import * as T from 'three';
import { chick, glaze } from './chick';
import { remember } from '../play/memory';
import { audio } from '../core/audio';
import { band, cast, joint, oval, sheet, tau } from './craft';
import { P, confetti, ease, geo, part, plastic, reducedMotion, starGeo } from './kit';

const {sin, cos, PI, abs} = Math;
const clamp = (x:number) => Math.max(0,Math.min(1,x));
const seam = (u:number) => .027 + .247 * abs((u*9)%1-.5)*2 - .124;

// The same nine-tooth edge on both pieces. Pigments follow the curved
// surface, so even the fine gold stripe bends around the back of the egg.
function shell(i:number, cap:boolean) {
  const paint = glaze[i];
  const y = cap ? .853 : 0;
  const z = cap ? -.637 : 0;
  const side = cap ? 1 : -1;
  return cast('nursery-'+i+(cap?'-lid':'-cup'),g=>{
    function spot(u:number,theta:number,extra=0): [number,number,number] {
      const r = .733*cos(theta)*(1-.161*sin(theta)) + extra;
      return [r*sin(tau*u), .922+.949*sin(theta)-y, r*cos(tau*u)-z];
    }
    g.add(sheet(paint,36,10,(u,v)=>spot(u,T.MathUtils.lerp(seam(u),side*PI/2,cap?v:1-v))),
      sheet(P.cream,36,1,(u,v)=>spot(u,seam(u)+side*(.016+.059*v),.008)),
      sheet(0xffdc7b,36,1,(u,v)=>spot(u,seam(u)+side*(.094+.028*v),.009)));
    if (!cap) {
      g.add(part(geo.cyl(.46,.39,.141,28),plastic(0x007c9d),0,.086),
        band(P.sun,.124,.424,.048,24));
    }
    for (let j=0; j<9; j++) {
      const theta = side*(cap?.546:.555);
      const [x,b,h]=spot(j/9,theta,.004);
      const dot = cap && (i+j)%2===0
        ? part(starGeo(),plastic(P.cream),x,b,h,.258,.258,.05)
        : oval(cap?P.cream:0xffe877,x,b,h,.077,.077,.016,8);
      dot.rotation.order='YXZ';
      dot.rotation.set(-theta-.11,tau*j/9,0);
      g.add(dot);
    }
    if (cap) g.add(oval(P.sun,0,1.865-y,-z,.157,.096,.154,12));
  },'paper');
}

function egg(parent:T.Group,i:number,x:number,y:number,hitMat:T.Material) {
  const group = joint(parent,x,y,.512);
  const foot=shell(i,false),cap=shell(i,true),bird=chick(i);
  const lid=joint(group,0,.853,-.637);
  lid.add(cap);
  group.add(foot,bird);
  bird.visible=false;
  // The fixed target is independent of the moving pieces. Even during
  // the big group hop a second touch lands on the same egg.
  const hit=part(geo.ball(10),hitMat,x,y+1,.52,1.053,1.093,.851);
  hit.userData.pick='egg-'+i;
  parent.add(hit);
  return {group, y, bird, lid, hit, open:i===4, lift:i===4?1:0, bounce:0};
}

export function hatchery(parent:T.Group, heights:number[]) {
  const group=joint(parent);
  const hitMat=new T.MeshBasicMaterial({visible:false});
  const eggs=glaze.map((_,i)=>egg(group,i,(i%3-1)*2.1,heights[2-Math.floor(i/3)]+.034,hitMat));
  const hits=eggs.map(e=>e.hit);
  let dance=0;
  function tap(i:number) {
    const egg=eggs[i];
    if(!egg)return;
    egg.open=!egg.open;
    if (egg.open) remember('chick',i);
    egg.bounce=1;
    if(eggs.every(e=>e.open)){
      audio.chime('yay');
      dance=1.98;
      confetti(group,new T.Vector3(0,6.88,1.574),{n:45,power:3.91,stars:true});
    } else {
      audio.chime(egg.open?'squeak':'pop');
      if(!egg.open)dance=0;
    }
  }
  return {
    group,hits,tap,
    guide() {
      const next=eggs.find(e=>!e.open)??eggs[4];
      return next.hit.getWorldPosition(new T.Vector3());
    },
    tick(t:number,dt:number) {
      const still=reducedMotion();
      dance=Math.max(0,dance-dt);
      for(let i=0;i<eggs.length;i++){
        const a=eggs[i];
        a.lift=still?Number(a.open):clamp(a.lift+dt*(a.open?2.35:-3.14));
        a.bounce=still?0:Math.max(0,a.bounce-dt*2.25);
        const hop=still?0:sin(a.bounce*PI);
        const wave=still||!dance?0:Math.max(0,sin(PI*4*dance+i*.981))*Math.min(1,dance*3);
        a.group.position.y=a.y+.082*wave;
        a.group.rotation.z=(i%2?1:-1)*hop*.169+wave*.137;
        a.group.rotation.y=still?0:sin(t*1.83+i)*.113;
        const k=clamp(a.lift*1.47);
        a.lid.rotation.x=-1.68*ease.out(k);
        a.lid.position.y=.853+.313*sin(PI*k)-.412*k;
        const up=clamp((a.lift-.2)*1.25);
        a.bird.visible=up>0;
        if(!a.bird.visible)continue;
        const spring=ease.back(up);
        const bob=still?0:sin(t*3.217+i*1.747)*.045;
        a.bird.position.set(0,.768+spring*.694+bob+.112*wave,.067);
        a.bird.rotation.set(-.061,still?0:sin(t*1.6+i)*.276,still?0:sin(t*2.09+i)*.112+wave*.196);
        a.bird.scale.setScalar(.56+.44*spring);
      }
    },
  };
}
