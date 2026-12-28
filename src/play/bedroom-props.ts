import * as T from 'three';
import { geo, heartGeo, part, plastic, starGeo } from '../world/kit';
import { block, cast, cord, joint, oval, sides, tau } from '../world/craft';
import { group, handle, shade, star } from './land-kit';
import { detail, printMap } from './network-finish';
import { finishedWings, recall } from './memory';
import { wallPicture } from './paper';

const {sin,PI}=Math;
const ivory=0xfff6cf, navy=0x342157, cherry=0xf02952, yellow=0xffb619;

// Bear's first drawing hangs here until the child adds their own.
function portrait() {
  return printMap(480,276,x=>{
    x.fillStyle='#8de6ff';x.fillRect(0,0,480,276);
    function dot(cx:number,cy:number,w:number,h:number,c:string){
      x.fillStyle=c;x.beginPath();x.ellipse(cx,cy,w,h,0,0,tau);x.fill();
    }
    x.lineCap='round';
    for(const [i,c] of ['#ff4141','#ffe634','#09ca9a','#675cd9'].entries()){
      x.strokeStyle=c;
      x.beginPath();x.lineWidth=16;x.arc(257,221,179-i*15,PI,tau);x.stroke();
    }
    for(const d of sides) {
      const cx=254+d*161;
      dot(cx,174,52,30,'white');dot(cx-32,187,45,26,'white');dot(cx+33,187,42,23,'white');
    }
    dot(46,51,31,31,'#fff873');
    dot(250,273,410,70,'#84d44f');
    const fur='#a65527', ink='#492443';
    for(const s of sides){
      dot(163+s*51,124,25,25,fur);
      dot(163+s*51,124,15,15,'#ffac87');
    }
    dot(163,266,74,61,fur);dot(163,176,82,70,fur);
    dot(163,198,41,28,'#fff1b9');
    x.strokeStyle=ink;x.lineWidth=5;
    x.beginPath();x.arc(163,188,20,.22,PI-.22);x.stroke();
    dot(163,185,14,11,ink);
    dot(307,264,51,53,'#ffdb19');dot(314,202,54,52,'#ffdf22');
    dot(316,216,32,14,'#ff7b22');
    for(const s of sides){
      dot(163+s*29,159,9,12,ink);dot(163+s*50,189,12,7,'#ff8c7e');
      dot(314+s*18,190,7,9,ink);
    }
    x.fillStyle='#ff1961';x.beginPath();
    x.moveTo(275,125);x.bezierCurveTo(182,68,244,43,275,78);
    x.bezierCurveTo(302,41,363,76,275,125);x.fill();
  });
}

export function painting(root:T.Group) {
  const frame=group(root,2.456,3.829,-1.537,'picture');
  frame.name='bedroom-picture';
  const string=joint(root,2.456,3.829,-1.716);
  detail(string,'bedroom:wire',b=>{
    b.add(cord(0xa14b35,.032,[[-1.035,.756,0],[.045,1.432,0],[1.035,.82,0]],15),
      oval(yellow,.045,1.378,.035,.143,.143,.119),
      oval(cherry,.045,1.378,.11,.103,.103,.049));
  });
  detail(frame,'bedroom:frame',g=>{
    g.add(block(0xff9659,0,0,-.057,2.974,1.952,.25,.108),
      block(0xeb2745,0,0,-.018,2.938,1.928,.218,.103),
      block(yellow,0,0,.017,2.769,1.736,.179,.086),
      block(ivory,0,0,.057,2.641,1.609,.131,.061));
    for(const d of sides)for(const e of sides)g.add(oval(ivory,d*1.36,e*.839,.084,.041,.041,.021,8));
  });
  handle(frame,0,0,.042,1.746,1.167,.238);
  let texture=portrait();
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  const paper=new T.Mesh(new T.PlaneGeometry(2.48,1.426),material);
  paper.position.z=.13;
  frame.add(paper);
  const unpin=wallPicture(canvas=>{
    texture.dispose();
    texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    material.map=texture;
    paper.name='bedroom-drawing';
  });
  return {
    frame,
    tick(u:number,wiggle:number,dusk:number){
      material.color.setScalar(1-.429*dusk*(1-u));
      string.visible=u<.12;
      frame.position.set(2.456*(1-u),3.829-1.224*u+sin(u*PI)*1.715,-1.537+4.003*u);
      frame.rotation.set(-.205*u,0,(.057+wiggle*.135)*(1-u));
      frame.scale.setScalar(1+1.214*u*u);
    },
    dispose(){unpin();texture.dispose();},
  };
}

