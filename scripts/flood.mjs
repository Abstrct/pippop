#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('flood',52,async({p,ev,tap,touch,advance,at,point,resize})=>{
  const level=()=>ev('obj("raft").position.y');
  const mode=()=>ev('obj("weather").children.findIndex(o=>o.visible)');
  const objects=await ev('count()');
  const dry=await level();
  const demo=()=>ev(`
    const hand=document.querySelector('.play-hand.sliding');
    if(!hand)return;
    const pos=new DOMMatrix(hand.style.transform);
    return game.hit(pos.e+31,pos.f+11,true);
  `);
  await advance(160);
  assert.ok(await ev('!!document.querySelector(".play-hand.sliding")'));
  await tap('cloud');await advance(54);
  assert.ok(await level()>dry+.44);
  await tap('cloud');await advance(75);
  assert.ok(await level()>dry+1.6);
  assert.ok(await ev('obj("sailor").position.y>1.72 && obj("lorry").position.y<.31'));
  assert.equal(await mode(),0);
  await advance(249);
  assert.equal(await demo(),'raft','filling to the top still introduces Duck');

  // The cloud must not steal a touch on the floating toys at high tide.
  for(const k of ['raft','sailor','lorry','cloud','plug']){
    assert.equal(await ev('game.hit(...pt("'+k+'"),true)'),k);
  }
  const handle=await at('raft');
  await touch('Start',handle);
  await touch('Move',await point(-2.41,.28));await advance(6);
  assert.ok(await level()<dry+.4,'duck goes under a finger');
  await touch('End');await advance(96);
  assert.ok(await level()>dry+1.54,'duck floats up');
  await touch('Start',await at('lorry'),await at('sailor'));
  await touch('Move',await point(2.82,3.83),await point(-.25,1.33));await advance(2);
  assert.ok(await ev('obj("lorry").position.y>1.2'));
  await touch('Cancel');await advance(60);
  assert.ok(await ev('obj("lorry").position.y<.31'));
  await tap('plug');await advance(100);
  assert.equal(await mode(),1);
  assert.ok(await level()<=dry+.01);
  assert.equal(await ev('obj("high-tide").visible'),false);

  // A second hand can pull the plug even if the first stays on the cloud.
  await touch('Start',await at('cloud'));await advance(100);
  assert.ok(await level()>dry+1.62);
  await touch('End');await advance(314);
  assert.equal(await demo(),'lorry','try lifting the heavy toy on the next fill');
  await touch('Start',await at('cloud'));
  await touch('Start',await at('cloud'),await at('plug'));await advance(120);
  await touch('End');
  assert.equal(await mode(),2);
  assert.ok(await level()<dry+.03);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[640,360],[1100,780]]){
    await resize(w,h);
    if(w===320){
      // Press the hint during rotation, while the canvas still has its
      // previous size. The cloud must not turn into a pat on the sailor.
      await ev(`
        const c=game.renderer.domElement;
        const old=c.style.cssText;
        c.style.width='390px';c.style.height='844px';
        document.querySelector('.play-surface').dispatchEvent(
          new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
        c.style.cssText=old;
      `);
    }else await p.key('Enter');
    await advance(70);
    assert.ok(await level()>dry+.45,'keyboard squeeze');
    await tap('cloud');await advance(4);
    assert.ok(await level()>dry+1.7);
    assert.equal(await ev('game.hit(...pt("plug"),true)'),'plug');
    await tap('plug');await advance(7);
    assert.equal(await level(),dry);
  }
  assert.equal(await ev('count()'),objects,'bounded spray');
});
