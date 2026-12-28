/* Bear's little house folds up from the drum. The world beyond its
 * window is a painted tin backdrop, with a working toy train in front. */
import * as T from 'three';
import { geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { block, cast, cutout, joint, oval, sides, sheet, tau } from '../world/craft';
import { group, handle, star, type Scene } from './land-kit';
import { detail, maple, printMap, screw } from './network-finish';

const {sin,cos,PI}=Math;
const coral=0xfc2249, gold=0xffb219, cream=0xfff4ce, rose=0xbc2443;

function house(s:Scene) {
  const wall=joint(s.root,0,0,-2.18);
  const wood=maple();
  wall.add(part(geo.box(8.46,5.22,.295,.135),wood,0,2.61));
  const paper=cast('bedroom:wall',g=>{
    g.add(cutout(0xffde9c,[[-4.12,.1],[4.12,.1],[4.12,5.1],[0,6.25],[-4.12,5.1]],.135,.017).translateZ(.136));
    for(let i=-9;i<=9;i++){
      const x=i*.434, h=5.19-Math.abs(x)*.285;
      g.add(part(new T.PlaneGeometry(.216,h),plastic(0xffedbb),x,1+h*.5,.223));
    }
    g.add(block(0xf39150,0,.902,.275,8.18,1.791,.181,.075),
      block(cream,0,1.756,.356,8.29,.123,.218,.058),
      block(0xffc677,0,.237,.37,8.29,.447,.31,.082));
    for(let i=-7;i<=7;i++)g.add(block(0xffaf67,i*.53,.979,.348,.486,1.312,.108,.053));
  },'rubber');
  paper.castShadow=false;
  const paint=(paper.material as T.MeshStandardMaterial).clone();
  paper.material=paint;
  wall.add(paper);
  const frame=detail(wall,'bedroom:trim',g=>{
    for(const d of sides) {
      const x=d*4.109;
      g.add(block(cream,x,2.579,.287,.36,5.142,.548,.12),
        block(0x17a697,x,2.576,.548,.199,5.098,.119,.051),
        block(0x009b92,x,.51,.236,.483,1.021,.761,.104),
        block(gold,x,1.016,.261,.509,.119,.771,.05));
      screw(g,x,.644,.624,.126);
      const roof=joint(g,d*2.14,5.708,.367);
      roof.rotation.z=-d*.276;
      roof.add(block(rose,0,-.064,0,4.776,.526,1.458,.213),
        block(coral,0,.087,0,4.737,.448,1.514,.211),
        block(gold,0,-.146,.687,4.716,.117,.117,.052));
      for(let k=-4;k<=4;k++) {
        roof.add(oval(coral,k*.504,-.102,.688,.254,.258,.084,13),
          oval(cream,k*.504,-.215,.758,.043,.043,.022,8));
      }
    }
    g.add(oval(coral,0,6.287,.369,.424,.301,.729),
      star(0,6.26,1.103,.74,cream),star(0,6.26,1.177,.584,gold));
  });
  frame.receiveShadow=false;
  const trim=(frame.material as T.MeshStandardMaterial).clone();
  frame.material=trim;
  const floor=part(geo.cyl(4.107,4.119,.093,72),wood,0,.082,.003);
  floor.scale.z=.738;
  floor.castShadow=false;
  s.root.add(floor);
  const mat=joint(s.root,0,.139,.527);
  mat.scale.z=.728;
  const carpet=cast('bedroom:carpet',g=>{
    const circle=(r:number,c:number,y:number)=>part(geo.cyl(r,r,.057,80),plastic(c),0,y);
    g.add(circle(3.616,0x167aa2,.008),circle(3.58,0xfff9d2,.029),
      circle(3.469,0x00b1b6,.055),circle(3.188,0x5fd3ca,.073),
      circle(3.115,0x06a6ae,.101));
    for(let i=0;i<52;i++){
      const a=tau*i/52;
      g.add(oval(cream,3.349*sin(a),.089,3.349*cos(a),.132,.021,.048,8).rotateY(a));
    }
  },'rubber');
  const rug=(carpet.material as T.MeshStandardMaterial).clone();
  carpet.material=rug;
  carpet.castShadow=false;
  mat.add(carpet);
  return {wall,paint,trim,wood,rug,dispose(){wood.map!.dispose();}};
}

function horizon(night:boolean) {
  // Low contrast distant hills and a warm bloom at the little sun.
  return printMap(384,320,x=>{
    const sky=x.createLinearGradient(0,0,0,320);
    sky.addColorStop(0,night?'#232159':'#48b7fb');
    sky.addColorStop(1,night?'#b778cf':'#fffed8');
    x.fillStyle=sky;x.fillRect(0,0,384,320);
    function disc(u:number,v:number,r:number,c:string){
      x.fillStyle=c;x.beginPath();x.arc(u,v,r,0,tau);x.fill();
    }
    if(night)for(let i=0;i<22;i++)disc((i*137)%383,(i*73)%191,i%5?1.88:3,'#fff6c3');
    const light=x.createRadialGradient(132,109,8,132,109,119);
    light.addColorStop(0,night?'#fff1c7':'#fff689');light.addColorStop(1,'#fffae000');
    x.fillStyle=light;x.fillRect(0,0,384,320);
    disc(132,109,37,night?'#fff8d1':'#fffaaa');
    if(night)disc(149,100,31,'#57428e');
    for(const [u,v] of [[44,151],[287,94],[341,171]])for(const d of [-1,1,0]){
      disc(u+25*d,v+(d?6:0),d?14:22,night?'#7663b0':'#ffffee');
    }
    for(let j=0;j<3;j++) {
      x.fillStyle=(night?['#8759b6','#594994','#274274']:['#a1d3de','#67c7cb','#4ab48f'])[j];
      x.beginPath();x.moveTo(-1,320);
      for(let i=-1;i<386;i++)x.lineTo(i,182+j*32+20*cos(i*.028+j*2.6)+9*sin(i*.044));
      x.lineTo(385,320);x.fill();
    }
    for(const [u,v] of [[51,254],[305,231],[335,227],[378,257]]){
      x.fillStyle='#ac7855';x.fillRect(u-2,v-24,4,30);
      disc(u,v-25,16,night?'#3a3369':'#47977c');
    }
  });
}

function panes(wall:T.Group) {
  const window=group(wall,-2.37,3.608,.265,'window');
  window.name='bedroom-window';
  handle(window,0,.06,.341,1.64,1.421,.361);
  const light=horizon(false), dusk=horizon(true);
  const sky=new T.MeshBasicMaterial({map:light,toneMapped:false});
  const pane=new T.PlaneGeometry(2.888,2.371);
  const twilight=new T.Mesh(pane,new T.MeshBasicMaterial({
    map:dusk,transparent:true,depthWrite:false,toneMapped:false,
  }));
  twilight.position.z=.005;
  window.add(new T.Mesh(pane,sky),twilight);
  detail(window,'bedroom:window',g=>{
    for(const d of sides) {
      g.add(block(0xffa444,1.46*d,0,0,.195,2.66,.291,.072),
        block(cream,1.412*d,0,.127,.158,2.566,.144,.052),
        block(cream,0,1.184*d,.043,2.99,.176,.256,.08));
    }
    g.add(block(0x42748a,0,-.808,.233,2.847,.101,.248,.045),
      block(0xed9456,0,-1.271,.46,3.303,.319,1.209,.147),
      block(cream,0,-1.161,.476,3.354,.153,1.229,.071));
    // A pair of pleated curtains, gathered above the track.
    for(const d of sides){
      const panel=joint(g,d*1.352,1.176,.68);
      panel.add(sheet(0x05b9ae,27,16,(u,v)=>{
        const span=.986-.793*sin(v*2.249);
        return [-d*(u-.24)*span,-2.246*v+.072*cos(u*13)*v,
          .101*cos(u*18)*span-.158*sin(v*PI)];
      }));
      panel.add(oval(gold,0,-1.529,-.077,.211,.104,.15));
      for(let k=0;k<4;k++)panel.add(oval(0xffbc24,-d*k*.212,.032,.028,.055,.101,.047,11));
    }
    g.add(block(0xf7a444,0,1.264,.683,3.273,.085,.12,.039));
    for(const d of sides)g.add(oval(gold,d*1.678,1.264,.683,.102));
  },'paper');
  return {
    tick(night:number){
      sky.map=night===1?dusk:light;
      twilight.visible=night>0&&night<1;
      twilight.material.opacity=night;
    },
    dispose(){light.dispose();dusk.dispose();},
  };
}

// Translucent fans clipped by the real furniture. Feathering is baked into
// one tiny texture. Four triangles and drifting pollen, no offscreen pass.
function rays(s:Scene) {
  const map=printMap(96,96,x=>{
    const line=x.createLinearGradient(0,0,96,0);
    for(const [n,c] of [[0,0],[.19,.71],[.63,.89],[1,0]])line.addColorStop(n,'rgba(255,253,189,'+c+')');
    x.fillStyle=line;x.fillRect(0,0,96,96);
    const fade=x.createLinearGradient(0,0,0,96);
    fade.addColorStop(0,'#0000');fade.addColorStop(.15,'#000d');fade.addColorStop(1,'#0000');
    x.globalCompositeOperation='destination-in';x.fillStyle=fade;x.fillRect(0,0,96,96);
  });
  const light=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,toneMapped:false,opacity:.48});
  light.forceSinglePass=true;
  const beams=joint(s.root);beams.name='bedroom-sunlight';
  for (const d of [-1,1]) {
    const beam=sheet(cream,1,1,(x,y)=>{
      const u=1-y;
      return [-2.608+d*(.411+.468*u)+u*2.72+(x-.5)*(.63+u*1.32),4.648-u*4.54,-1.406+u*3.596];
    });
    beam.geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));
    beam.material=light;
    beam.castShadow=beam.receiveShadow=false;
    beam.renderOrder=2;
    beams.add(beam);
  }
  const dust=s.batch(13,geo.ball(6),plastic(0xfff5ae,{glow:.94}),beams);
  const pin=new T.Object3D();
  return {
    tick(t:number,factor:number) {
      beams.visible=factor>.024;
      if(!beams.visible)return;
      light.opacity=factor*.29;
      for(let i=0;i<dust.count;i++){
        pin.position.set(-3.116+.141*i+.414*sin(t*.68+i*5),4.001-.203*i+.147*sin(t*.97+i),-.866+.178*i);
        pin.scale.setScalar(factor*(.023+.012*sin(4*i+t*3)));
        pin.updateMatrix();dust.setMatrixAt(i,pin.matrix);
      }
      dust.instanceMatrix.needsUpdate=true;
    },
    dispose(){map.dispose();},
  };
}

