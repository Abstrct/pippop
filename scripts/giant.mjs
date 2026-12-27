#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('giant',54,async({p,ev,touch,tap,advance,at,point,resize})=>{
  const objects=await ev('count()');
  const height=()=>ev('obj("peep").position.y');
  const gift=()=>ev('obj("gift").parent.children.findIndex(o=>o.visible && o.name!=="gift")');
  await advance(270);
  assert.ok(await height()<2.3,'wait for an invitation');
  await tap('right');await advance(50);
  assert.ok(await height()>3);
  await touch('Start',await at('left'),await at('right'));
  await touch('Move',await point(-2.4,4.06),await point(2.86,3.71));await advance(12);
  assert.ok(await ev('obj("hug").visible'));
  assert.ok(await ev('Math.abs(pt("left")[1]-xy(-2.4,4.06)[1])<9'));
  await touch('Cancel');await advance(80);
  assert.ok(!await ev('obj("hug").visible'));
  await tap('right');await advance(103);
  await tap('left');
  assert.ok(await ev('obj("hug").visible'),'two separate pats share a hug without a time limit');
  await advance(78);
  const first=await gift();
  await touch('Start',await at('gift'));
  await touch('Move',await point(0,3));await advance(5);
  await touch('Cancel');await advance(90);
  assert.equal(await gift(),first,'cancelled pass');
  for(const i of [1,2,0]){
    await tap('gift');await advance(100);
    assert.equal(await gift(),i);
  }
  await tap('nose');await advance(9);
  assert.ok(await ev('obj("breath").visible'));
  await ev(`window.fog=()=>{
    const g=obj('breath').material.map.image.getContext('2d');
    const bytes=g.getImageData(0,0,g.canvas.width,g.canvas.height).data;
    let alpha=0;for(let i=3;i<bytes.length;i+=4)alpha+=bytes[i];return alpha;
  }`);
  const covered=await ev('fog()');
  assert.ok(covered>0);
  for(const y of [3,2,4]){
    await touch('Start',await point(-2.94,y));
    await touch('Move',await point(2.94,y));
    await touch('End');
  }
  assert.ok(await ev('fog()')<covered*.36);
  await advance(42);
  assert.ok(!await ev('obj("breath").visible'));
  await tap('nose');await tap('hide');await advance(60);
  assert.ok(await height()<2.3 && !await ev('obj("breath").visible'));
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[568,320],[1280,780]]){
    await resize(w,h);
    await p.key('Enter');await advance(5);
    assert.ok(await height()>3);
    for(const k of ['hide','left','right','nose','gift']){
      assert.equal(await ev('game.hit(...pt("'+k+'"),true)'),k);
    }
    await tap('hide');await advance(3);
    assert.ok(await height()<2.3);
  }
  assert.equal(await ev('count()'),objects,'no new objects retained after gifts and wipes');
});
