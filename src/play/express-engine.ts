/* The passenger steps into the open cab of this engine. The same engine
 * shrinks onto the platform when the passenger gets off at a stop. */
import * as T from 'three';
import { band, block, cast, cord, joint, oval, sides, tau, turned } from '../world/craft';
import { P, geo, part, plastic, starGeo } from '../world/kit';
import { small } from '../world/small';
import { group, shade, type Scene } from './land-kit';

const red = 0xe9133b, coral = 0xff493f, gold = 0xffb921, navy = 0x142953;
const ink = 0x341740, marine = 0x0850cc, blue = 0x028dea;
const { sin, cos, PI } = Math;
const disc = (c:number, r:number, h:number, x:number, y:number, z:number) =>
  part(geo.cyl(r,r,h,36),plastic(c),x,y,z).rotateX(PI/2);

function wheel() {
  return cast('express:wheel',g=>{
    g.add(disc(navy,.79,.33,0,0,0),disc(0xac1630,.714,.181,0,0,.128),
      part(geo.ring(.638,.069,56),plastic(red),0,0,.209),
      part(geo.ring(.719,.029,56),plastic(0xffc13b),0,0,.19),
      disc(red,.345,.129,0,0,.237),disc(gold,.253,.142,0,0,.292),
      oval(P.cream,0,0,.364,.13,.13,.074));
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      g.add(oval(coral,.421*sin(a),.421*cos(a),.207,.076,.266,.068,10).rotateZ(-a));
    }
  });
}

function boiler(g:T.Group) {
  g.add(part(geo.cyl(1.056,1.056,3.494,48),plastic(blue),-1.309,2.37).rotateZ(PI/2),
    block(navy,0,1.19,0,7.24,.43,2.47,.156),
    block(red,0,1.493,0,7.539,.389,2.48,.141),
    block(gold,0,1.681,0,7.504,.106,2.45,.052));
  for(const x of [-2.807,-1.116,-.167]){
    g.add(part(geo.cyl(1.082,1.082,.119,40),plastic(gold),x,2.37).rotateZ(PI/2));
  }
  const dome = joint(g,-.546,3.354);
  dome.add(turned(gold,[[0,-.14],[.435,-.14],[.415,.22],[.349,.331],[.171,.419],[0,.436]]),
    band(0xeb6523,.064,.416,.055));
  const stack=joint(g,-2.176,3.336);
  stack.add(turned(navy,[[0,-.163],[.414,-.163],[.44,.153],[.466,.676],[.593,.762],
    [.674,.812],[.673,1.034],[.609,1.085],[.511,1.038],[.421,.603],[0,.51]]),
    band(gold,.223,.439,.056),band(gold,1.057,.615,.068),band(0x063c9d,.804,.637,.056));
  // The sheet-metal cab really is open. Keep the conductor's wings free.
  g.add(block(red,1.934,2.079,0,3.305,1.225,2.38,.212),
    block(0x0b4b98,1.934,3.727,-.978,3.305,2.163,.295,.14),
    block(coral,1.934,4.992,0,3.995,.539,2.774,.269),
    block(0xcd092d,1.934,4.857,0,3.975,.402,2.77,.196),
    block(gold,1.934,4.661,0,3.861,.154,2.693,.074),
    block(gold,1.934,2.628,1.186,3.007,.194,.369,.094));
  for(const d of sides){
    g.add(block(red,1.934+d*1.467,3.64,0,.411,2.47,2.334,.182),
      block(gold,1.934+d*1.249,3.651,1.08,.136,2.046,.182,.061));
    g.add(oval(P.cream,1.934+d*.93,2.107,1.185,.095));
    for(let i=0;i<3;i++)g.add(oval(P.cream,1.934+d*(.402+.252*i),1.455,1.239,.051,.05,.031,8));
  }
  g.add(part(starGeo(),plastic(gold),1.934,2.107,1.238,.793));
  // A hinge turns the boiler door towards the child.
  const face=joint(g,-2.42,2.684,1.068);
  face.rotation.y=-.283;
  face.add(disc(0xbb5321,1.119,.312,0,0,0),
    part(geo.ring(1.009,.14,64),plastic(gold),0,0,.161),
    oval(0xffeac0,0,0,.178,.963,.963,.226,36),
    cord(ink,.044,[[-.246,-.147,.394],[-.18,-.267,.392],[0,-.319,.386],[.18,-.267,.392],[.246,-.147,.394]]));
  for(const d of sides){
    face.add(oval(0xff807a,d*.609,-.125,.362,.153,.084,.047),
      oval(P.cream,d*.961,.353,.281,.054));
  }
}

