/* A pocket carries a tiny copy. Each recipe is one shared mould regardless
 * of how many times a child tucks it away. Only the recipe goes to storage. */
import * as T from 'three';
import { P, disposeTree, geo, heartGeo, part, plastic, starGeo } from '../world/kit';
import { band, block, cast, cord, joint, oval, sides, tau, turned } from '../world/craft';
import { mobilePets } from './catalog';
import { makeToy } from '../world/toys';
import { beadColours, blockColours, marbleColours, dyes, favouriteColour, recall } from './memory';

const red=0xff1f51, yellow=0xffbd0e, gold=0xe88305, mint=0x0acba2, blue=0x175bef;
const cream=0xfff6db, ink=0x371e52, plum=0x974aff;
const palette=[red,yellow,mint,blue,plum,0xff74a6,0x50e8be,0xae552e,0xa787ff];
const {sin,cos,PI}=Math;
const sources = [
  'bear','heart','star','feather','star','flower','truck','heart',
  'duck','key','brush','bear','duck','heart','heart','marble',
  'button','parcel','gear','duck','flower','crown','parcel','cheese',
  'trumpet','marble','trumpet','trumpet','duck','trumpet','duck','star',
  'star','marble','train','trumpet','star','duck','bear','wheel',
  'brick','marble','gear','cone','nose','bead','flower','bear','brush',
] as const;
const pocketPrizes = ['sock','spoon','bear','duck','apple','star'] as const;
const toys = {
  bear:1,rocket:2,racer:3,saucer:4,plane:5,kite:6,helicopter:7,train:8,truck:9,squirt:10,duck:11,
  boat:12,fish:13,digger:14,popper:15,bubble:16,rattle:17,pig:18,cannon:19,wheel:20,windmill:21,sun:22,
};
type Toy = keyof typeof toys;
const names=new Map((Object.keys(toys) as Toy[]).map(k=>[toys[k],k]));
const bugs = ['ladybird','snail','caterpillar'] as const;
const scenery = ['mushroom','daisy'] as const;
const chest = ['spring','bowling ball','cube','pink feather','banana peel'] as const;
const crops = ['carrot','radish','turnip'] as const;
const replicas = [...bugs,...scenery,...chest,...crops,...mobilePets] as const;
export type Kind = typeof replicas[number] | typeof sources[number] | typeof pocketPrizes[number] | Toy | 'balloon';
const kinds=new Set<string>([...replicas,...sources,...pocketPrizes,...names.values(),'balloon']);
export type Treasure = {kind:Kind; tint:number; topping?:number};

const vegetable=(n:unknown):n is number=>n===0 || n===1 || n===2;

export function savedTreasure(slot:'keepsake'|'passenger'|'duckling'='keepsake'): Treasure | undefined {
  const value=recall(slot) as Partial<Treasure>|null;
  if (!value || typeof value.kind!=='string' || !kinds.has(value.kind) || typeof value.tint!=='number') return;
  const {kind,tint,topping}=value;
  // Keep old recipes playable. Limit new shapes to the small, fixed sets on the bench.
  if (palette.includes(tint) || (kind==='marble' && marbleColours.includes(tint)) || (kind==='bead' && beadColours.includes(tint)) ||
      (kind==='brick' && blockColours.includes(tint))) {
    if (kind==='cone' && vegetable(topping)) return {kind,tint,topping};
    return {kind,tint};
  }
}

