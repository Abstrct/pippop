/* A child moves one or several rod puppets, then presses the big triangle
 * to put on the show. Each actor remembers one short path in this room.
 * Only the curtain's choice of cast is kept. No movements are saved. */
import * as T from 'three';
import { audio } from '../core/audio';
import { confetti, ease, geo, part, plastic, reducedMotion } from '../world/kit';
import { makeToy, type ToyCtl } from '../world/toys';
import { clamp, group, handle, mark, mix, shade } from './land-kit';
import { notes, pattern } from './pegs';
import { theatre } from './theatre';
import { factoryChoice, recall, remember } from './memory';
import type { Activity, PlayContext, Point, Touch } from './types';

const regular=[
  [11,1,18], [13,12,11], [9,8,14], [7,5,6],
  [4,2,22], [17,18,20], [10,16,19], [3,21,15],
];
const {sin,cos,PI}=Math;
const seat=(i:number)=>(i-1)*2.07;
const rest=1.424;
const spot=(i:number)=>({x:seat(i),y:rest});

interface Pose extends Point { time:number }
interface Take {
  id:number;
  start:Point;
  moves:Pose[];
}
export type Puppet = Pick<ToyCtl,'typeId'|'root'|'height'|'tick'|'squash'|'dispose'> & {
  voice?: Parameters<PlayContext['sound']>[0];
};
interface Player {
  i:number;
  stage:T.Group;
  rod:T.Mesh;
  shadow:T.Mesh;
  toy:Puppet;
  height:number;
  take?:Take;
  routine:Pose[];
  bounce:number;
  elapsed:number;
  duration:number;
}
function pose(p:Player,t:number,duet:boolean) {
  const moves=p.routine;
  if(!moves.length) {
    const phase=PI*2*t;
    // The two hand-built performers turn in for a kiss, then spring apart.
    if(duet && p.i<2) {
      const inward=p.i===0?1:-1;
      const meet=sin(phase*.5)**4;
      return {x:seat(p.i)+inward*(.52*meet-.13*sin(phase)),y:rest+.57*Math.abs(sin(phase))};
    }
    return {x:seat(p.i)+.31*sin(phase),y:rest+.675*Math.abs(sin(phase))};
  }
  const step=t*moves.at(-1)!.time;
  const index=moves.findIndex(a=>a.time>=step);
  if(index<1)return moves[0];
  const a=moves[index-1],b=moves[index];
  const k=clamp((step-a.time)/Math.max(.001,b.time-a.time),0,1);
  return {x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)};
}

