#!/usr/bin/env node
/* Switch one friend, the other, or the whole room. The transformation
 * belongs to the child and must stay put until they undo it. */
import assert from 'node:assert/strict';
import {playroom} from './lib/playroom.mjs';

await playroom('ducks',20,async({p,at,ev,point,advance,tap,touch,resize})=>{
  const state=async (bear,truck)=>{
    assert.deepEqual(await ev(`return [obj('duck-bear').visible,obj('duck-wagon').visible,
      document.body.classList.contains('land-ducks')]`),[bear,truck,bear||truck]);
  };
  const drag=async (name,x,y,cancel=false)=>{
    await touch('Start',await at('duck-'+name));await touch('Move',await point(x,y));
    await touch(cancel?'Cancel':'End');await advance(65);
  };
  const stretch=async (a,b)=>{
    await touch('Start',await point(-a,3),await point(a,3));
    await touch('Move',await point(-b,3),await point(b,3));
    await touch('End');await advance(66);
  };
  await state(false,false);
  await drag('cub',-2.2,2,true);await state(false,false);
  // Passing through the gate and carrying the friend back to the same
  // spot is still a drag. Release must not count as a second tap.
  const start=await at('duck-cub');
  await touch('Start',start);
  await touch('Move',await point(0,3.21));await advance(5);
  await touch('Move',start);await touch('End');await advance(58);
  await state(true,false);
  await drag('truck',0,3.21);await state(true,true);
  await drag('cub',0,3.21);await state(false,true);
  await drag('truck',0,3.21);await state(false,false);
  for(let n=0;n<3;n++)await tap('duck-squeeze');
  await advance(60);await state(true,true);
  await advance(3680);await state(true,true);
  const objects=await ev('count()');
  await touch('Start',await at('duck-cloud0'));await advance(42);
  assert.ok(await ev('obj("duck-rain").count>=5'));
  await touch('Move',await point(1.23,4.15));await advance(4);
  assert.ok((await at('duck-cloud0'))[0]>195);
  await touch('End');await advance(135);
  assert.equal(await ev('obj("duck-rain").count'),0);
  await drag('squeeze',0,-.6);await state(false,false);
  await touch('Start',await at('duck-squeeze'));await advance(75);
  await touch('End');await advance(32);await state(true,true);
  await stretch(2.21,.51);await state(false,false);
  await stretch(.66,2.25);await state(true,true);
  await stretch(2.16,.39);await state(false,false);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[740,320],[1280,800]]){
    await resize(w,h);
    await drag('cub',0,3.32);await state(true,false);
    await p.key('Enter');await advance(65);await state(true,true);
    await drag('squeeze',0,-.6);await state(false,false);
  }
  await advance(235);
  assert.ok(await ev('count()')<=objects+1,'flocks and repeated crossings reuse the same toys');
});
