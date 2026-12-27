/* A roll of scenery and a line of wooden cutouts. Distances are compressed
 * along the rails so a whole journey fits in a shallow toy on the drum. */
import * as T from 'three';
import { audio } from '../core/audio';
import { block, cast, joint, oval, sides, tau } from '../world/craft';
import { P, geo, part, plastic, starGeo } from '../world/kit';
import { small } from '../world/small';
import { carving, pitch, village } from './block-shapes';
import { flower } from './express-cab';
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
  g.fillStyle='#63c989';
  dot(2.28,3.97,3.36,2.21);dot(6.33,3.862,3.99,2.294);
  g.fillStyle='#21b585';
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
  let dye=0;
  g.scale(resolution,resolution);
  g.lineJoin=g.lineCap='round';
  function mark(at:Point,previous?:Point) {
    const x=at.x+width/2, y=top-at.y;
    if(previous) {
      if(Math.hypot(at.x-previous.x,at.y-previous.y)<.046)return;
      for(let i=0;i<3;i++){
        const offset=(i-1)*.082;
        g.strokeStyle=dyes[(i+dye)%dyes.length];
        g.lineWidth=.122;
        g.beginPath();
        g.moveTo(previous.x+width/2,top-previous.y+offset);
        g.lineTo(x,y+offset);
        g.stroke();
      }
    } else {
      dye=(dye+1)%dyes.length;
      for(let j=0;j<2;j++){
        g.beginPath();
        g.fillStyle=j?dyes[dye]:'#fffadd';
        for(let i=0;i<10;i++){
          const a=PI*i/5, r=(i%2?.168:.323)*(j?.741:1);
          g.lineTo(x+r*sin(a),y-r*cos(a));
        }
        g.closePath();g.fill();
      }
      audio.material('brush',.82);
    }
    map.needsUpdate=true;
  }
  return {mark,dispose:()=>map.dispose()};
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
  const ties=s.batch(10,geo.box(1,1,1,.017),plastic(0xb65329),road);
  ties.name='express-ties';
  const pin=new T.Object3D();
  road.matrixAutoUpdate=false;
  function pose(distance:number,bend:number) {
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
    }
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
  const bud=flower();
  const crop=cast('express:veg'+i%3,g=>cropShape(g,i%3));
  bloom.add(bud,crop);
  return {plant,stem,bloom,bud,crop,stage:i%2};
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
    const plant=sprout(parent,i);
    const spark=part(starGeo(),plastic(P.sun,{glow:.27}));
    spark.castShadow=false;
    parent.add(spark);
    return {village,plant,spark,age:1};
  });
  // Both sides share one five-column town. Trees fill the gaps on the far
  // side, so driving backwards produces the exact same journey.
  const trees=towns.map(()=>{
    const pine=tree();
    parent.add(pine);
    return pine;
  });
  for(const item of towns)for(const parent of [item.village,item.plant.plant])parent.traverse(o=>{
    if(o instanceof T.Mesh)o.geometry=small(o.geometry);
  });
  for(const tree of trees)tree.geometry=small(tree.geometry);
  let garden=false;
  function pat(i:number,stop:Stop) {
    const piece=towns[i];
    piece.age=0;
    if(stop==='garden'){
      garden=true;
      piece.plant.stage=(piece.plant.stage+1)%3;
      if(piece.plant.stage===2)s.ctx.sound('boing');
      else s.ctx.sound('pop');
    } else {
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
  function pose(t:number,dt:number,stop:Stop|undefined,distance:number,still:boolean,bend:number) {
    line.road.visible=!stop;
    if(!stop)line.pose(distance,bend);
    count=0;
    for(let i=0;i<towns.length;i++) {
      const piece=towns[i], {village,plant,spark}=piece;
      piece.age+=dt;
      const u=clamp(piece.age/.61,0,1);
      const answer=still?0:sin(PI*u);
      const x=(i-2)*1.428;
      spark.visible=u<1 && (stop==='garden' || stop==='village');
      if(spark.visible){
        spark.position.set(x,4.501+(still?0:.552*u),.994);
        spark.scale.setScalar(still?.518:.589*answer);
        spark.rotation.z=still?0:1.6*u;
      }
      trees[i].visible=false;
      village.visible=stop==='village';
      plant.plant.visible=stop==='garden';
      if(!stop){
        pass(village,i,distance,bend);
        // The new flowers and vegetables line the route home.
        pass(garden?plant.plant:trees[i],i+towns.length,distance,bend);
      } else if(stop==='village'){
        const levels=stacks[i].length;
        village.position.set(x,1.671+.279*answer,.631);
        village.rotation.z=answer*.134*(i%2?-1:1);
        village.rotation.y=-.046*x;
        village.scale.setScalar(levels>3?.671:.853);
      } else if(stop==='garden'){
        plant.plant.position.set(x,1.655,.62);
        plant.plant.rotation.y=0;
        plant.plant.scale.setScalar(1);
      }
      if(plant.plant.visible){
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