export function copyOf(id:number,key:string,root:T.Group):Treasure {
  let kind:Kind=sources[id-1];
  const index=Number(key.match(/\d+$/)?.[0]??0);
  let tint=palette[Math.max(0,dyes.indexOf(favouriteColour(0)))];
  if (id===8 && (key==='prize' || key==='pocket' || !key)) {
    const i=root.children.filter(o=>o.userData.pick==='prize').findIndex(o=>o.visible);
    kind=pocketPrizes[i]??kind;
  } else if (id===21 && key.startsWith('bug')) kind=bugs[index]??kind;
  else if (id===21 && key.startsWith('bump')) kind=scenery[index]??kind;
  else if (id===23 && key.startsWith('piece')) kind=chest[index]??kind;
  else if (id===44) {
    const {scoops,topping}=(recall('treat') as {scoops?:unknown;topping?:unknown})??{};
    const scoop=key.startsWith('tub')?index:Array.isArray(scoops)?scoops.at(-1):0;
    tint=palette[5+(Number.isInteger(scoop)&&scoop>=0&&scoop<4?scoop:0)];
    if (!key.startsWith('tub') && vegetable(topping)) return {kind:'cone',tint,topping};
  } else if (id===47 && key.startsWith('crop')) kind=crops[index]??kind;
  else if (id===47) tint=key.startsWith('pot')?[red,yellow,plum][index]??red:red;
  else if (id===37 && /^[0-7]$/.test(key)) kind=mobilePets[index];
  else if (id===9 && key==='2') kind='balloon';
  else if (id===9 && key==='3') kind='button';
  else if (id===35 && key.startsWith('wagon')) kind=index===0?'bear':index===1?'duck':'pig';
  else if (id===1 && key==='pat') kind='heart';
  // A direct drag should keep the toy under the finger, even when
  // the room swaps its cast. A tap on the patch uses the room's emblem.
  if (key) root.traverseVisible(o=>{
    if (o.userData.pick!==key) return;
    if (kinds.has(o.userData.keepsake)) kind=o.userData.keepsake;
    else if (o.userData.playType) kind=names.get(o.userData.playType)??kind;
  });
  return {kind,tint};
}

function cheeks(g:T.Group, y:number, z:number, r:number) {
  for (const s of sides) {
    g.add(oval(ink,r*.38*s,y,z,r*.108,r*.147,r*.069,10),
      oval(0xffffff,r*.38*s-.015,y+.018,z+.022,r*.033,r*.033,r*.022,8),
      oval(0xff7167,r*.64*s,y-.15*r,z-.018,r*.141,r*.083,r*.04,10));
  }
  g.add(cord(ink,.018,[[-.18*r,y-.1*r,z+.035],[0,y-.23*r,z+.04],[.18*r,y-.1*r,z+.035]],8));
}

export function crown(g:T.Group) {
  g.add(turned(yellow,[[0,-.14],[.36,-.13],[.419,.123],[0,.123]]),
    band(gold,-.124,.36,.045),band(cream,-.075,.37,.022));
  for(let i=0;i<6;i++){
    const pivot=joint(g);
    pivot.rotation.y=i*tau/6;
    pivot.add(part(geo.cone(.202,.282),plastic(yellow),0,.19,.338).rotateX(.42),
      oval(i?yellow:red,0,.331,.405,.066),oval(i%2?blue:red,0,.025,.415,.072,.087,.042));
  }
}

