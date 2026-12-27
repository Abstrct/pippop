/* The wash kitchen. Each moulded prop is one indexed assembly, even the
 * waffle crossing, the holes of the sponge and the shower's little jets. */
import * as T from 'three';
import { P, blob, geo, part, plastic, starGeo } from '../world/kit';
import { band, block, cast, cord, joint, oval, pi, sheet, sides, tau, turned } from '../world/craft';
import { makeToy } from '../world/toys';

const { sin, cos } = Math;
const blue=0x1559eb, cyan=0x12ccfa, gold=0xffaf00, lemon=0xffd73e, red=0xf71049;
const mint=0x0bd8b0, ink=0x391c40, ice=0xb3edff;
const { cream, white } = P;
export const utensils=['paint','jam','flour','cream','sponge','shower','blade'] as const;
export type Utensil = typeof utensils[number];

function enamel(g:T.Group,x:number,y:number,z:number,w:number) {
  g.add(oval(white,x,y,z,.18*w,.052*w,.015*w,10).rotateZ(.66),
    oval(white,x-.18*w,y-.193*w,z,.044*w,.049*w,.015*w,8));
}

function paint(g:T.Group) {
  const paint=0x7547fd;
  const bucket=joint(g); bucket.rotation.x=.32; bucket.rotation.z=-.14;
  bucket.add(turned(cyan,[[0,-.43],[.32,-.43],[.393,-.38],[.47,.33],[.42,.35],[0,.33]],22),
    band(blue,-.364,.364,.048,24),band(cream,.332,.469,.052,24),
    oval(paint,0,.326,0,.458,.07,.458),
    cord(gold,.039,[[-.457,.203,0],[-.463,.456,-.066],[0,.723,-.126],[.463,.456,-.066],[.457,.203,0]],22),
    block(red,0,.709,-.113,.365,.142,.153,.068));
  for (const s of sides) bucket.add(oval(gold,s*.445,.204,0,.078));
  for(const [x,len,r] of [[-.17,.29,.094],[.09,.507,.086],[.223,.179,.091]]) {
    const z=Math.sqrt(.47*.47-x*x);
    bucket.add(cord(paint,r,[[x,.344,z-.126],[x,.34,z-.021],[x,.227,z],[x,.336-len,z-.021]],10),
      oval(paint,x,.336-len,z-.021,r*1.14),
      oval(0xdca5ff,x-.027,.361-len,z-.021+r*1.09,.016,.046,.009,8));
  }
  bucket.add(oval(white,-.1,.418,.171,.142,.014,.052,12));
}

function jam(g:T.Group) {
  const jar=joint(g);
  jar.rotation.z=.134;
  jar.add(turned(0xea0872,[[0,-.496],[.353,-.496],[.441,-.422],[.444,.16],[.421,.235],[.328,.295],[.31,.421],[0,.421]],26),
    band(0xac2854,-.404,.42,.039),band(cream,.341,.394,.073),band(red,.456,.409,.061),
    part(geo.cyl(.435,.435,.107,24),plastic(red),0,.46),
    oval(cream,0,-.076,.375,.357,.294,.099,20));
  for(let i=0;i<14;i++){
    const a=i*tau/14;
    jar.add(oval(i%2?0xff5c7c:cream,.401*sin(a),.308,.401*cos(a),.114,.112,.082,10).rotateY(a));
  }
  const berry=joint(jar,0,-.077,.459);
  berry.add(oval(red,0,-.017,.02,.165,.178,.061),oval(red,0,.021,.019,.185,.125,.062));
  for(const s of sides) berry.add(oval(0x00b264,s*.061,.132,.059,.097,.046,.028,10).rotateZ(-s*.34));
  for(const [x,y] of [[0,-.092],[.071,.017],[-.071,.017]]) berry.add(oval(lemon,x,y,.081,.015,.026,.013,8));
  jar.add(oval(0xffa1bc,-.346,.13,.278,.038,.098,.016,10).rotateY(-.71));
}

