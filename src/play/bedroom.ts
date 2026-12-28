/* A room full of things the child has made. Each one does something right
 * here, as well as offering its home toy on the handle of the drawer. */
import * as T from 'three';
import { audio } from '../core/audio';
import { heartGeo, part, plastic, reducedMotion } from '../world/kit';
import { small } from '../world/small';
import { group, handle, mark, Scene, shade } from './land-kit';
import { factoryChoice } from './memory';
import { room } from './bedroom-shell';
import { bed, butterfly, lamp, painting } from './bedroom-props';
import type { Activity, PlayContext } from './types';
import type { Puppet } from './build-stage';

const { sin, PI, abs }=Math;
const { clamp, lerp, smoothstep }=T.MathUtils;

export function make(ctx:PlayContext):Activity {
  const {root}=ctx;
  const s=new Scene(ctx),house=room(s),art=painting(root),quilt=bed(root);
  const light=lamp(root),{bug,wings}=butterfly(root);
  const friend=group(root,2.688,1.185,.53,'friend');
  friend.name='bedroom-friend';
  handle(friend,0,0,0,.91,1.057,.45);
  const shadow=shade(root,1.2,2.688,.273,.53);
  const duck=s.toy(11,1.845,0,-.91,0,friend);
  duck.root.userData.pick='friend';
  let animal:Puppet|undefined;
  const choice=factoryChoice();
  if(choice)void import('./factory-puppet').then(({puppet})=>{
    if(ctx.gone())return;
    animal=puppet(choice);
    animal.root.position.y=-.91;
    animal.root.scale.setScalar(1.896/animal.height);
    friend.add(animal.root);
    duck.root.visible=false;
  }).catch(()=>{ /* Duck can stay if the factory chunk is offline. */ });
  const bear=s.toy(1,2.232,0,1.115,.046);
  bear.root.name='bedroom-bear';
  bear.root.userData.pick='bear';
  const rig=bear.bear!;
  const heart=part(heartGeo(),plastic(0xff2954,{glow:.34}));
  root.add(heart);
  // Soft handles follow the moving parts. Avoid raycasting the drum,
  // tiny stitches and the custom friend's many overlapping pieces on touch.
  handle(bear.root,0,.823,0,.593,.737,.424);
  const handles:T.Object3D[]=[];
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    if(o!==rig.plush)o.geometry=small(o.geometry);
    if(o.material.visible===false)handles.push(o);
  });
  const finger=new T.Vector3(),nose=new T.Vector3(),perch=new T.Vector3();
  const morning=new T.Color(0x77cbff),evening=new T.Color(0x312462),tint=new T.Color();
  let asleep=false,snuggle=false,looking=false;
  let night=0,pair=0,focus=0,press=1,pat=1;
  let flight=3,grip:number|undefined,tickled=false,visitFriend=false,guide=0;
  const hands=new Map<number,{key:string,dx:number}>();

  function tuck(value:boolean) {
    if(asleep===value)return;
    asleep=value;press=0;
    audio.chime(asleep?'nap':'wake');
    ctx.invite?.(33);
  }

  function pet(){
    pat=0;
    if(asleep)audio.chime('hug');
    else {bear.squash(.59);ctx.sound('giggle',1.055);}
  }

  function answer(){
    (animal??duck).squash(.83);
    if(asleep)audio.material('plush');
    else ctx.sound(animal?.voice??'duck',1.17);
  }

  function hop(next:boolean){
    if(snuggle===next)return;
    snuggle=next;
    answer();
    ctx.invite?.(51);
  }

  return s.finish({
    targets:()=>handles,
    hint(){
      if(looking)return [mark(art.frame)];
      switch(guide++%7){
        case 0:return [mark(light.light)];
        case 1:return [mark(friend),mark(rig.tie)];
        case 2:return [mark(bug)];
        case 3:return [mark(art.frame)];
        case 4:return [mark(house.train.root,0,.47)];
        case 5:return [mark(quilt.flap),mark(quilt.flap,0,asleep?-.725:1.2)];
        default:return [mark(bug),mark(friend)];
      }
    },
    down(p){
      if(looking||p.key==='picture'){
        looking=!looking;audio.material('paper');ctx.invite?.(11);return;
      }
      hands.set(p.id,{key:p.key,dx:0});
      switch(p.key){
        case 'cover': case 'lamp':tuck(!asleep);break;
        case 'window':house.call();ctx.invite?.(35);break;
        case 'friend':hop(!snuggle);break;
        case 'flutter':
          grip=p.id;flight=0;tickled=false;
          finger.copy(bug.position);
          audio.material('rattle');ctx.invite?.(46);break;
        default:pet();
      }
    },
    move(p){
      const hand=hands.get(p.id);
      if(!hand||looking)return;
      switch(hand.key){
        case 'window':house.pull(p.dx-hand.dx);break;
        case 'friend':if(abs(p.dx)>.44)hop(p.dx<0);break;
        case 'cover':case 'bear':
          if(abs(p.dy)>.587)tuck(p.dy>0);
          else if(abs(p.dx-hand.dx)>.81){pet();hand.dx=p.dx;}
          return;
        case 'flutter':
          if(grip===p.id)finger.set(clamp(p.x,-3.88,3.88),clamp(p.y,.667,5.47),1.91);
          break;
      }
      hand.dx=p.dx;
    },
    up(p,cancel){
      hands.delete(p.id);
      if(grip===p.id){
        grip=undefined;
        flight=cancel?3:0;
        perch.copy(finger);
        visitFriend=Math.hypot(p.dx,p.dy)>.37 &&
          Math.hypot(p.x-friend.position.x,p.y-friend.position.y)<1.21;
      }
    },
    tick(t,dt){
      const still=reducedMotion();
      const ease=(n:number,on:boolean,rate:number)=>clamp(n+(on?1:-1)*(still?1:rate*dt),0,1);
      const prev=night;
      night=ease(night,asleep,1.597);pair=ease(pair,snuggle,2.05);focus=ease(focus,looking,2.46);
      press=ease(press,true,2.68);pat=Math.min(1,pat+dt*1.23);
      const dusk=smoothstep(night,0,1),close=smoothstep(pair,0,1);
      if(prev!==night)ctx.sky(night?tint.copy(morning).lerp(evening,dusk).getHex():undefined);
      house.tick(t,dt,dusk,still);
      light.tick(t,dusk,sin(press*PI));
      art.tick(smoothstep(focus,0,1),sin(focus*PI),dusk);
      animal?.tick(t,dt);
      if(dusk&&!animal)for(const eye of duck.eyes)eye.scale.y=lerp(eye.scale.y,eye.scale.x*.15,dusk);
      friend.position.set(2.688-1.615*close,1.185+(.844-.265*dusk)*close+sin(pair*PI)*1.161,.53+.072*close);
      friend.rotation.y=-.38+.215*close;
      friend.rotation.z=close*dusk*.132;
      shadow.position.set(friend.position.x,pair<.5 ? .273 : 1.151,friend.position.z);
      const width=pair<.5?2.4*(1-2*pair):1.743*(2*pair-1);
      shadow.scale.set(width,width*.69,1);
      quilt.tick(dusk);
      bear.root.position.set(-.526*close,1.115-.744*dusk,.046);
      bear.body.rotation.z=.105*dusk;
      if(dusk){
        rig.head.rotation.x=lerp(rig.head.rotation.x,.105,dusk);
        rig.head.rotation.y*=1-dusk;
        rig.head.rotation.z=lerp(rig.head.rotation.z,.123,dusk);
        rig.right.rotation.z=lerp(rig.right.rotation.z,.531,dusk);
        for(const eye of bear.eyes)eye.scale.y=lerp(eye.scale.y,eye.scale.x*.15,dusk);
      } else if(close>0) {
        rig.head.rotation.y+=close*.194;
        rig.right.rotation.z=lerp(rig.right.rotation.z,.388,close);
      }
      heart.visible=pat<1&&!looking;
      if(heart.visible){
        heart.position.set(bear.root.position.x+1.042,3.84-.725*dusk+(still?0:pat*.78),1.13);
        heart.scale.setScalar(still ? .54 : sin(pat*PI)*.844);
      }
      if(grip!==undefined){
        bug.position.copy(finger);
      } else {
        flight=Math.min(3,flight+dt);
        if(still&&flight>1.31)flight=3;
        finger.set(.182*sin(t*1.49),5.039+.134*sin(t*2.13),-.195);
        bug.position.copy(finger);
        if(flight<2.3){
          if(visitFriend) {
            nose.copy(friend.position);nose.y+=.96;nose.z+=.42;
          } else {
            rig.nose.getWorldPosition(nose);nose.z+=.417;nose.y+=.14;
          }
          const u=still?1:smoothstep(flight,0,.79),v=still?0:smoothstep(flight,1.31,2.3);
          bug.position.lerpVectors(perch,nose,u).lerp(finger,v);
          if(!still)bug.position.x+=sin(u*PI)*(visitFriend ? .213 : 1.27)-sin(v*PI)*.706;
          if(!tickled&&u===1){
            tickled=true;
            if(visitFriend)answer();else pet();
          }
        }
      }
      const landing=still ? Number(flight<2.3) : smoothstep(flight,0,.71)*(1-smoothstep(flight,1.34,2.3));
      bug.scale.setScalar(.852-.238*landing);
      bug.rotation.z=.132*sin(t*2.47);
      wings.forEach((wing,i)=>wing.rotation.y=(i?1:-1)*(.396+.392*sin(t*(flight<2.3?21:8))));
    },
    dispose(){house.dispose();art.dispose();light.dispose();animal?.dispose();},
  });
}
