/* A railway through the child's own toy box. Only a copy of the artwork
 * and the five towers ride along. A visit never edits or saves either. */
import * as T from 'three';
import { audio } from '../core/audio';
import { P, geo, plastic, reducedMotion } from '../world/kit';
import { cab } from './express-cab';
import { locomotive } from './express-engine';
import { valley, type Stop } from './express-valley';
import { Scene, at, clamp, colors, mark } from './land-kit';
import type { Activity, PlayContext, Touch } from './types';

const stations:Stop[]=['village','paint','garden'];
const lane=(x:number)=>clamp(Math.round(x/1.428)+2,0,4);
type Grip='engine'|'drive'|'whistle'|'platform'|'key'|'visit'|'depart';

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
  const hit=new T.Mesh(new T.BoxGeometry(7.94,5.163,1.11),new T.MeshBasicMaterial({visible:false}));
  hit.position.set(0,2.473,1.021);
  train.engine.add(hit);
  let controls:ReturnType<typeof cab>|undefined;
  let view:ReturnType<typeof valley>|undefined;
  let rider:{id:number;grip:Grip;x:number;y:number;age:number}|undefined;
  let aboard=false,stop:Stop|undefined;
  let elapsed=0,offset=0,step=0,pull=0,whistled=false;
  let speed=0,distance=0,bend=0,driven=false,pressureTime=2,pressed=-1,lastClack=-1;
  let entry=1,visited=false,next=0;
  const explored=new Set<Stop>();
  let returned=false;

  function prepare() {
    controls??=cab(s);
    controls.dashboard.visible=aboard;
    view??=valley(s,controls.dashboard);
    return controls;
  }
  function travel(on:boolean,destination?:Stop) {
    aboard=on;stop=destination;entry=0;visited=false;
    train.platform.visible=train.duck.root.visible=!on||!!stop;
    speed=on&&!stop?3.24:0;
    pressureTime=2;bend=0;offset=0;
    steam(pressureTime,reducedMotion());
    if(on){
      const desk=prepare();
      desk.pose(0,!!stop,pull,pressed);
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
  function down(p:Touch) {
    if(rider)return;
    const grip=(grip:Grip)=>{rider={id:p.id,grip,x:p.x,y:p.y,age:0};};
    if(!aboard) {
      grip('engine');
      train.duck.squash(.398);
      if(p.x>.512&&p.y>2.61)ctx.sound('duck');
      else audio.material('metal',.63);
      return;
    }
    if(stop) {
      if(p.key==='depart'||p.y<1.338){
        grip('depart');
        audio.material('metal',.67);
      } else {
        grip('visit');
        if(stop==='paint')view!.mark(p);
        else view!.pat(lane(p.x),stop);
        visited=true;
      }
      return;
    }
    if(p.key==='platform') {
      grip('platform');
      ctx.sound('duck');
    } else if(p.key==='whistle') {
      grip('whistle');
      pull=.232;
      toot();
    } else if(stations.includes(p.key as Stop)||p.y<1.358) {
      grip('key');
      pressed=stations.indexOf(p.key as Stop);
      if(pressed<0)pressed=clamp(Math.round(p.x/2.51)+1,0,2);
      audio.material('rubber',.89);
    } else {
      grip('drive');
      driven=true;speed=0;
      bend=clamp(p.x*.36,-1,1);
      roll(reducedMotion()?1.211:.128);
      audio.material('wood',.73);
    }
  }
  function move(p:Touch) {
    if(rider?.id!==p.id)return;
    const {x,y,grip,age}=rider;
    if(grip==='engine'||grip==='depart'){
      offset=clamp(p.dx*(grip==='engine'?.463:1.431),-.42,.42);
    } else if(grip==='whistle'){
      pull=clamp(.232-p.dy,.18,1.67);
    } else if(grip==='drive'){
      const dx=p.x-x,dy=p.y-y;
      bend=clamp(p.x*.36,-1,1);
      const amount=(Math.abs(dy)>Math.abs(dx)?-dy:dx)*.79;
      roll(amount);
      speed=clamp(amount/Math.max(.016,p.age-age),-5.29,5.29);
    } else if(grip==='visit'&&stop){
      if(stop==='paint')view!.mark(p,rider);
      else {
        const last=lane(x),end=lane(p.x),dir=Math.sign(end-last);
        for(let j=last;j!==end;j+=dir)view!.pat(j+dir,stop);
      }
    }
    rider.x=p.x;rider.y=p.y;rider.age=p.age;
  }
  function up(p:Touch,cancelled:boolean) {
    if(rider?.id!==p.id)return;
    const {grip,age}=rider;
    const key=pressed;
    rider=undefined;
    pressed=-1;
    if(cancelled){
      offset=0;pull=0;speed=0;bend=0;pressureTime=2;
      return;
    }
    if(grip==='engine'||grip==='depart'){
      if(stop && visited)explored.add(stop);
      travel(true);
      ctx.sound('train');
    } else if(grip==='platform'){
      returned=true;
      explored.clear();
      travel(false);
      offset=0;
    } else if(grip==='key'){
      next=(key+1)%3;
      travel(true,stations[key]);
      audio.bell([649,768,931][key],.137,.787);
    } else if(grip==='drive'){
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
      // The exterior gets its own first render. Make the controls and
      // the scenery on separate frames while the child looks at Duck.
      if(!controls&&elapsed>.119){
        controls=cab(s);
        controls.dashboard.visible=false;
      } else if(!view&&elapsed>.219)prepare();
      entry=still?1:Math.min(1,entry+3.281*dt);
      const swell=still?0:Math.sin(Math.PI*entry);
      if(!rider){
        offset*=still?0:Math.exp(-12*dt);
        pull*=still?0:Math.exp(-13*dt);
      }
      if(!aboard||stop) {
        // The whole engine is the boarding button, including the wheels.
        if(!still)step+=dt*(stop?.619:.191);
        train.pose(t,offset,step+offset,!!stop,still);
      }
      if(!aboard||!controls||!view)return;
      controls.dashboard.scale.setScalar(1+.018*swell);
      controls.pose(t,!!stop,pull,pressed);
      if(!stop&&rider?.grip!=='drive'&&!still){
        bend*=Math.exp(-dt*1.815);
        const target=rider?.grip==='whistle'?3.037+pull*2:1.074;
        speed=T.MathUtils.damp(speed,target,1.458,dt);
        roll(speed*dt);
      }
      view.pose(t,dt,stop,distance,still,bend);
      pressureTime+=dt;
      steam(pressureTime,still);
    },
    dispose(){view?.dispose();},
  });
}