export function bed(root:T.Group) {
  const bed=group(root,0,.269,.042,'bear');
  const base=detail(bed,'bedroom:sleigh',g=>{
    g.add(block(0x433194,0,.36,-.125,3.852,.456,2.452,.188),
      block(0x7756cb,0,.808,-1.136,3.834,1.17,.213,.102),
      block(yellow,0,.345,-.107,3.938,.096,2.474,.046));
    for(const d of sides){
      for(const z of [-.919,.892])g.add(oval(0x433194,1.58*d,.14,z,.184,.147,.181));
      g.add(block(0x533198,1.803*d,.914,-1.032,.278,1.667,.294,.119),
        oval(yellow,1.803*d,1.822,-1.032,.194));
    }
  });
  base.castShadow=true;
  const pillow=cast('bedroom:pillow',g=>{
    g.add(block(0xffbfa5,0,.655,-.052,3.744,.44,2.379,.198),
      oval(ivory,0,1.42,-.89,1.338,.853,.421));
    for(const d of sides) {
      g.add(oval(ivory,1.064*d,1.362,-.724,.718,.727,.447),
        oval(ivory,1.439*d,1.201,-.464,.371,.532,.455));
    }
  },'plush');
  pillow.castShadow=false;
  bed.add(pillow);
  shade(root,2.59,0,.274,.128).scale.y=3.59;
  const flap=group(bed,0,.564,1.195,'cover');
  flap.name='bedroom-cover';
  // The blanket is made of little stuffed cells and one corded binding.
  // Pulling the entire piece up lets it keep the shape of each stitch.
  const quilt=cast('bedroom:throw',g=>{
    g.add(block(0x532e98,0,-.023,0,3.762,.648,.209,.095));
    for(let i=0;i<8;i++)for(let j=0;j<2;j++) {
      const x=(i-3.5)*.461,y=j*.321-.164;
      g.add(block((i+j)%2?0x7950e3:0x9d71fb,x,y,.068,.471,.339,.164,.072));
    }
    g.add(block(ivory,0,.32,.117,3.803,.137,.278,.062));
  },'rubber');
  quilt.castShadow=false;
  flap.add(quilt);
  const embroidery=detail(flap,'bedroom:stars',g=>{
    for(const d of sides)for(let i=0;i<3;i++){
      const l=.69+i*.463;
      g.add(star(d*l,i%2 ? .145 : -.155,.159,.165,i===1?0xffc531:0xf6ebff));
    }
  });
  const button=group(flap,0,0,.206);
  const kind=recall('quilt')===true?'heart':'star';
  button.name='bedroom-'+kind+'-button';
  button.add(oval(0x4e2a8c,0,0,0,.362,.356,.136));
  if(kind==='heart')button.add(part(heartGeo(),plastic(cherry),0,0,.142,.494));
  else button.add(star(0,0,.129,.566));
  handle(flap,0,0,.11,1.986,.541,.362);
  return {
    flap,
    tick(dusk:number) {
      flap.position.y=.564+.334*dusk;
      flap.scale.y=1+dusk;
      embroidery.scale.y=1/(1+dusk);
      button.scale.y=(1+.452*dusk)/(1+dusk);
      button.scale.x=1+.452*dusk;
    },
  };
}

