/* A railway through the child's own toy box. Only a copy of the artwork
 * and the five towers ride along. A visit never edits or saves either. */
import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, plastic, reducedMotion } from '../world/kit';
import { cab } from './express-cab';
import { recall } from './memory';
import { locomotive } from './express-engine';
import { valley, type Stop } from './express-valley';
import { Scene, at, clamp, colors, mark } from './land-kit';
import type { Activity, PlayContext, Touch } from './types';

const stations:Stop[]=['village','paint','garden'];
const keyAt=(x:number)=>clamp(Math.round(x/2.59)+1,0,2);
const lane=(x:number)=>clamp(Math.round(x/1.428)+2,0,4);
type Grip='engine'|'drive'|'platform'|'key'|'depart';

function pressure(s:Scene) {
  const cloud=s.batch(18,geo.ball(10),plastic(P.white));
  cloud.name='express-steam';
  const pin=new T.Object3D(), colour=new T.Color();
  for(let i=0;i<18;i++) cloud.setColorAt(i,colour.setHex(colors[(i>>1)%colors.length]));
  cloud.visible=false;
  return (seconds:number,still:boolean)=>{
    cloud.visible=seconds<1.1;
    if(!cloud.visible)return;
    for(let i=0;i<18;i++) {
      const v=still?.38:clamp((seconds-Math.floor(i/2)*.044)*1.365,0,1);
      const sign=i%2?1:-1;
      const x=.961+v*1.96+.284*Math.sin(i);
      const y=still?2.029+(i>>1)*.245:1.473+v*3.29;
      pin.position.set(x*sign,y,.917);
      pin.scale.setScalar((still?.158:.35)*Math.sin(v*Math.PI)**.61);
      pin.updateMatrix();
      cloud.setMatrixAt(i,pin.matrix);
    }
    cloud.instanceMatrix.needsUpdate=true;
  };
}