export function make(ctx:PlayContext):Activity {
  const {root}=ctx;
  const score=pattern();
  const band=score?.some(Boolean)?score:undefined;
  const beat=.321;
  let music=Infinity,playedColumn=-1;
  const stage=theatre(root);
  // Slot zero belongs only to the child's own creation. Append this cast so
  // old choices keep their meanings and a shelf visit never loses its lead.
  const troupes=regular.slice();
  const animal=ctx.lead ? undefined : factoryChoice();
  let guest:((type:number)=>Puppet)|undefined;
  let duet=false;
  if(animal) {
    // Open immediately, even if these optional parts take a long time.
    void import('./factory-puppet').then(({puppet})=>{
      const friend=recall('factory.friend');
      duet=Array.isArray(friend) && friend.length===3 &&
        friend.every(k=>Number.isInteger(k) && k>=0 && k<4) && friend.some((k,i)=>k!==animal[i]);
      guest=type=>{
        const other=type===-1 && Array.isArray(friend);
        const toy=puppet(other?friend:animal);
        if(other)toy.root.name='animal-friend';
        return toy;
      };
    },()=>{ /* The original eight troupes still work offline. */ });
  }
  const rack=new Map<number,Puppet>();
  function puppet(type:number,parent:T.Group) {
    let toy=rack.get(type);
    if(!toy) {
      toy=type<=0 && guest ? guest(type) : makeToy(type);
      rack.set(type,toy);
    }
    parent.add(toy.root);
    toy.root.visible=true;
    const cap=[5,6,7,9,12,19].includes(type)?1.172:type===1?1.55:1.396;
    const scale=Math.min(cap,2.08/toy.height);
    toy.root.scale.setScalar(scale);
    return toy;
  }
  const saved=recall('cast'), lead=ctx.lead;
  // Following the Factory photograph is a request to see that animal.
  // An ordinary visit still opens the child's chosen cast.
  const regularCast=ctx.invitedBy!==51 && typeof saved==='number' && Number.isInteger(saved) && !!regular[saved];
  let set=regularCast ? saved : 0;
  if(lead)set=Math.max(0,troupes.findIndex(group=>group.includes(lead)));
  let opening=set;
  const first=troupes[set].slice();
  if(lead) {
    const slot=first.indexOf(lead);
    if(slot!==-1) [first[slot],first[1]]=[first[1],first[slot]];
  }
  if(set)stage.paint(set%4);
  const players:Player[]=first.map((type,i)=>{
    const stand=group(root,seat(i),rest,i===1?.226:-.166,'player'+i);
    const toy=puppet(type,stand);
    const rod=part(geo.cyl(.061,.069,1,12),plastic(0xffc168),0,0,-.12);
    rod.castShadow=false;
    stand.add(rod);
    const shadow=shade(root,.829,stand.position.x,1.169,stand.position.z);
    handle(stand,0,.741,0,.88,.938,.668);
    return {i,stage:stand,rod,shadow,toy,height:toy.root.scale.x*toy.height,routine:[],bounce:0,elapsed:0,duration:0};
  });
  let playing=0, change=0, flipped=false, turn=0, cue=0;
  let centre=!!lead, touched=false;
  if(centre)players[1].bounce=1;
  function call(actor:Player){
    if(actor.toy.voice)return ctx.sound(actor.toy.voice);
    switch(actor.toy.typeId) {
      case 1: ctx.sound('giggle');break;
      case 8: ctx.sound('train');break;
      case 11: ctx.sound('duck');break;
      case 18: audio.chime('squeak');break;
      default: ctx.sound('boing');
    }
  }
  function start(actor:Player,delay:number) {
    if(actor.take)return;
    if(actor.toy.voice)actor.toy.squash();
    actor.elapsed=-delay;
    actor.duration=clamp(actor.routine.at(-1)?.time??1.133,.776,3.62);
    actor.bounce=1;
  }
  function perform() {
    if(change)return;
    players.forEach((actor,i)=>start(actor,i*.16));
    playing=Math.max(...players.map((actor,i)=>actor.duration+i*.16))+.227;
    if(band) {
      music=0;playedColumn=-1;
      playing=Math.max(playing,beat*band.length);
    }
    cue=0; turn++; audio.chime('make');
  }
  function cast(next:number) {
    set=next;
    stage.paint(set%4);
    // After a full circuit the toy picked on the shelf still has the lead.
    const lineup=lead && set===opening ? first : troupes[set];
    // Bear and Duck can switch places between two consecutive shows.
    // Clear the entire old cast before reparenting a single reused puppet.
    players.forEach(a=>a.toy.root.visible=false);
    players.forEach(a=>{
      a.toy=puppet(lineup[a.i],a.stage);
      a.height=a.toy.root.scale.x*a.toy.height;
      a.bounce=1;
    });
    flipped=true;
  }
  function changeCast() {
    if(change || players.some(a=>a.take))return;
    change=1;playing=cue=0;flipped=false;music=Infinity;
    // Switching rooms during the curtain close still changes the cast.
    // A visitor from the shelf always keeps their own independent show.
    if(!lead)remember('cast',(set+1)%troupes.length);
    players.forEach(a=>a.duration=0);
    audio.material('paper',.78);
  }
  function down(p:Touch) {
    touched=true;
    if(change)return;
    if(p.key==='curtain' || !p.key && Math.abs(p.x)>3.55) { changeCast();return; }
    if(p.key==='play' || p.y<1.114) { perform();return; }
    const i=p.key.startsWith('player')?Number(p.key.slice(-1)):clamp(Math.round(p.x/2.071)+1,0,2);
    const actor=players[i];
    if(!actor||actor.take)return;
    const {x,y}=actor.stage.position;
    actor.take={id:p.id,start:{x,y},moves:[{x,y,time:0}]};
    actor.duration=0;
    actor.bounce=1;
    actor.toy.squash(.63);
    call(actor);
  }
  function move(p:Touch) {
    const a=players.find(a=>a.take?.id===p.id);
    if(!a?.take)return;
    const {start,moves}=a.take;
    const x=clamp(start.x+p.dx,-2.435,2.435);
    const y=clamp(start.y+p.dy,1.181,4.823-a.height);
    a.stage.position.set(x,y,.413-.358*a.i);
    const prev=moves.at(-1)!;
    if(p.age-prev.time<.034 || Math.hypot(x-prev.x,y-prev.y)<.033)return;
    // Thin older samples evenly rather than clipping the end of a long drag.
    if(moves.length>=112) a.take.moves=moves.filter((_,i)=>!(i%2));
    a.take.moves.push({x,y,time:p.age});
  }
  function up(p:Touch,cancelled:boolean) {
    const a=players.find(a=>a.take?.id===p.id);
    if(!a?.take)return;
    if(!cancelled)move(p);
    const moves=a.take.moves;
    a.take=undefined;
    if(cancelled)return;
    if(moves.length>1 && (Math.hypot(p.dx,p.dy)>.28 || moves.length>6)){
      // Come home after the child's last movement, ready to start again.
      const tail=moves.at(-1)!;
      moves.push({...spot(a.i),time:tail.time+.369});
      a.routine=moves;
      cue=1;
      a.toy.squash(.48);
      audio.material('wood',.53);
    } else {
      start(a,0);
    }
    turn++;
  }
  return {
    down,move,up,
    targets:()=>stage.targets.concat(players.map(a=>a.stage)),
    tick(t,dt) {
      // Never swap a puppet under a finger, during a curtain change, or
      // after the first demonstration. Late guests join the next rotation.
      if(guest && troupes.length===regular.length && !change) {
        troupes.push([duet?-1:11,0,1]);
        if(!regularCast && !touched && t<2.2) {
          centre=true;
          opening=regular.length;
          cast(opening);
        }
      }
      const still=reducedMotion();
      if(still)t=0;
      const curtainSpeed=still?1:dt*.886;
      if(change) {
        change=Math.max(0,change-curtainSpeed);
        if(change<=.5 && !flipped)cast((set+1)%troupes.length);
        if(!change) {audio.chime('pop');players.forEach(a=>a.bounce=1);}
      }
      const closed=ease.inOut(Math.min(1,Math.min(change,1-change)*2.33));
      cue=Math.max(0,cue-dt*.759);
      // Play the peg colours on the footlights. Recorded paths always
      // win over the dancers' little answering hops.
      let mask=-1;
      if(band && music<beat*band.length) {
        const column=Math.floor(music/beat);
        mask=band[column];
        if(playedColumn!==column) {
          playedColumn=column;
          for(let i=0;i<5;i++)if(mask&(1<<i)){
            audio.bell(notes[i+2],.088,1.07);
            players[Math.floor(i/2)].bounce=1;
          }
        }
        music+=dt;
      }
      stage.tick(t,closed,playing,cue,set===opening,mask);
      if(playing>0) {
        playing=Math.max(0,playing-dt);
        if(!playing) {
          audio.chime('yay');
          confetti(root,new T.Vector3(0,4.232,1.533),{n:23,stars:true,power:2.14});
        }
      }
      const pair=duet && set===regular.length && playing>0 &&
        !players.some(a=>a.i<2 && (a.take || a.routine.length));
      for(const actor of players) {
        const {i,stage:stand,toy,rod,shadow}=actor;
        const v=stand.position;
        actor.bounce=Math.max(0,actor.bounce-dt*2.21);
        let tilt=0, turnIn=0;
        if(!actor.take){
          let x=seat(i), y=rest;
          if(actor.duration){
            const prev=actor.elapsed;
            actor.elapsed+=dt;
            if(prev<=0 && actor.elapsed>0 && playing>0)call(actor);
            const progress=clamp(actor.elapsed/actor.duration,0,1);
            if(!still) {
              const now=pose(actor,progress,pair);
              if(pair && i<2)turnIn=(i===0?.48:-.71)*sin(PI*progress)**2;
              x=now.x;y=now.y;
            } else if(progress>.2 && progress<.8) y=rest+.198;
            if(progress>=1) actor.duration=0;
          } else if(!still) {
            y+=.054*sin(t*2.561+i)+.328*sin(PI*actor.bounce);
          }
          tilt=clamp((v.x-x)*.213,-.247,.247);
          const k=still?1:1-Math.exp(-dt*22);
          v.x+=k*(x-v.x);v.y+=k*(y-v.y);
          v.z+=k*((i===1?.226:-.166)-v.z);
        }
        toy.tick(t,dt);
        toy.root.rotation.set(0,-v.x*.153+turnIn,still?0:tilt+.061*cos(t*2.221+i));
        // The flying toys bob above their origins. Seat the stick inside
        // each body rather than leaving a gap under a kite or saucer.
        const reach=toy.typeId===6?.809:Math.min(.449,actor.height*.351);
        rod.scale.y=v.y-.948+reach;
        rod.position.y=reach-rod.scale.y/2;
        shadow.position.set(v.x,1.169,v.z);
        shadow.scale.setScalar(1.82/(1+Math.max(0,v.y-rest)*.48));
        // Hide the cast behind the cloth during the hand-over.
        stand.visible=closed<.982;
        // Only the actor under a finger or performing a take is lit.
        const light=!!actor.take || actor.duration>0 && actor.elapsed>=0;
        stage.spot(i,v,light && !change);
      }
    },
    hint() {
      if(players.some(a=>a.routine.length) && turn%2===1) return [mark(stage.play)];
      if(set===opening && turn>=3)return [mark(stage.top)];
      const a=players[(turn+(centre?1:0))%3];
      return [mark(a.stage,0,.7),{x:a.i===1?1.74:-seat(a.i)*.723,y:3.81,z:.344}];
    },
    dispose(){ stage.dispose(); for(const toy of rack.values())toy.dispose(); },
  };
}