export function lamp(root:T.Group) {
  const base=group(root,-2.733,.236,.576,'lamp');
  shade(root,1.108,-2.733,.273,.576);
  const pedestal=detail(base,'bedroom:nightstand',g=>{
    g.add(block(0xd16b40,0,.425,0,1.356,.757,.984,.139),
      block(0xffb04e,0,.442,.466,1.228,.604,.15,.074),
      block(0xffdda0,0,.828,0,1.524,.187,1.127,.088),
      oval(0xda552f,0,.437,.55,.14,.14,.078),oval(yellow,0,.437,.621,.117));
    for(const d of sides)g.add(oval(0x704164,.491*d,.039,.314,.161,.08,.119));
    g.add(oval(0x7323c8,0,.954,0,.517,.133,.343),
      oval(0xce86fe,0,1.092,0,.252,.16,.186));
  });
  pedestal.castShadow=true;
  handle(base,0,.484,.122,.843,.661,.415);
  const light=group(base,0,1.538,0,'lamp');
  light.name='bedroom-lamp';
  handle(light,0,0,0,.775,.86,.348);
  const starMat=plastic(yellow).clone();
  light.add(part(starGeo(),starMat,0,0,0,1.306));
  detail(light,'bedroom:star-face',g=>{
    for(const d of sides){
      g.add(oval(navy,.139*d,.055,.186,.043,.067,.041),
        oval(0xff785d,.151*d,-.021,.181,.072,.035,.016));
    }
    g.add(part(geo.smile(),plastic(navy),0,-.051,.183,.071).rotateZ(PI));
  });
  const halo=printMap(96,96,x=>{
    const g=x.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#ffffbe');g.addColorStop(.327,'#ffbd7a87');g.addColorStop(1,'#ff990000');
    x.fillStyle=g;x.fillRect(0,0,96,96);
  });
  const glow=new T.Mesh(new T.PlaneGeometry(3,3),new T.MeshBasicMaterial({
    map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
  }));
  glow.position.z=-.172;
  light.add(glow);
  return {
    base,light,
    tick(t:number,night:number,press:number){
      starMat.emissive.set(0xffac38);starMat.emissiveIntensity=night*.697;
      glow.material.opacity=.21+night*.733;
      light.rotation.z=sin(t*1.6)*.132;
      light.scale.set(1+.18*press,1-.22*press,1);
    },
    dispose(){halo.dispose();},
  };
}

// The two end colours of the caterpillar's thread come back as actual
// joints on the butterfly. The wings are cast independently of the dyes.
export function butterfly(root:T.Group) {
  const bug=group(root,0,4.972,-.195,'flutter');
  bug.name='bedroom-butterfly';
  handle(bug,0,0,0,.905,.751,.214);
  detail(bug,'bedroom:insect',b=>{
    b.add(oval(navy,0,-.13,.056,.11,.337,.113),oval(0x9ada32,0,.141,.092,.206,.188,.147));
    for(const d of sides)b.add(oval(navy,d*.066,.154,.214,.035,.044,.025,10),
      cord(navy,.024,[[d*.065,.284,.037],[d*.11,.433,.033],[d*.208,.516,.026]],6),
      oval(yellow,d*.208,.516,.033,.052,.052,.052,8));
  });
  const [top,bottom]=finishedWings()??[0xff377b,0x9034e7];
  const wings=sides.map(d=>{
    const wing=joint(bug);
    detail(wing,'bedroom:spots'+d,g=>{
      g.add(oval(navy,d*.393,.186,.047,.366,.488,.114,28).rotateZ(-d*.744),
        oval(navy,d*.335,-.255,.032,.302,.28,.098,28),
        oval(yellow,d*.473,.311,.174,.17,.145,.055,24),
        oval(ivory,d*.355,-.268,.153,.113,.112,.04,20));
    });
    wing.add(oval(top,d*.393,.186,.092,.319,.448,.112).rotateZ(-d*.744),
      oval(bottom,d*.335,-.255,.082,.255,.238,.094));
    return wing;
  });
  return {bug,wings};
}
