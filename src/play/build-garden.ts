/* Three pots and a little watering can. A flower is the handle for pulling
 * out the surprise growing underneath. Everything runs on the playroom clock. */
import * as T from 'three';
import { audio } from '../core/audio';
import { blob, ease, geo, part, plastic, reducedMotion } from '../world/kit';
import { band, cast, cord, joint, oval, sheet, sides, tau, turned } from '../world/craft';
import { recall, remember } from './memory';
import { cropShape, smile } from './harvest';
import { handle } from './land-kit';
import type { Activity, PlayContext, Touch } from './types';

const { sin, cos, PI, abs, min, max } = Math;
const { clamp, lerp } = T.MathUtils;
const pulse = (n: number) => sin(PI * clamp(n,0,1));
const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const gold = 0xffc51a, green = 0x1eb459, mint = 0x8cdd39;
const blue = 0x117be8, rose = 0xff3657, lilac = 0x9854ff, cream = 0xfff9df;
const colours = [0x04adad, 0xff5b42, 0x316de9];
const soil = 1.045;

// Taper the leaves at each end and fold them either side of a pale vein.
function leaf(g: T.Group, x: number, y: number, z: number, angle: number, length: number, colour: number) {
  const stem = joint(g,x,y,z);
  stem.rotation.z = angle; stem.scale.setScalar(length);
  stem.add(sheet(colour,6,13,(u,t) => {
    const w = u*2-1;
    const f = Math.pow(max(0,sin(PI*t)),.71);
    return [.298*w*f,t,.147*f*(1-.74*abs(w))-.181*t*t];
  }), cord(0xb6eb49,.021,[[0,0,0],[0,.27,.102],[0,.54,.095],[0,.847,-.063]],10));
}

function can(root: T.Group) {
  const kettle = joint(root,2.21,4.58,.55);
  kettle.userData.pick = 'can';
  kettle.rotation.order = 'ZYX';
  kettle.add(cast('garden-can', g => {
    g.add(turned(blue, [[0,-.593],[.67,-.593],[.723,-.525],[.697,.383],[.622,.542],[.575,.549],[.559,.466],[0,.466]],42),
      band(0x27beff,-.529,.699,.056), band(0x25baff,.486,.624,.065),
      part(geo.cyl(.567,.566,.036,32),plastic(0x154ab4),0,.481),
      band(cream,-.402,.724,.023), band(cream,.333,.703,.025),
      cord(0xffb009,.094,[[-.586,.376,0],[-.54,.821,0],[-.301,1.028,0],[.32,1.028,0],[.54,.816,0],[.591,.381,0]],25),
      cord(blue,.099,[[.565,.329,0],[.999,.372,0],[1.306,.137,0],[1.272,-.215,0],[.963,-.419,0],[.659,-.33,0]],22),
      part(geo.cyl(.111,.258,1.394,22),plastic(blue),-1.068,.073,0).rotateZ(.96));
    // The shower head is tilted forwards on the end of a rising spout.
    const tip = joint(g,-1.723,.446,0);
    tip.rotation.z = PI/2+.274;
    tip.add(turned(gold, [[0,-.149],[.145,-.145],[.327,.051],[.329,.144],[0,.144]],26),
      band(0xff9423,.089,.311,.035,26),
      part(geo.cyl(.279,.279,.031,22),plastic(cream),0,.147));
    for (let i=0;i<7;i++) {
      const a = i*PI/3, r = i ? .188 : 0;
      tip.add(oval(0x1171c3, r*cos(a),.171,r*sin(a),.041,.014,.041,8));
    }
    for (const s of sides) {
      const face = joint(g,0,-.027,.717*s);
      if (s<0) face.rotation.y = PI;
      for (let i=0;i<7;i++) {
        const a = i*tau/7;
        face.add(oval(cream,sin(a)*.219,cos(a)*.219,0,.089,.136,.057,12).rotateZ(-a));
      }
      face.add(oval(gold,0,0,.034,.189,.189,.088));
    }
  }));
  const nozzle = joint(kettle,-1.895,.403,0);
  return { kettle, nozzle };
}

