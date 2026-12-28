/* A tabletop proscenium. The folded cloth gathers at the tiebacks as the
 * two panels open. Cut-paper scenery sits a step behind the puppet rods. */
import { bellColours } from './pegs';
import * as T from 'three';
import { P, geo, part, plastic, reducedMotion, sharedGeometry, sharedMaterial, starGeo } from '../world/kit';
import { block, cast, cutout, joint, oval, pi, sheet, tau } from '../world/craft';
import { group } from './land-kit';
import { printMap } from './network-finish';
import { stagePicture } from './paper';

const gold = 0xffba28, pine = 0x008898, ruby = 0xbb0638;
const {sin,cos} = Math;

function print(theme:number) {
  const colours=[
    ['#24136d','#5837c3','#fa8ad7','#7434bb','#432397'],
    ['#0574bc','#48c4f1','#fff9dd','#1aaceb','#0265cc'],
    ['#296ce0','#52c2fd','#fff5db','#73c77e','#31976d'],
    ['#672172','#d3547c','#ffcc7b','#ce548f','#8e3a86'],
  ][theme];
  const map=printMap(768,512,g=>{
    const sky=g.createLinearGradient(0,0,0,502);
    for (let i=0;i<3;i++) sky.addColorStop(i*.5,colours[i]);
    g.fillStyle=sky; g.fillRect(0,0,768,512);
    const dot=(x:number,y:number,r:number)=>{
      g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
    };
    if (theme===0 || theme===3) {
      let seed=251;
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
      for(let i=0;i<95;i++){
        const x=28+random()*704,y=26+random()*353;
        if(Math.hypot(x-522,y-143)<59)continue;
        g.fillStyle=i%3?'#fffed1':'#fff8e886';
        if(i%5) dot(x,y,1.9);
        else{
          g.beginPath();
          for(let j=0;j<8;j++){
            const r=j%2?2.6:8;
            g.lineTo(x+cos(j*pi/4)*r,y+sin(j*pi/4)*r*1.36);
          }
          g.fill();
        }
      }
    }
    g.save();g.translate(theme===1?219:522,143);
    g.fillStyle='#ffe785';
    if(!theme){
      g.beginPath();g.arc(0,0,41,-.1,4.74);
      g.bezierCurveTo(-23,-8,10,12,41,-4);
      g.fill();
    } else {
      dot(0,0,43);
      for(let i=0;i<12;i++){
        g.rotate(pi/6);g.fillRect(-2.3,-62,4.6,12);
      }
    }
    g.restore();
    for (const [x,y,r] of [[123,232,39],[318,124,22],[641,190,34]]) {
      g.fillStyle=theme%3?'#fffee9':'#ffd8f1';
      g.globalAlpha=.67;
      g.beginPath();
      g.arc(x-1.15*r,y,r*.76,pi,pi*1.5);
      g.bezierCurveTo(x-r,y-2*r,x+r,y-1.6*r,x+.93*r,y-.58*r);
      g.bezierCurveTo(x+1.7*r,y-.85*r,x+2*r,y,x+1.81*r,y+.065*r);
      g.fill();
    }
    g.globalAlpha=1;
    for(let i=0;i<2;i++){
      g.fillStyle=colours[3+i];
      g.beginPath();g.moveTo(0,512);
      for(let x=0;x<=768;x+=4)g.lineTo(x,346+51*i+sin(x*.021+i*2)*21+sin(x*.012)*27);
      g.lineTo(768,512);g.fill();
    }
  });
  return new T.MeshBasicMaterial({map});
}

