/* The three chunky keys under the window match the toys along the line.
 * Only the loop and keys take the ray. The rest of the glass is for driving. */
import * as T from 'three';
import { block, cast, cutout, joint, oval, sides, turned } from '../world/craft';
import { P, geo, part, plastic, starGeo } from '../world/kit';
import { small } from '../world/small';
import { clamp, group, type Scene } from './land-kit';
import { smile } from './harvest';

const blue=0x0461cc, cyan=0x19bbee, red=0xe11135, gold=0xffbb16, navy=0x19296e;

function blossom(g:T.Group,petal=0xff5281) {
  for(let i=0;i<7;i++) {
    const a=2*Math.PI*i/7;
    g.add(oval(petal,.423*Math.sin(a),.423*Math.cos(a),0,.21,.32,.189,12).rotateZ(-a));
  }
  g.add(oval(gold,0,0,.112,.432,.432,.217));
  smile(g,.407,.038,.32);
}

export function flower(petal=0xff5281) {
  return cast('express:daisy:'+petal,g=>blossom(g,petal));
}

// The picture on the middle key becomes the child's brush at the stop.
function brush(g:T.Group) {
  g.add(turned(blue,[[0,-.752],[.087,-.738],[.126,-.327],[.152,.017],[0,.017]],16),
    turned(0xffae18,[[0,.023],[.144,.023],[.221,.327],[0,.327]],16),
    turned(0xd34491,[[0,.313],[.207,.313],[.293,.574],[.219,.681],[.091,.723],[0,.916]],16));
}

export function paintbrush() {
  const pencil=cast('express:brush',brush);
  pencil.geometry=small(pencil.geometry);
  return pencil;
}

function key(g:T.Group, i:number) {
  const color=[0xfa8236,0x16aaee,0x16bc81][i];
  g.add(block(navy,0,0,0,2.25,1.586,.353,.176),
    block(color,0,0,.105,2.114,1.534,.371,.182),
    block(P.cream,0,.047,.192,1.949,1.359,.328,.163));
  const glyph=joint(g,0,.038,.364);
  if(i===0) {
    glyph.add(block(0xffae23,0,-.19,0,.972,.757,.219,.108),
      block(0x237ff9,0,-.302,.108,.395,.494,.146,.068),
      oval(gold,.083,-.356,.195,.041));
    const roof=cutout(red,[[-.68,0],[0,.575],[.68,0]],.181,.057);
    roof.position.set(0,.047,.083);
    glyph.add(roof,oval(P.cream,0,.307,.195,.121,.121,.027));
  } else if(i===1) {
    // Three wet dabs on the tip side leave the long handle unobscured.
    for(const [x,y,c] of [[-.526,.058,0xfc2641],[-.322,.296,0xf9ac1a],[-.03,.413,0x00b979]])
      glyph.add(oval(c,x,y,.029,.161,.118,.064).rotateZ(.589));
    const handle=joint(glyph,.116,-.038,.089);
    handle.rotation.z=-.859;
    brush(handle);
  } else {
    glyph.scale.setScalar(.881);
    blossom(glyph);
  }
}

function moulding(g:T.Group) {
  g.add(block(navy,0,.827,0,8.397,1.646,1.918,.213),
    block(blue,0,.887,.905,8.483,1.61,.458,.209),
    block(gold,0,1.679,.887,8.432,.147,.454,.071),
    block(0x042c76,0,5.563,.041,8.372,.392,1.897,.188),
    block(red,0,5.711,.112,8.596,.456,2.166,.212),
    block(gold,0,5.48,1.071,8.392,.119,.16,.054));
  for(const d of sides) {
    g.add(block(blue,d*3.991,3.314,.029,.47,4.501,1.968,.209),
      block(cyan,d*3.932,3.314,.949,.23,4.333,.192,.093),
      block(gold,d*3.769,3.458,.801,.099,3.786,.19,.046));
    for(const y of [2.061,3.471,4.957]){
      g.add(oval(P.cream,d*3.967,y,1.057,.081,.082,.037,10));
    }
    for(let i=0;i<4;i++) {
      g.add(oval(P.cream,d*(i*.658+.789),5.7,1.197,.067,.068,.034,8));
    }
  }
  g.add(part(starGeo(),plastic(gold),0,5.737,1.25,.708));
}