function planter(root: T.Group, i: number) {
  const pot = joint(root,2.63*(i-1),0,i===1 ? .49 : -.3);
  pot.userData.pick = 'pot'+i;
  const shade = blob(1.49); shade.position.y = .025; pot.add(shade);
  pot.add(cast('garden-pot-'+i, g => {
    const colour = colours[i];
    g.add(turned(colour,[[0,.028],[.694,.028],[.747,.097],[.903,.867],[.913,1.043],[.831,1.064],[.8,.518],[0,.518]],40),
      band(colour,.941,.934,.101,42),band(cream,.815,.912,.041,36),
      band(colour,.113,.712,.06),
      oval(0x744330,0,1.008,0,.911,.126,.911,24));
    for (let j=0;j<14;j++) {
      const a = j*2.39, r = .477 + (j%4)*.098;
      g.add(oval(j%2 ? 0xae6739 : 0x542f24,r*cos(a),1.082-.04*(j%4)/3,r*sin(a),.089,.045,.077,8));
    }
    for (let j=-3;j<=3;j++) {
      const daisy=joint(g, .824*sin(j*.637),.493,.824*cos(j*.637));
      daisy.rotation.set(.18,j*.637,0,'YXZ');
      for (let k=0;k<5;k++) {
        const a=k*tau/5;
        daisy.add(oval(cream,.111*sin(a),.111*cos(a),0,.068,.106,.032,9).rotateZ(-a));
      }
      daisy.add(oval(gold,0,0,.018,.099,.099,.041,11));
    }
  }));
  return pot;
}

function blossom(parent: T.Group, i: number) {
  const head = joint(parent,0,1.68,0);
  const petals = cast('garden-petals-'+i, g => {
    const count = [8,12,7][i];
    const light = [0xff88ba,0xffdb26,0xc389ff][i];
    for (let j=0;j<count;j++) {
      const petal = joint(g);
      petal.rotation.z = j*tau/count;
      const w = [ .294,.185,.322 ][i];
      petal.add(oval([rose,0xff9a10,lilac][i],0,.677,0,w,.383,.158,16),
        oval(light,0,.684,.066,w*.86,.352,.123,16),
        oval([0xff367e,0xffaf02,0x9850df][i],0,.561,.176,.052,.217,.029,10));
    }
  });
  head.add(petals);
  const middle = joint(head,0,0,.164);
  middle.add(cast('garden-flower-'+i, g => {
    g.add(oval([gold,0xff9228,0xffc424][i],0,0,0,.575,.575,.24,24),
      oval([0xffcf24,0xffb92e,0xffd528][i],0,.022,.067,.513,.501,.199,20));
    smile(g,.529,.062,.256);
    for (let j=-2;j<=2;j++) g.add(oval(0xffe989,sin(j*.38)*.409,cos(j*.38)*.409,.178,.033,.033,.025,9));
  }));
  return { head, petals, middle };
}

function plant(root: T.Group, i: number) {
  const pot = planter(root,i);
  const top = joint(pot,0,soil,0);
  const flower = blossom(top,i);
  const bud = cast('garden-bud-'+i,g => {
    g.add(oval([rose,gold,lilac][i],0,.119,0,.26,.324,.227,17));
    for (const s of sides) {
      g.add(oval(i===2 ? 0xc081fa : 0xff8562,s*.092,.122,.101,.174,.248,.117).rotateZ(-s*.29),
        oval(green,s*.108,-.003,.094,.107,.217,.135).rotateZ(-s*.82));
    }
  });
  top.add(bud);
  const stem = cast('garden-stem', g => {
    g.add(cord(green,.094,[[0,0,0],[.063,.52,0],[-.076,1.087,0],[0,1.686,0]],20));
    leaf(g,0,.397,.02,-.791,.997,0x39c62b);
    leaf(g,.039,.258,.024,.946,1.093,0x20b947);
  }, 'paper');
  top.add(stem);
  const leaves = cast('garden-leaves', g => {
    leaf(g,0,0,.045,1.16,.748,green);
    leaf(g,0,0,0,.434,.714,mint);
    leaf(g,0,0,.02,-.865,.802,0x4dce31);
  }, 'paper');
  top.add(leaves);
  const crop = joint(pot,0,.688,0), picked = joint(root);
  picked.userData.pick = 'picked'+i;
  // Even the narrow end of a carrot is a good place to begin a drag.
  handle(picked,0,.04,0,.855,.963,.472);
  const bodies = [0,1,2].map(kind => {
    const fresh = cast('garden-root-'+kind, g => cropShape(g,kind));
    const saved = fresh.clone();
    crop.add(fresh); picked.add(saved);
    return { fresh, saved };
  });
  const tuft = leaves.clone(); tuft.position.y = .467;
  picked.add(tuft); picked.visible = false;
  const shade = blob(.746); shade.visible = false; root.add(shade);
  return {
    pot, top, stem, leaves, bud, ...flower, crop, bodies, picked, shade,
    growth: [1,.08,.378][i], kind:i, saved:-1, pull:0, from:0, lift:-10,
    bounce:-10, bloom:-10, horizontal:0,
  };
}