function drape(parent:T.Group,side:number) {
  const curtain=group(parent,side*4.045,0,1.021,'curtain');
  // Mirror one set of moulds for the matching folds, fringe and tassels.
  curtain.scale.x=-side;
  const silk=sharedMaterial('stage:red',()=>new T.MeshPhysicalMaterial({
    color:0xc50a39,roughness:.94,sheen:.76,sheenColor:0xff8895,side:T.DoubleSide,
  }));
  function fold(u:number,v:number):[number,number,number] {
    const flute=sin(u*tau*5+.39*v);
    const width=1.19-.53*Math.sin(3.68*v);
    return [u*width,1.257+v*3.937+.059*(1-v)*(1+flute),.14*flute+.116*u*u];
  }
  const geometry=sharedGeometry('stage:curtain',()=>{
    const shape=sheet(ruby,64,18,fold).geometry;
    const spread=sheet(ruby,64,18,(u,v)=>{
      const [,y,z]=fold(u,v);
      return [u*4.067,y,z*.856];
    }).geometry;
    shape.morphAttributes.position=[spread.getAttribute('position') as T.BufferAttribute];
    shape.morphAttributes.normal=[spread.getAttribute('normal') as T.BufferAttribute];
    return shape;
  });
  const cloth=part(geometry,silk);
  cloth.castShadow=false;
  curtain.add(cloth);
  const tieback=joint(curtain,.337,3.018,.028);
  tieback.add(cast('stage:tieback',g=>{
    g.add(oval(gold,0,0,.082,.51,.107,.339),
      oval(0xffdf69,0,.052,.11,.499,.076,.334),
      oval(gold,.242,-.077,.318,.126,.117,.105));
    for(const d of [-1,1]){
      const tassel=joint(g,.229,-.12,.297);
      tassel.rotation.z=d*.29;
      tassel.add(part(geo.cyl(.039,.039,.267,10),plastic(0xffda49),0,-.152,0),
        part(geo.cyl(.067,.153,.348,16),plastic(gold),0,-.419,0),
        oval(P.cream,0,-.268,0,.079,.092,.084,12));
    }
  },'brass'));
  const fringe = cast('stage:fringe',g=>{
    for(let i=0;i<=32;i++){
      const [x,y,z]=fold(i/32,0);
      g.add(oval(gold,x,y+.06,z,.034,.043,.077,8));
    }
  });
  fringe.castShadow=false;
  curtain.add(fringe);
  return {curtain,tieback,cloth,fringe};
}

function cabinet(root:T.Group) {
  root.add(cast('stage:case',g=>{
    g.add(block(0x3e245b,0,2.834,-1.329,8.399,5.63,.347,.129),
      block(0xf4a038,0,.237,0,8.437,.374,2.754,.149),
      block(0x8a3447,0,1.007,-.424,8.338,.306,1.938,.094),
      block(pine,0,.718,1.083,8.292,1.14,.479,.185),
      block(gold,0,1.218,1.051,8.422,.164,.717,.071),
      block(0x14c1b9,0,.294,1.338,8.088,.083,.063,.031));
    for(const side of [-1,1]){
      g.add(block(pine,side*4.001,3.013,0,.396,4.821,2.474,.111),
        block(0xffc532,side*4.107,3.092,1.24,.166,4.599,.181,.078));
      for(let j=0;j<4;j++) {
        const x=side*(1.197+j*.79);
        g.add(part(starGeo(),plastic(j===0||j===3?P.sun:P.cream),x,.717,1.34,j===0||j===3?.41:.282));
      }
      for(let j=0;j<3;j++) g.add(oval(P.cream,side*(1.589+j*.79),.73,1.327,.05,.051,.023,8));
      g.add(oval(gold,4.06*side,5.708,1.062,.19));
    }
  }));
  const top=group(root,0,5.349,1.184,'curtain');
  top.add(cast('stage:pediment',g=>{
    g.add(block(0xd11137,0,0,0,8.394,.584,.681,.188),
      block(gold,0,.266,0,8.499,.153,.699,.071),
      block(0xf04447,0,.361,-.013,8.382,.114,.625,.056));
    for(let i=-4;i<=4;i++){
      const x=i*.911;
      g.add(oval(gold,x,-.192,.028,.478,.311,.303),
        oval(0xd30c37,x,-.154,.056,.481,.299,.31));
    }
    for(const d of [-1,1]){
      const wing=joint(g);
      // Mirrored profiles keep outward-facing normals in the merged mesh.
      for(let i=0;i<3;i++){
        wing.add(oval(0xf5a017,d*(1.051+i*.532),.393,-.072,1.26-i*.367,.54-i*.152,.116),
          oval(pine,d*(1.01+i*.531),.373,-.041,1.223-i*.363,.491-i*.161,.122));
      }
      for(let j=0;j<3;j++)
        g.add(oval(P.cream,d*(.91+j*.341),.672-j*j*.031,.122,.066-j*.009));
      for(let j=0;j<6;j++)g.add(oval(P.cream,d*(1.023+j*.512),-.019,.339,.072,.074,.039,10));
    }
    g.add(oval(gold,0,.253,.177,.787,.743,.231),
      oval(0x135692,0,.249,.303,.681,.67,.178),
      part(starGeo(),plastic(P.sun),0,.268,.536,.985));
  }));
  return top;
}