export function make(ctx:PlayContext):Activity {
  const s=new Scene(ctx);
  const train=locomotive(s);
  const steam=pressure(s);
  // Only request a model for an occupied seat. Boarding never waits for it.
  let passenger:ReturnType<typeof import('./souvenir').miniature>|undefined;
  if(recall('passenger')) void import('./souvenir').then(({savedTreasure,miniature})=>{
    if(ctx.gone())return;
    const recipe=savedTreasure('passenger');
    if(!recipe)return;
    passenger=miniature(recipe);
    passenger.root.position.set(1.03,2.856,1.477);
    passenger.root.scale.setScalar(1.17);
    train.engine.add(passenger.root);
  },()=>{ /* Duck still drives the train offline. */ });
  const hit=new T.Mesh(new T.BoxGeometry(7.94,5.163,1.11),new T.MeshBasicMaterial({visible:false}));
  hit.position.set(0,2.473,1.021);
  train.engine.add(hit);
  let controls:ReturnType<typeof cab>|undefined;
  let view:ReturnType<typeof valley>|undefined;
  let rider:{id:number;grip:Grip;x:number;y:number;age:number;idle:number}|undefined;
  let cord:number|undefined;
  const hands=new Map<number,{x:number;y:number;dye?:number}>();
  let aboard=false,stop:Stop|undefined;
  let warmFrame=0;
  let elapsed=0,offset=0,step=0,pull=0,whistled=false;
  let speed=0,distance=0,bend=0,driven=false,pressureTime=2,pressed=-1,firstKey=-1,lastClack=-1;
  let entry=1,visited=false,next=0;
  const explored=new Set<Stop>();
  let returned=false,answered=0,coast=1;

  function prepare() {
    controls??=cab(s);
    controls.dashboard.visible=aboard;
    view??=valley(s,controls.dashboard);
    return controls;
  }
  function travel(on:boolean,destination?:Stop) {
    const stamp=stop && visited ? stations.indexOf(stop) : -1;
    aboard=on;stop=destination;entry=0;visited=false;
    train.platform.visible=train.duck.root.visible=!on||!!stop;
    speed=on&&!stop?3.24:0;
    pressureTime=2;bend=0;offset=0;coast=1;
    steam(pressureTime,reducedMotion());
    if(on){
      const desk=prepare();
      desk.tickets(stations.map(station=>explored.has(station)),stamp);
      if(stamp!==-1 && explored.size===stations.length)coast=0;
      desk.pose(0,!!stop,pull,pressed,0,false);
      view!.pose(0,0,stop,distance,reducedMotion(),bend);
      desk.dashboard.updateMatrixWorld(true);
    } else if(controls)controls.dashboard.visible=false;
  }
  function toot() {
    whistled=true;
    ctx.sound('train');
    speed=6.23;
    pressureTime=0;
    distance+=reducedMotion()?1.74:.114;
  }
  function roll(amount:number) {
    const last=distance;
    distance+=amount;
    if(elapsed-lastClack>.101 && Math.floor(last*2.5)!==Math.floor(distance*2.5)){
      lastClack=elapsed;
      audio.material('wood',Math.floor(distance*2.5)%2?.361:.247);
    }
  }
  // Every finger can paint its own ribbon or play a row of houses.
  // Keep the train at the stop until everyone has lifted their hands.
  function visit(p:Touch) {
    const hand=hands.get(p.id);
    if(!stop)return;
    answered=elapsed;
    visited=true;
    const x=clamp(p.x,-3.519,3.519),y=clamp(p.y,1.915,5.169);
    if(!hand) {
      const dye=stop==='paint'?view!.mark({x,y}):undefined;
      if(stop!=='paint')view!.pat(lane(x),stop);
      hands.set(p.id,{x,y,dye});
      return;
    }
    if(stop==='paint')view!.mark({x,y},hand,hand.dye);
    else {
      const last=lane(hand.x),end=lane(x),dir=Math.sign(end-last);
      for(let j=last;j!==end;j+=dir)view!.pat(j+dir,stop);
    }
    hand.x=x;hand.y=y;
  }
  function down(p:Touch) {
    const grip=(grip:Grip)=>{rider={id:p.id,grip,x:p.x,y:p.y,age:0,idle:0};};
    if(rider && rider.grip!=='drive')return;
    if(!aboard) {
      grip('engine');
      train.duck.squash(.398);
      if(p.x>.512&&p.y>2.61)ctx.sound('duck');
      else audio.material('metal',.63);
      return;
    }
    if(stop) {
      if(p.key==='depart'||p.y<1.338){
        if(hands.size)return;
        grip('depart');
        pressed=3;
        train.duck.squash(.476);
        audio.material('metal',.67);
      } else visit(p);
      return;
    }
    // A passenger can hold the whistle while another finger steers.
    if(p.key==='whistle') {
      if(cord==null){cord=p.id;pull=.29;toot();}
      return;
    }
    if(rider)return;
    if(p.key==='platform') {
      if(cord!=null)return;
      grip('platform');
      pressed=4;
      ctx.sound('duck');
    } else if(stations.includes(p.key as Stop)||p.y<1.358) {
      if(cord!=null)return;
      grip('key');
      pressed=stations.indexOf(p.key as Stop);
      if(pressed<0)pressed=keyAt(p.x);
      firstKey=pressed;
      audio.material('rubber',.89);
    } else {
      grip('drive');
      driven=true;speed=4.637;
      bend=clamp(p.x*.36,-1,1);
      roll(reducedMotion()?1.211:.128);
      audio.material('wood',.73);
    }
  }
  function move(p:Touch) {
    if(hands.has(p.id))return visit(p);
    if(cord===p.id){pull=clamp(.29-p.dy,.18,1.582);return;}
    if(rider?.id!==p.id)return;
    const {x,y,grip,age}=rider;
    if(grip==='engine'||grip==='depart'){
      offset=clamp(p.dx*(grip==='engine'?.463:1.431),-.42,.42);
    } else if(grip==='key'){
      const i=Math.abs(p.dx)>.42?keyAt(p.x):firstKey;
      if(i!==pressed){pressed=i;audio.material('rubber',.58);}
    } else if(grip==='drive'){
      const dx=p.x-x,dy=p.y-y;
      bend=clamp(p.x*.36,-1,1);
      const amount=(Math.abs(dy)>Math.abs(dx)?-dy:dx)*.79;
      roll(amount);
      speed=clamp(amount/Math.max(.016,p.age-age),-5.29,5.29);
    }
    rider.x=p.x;rider.y=p.y;rider.age=p.age;rider.idle=0;
  }
  function up(p:Touch,cancelled:boolean) {
    if(hands.has(p.id)){
      if(!cancelled)visit(p);
      hands.delete(p.id);return;
    }
    if(cord===p.id){
      cord=undefined;
      if(cancelled){pull=0;pressureTime=2;speed=0;}
      return;
    }
    if(rider?.id!==p.id)return;
    const {grip,age}=rider;
    if(grip==='key' && !cancelled)move(p);
    const key=pressed;
    rider=undefined;
    pressed=-1;
    if(cancelled){
      offset=0;speed=0;bend=0;coast=1;
      if(cord==null){pull=0;pressureTime=2;}
      return;
    }
    if(grip==='engine'||grip==='depart'){
      if(stop && visited){
        explored.add(stop);
        while(explored.size<stations.length && explored.has(stations[next]))next=(next+1)%stations.length;
      }
      travel(true);
      ctx.sound('train');
    } else if(grip==='platform'){
      returned=true;
      explored.clear();
      whistled=driven=false;next=0;
      travel(false);
      offset=0;
    } else if(grip==='key'){
      next=(key+1)%3;
      travel(true,stations[key]);
      audio.bell([649,768,931][key],.137,.787);
    } else if(grip==='drive'){
      coast=0;
      if(Math.hypot(p.dx,p.dy)<.419)speed=3.726;
      else if(p.age-age>.119)speed=0;
    }
  }
  function hint(){
    if(!aboard)return [mark(train.duck.body,0,.686,.374)];
    if(!controls)return null;
    if(stop){
      if(!visited)return stop==='paint'?[at(-2.036,3.147),at(1.811,4.067)]:[at(0,2.778,.752)];
      return [mark(controls.departure)];
    }
    if(!whistled)return [mark(controls.whistle),mark(controls.whistle,0,-1.284)];
    if(!driven)return [at(-1.956,2.482),at(1.859,3.36)];
    if(explored.size===stations.length)return [mark(controls.platform)];
    return [mark(controls.keys[next])];
  }
  const exterior=[hit];
  return s.finish({
    targets:()=>aboard?controls!.hits:exterior,
    hint,down,move,up,canExplore:()=>returned&&!aboard,
    tick(t,dt) {
      const still=reducedMotion();
      elapsed+=dt;
      // Give Duck a few frames to appear. Assemble the hidden controls
      // and scenery separately, before a boarding tap needs both.
      // A fixed delay can put all that work on the first touch.
      if (!view) {
        warmFrame++;
        if (warmFrame===4) {
          controls=cab(s);
          controls.dashboard.visible=false;
        } else if (warmFrame>4) prepare();
      }
      entry=still?1:Math.min(1,entry+3.281*dt);
      const swell=still?0:Math.sin(Math.PI*entry);
      if(!rider)offset*=still?0:Math.exp(-12*dt);
      else rider.idle+=dt;
      if(cord==null)pull*=still?0:Math.exp(-13*dt);
      // The engine answers the first pat at a stop with a little chuff.
      // Its two arrows stay on, even in reduced motion.
      const since=elapsed-answered;
      const call=stop && visited && !still && since>.369 && since<1.009 ?
        Math.sin(Math.PI*(since-.369)/.64) : 0;
      if(!aboard||stop) {
        // The whole engine is the boarding button, including the wheels.
        if(!still)step+=dt*(rider?3.36:stop?.619:.191);
        train.pose(t,offset,step+offset,!!stop,still,!!rider,call);
        if(passenger) {
          passenger.root.rotation.z=-.178+(still?0:.093*Math.sin(t*4));
          passenger.root.position.y=2.856+(still?0:.064*Math.sin(t*5)+.24*call);
        }
      }
      if(!aboard||!controls||!view)return;
      controls.dashboard.scale.setScalar(1+.018*swell);
      controls.pose(t,!!stop,pull,pressed,stop?call:swell,visited);
      const driving=rider?.grip==='drive'?rider:undefined;
      if(!stop&&!still){
        if(!driving)bend*=Math.exp(-dt*1.815);
        // Keep moving under a resting finger, but let each stroke drive
        // the ties directly without adding automatic forward travel.
        const target=cord!=null?3.037+pull*2:driving?4.63:1.074;
        if(!driving || driving.idle>.086){
          speed=T.MathUtils.damp(speed,target,driving?4.218:1.458,dt);
          roll(speed*dt);
        }
      }
      coast=Math.min(1,coast+dt);
      const power=driving?1:still?Number(coast<.59):1-T.MathUtils.smoothstep(coast,.26,1);
      view.pose(t,dt,stop,distance,still,bend,power);
      pressureTime+=dt;
      if(cord!=null && pressureTime>1.063)pressureTime=0;
      steam(pressureTime,still);
    },
    dispose(){passenger?.dispose();view?.dispose();},
  });
}
