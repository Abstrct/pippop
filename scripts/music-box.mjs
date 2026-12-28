#!/usr/bin/env node
/* Drive the actual pieces in a guest playroom. A turn is six rows, so a
 * half-turn should visit three even if the input skips several frames. */
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('music-box',30,async({p,ev,tap,touch,advance,at,resize,wait})=>{
  const phase=()=>ev('obj("cylinder").rotation.x*6/Math.PI');
  const saved=()=>ev('JSON.parse(localStorage.getItem("pippop.music.pegs"))');
  const open=async id=>{
    await ev('location.hash="#/play/'+id+'"');
    await wait('document.querySelector(".play-room")?.dataset.toy === "'+id+
      '" && !!document.querySelector(".play-surface:not([aria-busy])")');
    await advance(3);
  };
  const settle=()=>ev('await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)');
  const middle=()=>ev(`
    const key=game.hit(...xy(0,2.611,.656),true);
    if(!key.startsWith("peg"))throw Error("Missing peg: "+key);
    return Math.floor(Number(key.slice(3))/5)
  `);
  const peg=(i,j)=>ev(`
    const k='peg'+${(j+12)%12*5+i};
    const hit=game.current.pickables().find(o=>o.userData.pick===k);
    const pos=xy(...hit.getWorldPosition(hit.position.clone()).toArray());
    if(game.hit(...pos,true)!==k)throw Error('Blocked '+k);
    return pos
  `);
  const arc=()=>ev(`
    const arm=obj('winder'),knob=obj('grip');
    return Array.from({length:9},(_,i)=>{
      const a=arm.rotation.z+i*Math.PI/4;
      const q=arm.position.clone().set(knob.position.x*Math.cos(a),knob.position.x*Math.sin(a),arm.position.z+knob.position.z);
      return xy(...arm.parent.localToWorld(q).toArray());
    });
  `);
  await wait('game.ok && !!document.querySelector("body > .hand")');
  await advance(165);
  assert.ok(await ev('!!document.querySelector(".play-hand.sliding")'),'a sweep invitation');
  const objects=await ev('count()');
  await touch('Start',await at('grip'));await advance(4);
  const stopped=await phase();
  await advance(72);
  assert.equal(await phase(),stopped,'resting a finger brakes playback');
  const circle=await arc();
  for(const i of [1,2,3,4,3,2,1,0]){
    await touch('Move',circle[i]);await settle();
    assert.ok(Math.abs(await phase()-stopped+i*.75)<.16,'crank followed a reversal over the angle seam');
  }
  await touch('Cancel');await advance(50);
  assert.ok(await phase()>stopped+.3,'cancel releases the brake');
  assert.equal(await saved(),null,'winding leaves the pattern alone');
  const start=await phase();
  await tap('grip');await advance(12);
  assert.ok(await phase()>start+.66,'a quick tap winds it up');
  console.log('Brake, reverse, return and wind up');

  const j=await middle(), high=(j+1)%12;
  const a=await peg(0,j),b=await peg(4,j),c=await peg(4,high),d=await peg(0,high);
  await touch('Start',a,c);await advance(3);
  assert.ok(await ev(`obj('strike0').visible && obj('strike4').visible &&
    obj('music-bear').position.y>.3 && obj('music-duck').position.y>.3`),
    'two matching pictures and dancing passengers');
  await touch('Move',b,d);await settle();await advance(18);
  await touch('Move',a,c);await settle();
  assert.ok(await ev(`[1,2,3].every(i=>obj('strike'+i).visible)`),'retracing plays the occupied seats again');
  await touch('End');
  const painted=await saved();
  assert.equal(painted.length,12);
  assert.equal(painted[j],31);
  assert.equal(painted[high],31,'retracing a sweep keeps every colour');
  await tap(await peg(2,j));
  assert.equal((await saved())[j],27,'pat out the middle peg');
  await tap(await peg(2,j));
  assert.deepEqual(await saved(),painted,'put it back');
  const roll=await peg(2,j);
  await touch('Start',roll);await advance(2);
  const before=await phase();
  await touch('Move',[roll[0],roll[1]-111]);await settle();
  assert.ok(await phase()<before-2,'pull the drum back');
  await touch('End');await advance(36);
  assert.ok(await phase()<before-2.3,'the drum continues in the chosen direction');
  assert.deepEqual(await saved(),painted,'rolling does not erase a peg');
  console.log('Two simultaneous brushes, retracing, tap edits and direct rolling');

  const path=await arc();
  await touch('Start',path[0]);
  const k=await middle(),stamp=await peg(3,k);
  await touch('Start',path[0],stamp);
  for(const i of [1,2,3,4]){
    await touch('Move',path[i],stamp);await settle();
  }
  await touch('End');
  const chain=await saved();
  for(let i=0;i<4;i++)assert.ok(chain[(k-i+12)%12]&8,'hold one peg and wind a chain');
  const bear=await at('music-bear'),duck=await at('music-duck');
  await touch('Start',bear,duck);
  await touch('Move',[bear[0]+40,bear[1]-56],[duck[0]-40,duck[1]-57]);await advance(35);
  assert.ok(await ev(`obj('music-bear').position.y>.7 && obj('music-duck').position.y>.7`),'lift both figures');
  await touch('Cancel');await advance(20);
  assert.deepEqual(await saved(),chain,'the passengers dance without changing the pattern');
  assert.equal(await ev('count()'),objects,'bounded effects');
  await open(29);await open(30);
  // Brake before projecting the peg. A frame between measuring and
  // touching a moving drum can put the adjacent row under the finger.
  const brake=await at('grip');
  await touch('Start',brake);
  const key=await middle(),expected=chain.slice();
  expected[key]^=8;
  await touch('Start',brake,await peg(3,key));
  await touch('End');await advance(2);
  assert.deepEqual(await saved(),expected,'returning restores every row');
  console.log('Two-handed winding, passengers and saved creation');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});await settle();
  const keyPress=async()=>{await p.key('Enter');await advance(49);};
  for(const [w,h] of [[320,568],[740,360],[1100,780]]){
    await resize(w,h);
    assert.deepEqual(await ev(`['grip','winder','music-bear','music-duck'].map(k=>game.hit(...pt(k),true))`),
      ['wind','wind','toy0','toy1'],'reachable at '+w);
    await touch('Start',await peg(1,await middle()));await advance(4);
    assert.ok(await ev(`!obj('strike1').visible && obj('music-bear').position.y<.26`),
      'quiet feedback without flight or jumping');
    await touch('Cancel');await advance(4);
    await keyPress();
    const pattern=await saved();
    const from=await phase();
    await keyPress();
    assert.ok(await phase()>from+5,'keyboard follows the crank arrows');
    assert.deepEqual(await saved(),pattern,'keyboard can wind the crank');
  }
});
