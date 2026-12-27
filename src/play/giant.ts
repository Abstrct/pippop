import * as T from 'three';
import { small } from '../world/small';
import { audio } from '../core/audio';
import { cast, cord, oval, sides } from '../world/craft';
import { geo, heartGeo, P, part, plastic, reducedMotion } from '../world/kit';
import { bearFace, mitten, windowSeat } from './giant-bear';
import { mist } from './giant-glass';
import { inFront } from './foreground';
import { Scene, group, mark, star } from './land-kit';
import type { Activity, PlayContext, Point, Touch } from './types';

const {sin,cos,abs,max,exp,PI}=Math;
const {clamp,lerp}=T.MathUtils;

export function make(ctx:PlayContext):Activity {
  const {root}=ctx;
  const s=new Scene(ctx);
  const bear=bearFace(root), bank=windowSeat(root), pane=mist(root);
  const targets:T.Mesh[]=[];
  const invisible=new T.MeshBasicMaterial({visible:false});
  function handle(parent:T.Object3D,key:string,w:number,h:number,d=.34) {
    const m=part(geo.ball(12),invisible,0,0,0,w,h,d);
    m.name=m.userData.pick=key;
    parent.add(m);targets.push(m);
  }
  const hide=group(root,0,.731,2.713);
  hide.add(cast('peek-down',g=>{
    g.add(oval(0x1558bc,0,-.071,0,.771,.721,.256,28),
      oval(P.white,0,.021,.071,.787,.714,.246,28),
      oval(0x008afa,0,.021,.178,.707,.621,.24,28));
    for(const d of sides)g.add(cord(P.white,.091,[[d*.312,.125,.406],[d*.145,-.036,.451],[0,-.172,.445]],7));
  }));
  handle(hide,'hide',.881,.857);
  handle(bear.nose,'nose',.752,.643,.456);

  // The bear passes a toy through a cloud. Offer it back and something
  // different comes out on the next turn. It can be offered with a pat.
  const gift=group(root);
  const duck=s.toy(11,1.65,0,-.77,0,gift);
  duck.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry=small(o.geometry)});
  const tokens=[duck.root,star(0,0,0,1.553),part(heartGeo(),plastic(0xff3462),0,0,0,1.466)];
  gift.add(tokens[1],tokens[2]);
  handle(gift,'gift',1.166,1.068,.67);
  const paws=sides.map(side=>{
    const arm=cast('peek-sleeve',g=>g.add(oval(0xd77036,0,0,0,.672,1,.616,24)),'plush');
    const shoulder=new T.Vector3(side*1.837,.798,.412);
    root.add(arm);
    const palm=mitten(root);
    handle(palm,side<0?'left':'right',1.068,1.23,.628);
    const print=group(root);
    print.add(cast('peek-stars',g=>{
      for(let i=0;i<7;i++){
        const a=i*2*PI/7;
        g.add(star(cos(a)*1.106,sin(a)*1.127,0,i%2?.292:.242,i%2?P.sun:0xff6a97).rotateZ(a));
      }
    }));
    return {palm,arm,shoulder,side,print,id:-1,x:2.78*side,y:2.08,tx:2.78*side,ty:2.08,age:0};
  });
  const hug=part(heartGeo(),plastic(0xff356b,{glow:.173}));
  hug.name='hug';
  root.add(hug);
  const wipes=new Map<number,Point>();
  const gaze={x:0,y:3};
  let focus=0,awake=false,reveal=0,grin=0,breath=0,tickles=0,beat=0,hugs=0;
  let holding=-1,which=0,flight=0,tossed=false,gx=0,gy=0,side=-1;
  let loops=0,turn=0,lastPaw=0;
  function peep(open:boolean) {
    awake=open; pane.clear(); wipes.clear();
    for(const a of paws){a.id=-1;a.age=0}
    flight=0; holding=-1; hugs=0; breath=0;
    grin=open?.652:0;turn=0;lastPaw=0;focus=0;
    audio.material('plush',.87);
    if(open)ctx.sound('giggle');
    else {loops++;audio.chime('hug')}
  }
  function look(p:Point) {
    gaze.x=clamp(p.x,-3.8,3.8);
    gaze.y=clamp(p.y,0,5.6);
    focus=1;
  }
  function down(p:Touch){
    if(!awake){peep(true);return}
    if(p.key==='hide'){peep(false);return}
    look(p);
    if(p.key==='gift'&&holding<0&&flight<=0){
      pane.clear();holding=p.id;gx=p.x;gy=p.y;
      audio.material('rubber',.72);
      if(which===0)ctx.sound('duck');
      else ctx.sound('pop');
      return;
    }
    if(pane.visible){
      wipes.set(p.id,{x:p.x,y:p.y});
      pane.wipe(p,p);audio.material('brush',.7);
      return;
    }
    if(p.key==='nose'){
      breath=1;grin=.683;
      audio.material('breath',1);
      pane.blow();
      wipes.set(p.id,{x:p.x,y:p.y});
      turn=3;
      return;
    }
    // Pat the two paws together or in either order, with no deadline.
    // The same hug is reachable with one finger and with a switch.
    const preferred=p.key==='left'||(p.key!=='right'&&p.x<0)?0:1;
    const a=paws[preferred].id<0?paws[preferred]:paws[1-preferred];
    if(a.id>=0)return;
    a.id=p.id;a.x=a.tx=gaze.x;a.y=a.ty=gaze.y;a.age=1;
    grin=.591;tickles++;
    audio.material('plush',1);
    if(lastPaw===-a.side||paws.every(b=>b.id>=0)){
      hugs=1;turn=1;lastPaw=0;audio.chime('hug');
    }else{
      lastPaw=a.side;turn=0;
      if(tickles%3===0)ctx.sound('giggle');
      else audio.chime('pop');
    }
  }
  function move(p:Touch) {
    if(!awake)return;
    look(p);
    const last=wipes.get(p.id);
    if(last){
      pane.wipe(last,p);last.x=p.x;last.y=p.y;
    }else if(p.id===holding){
      gx=gaze.x;gy=gaze.y;
    }else for(const a of paws)if(a.id===p.id){a.tx=gaze.x;a.ty=gaze.y}
  }
  function up(p:Touch,cancelled:boolean) {
    wipes.delete(p.id);
    for(const a of paws)if(a.id===p.id){a.id=-1;if(cancelled)a.age=0}
    if(holding===p.id){
      holding=-1;
      if(cancelled)return;
      tossed=false;flight=1;grin=1.04;turn=2;
      audio.chime('boing');
    }
  }
  function offer(dt:number,t:number,still:boolean) {
    gift.visible=awake;
    if(!awake)return;
    const ex=side*2.31,ey=.53+(still?0:.071*sin(t*3));
    let big=1;
    if(flight>0) {
      flight=max(0,flight-dt*(still?5:.819));
      if(flight<=.5&&!tossed){
        tossed=true;
        which=(which+1)%3;side=-side;
        audio.material('glass',.789);
      }
      const u=abs(flight*2-1);
      if(!still) {
        const targetX=tossed?side*2.31:gx;
        const targetY=tossed?ey:gy;
        big=.118+.882*sin(u*PI*.5);
        inFront(gift,lerp(0,targetX,u),lerp(2.41,targetY,u)+.722*sin(u*PI),3.46);
        gift.rotation.z=.439*sin(2*PI*flight);
      } else inFront(gift,side*2.31,ey,3.46);
    }else{
      inFront(gift,holding>=0?gx:ex,holding>=0?gy:ey,3.46);
      gift.rotation.z=still?0:.092*sin(3*t);
    }
    gift.scale.multiplyScalar(big);
    gift.rotation.y=-side*.39;
    for(let i=0;i<tokens.length;i++)tokens[i].visible=i===which;
  }
  const reach=new T.Vector3();
  function tick(t:number,dt:number) {
    const still=reducedMotion(), k=still?1:1-exp(-dt*8.5);
    beat+=dt;
    grin=max(0,grin-dt);focus=max(0,focus-dt*.722);
    breath=max(0,breath-dt*1.644);hugs=max(0,hugs-dt);
    reveal=lerp(reveal,awake?1:0,k);
    const dx=gaze.x*focus,dy=(gaze.y-3)*focus;
    bank.position.y=1.496-1.238*reveal;
    bear.shoulders.visible=reveal>.04;
    bear.shoulders.position.y=.946*reveal-.142;
    bear.head.position.y=2.093+1.13*reveal+(still?0:.052*sin(2.264*t)+dy*.033);
    bear.head.rotation.set(-.085-(still?0:.021*dy),still?0:.032*dx,still?0:.037*sin(t*1.976)+.021*dx);
    bear.tuft.rotation.z=still?0:.11*sin(3.9*t);
    bear.nose.scale.setScalar(!still?1+sin(breath*PI)*.214:1);
    const blink=!still&&(t%4.62>4.451||breath>.54||hugs>.629);
    for(const [i,e] of bear.eyes.entries()){
      e.open.visible=!blink;e.lid.visible=blink;
      e.pupil.position.set(dx*.031-sides[i]*.056,dy*.043-.051,.163);
    }
    bear.smile.visible=grin===0;bear.laugh.visible=grin>0;
    hide.visible=awake;
    hide.rotation.x=-.166;
    for (const a of paws){
      a.age=max(0,a.age-dt*2.735);
      const wiggle=still||awake||a.side<0?0:max(0,sin(t*2.9))**4;
      if(a.id<0&&a.age<.595) {
        a.tx=a.side*(2.712+.203*reveal);a.ty=2.095+.376*reveal+wiggle*.21;
      }
      const follow=still?1:1-exp(-dt*(a.id<0?11:33));
      a.x=lerp(a.x,a.tx,follow);a.y=lerp(a.y,a.ty,follow);
      inFront(a.palm,a.x,a.y,2.71);
      a.palm.rotation.set(-.134,.057*a.side,-.273*a.side-.229*wiggle);
      const squash=still?0:sin(a.age*PI);
      a.palm.scale.multiplyScalar(.967+.126*squash+(a.id>=0?.09:0));
      // The wrist tucks just behind the paw. The upper arm pivots out
      // of sight behind the clouds when a finger crosses the face.
      reach.copy(a.palm.position); reach.z-=.26;
      a.arm.position.lerpVectors(a.shoulder,reach,.5);
      reach.sub(a.shoulder);
      a.arm.scale.y=.25+.5*reach.length();
      a.arm.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,reach.normalize());
      a.print.visible=!still && a.age>0;
      if(a.print.visible) {
        inFront(a.print,a.x,a.y,3.81);
        a.print.scale.multiplyScalar(1.1+(1-a.age)*.635);
        a.print.rotation.z=a.age*.38;
      }
    }
    hug.visible=hugs>0;
    if(hug.visible){
      inFront(hug,0,4.86,3.21);
      hug.scale.multiplyScalar(still?1.134:1.74*sin(hugs*PI));
    }
    offer(dt,t,still);pane.tick(dt);
  }
  tick(0,0);
  return s.finish({
    down,move,up,tick,targets:()=>targets,
    hover(p){if(awake)look(p)},
    dispose:()=>pane.dispose(),
    canExplore:()=>loops>0||beat>25,
    hint(){
      if(!awake)return [mark(paws[1].palm)];
      if(pane.visible)return pane.hint();
      if(flight)return null;
      if(turn===0){
        if(lastPaw)return [mark(paws[lastPaw<0?1:0].palm)];
        return [mark(paws[0].palm),{x:-1.68,y:4.55}];
      }
      if(turn===1)return [mark(gift),{x:0,y:2.45}];
      if(turn===2)return [mark(bear.nose)];
      return [mark(hide)];
    },
  });
}
