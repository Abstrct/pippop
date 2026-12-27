#!/usr/bin/env node
/* Ride through real creations. Verify that local stamps leave the originals
 * alone and that fingers and keys can start another journey. */
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('express',50,async({p,ev,tap,touch,advance,wait,resize})=>{
  const town=[[0,1,3,2],[],[1,4],[5],[7,6]];
  const open=async n=>{
    await ev('location.hash="#/play/'+n+'"');
    await wait('document.querySelector(".play-room")?.dataset.toy === "'+n+
      '" && !!document.querySelector(".play-surface:not([aria-busy])")');
  };
  const point=(x,y,z=0)=>ev('xy('+x+','+y+','+z+')');
  const button=name=>ev('button("'+name+'")');
  const board=async()=>{await tap(await point(0,1,2));assert.ok(await ev('prop("track").visible'));};
  await ev(`
    window.prop=name=>obj('express-'+name);
    window.button=key=>{
      const k=game.current.pickables().find(m=>m.userData.pick===key);
      const p=game.toScreen(k.getWorldPosition(k.position.clone()));
      if(game.hit(p.x,p.y,true)!==key)throw Error('Blocked '+key);
      return [p.x,p.y];
    };
    window.easel=()=>{
      let page;
      game.current.group.traverse(o=>{
        const c=o.material?.map?.image;
        if(c instanceof HTMLCanvasElement && c.width===768 && c.height===442)page=c;
      });
      return page;
    };
    localStorage.setItem('pippop.play.village','${JSON.stringify(town)}');
  `);
  await advance(165);
  assert.ok(await ev('!!document.querySelector(".play-hand.tap")'),'an invitation to board');
  await open(11);
  await touch('Start',await point(-2,3));
  await touch('Move',await point(2,4.1));await touch('End');
  await advance(8);
  await ev('window.original=easel().toDataURL();window.drawing=easel()');
  await open(50);await advance(30);
  const initial=await ev('count()');
  await touch('Start',await point(-2.37,2.71,1));
  await touch('Move',await point(-.2,2.72,1));await advance(3);
  assert.ok(await ev('prop("engine").position.x>.2'));
  await touch('Cancel');await advance(5);
  assert.ok(await ev('!prop("cab").visible && prop("engine").position.x===0'));
  await touch('Start',await point(-1.8,1.4));
  await touch('Move',await point(2,1.4));await touch('End');await advance(22);
  assert.ok(await ev('prop("cab").visible && prop("track").visible'));
  assert.ok(await ev(`
    const sheet=prop('postcard').material.map.image;
    const copy=document.createElement('canvas');
    copy.width=sheet.width; copy.height=sheet.height;
    copy.getContext('2d').drawImage(drawing,0,0,copy.width,copy.height);
    window.postcard=sheet; window.firstPrint=sheet.toDataURL();
    return sheet!==drawing && firstPrint===copy.toDataURL();
  `),'the route uses a copy of the actual page');
  await touch('Start',await button('whistle'));
  await touch('Move',await point(2.89,2.8,1));await advance(7);
  assert.ok(await ev('prop("steam").visible && button("whistle")[1] > xy(2.89,3.682,1)[1]'));
  await touch('Cancel');await advance(3);
  assert.ok(await ev('!prop("steam").visible'));
  await tap(await point(2.863,5.32,1.22));
  assert.ok(await ev('prop("steam").visible'),'tap the bell above the ring');
  await tap(await button('platform'));
  assert.equal(await ev('prop("steam").visible'),false,'no steam frozen over the engine');
  await board();
  console.log('Board, interrupted wheel and whistle, picture copied from the easel');

  await tap(await button('village'));
  assert.deepEqual(await ev('Array.from({length:5},(_,i)=>prop("tower"+i).children.length)'),[4,1,2,1,2]);
  await tap(await point(0,2.5));
  assert.ok(await ev('prop("tower2").visible && prop("tower2").position.y>1.67'));
  assert.deepEqual(await ev('JSON.parse(localStorage.getItem("pippop.play.village"))'),town);
  await board();
  await tap(await button('paint'));
  await tap(await point(-1.35,3.437));
  await touch('Start',await point(-2.51,3));
  await touch('Move',await point(1.95,3.72));await touch('End');
  assert.ok(await ev('postcard.toDataURL()!==firstPrint && original===drawing.toDataURL()'));
  await board();
  await tap(await button('garden'));
  await touch('Start',await point(-2.9,3.08));
  await touch('Move',await point(2.9,3.1));await touch('End');await advance(38);
  assert.ok(await ev('prop("plant0").visible && prop("plant0").children[0].scale.y>1.44'));
  await board();
  assert.ok(await ev('Array.from({length:5},(_,i)=>prop("plant"+i)).some(plant=>plant.visible)'));
  console.log('Real village, private stamps, sweep across all flowers and carry garden back on board');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await resize(568,320);
  await advance(5);
  const tie=()=>ev('prop("ties").instanceMatrix.array.slice(0,16).join()');
  const parked=await tie();
  await advance(35);
  assert.equal(await tie(),parked,'no automatic scrolling');
  await touch('Start',await point(0,2.64));
  await touch('Move',await point(-1.4,3.76));await touch('End');await advance(4);
  assert.notEqual(await tie(),parked,'the hand can still drive');
  assert.ok(await ev('prop("track").matrix.elements[4]<-.15'),'a sideways swipe steers the rails');
  for(let i=0;i<3;i++){
    await tap(await button('platform'));await advance(3);
    assert.equal(await ev('prop("cab").visible'),false);
    await p.key('Enter');await advance(2);
    assert.equal(await ev('prop("cab").visible'),true);
    await tap(await button('garden'));await advance(4);
    await board();
  }
  assert.equal(await ev('count()'),initial,'new trips reuse the same objects');
  await open(11);await advance(2);
  assert.ok(await ev('original===easel().toDataURL()'),'the original drawing survives');
  await open(50);await advance(8);
  console.log('Reduced motion, manual travel, keyboard boarding, repeated trips and original art restored');
});
