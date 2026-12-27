/* Sounds are played on the same beat as the moving parts. A background tab never
 * has to catch up, and our only persisted composition is a five-bit mask per step. */
import * as T from 'three';
import { world } from '../world/world';
import { audio } from '../core/audio';
import { cast, cutout, oval, sheet, turned } from '../world/craft';
import { detail, maple, screw } from './network-finish';
import { controls, note, slider } from './band-kit';
import { P, geo, part, plastic, reducedMotion, starGeo } from '../world/kit';
import { Scene, clamp, TAU, mix, mark, shade, studs, cord, at as v } from './land-kit';
import { at, orb, disc, ring, star, box } from './network-kit';
import type { Activity, PlayContext, Touch } from './types';

const bars = [261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,880];
const paint = [0xff304e,0xff8917,0xffce18,0x30d573,0x03ccdf,0x1371ee,0x8b43ff,0xff5baf];
const {sin,cos,PI} = Math;

export function band(ctx:PlayContext):Activity {
  const s = new Scene(ctx);
  const make = ({25:orchestra,26:tower,28:piano,29:animals,30:musicBox})[ctx.id]!;
  const game=make(s);
  // Feet, muzzles and little moving handles catch the key light. Keep
  // shadow passes on the large silhouettes that fall across the players.
  const size=new T.Vector3();
  for(const {body} of s.toys)body.traverse(o=>{
    if(!o.castShadow||!(o instanceof T.Mesh))return;
    const shape:T.BufferGeometry=o.geometry;
    if(!shape.boundingBox)shape.computeBoundingBox();
    shape.boundingBox!.getSize(size).multiply(o.scale);
    if(size.x*size.y*size.z<.1)o.castShadow=false;
  });
  return s.finish(game);
}

function orchestra(s:Scene):Activity {
  const {root,ctx}=s;
  const hits=controls();
  const steps = [[0,3,4,6],[1,5],[2,3,6,7],[0,4]];
  const members = [14,11,18,21].map((type,i)=>{
    const d=i%2?1:-1, high=i>=2;
    const x = d*(high ? 1.56 : 2.08), y=high ? 3.14:.82;
    const g=at(root,x,0,high ? -1.28:1.15,String(i));
    const color=paint[i*2];
    if(high){
      // The taller pair sits on turned, fluted pedestals. Keep their
      // narrow waist quiet behind the two small players.
      detail(g,'band-stand',p=>{
        p.add(turned(0x1769ce,[[0,0],[1.16,0],[1.249,.082],[1.25,.21],[1.222,.278],
          [1.039,.384],[.907,1.839],[1.049,2.078],[1.225,2.192],[1.225,2.362],[0,2.362]],48));
        disc(p,0x143985,0,.136,0,1.272,.109);
        disc(p,P.sun,0,.326,0,1.166,.075,1.228);
        disc(p,0x78e1fa,0,2.029,0,1.104,.117,1.057);
        p.add(sheet(0x218ce7,96,2,(u,v)=>{
          const a=u*TAU,r=1.068+.033*cos(16*a)-.126*v;
          return [r*sin(a),.38+v*1.48,r*cos(a)];
        }));
      });
    }
    // A loop of gold cord pulls the two beech hoops together. Each bend
    // sits on an eyelet, with a little rosette in front of the join.
    const shell=at(g,0,y-.82);
    if(high)shell.rotation.y=-d*.364;
    detail(shell,'band-drum-'+i,p=>{
      p.add(turned(0x123274,[[0,0],[1.212,0],[1.242,.044],[1.231,.731],[0,.731]],48));
      for(const h of [.132,.698]){
        disc(p,color,0,h,0,1.319,.162);
        disc(p,0xffd663,0,h+(h<.2?.068:-.068),0,1.333,.044);
      }
      for(let j=0;j<20;j++){
        const knot=(n:number)=>v(1.293*sin(n*TAU/20),n%2?.566:.251,1.293*cos(n*TAU/20));
        const a=knot(j),b=knot(j+1);
        const braid=part(geo.cyl(.023,.023,a.distanceTo(b),8),plastic(0xffde85));
        braid.position.lerpVectors(a,b,.5);
        braid.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,b.sub(a).normalize());
        p.add(braid,part(geo.ball(6),plastic(P.cream),a.x,a.y,a.z,.058));
      }
      disc(p,0x0c2257,0,.411,1.315,.315,.139).rotation.x=PI/2;
      ring(p,0xffbd1f,0,.411,1.386,.301,.04);
    });
    const lamp=star(shell,0,.411,1.446,.369,P.cream);
    const skin=at(g,0,y);
    const pad=disc(skin,color,0,0,0,1.295,.149);
    pad.castShadow=false;
    ring(skin,P.white,0,.06,0,1.247,.06).rotation.x=PI/2;
    const shadow=shade(skin,1.089,0,.078,0);
    shade(g,1.58,0,.021,0);
    const size=[1.628,1.818,1.87,1.49][i];
    const toy=s.toy(type,size,high?0:.06*d,.079,high?0:-.159,skin);
    toy.root.userData.pick=String(i);
    const symbol=note(g,1.36*d,y+1.1,color);
    symbol.visible=false;
    const height=toy.height*size;
    hits.add(g,''+i,0,y/2,0,1.35,y,1.35,geo.cyl(1,1,1,16));
    hits.add(skin,''+i,0,height*.53,0,1.04,height*.638,.86);
    hits.add(symbol,''+i,0,.31,0,.43,.66,.287);
    return {y,pad,life:0,toy,lamp,symbol,color,on:false,skin,shadow,d};
  });
  const sticks=[-1,1].map((d,i)=>{
    const g=at(root,d*.305,.325,1.986,String(i));
    detail(g,'band-stick-socket',p=>{
      disc(p,0x143985,0,-.212,0,.265,.172,.292);
      disc(p,P.sun,0,-.116,0,.219,.067);
      orb(p,0x1987fc,0,0,0,.214);
      screw(p,0,0,.208,.089);
    });
    shade(root,.459,d*.305,.016,1.986);
    const stick=at(g);
    detail(stick,'band-stick-'+i,p=>{
      disc(p,0xffc066,0,.554,0,.057,.984,.091);
      disc(p,0xf98033,0,.238,0,.098,.109);
      disc(p,0x17337b,0,.971,0,.098,.151);
      orb(p,paint[i*2],0,1.223,0,.214,.233,.214);
      disc(p,0xffefb0,0,1.233,0,.216,.066);
    }).castShadow=true;
    hits.add(stick,''+i,0,.667,0,.226,.855,.22);
    return stick;
  });
  let beat=0,elapsed=0,guide=0;
  function play(i:number) {
    const m=members[i];
    m.life=1; m.toy.squash(.54);
    if (i===0) audio.percussion();
    if (i===1) ctx.sound('duck');
    if (i===2) audio.bell(bars[5+beat%5],.113,.61);
    if (i===3) audio.hum(bars[Math.floor(beat/4)%5]/2);
  }
  function press(p:Touch) {
    const i=p.key!=='' ? Number(p.key) : (p.x>0 ? 1:0)+(p.y>2.58 ? 2:0);
    const m=members[i];
    m.on=!m.on;
    guide=(i+1)%members.length;
    m.pad.material=plastic(m.color,{glow:m.on ? .45:0});
    m.lamp.material=plastic(m.on ? P.sun:P.white,{glow:.3});
    m.toy.look({sleep:!m.on});
    if (m.on) play(i); else audio.material('wood',.48);
  }
  return {
    receive: kind=>({
      action:'bounce',size:.671,beats:kind==='marble'||kind==='bead'?4:2,
      to(out,i){const member=members[i];member.skin.localToWorld(out.set(-.59*member.d,.49,.784));},
      onLand:play,
    }),
    down:press,
    targets:hits.targets,
    tick(_,dt) {
      elapsed+=dt;
      if (elapsed>=.238) {
        elapsed-=.238;
        beat=(beat+1)%40;
        members.forEach((m,i)=>{if(m.on && steps[i].includes(beat%8))play(i);});
      }
      const still=reducedMotion();
      members.forEach((m,i)=>{
        m.life=Math.max(0,m.life-dt*3.8);
        const k=still?0:m.life, bounce=sin(PI*k);
        m.symbol.visible=m.on;
        m.symbol.position.y=m.y+1.28+.47*(1-k);
        m.symbol.scale.setScalar(.76+.34*bounce);
        m.symbol.rotation.z=m.d*(.135-.37*bounce);
        m.skin.position.y=m.y-.084*k*k;
        m.toy.root.position.y=.079+bounce*.362;
        m.toy.root.rotation.z=m.d*bounce*.088;
        m.toy.root.rotation.y=-m.d*((i===0?.29:.094)+bounce*.09);
        m.shadow.scale.setScalar(2.178-.68*bounce);
        m.lamp.scale.setScalar(.369+.062*bounce);
        if(i<2)sticks[i].rotation.z=-m.d*(.32+.67*k*k);
      });
    },
    hint() {
      const m=members[guide];
      return [mark(m.toy.root,0,.51,.146)];
    },
  };
}

