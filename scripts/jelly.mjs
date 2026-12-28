#!/usr/bin/env node
/* Inspect the two surfaces, the feet of each rider and the rolling plate.
 * Use the actual projected buttons at portrait and landscape sizes. */
import assert from 'node:assert/strict';
import {playroom} from './lib/playroom.mjs';

await playroom('jelly',34,async({p,ev,at,point,advance,touch,tap,resize})=>{
  const height=i=>ev('obj("seat'+i+'").position.y');
  const flip=()=>ev('obj("jelly-flip").rotation.z');
  const hit=key=>ev('game.hit(...pt("'+key+'"),true)');
  const move=async (...points)=>{
    await touch('Move',...points);
    await ev('await new Promise(requestAnimationFrame)');
  };
  const pair=async x=>[await point(-x,.68),await point(x,.68)];
  const dome=async()=>ev(`
    const v=obj("jelly-right").children[0].geometry.attributes.position;
    let edge=5,peak=0;
    for(let i=0;i<v.count;i++){edge=Math.min(edge,v.getX(i));peak=Math.max(peak,v.getY(i))}
    return {edge,peak};
  `);
  const version=()=>ev('obj("jelly-right").children[0].geometry.attributes.position.version');
  const count=()=>ev('let n=0;obj("jelly-flip").traverse(()=>n++);return n');
  const objects=await count();
  const idle=await version();
  await advance(156);
  assert.equal(await version(),idle,'the resting mould stays on the GPU');
  assert.ok(await ev('!!document.querySelector(".play-hand.sliding")'));
  const flat=await dome();
  assert.ok(flat.edge<.005);

  // Press Bear and catch Duck mid-bounce without letting go of Bear.
  const bear=await at('jelly0');
  await touch('Start',bear);await advance(21);
  assert.ok(await height(0)<flat.peak-.31);
  const raised=await height(1);
  assert.ok(raised>flat.peak+.8,'Bear launches Duck');
  await touch('Start',bear,await at('jelly1'));await advance(53);
  assert.ok(Math.abs(await height(1)-raised)<.38,'the second finger keeps Duck up');
  await touch('Cancel');await advance(153);
  assert.equal(await flip(),0);

  // A single pat can pass the bounce back and forth.
  await tap('jelly0');await advance(20);
  assert.ok(await height(1)>flat.peak+.76);
  await advance(41);
  assert.ok(await height(0)>flat.peak+.24,'Duck bounced Bear back up');
  await advance(230);
  await touch('Start',await at('jelly1'));
  await move(await point(.61,4.32));await advance(6);
  assert.ok((await at('jelly1'))[0]>195,'the gripped bubble follows the hand');
  await touch('End');await advance(196);
  assert.ok((await at('jelly1'))[0]<128);

  const cherry=()=>ev('obj("berry0").parent.position.y');
  await touch('Start',await at('berry0'));await advance(22);
  assert.ok(await cherry()<flat.peak-.28,'press a cherry into the jelly');
  await touch('End');await advance(84);
  assert.ok(await cherry()>flat.peak-.06,'the cherry floats back');

  await touch('Start',...await pair(1.44));await move(...await pair(.48));await advance(28);
  assert.ok((await dome()).peak>flat.peak+.92,'pinch raises a mountain');
  await move(...await pair(2.76));await touch('End');await advance(58);
  assert.ok((await dome()).edge>.15,'stretch makes two puddings');
  await touch('Start',await at('jelly1'));await advance(21);
  assert.ok(await height(1)<flat.peak-.25);
  assert.ok(Math.abs((await dome()).peak-flat.peak)<.08,'the second half stays still');
  await touch('End');await advance(150);

  await touch('Start',...await pair(2.53));await move(...await pair(.63));
  await touch('End');await advance(58);
  assert.ok((await dome()).edge<.005,'push the halves together');

  // A long press starts a rally. Both riders are still taking turns well
  // past the end of a single pat. Touching something else takes over.
  await touch('Start',await at('jelly0'));await advance(68);await touch('End');
  await advance(345);
  const peaks=await ev(`
    const peaks=[0,0];
    for(let i=0;i<120;i++){
      advance(1);
      for(let j=0;j<2;j++)peaks[j]=Math.max(peaks[j],obj('seat'+j).position.y);
    }
    return peaks;
  `);
  assert.ok(peaks.every(y=>y>flat.peak+.73),'the rally continues');
  await touch('Start',await at('bounce0'));await advance(72);
  assert.ok((await dome()).peak>flat.peak+.91,'one hand can lift a mountain');
  await touch('Cancel');await advance(310);
  assert.ok(Math.abs(await height(1)-flat.peak)<.04);

  for(const i of [1,0,2])await tap('bounce'+i);
  await advance(48);
  assert.ok(Math.abs(await flip()-Math.PI)<.17,'all three stars tip the plate upside down');
  await advance(95);
  assert.equal(await flip(),0);

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[740,320],[1280,800]]){
    await resize(w,h);
    for(let i=0;i<3;i++){
      assert.equal(await hit('jelly'+i),'toy'+i);
      assert.equal(await hit('bounce'+i),'badge'+i);
    }
    await touch('Start',await at('bounce0'));await move(await point(3,.02));
    await touch('End');await advance(6);
    assert.ok((await dome()).edge>.15,'split with one hand');
    await p.key('Enter');await advance(55);
    assert.ok((await dome()).edge<.005,'the keyboard follows the joining hint');
    assert.equal(await flip(),0);
    const joined=await version();
    await advance(32);
    assert.equal(await version(),joined,'no background mesh updates in reduced motion');
  }
  assert.equal(await count(),objects,'riders and both moulds are reused');
});
