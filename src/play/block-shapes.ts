/* Four little wells of blocks, cut from the same stock. Narrow painted faces
 * leave the end grain showing along the edges. All parts are shared between
 * the sample, the carried piece and the village. */
import * as T from 'three';
import { P, geo, heartGeo, part, plastic, sharedGeometry, sharedMaterial, starGeo } from '../world/kit';
import { block, cast, joint, oval, tau } from '../world/craft';
import { maple } from './network-finish';
import { recall } from './memory';

export const pitch = 1.29;
export const columns=5, rows=4;
export const blocks = [[0,5],[1,8],[2,6],[3,4,7]];
export const roof = (kind: number) => kind===2 || kind===6;
export const friend = (kind: number) => kind===3 || kind===4 || kind===7;
const colours = [0x00ae96,0x248afe,0xf2234a,0xb96633,0xffb70e,0xff6fa0,0x7942d9,0xff7e98,0x5ec33d];
const ink = 0x361c43;
const natural = 0xffdfa3;
export const timber = () => sharedMaterial('blocks:maple', maple);

const home=()=>[[5,6],[0,4],[1,8,2],[],[0,3]];
export function village():number[][] {
  const data=recall('village');
  if (Array.isArray(data) && data.length===columns && data.every(col=>Array.isArray(col) &&
    col.length<=rows && col.every((id,i)=>Number.isInteger(id) && id>=0 && id<=8 && (!roof(id)||i===col.length-1)))) return data;
  return home();
}

// Looking into the block, the arch is open right down to the ground.
function shape(isRoof: boolean, size: number, depth: number) {
  return sharedGeometry('village:'+isRoof+':'+size+':'+depth,()=>{
    const s = new T.Shape();
    const x = .65*size, y = .583*size;
    s.moveTo(-x,-y);
    if (isRoof) {
      s.lineTo(-x,-y+.168); s.lineTo(-.093,y-.04);
      s.quadraticCurveTo(0,y+.073,.093,y-.04);
      s.lineTo(x,-y+.168); s.lineTo(x,-y);
    } else {
      s.lineTo(-x,y); s.lineTo(x,y); s.lineTo(x,-y);
      s.lineTo(.466/size,-y); s.lineTo(.466/size,-.079);
      s.absarc(0,-.079,.466/size,0,Math.PI,false);
      s.lineTo(-.466/size,-y);
    }
    s.closePath();
    const bevel = depth>.3?.052:.014;
    const g = new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:12});
    g.translate(0,0,bevel-depth/2);
    return g;
  });
}

function facade(kind:number) {
  const color=colours[kind];
  return cast('village:facade:'+kind,g=>{
    if (kind===0 || roof(kind)) {
      const triangle=roof(kind);
      g.add(part(shape(triangle,.952,.071),plastic(color),0,0,.588));
      if (triangle) {
        g.add(oval(0xa33e32,0,-.139,.613,.252,.252,.039),
          oval(P.cream,0,-.119,.646,.223,.223,.046),
          part(starGeo(),plastic(P.sun),0,-.133,.691,.339,.339,.246));
        for(const d of [-1,1]) for(let i=0;i<4;i++)
          g.add(oval(P.cream,d*(.158+.116*i),.268-.2*i,.632,.029,.055,.018,8).rotateZ(d*.51));
      } else {
        for(let i=-5;i<=5;i++) {
          const a=i*.284;
          g.add(oval(i%2?P.cream:P.sun,.546*Math.sin(a),.54*Math.cos(a)-.07,.623,.029,.046,.024,8).rotateZ(-a));
        }
      }
    } else if(friend(kind)) {
      const duck=kind===4, pig=kind===7;
      g.add(block(color,0,0,0,1.396,1.247,1.153,.246));
      for(const d of [-1,1]) {
        if(!duck) {
          g.add(oval(color,d*.469,.426,.383,.241,.218,.215),
            oval(pig?0xe65272:0xffbc83,d*.475,.46,.521,.139,.122,.099));
        }
        g.add(oval(duck?0xff7431:0xff9979,d*.446,-.113,.558,.114,.069,.033));
      }
      if(duck) {
        g.add(oval(0xeb4411,0,-.266,.658,.332,.116,.204),
          oval(0xff7a0e,0,-.178,.674,.374,.098,.25));
        for(let j=-1;j<=1;j++)
          g.add(oval(0xffdc42,j*.099,.493-Math.abs(j)*.057,.532,.082,.119,.072).rotateZ(-j*.55));
      } else if(pig) {
        g.add(oval(0xffb5b0,0,-.186,.576,.326,.217,.108));
        for(const d of [-1,1]) g.add(oval(0x9c203d,.111*d,-.19,.677,.042,.068,.019,10));
      } else {
        g.add(oval(0xffd49e,0,-.188,.579,.332,.243,.112),
          oval(ink,0,-.104,.69,.129,.093,.059),
          part(geo.smile(),plastic(ink),0,-.241,.693,.099,.086,.083).rotateZ(Math.PI));
      }
    } else {
      g.add(block(color,0,0,.562,1.241,1.099,.093,.046));
      if(kind===1) {
        g.add(block(0x104cad,0,0,.608,.844,.831,.064,.032),
          block(P.cream,0,.021,.638,.8,.785,.075,.037));
        for(const i of [-1,1])for(const j of [-1,1])
          g.add(block(0x60d4ff,.171*i,.019+.17*j,.68,.262,.266,.061,.03));
        g.add(block(P.sun,0,-.385,.667,.978,.134,.189,.045));
      } else {
        g.add(oval(0xffffff,0,0,.607,.437,.437,.057));
        if(kind===5) g.add(part(heartGeo(),plastic(P.red),0,-.014,.677,.561,.561,.269));
        else {
          for(let i=0;i<5;i++) {
            const a=tau*i/5;
            g.add(oval(0xff5585,Math.sin(a)*.203,Math.cos(a)*.203,.664,.135,.152,.041,12).rotateZ(-a));
          }
          g.add(oval(P.sun,0,0,.699,.14,.14,.052));
        }
      }
      for(const d of [-1,1]) for(const e of [-1,1])
        g.add(oval(natural,.531*d,.452*e,.603,.04,.04,.022,8));
    }
  },'rubber');
}

export function carving(kind:number) {
  const g = new T.Group();
  if (!friend(kind)) {
    const cut = roof(kind)||kind===0 ? shape(roof(kind),1,1.123) : geo.box(1.414,1.278,1.134,.11);
    g.add(part(cut,timber()));
  }
  g.add(facade(kind));
  if (friend(kind)) {
    const eyes=joint(g,0,.096,.572);
    eyes.name='eyes';
    eyes.add(cast('village:eyes',p=>{
      for(const d of [-1,1]) {
        p.add(oval(ink,.26*d,0,0,.086,.116,.056),
          oval(P.white,.26*d-.026,.048,.046,.028,.031,.018,8));
      }
    }));
  }
  return g;
}