// One stroke is one glissando, even when a finger skips whole bars between frames.
function glissando(n:number, index:(p:Touch)=>number, hit:(i:number,p:Touch)=>void) {
  const fingers = new Map<number,number>();
  const play=(p:Touch)=>{
    const i=clamp(index(p),0,n-1), prev=fingers.get(p.id);
    if (!Number.isInteger(i)||prev===i) return;
    if (prev!==undefined) for (let j=prev+Math.sign(i-prev);j!==i;j+=Math.sign(i-prev)) hit(j,p);
    hit(i,p); fingers.set(p.id,i);
  };
  return {down:play,move:play,up(p:Touch){ fingers.delete(p.id); }};
}

function tower(s:Scene):Activity {
  // A curved foot can rock from side to side without scraping the mat.
  const g=at(s.root);
  shade(s.root,2.718,0,.018,0);
  detail(g,'band-rocker',p=>{
    p.add(turned(0x1536a3,[[0,0],[.633,0],[1.627,.094],[2.036,.163],[2.253,.235],
      [2.303,.327],[2.309,.398],[2.243,.481],[0,.481]],64));
    disc(p,0xffb422,0,.425,0,2.319,.064);
    disc(p,P.cream,0,.47,0,2.162,.064);
    disc(p,P.cream,0,2.81,0,.217,4.65);
  });
  studs(s,g,0xffefa6,48,i=>[2.303*sin(i*TAU/48),.309,2.303*cos(i*TAU/48),.052]);

  const head=at(g,0,5.313);
  const eyes:T.Object3D[]=[];
  detail(head,'band-honey-bear',p=>{
    const fur=0xffad34;
    p.add(oval(fur,0,0,0,.786,.629,.642,36));
    for(const d of [-1,1]){
      const ear=at(p,d*.563,.408,-.068);
      ear.rotation.y=d*.28;
      ear.add(oval(fur,0,0,0,.269,.265,.177,24));
      orb(ear,0xe77637,0,0,.123,.182,.178,.049);
      orb(ear,0xffaea2,0,0,.147,.132,.126,.046);
      orb(p,0xff846f,d*.481,-.089,.502,.119,.072,.038).rotation.y=d*.584;
    }
    p.add(oval(0xffecbf,0,-.141,.563,.34,.228,.179,26));
    p.add(oval(0x411a30,0,-.083,.739,.108,.078,.067,18));
    orb(p,0xffcd8d,-.036,-.065,.799,.025,.014,.011);
    disc(p,0x471d2e,0,-.207,.739,.017,.123);
    p.add(part(geo.smile(),plastic(0x471d2e),0,-.167,.732,.105).rotateZ(PI));
  }).castShadow=true;
  for(const d of [-1,1]){
    const eye=at(head,d*.289,.107,.598);
    eye.rotation.y=d*.261;
    detail(eye,'band-bear-eye',p=>{
      p.add(oval(0x251937,0,0,0,.097,.131,.059,18));
      orb(p,P.white,-.027,.043,.051,.029);
    });
    eyes.push(eye);
  }
  const coronet=at(head,-.027,.61);
  detail(coronet,'band-coronet',p=>{
    const gold=0xffbc1c;
    const edge=(u:number,v:number,inside:number):[number,number,number]=>{
      const a=u*TAU;
      const y=-.048+v*(.162+.167*((1+cos(a*5))*.5)**2);
      const r=.276+.255*y-inside*.029;
      return [sin(a)*r,y,cos(a)*r];
    };
    p.add(sheet(gold,60,2,(u,v)=>edge(u,v,0)),sheet(0xe48426,60,2,(u,v)=>edge(1-u,v,1)),
      sheet(0xffde7e,60,1,(u,v)=>edge(u,1,v)));
    disc(p,0xd7871e,0,-.027,0,.268,.042);
    ring(p,0xffdf6a,0,-.012,0,.273,.024).rotation.x=PI/2;
    for(let i=0;i<5;i++){
      const tooth=at(p);tooth.rotation.y=i*TAU/5;
      orb(tooth,0xffd445,0,.277,.346,.049);
      orb(tooth,i===0?P.red:0x0eaaef,0,.067,.294,.064);
    }
  },'brass');
  const rows=paint.map((c,i)=>{
    const y=.774+.541*i,r=2.184-.146*i;
    const layer=at(g,0,y);
    // Flat bearing surfaces and a quarter-round shoulder keep the stack
    // seated. The pearls follow the changing radius of each ring.
    const hoop=turned(c,[[.251,-.268],[r-.296,-.268],[r-.174,-.25],[r-.091,-.209],
      [r-.031,-.136],[r-.009,-.08],[r,0],[r-.009,.08],[r-.031,.136],[r-.091,.209],
      [r-.174,.25],[r-.296,.268],[.251,.268],[.251,-.268]],56);
    hoop.castShadow=false;
    layer.add(hoop);
    detail(layer,'band-pearls-'+i,p=>{
      const gem=at(p,0,0,r+.013);
      gem.scale.setScalar(.904);
      disc(gem,0xffd66e,0,0,0,.235,.077).rotation.x=PI/2;
      disc(gem,0x153076,0,0,.046,.202,.049).rotation.x=PI/2;
      star(gem,0,0,.079,.291,P.cream);
      for(const d of [-1,1])for(let j=0;j<3;j++){
        const a=d*(.384+j*.199)/r;
        orb(p,P.cream,r*sin(a),0,r*cos(a),.071-.013*j);
      }
    });
    const sound=note(g,(-1)**i*(r+.79),y,c);
    sound.visible=false;
    return {layer,hoop,y,sound,life:0,c,r};
  });
  // Carry a sweep all the way to either end to shake the stars loose.
  const stars=s.batch(10,starGeo(),plastic(P.sun,{glow:.32}),g);
  const spark=new T.Object3D();
  let upwards=true,roll=0,speed=0,answer=0,burst=0;
  // The touch plane runs through the spindle, well behind the stars on the
  // bottom rings. Find the closest row along the ray through this finger.
  function rowAt(p:Touch) {
    const camera=world.camera.position;
    if(!camera.z)return Math.round((p.y-.1)/.619);
    // Work in the tilted spindle's frame. With x(z)=x+dx*z each ring
    // satisfies x(z)^2+z^2=r^2. Use the near intersection, or the nearest
    // point on the ray if the child missed its outside edge.
    const cs=cos(roll),sn=sin(roll);
    const x=p.x*cs+p.y*sn,y=p.y*cs-p.x*sn;
    const dx=(camera.x*cs+camera.y*sn-x)/camera.z;
    const dy=(camera.y*cs-camera.x*sn-y)/camera.z;
    const scale=1+dx*dx;
    let best=0,distance=Infinity;
    for(let i=0;i<rows.length;i++) {
      const row=rows[i];
      const depth=(Math.sqrt(Math.max(0,scale*row.r*row.r-x*x))-x*dx)/scale;
      const delta=Math.abs(y+dy*depth-row.y);
      if(delta<distance){best=i;distance=delta;}
    }
    return best;
  }
  return {
    receive: kind=>({
      action:'bounce',size:.668,beats:kind==='marble'?5:3,
      to(out,i){ const row=rows[7-i];g.localToWorld(out.set(0,row.y+.19,row.r+.209));},
      onLand(i){rows[7-i].life=1;answer=1;speed=.84;audio.material('glass',.87-i*.13);},
    }),
    ...glissando(rows.length,rowAt,(i,p)=>{
      const row=rows[i];
      if (row.life<.91) audio.bell(bars[i+1],.135,.92);
      row.life=1; upwards=i<4;
      answer=1;
      if(!burst&&((i===7&&rows[6].life&&rows[5].life)||(i===0&&rows[1].life&&rows[2].life)))burst=1;
      speed=clamp(speed+(Math.abs(p.x)>.23?-Math.sign(p.x):i%2?1:-1)*.731,-1.18,1.18);
    }),
    tick(t,dt) {
      const still=reducedMotion();
      if(still)roll=speed=0;
      speed-=(178*roll+9.9*speed)*dt;
      roll=clamp(roll+speed*dt,-.073,.073);
      g.rotation.z=roll;
      let height=.501;
      rows.forEach(row=>{
        const {layer,hoop,y,sound,c}=row;
        row.life=Math.max(0,row.life-dt*2);
        const k=still?0:row.life;
        const spring=sin(k*TAU)*k;
        const size=1-.15*k*k-.106*spring;
        layer.position.y=height+.27*size;
        height+=.541*size;
        hoop.material=plastic(c,{glow:row.life>.52?.35:0});
        layer.scale.set(1+.143*sin(k*PI),size,1);
        sound.position.y=y+.701*(1-k);
        sound.visible=row.life>0;
        sound.scale.setScalar(still?.72:Math.min(1,2*k));
        sound.rotation.z=still?0:.295*sin(PI*2*k);
      });
      answer=Math.max(0,answer-2.26*dt);
      const hop=still?0:sin(PI*answer);
      head.position.y=height+.495+.144*hop;
      head.rotation.y=.089*sin(t*2.1)+roll*2;
      head.rotation.z=.045*sin(t*1.57)-.56*roll;
      const blink=still?1:clamp(Math.abs(t%3.34-2.54)*13,.139,1);
      for(const eye of eyes)eye.scale.y=blink;
      coronet.position.y=.61+.219*hop*hop;
      coronet.rotation.z=.058+.187*hop;
      burst=still?0:Math.max(0,burst-1.198*dt);
      stars.visible=burst>0;
      if(burst){
        const u=1-burst;
        for(let i=0;i<stars.count;i++){
          const d=i%2?1:-1,j=i>>1;
          spark.position.set(d*(.476+(1.817+j*.539)*Math.sqrt(u)),5.961+.581*sin(PI*u)-u*(.83+j*.657),-.153);
          spark.scale.setScalar((.219+.154*(j%2))*sin(PI*u));
          spark.rotation.z=d*(u*4.278+j);
          spark.updateMatrix(); stars.setMatrixAt(i,spark.matrix);
        }
        stars.instanceMatrix.needsUpdate=true;
      }
    },
    hint:()=>[upwards?rows[0]:rows[7],upwards?rows[7]:rows[0]].map(row=>mark(row.layer,0,0,row.r)),
    targets:()=>[],
  };
}