export function cab(s:Scene) {
  const dashboard=group(s.root);
  dashboard.name='express-cab';
  dashboard.add(cast('express:cab',moulding));
  const hits:T.Mesh[]=[];
  const collider=new T.MeshBasicMaterial({visible:false});
  function target(parent:T.Group, key:string, w:number,h:number,z:number) {
    const hit=new T.Mesh(new T.BoxGeometry(w,h,.284),collider);
    hit.userData.pick=key;
    hit.position.z=z;
    parent.add(hit);
    hits.push(hit);
    return hit;
  }
  const stops=joint(dashboard);
  const badges:T.Mesh[]=[];
  const keys=['village','paint','garden'].map((name,i)=>{
    const k=group(stops,2.512*(i-1),.923,1.183);
    k.rotation.x=-.19;
    k.add(cast('express:key'+i,g=>key(g,i)));
    const badge=cast('express:ticket',g=>{
      g.add(oval(navy,0,0,0,.331,.331,.095),
        oval(0xfd3147,0,0,.024,.297,.297,.119),
        part(starGeo(),plastic(P.sun),0,0,.137,.472));
    });
    badge.name='express-stamp-'+name;
    badge.castShadow=badge.receiveShadow=false;
    k.add(badge);
    badges.push(badge);
    return target(k,name,2.49,1.926,.449);
  });
  // A spring-loaded ring. Tapping gives a full toot, pulling also
  // stretches the cord and turns the steam every colour of the rainbow.
  const bell=group(stops,2.829,5.407,1.107);
  bell.add(cast('express:bell',g=>{
    g.add(turned(gold,[[0,-.26],[.331,-.26],[.355,-.216],[.258,-.15],[.178,.108],[0,.108]],24),
      oval(0xee3f21,0,-.25,0,.144));
  }));
  const string=part(geo.cyl(.072,.072,1,12),plastic(0x962044));
  bell.add(string);
  const loop=joint(bell,0,-1.342);
  loop.add(cast('express:loop',g=>{
    g.add(part(geo.ring(.517,.191,48),plastic(0xc63013),0,-.027,-.026),
      part(geo.ring(.515,.168,48),plastic(gold),0,0,.026),
      block(red,0,.559,0,.427,.353,.466,.14),
      oval(P.cream,0,.56,.227,.084,.084,.029,10),
      oval(P.cream,-.377,.358,.19,.135,.036,.027,10).rotateZ(.78));
  }));
  const whistle=target(loop,'whistle',1.829,1.919,.147);
  // The bell and the ring give the same toot, even with the cord stretched.
  target(bell,'whistle',1.386,1.259,.142).position.y=-.177;
  const home=joint(stops,-2.93,4.501,.948);
  home.add(cast('express:badge',g=>{
    g.add(oval(navy,0,0,0,.838,.838,.163,32),
      oval(P.cream,0,0,.087,.724,.724,.148,32),
      part(geo.ring(.779,.091,64),plastic(gold),0,0,.154),
      block(red,.211,.087,.243,.558,.654,.179,.086),
      block(navy,.231,.456,.252,.747,.137,.221,.063),
      block(blue,-.248,-.039,.265,.633,.39,.347,.166),
      block(navy,-.429,.191,.263,.183,.221,.173,.071),
      block(red,-.432,.329,.275,.271,.096,.177,.043),
      block(navy,0,-.207,.269,1.147,.154,.192,.071),
      oval(P.cream,.222,.188,.379,.151,.145,.036));
    for(const x of [-.334,.293]) {
      g.add(oval(navy,x,-.33,.333,.207,.207,.091),
        oval(0xffae12,x,-.33,.415,.133,.133,.053));
    }
  }));
  const platform=target(home,'platform',1.796,1.873,.401);
  const gate=joint(dashboard,0,.871,1.24);
  const button=cast('express:gate',g=>{
    g.add(block(navy,0,0,0,4.203,1.886,.26,.125),
      block(red,0,.018,.086,4.073,1.81,.288,.132),
      block(gold,0,.075,.161,3.938,1.729,.21,.102),
      block(P.cream,0,.088,.187,3.777,1.555,.195,.093));
  });
  gate.add(button);
  const arrows=cast('express:come-aboard',g=>{
    for(const d of sides){
      for(let i=0;i<2;i++){
        const wing=joint(g,d*(2.609+i*.547),0,.11);
        const c=i?gold:P.cream;
        for(const e of sides)wing.add(
          block(c,0,e*.213,0,.643,.218,.216,.101).rotateZ(d*e*.811));
      }
    }
  });
  arrows.name='express-reboard';
  arrows.castShadow=arrows.receiveShadow=false;
  gate.add(arrows);
  const departure=target(gate,'depart',7.617,2.017,.65);
  // The cab roof sticks out above the lip of this button.
  target(gate,'depart',2.837,.563,.87).position.y=.913;
  dashboard.traverse(o=>{
    if(o instanceof T.Mesh)o.geometry=small(o.geometry);
  });
  let stamped=-1;
  function tickets(visited:boolean[],justLeft:number) {
    stamped=justLeft;
    badges.forEach((badge,i)=>badge.visible=visited[i]);
  }
  function pose(t:number,stopped:boolean,pull:number,pressed:number,answer:number,visited:boolean) {
    stops.visible=!stopped;
    gate.visible=stopped;
    arrows.visible=visited;
    arrows.scale.x=1-.096*answer;
    button.position.z=pressed===3?-.189:0;
    if(stopped)return;
    loop.position.y=-1.342-pull;
    string.position.y=-.552-pull*.5;
    string.scale.y=.659+pull;
    bell.rotation.z=(1-clamp(pull,0,1))*.079*Math.sin(t*3.2);
    home.position.z=pressed===4?.747:.948;
    for(let i=0;i<3;i++) {
      const key=keys[i].parent!,stamp=badges[i];
      key.position.y=i===pressed?.844:.923;
      key.position.z=i===pressed?.936:1.183;
      if(!stamp.visible)continue;
      // Show where we have just been, landing on that station's key.
      const k=i===stamped?answer:0;
      stamp.position.set(.777-.209*k,-.271+.114*k,.483+.18*k);
      stamp.scale.setScalar(.884+.529*k);
    }
  }
  return {dashboard,keys,whistle,platform,departure,hits,pose,tickets};
}