export function room(s:Scene) {
  const frame=house(s);
  const vista=panes(frame.wall),sun=rays(s);
  const train=s.toy(8,.974,-2.341,2.854,-1.442);
  train.root.name='bedroom-train';
  train.root.userData.pick='window';
  train.root.rotation.y=1.095;
  const moonlight=new T.Color(0x7466be),midnight=new T.Color(0xb1a8ea);
  // The lamp becomes a little star projector when the light goes down.
  const places=[
    [-3.62,2.061,.197],[-2.13,2.072,.167],[-.664,5.62,.201],
    [.736,5.579,.147],[1.34,5.123,.304],[1.769,5.294,.106],
    [3.62,2.382,.207],[2.353,2.186,.163],[1.694,2.633,.267],
    [.946,4.629,.156],[-.798,4.002,.238],[.359,3.869,.315],
  ];
  const stars=s.batch(places.length,starGeo(),plastic(0xffca43,{glow:1.25}));
  stars.name='bedroom-stars';
  const pin=new T.Object3D();
  let travel=-.244,aim=1,drive=0;
  return {
    train,
    call(){
      drive=2.74;
      if(reducedMotion())travel=travel>0?-.62:.62;
      train.squash(.96);
      s.ctx.sound('train',1.24);
    },
    pull(dx:number){
      if(!dx)return;
      travel=T.MathUtils.clamp(travel+1.03*dx,-.717,.717);
      aim=dx>0?1:-1;drive=0;
    },
    tick(t:number,dt:number,night:number,still:boolean){
      frame.paint.color.set(0xffffff).lerp(moonlight,night);
      frame.trim.color.set(0xffffff).lerp(midnight,night);
      frame.wood.color.copy(frame.trim.color);
      frame.rug.color.copy(frame.trim.color);
      stars.visible=night>.1;
      if(stars.visible) {
        for(let i=0;i<places.length;i++){
          const [x,y,size]=places[i];
          pin.position.set(x,y,-1.681);
          pin.rotation.z=sin(i*7+t*.768)*.44;
          pin.scale.setScalar(size*night*(1+.29*sin(i*3+t*1.6)));
          pin.updateMatrix();stars.setMatrixAt(i,pin.matrix);
        }
        stars.instanceMatrix.needsUpdate=true;
      }
      vista.tick(night);
      if(!still && drive>0) {
        travel+=dt*aim*1.19;
        if(Math.abs(travel)>.717){aim*=-1;travel=aim*-.717;}
      }
      drive=Math.max(0,drive-dt);
      train.root.position.x=-2.37+travel;
      train.root.rotation.y=still?1.095:T.MathUtils.damp(train.root.rotation.y,1.095*aim,10,dt);
      sun.tick(t,1-night);
    },
    dispose(){frame.dispose();vista.dispose();sun.dispose();},
  };
}