function piano(s:Scene):Activity {
  const g=s.root, hits=controls();
  const base=at(g,0,.92);
  const pedestal=detail(g,'band-piano-feet',p=>{
    for(const d of [-1,1]){
      box(p,0x1379c9,d*3.27,.512,-.76,.768,1.024,1.698,.24);
      box(p,0x163576,d*3.27,.127,-.76,.791,.23,1.744,.114);
    }
  });
  detail(g,'band-piano-front',p=>{
    for(const d of [-1,1]){
      box(p,0x143879,d*3.19,.156,1.286,.767,.326,.681,.139);
      box(p,0x0e6fd1,d*3.19,.184,1.286,.788,.093,.692,.044);
    }
  });
  for(const d of [-1,1])shade(g,.843,d*3.19,.02,1.39);
  detail(base,'band-keybed',p=>{
    box(p,0xe11445,0,-.086,0,8.323,.452,3.711,.214);
    box(p,0x253875,0,.105,0,8.237,.318,3.664,.149);
    for(const d of [-1,1]){
      box(p,0xffb113,d*4.071,.216,0,.236,.632,3.692,.118);
      box(p,0xffdf68,d*4.082,.459,0,.164,.172,3.396,.078);
    }
  }).castShadow=true;
  studs(s,base,0xffdd84,26,i=>[(i-12.5)*.307,-.104,1.839,.054]);
  const region=new T.BoxGeometry(1,1,1);
  const inlay=cast('band-key-inlay',p=>{
    p.add(turned(0x7f3c35,[[0,.208],[.137,.208],[.137,.246],[0,.246]],24).translateZ(.232),
      oval(0xffc74c,0,.246,.232,.118,.049,.118),
      oval(0xffefb6,0,.272,.232,.092,.033,.092),
      turned(0xffcf4b,[[.292,.218],[.287,.244],[.272,.258],[.257,.258]],34).translateZ(2.504),
      turned(0x224598,[[.267,.23],[.261,.264],[0,.265]],34).translateZ(2.504));
  });
  const pads=s.batch(8,geo.box(.938,.462,3.482,.153),plastic(0xffffff),base);
  const caps=s.batch(8,inlay.geometry,inlay.material as T.Material,base);
  const stars=s.batch(8,starGeo(),plastic(P.cream,{glow:.09}),base);
  pads.receiveShadow=caps.receiveShadow=true;
  const offset=new T.Matrix4().makeTranslation(0,0,1.533);
  const pose=new T.Matrix4();
  const keys=paint.map((c,i)=>{
    // Each lever rests on a pin near the back. A press moves the nose a
    // long way, while the pin stays nearly still.
    const key=at(base,i-3.5,.504,-1.53,''+i);
    const jewel=at(key,0,.29,2.504);
    hits.add(key,''+i,0,0,1.533,1,.463,3.482,region);
    const color=new T.Color(c);
    // One rising note per bar, reused across chords and fast sweeps.
    const symbol=note(g,0,0,c);
    symbol.visible=false;
    symbol.name='piano-note-'+i;
    return {key,color,lit:color.clone().multiplyScalar(1.68),jewel,life:0,symbol,echo:0};
  });
  const walkers=[s.toy(11,1.43),s.toy(1,1.343)];
  const shadows=walkers.map((toy,i)=>{
    hits.add(toy.root,'toy'+i,0,toy.height*.483,0,.52,toy.height*.54,.479);
    return shade(g,.736,0,0,0);
  });
  // A carry handle supports the switch. The beads run along the same
  // curve as the enamel rail, all the way down into the two sockets.
  const arch=detail(g,'band-piano-arch',p=>{
    for(const d of [-1,1]){
      const path=cord(p,0x0872d9,.129,[v(3.824*d,.67),v(3.775*d,2.882),
        v(3.494*d,4.038),v(2.859*d,4.867),v(1.985*d,5.301),v(.963*d,5.399)],32);
      const line=(path.geometry as T.TubeGeometry).parameters.path;
      for(let j=0;j<5;j++){
        const u=.323+.049*j,point=line.getPointAt(u);
        const bead=orb(p,[P.sun,P.red,0x56eab5,P.sun,0xff679e][j],point.x,point.y,0,.186,.139,.186);
        bead.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,line.getTangentAt(u));
      }
      disc(p,0x134ca2,d*3.824,1.39,0,.224,.69,.271);
      disc(p,0xffba2b,d*3.824,1.711,0,.228,.074);
    }
  });
  arch.position.z=-1.66;
  const charms=[-1,1].map(d=>{
    const hinge=at(g,d*2.674,5.003,-1.66);
    detail(hinge,'band-piano-charm',p=>{
      ring(p,0xffc329,0,-.089,0,.132,.044);
      disc(p,0xffd85c,0,-.265,0,.032,.186);
      star(p,0,-.526,0,.565,0xffb90c);
      star(p,0,-.515,.069,.293,0xfff9c1);
    },'brass');
    return hinge;
  });
  const button=slider(g,hits);
  let marching=false, phase=0, beat=0, lift=0, swept=false;
  const step=(n:number)=>7-Math.abs(7-n%14);
  const nod=[0,0];
  const strike=(i:number,manual=false)=>{
    const k=keys[i];
    if(k.life<.76) audio.bell(bars[i],.147,1.33);
    k.life=1;
    // Answer the child's touch above their hand, even with sound off.
    // The automatic march leaves the arch clear for the next finger.
    if(manual) {
      k.echo=1;
      const x=i-3.5;
      const friend=Math.abs(walkers[0].root.position.x-x)<Math.abs(walkers[1].root.position.x-x)?0:1;
      if(nod[friend]<.67)walkers[friend].squash(.462);
      nod[friend]=1;
    }
  };
  const keysDown=glissando(8,p=>{
    // Intersect the pitched keyboard, rather than the plane through its
    // middle. The front ends of the outer keys can be a half-key wider.
    const {x,y,z}=world.camera.position;
    if(!z)return Math.floor(p.x+4);
    const pitch=base.rotation.x;
    const f=(.735+(base.position.y-p.y)*cos(pitch))/((y-p.y)*cos(pitch)+z*sin(pitch));
    return Math.floor(p.x+(x-p.x)*clamp(f,-1.57/z,1.826/z)+4);
  },i=>strike(i,true));
  function toggle() {
    marching=!marching; swept=false;
    audio.chime('pop');
    if (marching) strike(step(beat));
  }
  const switchTap=(p:Touch)=>p.key==='switch'||p.key.startsWith('toy')||(!p.key&&p.y-p.dy>2.4);
  return {
    receive: kind=>({
      action:'bounce',size:.679,beats:kind==='marble'?5:3,
      to(out,i) { keys[1+i].key.localToWorld(out.set(0,.591,2.13)); },
      onLand:i=>strike(1+i,true),
    }),
    ...keysDown,
    targets:hits.targets,
    down(p) {
      if (switchTap(p)) toggle();
      else keysDown.down(p);
    },
    move(p) {
      if(switchTap(p)&&(p.y>2.19||Math.abs(p.dx)+Math.abs(p.dy)<.55))return;
      keysDown.move(p);
      if(Math.abs(p.dx)>3.9)swept=true;
    },
    tick(t,dt) {
      const still=reducedMotion();
      if (marching) {
        phase+=dt*2.35;
        if (phase>=1) {
          phase-=1; beat=(beat+1)%14; strike(step(beat));
          strike(step(beat+3));
        }
      }
      button.tick(marching,dt);
      lift=mix(lift,marching?1:0,still?1:1-Math.exp(-8*dt));
      const tilt=base.rotation.x=.173+.244*lift;
      base.position.y=.082+1.854*sin(tilt)+.312*cos(tilt);
      pedestal.scale.y=1+.571*lift;
      let left=0,right=0;
      keys.forEach((k,i)=>{
        k.echo=Math.max(0,k.echo-dt*1.171);
        const symbol=k.symbol;
        symbol.visible=k.echo>0;
        if(symbol.visible){
          const u=still?.598:1-k.echo;
          const x=i-3.5;
          symbol.position.set(x*(.92-.33*u),1.736+.551*lift+(3.29-.51*lift)*u-.72*u*u,-.96);
          symbol.rotation.z=still?-.159:.214*sin(u*TAU+i*.379);
          symbol.scale.setScalar(still?1:1.13*Math.min(1,.4+u*4,k.echo*4.8));
        }
        k.life=Math.max(0,k.life-dt*3.3);
        const spring=still?0:k.life;
        if(i<4)left=Math.max(left,spring);else right=Math.max(right,spring);
        k.key.position.y=.504-.015*spring;
        k.key.rotation.x=.047*spring;
        const pop=sin(spring*PI);
        k.jewel.position.y=.29+.298*pop;
        k.jewel.scale.setScalar(.368+.244*pop);
        k.jewel.rotation.x=-PI/2+1.06*pop;
        k.key.updateMatrix();
        k.jewel.updateMatrix();
        caps.setMatrixAt(i,k.key.matrix);
        pads.setMatrixAt(i,pose.multiplyMatrices(k.key.matrix,offset));
        pads.setColorAt(i,k.life>.1?k.lit:k.color);
        stars.setMatrixAt(i,pose.multiplyMatrices(k.key.matrix,k.jewel.matrix));
      });
      pads.instanceColor!.needsUpdate=true;
      pads.instanceMatrix.needsUpdate=caps.instanceMatrix.needsUpdate=stars.instanceMatrix.needsUpdate=true;
      charms.forEach((hinge,i)=>{
        const k=i?right:left;
        hinge.rotation.z=.099*sin(i*3+t*2.4)+.52*k*sin(k*TAU);
      });
      // Give them different lanes as they pass. Duck comes towards the
      // player, leaving Bear's face clear above the crossing.
      const u=still||!marching?0:phase;
      const distance=Math.abs(mix(step(beat)-step(beat+3),step(beat+1)-step(beat+4),u));
      const pass=1-T.MathUtils.smoothstep(distance,.14,2.281);
      walkers.forEach((toy,i)=>{
        const a=step(beat+3*i), b=step(beat+3*i+1);
        const z=i?-.411-.667*pass:-.241+.886*pass;
        const h=mix(keys[a].key.position.y,keys[b].key.position.y,u);
        const x=mix(a,b,u)-3.5;
        const angle=tilt+mix(keys[a].key.rotation.x,keys[b].key.rotation.x,u);
        const pinY=base.position.y+h*cos(tilt)+1.53*sin(tilt);
        const pinZ=h*sin(tilt)-1.53*cos(tilt);
        const contact=pinY+.231/cos(angle)-(z-pinZ)*Math.tan(angle);
        const hop=sin(u*PI);
        nod[i]=Math.max(0,nod[i]-dt*1.846);
        const bounce=still?0:sin(nod[i]*PI);
        toy.root.position.set(x,contact+.446*hop+.335*bounce,z);
        toy.root.rotation.z=.15*sin(2*PI*u)+(i?.163:-.163)*bounce;
        toy.root.rotation.y=.231*(b-a)*hop;
        const shadow=shadows[i];
        shadow.position.set(x,contact+.015,z);
        shadow.rotation.x=angle-PI/2;
        shadow.scale.setScalar(1.49-.514*hop);
      });
    },
    hint:()=>marching&&!swept?[mark(keys[0].jewel),mark(keys[7].jewel)]:[button.hint()],
  };
}