// Lower the child's painting from behind the valance. Reveal the paper
// bottom edge first, keeping the scale of the drawing fixed on the roll.
function backdrop(root:T.Group, drawing:HTMLCanvasElement) {
  const map=new T.CanvasTexture(drawing);
  map.colorSpace=T.SRGBColorSpace;
  // A little bleed behind the curtains keeps the top of a rainbow in view.
  map.offset.set(-.04,-.074);
  map.repeat.x=1.08;
  const fabric=new T.PlaneGeometry(7.75,4.46,18,4);
  // A little shade cast by the folds at each edge, deepening at the
  // footlights. Leave enough headroom for the spotlights over pale skies.
  const tint=[];
  for(let j=0;j<=4;j++)for(let i=0;i<=18;i++) {
    const falloff=1-.46*((i-9)/9)**4, y=1-j/4;
    tint.push((.17+.52*y)*falloff,(.161+.509*y)*falloff,(.293+.487*y)*falloff);
  }
  fabric.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  const paper=part(fabric,new T.MeshBasicMaterial({map,vertexColors:true}),0,0,-1.122);
  const rail=cast('stage:roller',g=>{
    g.add(part(geo.cyl(.089,.089,7.66,24),plastic(gold)).rotateZ(pi/2));
    for(const side of [-1,1]) {
      g.add(oval(pine,side*3.42,0,0,.13,.143,.143),
        oval(P.cream,side*3.226,0,0,.067,.106,.106));
    }
  });
  rail.position.z=-1.011;
  rail.castShadow=paper.castShadow=paper.receiveShadow=false;
  root.add(paper,rail);
  let shown=-1;
  return {
    tick(t:number, first:boolean) {
      const k=first ? reducedMotion()?1:T.MathUtils.smootherstep(t,.24,1.17) : 0;
      if(k===shown)return;
      shown=k;
      paper.visible=k>0;
      rail.visible=k>0 && k<1;
      paper.scale.y=k;
      map.repeat.y=k*1.2;
      paper.position.y=5.26-k*2.23;
      rail.position.y=5.26-k*4.46;
    },
    dispose(){map.dispose();},
  };
}

// A tiny winged paint puff in the last dab's colour flies out from behind
// the paper for the opening number. No stroke data leaves the easel.
function encore(root:T.Group, colour:number) {
  const puff=joint(root);
  puff.name='paint-puff';
  puff.visible=false;
  const face=cast('stage:puff:'+colour,g=>{
    const icing=new T.Color(colour).lerp(new T.Color(P.cream),.29).getHex();
    for(let i=0;i<10;i++) {
      const a=i*tau/10;
      g.add(oval(i%2?colour:icing,.44*cos(a),.38*sin(a),-.05,.17,.171,.15,8));
    }
    g.add(oval(colour,0,0,0,.493,.445,.311),
      oval(P.ink,0,-.146,.301,.099,.083,.024,10),
      oval(0xff6788,0,-.18,.326,.06,.032,.012,8));
    for(const d of [-1,1]) {
      const x=d*.179;
      g.add(oval(icing,.103*d,.493,-.04,.082,.198,.083,10).rotateZ(-d*.41),
        oval(P.white,x,.078,.273,.135,.155,.086,10),
        oval(P.ink,x,.052,.342,.095,.112,.05,10),
        oval(P.white,x-.033,.093,.388,.031,.034,.017,8),
        oval(P.pink,d*.312,-.101,.237,.082,.05,.037,8));
    }
  });
  face.castShadow=false;
  puff.add(face);
  const wings=[-1,1].map(d=>{
    const wing=cast('stage:wing',g=>{
      g.add(oval(P.cream,.127,0,0,.218,.104,.099,10),oval(P.cream,.111,-.105,0,.169,.088,.082,10));
    });
    wing.castShadow=false;
    wing.position.set(.411*d,-.034,.105);
    wing.scale.x=d;
    puff.add(wing);
    return wing;
  });
  let start=0;
  return (t:number,playing:number)=>{
    if(!playing){puff.visible=false;return;}
    if(!puff.visible)start=t;
    puff.visible=true;
    const still=reducedMotion(), age=still?0:t-start;
    const k=still?1:T.MathUtils.smootherstep(Math.min(age,playing),0,.266);
    const x=still?0:1.044*sin(age*3.31);
    puff.position.set(x,4.18+.147*sin(age*8),-.617);
    puff.rotation.z=-.14*x;
    puff.scale.setScalar(.666*k);
    for(const wing of wings)wing.rotation.z=wing.scale.x*(.32+.482*sin(age*21));
  };
}

