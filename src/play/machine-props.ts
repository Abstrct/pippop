/* A tabletop circus. Coordinates are shared with the reversible track in
 * machine.ts so the rim of every attachment meets the same marble. */
import * as T from 'three';
import { band, block, cast, cord, cutout, joint, oval, sides, turned } from '../world/craft';
import { P, geo, part, plastic } from '../world/kit';
import { small } from '../world/small';
import { shade, star } from './land-kit';

const {sin,cos,PI}=Math;
const red=0xf82649, blue=0x1264ce, ice=0x7ae9fb, gold=0xffba16, ink=0x1e346e, vanilla=0xffecb2;
export const lane=-.36;
export const padX=-.59, padY=.69, padHeight=1.387;
export const pivot=2.547, axle=1.46, arm=.916;
export const slope=.512, startX=-3.325, startY=5.046, radius=.451;

// The large fixed parts use a contact shade on the cloth. Keep the
// second render pass for objects with light falling between them.
function fixture(id:string,build:(g:T.Group)=>void){
  const mesh=cast('circus:'+id,build);
  mesh.castShadow=false;
  // Keep full curves on the buttons and replaceable parts, which a child
  // brings close to the lens. The frame and cogs can use the distant cast.
  if(id==='trestle'||id==='pivot'||id.startsWith('cog'))mesh.geometry=small(mesh.geometry);
  return mesh;
}

function bolt(g:T.Group,x:number,y:number,z:number,r:number){
  g.add(oval(ink,x,y,z,r,r,r*.6,12),
    oval(vanilla,x,y,z+r*.4,r*.7,r*.7,r*.46,12),
    oval(0xbd680f,x,y,z+r*.854,r*.417,r*.08,r*.052,8).rotateZ(.785));
}

function gear(parent:T.Group,x:number,y:number,r:number,small:boolean){
  const wheel=joint(parent,x,y,.615);
  const count=small?8:12;
  wheel.add(fixture('cog'+count,g=>{
    const c=small?0xff9146:0x14d1c1;
    g.add(part(geo.cyl(.833,.833,.224,24),plastic(c)).rotateX(PI/2),
      part(geo.ring(.737,.049,24),plastic(small?gold:ice),0,0,.114),
      oval(c,0,0,.161,.34,.34,.11));
    for(let i=0;i<count;i++){
      const a=2*PI*i/count;
      g.add(block(c,-.879*sin(a),.879*cos(a),0,small?.368:.24,.275,.213,.035).rotateZ(a));
      if(i%2)g.add(oval(ink,-.489*sin(a),.489*cos(a),.095,.113,.113,.042,10));
    }
    bolt(g,0,0,.215,.236);
  }));
  wheel.scale.setScalar(r);
  return wheel;
}

export function ramp(parent:T.Group){
  const post=joint(parent,-3.058,0,lane);
  post.add(fixture('trestle',g=>{
    g.add(block(ink,0,.313,-.07,1.979,.405,1.124,.133),
      block(blue,0,.444,-.07,1.979,.206,1.143,.088),
      block(blue,0,2.21,-.224,1.387,3.66,.612,.174),
      block(ink,0,2.404,.072,1.327,3.042,.131,.063));
    for(const d of sides){
      const h=3.579-.366*d;
      g.add(block(0xffab4d,d*.711,h/2+.426,.043,.296,h,.608,.112),
        block(vanilla,d*.711,h/2+.426,.329,.222,h,.067,.026));
    }
    const track=joint(g,startX+3.058,startY);
    track.rotation.z=-slope;
    const y=-radius-.19;
    track.add(block(0xd83447,.882,y,0,2.916,.391,1.052,.132),
      block(0xffb929,.882,y+.101,0,2.924,.253,1.084,.117),
      block(red,-.548,-.138,0,.226,1.084,1.061,.108),
      oval(vanilla,-.544,.356,0,.116,.11,.528));
    for(const d of sides)track.add(block(red,.933,y+.225,d*.478,2.873,.132,.148,.062));
    for(let i=0;i<3;i++){
      const x=.279+i*.475;
      for(const d of sides)track.add(oval(P.white,x,y+.082+d*.056,.543,.112,.036,.023,10).rotateZ(-d*.613));
    }
    for(const x of [-.341,2.11])bolt(track,x,y+.082,.551,.116);
    g.add(block(blue,0,3.477,.362,1.923,.293,.304,.124));
    for(const d of sides)bolt(g,d*.769,3.477,.526,.093);
    g.add(star(0,3.446,.526,.526));
  }));
  const bottom=gear(post,-.116,1.481,.805,false), top=gear(post,.18,2.693,.568,true);
  return (turn:number)=>{
    bottom.rotation.z=turn;
    top.rotation.z=PI/8-turn*1.5;
  };
}