function animals(s:Scene):Activity {
  const g=s.root,hits=controls();
  const pals=[s.toy(11,2.04,-2.936,.319,.54),s.toy(1,2.684,0,.319,-.63),s.toy(9,1.96,2.936,.319,.54)];
  const button=slider(g,hits,true);
  let silly=false,which=0,heard=0;
  const badges=pals.map((toy,i)=>{
    const key='toy'+i;
    const {x,z}=toy.root.position,r=i===1?1.478:1.189,c=paint[i*2];
    const foot=at(g,x,0,z,key);
    shade(foot,r*1.237,0,.017,0);
    detail(foot,'band-seat-'+i,p=>{
      p.add(turned(0x163479,[[0,0],[r-.108,0],[r-.014,.072],[r,.155],[r-.028,.184],[0,.184]],48));
      disc(p,0xffc72a,0,.125,0,r+.008,.042);
    });
    const spring=at(foot,0,.223);
    const pad=disc(spring,c,0,0,0,r-.089,.181);
    pad.castShadow=false;
    ring(spring,P.cream,0,.034,0,r-.106,.076).rotation.x=PI/2;
    shade(spring,r*.955,0,.094,0);
    hits.add(foot,key,0,.149,0,r,.381,r,geo.cyl(1,1,1,16));
    hits.add(toy.root,key,0,toy.height*.505,0,.54,toy.height*.56,.521);

    // The raised outlines match the seats below. A child can tap either
    // the little animal in the thought bubble or the toy doing the talking.
    const y=[3.643,5.494,3.313][i];
    const tag=at(g,x,y,.02,key);
    detail(tag,'band-thought-'+i,p=>{
      // Only the outside half of each plaque is visible.
      const rim=turned(c,[[.87,-.099],[.931,-.04],[.952,.012],[.933,.088],[.869,.19],[.788,.203]],48);
      rim.scale.z=.908;
      p.add(rim.rotateX(PI/2),oval(P.white,0,0,.095,.883,.797,.249,34));
      orb(p,P.white,-.432,-.788,.01,.163);
      orb(p,P.white,-.582,-1.024,.022,.087);
    });
    hits.add(tag,key,0,0,.229,.982,.94,.476);
    const faceplate=at(tag,0,0,.356);
    const color=[0x86de53,0xffb34a,P.cream][i];
    detail(faceplate,'band-animal-'+i,p=>{
      if(i===0){
        for(let j=-2;j<=2;j++){
          orb(p,0xff9b16,j*.271,.524-.075*j*j,-.012,.148,.237,.116).rotation.z=-.452*j;
        }
      }
      for(const d of [-1,1]){
        if(i===1){
          const ear=at(p,d*.423,.434,.036);
          ear.rotation.z=-d*.331;
          const tip=(c:number)=>turned(c,[[.213,-.108],[.227,-.032],[.212,.068],
            [.133,.221],[.089,.273],[.049,.307],[0,.317]],22);
          const shell=tip(color),lining=tip(0xff9a88);
          shell.scale.z=.711;
          lining.scale.set(.54,.682,.315);
          lining.position.set(0,.015,.108);
          ear.add(shell,lining);
          for(const j of [0,1]){
            orb(p,0x78332a,d*.554,-.053-j*.103,.236,.134,.015,.018).rotation.z=d*(.217-j*.386);
          }
        }
        if(i===2){
          orb(p,0x36213a,d*.639,.271,.005,.226,.147,.112).rotation.z=d*.336;
          orb(p,0xffb942,d*.388,.503,.037,.115,.218,.116).rotation.z=-d*.223;
        }
      }
      p.add(oval(color,0,0,0,.678,.553,.288,34));
      if(i===2){
        // The spot is painted on the curved forehead, leaving the eye clear.
        p.add(sheet(0x47354f,4,24,(u,v)=>{
          const a=v*TAU,r=u*(1+.067*sin(3*a));
          const x=-.31+.153*r*cos(a),y=.321+.108*r*sin(a);
          return [x,y,.289*Math.sqrt(Math.max(0,1-(x/.678)**2-(y/.553)**2))+.007];
        }));
      }
      for(const d of [-1,1]){
        p.add(oval(0x211537,d*.28,.112,.268,.082,.098,.051,16));
        orb(p,P.white,d*.28-.019,.142,.315,.022);
        orb(p,0xff8775,d*.443,-.039,.224,.088,.054,.022);
      }
      if(i===1){
        for(let j=-1;j<=1;j++){
          orb(p,0xdf6826,.135*j,.43,.166,.041,.099,.032).rotation.z=-j*.177;
        }
        for(const d of [-1,1])orb(p,P.cream,d*.112,-.079,.284,.165,.104,.058);
        orb(p,0xbb2c43,0,-.043,.342,.067,.048,.034);
      } else {
        const snout=i===0?0xe3f789:0xffadb5;
        p.add(oval(snout,0,-.112,.276,.348,.165,.103,22));
        for(const d of [-1,1])orb(p,0x633147,d*.137,-.091,.369,.042,.048,.026);
      }
    });
    const mouth=at(faceplate,0,i===1?-.152:-.251,i===1?.286:.254);
    detail(mouth,'band-mouth',p=>{
      p.add(part(geo.smile(),plastic(0x451839),0,0,0,.113).rotateZ(PI));
      orb(p,0x451839,0,-.066,0,.11,.061,.019);
      orb(p,0xff6686,0,-.093,.016,.067,.021,.008);
    });
    const tune=note(tag,.034,-.285,c);
    tune.position.z=.473;
    const heading=[.228,0,-.414][i];
    return {faceplate,tag,y,tune,heading,mouth,spring,pad,c,life:0};
  });
  function sing(i:number) {
    badges[i].life=1;
    heard|=1<<i;
    pals[i].squash(.93);
    if(silly) s.ctx.sound((['roar','cat','moo'] as const)[i]);
    else s.ctx.sound((['duck','giggle','train'] as const)[i]);
  }
  return {
    receive:kind=>({
      action:'bounce',size:.794,beats:kind==='duck'?3:2,
      to(out,i){pals[i].root.localToWorld(out.set(0,pals[i].height,.11));},
      onLand:sing,
    }),
    targets:hits.targets,
    down(p) {
      if (p.key==='switch'||(!p.key&&p.y<.7)) {
        silly=!silly;
        heard=0;
        sing(which); which=(which+1)%3;
      } else sing(p.key.startsWith('toy') ? Number(p.key.slice(3)) : p.x<-1.48 ? 0 : p.x>1.48 ? 2:1);
    },
    tick(t,dt) {
      const still=reducedMotion();
      button.tick(silly,dt);
      badges.forEach((badge,i)=>{
        const {tag,faceplate,tune,y,mouth,spring,pad,c,heading}=badge;
        const life=badge.life=Math.max(0,badge.life-dt*1.2);
        const k=still?0:life;
        const beat=sin(k*PI*3)*k;
        const lift=Math.max(0,beat);
        spring.position.y=.223-.101*k**9+.039*lift;
        const toy=pals[i].root;
        toy.position.y=spring.position.y+.095+.147*lift;
        toy.rotation.y=heading+.177*beat;
        toy.rotation.z=.072*beat;
        pad.material=plastic(c,{glow:life>.41?.39:0});
        faceplate.visible=silly; tune.visible=!silly;
        tag.position.y=y+(i===1?.103:.243)*lift;
        tag.scale.setScalar(.911+.166*sin(k*PI)+.079*lift);
        tag.rotation.z=.057*sin(i+t*2)+.145*beat;
        mouth.scale.y=.876+.784*lift;
        faceplate.rotation.y=.286*beat;
        tune.rotation.z=.297*beat;
      });
    },
    hint() {
      if(!heard||heard===7)return [button.hint()];
      const i=pals.findIndex((_,index)=>!(heard&(1<<index)));
      return [mark(pals[i].root,0,pals[i].height*.592,.075)];
    },
  };
}