export function theatre(root:T.Group) {
  const top=cabinet(root);
  const screen = part(sharedGeometry('stage:flat',()=>new T.PlaneGeometry(8.019,4.84)),
    sharedMaterial('stage:sky:0',()=>print(0)),0,3.009,-1.133);
  screen.castShadow=screen.receiveShadow=false;
  root.add(screen);
  let painting:ReturnType<typeof backdrop>|undefined, puff:ReturnType<typeof encore>|undefined;
  const stop=stagePicture((drawing,colour)=>{
    painting=backdrop(root,drawing);
    if(colour!==undefined)puff=encore(root,colour);
  });
  const panels=[drape(root,-1),drape(root,1)];
  const play=group(root,0,.71,1.408,'play');
  play.add(cast('stage:go',g=>{
    g.add(oval(0xffb319,0,.01,-.094,.744,.666,.154),
      oval(P.cream,0,.011,.036,.639,.574,.133),
      oval(P.red,0,.012,.12,.56,.51,.135));
    const mark=cutout(P.white,[[-.142,-.242],[.236,0],[-.142,.242]],.082,.029);
    mark.position.z=.268; g.add(mark);
  }));
  const lights=Array.from({length:16},(_,i)=>{
    const bulb=oval(P.white,(i-7.5)*.494,1.336,1.222,.092,.093,.094,12);
    bulb.name='footlight';
    bulb.castShadow=false;
    root.add(bulb);
    return bulb;
  });
  const lamps=bellColours.map(c=>plastic(c,{glow:.48}));
  const hot=plastic(0xffbb25,{glow:1.2}), cold=plastic(0xfff3cc);
  // Soft pools of light on the painted flat. These are stage decorations,
  // so the puppets don't need three extra lights or shadow maps.
  const glow=sharedMaterial('stage:beam',()=>{
    const map=printMap(96,96,x=>{
      const fill=x.createRadialGradient(48,48,0,48,48,48);
      fill.addColorStop(0,'#fff9b9cc');
      fill.addColorStop(.76,'#fff9b94a');
      fill.addColorStop(1,'#fff9b900');
      x.fillStyle=fill;x.fillRect(0,0,96,96);
    });
    return new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.384});
  });
  // Soft cones cast on the flat. The lamp stays attached to the valance
  // as the child sweeps the pool around with the puppet. No extra passes.
  const beam=sharedMaterial('stage:lamp',()=>{
    const map=printMap(96,128,x=>{
      for(let y=0;y<128;y++) {
        const t=y/128, r=9+39*t;
        const g=x.createLinearGradient(48-r,0,48+r,0);
        g.addColorStop(0,'#fff4ca00');g.addColorStop(.21,'#fff4caad');
        g.addColorStop(.5,'#fff4caee');g.addColorStop(.79,'#fff4caad');g.addColorStop(1,'#fff4ca00');
        x.globalAlpha=(1-t)**.72;
        x.fillStyle=g; x.fillRect(0,y,96,1);
      }
    });
    return new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.207});
  });
  const spots=Array.from({length:3},(_,i)=>{
    const light=part(sharedGeometry('stage:pool',()=>new T.PlaneGeometry(3.28,3.28)),glow);
    light.castShadow=light.receiveShadow=false;root.add(light);
    const cone=part(sharedGeometry('stage:cone',()=>new T.PlaneGeometry(3.29,4.41).translate(0,-2.205,0)),
      beam,(i-1)*2.53,5.23,-1.104);
    cone.castShadow=cone.receiveShadow=false;root.add(cone);
    return {light,cone};
  });
  return {play,top,
    targets:[play,top,...panels.map(p=>p.curtain)],
    paint(theme:number){
      screen.material=sharedMaterial('stage:sky:'+theme,()=>print(theme));
    },
    spot(i:number,v:T.Vector3,on:boolean) {
      const {light,cone}=spots[i];
      light.visible=cone.visible=on;
      light.position.set(v.x,Math.min(3.854,v.y+.883),-1.112);
      const dx=v.x-cone.position.x, dy=cone.position.y-light.position.y;
      cone.rotation.z=Math.atan2(dx,dy);
      cone.scale.y=Math.max(1,Math.hypot(dx,dy)/3.14);
    },
    dispose(){stop();painting?.dispose();},
    tick(t:number,closed:number,playing:number,cue:number,first:boolean,mask:number) {
      painting?.tick(t,first);
      puff?.(t,first?playing:0);
      for(const {curtain,cloth,tieback,fringe} of panels) {
        cloth.morphTargetInfluences![0]=closed;
        fringe.scale.x=1+2.4176*closed;
        // Open the pleats to span the proscenium and let go of the ties.
        tieback.visible=closed<.102;
        tieback.scale.x=1+closed;
        tieback.rotation.z=reducedMotion()?0:curtain.scale.x*.058*sin(t*3.1);
      }
      play.position.z=1.408-.171*Math.min(1,playing*5);
      play.scale.setScalar(reducedMotion()?1:1+.155*cue*Math.sin(cue*pi*2)**2);
      lights.forEach((light,i)=>{
        const active=playing>0 ? (i+Math.floor(t*7))%4<2 : cue>0 && Math.abs(Math.abs(i-7.5)-cue*8)<1.5;
        const lane=Math.floor(i*5/16);
        light.material=mask>=0 ? (mask&(1<<lane) ? lamps[lane]:cold) : active ? hot:cold;
      });
    },
  };
}
