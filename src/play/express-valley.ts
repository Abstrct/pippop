/* A roll of scenery and a line of wooden cutouts. Distances are compressed
 * along the rails so a whole journey fits in a shallow toy on the drum. */
import * as T from 'three';
import { audio } from '../core/audio';
import { block, cast, cutout, joint, oval, sides, tau } from '../world/craft';
import { P, geo, part, plastic, starGeo } from '../world/kit';
import { small } from '../world/small';
import { carving, pitch, roof, village } from './block-shapes';
import { flower, paintbrush } from './express-cab';
import { cropShape } from './harvest';
import { clamp, colors, group, mix, type Scene } from './land-kit';
import { printMap } from './network-finish';
import { scenery } from './paper';
import type { Point } from './types';

const { cos, sin, PI } = Math;
const width=8, height=4.24, top=5.538, resolution=80;
export type Stop='village'|'paint'|'garden';

function postcard(g:CanvasRenderingContext2D) {
  // Copy the unrolled page. Postcard stamps must never write back to the
  // original, including when the child washed it at the easel.
  const painting=scenery();
  if(painting) {
    g.drawImage(painting,0,0,g.canvas.width,g.canvas.height);
    return;
  }
  g.save();
  g.scale(resolution,resolution);
  const blue=g.createLinearGradient(0,0,0,2.458);
  blue.addColorStop(0,'#399cf9');
  blue.addColorStop(.79,'#a7f2ff');
  blue.addColorStop(1,'#fff7c3');
  g.fillStyle=blue;
  g.fillRect(0,0,width,height+.01);
  const dot=(x:number,y:number,w:number,h=w)=>{
    g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
  };
  const arc=['#ff4b6b','#ff9957','#ffe05b','#4df2a1','#69c9ff','#9671df'];
  for(let i=0;i<arc.length;i++) {
    g.lineWidth=.139;g.strokeStyle=arc[i];
    g.beginPath();g.arc(4,2.81,2.39-i*.136,PI,tau);g.stroke();
  }
  g.fillStyle='#fffbea';
  for(const [x,y,r] of [[2.172,.884,.214],[5.627,1.195,.247],[6.781,.486,.079],[.972,1.269,.088]]){
    dot(x,y,r*1.53,.72*r); dot(x,y-.523*r,r*.811);
    dot(x-r,y-.2*r,.628*r); dot(x+r,y-.167*r,.73*r);
  }
  // Distant, cool foothills recede behind the richer green foreground.
  // Soften just the printed scenery, before the child can paint on it.
  g.save();
  g.filter='blur(2px)';
  g.fillStyle='#b6dfef';
  dot(3.24,3.54,2.87,2.26);dot(6.81,3.43,2.69,2.33);
  g.fillStyle='#79d1c1';
  dot(2.28,3.97,3.36,2.21);dot(6.33,3.862,3.99,2.294);
  g.restore();
  g.fillStyle='#3cb999';
  dot(.645,4.32,4.538,2.673);dot(6.35,4.061,3.788,2.1);
  g.fillStyle='#a4e959';
  dot(4.131,4.364,5.679,1.96);
  g.fillStyle='#60cb75';
  dot(2.082,4.381,5.467,1.217);
  for(let i=0;i<37;i++) {
    const x=(i*.631)%width, y=2.739+(i*.273)%1.138;
    g.fillStyle=i%2?'#97ee7e':'#31b962';
    dot(x,y,.089,.039);
    if(i%3===0) {
      g.fillStyle='#ffffa5'; dot(x,y-.08,.049);
    }
  }
  g.restore();
}

