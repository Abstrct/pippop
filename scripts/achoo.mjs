#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('achoo',6,async({p,ev,touch,tap,at,point,advance,resize})=>{
  const bubbles=()=>ev('Array.from({length:6},(_,i)=>obj("puff"+i)?.visible).filter(Boolean).length');
  const hat=()=>ev('["coronet","party","froggy"].find(k=>obj(k)?.visible)');
  const nose=()=>ev('obj("itch").scale.x');
  const drag=async key=>{
    await touch('Move',typeof key==='string'?await at(key):key);
    // Allow Chrome to dispatch coalesced pointer moves before speeding up the clock.
    await ev('await new Promise(requestAnimationFrame)');
    await advance(10);
  };
  // Camera easing can move a stationary toy by a fraction of a CSS pixel.
  const stationary=async ([x,y])=>{
    const [a,b]=await at('flutter');
    assert.ok(Math.hypot(x-a,y-b)<.5,'the caught butterfly stayed put');
  };
  const first=await nose();
  await advance(157);
  assert.equal(await ev(`
    const hand=document.querySelector(".play-hand.sliding");
    const from=new DOMMatrix(hand.style.transform);
    return game.hit(from.e+31,from.f+11,true);
  `),'flutter','the gesture starts on the butterfly');
  assert.equal(await bubbles(),0,'watching never sets off a sneeze');

  await tap(await point(0,1.45));await advance(24);
  assert.ok(await nose()>first*1.2,'a pat alone sends the butterfly to the nose');
  assert.equal(await ev('obj("hankie").visible'),true);
  await advance(89);
  assert.equal(await bubbles(),2);
  const objects=await ev('count()');

  // Catch before landing and keep the butterfly still under a finger.
  await touch('Start',await at('flutter'));
  await advance(8);
  const caught=await at('flutter');
  await advance(53);
  await stationary(caught);
  assert.equal(await hat(),'party');
  await drag('itch');
  assert.ok(await nose()>first*1.2);
  await touch('Cancel');await advance(138);
  assert.equal(await hat(),'party','leaving mid-inhale cancels the sneeze');
  assert.equal(await ev('obj("hankie").visible'),false);
  await advance(116);
  assert.equal(await bubbles(),0);

  // Move and lift in the same frame, as on a slow phone.
  await ev(`document.addEventListener('pointerdown',e=>window.flick=e,{once:true})`);
  await touch('Start',await at('flutter'));await drag('itch');
  await ev(`
    const [clientX,clientY]=xy(2.68,1.46);
    for(const type of ['pointermove','pointerup'])flick.target.dispatchEvent(
      new PointerEvent(type,{clientX,clientY,pointerId:flick.pointerId,pointerType:'touch',bubbles:true}));
  `);
  await touch('End');await advance(254);
  assert.equal(await hat(),'party','a fast retreat still interrupts the breath');

  // Three approaches and retreats, all with the same finger.
  await touch('Start',await at('flutter'));
  for(let i=0;i<3;i++){
    await drag('itch');
    assert.ok(await nose()>first*1.2);
    await drag(await point(i%2?-2.6:2.6,1.7));
    if(i<2) assert.equal(await bubbles(),0,'pulling away interrupts the breath');
  }
  await touch('End');await advance(58);
  assert.equal(await hat(),'froggy');
  assert.equal(await bubbles(),6,'the third tease sets off a big sneeze');
  await touch('Start',await at('puff0'));
  await drag('puff1');await touch('End');
  assert.ok(await bubbles()<=4,'pats and swipes pop bubbles');
  await advance(257);

  await touch('Start',await at('flutter'));await drag('itch');
  await touch('Start',await at('itch'),await at('hankie'));await advance(155);
  assert.equal(await bubbles(),0,'a second finger holds the sneeze');
  assert.equal(await ev('obj("hankie").visible && Math.abs(obj("hankie").position.x)<.02'),true);
  await touch('End');await advance(60);
  assert.equal(await bubbles(),6);
  assert.equal(await hat(),'coronet');
  await advance(238);

  // A single hand can use the cloth too. Cancelling the hold must
  // clear both roles. A later pat still gets the whole trick.
  await tap('flutter');await advance(25);
  await touch('Start',await at('hankie'));await advance(113);
  assert.equal(await bubbles(),0);
  await touch('Cancel');await advance(107);
  assert.equal(await bubbles(),0);
  await touch('Start',await at('flutter'));await drag('itch');
  await drag(await point(2.5,2));await touch('End');await advance(6);
  await tap('flutter');await advance(154);
  assert.equal(await hat(),'party','a pat works immediately after an interrupted tease');
  await p.key('Enter');await advance(174);
  assert.equal(await hat(),'froggy','keyboard can follow the out-and-back hint');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[640,360],[1100,780]]){
    await resize(w,h);
    const old=await hat();
    await p.key('Enter');await advance(96);
    assert.notEqual(await hat(),old,'keyboard follows the butterfly at '+w);
    const n=await bubbles();
    assert.ok(n>0);
    await tap('puff0');
    assert.equal(await bubbles(),n-1);
    const still=await at('flutter');
    await advance(48);
    await stationary(still);
  }
  assert.equal(await ev('count()'),objects,'reuse hats and bubbles');
});
