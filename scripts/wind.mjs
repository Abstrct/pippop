#!/usr/bin/env node
/* Real fingers on the bow and Bear. Measure the moving parts rather than
 * private game state so a disconnected animation can't pass this test. */
import assert from 'node:assert/strict';
import {playroom} from './lib/playroom.mjs';

await playroom('wind',10,async({p,at,advance,ev,resize,tap,touch})=>{
  const key=()=>at('wind-key'), hug=()=>at('wind-hug');
  const tilted=()=>ev('obj("wind-key").rotation.z');
  const crown=()=>ev('obj("wind-crown").position.y');
  const scale=()=>ev('obj("wind-hug").parent.scale.y');
  const circle=async direction=>{
    const [x,y]=await key();
    const r=(await ev('xy(1,0,1.59)'))[0]-x;
    for(let i=0;i<=12;i++){
      const a=i*direction*Math.PI/6;
      await touch(i?'Move':'Start',[x+r*Math.cos(a),y-r*Math.sin(a)]);
    }
  };
  const rest=await scale(),head=await crown();
  await tap('wind-key');await advance(76);
  assert.equal(await scale(),rest,'one pat settles quickly');
  const gold=()=>ev(`Array.from({length:5},(_,i)=>obj('wind-star'+i))
    .filter(star=>star.material.color.getHex()===0xffc000).length`);
  await touch('Start',await key());await advance(97);
  assert.equal(await gold(),4,'the final star stays white until the crown is ready');
  await advance(35);
  assert.equal(await gold(),5);
  await touch('Cancel');await advance(26);
  for(const direction of [1,-1]){
    await circle(direction);await advance(6);
    assert.ok(await scale()<rest-.42,'a full wind compresses Bear');
    await touch('End');await advance(15);
    assert.ok(await crown()>head+.23,'the crown lifts off');
    const from=await tilted();
    await advance(8);
    assert.ok((await tilted()-from)*direction<-.47,'the spring unwinds in the other direction');
    await advance(92);
    const [x,y]=await hug();
    await touch('Start',[x,y]);await touch('Move',[x+54,y-52]);await advance(22);
    assert.ok((await hug())[0]>218,'Bear follows the catching hand');
    const stopped=await tilted();
    await advance(49);
    assert.equal(await tilted(),stopped,'holding Bear pauses the spring');
    await touch('End');await advance(9);
    assert.notEqual(await tilted(),stopped);
    await advance(360);
    assert.equal(await crown(),head);
  }
  await touch('Start',await key());await advance(131);await touch('Cancel');await advance(34);
  assert.equal(await crown(),head,'cancelling a full wind never launches the crown');
  const a=await hug(),b=await key();
  await touch('Start',a,b);await advance(131);
  assert.ok(await scale()<rest-.34,'two hands can hold and wind together');
  await touch('End');await advance(22);
  assert.ok(await crown()>head+.23);
  await advance(365);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[740,320],[1280,800]]){
    await resize(w,h);
    const [x,y]=await hug();
    assert.equal(await ev('game.hit('+x+','+y+',true)'),'toy0');
    await p.key('Enter');await advance(60);
    assert.ok(await crown()>head+.061,'keyboard can wind the whole key');
    assert.equal(await tilted(),0,'no automatic spinning');
    await advance(364);
  }
});
