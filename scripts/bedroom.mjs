#!/usr/bin/env node
// A real trip between the easel and the little house in an isolated profile.
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('bedroom',11,async({p,ev,at,tap,touch,point,advance,wait,resize})=>{
  const ready=async id=>{
    await wait('document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-surface:not([aria-busy])")');
    await advance(14);
  };
  async function choose(selector,id){
    await p.clickSel('.play-choose');
    await p.clickSel('.play-drawer:not([hidden]) '+selector);
    await ready(id);
  }
  const enter=()=>choose('.play-bedroom',55);
  const picture=()=>ev('obj("bedroom-picture").scale.x');
  const day=()=>ev('obj("bedroom-sunlight").visible && !obj("bedroom-stars").visible');
  const invite=async n=>assert.equal(await ev('document.querySelector(".play-choose [data-card]")?.dataset.card'),String(n));
  async function tripBack(){
    await tap('bedroom-picture');await advance(44);
    assert.ok(await picture()>2);
    await invite(11);
    await tap(await point(0,2.45));await advance(44);
    assert.equal(await picture(),1);
    await choose('.play-visit[data-visit="11"]',11);
  }
  const drag=async(key,dx,dy)=>{
    const [x,y]=await at('bedroom-'+key);
    await touch('Start',[x,y]);
    for(let i=1;i<=6;i++)await touch('Move',[x+i*dx/6,y+i*dy/6]);
    await touch('End');await advance(42);
  };

  await enter();
  assert.ok(await day());
  assert.ok(await ev('obj("bedroom-star-button") && !obj("bedroom-drawing") && !obj("animal-puppet")'));
  for(const [w,h] of [[320,568],[667,335],[1366,850],[390,844]]){
    await resize(w,h);
    for(const [name,key] of Object.entries({
      lamp:'lamp',friend:'friend',cover:'cover',butterfly:'flutter',picture:'picture',train:'window',
    })){
      assert.equal(await ev(`const [x,y]=pt('bedroom-${name}');return document.elementFromPoint(x,y)?.closest('.play-surface') && game.hit(x,y,true)`),key,w+'x'+h+' '+name);
    }
  }
  await tap('bedroom-lamp');await advance(48);
  await invite(33);
  assert.equal(await day(),false);
  assert.ok(await ev('obj("bedroom-stars").visible && obj("bedroom-bear").position.y<.55'));
  await tap(await point(0,2.67));await advance(60);
  assert.equal(await day(),false,'pat without waking Bear');
  await drag('cover',0,41);
  assert.ok(await day());
  await drag('friend',-92,-18);
  assert.ok(await ev('obj("bedroom-friend").position.x<1.24'));
  await invite(51);
  await tap('bedroom-friend');await advance(36);
  assert.ok(await ev('obj("bedroom-friend").position.x>2.47'));
  await drag('train',66,0);await invite(35);
  assert.ok(await ev('obj("bedroom-train").position.x>-1.8'));
  await tap('bedroom-butterfly');await advance(49);
  await invite(46);
  assert.ok(await ev('obj("bedroom-butterfly").position.z>1.2'),'land on Bear');
  await advance(148);
  assert.ok(await ev('obj("bedroom-butterfly").position.y>4.6'));
  await touch('Start',await at('bedroom-butterfly'));
  await touch('Move',await at('bedroom-friend'));await touch('End');
  await advance(50);
  assert.ok(await ev('obj("bedroom-butterfly").position.x>2'),'tickle Duck too');
  await advance(148);
  await tripBack();
  console.log('The house and its six moving playthings fit four viewports');

  await touch('Start',await point(-2,3.42));
  for(let i=0;i<15;i++)await touch('Move',await point(-2+i*.31,3.42+.87*Math.sin(i*.61)));
  await touch('End');await advance(30);
  await enter();
  assert.ok(await ev('obj("bedroom-drawing")?.material.map.image.width>480'),'session drawing');
  await tripBack();
  await tap(await ev(`const pin=game.current.pickables().find(o=>o.userData.pick==='pin');
    return xy(...pin.getWorldPosition(pin.position.clone()).toArray())`));
  await wait('!!localStorage.getItem("pippop.picture")');
  await ev(`
    localStorage.setItem("pippop.play.factory","[3,1,3]");
    localStorage.setItem("pippop.play.wings",JSON.stringify([0xff2156,0x168cfe]));
    localStorage.setItem("pippop.play.quilt","true");
  `);
  await enter();
  await wait('!!obj("bedroom-drawing") && !!obj("animal-puppet")');
  assert.equal(await ev('obj("bedroom-drawing").material.map.image.width'),480);
  assert.ok(await ev('!!obj("bedroom-heart-button") && !!obj("puppet-head-3") && !!obj("puppet-body-1") && !!obj("puppet-feet-3")'));
  assert.deepEqual(await ev(`
    const wings=obj("bedroom-butterfly").children.filter(o=>o.isGroup);
    return wings.map(w=>w.children.slice(1).map(o=>o.material.color.getHex()));
  `),[[0xff2156,0x168cfe],[0xff2156,0x168cfe]]);
  console.log('The session sheet, pin, chosen animal, bead colours and heart quilt arrive');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await advance(3);
  await tap('bedroom-lamp');
  assert.equal(await day(),false);
  await tap('bedroom-friend');
  assert.ok(await ev('obj("bedroom-friend").position.x<1.24'));
  const pose=()=>ev('obj("bedroom-butterfly").position.toArray()');
  const start=await pose();await advance(70);
  assert.deepEqual(await pose(),start);
  await tripBack();
});