// A silhouette is as useful as a colour for matching bell to track.
function badge(i:number,c:number,size:number) {
  const shape=new T.Shape();
  if(i===1){
    shape.moveTo(0,-.51);
    shape.bezierCurveTo(-.84,.051,-.413,.728,0,.347);
    shape.bezierCurveTo(.413,.728,.84,.051,0,-.51);
  }else if(i===4)shape.absarc(0,0,.451,0,TAU,false);
  else{
    const n=i===0?10:i===2?3:4;
    for(let j=0;j<n;j++){
      const a=j*TAU/n,r=i===0&&j%2?.259:.539;
      if(j)shape.lineTo(sin(a)*r,cos(a)*r);else shape.moveTo(0,r);
    }
    shape.closePath();
  }
  const glyph=new T.ExtrudeGeometry(shape,{depth:.067,bevelSize:.027,bevelThickness:.034,bevelSegments:2,curveSegments:9});
  return part(glyph,plastic(c),0,i===2?-.07*size:0,0,size);
}

// A geared crank on the front of the case, between two little music-box
// figures. The whole face takes a hand, including the gap behind the arm.
function winder(s:Scene,hits:ReturnType<typeof controls>) {
  const wheel=at(s.root,0,1.049,3.347);
  wheel.rotation.x=-.175;
  detail(wheel,'music-case',p=>{
    disc(p,0x092f7a,0,0,-1.187,.682,2.28).rotation.x=PI/2;
    p.add(turned(0x116ae7,[[0,-.41],[.86,-.41],[.97,-.34],[1.019,-.267],[1.019,-.075],
      [.967,0],[0,0]],48).rotateX(PI/2));
    ring(p,0x62e6ff,0,0,-.048,.964,.054);
    ring(p,P.sun,0,0,0,.897,.077);
    disc(p,0x103992,0,0,.006,.824,.046).rotation.x=PI/2;
    // Broad curved arrows leave an obvious trail to follow around the axle.
    for(const d of [-1,1]){
      const arc=at(p,0,0,.053);
      arc.rotation.z=d*PI/2-.593;
      arc.add(part(new T.TorusGeometry(.647,.047,8,20,1.276),plastic(P.cream)));
      arc.add(cutout(P.cream,[[.542,.045],[.654,-.142],[.757,.045]],.041));
      orb(arc,0x4ce3ff,.047,.645,0,.059);
      orb(arc,0x4ce3ff,-.114,.637,0,.044);
    }
  });
  shade(s.root,1.235,0,.015,3.083);
  const arm=at(wheel,0,0,.156);
  arm.name='winder';
  detail(arm,'music-arm',p=>{
    box(p,0xffb412,.417,0,-.036,1.067,.391,.227,.107);
    box(p,0xffe883,.457,0,.066,.668,.178,.066,.032);
    disc(p,0xffbb11,0,0,-.031,.241,.23).rotation.x=PI/2;
    ring(p,0xffeb90,0,0,.087,.202,.044);
    orb(p,0x00cedd,0,0,.116,.164,.164,.088);
    disc(p,0xf26610,.837,0,.074,.246,.322).rotation.x=PI/2;
  },'brass');
  const handle=at(arm,.837,0,.39);
  handle.name='grip';
  detail(handle,'music-grip',p=>{
    p.add(turned(0xfe1646,[[0,-.246],[.344,-.246],[.399,-.169],[.421,-.048],[.41,.089],
      [.362,.18],[.296,.23],[.164,.279],[0,.286]],36).rotateX(PI/2));
    ring(p,0xffb51d,0,0,-.146,.387,.041);
    star(p,0,0,.282,.389,P.white);
  });
  hits.add(wheel,'wind',0,0,.15,1.039,1.039,.314);
  hits.add(handle,'wind',0,0,0,.537,.537,.449);

  // Touch supplies the camera ray at z=0. Intersect the tilted plane
  // through the knob so it stays under the fingertip all the way around.
  const ray=new T.Ray(), point=v(0,0), depth=arm.position.z+handle.position.z;
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(v(0,0,1).applyQuaternion(wheel.quaternion),mark(wheel,0,0,depth));
  return {
    bearing(p:Touch) {
      ray.origin.copy(world.camera.position);
      ray.direction.set(p.x,p.y,0).sub(ray.origin).normalize();
      if(!ray.intersectPlane(plane,point))return NaN;
      const {x,y}=wheel.worldToLocal(point);
      return Math.hypot(x,y)<.18?NaN:Math.atan2(y,x);
    },
    hint:()=>Array.from({length:9},(_,i)=>{
      const a=arm.rotation.z-i*PI/4;
      return mark(wheel,handle.position.x*cos(a),handle.position.x*sin(a),depth);
    }),
    tick(angle:number,held:boolean) {
      arm.rotation.z=.48-angle*2;
      handle.rotation.z=-arm.rotation.z;
      handle.scale.setScalar(held?1.091:1);
    },
  };
}