export function locomotive(scene:Scene) {
  const platform=group(scene.root);
  const engine=group(platform,0,.271,0,'express');
  engine.name='express-engine';
  const track=cast('express:rail',g=>{
    for(const d of sides){
      g.add(block(navy,0,.224,d*1.069,8.47,.16,.194,.078),
        block(0x90cee9,0,.284,d*1.072,8.478,.061,.184,.03));
    }
    for(let i=-5;i<=5;i++)g.add(block(0xc56436,i*.78,.094,0,.52,.187,2.808,.036));
  },'rubber');
  shade(platform,1.15,0,.014,0).scale.set(8.8,3.41,1);
  platform.add(track);
  const body=joint(engine);
  body.add(cast('express:body',boiler));
  const eyes=joint(body,-2.42,2.828,1.068);
  eyes.rotation.y=-.283;
  eyes.add(cast('express:eyes',g=>{
    for(const d of sides){
      g.add(oval(ink,d*.384,0,.391,.121,.171,.059),
        oval(P.white,d*.384-.027,.055,.44,.037,.047,.021,10));
    }
  }));
  const duck=scene.toy(11,1.931,1.924,2.406,.576,body);
  duck.body.add(cast('express:conductor',g=>{
    const cap=joint(g,0,.932,.123);
    cap.rotation.z=-.124;
    cap.add(turned(marine,[[0,-.059],[.232,-.058],[.277,.034],[.328,.077],[.292,.137],[.179,.159],[0,.154]],28),
      band(gold,-.008,.263,.023),oval(navy,0,-.037,.238,.233,.027,.173),
      part(starGeo(),plastic(gold),0,.078,.334,.118));
  }));
  const wheels=[-2.444,-.535,1.979].map(x=>{
    const rim=wheel();rim.position.set(x,.81,1.073);
    engine.add(rim);
    return rim;
  });
  const rod=joint(engine,-.232,.817,1.544);
  rod.add(cast('express:crank',g=>{
    g.add(block(0x91b4dc,0,0,0,4.422,.19,.141,.068),
      block(P.cream,0,.055,.067,4.418,.037,.033,.016));
    for(const x of [-2.212,-.303,2.211])g.add(disc(gold,.181,.153,x,0,.02),
      oval(P.cream,x,.016,.122,.095,.094,.041));
  }));
  // The engine also appears as a tiny, moving return ticket. Use the
  // same compact rigid moulds as the distant toys on the mat.
  for(const parent of [track,rod,...wheels,body.children[0]])parent.traverse(o=>{
    if(o instanceof T.Mesh)o.geometry=small(o.geometry);
  });
  const steam=scene.batch(15,geo.ball(10),plastic(P.white),engine);
  steam.castShadow=steam.receiveShadow=false;
  const pin=new T.Object3D();
  function pose(t:number,offset:number,step:number,stopped:boolean,still:boolean,pressed:boolean,call:number) {
    const mini=stopped?.349:1;
    platform.scale.set(mini,mini*(pressed?.939:1),mini);
    platform.position.set(0,stopped?.047:0,stopped?(pressed?1.428:1.637):0);
    track.visible=!stopped;
    engine.position.x=offset+(stopped?.461*call:0);
    const roll=step/.8;
    for(const wheel of wheels)wheel.rotation.z=-roll;
    rod.position.x=-.232+.326*sin(roll);
    rod.position.y=.817+.326*cos(roll);
    body.position.y=still?0:.028*sin(roll*3)+.017*sin(t*2)+.196*call;
    eyes.scale.y=still?1:Math.min(1,.063+Math.abs((t+.537)%4.3-.21)*14);
    duck.root.rotation.y=-.219+.271*sin(t*1.779);
    duck.root.rotation.z=.054*sin(t*3);
    steam.visible=!still&&(!stopped||call>0);
    if(!steam.visible)return;
    for(let i=0;i<steam.count;i++){
      const u=(t*.47+Math.floor(i/3)/5)%1, edge=i%3-1;
      pin.position.set(-2.176+edge*.18+u*(.12+.264*sin(t*1.8+u*tau))+u*u*.808,4.337+u*1.71-.075*Math.abs(edge),.03);
      pin.scale.setScalar((edge?.162:.255)*Math.pow(sin(PI*u),.614));
      pin.updateMatrix();
      steam.setMatrixAt(i,pin.matrix);
    }
    steam.instanceMatrix.needsUpdate=true;
  }
  return {platform,engine,duck,pose};
}
