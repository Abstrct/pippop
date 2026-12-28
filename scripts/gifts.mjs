#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('gifts',18,async({p,at,ev,advance,resize,wait,tap,touch,point})=>{
  const visible=key=>ev('obj("'+key+'").visible');
  const start=async key=>touch('Start',await at(key));
  const move=async (...points)=>{
    await touch('Move',...points);
    await ev('await new Promise(requestAnimationFrame)');
    await advance(5);
  };
  const opened=async i=>{
    await advance(61);
    assert.ok(await visible(i===5?'squeaker':'parcel-'+i),'layer '+i);
    if(i>0&&i<5)assert.ok(await visible(['beach-ball','jack-flower','tiny-train','blimp'][i-1]));
  };
  await advance(148);
  const [x,y]=await at('ribbon');
  await start('ribbon');await advance(32);
  assert.ok(await visible('gift-peek'));
  await touch('End');await opened(0);
  assert.ok(!await visible('gift-peek'));
  await touch('Start',[x,y]);await move([x-70,y]);await move([x+63,y]);await touch('End');
  await opened(0);
  await touch('Start',[x,y]);await move([x,y-100]);await touch('Cancel');
  await opened(0);

  // Pull the bow apart, bounce the ball, wrap it, then give Bear his heart back.
  await touch('Start',[x-30,y],[x+30,y]);
  await move([x-96,y],[x+96,y]);await touch('End');await opened(1);
  await start('trinket');await move(await point(-2.74,2.8));await touch('End');
  await advance(22);assert.ok(await ev('obj("beach-ball").position.y>1.52'));
  await start('trinket');await move(await at('give'));await touch('End');
  await advance(27);await tap('give');await advance(39);
  assert.ok(await ev('obj("parcel-1").scale.y<.6'));
  await advance(148);assert.ok(await visible('bear-heart'));
  await tap('trinket');await advance(162);
  assert.ok(!await visible('trinket'));
  await resize(320,568);
  const [bx,by]=await at('ribbon');
  await touch('Start',[bx+18,by]);await move([bx+115,by]);await touch('End');await opened(2);
  for(let i=3;i<=5;i++){await tap(await point(0,1.38));await opened(i)}
  await start('squeeze');await advance(20);await touch('Cancel');await advance(109);
  assert.ok(await visible('squeaker'));
  await tap('squeeze');await advance(31);
  assert.ok(await visible('chicken-egg'));
  await tap('crack');await opened(0);
  await resize(740,360);
  for(const height of [1.39,2.01]){
    for(let i=0;i<5;i++)await tap(await point(0,height));
    await opened(5);
    await tap('squeeze');await advance(154);await opened(0);
  }

  // A delivered pocket guest sits in Bear's lap, freeing the pocket.
  const saved=JSON.stringify({kind:'duck',tint:0xff1f51});
  await ev('localStorage.setItem("pippop.play.keepsake",\''+saved+'\');location.hash="#/play/17"');
  await wait('!!obj("bonk-hug")');
  await ev('location.hash="#/play/18"');
  await wait('!!obj("ribbon") && !!document.querySelector(\'.play-pocket[data-contains="duck"]\')');
  await advance(51);
  await p.clickSel('.play-pocket');await advance(249);
  await wait('JSON.parse(localStorage.getItem("pippop.play.keepsake"))===null');
  assert.ok(await ev('obj("keepsake-duck").position.x>2'));
  assert.ok(await visible('bear-heart'));
  const lip=await ev('const r=document.querySelector(".play-pocket").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]');
  await start('trinket');await move(lip);await touch('End');await advance(58);
  await wait('JSON.parse(localStorage.getItem("pippop.play.keepsake"))?.kind==="heart"');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await tap(await point(0,1.23));await opened(1);
  await p.key('Enter');await advance(90);
});