function flour(g:T.Group) {
  const sack=joint(g);
  sack.rotation.z=-.1;
  // A folded paper bag with a rolled cuff and an ear of wheat.
  sack.add(block(0xffeeb8,0,-.096,0,.938,.856,.698,.167),
    block(0xff9022,0,-.384,0,.941,.114,.697,.047),
    block(0xffae16,0,.254,0,1.012,.158,.805,.069),
    oval(0x0b83c8,0,-.078,.338,.256,.246,.042));
  for(const s of sides) {
    sack.add(oval(white,s*.219,.35,0,.22,.131,.285,12));
    for(let i=0;i<3;i++) sack.add(oval(lemon,s*.061,-.128+i*.076,.379,.034,.068,.019,10).rotateZ(s*.74));
  }
  sack.add(oval(white,0,.392,.01,.306,.232,.311),oval(lemon,0,.079,.38,.034,.06,.024,10),
    oval(white,.293,.304,.38,.086,.132,.067,10),oval(white,.337,.178,.411,.04,.047,.038,8));
}

function scoop(g:T.Group) {
  const cone=joint(g,0,.014,0); cone.rotation.z=-.184;
  cone.add(turned(0xff9d38,[[0,-.676],[.052,-.659],[.354,.046],[0,.046]],24),
    band(0xffd067,.035,.344,.038,22));
  for(const s of sides)for(let i=0;i<9;i++){
    const path:[number,number,number][]=[];
    for(let j=0;j<=8;j++){
      const k=j/8, a=i*tau/9+s*2.78*k, r=.075+.261*k;
      path.push([r*sin(a),-.59+k*.602,r*cos(a)]);
    }
    cone.add(cord(0xffc65c,.014,path,10));
  }
  const rose=0xff5992;
  cone.add(oval(rose,0,.189,0,.459,.389,.459,24));
  for(let i=0;i<11;i++)cone.add(oval(rose,.371*sin(i*tau/11),.069,.371*cos(i*tau/11),.112,.111,.112,10));
  cone.add(oval(rose,-.141,-.015,.38,.07,.196,.077),oval(rose,-.141,-.167,.362,.08),
    oval(red,.015,.582,0,.136),oval(0x23b34d,.122,.685,0,.099,.043,.056).rotateZ(.471));
  for(let j=0;j<11;j++){
    const a=j*1.899, b=.25+(j%3)*.273;
    cone.add(oval([cream,cyan,gold][j%3],.464*cos(b)*sin(a),.18+.397*sin(b),.464*cos(b)*cos(a),.066,.021,.027,8)
      .rotateY(a).rotateZ(a));
  }
}

function sponge(g:T.Group) {
  const pad=joint(g);pad.rotation.z=.106;pad.rotation.y=-.17;
  pad.add(block(0x008663,0,-.021,-.205,1.37,.973,.196,.097),
    block(0xffad00,0,0,-.031,1.36,.982,.391,.192),
    block(lemon,0,.024,.053,1.379,.98,.452,.19));
  // Offset pairs of coloured dimples read even on a small screen.
  for(const [x,y,r] of [[-.47,.249,.112],[-.31,.144,.048],[-.386,-.267,.075],[-.527,-.112,.053],
    [-.045,.281,.061],[.281,.279,.083],[.448,.157,.038],[.417,-.194,.121],[.192,-.296,.038]]) {
    pad.add(oval(0xfff3ac,x,y-.017,.276,r,r,.014,12),
      oval(0xee8a00,x,y,.28,r*.95,r*.896,.015,12));
  }
  for(const s of sides)pad.add(oval(ink,s*.163,.002,.282,.053,.072,.033,12),
    oval(white,s*.163-.012,.033,.312,.018,.021,.012,8),oval(0xff8a53,s*.254,-.077,.282,.064,.037,.017,10));
  pad.add(part(geo.smile(),plastic(ink),0,-.068,.285,.09).rotateZ(pi));
  for(const [x,y,z,r] of [[-.4,.511,.01,.142],[-.183,.548,.01,.199],[.032,.507,.035,.108],[-.301,.492,.128,.117]]){
    pad.add(oval(0xe5ffff,x,y,z,r));
  }
}

