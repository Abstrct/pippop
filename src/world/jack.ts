/* The parcel on the welcome drum. The back edge of the lid pivots above
 * a spring-loaded plate. Load only the one toy that's about to jump. */
import * as T from 'three';
import { audio } from '../core/audio';
import { cast, band, cord, joint, oval, tau } from './craft';
import { P, blob, confetti, disposeTree, geo, part, plastic, reducedMotion, trimGeometry } from './kit';
import { makeToy, type ToyCtl } from './toys';
import { world } from './world';
import { recall, remember } from '../play/memory';

const order = [18,8,17,2,13,6,14,22,9,4,20,1,7,12,16,3,11,21,15,10,5,19];
const smooth = (v: number) => {
  const k = T.MathUtils.clamp(v,0,1);
  return k*k*(3-2*k);
};

export function jack(box: T.Group, hinge: T.Group, reframe: (open: boolean)=>void) {
  const lift = joint(box);
  lift.visible = false;
  lift.userData.pick = 'guest';
  const spring = cast('jack-coil',g=>{
    g.add(cord(0xffca22,.052,Array.from({length:61},(_,i) => {
      const t=i/60, a=t*tau*3.5;
      return [.371*Math.sin(a),t,.371*Math.cos(a)];
    }),84));
    g.add(band(P.red,.012,.366,.093,32));
  });
  spring.position.y=1.865;
  const tray = joint(lift);
  tray.add(cast('jack-tray',g=>{
    g.add(part(geo.cyl(.664,.61,.087,40),plastic(0xe12259)),
      band(0xffaf17,0,.635,.05,40),
      part(geo.cyl(.607,.647,.065,40),plastic(P.cream),0,.066));
    for(let j=0;j<18;j++) {
      const a=tau*j/18;
      g.add(oval(P.cream,.669*Math.sin(a),-.023,.669*Math.cos(a),.026,.026,.026,8));
    }
  }));
  const shade=blob(.603);
  shade.position.y=.101;
  tray.add(shade);
  lift.add(spring);
  const hit = part(geo.ball(10),new T.MeshBasicMaterial({ visible:false }),0,.738,0,1.012,1.049,.983);
  tray.add(hit);
  let guest: ToyCtl | null = null;
  const next = recall('parcel');
  let number = typeof next === 'number' ? Math.max(0,order.indexOf(next)) : 0;
  let elapsed = 0, pat = 0, queued = false;
  type Act = 'closed' | 'open' | 'up' | 'stay' | 'down' | 'close';
  let act: Act = 'closed';
  function phase(next: Act) { act = next; elapsed = 0; }
  function clearGuest() {
    if (!guest) return;
    tray.remove(guest.root);
    disposeTree(guest.root);
    guest.dispose();
    guest=null;
  }
  function load() {
    clearGuest();
    guest=makeToy(order[number]);
    number=(number+1)%order.length;
    remember('parcel',order[number]);
    const root=guest.root;
    root.userData.pick='guest';
    root.position.y=.1;
    // Fit the wings as well as the nose through the rim.
    const size=new T.Box3().setFromObject(root).getSize(new T.Vector3());
    root.scale.setScalar(Math.min(1.526/guest.height,1.81/Math.max(size.x,size.z)));
    tray.add(root);
    trimGeometry(world.scene);
    pat=0;
  }
  function press(toy=false) {
    if(toy && guest) {
      guest.squash(.811);
      pat=1;
      if(act==='stay') elapsed=0;
      audio.chime('squeak');
      confetti(box,new T.Vector3(0,2.7,.57),{n:10,stars:true,power:1.712});
    } else if (act==='closed') {
      phase('open'); reframe(true);
      audio.chime('open');
    } else if (act==='stay') {
      phase('down'); queued=true;
      audio.chime('boop');
    } else {
      queued=true;
      audio.chime('tap');
    }
  }
  function reset() {
    lift.visible=false;
    hinge.rotation.x=0;
    clearGuest();
    queued=false;
    if (act!=='closed') reframe(false);
    phase('closed');
  }
  function tick(t:number,dt:number) {
    if(act==='closed') return;
    const still=reducedMotion();
    elapsed+=dt;
    pat=Math.max(0,pat-dt*2.417);
    // Let the chime and the lid respond before building what's inside.
    // The spring stays hidden during the first part of the lift.
    if (act==='open' && !guest && (still || elapsed>=.09)) load();
    if(act==='open' && (still || elapsed>=.381)) {
      phase('up');
    } else if(act==='up' && (still || elapsed>=.699)) {
      phase('stay');
    } else if(act==='stay' && (queued || elapsed>6.5)) {
      phase('down');
    } else if(act==='down' && (still || elapsed>.246)) {
      if(queued) { queued=false; load(); phase('up'); }
      else phase('close');
    } else if(act==='close' && (still || elapsed>.436)) {
      const again=queued;
      reset();
      if(again) press();
      return;
    }
    const angle=act==='open'?smooth(elapsed/.41):act==='close'?1-smooth(elapsed/.417):1;
    hinge.rotation.x=-2.349*angle;
    lift.visible=act!=='open' && act!=='close';
    if(!lift.visible) return;
    let rise=1;
    if(act==='up') {
      if(!elapsed) {
        audio.chime('boing');
        for(const s of [-1,1]) confetti(box,new T.Vector3(s*.921,2.17,.08),{n:9,stars:true,power:2.841});
      }
      if(!still) rise=1-Math.exp(-7.8*elapsed)*(Math.cos(13*elapsed)+.6*Math.sin(13*elapsed));
    } else if(act==='down') rise=still?0:1-smooth(elapsed/.241);
    const hop=still?0:Math.sin(Math.PI*pat)*.313;
    const height=.97+1.56*rise+hop;
    tray.position.y=height;
    const angleY=([3,5,7,8,9,10,12,14,19].includes(guest?.typeId??0) ? -.402 : .073);
    tray.rotation.y=angleY+(still?0:.386*Math.sin(t*1.63)+.278*(rise-1));
    tray.rotation.z=still?0:.032*Math.sin(t*2.73)+.148*hop;
    // Collapse below the lip instead of letting parts poke through the box.
    tray.scale.setScalar(.03+.97*smooth(rise*1.516));
    spring.scale.y=Math.max(.005,height-spring.position.y);
    spring.visible=height>spring.position.y;
    guest?.tick(t,dt);
  }
  return { press, tick, reset, get closed() {return act==='closed';} };
}