function recipe(kind:Kind,tint:number,g:T.Group,plain=false) {
  switch(kind) {
    case 'crown': crown(g); break;
    case 'balloon':
      g.add(oval(red,0,.094,0,.402,.486,.397),oval(P.white,-.197,.37,.262,.079,.043,.047).rotateZ(.483),
        part(geo.cone(.083,.156),plastic(red),0,-.421,0),
        cord(cream,.021,[[0,-.42,0],[.02,-.548,0],[-.062,-.694,0]],8));
      cheeks(g,.092,.376,.317);
      break;
    case 'marble': case 'nose': case 'apple': case 'bead':
      g.add(oval(kind==='apple'||kind==='nose'?red:tint,0,0,0,.4,.4,.4,24),
        oval(0xffffff,-.152,.19,.309,.095,.045,.044).rotateZ(.55),
        oval(P.white,-.246,.086,.308,.031));
      if (kind==='apple') g.add(cord(ink,.035,[[0,.32,0],[.01,.49,.01],[.05,.551,0]]),
        oval(mint,-.096,.42,0,.142,.074,.071).rotateZ(-.34));
      if (kind==='bead') g.add(band(yellow,.339,.186,.057),oval(ink,0,.366,0,.16,.04,.16));
      if (kind==='marble') {
        const hoop=joint(g);hoop.rotation.z=-.48;
        hoop.add(band(P.white,.09,.374,.044),band(blue,0,.381,.047),band(yellow,-.09,.37,.048));
      }
      break;
    case 'cone':
      g.add(turned(0xf09729,[[0,-.669],[.058,-.644],[.294,.02],[.292,.103],[0,.103]],24),
        band(cream,.027,.27,.048),oval(tint,0,.218,0,.37,.347,.37,24));
      for(let i=0;i<10;i++){
        const a=i*tau/10;
        g.add(oval(tint,.292*cos(a),.082,.292*sin(a),.101,.105,.101,10),
          oval(i%2?cream:yellow,.274*cos(a),.406,.274*sin(a),.02,.06,.019,8).rotateZ(i));
        for (const s of sides) g.add(cord(0xffc34a,.011,Array.from({length:6},(_,j)=>{
          const h=j/5,b=a+s*h*1.42,r=.068+.221*h;
          return [r*cos(b),-.588+.58*h,r*sin(b)];
        }),7));
      }
      if(!plain) g.add(oval(red,.021,.568,0,.132),oval(P.white,-.031,.62,.105,.036));
      break;
    case 'flower':
      g.add(cord(0x0ca56c,.04,[[0,-.62,0],[-.02,-.34,0],[0,.19,0]]));
      for(const s of sides)g.add(oval(mint,.122*s,-.32,0,.187,.093,.051).rotateZ(s*.5));
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        g.add(oval(tint,.26*cos(a),.175+.26*sin(a),0,.203,.124,.126).rotateZ(a));
      }
      g.add(oval(yellow,0,.175,.091,.258,.253,.132));cheeks(g,.20,.215,.24);
      break;
    case 'trumpet': {
      const horn=joint(g); horn.rotation.z=.29; horn.rotation.y=-.34;
      horn.add(cord(yellow,.059,[[-.607,.113,0],[.186,.105,0],[.26,-.055,0],[.16,-.176,0],
        [-.274,-.176,0],[-.355,-.012,.02],[-.221,.011,.081],[.334,.021,.093]],36),
        oval(blue,-.573,.11,0,.071,.152,.141));
      const bell=joint(horn,.21,.02,.093); bell.rotation.z=-PI/2;
      bell.add(turned(yellow,[[.061,0],[.091,.188],[.157,.298],[.308,.408],[.274,.429],[.109,.363],[0,.31]],28),
        band(cream,.426,.3,.035),oval(gold,0,.391,0,.184,.024,.184));
      for(let i=-1;i<2;i++)horn.add(block(gold,i*.142,0,.08,.085,.522,.104,.039),
        oval(red,i*.142,.251,.083,.076,.054,.07));
      break;
    }
    case 'heart': case 'star':
      g.add(part(kind==='heart'?heartGeo():starGeo(),plastic(kind==='heart'?red:yellow),0,0,0,1.18));
      cheeks(g,.07,.15,.347);break;
    case 'button': case 'gear': case 'key':
      if(kind==='key'){
        for(const s of sides)g.add(part(geo.ring(.216,.066,22),plastic(yellow),s*.217,.18));
        g.add(block(gold,0,-.27,0,.126,.62,.116),block(yellow,.09,-.49,0,.3,.114,.132));
      } else {
        const color=kind==='gear'?blue:red;
        g.add(oval(color,0,0,0,.4,.4,.15),part(geo.ring(.305,.035,24),plastic(cream),0,0,.097));
        for(let i=0;i<10 && kind==='gear';i++){
          const a=i*tau/10;
          g.add(block(color,.404*cos(a),.404*sin(a),0,.218,.163,.139,.035).rotateZ(a));
        }
        g.add(part(starGeo(),plastic(yellow),0,0,.163,.469));
      }
      break;
    case 'brick':case 'parcel':
      g.add(block(tint,0,0,0,.84,.84,.84,.089));
      if(kind==='brick')g.add(part(starGeo(),plastic(yellow),0,0,.425,.599));
      else{
        g.add(block(yellow,0,0,0,.175,.873,.88),block(yellow,0,0,0,.878,.875,.175));
        for(const s of sides)g.add(part(geo.ring(.144,.048,20),plastic(yellow),s*.147,.523).rotateZ(s*.42));
      }
      break;
    case 'feather':case 'brush':
      g.add(block(yellow,0,-.31,0,.096,.693,.094,.04));
      if(kind==='brush')g.add(block(blue,0,.11,0,.511,.231,.227,.047),
        block(cream,0,.32,0,.46,.25,.19,.052),block(tint,0,.449,0,.47,.169,.193,.06));
      else for(const s of sides) for(let i=0;i<8;i++){
        const w=sin(PI*(i+1)/9)*.075+.077;
        g.add(oval(i<4?0x00bfb8:0x21e6ba,s*w*.584,-.078+i*.078,0,w,.083,.056,10).rotateZ(s*.69));
      }
      g.rotation.z=-.35;
      break;
    case 'cheese':
      g.add(block(yellow,0,0,0,.882,.68,.44,.079));
      for(const s of sides)g.add(oval(gold,.212*s,.127*s,.22,.116,.116,.021));
      break;
    case 'spoon':
      g.add(oval(mint,0,-.226,0,.084,.46,.068),oval(0x91c9ff,0,.28,0,.243,.31,.109));
      cheeks(g,.291,.11,.208);break;
    case 'sock':
      g.add(block(red,0,.138,0,.444,.835,.382,.139),block(red,.147,-.221,0,.698,.457,.391,.169),
        block(cream,0,.513,0,.484,.18,.456,.07),oval(yellow,.39,-.206,.01,.179,.213,.19));
      break;
  }
}

