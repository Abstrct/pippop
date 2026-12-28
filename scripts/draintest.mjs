#!/usr/bin/env node
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('drain',52,async({p,ev,tap,touch,point,advance,resize,wait})=>{
  const ready=async id=>{
    await wait('document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-surface:not([aria-busy])")');
    // Layout and the camera can settle on separate frames after the drawer.
    await ev('await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)');
    await advance(21);
  };
  const room=async id=>{await ev('location.hash="#/play/'+id+'"');await ready(id)};
  const follow=async id=>{
    assert.equal(await ev('document.querySelector(".play-choose [data-card]")?.dataset.card'),String(id));
    await p.clickSel('.play-choose');
    const target='.play-visit[data-visit="'+id+'"]';
    await wait('!!document.querySelector(\''+target+'\')');
    await p.clickSel(target);
    await ready(id);
  };
  const part=(key,y)=>ev(`
    const o=game.current.group.getObjectsByProperty('isGroup',true).find(o=>o.userData.pick==='${key}');
    return xy(...o.localToWorld(o.position.clone().set(0,${y},0)).toArray());
  `);
  const seen=k=>ev('obj("'+k+'").visible');
  const arrived=async key=>{
    assert.ok(await seen('striped-fish'),'Fish is waiting');
    const [spot,hit]=await ev(`
      const o=obj('striped-fish');
      const pt=xy(...o.localToWorld(o.position.clone().set(0,.425,0)).toArray());
      return [pt,game.hit(...pt,true)];
    `);
    assert.equal(hit,key,'a fingertip can reach Fish');
    await tap(spot);await advance(117);
    assert.ok(await seen('striped-fish'));
    assert.ok(await ev('obj("striped-fish").position.y<.75'),'Fish drops into the water');
  };
  await advance(45);
  assert.equal(await seen('striped-fish'),false);
  await tap('cloud');await advance(81);
  await tap('cloud');await advance(85);
  assert.ok(await seen('striped-fish'));
  await tap('plug');await advance(58);
  assert.equal(await seen('striped-fish'),false);
  await follow(31);
  await arrived('toy2');
  const mirror=()=>ev('obj("bath-mirror").material.uniforms.duck.value.y');
  const high=await mirror();
  const bear=()=>part('toy0',.78);
  const duck=()=>part('toy1',.54);
  await touch('Start',await bear(),await duck());
  await advance(18);
  assert.ok(await mirror()<high-.31,'reflection follows a dunk');
  assert.ok(await seen('foam-toss'));
  await touch('End');await advance(108);
  assert.ok(await seen('duck-suds'),'Duck gets a hat in return');
  await advance(303);
  assert.equal(await seen('duck-suds'),false);
  const pieces=()=>ev("let n=0;obj('striped-fish').parent.traverse(()=>n++);return n");
  const objects=await pieces();
  await tap(await duck());await tap(await bear());await advance(98);
  assert.ok(await seen('duck-suds'),'one hand can play both parts');
  await advance(305);
  await touch('Start',await bear());await touch('Move',await duck());
  await touch('End');await advance(31);
  assert.ok(await seen('foam-toss'),'a sweep toward Duck starts the game');
  await advance(339);
  assert.equal(await pieces(),objects,'reuse the same pool of foam');
  await tap(await part('plug',.63));await advance(84);
  assert.equal(await seen('striped-fish'),false);
  await follow(52);
  await arrived('toy3');
  console.log('Through both pipes and back, one- and two-hand foam replies, moving reflections');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await resize(640,360);
  await tap('plug');
  await follow(31);
  await arrived('toy2');
  await tap(await duck());await tap(await bear());await advance(109);
  assert.equal(await seen('foam-toss'),false);
  assert.ok(await seen('duck-suds'),'the game still ends with two hats');
  await room(33);
  await p.key('Enter');await advance(51);
  const quilt=await ev('xy(.49,1.21,1.59)');
  assert.equal(await ev('game.hit('+quilt+',true)'),'quilt');
  await tap(quilt);await advance(8);
  assert.ok(await seen('goodnight-kiss'),'pulling up the quilt says goodnight');
  await advance(112);
  await tap(await part('toy1',.69));await advance(4);
  assert.ok(await seen('goodnight-kiss'));
  await tap(await point(.09,.16));await advance(120);
  assert.ok(await seen('crescent'),'a wide pat keeps both friends asleep');
  assert.equal(await seen('goodnight-kiss'),false);
  await tap('crescent');await advance(11);
  assert.equal(await seen('crescent'),false,'the moon wakes everyone');
  await resize(1100,780);
  await p.key('Enter');await advance(51);
  assert.ok(await seen('crescent'));
  await p.key('Enter');await advance(11);
  assert.equal(await seen('crescent'),false,'wake with the keyboard too');
  await tap(await part('toy1',.76));
  assert.ok(await seen('crescent'));
  await touch('Start',await part('toy1',.83));
  await touch('Move',await point(.17,4.12));await touch('End');await advance(7);
  assert.equal(await seen('crescent'),false,'a big upward swipe wakes everyone');
  console.log('Reduced motion, small landscape phone, goodnight pat and deliberate wake');
  await room(52);
});