function dancers(s:Scene,hits:ReturnType<typeof controls>) {
  return [1,11].map((type,i)=>{
    const side=i?1:-1;
    const stand=at(s.root,side*2.097,0,2.987);
    detail(stand,'music-foot',p=>{
      disc(p,0x0c3983,0,.078,0,.746,.147);
      disc(p,0xff9a1d,0,.14,0,.743,.082);
      disc(p,0x0a8fef,0,.199,0,.711,.093);
      ring(p,0xffdd58,0,.229,0,.674,.066).rotation.x=PI/2;
    });
    const lamp=disc(stand,P.cream,0,.226,0,.639,.051);
    lamp.castShadow=false;
    shade(stand,.863,0,.019,0);
    shade(stand,.613,0,.256,0);
    const toy=s.toy(type,i?1.431:1.133,0,.249,0,stand);
    hits.add(stand,'toy'+i,0,.957,0,.777,1.039,.718);
    toy.root.name=i?'music-duck':'music-bear';
    let life=0, tilt=0, aim=0, leader=-1;
    let pull=0,yaw=0,lift=0,twist=0;
    return {
      hint:()=>[mark(toy.root,0,.866)],
      drag(p?:Touch) {
        pull=p?clamp(.133+p.dy*.48,0,.649):0;
        yaw=p?clamp(p.dx,-1.88,1.88):0;
      },
      jump(key:number,color:number) {
        // On a chord Bear follows the low bell and Duck the high one.
        // Bounce from the current height instead of snapping to the floor.
        if(leader>=0&&side*(leader-key)>0)return;
        leader=key;
        life=Math.max(life,1-life);
        aim=key-2;
        lamp.material=plastic(color,{glow:.42});
      },
      tick(dt:number,still:boolean) {
        leader=-1;
        life=Math.max(0,life-dt*2.45);
        if(!life)lamp.material=plastic(P.cream);
        const leap=still?0:4*life*(1-life);
        const follow=1-Math.exp(-dt*19);
        tilt=mix(tilt,aim,follow);
        lift=still?0:mix(lift,pull,follow);
        twist=still?0:mix(twist,yaw,follow);
        toy.root.position.y=.249+Math.max(lift,(.259+side*tilt*.064)*leap);
        toy.root.rotation.z=leap*(side*.219-tilt*.086);
        toy.root.rotation.y=-side*(i?.43:.184)+leap*tilt*.224+twist;
        const rig=toy.bear;
        if(rig) {
          rig.left.rotation.z=-.6-leap*(.578+1.28*clamp(1-tilt,0,1));
          rig.right.rotation.z=.6+leap*(.578+1.28*clamp(1+tilt,0,1));
        }
      },
    };
  });
}