// The originating toy already has these moulds loaded. After a reload only
// request the one needed by the saved keepsake, off the first frame's path.
type Mould = (root:T.Group)=>void;
function replica(kind:Kind,tint:number): Promise<Mould> | undefined {
  if (kind==='brick' && blockColours.includes(tint)) {
    return import('./block-shapes').then(({carving})=>root=>{
      const block=carving(blockColours.indexOf(tint));
      block.scale.setScalar(.659);
      root.add(block);
    });
  }
  if (kind==='bead' && beadColours.includes(tint)) {
    return import('./bead-shape').then(({bead})=>root=>{
      const charm=bead(root,beadColours.indexOf(tint));
      charm.scale.setScalar(.822);
      charm.rotation.x=1.129;
    });
  }
  const pendant=mobilePets.find(pet=>pet===kind);
  if (pendant) return import('../world/charms').then(({mobileCharm})=>root=>{
    const charm=mobileCharm(pendant);
    charm.root.scale.setScalar(1.18);
    root.add(charm.root);
  });
  const crop=crops.findIndex(k=>k===kind);
  if (crop>=0) return import('./harvest').then(({pocketCrop})=>root=>pocketCrop(root,crop));
  const bug=bugs.findIndex(k=>k===kind), prop=scenery.findIndex(k=>k===kind), item=chest.findIndex(k=>k===kind);
  if (bug>=0 || prop>=0 || item>=0) {
    return import('./visitors').then(({pocketShape})=>root=>pocketShape(root,bug,prop,item));
  }
}

export function miniature({kind,tint,topping}:Treasure) {
  const root=new T.Group();
  root.name='keepsake-'+kind;
  const toy=Object.hasOwn(toys,kind)?makeToy(toys[kind as keyof typeof toys]):undefined;
  const mould=replica(kind,tint);
  const noShadow=()=>root.traverse(o=>{o.castShadow=o.receiveShadow=false;});
  if (toy) {
    toy.root.scale.setScalar(1.16/toy.height);
    toy.root.position.y=-.53; toy.root.rotation.y=-.43;
    root.add(toy.root);
  } else if (mould) {
    // The star stays if the shape is unavailable offline. A child can
    // still take it out, or change rooms before the import settles.
    const star=part(starGeo(),plastic(yellow),0,0,0,.85);
    root.add(star);
    void mould.then(build=>{
      if (!root.parent) return;
      build(root);
      root.remove(star);
      noShadow();
    },()=>{});
  } else {
    const variable=['marble','cone','flower','brick','parcel','brush','bead'].includes(kind);
    const dressed=kind==='cone' && vegetable(topping);
    root.add(cast('mini:'+kind+(variable?':'+tint:'')+(dressed?':plain':''),g=>recipe(kind,tint,g,dressed)));
    if (dressed) {
      // The cart already has this mould. A cold visit can show the cone
      // immediately, even while the little garnish is still downloading.
      void import('./harvest').then(({pocketCrop})=>{
        if (!root.parent) return;
        const top=joint(root,0,.578,.035);
        top.name='garnish-'+topping;
        top.scale.setScalar(.57);top.rotation.z=-.21;
        pocketCrop(top,topping);
        noShadow();
      },()=>{});
    }
  }
  noShadow();
  return {root,dispose(){toy?.dispose();root.removeFromParent();disposeTree(root);}};
}
