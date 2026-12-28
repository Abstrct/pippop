#!/usr/bin/env node
// A child follows pictures between the toys and comes back to yesterday's game.
import assert from 'node:assert/strict';
import {playroom} from './lib/playroom.mjs';

await playroom('homecoming',44,async({p,ev,at,touch,tap,advance,resize,wait})=>{
  const ready=async id=>{
    await wait('document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-surface:not([aria-busy])")');
    await advance(10);
  };
  const go=async id=>{await ev('location.hash="#/play/'+id+'"');await ready(id);};
  const click=sel=>p.clickSel(sel);
  const visit=async id=>{
    assert.equal(await ev('document.querySelector(".play-choose [data-card]")?.dataset.card'),String(id));
    await click('.play-choose');
    assert.equal(await ev('document.querySelector(".play-visit")?.dataset.visit'),String(id));
    await click('.play-visit');
    await ready(id);
  };
  await ready(44);
  await advance(90);
  await tap('duck-order');
  await advance(29);
  assert.ok(await ev("!!obj('duck-wants-2')"));
  await advance(76);
  for(const [w,h] of [[320,568],[568,320],[820,1180],[1180,768],[390,844]]){
    await resize(w,h);
    for(const name of ['cart-duck','duck-order']){
      const [x,y]=await at(name);
      assert.ok(x>30&&x<w-30&&y>26&&y<h-26,name+' clipped at '+w);
    }
  }
  const pot=await ev('const o=game.current.pickables().find(o=>o.userData.pick==="tub2");return xy(...o.getWorldPosition(o.position.clone()).toArray())');
  await touch('Start',pot);
  await touch('Move',await at('duck-order'));
  await touch('End');await advance(35);
  assert.ok(await ev('!!obj("duck-wants-3")'));
  console.log('Duck thanks the child for a substitute and a hand-delivered favourite');

  await go(34);
  const [x,y]=await at('jelly1');
  await touch('Start',[x,y]);await touch('Move',[x,y-97]);await touch('End');
  await advance(21); await visit(32);
  await advance(74);
  const left=await at('snow-guest-11');
  await tap(left);await advance(71);
  const right=await at('snow-guest-11');
  assert.ok(right[0]>left[0]+62);
  await visit(34);
  await go(32);
  assert.equal(await ev('!!obj("snow-guest-11")'),false);
  console.log('Duck travels once from Jelly, crosses both trees and invites a return');

  await go(42);
  await wait('!!document.querySelector(".play-pocket:enabled")');
  // The seam should forgive a slight roll of the same thumb on release.
  // A cancelled drag cannot lend that extra margin to another gesture.
  const [cx,cy,reach]=await ev(`
    const r=document.querySelector('.play-pocket').getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2,Math.max(39,r.width*.84)+7];`);
  const start=[183,409],lip=[cx,cy],outside=[cx,cy+reach];
  await touch('Start',start);await touch('Move',lip);await touch('Cancel');
  await touch('Start',start);await touch('Move',outside);await touch('End');
  assert.ok(await ev('!document.querySelector(".play-pocket").dataset.contains'));
  await touch('Start',start);await touch('Move',lip);await touch('Move',outside);await touch('End');
  await advance(50);
  assert.equal(await ev('document.querySelector(".play-pocket").dataset.contains'),'marble');
  await visit(41);
  await wait('!!document.querySelector(".play-pocket:enabled")');
  await click('.play-pocket');
  const roll=await ev(`
    const marble=obj('keepsake-marble'),path=[];
    for(let i=0;i<102;i++){
      advance(1);
      path.push(marble.position.toArray());
    }
    return path.filter(([x,y,z])=>Math.abs(x+1.522)<.02 && y<1.51).map(v=>v[2]);
  `);
  assert.ok(Math.min(...roll)<-1 && Math.max(...roll)>.42,'the marble must roll through the opening');
  await advance(62);
  assert.equal(await ev('document.querySelector(".play-pocket").dataset.contains'),'marble');
  // The next delivery finds the other doorway in the same village.
  await click('.play-pocket');await advance(43);
  assert.ok(await ev('Math.abs(obj("keepsake-marble").position.x-3.044)<.03'));
  await advance(110);
  console.log('Forgiving release, cancellation and a marble through both actual arches');

  // Browsing past a toy without playing it should never overwrite the photo.
  await go(4);
  await ev('location.hash="#/hi"');
  await wait('!!document.querySelector(".hello-again")');
  for(const [w,h] of [[320,568],[568,320],[820,1180],[1180,768],[390,844]]){
    await resize(w,h);
    assert.ok(await ev(`
      return [...document.querySelectorAll('.welcome-actions > *')].every(el=>{
        const r=el.getBoundingClientRect();
        return r.height>=42 && r.width>=42 && r.x>=0 && r.right<=innerWidth &&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })`));
  }
  await click('.hello-again');await ready(41);
  await click('.play-choose');await click('.play-bedroom');await ready(55);
  await p.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await go(44);await advance(78);await tap('duck-order');await advance(2);
  assert.ok(await ev('!!obj("duck-wants-2")'));
  console.log('Last play, direct bedroom door and reduced-motion service work');
});
