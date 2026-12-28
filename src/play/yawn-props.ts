/* Soft furnishings and the three toys hiding in dreams. Every set of
 * stitches travels with its cloth in one draw, even while being tugged. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cast, cord, cutout, joint, oval, sheet, sides, turned } from '../world/craft';
import { geo, heartGeo, part, plastic, P, starGeo } from '../world/kit';
import { small } from '../world/small';

const colours=[0xef3066,0x096bdc,0x009f9e];
const lining=[0xff88ae,0x58c9ff,0x45e8c1];

export function cushion(i:number){
  return cast('nap-cushion-'+i,g=>{
    const pillow=new RoundedBoxGeometry(2.27,.56,2.13,3,.275);
    const p=pillow.getAttribute('position');
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      const dimple=.24*Math.pow(abs(x*z),2);
      p.setY(j,y*(1-dimple)-.065*(1-Math.min(1,x*x+z*z)));
      p.setZ(j,z*(1+.054*x*x));
    }
    pillow.computeVertexNormals();
    if(i===1){
      for(const d of sides)g.add(part(starGeo(),plastic(P.sun),.58*d,.288,.283,.333,.333,.079).rotateX(-PI/2));
      g.add(part(heartGeo(),plastic(P.pink),0,.257,.419,.476,.476,.086).rotateX(-PI/2));
    }
    const seam=new T.CatmullRomCurve3([
      new T.Vector3(-1.08,0,-1),new T.Vector3(-1.142,0,0),new T.Vector3(-1.08,0,1),
      new T.Vector3(0,0,1.083),new T.Vector3(1.08,0,1),new T.Vector3(1.142,0,0),
      new T.Vector3(1.08,0,-1),new T.Vector3(0,0,-1.083)],true);
    g.add(part(pillow,plastic(colours[i])),part(new T.TubeGeometry(seam,48,.039,6,true),plastic(P.cream)));
  },'plush');
}

const { sin,cos,abs,PI }=Math;
export function quilt(i:number,parent:T.Object3D) {
  // Curve around each tummy. The lip and pull keep their own thickness
  // while the body of the cover rolls into the pillow.
  const bend=(x:number)=>-.354*x*x;
  const sag=(x:number)=>.121*x*x;
  const hem=joint(parent);
  const fabric=cast('blanket-'+i,g=>{
    g.add(sheet(colours[i],32,9,(u,v)=>{
      const x=(u-.5)*2.16;
      const puff=.049*sin(v*PI)*cos(10*x);
      return [x*(1-.052*(1-v)),v*(1+.091*x*x), bend(x)*(.237+.763*v)+puff];
    }));
    for(let j=0;j<7;j++){
      const x=(j-3)*.271;
      const y=j%2?.561:.306;
      const z=bend(x)*(.237+.763*y)+.065;
      g.add(part(starGeo(),plastic(j%2?P.cream:lining[i]),x,y,z,.166,.163,.089).rotateZ(.6*j));
    }
  },'silk');
  hem.add(cast('blanket-hem-'+i,g=>{
    const line=(h:number)=>Array.from({length:9},(_,n):[number,number,number]=>{
      const x=(n-4)*.256;
      return [x,h+sag(x),bend(x)];
    });
    g.add(cord(lining[i],.156,line(0),24),cord(P.cream,.049,line(.122),24));
    for(let j=-5;j<=5;j++){
      const x=.183*j;
      g.add(oval(P.white,x,sag(x)+.007,bend(x)+.158,.052,.017,.015,8));
    }
    for(const x of [-1.02,1.02])g.add(oval(lining[i],x,sag(x),bend(x),.156));
    g.add(oval(P.cream,0,0,.143,.286,.286,.107),
      part(heartGeo(),plastic(0xff2556),0,.008,.257,.345));
  },'plush'));
  parent.add(fabric);
  return {fabric,hem};
}

export function dreamCloud() {
  return cast('dream-puff',g=>{
    g.add(oval(0xd2e4ff,0,-.078,-.064,.953,.582,.23),
      oval(P.white,0,.079,0,.676,.63,.23));
    for(const d of sides)g.add(oval(P.white,.53*d,-.059,0,.462,.479,.217));
    g.add(oval(P.white,-.164,-.735,0,.14),oval(P.white,-.28,-.948,0,.074));
  },'rubber');
}

export function dreamToy(i:number){
  const toy=cast('dream-toy-'+i,g=>{
    if(i===0){
      // Enamel rocket and glowing nozzle.
      g.add(turned(P.cream,[[.136,-.342],[.226,-.114],[.231,.131],[.142,.358],[0,.45]],16),
        turned(P.red,[[.198,.24],[.138,.361],[.039,.473],[0,.479]],16),
        oval(P.blue,0,-.339,0,.176,.058,.168),
        oval(0xff9a14,0,-.419,0,.081,.176,.081),
        oval(0x004faf,0,.038,.222,.14,.14,.044),
        oval(P.sky,0,.038,.247,.108,.109,.035),oval(P.white,-.043,.079,.279,.032));
      for(const d of sides)g.add(oval(P.red,d*.199,-.214,0,.098,.211,.085).rotateZ(.44*d));
    }else if(i===1){
      g.add(oval(0xff8412,.065,0,0,.4,.306,.204),
        oval(P.cream,.057,-.107,.072,.341,.198,.159),
        oval(0xffaa11,.006,.002,.181,.187,.122,.052),
        oval(P.ink,.274,.046,.168,.052,.066,.032),oval(P.white,.251,.068,.201,.022));
      for(const d of sides)g.add(oval(0xff6110,-.346,.112*d,0,.102,.236,.065).rotateZ(.697*d));
      g.add(cutout(0xff4206,[[-.086,.22],[-.203,.431],[.013,.396],[.147,.24]],.062));
    }else{
      g.add(turned(0xe88a24,[[0,-.507],[.069,-.452],[.223,.087],[.221,.133],[0,.134]],16),
        oval(0x8842da,0,.13,0,.311,.208,.288),
        oval(0xff669c,.014,.29,0,.254,.229,.241),
        oval(0xe81836,-.023,.515,0,.105),
        oval(0xfff2dd,.044,.333,.222,.058,.042,.021));
      for(let j=0;j<4;j++)g.add(oval(0xffcb7b,0,-.283+.091*j,0,.134+.026*j,.021,.134+.026*j));
    }
  });
  toy.geometry=small(toy.geometry);
  toy.rotation.z=i===0?-.65:i===2?-.23:0;
  return toy;
}

export function sleepyStar(){
  return cast('sleepy-star',g=>{
    g.add(part(starGeo(),plastic(0xffc800),0,0,.04,.724),oval(P.ink,0,-.022,.159,.048,.073,.025));
    for(const d of sides){
      g.add(oval(0xff8674,.168*d,-.019,.144,.056,.033,.018),
        part(geo.smile(),plastic(P.ink),d*.105,.075,.143,.06).rotateZ(PI));
    }
  });
}