function art(parent:T.Group) {
  const map=printMap(width*resolution,Math.round(height*resolution),postcard);
  map.generateMipmaps=false; map.minFilter=T.LinearFilter; map.anisotropy=1;
  const screen=part(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}),0,top-height/2);
  screen.name='express-postcard';
  screen.castShadow=screen.receiveShadow=false;
  parent.add(screen);
  const g:CanvasRenderingContext2D=map.image.getContext('2d')!;
  const dyes=colors.map(c=>'#'+c.toString(16).padStart(6,'0'));
  const brush=paintbrush();
  brush.name='express-brush';
  brush.castShadow=brush.receiveShadow=false;
  parent.add(brush);
  let dye=0,inkAge=0,painted=false,bx=-2.036,by=3.147;
  g.scale(resolution,resolution);
  g.lineJoin=g.lineCap='round';
  function mark(at:Point,previous?:Point,tint?:number) {
    const x=at.x+width/2, y=top-at.y;
    inkAge=0; painted=true;
    bx=clamp(at.x,-3.5,3.5);by=clamp(at.y,1.87,5.19);
    if(previous) {
      const dx=at.x-previous.x,dy=at.y-previous.y;
      const size=Math.hypot(dx,dy);
      if(!size)return tint;
      // Spread the bristles across the stroke on upright pulls too.
      for(let i=0;i<3;i++){
        const d=(i-1)*.105/size;
        g.strokeStyle=dyes[(i+(tint??dye))%dyes.length];
        g.lineWidth=.142;
        g.beginPath();
        g.moveTo(previous.x+width/2+dy*d,top-previous.y+dx*d);
        g.lineTo(x+dy*d,y+dx*d);
        g.stroke();
      }
    } else {
      dye=(dye+1)%dyes.length;
      for(let j=0;j<2;j++){
        g.beginPath();
        g.fillStyle=j?dyes[dye]:'#fffadd';
        for(let i=0;i<10;i++){
          const a=PI*i/5, r=(i%2?.229:.432)*(j?.759:1);
          g.lineTo(x+r*sin(a),y-r*cos(a));
        }
        g.closePath();g.fill();
      }
      audio.material('brush',.82);
    }
    map.needsUpdate=true;
    return tint??dye;
  }
  // A hovering brush announces the easel without writing on it. Let the
  // painted star show through as soon as the last stroke has settled.
  function pose(t:number,dt:number,visible:boolean,still:boolean) {
    if(!visible){
      brush.visible=painted=false;
      bx=-2.036;by=3.147;
      return;
    }
    inkAge+=dt;
    brush.visible=!painted || inkAge<.37;
    if(!brush.visible)return;
    const k=painted?(still?1:1-T.MathUtils.smoothstep(inkAge,.151,.37)):1;
    const side=bx<2.136?1:-1;
    const angle=side*(.749+(still?0:.077*sin(t*3)));
    const upper=by>3.94;
    brush.rotation.z=upper?angle:PI-angle;
    brush.scale.setScalar(k*.937);
    const wave=still||painted?0:.091*cos(t*2.81);
    brush.position.set(bx+k*.85*sin(angle),by+(upper?-1:1)*k*.85*cos(angle)+wave,.111);
  }
  return {mark,pose,dispose:()=>map.dispose()};
}

function rails(s:Scene,parent:T.Group) {
  const road=group(parent);
  road.name='express-track';
  // The ties pass behind the sill and recede to a single vanishing point.
  const end=3.145, front=1.049;
  road.add(cast('express:railway',g=>{
    for(const d of sides){
      const bar=joint(g,.864*d,2.093,.194);
      bar.rotation.z=.626*d;
      g.add(oval(0x54517f,.09*d,end,.19,.093,.058,.039,10));
      bar.add(block(0x352951,0,0,0,.152,2.659,.063,.027),
        block(0xfff0ca,-.036*d,0,.056,.057,2.651,.038,.019));
    }
  },'rubber'));
  const ties=s.batch(10,geo.box(1,1,1,.017),plastic(P.white),road);
  ties.name='express-ties';
  const pin=new T.Object3D();
  const wood=new T.Color(0xb65329),tint=new T.Color();
  const stripes=[...colors,colors[0]].map(c=>new T.Color(c));
  for(let i=0;i<ties.count;i++)ties.setColorAt(i,wood);
  ties.instanceColor!.setUsage(T.DynamicDrawUsage);
  let lit=false;
  road.matrixAutoUpdate=false;
  function pose(distance:number,bend:number,power:number) {
    // A finger steers the far end of the rails while the near end stays
    // fixed under the cab. Ties, rails and their vanishing point agree.
    const tilt=bend/(end-front);
    road.matrix.set(1,tilt,0,-tilt*front, 0,1,0,0, 0,0,1,0, 0,0,0,1);
    road.matrixWorldNeedsUpdate=true;
    const phase=distance*2.5;
    for(let i=0;i<ties.count;i++){
      const u=(i+phase-Math.floor(phase))/ties.count;
      const d=.193*u+.807*u*u;
      pin.position.set(0,mix(end,front,d),.093);
      pin.scale.set(.53+d*3.989,.039+d*.121,.054);
      pin.updateMatrix();
      ties.setMatrixAt(i,pin.matrix);
      // Power runs down the actual sleepers. A stationary press has
      // the same colourful payoff as a sweep, even with muted audio.
      if(power || lit){
        const band=clamp((d-.029)*colors.length,0,colors.length-.001);
        const j=Math.floor(band);
        tint.copy(stripes[j]).lerp(stripes[j+1],band-j).lerp(wood,1-power);
        ties.setColorAt(i,tint);
      }
    }
    if(power || lit)ties.instanceColor!.needsUpdate=true;
    lit=power>0;
    ties.instanceMatrix.needsUpdate=true;
  }
  return {road,pose};
}

