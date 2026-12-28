#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('button',17,async({p,at,ev,advance,resize,tap,touch})=>{
  const start=async key=>touch('Start',await at('bonk-'+key));
  const cap=()=>ev('obj("big-cap").position.y');
  const size=()=>ev('obj("bonk-hug").parent.scale.y');
  const visible=k=>ev('obj("bonk-'+k+'").parent.visible');
  await advance(185);
  const rest=await size();
  assert.equal(await visible('tiny'),false);
  await start('press');await advance(4);
  assert.ok(await cap()<.08);
  assert.ok(await size()>rest);
  await advance(83);
  assert.ok(await size()>rest*1.23);
  await touch('Cancel');await advance(32);
  assert.equal(await size(),rest);
  assert.equal(await visible('tiny'),false);

  // Five successive presses cover the full shuffle bag. Hold each prize
  // past its normal expiry, then give it back without spending another pat.
  const caught=new Set();
  for(let i=0;i<5;i++){
    await tap('bonk-press');await advance(21);
    const key=await ev(`
      return ['moustache','specs','rocket','duck2','duck1','duck3'].find(k=>{
        const o=obj('bonk-'+k);
        return o.parent.visible && game.hit(...pt(o.name),true)===k;
      }) ?? (obj('bonk-hug').parent.visible?'swell':'');
    `);
    if(key==='swell'){caught.add(key);continue;}
    caught.add(key.replace(/\d/,''));
    const [x,y]=await at('bonk-'+key);
    const dx=x<195?63:-63;
    await touch('Start',[x,y]);await touch('Move',[x+dx,y+27]);
    await advance(259);
    assert.ok(await visible(key),'caught '+key);
    const [next]=await at('bonk-'+key);
    assert.ok((next-x)*Math.sign(dx)>22,'dragged '+key);
    await touch('End');await advance(4);
  }
  assert.deepEqual([...caught].sort(),['duck','moustache','rocket','specs','swell']);
  await advance(310);
  await resize(320,568);
  assert.ok(await visible('tiny'));
  await start('press');await advance(58);
  await touch('Start',await at('bonk-press'),await at('bonk-hug'));
  await advance(10);
  assert.ok(await size()<rest,'hug squeezes Bear');
  assert.ok(await cap()>.07,'the air returns to the button');
  await touch('End');await advance(245);
  await p.key('Enter');await advance(10);
  assert.ok(await cap()>.24,'the hand offers the tiny button');
  await advance(49);await resize(740,360);
  await p.key('Enter');await advance(3);
  assert.ok(await cap()<.12,'the next hint returns to the big cap');
  await advance(83);
  await tap('bonk-press');await advance(145);
  assert.ok(await cap()>.21,'Bear answers the second pat');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await p.key('Enter');await advance(91);
  assert.ok(await ev('obj("bonk-press").parent.position.x===0'));
});