function shower(g:T.Group) {
  const jet=joint(g,.022,0,0);
  jet.rotation.z=.46;
  jet.add(part(geo.capsule(.14,.687),plastic(cyan),0,-.258,0),
    band(gold,-.545,.147,.033,18),band(blue,.013,.144,.041,18));
  for(let i=0;i<4;i++)jet.add(band(blue,-.222-.071*i,.139,.018,18));
  const head=joint(jet,0,.312,0);
  head.rotation.x=-.29;
  head.add(oval(blue,0,0,0,.508,.477,.228,22),
    part(geo.ring(.401,.058,28),plastic(cyan),0,0,.137),
    oval(ice,0,0,.135,.433,.4,.111,20));
  for(let n=0;n<3;n++){
    for(let i=0;i<=6*n;i++){
      const a=i*tau/(6*n+1), r=.15*n;
      head.add(oval(0x1950b7,r*sin(a),r*cos(a),.251-r*r*.47,.034,.034,.021,8));
    }
  }
}

function blade(g:T.Group) {
  const rod=joint(g);
  rod.rotation.z=-.122;
  rod.add(block(0x264375,0,.541,0,1.513,.197,.117,.05),
    block(mint,0,.39,0,1.446,.248,.248,.113),block(cream,0,.454,.116,1.318,.061,.037,.018),
    oval(0x00ad8b,0,.329,0,.291,.18,.161),
    part(geo.capsule(.153,.681),plastic(red),0,-.235,0),
    band(0xff7592,-.559,.134,.041,18),band(cream,.061,.149,.037,18),
    oval(gold,0,.364,.114,.128,.119,.078));
  for(let i=0;i<3;i++)rod.add(band(0xff6981,-.22-i*.092,.144,.025,16));
}