function sprout(parent:T.Group,i:number) {
  const plant=joint(parent);
  plant.name='express-plant'+i;
  const stem=cast('express:leaves',g=>{
    g.add(part(geo.cyl(.061,.104,1.097,10),plastic(0x029561),0,.536));
    for(const d of sides)g.add(
      oval(0x04b367,d*.264,.416+d*.088,0,.164,.362,.089,12).rotateZ(-d*.986),
      oval(0x74df34,d*.241,.442+d*.088,.061,.067,.241,.037,10).rotateZ(-d*.999));
  },'rubber');
  plant.add(stem);
  const bloom=joint(plant);
  const bud=flower([0xff5489,0xa966ff,0xff5489,0xff7541,0xff5489][i]);
  const crop=cast('express:veg'+i%3,g=>cropShape(g,i%3));
  bloom.add(bud,crop);
  return {plant,stem,bloom,bud,crop,stage:i%2};
}

// Each house can fly its own pennant all the way down the line. Attach
// it to the actual top block so it follows the rider's own skyline.
function pennant(i:number) {
  const flag=cast('express:pennant'+i,g=>{
    g.add(part(geo.cyl(.054,.065,1.09,8),plastic(0x683143),-.334,.533),
      oval(0xffae26,-.334,1.148,0,.119,.119,.119,10),
      cutout(colors[i],[[-.334,1.037],[.644,1.037],[.453,.691],[.644,.342],[-.334,.342]],.141,.043),
      part(starGeo(),plastic(P.cream),.076,.71,.106,.514));
  },'rubber');
  flag.name='express-flag'+i;
  flag.castShadow=flag.receiveShadow=false;
  flag.visible=false;
  return flag;
}

function tree() {
  return cast('express:apple',g=>{
    g.add(part(geo.cyl(.115,.185,.954,10),plastic(0x965125),0,.43),
      oval(0x049879,0,1.218,0,.707,.888,.34,12),
      oval(0x50ca45,-.085,1.426,.073,.601,.673,.324,12));
    for(const [x,y] of [[-.344,1.403],[.247,1.699],[.265,1.044]]) {
      g.add(oval(0xff2253,x,y,.377,.151,.144,.133,10),oval(P.cream,x-.043,y+.037,.498,.031,.035,.02,8));
    }
  },'rubber');
}