function rain(root: T.Group) {
  const count = 24;
  const drops = new T.InstancedMesh(geo.ball(8),plastic(0xffffff,{rough:.16}),count);
  const stamp = new T.Object3D();
  drops.frustumCulled = false; drops.visible = false;
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const blues = [0x20c3ff,0x86f4ff,0x1a99ff];
  for (let j=0;j<count;j++) drops.setColorAt(j,new T.Color(blues[j%3]));
  root.add(drops);
  return {
    draw(t: number, from: T.Vector3, to: T.Vector3, wet: boolean) {
      drops.visible = wet;
      if (!wet) return;
      for (let j=0;j<count;j++) {
        const phase = (t*2.67 + (j+.41)*.123) % 1, a = j*2.71;
        const spread = .092 + .237*phase;
        stamp.position.set(lerp(from.x,to.x,phase)+spread*cos(a),
          lerp(from.y,to.y,phase*(.52+.48*phase)),lerp(from.z,to.z,phase)+spread*sin(a));
        const r = j%3 ? .053 : .069;
        stamp.scale.set(r,1.85*r,r); stamp.rotation.z = (to.x-from.x)*.31;
        stamp.updateMatrix(); drops.setMatrixAt(j,stamp.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
    dispose() { drops.dispose(); },
  };
}

export function make(ctx: PlayContext): Activity {
  const { root } = ctx;
  const pots = [0,1,2].map(i=>plant(root,i));
  const { kettle, nozzle } = can(root);
  const stream = rain(root);
  const aim = v(), source = v(), hit = v();
  let time = 0, water = -1, tipped = -10, together = -10, hints = 0;
  let hand: { id: number; action: 'pour'|'pull'|'picked'; index: number; moved: boolean; x: number; y: number } | null = null;
  // A pulled vegetable belongs in front of its pot even if the child
  // switched toys during the little hop. Nothing grows or wilts offline.
  const garden=recall('garden');
  if(Array.isArray(garden) && garden.length===pots.length && garden.every(row=>
    Array.isArray(row) && row.length===3 && row.every(Number.isInteger) &&
    row[0]>=0 && row[0]<=1000 && row[1]>=0 && row[1]<3 && row[2]>=-1 && row[2]<3)){
    pots.forEach((p,i)=>{
      p.growth=garden[i][0]/1000; p.kind=garden[i][1]; p.saved=garden[i][2];
      if(p.saved>=0)p.bounce=0;
    });
  }
  function save(){
    remember('garden',pots.map(p=>p.lift>=0 ? [0,(p.kind+1)%3,p.kind] :
      [Math.round(p.growth*1000),p.kind,p.saved]));
  }
  const isBusy = (i: number) => time - pots[i].lift < 1.86;
  const ready = (i: number) => !isBusy(i) && pots[i].growth === 1;
  const dry = () => pots.findIndex((p,i) => !isBusy(i) && p.growth < 1);
  const nearest = (x: number) => x < -1.34 ? 0 : x > 1.34 ? 2 : 1;
  function pour(i: number) {
    if (water===i || isBusy(i)) return;
    if(water>=0)save();
    water=i; tipped=time; audio.material('water',.73);
  }
  function grab(p: Touch) {
    if (hand) return;
    let i = nearest(p.x);
    if (p.key.startsWith('pot')) i = Number(p.key.slice(3));
    if (p.key.startsWith('picked')) {
      i=Number(p.key.slice(6));
      if(!isBusy(i))hand = { id:p.id, action:'picked', index:i, moved:false, x:p.x, y:p.y };
      return;
    }
    if (p.key==='can' || isBusy(i)) {
      i = dry();
      if (i<0) i=pots.findIndex((_,j)=>ready(j));
      if (i<0) return;
    }
    const action = ready(i) && p.key!=='can' ? 'pull' : 'pour';
    hand = { id:p.id, action, index:i, moved:false, x:p.x, y:p.y };
    if (action==='pour') pour(i);
  }
  return {
    pocketKey(id) {
      if(id===-1) {
        const picked=recall('harvest');
        if ((picked===0 || picked===1 || picked===2) &&
            pots.some(p=>p.saved===picked || p.lift>=0 && p.kind===picked)) return 'crop'+picked;
        return;
      }
      if(hand?.id!==id || hand.action==='pour')return;
      const plant=pots[hand.index];
      const kind=hand.action==='pull' ? plant.kind : plant.saved;
      // A tuck cancels the underlying drag. It still counts as picking
      // a topping for the cart, without uprooting the original plant.
      if(kind<0)return;
      remember('harvest',kind);
      return 'crop'+kind;
    },
    receive:kind=>{
      const i=dry()===-1?1:dry();
      return {action:'drop',size:.76,to(out){out.set((i-1)*2.71,1.31,.27);},
        onLand(){pour(i);if(kind==='flower')ctx.sound('giggle');}};
    },
    down: grab,
    move(p) {
      if (!hand || hand.id!==p.id || (!hand.moved && Math.hypot(p.dx,p.dy)<.24)) return;
      hand.moved=true;
      const plant = pots[hand.index];
      if (hand.action==='pull') {
        plant.pull=clamp(p.dy/1.39,0,1);
        plant.horizontal=clamp(p.dx*.31,-.559,.559);
      } else if (hand.action==='picked') {
        hand.x=clamp(p.x,-3.54,3.54);
        hand.y=clamp(p.y+.68,.54,4.58);
      } else {
        hand.x=p.x;
        const i = nearest(p.x);
        if (i!==hand.index && !isBusy(i)) { hand.index=i; pour(i); }
      }
    },
    up(p,cancel) {
      if (!hand || hand.id!==p.id) return;
      const { index, action }=hand; hand=null;
      if (cancel) { if (action==='pour') { water=-1; save(); } return; }
      const plant=pots[index];
      if (action==='pull') {
        plant.from=plant.pull; plant.lift=time;
        if (water===index) water=-1;
        remember('harvest',plant.kind);
        save();
        ctx.sound('pop');
      } else if (action==='picked') {
        // Carry a favourite back to the soil and it grows there again.
        const i=nearest(p.x);
        if(p.dy>.77 && p.y>.83 && plant.saved>=0 && !isBusy(i) && pots[i].growth<1){
          pots[i].kind=plant.saved; plant.saved=-1;
          pots[i].growth=.08; save(); pour(i);
        }else{
          plant.bounce=time; audio.chime('boing');
        }
      }
    },
    tick(t,dt) {
      time=t;
      const still=reducedMotion(), clock=still ? 0 : t;
      const easeTo=still ? 1 : 1-Math.exp(-dt*12);
      const side = water===2 ? -1 : 1;
      const target=water<0 ? null : pots[water];
      const held=hand?.action==='pour';
      if (target) {
        const x = target.pot.position.x;
        const steer = hand?.moved && held ? clamp(hand.x-x,-.93,.93)*.52 : 0;
        aim.set(x + 2.03*side + steer,4.847,.68);
      } else {
        const clear = isBusy(2) || (hand?.action==='pull' && hand.index===2);
        aim.set(clear ? .186 : 2.16,4.708+.196*pots[2].growth+.061*sin(clock*2.1),.42);
      }
      kettle.position.lerp(aim,easeTo);
      kettle.rotation.y += ((side===-1 ? PI : 0)-kettle.rotation.y)*easeTo;
      kettle.rotation.z += ((target ? .91*side : .138+.053*sin(clock*2.31))-kettle.rotation.z)*easeTo;
      const wet = !!target && t-tipped>(still ? 0 : .211);
      if (target && wet) {
        nozzle.getWorldPosition(source); root.worldToLocal(source);
        hit.set(target.pot.position.x+.63*side,soil+.041,target.pot.position.z+.399);
        if (target.growth<1) {
          target.growth=min(1,target.growth+dt*1.24);
          if (target.growth===1) {
            save();
            target.bloom=t;
            if (pots.every(p=>p.growth===1)) { together=t; ctx.sound('giggle'); }
            else audio.chime('hug');
          }
        }
        if (!held && target.growth===1 && t-target.bloom>.198 && t-tipped>.55) water=-1;
      }
      stream.draw(clock,source,hit,wet);
      pots.forEach((p,i) => {
        const age=t-p.lift, picking=age<1.86 && !still;
        if (!picking && p.lift>=0) {
          p.saved=p.kind; p.kind=(p.kind+1)%3;
          p.growth=p.pull=0; p.lift=-10; p.bounce=t;
        }
        const returning=picking && !still ? ease.inOut(clamp((age-1.15)/.71,0,1)) : 0;
        const pulling=hand?.action==='pull' && hand.index===i;
        if (picking) p.pull=still ? 1 : lerp(p.from,1,ease.back(clamp(age/.421,0,1)));
        else if (!pulling) p.pull*=1-easeTo;
        if (!pulling) p.horizontal*=1-easeTo;
        const tug = p.pull;
        const take = picking ? (still ? 1 : ease.inOut(clamp((age-.739)/.508,0,1))) : 0;
        const wiggle = still ? 0 : pulse((t-p.bloom)/.69) + .56*pulse((t-together-i*.069)/.86);
        const sway = still ? 0 : .049*sin(clock*2.28+i*2.1)+wiggle*.122*sin(clock*14);
        const grow = p.growth;
        p.pot.scale.set(1,1-.064*wiggle,1);
        const height = .143 + .926*grow - .32*tug;
        const opening = clamp((grow-.368)*1.582,0,1);
        const x0 = p.pot.position.x, z0 = p.pot.position.z;
        const rise = 1.519*tug;
        p.top.position.set(p.horizontal,soil+.053+rise,0);
        p.top.rotation.z=sway;
        p.stem.scale.set(.54+.49*grow,height,1).multiplyScalar(max(.001,1-take));
        p.leaves.scale.setScalar((.7+.32*grow)*(1-.66*grow+.68*tug));
        p.head.position.y = height*1.68*(1-take);
        p.bud.visible = grow>.12 && grow<.56;
        p.bud.position.y = height*1.68;
        p.bud.scale.setScalar(max(.001,clamp((grow-.12)*4,0,1)*(1-clamp((grow-.38)/.18,0,1))));
        p.head.scale.setScalar(max(.001,(opening+.068*wiggle)*(1-take)));
        p.head.visible = opening>.01 && take<.983;
        p.head.rotation.z = sway*1.19;
        p.petals.rotation.z = sway*.82;
        p.middle.rotation.y = clamp((kettle.position.x-x0)*.046,-.19,.19);
        p.bodies.forEach(({fresh,saved},kind) => {
          fresh.visible=kind===p.kind;
          saved.visible=kind===p.saved;
        });
        p.crop.visible = grow>.83;
        const z=2.89-.421*abs(i-1);
        p.crop.position.set(p.horizontal-x0*.333*returning, .718+rise-(1.66*returning)+.49*pulse(returning), (z-z0)*returning);
        p.crop.rotation.z = p.horizontal*.34 + sway*tug;
        p.crop.scale.setScalar(1-.26*returning);
        if (picking && returning>0) {
          p.top.position.copy(p.crop.position); p.top.position.y+=.48*p.crop.scale.x;
          p.leaves.scale.setScalar(p.crop.scale.x);
        }
        const hop = still ? 0 : pulse((t-p.bounce)/.51);
        p.picked.visible=p.shade.visible=p.saved>=0;
        p.picked.position.set(x0*.667,.577+.611*hop,z);
        if(hand?.action==='picked' && hand.index===i && hand.moved) {
          p.picked.position.set(hand.x*.88,hand.y,2.57);
        }
        p.picked.scale.setScalar(.74*(picking ? max(.001,1-take) : 1));
        p.picked.rotation.z=sway+.19*hop;
        p.shade.position.set(p.picked.position.x,.026,p.picked.position.z);
      });
    },
    hint() {
      const i=dry();
      if (i>=0) {
        const picked=pots.find((p,j)=>p.saved>=0 && !isBusy(j));
        if (picked && hints++%3===0) {
          const where=pots[i].pot.position.clone().add(v(0,soil+.48,0));
          return [picked.picked.position.clone(),where];
        }
        const grip = root.worldToLocal(kettle.localToWorld(v(.18,.833,0)));
        return [grip, pots[i].pot.position.clone().add(v(0,soil,0))];
      }
      const plant=pots.find((_,j)=>ready(j));
      if (!plant) return null;
      const tip=root.worldToLocal(plant.head.localToWorld(v(0,0,.29)));
      return [tip,tip.clone().add(v(0,1.43,0))];
    },
    dispose() {
      if(water>=0 && pots[water].growth<1)save();
      stream.dispose();
    },
  };
}
