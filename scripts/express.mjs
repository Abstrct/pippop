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
  const tie=()=>ev('prop("ties").instanceMatrix.array.slice(0,16).join()');
  const stamps=()=>ev('["village","paint","garden"].filter(k=>prop("stamp-"+k).visible)');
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
  // The shared hand can mount after the play surface on a cold start.
  await wait('game.ok && !!document.querySelector("body > .hand")');
  assert.ok(await ev('advance(165);return !!document.querySelector(".play-hand.tap")'),'an invitation to board');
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

  const glass=await point(0,2.94);
  await touch('Start',glass);await advance(4);
  const moving=await tie();
  await advance(37);
  assert.notEqual(await tie(),moving,'a resting finger runs the train');
  assert.ok(await ev('new Set(prop("ties").instanceColor.array).size>6'),'rainbow rails');
  await touch('Start',glass,await button('whistle'));
  await touch('Move',await point(-1.6,2.94),await point(2.89,2.71));await advance(14);
  assert.ok(await ev('prop("steam").visible && prop("track").matrix.elements[4]<-.15'),
    'one hand pulls while another steers');
  await touch('Cancel');await advance(5);
  assert.ok(await ev('!prop("steam").visible && new Set(prop("ties").instanceColor.array).size===3'));
  await touch('Start',await button('paint'));await touch('Move',await button('village'));
  await touch('Cancel');await advance(5);
  assert.ok(await ev('prop("track").visible'),'an interrupted key never takes a trip');
  assert.deepEqual(await stamps(),[]);
  console.log('Press to drive, steer while whistling and cancel a trip');

  await touch('Start',await button('village'));
  await touch('Move',await button('paint'));
  await touch('Move',await button('village'));
  await touch('End');await advance(2);
  assert.deepEqual(await ev('Array.from({length:5},(_,i)=>prop("tower"+i).children.length)'),[4,1,2,1,2]);
  assert.ok(await ev('!prop("reboard").visible'));
  await tap(await point(0,2.5));
  assert.ok(await ev('prop("tower2").visible && prop("tower2").position.y>1.67'));
  assert.ok(await ev('prop("flag2").visible && prop("reboard").visible'));
  await tap(await point(0,2.5));
  assert.ok(await ev('!prop("flag2").visible'),'another pat lowers the same flag');
  const row=await Promise.all([-2,-1,0,1,2].map(i=>point(i*1.428,2.82,.631)));
  await touch('Start',...row);await touch('End');await advance(68);
  assert.ok(await ev('Array.from({length:5},(_,i)=>prop("flag"+i)).every(f=>f.visible)'),
    'the five towers can fly their colours together');
  assert.deepEqual(await ev('JSON.parse(localStorage.getItem("pippop.play.village"))'),town);
  await tap(await point(-3,.868,1.352));
  assert.deepEqual(await stamps(),['village'],'tap an arrow to re-board');
  await tap(await button('paint'));
  assert.ok(await ev('prop("brush").visible && !prop("reboard").visible'));
  await tap(await point(-1.35,3.437));
  // Stamp both corners at once. A third hand cannot steal the engine.
  const stampsAt=()=>ev(`
    const g=postcard.getContext('2d');
    return [-2,2].map(x=>Array.from(g.getImageData((x+4)*80,(5.538-3)*80,1,1).data));
  `);
  // A slow brush can move less than one world pixel between inputs.
  // Keep the paint continuous well past the initial star stamp.
  const sample=()=>ev("Array.from(postcard.getContext('2d').getImageData(328,137,1,1).data)");
  const beforeSlow=await sample();
  const [x0,y0]=await point(-.6,3.82),[x1,y1]=await point(.26,3.82);
  await touch('Start',[x0,y0]);
  for (let n=1;n<=72;n++) await touch('Move',[x0+(x1-x0)*n/72,y0+(y1-y0)*n/72]);
  await touch('End');
  assert.notDeepEqual(await sample(),beforeSlow,'slow brush reaches the end of its stroke');
  const startInk=await stampsAt();
  const ink=[await point(-2,3),await point(2,3)];
  await touch('Start',...ink,await button('depart'));
  await touch('Move',await point(-2,4.27),await point(2,4.27),await button('depart'));
  await touch('End');await advance(34);
  const endInk=await stampsAt();
  assert.notDeepEqual(startInk[0],endInk[0]);
  assert.notDeepEqual(startInk[1],endInk[1]);
  assert.notDeepEqual(endInk[0],endInk[1],'each brush has a colour');
  assert.ok(await ev('!prop("track").visible && prop("reboard").visible && !prop("brush").visible'));
  assert.ok(await ev('postcard.toDataURL()!==firstPrint && original===drawing.toDataURL()'));
  await board();
  assert.deepEqual(await stamps(),['village','paint']);
  assert.equal(await ev('count()'),initial,'boarding and painting reuse the same objects');
  assert.ok(await ev('!prop("plant0")'),'the garden stays off the first boarding path');
  await tap(await button('garden'));
  const grown=await ev('count()');
  const flowers=await ev(`
    let n=0;
    for (let i=0;i<5;i++) prop("plant"+i).traverse(()=>n++);
    return n;`);
  assert.equal(grown,initial+flowers,'the first garden stop adds only its five plants');
  await touch('Start',await point(-2.9,3.08));
  await touch('Move',await point(2.9,3.1));await touch('End');await advance(38);
  assert.ok(await ev('prop("plant0").visible && prop("plant0").children[0].scale.y>1.44'));
  await board();
  assert.ok(await ev('Array.from({length:5},(_,i)=>prop("plant"+i)).some(plant=>plant.visible)'));
  assert.deepEqual(await stamps(),['village','paint','garden']);
  console.log('Real village, private stamps, sweep across all flowers and carry garden back on board');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await resize(568,320);
  await advance(5);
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
  assert.equal(await ev('count()'),grown,'new trips reuse the same objects');
  await open(11);await advance(2);
  assert.ok(await ev('original===easel().toDataURL()'),'the original drawing survives');
  await open(50);await advance(8);
  console.log('Reduced motion, manual travel, keyboard boarding, repeated trips and original art restored');
  // Repeat without choosing an object by name. Enter follows only the
  // very same hand that's drawn for someone using the screen.
  const enter=async()=>{await p.key('Enter');await advance(46);};
  await enter();
  assert.ok(await ev('prop("track").visible'));
  await enter();await enter();
  for(const station of ['village','paint','garden']) {
    await enter();
    assert.ok(await ev('!prop("track").visible && !prop("reboard").visible'));
    await enter();
    assert.ok(await ev('prop("reboard").visible'));
    await enter();
    assert.ok((await stamps()).includes(station),'follow the hand through '+station);
  }
  await enter();
  assert.ok(await ev('!prop("cab").visible'));
  await enter();
  assert.deepEqual(await stamps(),[],'the next round starts afresh');
  assert.ok(await ev('original===drawing.toDataURL()'));
  console.log('Whole trip by following the hand, including the final return to Duck');
});