export function valley(s:Scene,parent:T.Group) {
  const artRoll=art(parent);
  const line=rails(s,parent);
  const stacks=village();
  const towns=stacks.map((column,i)=>{
    const village=joint(parent);
    village.name='express-tower'+i;
    for(let j=0;j<column.length;j++) {
      const house=carving(column[j]);
      house.position.y=(j+.5)*pitch;
      village.add(house);
    }
    if(!column.length)village.add(tree());
    const flag=pennant(i);
    const peak=roof(column.at(-1)??-1);
    flag.position.set(peak?.333:0,!column.length?1.942:peak?.491:.56,.075);
    village.children.at(-1)!.add(flag);
    const spark=part(starGeo(),plastic(P.sun,{glow:.27}));
    spark.castShadow=false;
    parent.add(spark);
    return {village,spark,flag,raised:false,age:1};
  });
  // Both sides share one five-column town. Trees fill the gaps on the far
  // side, so driving backwards produces the exact same journey.
  const trees=towns.map(()=>{
    const pine=tree();
    parent.add(pine);
    return pine;
  });
  const simplify=(part:T.Group)=>part.traverse(o=>{
    if(o instanceof T.Mesh)o.geometry=small(o.geometry);
  });
  for(const item of towns)simplify(item.village);
  for(const tree of trees)tree.geometry=small(tree.geometry);
  // Grow the garden on its first visit. Keep those same flowers
  // for the journey home and leave them off the initial boarding path.
  const plants:ReturnType<typeof sprout>[]=[];
  function grow(i:number) {
    if (!plants[i]) {
      plants[i]=sprout(parent,i);
      simplify(plants[i].plant);
    }
    return plants[i];
  }
  let garden=false;
  function pat(i:number,stop:Stop) {
    const piece=towns[i];
    piece.age=0;
    if(stop==='garden'){
      garden=true;
      const plant=grow(i);
      plant.stage=(plant.stage+1)%3;
      if(plant.stage===2)s.ctx.sound('boing');
      else s.ctx.sound('pop');
    } else {
      piece.raised=!piece.raised;
      const column=stacks[i];
      if(column.includes(4))s.ctx.sound('duck');
      else if(column.includes(3))s.ctx.sound('giggle');
      else audio.material('wood',.9);
    }
  }
  const shade=s.batch(10,geo.ball(8),new T.MeshBasicMaterial({color:0x264618,opacity:.31,transparent:true,depthWrite:false}),parent);
  const pin=new T.Object3D();
  let count=0;
  function pass(item:T.Object3D,i:number,distance:number,bend:number) {
    const side=i%2===0?1:-1;
    const u=T.MathUtils.euclideanModulo(i-distance*.62,10);
    const k=1-u/7;
    item.visible=k>0;
    if(!item.visible)return;
    const d=k*k*.743+k*.257;
    const ease=T.MathUtils.smoothstep(k,0,.165)*(1-T.MathUtils.smoothstep(k,.815,1));
    item.position.set(side*(.409+3.396*d)+bend*(1-d),3.178-d*1.797,.455);
    item.rotation.y=-side*.269;
    const r=ease*(.16+.516*d);
    item.scale.set(r,r,.638*r);
    pin.position.set(item.position.x,item.position.y,.338);
    pin.scale.set(r*.923,.159*r,.066*r);
    pin.updateMatrix();
    shade.setMatrixAt(count++,pin.matrix);
  }
  function pose(t:number,dt:number,stop:Stop|undefined,distance:number,still:boolean,bend:number,power=0) {
    artRoll.pose(t,dt,stop==='paint',still);
    line.road.visible=!stop;
    if(!stop)line.pose(distance,bend,power);
    count=0;
    for(let i=0;i<towns.length;i++) {
      const piece=towns[i];
      const plant=stop==='garden' ? grow(i) : plants[i];
      const {village,spark,flag,raised}=piece;
      piece.age+=dt;
      const u=clamp(piece.age/.61,0,1);
      const answer=still?0:sin(PI*u);
      const x=(i-2)*1.428;
      spark.visible=u<1 && stop==='garden';
      if(spark.visible){
        spark.position.set(x,4.501+(still?0:.552*u),.994);
        spark.scale.setScalar(still?.518:.589*answer);
        spark.rotation.z=still?0:1.6*u;
      }
      trees[i].visible=false;
      village.visible=stop==='village';
      if (plant) plant.plant.visible=stop==='garden';
      flag.visible=raised;
      if(raised){
        flag.scale.setScalar(1+.183*answer);
        flag.rotation.z=still?0:.054*sin(t*3.63+i)-.159*answer;
      }
      village.rotation.z=0;
      if(!stop){
        pass(village,i,distance,bend);
        // The new flowers and vegetables line the route home.
        pass(garden && plant ? plant.plant : trees[i],i+towns.length,distance,bend);
      } else if(stop==='village'){
        const levels=stacks[i].length;
        village.position.set(x,1.671+.214*answer,.631);
        village.rotation.z=answer*.097*(i%2?-1:1);
        village.rotation.y=-.046*x;
        const height=levels*pitch+(raised?1.231:0);
        village.scale.setScalar(Math.min(.853,(3.587-.452*answer)/Math.max(height,1)));
      } else if(stop==='garden' && plant){
        plant.plant.position.set(x,1.655,.62);
        plant.plant.rotation.y=0;
        plant.plant.scale.setScalar(1);
      }
      if(plant?.plant.visible){
        const a=plant.stage;
        const length=.83+(i%2)*.691+(a===0?0:.727)+.229*answer;
        plant.plant.rotation.z=still?0:.037*sin(t*2+i);
        plant.stem.scale.y=length;
        plant.bloom.position.y=length+.099;
        plant.bloom.rotation.z=still?0:.139*sin(t*1.983+i)+answer*.476;
        plant.bloom.scale.setScalar((a===0?.716:.974)+.092*answer);
        plant.bud.visible=a!==2;
        plant.crop.visible=a===2;
      }
    }
    shade.count=count;
    if(count)shade.instanceMatrix.needsUpdate=true;
  }
  return {pose,pat,mark:artRoll.mark,dispose:artRoll.dispose};
}