export function marble(parent:T.Group){
  const ball=joint(parent,startX,startY,lane);
  ball.name='candy-marble';
  const spin=joint(ball);
  spin.add(cast('circus:ball',g=>{
    g.add(oval(0xff1145,0,0,0,radius,radius,radius,30));
    const stripe=joint(g);
    stripe.rotation.x=.418;
    stripe.add(band(P.white,0,radius-.005,.044,24));
    for(const d of sides)stripe.add(band(vanilla,d*.091,radius-.012,.019,24));
  }));
  ball.add(oval(P.white,-.175,.216,.354,.101,.067,.024).rotateY(-.42).rotateX(-.508).rotateZ(.4),
    oval(P.white,-.287,.126,.338,.036,.03,.021,8));
  for(const child of ball.children)if(child instanceof T.Mesh)child.castShadow=false;
  return {ball,spin};
}

function drum(g:T.Group){
  g.add(turned(red,[[0,.1],[.759,.1],[.8,.182],[.81,1.259],[0,1.259]],28),
    band(gold,.203,.809,.054),band(gold,1.19,.815,.055));
  for(let i=0;i<14;i++){
    const a=(i+.5)*PI/7;
    const braid=joint(g);
    braid.rotation.y=a;
    braid.add(part(geo.cyl(.03,.03,1.011,7),plastic(P.cream),0,.699,.817).rotateZ(i%2?.344:-.344),
      oval(vanilla,-.166,.255,.817,.056,.059,.055,8));
  }
  g.add(oval(red,0,.707,.791,.428,.428,.119,22),
    part(geo.ring(.393,.04,24),plastic(gold),0,.707,.856),star(0,.723,.931,.564,P.white),
    oval(vanilla,0,1.302,0,.848,.084,.848,24));
}

function spring(g:T.Group){
  const twists=Array.from({length:55},(_,i):[number,number,number]=>{
    const a=i*PI/9;
    return [-.569*sin(a),.121+.019*i,-.569*cos(a)];
  });
  g.add(cord(0x8e42e4,.116,twists,89),
    turned(0xec60ce,[[0,1.076],[.525,1.076],[.61,1.109],[.69,1.249],[0,1.249]],24),
    oval(0xff7aca,0,1.297,0,.844,.09,.838,24));
}

function puffer(g:T.Group){
  g.add(turned(0x00baa2,[[0,.124],[.756,.124],[.704,.343],[.833,.477],[.662,.607],
    [.814,.746],[.587,.948],[.461,.987],[.444,1.136],[.697,1.224],[.69,1.278],[0,1.278]],26),
    band(ice,.491,.809,.035),band(ice,.743,.798,.033),band(P.cream,1.045,.459,.065),
    oval(ink,0,1.262,0,.65,.067,.65),oval(ice,-.21,1.271,.048,.134,.126,.132),
    oval(ice,.137,1.268,-.097,.189,.195,.191));
  for(const d of sides)g.add(oval(P.white,.276*d,.639,.702,.177,.22,.115),
    oval(ink,.259*d,.648,.795,.099,.146,.057),
    oval(P.white,.259*d-.027,.719,.839,.031,.042,.014,8));
  g.add(oval(P.cream,0,.44,.817,.082,.108,.046),oval(ink,0,.44,.849,.048,.065,.029));
}

export function attachment(parent:T.Group,i:number){
  const socket=joint(parent);
  socket.name=['drum','spring','puffer'][i];
  socket.add(fixture('pad'+i,g=>{
    const trim=[0xff9f0b,0xff9b18,0x2f98ed][i];
    g.add(turned(trim,[[0,0],[.811,0],[.874,.051],[.872,.119],[.8,.186],[0,.186]],28),
      band(trim,1.269,.831,.108),band(P.cream,.054,.836,.031));
    [drum,spring,puffer][i](g);
  }));
  return socket;
}