const models={paint,jam,flour,cream:scoop,sponge,shower,blade};
export function workshop(root:T.Group) {
  const bear=makeToy(1,{poseable:true});
  root.add(bear.root);
  bear.root.position.set(0,.181,-1.437);
  bear.root.scale.setScalar(3.32);
  bear.root.name='mess-bear';
  // Biscuit-coloured pipe, candy lacquer and little ceramic splash tiles.
  const unit=cast('mess-unit',g=>{
    g.add(block(0x038bc1,0,.216,-.927,7.94,.41,2.27,.204),
      block(cyan,0,.32,-.896,7.96,.232,2.355,.116),
      block(cream,0,.337,.261,7.73,.135,.152,.061));
    const hood=joint(g,0,0,-2.661);
    const r=2.78;
    hood.add(block(0x2d9dfb,0,1.772,0,5.61,3,.413,.194),
      part(geo.cyl(r,r,.432,64),plastic(0x2d9dfb),0,3.017,0).rotateX(pi*.5));
    // A cool blue tile wall behind the spray. Trim each row into the curve
    // of the hood. Two triangles per tile keep the grout cheap.
    const colours=[0x1485e3,0x148ded,0x1177df,0x1988ee];
    for(let j=0;j<9;j++)for(let i=-4;i<4;i++){
      const x=i*.681, y=.345+j*.628;
      const edge=Math.max(Math.abs(x),Math.abs(x+.681));
      const high=3+Math.sqrt(r*r-edge*edge);
      if(high<=y+.043)continue;
      hood.add(sheet(colours[(i+4+3*j)%4],1,1,(u,v)=>[x+.009+.658*u,y+.008+Math.min(.604,high-y)*v,.229]));
    }
    const path:[number,number,number][]=[[-r,.327,.26],[-r,1.687,.26]];
    for(let i=0;i<=22;i++){
      const a=(i/22-.5)*pi;
      path.push([r*sin(a),3+r*cos(a),.26]);
    }
    path.push([r,1.687,.26],[r,.327,.26]);
    hood.add(cord(gold,.22,path,64),
      cord(cream,.058,path.map(([x,y,z])=>[x*.94,y*.97,z+.066]),54));
    for(let i=-3;i<=3;i++) {
      const a=.388*i;
      hood.add(oval(white,2.766*sin(a),3+2.766*cos(a),.471,.062,.062,.047,10));
    }
    // Arc-mounted sprayer.
    const rain=joint(hood,0,5.847,.81);
    rain.rotation.x=-.246;
    rain.add(oval(0x067cfb,0,.192,.244,.731,.316,.521),
      oval(cyan,0,.091,.24,.844,.192,.557),
      oval(cream,0,.017,.261,.846,.09,.58),
      part(starGeo(),plastic(gold),0,.273,.756,.431,.429,.268));
    for(let i=-3;i<=3;i++)rain.add(oval(0x1751ad,i*.173,-.066,.597-.157*(i/3)**2,.046,.093,.054,8));
    const rim=joint(g,0,.182,.14);
    rim.add(block(mint,0,0,0,5.39,.346,1.394,.172),block(cream,0,.195,.117,5.43,.142,1.224,.069),
      block(0x008baa,0,.009,.694,4.837,.077,.041,.019));
    for(const s of sides) {
      for(let j=0;j<8;j++) {
        const a=j*.934;
        const size=j<4?.241:.113;
        rim.add(oval(j%3?0xf3ffff:ice,s*(2.428-.256*j),.268+.041*cos(3*a),.318+.117*sin(a),size*1.264,size*(1+.374*sin(a)),size,12));
      }
      rim.add(oval(ice,s*2.314,.517,.176,.236),oval(white,s*1.944,.51,.379,.225),
        oval(white,s*2.156,.628,.367,.17),oval(ice,s*1.725,.363,.423,.136));
    }
  });
  unit.castShadow=false;
  root.add(unit);
  const wet=cast('mess-foam',g=>{
    for(const s of sides) {
      g.add(oval(ice,s*.243,-.091,.305,.075),
        oval(white,s*.236,-.13,.331,.051),oval(white,s*.192,-.103,.365,.044),
        oval(0xfbfff8,s*.279,-.113,.302,.032),
        oval(white,s*.297,.224,.216,.063),oval(ice,s*.26,.26,.192,.049));
    }
  },'rubber');
  wet.visible=wet.castShadow=false;
  bear.bear!.head.add(wet);
  const shade=blob(3.79);
  shade.position.set(0,.015,-.027);shade.scale.y=3.46;root.add(shade);
  const seat=blob(1.812);
  seat.position.set(0,.449,-.713);seat.scale.y=1.924;root.add(seat);
  for(const s of sides) {
    const shadow=blob(.767);
    shadow.position.set(s*.732,.451,-.49);shadow.scale.y=1.174;root.add(shadow);
  }

  const touch=new T.MeshBasicMaterial({visible:false});
  const front=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.335,clearcoat:.423,
    clearcoatRoughness:.212,transparent:true});
  const tools=utensils.map((name,i)=>{
    const wash=i>=4;
    const x=wash?3.289:-3.289,y=wash?4.938-(i-4)*1.948:5.076-i*1.394;
    const slat=cast('mess-rack'+(wash?'clean':'fun'),g=>{
      const r=wash?.825:.613;
      g.add(oval(wash?blue:red,0,0,-.459,r+.18,r+.18,.327,24),
        oval(cream,0,0,-.251,r+.094,r+.094,.196,22),
        oval(wash?0x8efce4:0xffcc82,0,0,-.203,r+.036,r+.036,.19,22));
      enamel(g,-.631*r,.658*r,-.084,r*.827);
    });
    slat.position.set(x,y,0); slat.castShadow=false; root.add(slat);
    const base=joint(root,x,y,.282);
    base.name='mess-'+name;
    const shape=cast('mess-'+name,models[name]);
    shape.material=front;
    shape.castShadow=false;
    shape.renderOrder=8;
    base.add(shape);
    const pad=new T.Mesh(geo.ball(10),touch);
    pad.scale.setScalar(wash?.938:.706);
    // A second pat on the same socket must still work while the prop is
    // in flight. A sibling's moving tool never catches the other hand.
    pad.position.copy(base.position);
    pad.userData.pick=base.name;
    root.add(pad);
    return {name,base,pad,home:base.position.clone()};
  });
  const tap=new T.Mesh(geo.ball(10),touch);
  tap.position.set(0,5.963,-1.36);tap.scale.set(1.088,.481,.751);
  tap.userData.pick='mess-rain';
  root.add(tap);
  return {tools,bear,tap,wet};
}
