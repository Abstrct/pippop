#!/usr/bin/env node
/* One child's afternoon. Exercise the real drawer, route changes and pick
 * volumes in a fresh guest profile. No account or shared action is needed. */
import assert from 'node:assert/strict';
import {playroom} from './lib/playroom.mjs';

await playroom('together',47,async({p,ev,tap,advance,resize,touch,wait})=>{
  const click=s=>p.clickSel(s);
  const pocket=()=>click('.play-pocket');
  const lip=()=>ev('centre(".play-pocket")');
  const ready=async id=>{
    await wait('document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-surface:not([aria-busy])")');
    if(id<48 && id!==33)await wait('!!document.querySelector(".play-pocket:enabled")');
    await advance(8);
  };
  const go=async id=>{await ev('location.hash="#/play/'+id+'"');await ready(id);};
  const visit=async id=>{
    await click('.play-choose');
    assert.equal(await ev('document.querySelector(".play-visit")?.dataset.visit'),String(id));
    await click('.play-visit');
    await ready(id);
  };
  await ev(`
    window.centre=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};
    window.held=()=>document.querySelector(".play-pocket")?.dataset.contains;
    window.seat=()=>document.querySelector(".play-pocket")?.dataset.aboard;
    window.pick=(name,y=0)=>{
      let o;game.current.group.traverseVisible(m=>{if(m.userData.pick===name)o=m});
      const p=game.toScreen(o.localToWorld(o.position.clone().set(0,y,0)));return [p.x,p.y];
    };
  `);
  await ready(47);
  await resize(320,568);
  await advance(42);
  await touch('Start',await ev('pick("pot0",2.8)'));
  await touch('Move',await lip());await touch('End');await advance(42);
  assert.equal(await ev('held()'),'carrot');
  await visit(44);
  assert.ok(await ev('!!obj("shaker-crop-0")'));
  await pocket();await advance(39);
  // Depart at contact, before the decorated miniature reaches the stitching.
  await visit(35);
  await wait('held()==="cone" && !!obj("garnish-0")');
  await pocket();await advance(105);
  assert.equal(await ev('seat()'),'cone');
  await touch('Start',await lip());await touch('Move',[155,262]);await touch('Cancel');
  await advance(4);
  assert.equal(await ev('seat()'),'cone');
  await touch('Start',await ev('pt("keepsake-cone")'));await advance(5);
  await touch('Cancel');await advance(51);
  assert.deepEqual(await ev('[!!held(),seat()]'),[false,'cone']);
  await visit(50);
  await wait('!!obj("express-engine").getObjectByName("garnish-0")');
  await p.key('Enter');await advance(69);
  assert.ok(await ev('!obj("express-engine").parent.visible'));
  await visit(18);
  await wait('held()==="cone" && !!obj("garnish-0")');
  await ev(`const b=document.querySelector('.play-pocket');b.click();
    window.lick=0;
    for(let i=0;i<218;i++){
      advance(1);
      const tip=obj('little-lick');
      if(tip.visible)lick=Math.max(lick,tip.scale.y);
    }`);
  assert.ok(await ev('lick>0 && lick<.12'),'the lick stays inside Bear’s muzzle');
  assert.ok(await ev('obj("bear-heart").visible && !held()'));
  await visit(33);
  await p.key('Enter');await advance(126);
  assert.ok(await ev('!!obj("quilt-heart")'));
  console.log('Carrot → sundae → Train → Express → thank-you heart → quilt');

  // Bring dessert a second time, with a passenger already aboard.
  await go(35);await pocket();await advance(44);await pocket();await advance(75);
  assert.equal(await ev('seat()'),'train');
  await go(44);await pocket();await advance(45);await visit(35);
  await pocket();await advance(94);
  assert.deepEqual(await ev('[held(),seat()]'),['train','cone']);
  await visit(50);await visit(18);
  assert.equal(await ev('held()'),'cone');
  await pocket();await advance(215);
  await go(35);
  assert.deepEqual(await ev('[!!held(),seat()]'),[false,'train']);
  console.log('A full train swaps its passengers without losing either present');

  await go(20);await pocket();await advance(46);await pocket();await advance(50);
  assert.equal(await ev('seat()'),'duck');
  await go(47);await pocket();await advance(60);
  assert.equal(await ev('held()'),'flower');
  await go(31);
  assert.equal(await ev('seat()'),'duck');
  assert.ok(await ev('!!obj("keepsake-flower") && !!obj("keepsake-duck")'));
  await pocket();await advance(95);
  assert.deepEqual(await ev('[held(),seat()]'),['duck','flower']);
  await go(38);
  await touch('Start',await ev('pt("keepsake-flower")'));await advance(3);
  assert.ok(await ev('obj("keepsake-flower").scale.x>obj("keepsake-flower").scale.y'));
  await touch('Cancel');await advance(80);
  assert.deepEqual(await ev('[held(),seat()]'),['duck','flower']);
  await tap(await ev('pt("keepsake-flower")'));await advance(95);
  assert.deepEqual(await ev('[held(),seat()]'),['flower','duck']);
  await go(4);await pocket();await advance(121);
  await go(38);
  assert.equal(await ev('seat()'),'duck');
  await tap(await ev('pt("keepsake-duck")'));
  await advance(48);
  assert.equal(await ev('held()'),'duck');
  await go(34);await pocket();await advance(43);await go(19);
  assert.equal(await ev('held()'),'duck','a borrowed item survives a quick exit');
  await pocket();await advance(160);
  assert.equal(await ev('held()'),'duck');
  console.log('Moving passenger, Duck’s three visits and interrupted returns');

  await resize(375,667);
  await click('.play-choose');await click('.play-pages button[aria-label="Make"]');
  await click('.play-book');await wait('!!document.querySelector(".book-return")');
  await click('#book-tab-5');await wait(`!!document.querySelector('.wcard[data-toy="14"]')`);
  await ev(`document.querySelector('.wcard[data-toy="14"]').scrollIntoView({block:'nearest',behavior:'instant'})`);
  await click('.wcard[data-toy="14"]');
  await click('.book-show');
  await wait('location.hash==="#/play/show-14" && !!document.querySelector(".play-return")');
  await click('.play-return');
  await wait('!!document.querySelector(".book-return") && !!document.querySelector(".picked")');
  await wait(`const r=document.querySelector(".picked").getBoundingClientRect(),page=document.querySelector(".book-page").getBoundingClientRect();
    return r.top>=page.top-1 && r.bottom<=page.bottom+1`);
  await click('.book-return');
  await wait('!!document.querySelector(".play-drawer:not([hidden]) .play-pages [aria-pressed=true]")');
  assert.equal(await ev('document.querySelector(".play-pages [aria-pressed=true]").getAttribute("aria-label")'),'Make');
  await p.key('Escape');await ready(19);
  console.log('Book → Digger → Show → visible Digger → same drawer page → same toy');

  // The global triangle still starts Tickles, even if the trip began
  // in Tickles. Only the little four squares should reopen the drawer.
  await go(4);await click('.play-choose');await click('.play-book');
  await wait('!!document.querySelector(".book-return")');
  await click('.play-launch');await ready(4);
  assert.ok(await ev('document.querySelector(".play-drawer").hidden'));
  await click('.play-choose');await click('.play-book');
  await wait('!!document.querySelector(".book-return")');
  await click('.book-return');
  await wait('!!document.querySelector(".play-drawer:not([hidden]) .play-visit")');
  assert.equal(await ev('document.querySelector(".play-visit").dataset.visit'),'18');
  await p.key('Escape');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await ev('localStorage.setItem("pippop.music.pegs",JSON.stringify(Array(12).fill(1)))');
  await go(48);await tap(await ev('pick("play")'));await advance(6);
  assert.ok(await ev(`const lit=[];game.current.group.traverseVisible(o=>{if(o.name==='footlight' && o.material.color.getHex()===0xff8309)lit.push(o)});return lit.length===4`));
  await advance(300);
  assert.deepEqual(await ev('JSON.parse(localStorage.getItem("pippop.music.pegs"))'),Array(12).fill(1));
  await go(47);
  console.log('Puppet lights follow the stored peg pattern on mute without editing it');
});