const SAVE='pippop.music.pegs';
function musicBox(s:Scene):Activity {
  const root=at(s.root,0,0,-1.154);
  const length=12;
  let score=[1,0,4,2,0,8,0,4,16,0,2,0];
  try {
    const saved=JSON.parse(localStorage.getItem(SAVE) || 'null');
    if (Array.isArray(saved) && saved.length===length && saved.every(n=>Number.isInteger(n)&&n>=0&&n<32)) score=saved;
  } catch { /* play without storage */ }
  const hits=controls();
  const centre=2.611,radius=1.81;
  const hub=at(root,0,centre);
  hub.name='cylinder';
  const crank=winder(s,hits), pals=dancers(s,hits);
  const wood=maple();
  const barrel=part(geo.cyl(radius,radius,6.125,80),wood);
  barrel.rotation.z=PI/2;
  hub.add(barrel);

  // Roundover at each end, with thin brass rules dividing the tracks.
  detail(hub,'band-barrel',p=>{
    for(let i=0;i<=5;i++){
      const x=(i-2.5)*1.18;
      disc(p,0xb96028,x,0,0,1.824,.056).rotation.z=PI/2;
      disc(p,0xffdf84,x,0,0,1.834,.032).rotation.z=PI/2;
    }
    for(const d of [-1,1]){
      const wheel=at(p,d*3.133);
      wheel.rotation.z=-d*PI/2;
      wheel.add(turned(0x0b4fad,[[0,-.101],[1.879,-.101],[1.922,-.077],[1.941,-.021],
        [1.941,.204],[1.885,.259],[0,.259]],64));
      disc(wheel,P.sun,0,-.103,0,1.898,.07);
      disc(wheel,0x50adf6,0,.165,0,1.946,.046);
      for(let j=0;j<24;j++){
        const a=j*TAU/24;
        orb(wheel,0xffe399,sin(a)*1.94,.045,cos(a)*1.94,.046);
      }
    }
  });
  // Quarter circles keep the hanging rail smooth at both elbows.
  detail(root,'band-chassis',p=>{
    box(p,0x133677,0,.126,0,7.932,.251,2.83,.12);
    box(p,0x0f6fdd,0,.238,0,8.032,.264,2.917,.119);
    disc(p,0x0a68c2,0,6.177,0,.123,6.016).rotation.z=PI/2;
    for(const d of [-1,1]){
      const x=d*3.571;
      box(p,0xe91c49,x,1.662,0,.625,2.826,2.368,.282);
      box(p,0xffad34,x,.481,0,.681,.128,2.413,.06);
      star(p,x,1.294,1.191,.407,P.white);
      screw(p,x,.773,1.203,.119);
      screw(p,x,2.856,1.193,.106);
      disc(p,0x0a68c2,x,4.18,0,.123,2.859);
      disc(p,P.sun,x,3.24,0,.193,.408);
      disc(p,0x0d439c,x,3.443,0,.177,.132);
      disc(p,0xffbb23,x,5.284,0,.18,.126);
      disc(p,P.cream,x,5.154,0,.14,.069);
      p.add(part(new T.TorusGeometry(.568,.123,12,18,PI/2),plastic(0x0a68c2),d*3.003,5.609)
        .rotateZ(d>0?0:PI/2));
      box(p,0x162d65,x,centre,1.526,.422,.45,1.012,.129);
      const pointer=at(p,d*3.429,centre,2.004);
      if(d<0)pointer.rotation.z=PI;
      pointer.add(cutout(0xffae1a,[[-.523,0],[-.019,.239],[.194,.22],[.194,-.22],[-.019,-.239]],.134));
      pointer.add(cutout(P.red,[[-.399,0],[-.031,.124],[-.031,-.124]],.08).translateZ(.067));
      orb(pointer,0xfff2cc,.092,0,.079,.067);
    }
  });
  studs(s,root,0xffedb1,23,i=>[(i-11)*.311,.236,1.445,.059]);
  for(const d of [-1,1])shade(root,1.108,d*3.09,.019,1.121);
  const slot=new T.BoxGeometry(1,1,1);
  const keys=Array.from({length:5},(_,i)=>{
    const c=[0xff8309,0xf9274a,0x0db87a,0x8b43ff,0x1273ee][i],x=(i-2)*1.18;
    const pivot=at(root,x,6.177,0,'bell'+i);
    hits.add(pivot,'bell'+i,0,-.769,0,.566,.626,.448);
    detail(pivot,'band-collar',p=>{
      ring(p,0xffc133,0,-.114,0,.139,.044);
      disc(p,0x9f4a20,0,-.306,0,.069,.148);
      disc(p,P.sun,0,-.376,0,.139,.108);
    },'brass');
    const bell=at(pivot,0,-.818);
    const shell=turned(c,[[.411,-.287],[.457,-.279],[.464,-.224],[.416,-.182],
      [.381,-.121],[.339,.012],[.309,.19],[.28,.279],[.229,.341],[.148,.388],[0,.401]],32);
    shell.castShadow=false;
    bell.add(shell);
    detail(bell,'band-bell-'+i,p=>{
      disc(p,0x994215,0,-.262,0,.42,.025);
      ring(p,0xffc32d,0,-.263,0,.442,.054).rotation.x=PI/2;
      ring(p,0xfff4a9,0,.213,0,.294,.029).rotation.x=PI/2;
      p.add(badge(i,P.white,.287).translateY(.029).translateZ(.341).rotateX(-.219));
    },'brass');
    const clapper=at(pivot,0,-.52);
    detail(clapper,'band-clapper',p=>{
      disc(p,0x8b4619,0,-.379,0,.043,.593);
      p.add(oval(0xffcd38,0,-.696,0,.124,.124,.124,18));
    },'brass');

    // Reuse a single enamel picture per lane. It pops out of the actual
    // sounding plug and flies up to the matching bell, even in reverse.
    const spark=at(root,x);
    spark.name='strike'+i;
    detail(spark,'music-spark'+i,p=>{
      orb(p,c,0,0,0,.238,.238,.096);
      ring(p,P.cream,0,0,.01,.224,.036);
      p.add(badge(i,P.white,.27).translateZ(.106));
      orb(p,c,0,-.31,0,.089);
      orb(p,c,0,-.493,0,.051);
    });

    // Keep the score editable through real pick volumes, but draw every
    // recessed seat on a track in one batch and every raised plug in another.
    const socket=cast('band-hole-'+i,p=>{
      p.add(turned(0xc57731,[[.392,-.057],[.392,.005],[.369,.038],[.332,.039],
        [.315,.023],[.281,.012],[0,.012]],24).rotateX(PI/2));
      p.add(part(geo.disc(.274,24),plastic(0xffdfa2),0,0,.017));
      p.add(badge(i,c,.283).translateZ(.026));
    });
    const peg=cast('band-peg-'+i,p=>{
      p.add(turned(c,[[.304,.014],[.382,.068],[.399,.121],[.38,.177],
        [.324,.223],[.242,.258],[0,.28]],24).rotateX(PI/2));
      p.add(badge(i,P.white,.34).translateZ(.279));
    });
    const holes=s.batch(length,socket.geometry,socket.material as T.Material,hub);
    const plugs=s.batch(length,peg.geometry,peg.material as T.Material,hub);
    const pegs=Array.from({length},(_,j)=>{
      const a=j*TAU/length;
      const hole=new T.Matrix4().makeRotationX(-a).setPosition(x,radius*sin(a),radius*cos(a));
      const hit=hits.add(hub,'peg'+(j*5+i),x,(radius+.062)*sin(a),(radius+.062)*cos(a),1.146,.986,.111,slot);
      hit.rotation.x=-a;
      return {hit,hole,a,life:0,held:0};
    });
    return {bell,shell,pivot,clapper,spark,source:0,life:0,ringing:0,holes,plugs,pegs,c};
  });
  const step=TAU/length, tempo=1.53;
  const row=(n:number)=>(n%length+length)%length;
  let phase=0,dir=1,speed=tempo,guide='paint',lane=3,winding=0;
  type Hand={
    mode:'press'|'paint'|'wind'|'roll', i:number, j:number, remove:boolean,
    angle:number, age:number, x:number, y:number, start:number,
  };
  const hands=new Map<number,Hand>();

  // Intersect the near arc of the cylinder. The rows look much closer
  // together near the top, and a sweep must never paint around the back.
  function drumAngle(p:Touch) {
    const camera=world.camera.position;
    const slope=(camera.y-p.y)/camera.z;
    const intercept=p.y-centre+slope*root.position.z;
    return Math.atan(slope)+Math.asin(clamp(intercept/((radius+.062)*Math.hypot(1,slope)),-1,1));
  }

  function strike(i:number,j:number,y=centre+radius*sin(j*step-hub.rotation.x)) {
    const key=keys[i];
    // Several hands may hit the same bell in the same frame. Share its
    // attack, but show every passing peg and never delay a different bell.
    if(!key.ringing){
      audio.bell(bars[i+2],.14,1.65);
      key.ringing=.072;
    }
    key.life=1;
    key.source=y;
    key.pegs[j].life=1;
    for(const friend of pals)friend.jump(i,key.c);
  }
  function paint(hand:Hand,x:number,y:number) {
    if(hand.mode==='press'){
      keys[hand.i].pegs[hand.j].held--;
      score[hand.j]|=1<<hand.i;
      hand.mode='paint';
    }
    // Fill skipped cells on a slow frame. Entering an occupied seat plays
    // it again, without erasing it or chattering as a finger rests on it.
    const n=Math.ceil(Math.max(Math.abs(x-hand.x),Math.abs(y-hand.y)));
    let last=Math.round(hand.x)+5*row(Math.round(hand.y));
    for(let m=1;m<=n;m++){
      const i=Math.round(mix(hand.x,x,m/n)),j=row(Math.round(mix(hand.y,y,m/n)));
      if(last===i+5*j)continue;
      last=i+5*j;
      score[j]|=1<<i;
      strike(i,j);
    }
    hand.x=x;hand.y=y;
  }
  function turn(delta:number) {
    const end=phase+delta;
    // Visit intermediate rows too. A fast hand can cross several between
    // frames, and reversing must not ring the last row again on departure.
    const d=delta>0?1:-1;
    for(let n=Math.floor(d*phase)+1;n<=d*end;n++){
      const j=row(n*d);
      for(let i=0;i<5;i++)if(score[j]&(1<<i))strike(i,j,centre);
    }
    phase=end;
    // A second hand can stamp a chain of pegs as the crank turns.
    if(hands.size>1)for(const hand of hands.values()){
      if(hand.mode==='paint')paint(hand,hand.x,hand.y+delta);
      if(hand.mode==='press'&&Math.abs(phase-hand.start)>.5)paint(hand,hand.i,hand.j+phase-hand.start);
    }
  }
  function down(p:Touch) {
    if(p.key.startsWith('toy')){
      const i=Number(p.key.slice(3));
      pals[i].jump(4*i,keys[4*i].c);
      pals[i].drag(p);
      audio.material('wood',.48);
      guide='tap';
      return;
    }
    if(!hands.size&&reducedMotion())phase=Math.round(hub.rotation.x/step);
    const peg=p.key.startsWith('peg')?Number(p.key.slice(3)):-1;
    const i=peg>=0?peg%5:p.key.startsWith('bell')?Number(p.key.slice(4)):clamp(Math.round(p.x/1.18)+2,0,4);
    const j=peg>=0?Math.floor(peg/5):row(Math.round(phase));
    const wind=p.key==='wind';
    hands.set(p.id,{mode:wind?'wind':'press',i,j,remove:!!(score[j]&(1<<i)),
      angle:wind?crank.bearing(p):drumAngle(p),age:0,x:i,y:wind?0:j,start:phase});
    speed=0;
    if(wind){
      winding++;
      guide='roll';
      audio.material('wood',.44);
    }else{
      // Preview on contact. A vertical pull turns the drum without leaving
      // an accidental hole in a child's pattern.
      keys[i].pegs[j].held++;
      strike(i,j);
      lane=(i+1)%5;
      guide='paint';
    }
  }
  function move(p:Touch) {
    if(p.key.startsWith('toy'))return pals[Number(p.key.slice(3))].drag(p);
    const hand=hands.get(p.id);
    if(!hand)return;
    const {i,j}=hand;
    if(hand.mode==='press') {
      if(Math.hypot(p.dx,p.dy)<.306)return;
      if(Math.abs(p.dy)>1.48*Math.abs(p.dx)){
        keys[i].pegs[j].held--;
        hand.mode='roll';
        hand.y=0;
        guide='dance';
      }
    }
    if(hand.mode==='paint'||hand.mode==='press'){
      guide='wind';
      const brush=p.key.startsWith('peg')?(drumAngle(p)-hand.angle)/step:clamp(p.dy/(radius*step),-2,2);
      paint(hand,clamp(i+p.dx/1.18,0,4),j+phase-hand.start+brush);
      return;
    }
    let delta=0;
    if(hand.mode==='wind'&&!Number.isFinite(hand.angle)){
      // A hand starting on the axle can push it across or down.
      delta=(p.dx-p.dy-hand.y)/(step*radius);
      hand.y=p.dx-p.dy;
    }else if(hand.mode==='wind'){
      const a=crank.bearing(p),change=hand.angle-a;
      if(!Number.isFinite(a))return;
      delta=Math.atan2(sin(change),cos(change))/(step*2);
      hand.angle=a;
    }else{
      delta=(hand.y-p.dy)/(step*radius);
      hand.y=p.dy;
    }
    if(Math.abs(delta)<.001)return;
    turn(delta);
    dir=Math.sign(delta);
    speed=clamp(delta/Math.max(.016,p.age-hand.age),-7,7);
    hand.age=p.age;
  }
  function up(p:Touch,cancelled:boolean) {
    if(p.key.startsWith('toy'))return pals[Number(p.key.slice(3))].drag();
    const hand=hands.get(p.id);
    if(!hand)return;
    hands.delete(p.id);
    const {i,j,mode}=hand;
    if(mode==='press'){
      const peg=keys[i].pegs[j];
      peg.held--;
      if(cancelled)return;
      if(hand.remove){score[j]&=~(1<<i); audio.material('metal',.42);}
      else score[j]|=1<<i;
      peg.life=1;
    }
    if(mode==='press'||mode==='paint'){
      try {localStorage.setItem(SAVE,JSON.stringify(score));} catch { /* ephemeral */ }
      if(!hands.size)speed=dir*tempo;
    }else{
      if(mode==='wind')winding--;
      if(!cancelled&&mode==='wind'&&!hand.age&&p.age<.45)speed=dir*5.8;
      else if(cancelled||p.age-hand.age>.125)speed=0;
    }
  }
  const pose=new T.Matrix4(),size=new T.Vector3();
  return {
    receive:kind=>({
      action:'bounce',size:.642,beats:kind==='marble'?5:3,
      to(out,i){keys[i].bell.localToWorld(out.set(0,.59,0));},
      onLand:i=>strike(i,row(Math.round(phase))),
    }),
    down,move,up,
    targets:hits.targets,
    tick(_,dt) {
      const still=reducedMotion();
      if(!hands.size){
        speed=still?dir*tempo:mix(speed,dir*tempo,1-Math.exp(-dt*2.66));
        turn(dt*speed);
      }
      // When a bell strikes, its peg is exactly between the two arrows.
      hub.rotation.x=(still&&!hands.size?dir*Math.floor(dir*phase):phase)*step;
      crank.tick(hub.rotation.x,!still&&winding>0);
      for(const friend of pals)friend.tick(dt,still);
      const camera=world.camera.position;
      const view=camera.z>0?Math.atan2(camera.y-centre,camera.z-root.position.z):.2;
      keys.forEach((k,i)=>{
        k.life=Math.max(0,k.life-2.8*dt);
        k.ringing=Math.max(0,k.ringing-dt);
        const swing=still?0:sin(k.life*TAU)*k.life;
        k.pivot.rotation.z=.147*swing;
        k.pivot.rotation.x=.356*swing;
        k.clapper.rotation.z=-.58*swing;
        k.bell.scale.setScalar(still?1:1+.062*k.life);
        k.shell.material=plastic(k.c,{glow:k.life>.427?.49:0});
        k.spark.visible=!still&&k.life>.34;
        if(k.spark.visible){
          const t=(1-k.life)/.66;
          k.spark.position.y=mix(k.source,5.275,t);
          k.spark.position.z=2.326-1.817*t*t*t;
          k.spark.scale.setScalar(1.077-.6*t*t*t);
        }
        let open=0,raised=0;
        k.pegs.forEach((peg,j)=>{
          const {hit,hole,a}=peg;
          peg.life=still?0:Math.max(0,peg.life-4.976*dt);
          const angle=a-hub.rotation.x;
          // Include the just-visible curve of a peg behind the horizon.
          const facing=cos(angle-view);
          hit.visible=facing>0;
          if(facing<-.501)return;
          k.holes.setMatrixAt(open++,hole);
          const on=!!(score[j]&(1<<i))||peg.held>0,life=peg.life;
          if(!on&&!life)return;
          const bump=on?1-.17*sin(life*TAU)*life:life*life;
          const push=still?0:Math.max(0,(cos(angle)-.986)*31);
          pose.copy(hole).scale(size.set(bump,bump,bump*(1-push)));
          k.plugs.setMatrixAt(raised++,pose);
        });
        k.holes.count=open;
        k.plugs.count=raised;
        k.holes.instanceMatrix.needsUpdate=k.plugs.instanceMatrix.needsUpdate=true;
      });
    },
    hint() {
      const z=root.position.z+radius;
      if(guide==='wind')return crank.hint();
      if(guide==='roll')return [{x:0,y:centre-.776,z},{x:0,y:centre+1.341,z}];
      if(guide==='dance')return pals[0].hint();
      if(guide==='tap')return [{x:(lane-2)*1.18,y:centre,z}];
      return [{x:-2.36,y:centre,z},{x:2.36,y:centre,z}];
    },
    dispose(){wood.map?.dispose();},
  };
}
