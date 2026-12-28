#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('yawn',3,async({p,ev,touch,tap,at,point,advance,resize})=>{
  const visible=k=>ev('obj("'+k+'").parent.visible');
  const asleep=()=>ev('[0,1,2].filter(i=>obj("dream"+i).parent.visible)');
  const hit=async k=>assert.equal(await ev('game.hit(...pt("'+k+'"),true)'),k);
  const start=async k=>touch('Start',await at(k));
  const move=async k=>{
    await touch('Move',typeof k==='string'?await at(k):k);
    await ev('await new Promise(requestAnimationFrame)');
    await advance(8);
  };
  const settle=async()=>{await touch('End');await advance(36)};
  await advance(195);
  assert.deepEqual(await asleep(),[],'the room waits for a pat');

  // Steal Bear’s yawn before it can reach Duck. It waits for us.
  await tap('nap0');await advance(30);await hit('yawn');
  await start('yawn');await move('nap2');await advance(195);
  assert.deepEqual(await asleep(),[]);
  await touch('End');await advance(104);
  assert.deepEqual(await asleep(),[0,2]);
  await advance(341);
  assert.equal(await visible('hush'),true);
  assert.ok(await ev('obj("nap1").parent.position.x>-2'),'Duck carries a pillow to Bear');
  await advance(217);await hit('hush');
  assert.deepEqual(await asleep(),[0,1,2]);
  await tap('hush');await advance(14);
  assert.equal(await visible('hush'),false);
  const objects=await ev('count()');

  await start('dream0');await move(await point(-1,3.8));
  assert.ok(await ev('obj("wish0").scale.x>1.6'),'a rocket comes out of the dream');
  await move('nap1');await touch('End');await advance(328);
  assert.ok(await ev('obj("wish0").position.x<-2 && Math.abs(obj("wish1").position.x)<.1'),
    'Duck dreams of a rocket and Bear dreams of a fish');

  const y=(await at('quilt0'))[1];
  await tap('foot0');await advance(10);
  assert.ok((await at('quilt0'))[1]>y+8,'the tickled feet kick off the covers');
  await advance(40);
  await start('nap0');await move(await point(.91,2.55));await settle();
  assert.deepEqual(await asleep(),[0,1,2],'a stroke leaves Bear asleep');
  await tap('nap0');await advance(35);
  assert.deepEqual(await asleep(),[1,2],'a pat wakes Bear alone');
  await start('quilt0');await move('nap0');await touch('Cancel');await advance(32);
  assert.deepEqual(await asleep(),[1,2]);
  await start('quilt0');await move('nap0');await settle();
  assert.deepEqual(await asleep(),[0,1,2]);
  await start('sun');await move(await point(3,6.1));await settle();
  assert.deepEqual(await asleep(),[],'sunrise wakes everyone');

  const morning=(await at('sun'))[1];
  await hit('sun-quilt');await tap('sun-quilt');await advance(40);
  assert.ok((await at('sun'))[1]>morning+4,'the cloud heart tucks in Sun');
  await tap('sun');await advance(40);
  await start('sun');await move(await point(3,3.5));await settle();
  assert.ok((await at('sun'))[1]>morning+4,'the sun tucks into its cloud');
  assert.deepEqual(await asleep(),[]);
  await tap('sun');await advance(40);

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[740,320],[1120,730]]){
    await resize(w,h);
    await p.key('Enter');await advance(700);
    assert.deepEqual(await asleep(),[0,1,2]);
    assert.equal(await visible('hush'),true);
    for(const k of ['nap','foot','quilt','dream'])for(let i=0;i<3;i++)await hit(k+i);
    await p.key('Enter');await advance(68);
    assert.deepEqual(await asleep(),[1,2],'the second hint lowers Bear’s quilt');
    await hit('sun');await tap('sun');await advance(40);
    assert.deepEqual(await asleep(),[]);
  }
  assert.equal(await ev('count()'),objects,'reuse all toys across bedtimes');
});
