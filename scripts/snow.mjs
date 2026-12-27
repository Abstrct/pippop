#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('snow',32,async({p,ev,tap,touch,at,point,advance,resize})=>{
  const count=()=>ev('let n=0;obj("flurry").parent.traverse(()=>n++);return n');
  const objects=await count();
  const loose=key=>ev('obj("'+key+'").visible && obj("'+key+'").position.x < -1');
  const stacked=()=>ev('["snow-base","snow-middle","snow-head"].every(k=>obj(k).visible && obj(k).position.x>1)');
  const intensity=()=>ev('obj("flurry").material.uniforms.gust.value');
  const wiped=()=>ev('obj("frost").material.uniforms.mask.value.image.data.filter(pixel=>pixel===0).length');

  // CDP coalesces touch moves before the next browser frame.
  const move=async(...points)=>{
    await touch('Move',...points);
    await ev('await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  };

  await advance(157);
  assert.ok(await ev('!!document.querySelector(".play-hand.sliding")'),'the first roll has a wordless guide');
  assert.ok(await loose('snow-base'));
  const from=await at('snow-base');
  await touch('Start',from);
  await advance(2);
  const gentle=await intensity();
  await move(await point(-.45,2.27));await advance(1);
  assert.ok(await ev('Math.abs(obj("snow-base").position.x)<.6 && obj("snow-base").position.y>2'),
    'the loose ball travels under the finger');
  await touch('Cancel');await advance(8);
  assert.ok(await loose('snow-base'),'cancellation returns the loose ball');

  // A near miss should stick. A second finger can stir the globe but
  // shouldn't steal the first child's ball or skip the next one.
  await touch('Start',from,await point(0,4));
  await move(await point(.46,1.2),await point(.5,4));
  await touch('End');await advance(36);
  assert.ok(await loose('snow-middle'));
  assert.ok(await ev('obj("snow-base").position.x>1'));
  // Stir first, then roll the second ball and lift the rolling hand
  // before the helper. The upper finger must not also stack the head.
  await ev(`window.lastDown=e=>window.latestPointer=e;
    document.addEventListener('pointerdown',lastDown,true)`);
  await touch('Start',await point(0,4),await at('snow-middle'));
  await ev(`document.removeEventListener('pointerdown',lastDown,true);
    const {target,clientX,clientY,pointerId}=latestPointer;
    target.dispatchEvent(new PointerEvent('pointerup',{clientX,clientY,pointerId,pointerType:'touch',bubbles:true}))`);
  await touch('End');await advance(36);
  assert.ok(await loose('snow-head'),'only one snowball was stacked');

  await tap(await point(0,3));
  await advance(40);
  assert.ok(await stacked(),'a pair of pats completes the snowman');
  await tap('snow-head');await advance(42);
  assert.ok(await loose('snow-head'),'the head bounces to Bear');
  await advance(27);
  assert.ok(await ev('obj("snow-head").position.y>2.5'),'Bear lifts it');
  await advance(66);
  assert.ok(await stacked(),'the head lands back on its scarf');
  await tap('snow-base');await advance(40);
  assert.ok(await loose('snow-base'),'tap the bottom to build again');

  const left=await point(-2.4,3.9),right=await point(2.4,3.9);
  await touch('Start',left);await move(right);await advance(2);
  assert.ok(await intensity()>gentle*2,'a quick stroke lifts a blizzard');
  assert.equal(await ev('obj("frost").visible'),true);
  const line=await wiped();
  assert.ok(line>120);
  await move(await point(-1.8,2.8));await advance(2);
  assert.ok(await wiped()>line+120,'a second stroke cuts a fresh line through the mist');
  for(const x of [right,left,right])await move(x);
  await touch('End');await advance(100);
  assert.ok(await stacked(),'one broad sweep rolls the whole snowman');
  assert.ok(await ev('obj("peekaboo").scale.y>.95 && !obj("teddy-head").parent.parent.visible'));
  await tap(await point(0,2.48));await advance(33);
  assert.ok(await ev('!obj("peekaboo").visible && obj("teddy-head").parent.parent.visible'),
    'a pat frees Bear');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[640,360],[1180,790]]){
    await resize(w,h);
    await tap('snow-base');await advance(3);
    assert.ok(await loose('snow-base'));
    await p.key('Enter');await advance(72);
    assert.ok(await loose('snow-middle'),'keyboard follows the rolling hint at '+w);
    await tap('snow-middle');await tap('snow-head');await advance(4);
    assert.ok(await stacked());
    await tap('snow-head');await advance(1);
    assert.ok(await loose('snow-head'),'a still paw catch');
    await advance(36);
    assert.ok(await stacked());
  }
  assert.equal(await count(),objects,'all flying snow is recycled');
});