export function catapult(parent:T.Group){
  const fulcrum=joint(parent,pivot,axle,lane);
  fulcrum.add(fixture('pivot',g=>{
    for(const d of sides){
      g.add(block(0xffac29,d*.467,-.561,0,.434,1.663,.818,.135).rotateZ(d*.591),
        block(vanilla,d*.467,-.561,.414,.231,1.519,.036,.016).rotateZ(d*.591));
    }
    g.add(block(ink,0,-1.174,0,2.546,.338,1.147,.126),
      block(blue,0,-1.093,.025,2.472,.22,1.178,.108));
    const hub=joint(g,0,0,.573);hub.rotation.x=PI/2;
    hub.add(turned(ink,[[0,0],[.412,0],[.413,.153],[.356,.247],[0,.247]],26),band(ice,.182,.389,.045));
    bolt(g,0,0,.81,.249);
  }));
  const seesaw=joint(fulcrum);
  seesaw.name='seesaw';
  seesaw.add(cast('circus:arm',g=>{
    g.add(block(0x165bc4,0,0,0,3.05,.281,1.054,.12),
      block(0x21b3ee,0,.058,.008,3.091,.216,1.078,.098),
      block(ice,0,.051,.548,2.828,.054,.035));
    for(const d of sides){
      const seat=joint(g,arm*d,.139);
      seat.add(turned(red,[[0,0],[.433,0],[.562,.041],[.605,.151],[.597,.221],[.524,.234],[.457,.155],[0,.155]],28),
        band(gold,.199,.561,.061),band(P.white,.067,.549,.029));
    }
  }));
  return seesaw;
}

/** A crash helmet with the flying goggles pushed up off Duck's eyes.
 * Attach to the breathing body so the strap follows every quack. */
export function helmet(body:T.Group){
  const hat=joint(body,0,.819,.127);
  hat.add(fixture('pilot',g=>{
    g.add(turned(red,[[0,0],[.292,0],[.306,.04],[.276,.107],[.237,.155],
      [.162,.211],[.091,.238],[0,.246]],26),band(P.cream,.013,.299,.024,24),
      band(ink,.063,.291,.025,24),oval(gold,0,.085,.285,.082,.031,.035,10));
    for(const d of sides){
      const strap=joint(g,d*.284,-.061,.007);
      strap.rotation.z=-d*PI/2;
      strap.add(turned(red,[[0,0],[.106,0],[.114,.032],[.099,.064],[0,.064]],16),
        oval(gold,0,.065,0,.077,.022,.077,12));
      const lens=joint(g,d*.119,.083,.274);
      lens.rotation.set(-.271,d*.333,0);
      lens.add(oval(gold,0,0,0,.117,.099,.053),
        oval(ink,0,0,.031,.096,.081,.051),
        oval(0x1881c5,0,.013,.046,.085,.062,.045),
        oval(P.white,-.031,.037,.081,.039,.017,.015,9).rotateZ(.429));
    }
  }));
}

function control(parent:T.Group,d:number){
  const root=joint(parent,2.883*d,.688,2.192);
  root.rotation.x=-.47;
  root.rotation.y=-d*.22;
  root.add(fixture('switch',g=>{
    g.add(oval(ink,0,0,-.217,.821,.821,.359,20),
      part(geo.ring(.701,.089,28),plastic(gold),0,0,.015),
      part(geo.ring(.623,.053,28),plastic(P.white),0,0,.065));
  }));
  const cap=joint(root);
  cap.name=d<0?'rewind':'replay';
  cap.add(fixture('button'+d,g=>{
    g.add(oval(d<0?0x237cf7:0x00bb76,0,0,.084,.638,.638,.265,26));
    const arr=(x:number,w:number)=> {
      const shape=cutout(P.white,[[x-d*w,-w*1.36],[x+d*w,0],[x-d*w,w*1.36]],.086,.028);
      shape.position.z=.362;g.add(shape);
    };
    if(d<0){arr(-.155,.134);arr(.161,.134);}else arr(.066,.216);
  }));
  return cap;
}

export function platform(parent:T.Group){
  const floor=shade(parent,1.26,0,.016,lane);
  floor.scale.set(10.1,4.744,1);
  for(const side of sides){
    shade(parent,1.54,side*2.734,.015,2.123).scale.set(3.524,2.892,1);
    shade(parent,1.37,side*.931,.016,2.49).scale.set(3.154,3.164,1);
  }
  parent.add(fixture('floor',g=>{
    g.add(block(ink,0,.145,lane,8.294,.285,1.7,.142),
      block(0x1784cf,0,.194,lane,8.238,.196,1.741,.094),
      block(ice,0,.205,lane+.869,8.049,.066,.037),
      block(blue,padX,.426,lane,1.939,.449,1.546,.199),
      block(ice,padX,.599,lane,2.003,.184,1.591,.082));
    for(const d of sides){
      const holder=joint(g,d*.922,0,2.498);
      holder.add(turned(0x0a69bd,[[0,0],[.85,0],[.884,.073],[.828,.205],[0,.216]],26),
        band(ice,.219,.817,.078,24),oval(ink,0,.23,0,.729,.037,.722,22));
    }
  }));
  return [control(parent,-1),control(parent,1)];
}
