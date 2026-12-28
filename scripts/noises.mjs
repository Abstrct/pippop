#!/usr/bin/env node
/* A voice can travel by itself, join another, grow and go home.
 * Check what the child sees as well as the pitch reaching Web Audio. */
import assert from 'node:assert/strict';
import {playroom} from './lib/playroom.mjs';

await playroom('noises',29,async({p,ev,at,point,touch,tap,advance,resize,wait})=>{
  const hit=async key=>ev('game.hit(...pt("'+key+'"),true)');
  const flip=async()=>{
    await tap(await ev(`const button=game.current.pickables().find(m=>m.userData.pick==='switch');
      return xy(...button.getWorldPosition(button.position.clone()).toArray())`));
    await advance(55);
  };
  const move=async(...points)=>{
    await touch('Move',...points);
    await ev('await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  };
  const drag=async(a,b,cancel=false)=>{
    await touch('Start',await at(a));
    await move(await at(b));
    await touch(cancel?'Cancel':'End');await advance(51);
  };
  const masks=()=>ev('[0,1,2].map(i=>obj("snout"+i).visible)');
  const pieces=()=>ev('let n=0;obj("voice0").parent.traverse(()=>n++);return n');
  const begin=await pieces();
  const original=[false,false,false];
  await advance(159);
  assert.equal(await ev(`const hand=document.querySelector('.play-hand.sliding'),
      a=new DOMMatrix(hand.style.transform);return game.hit(a.e+31,a.f+11,true)`),'voice0');
  await drag('voice0','lips1',true);assert.deepEqual(await masks(),original);
  await drag('voice0','lips1');assert.deepEqual(await masks(),[true,true,false]);
  assert.equal(await ev('obj("duck-bill").visible'),false);
  await tap(await point(-3.95,.12));await advance(49);
  assert.deepEqual(await masks(),[true,true,false],'a missed foot leaves the voices alone');
  await drag('voice1','lips0');assert.deepEqual(await masks(),original);

  await flip();
  assert.deepEqual(await masks(),[true,true,true]);
  const cow=await ev('obj("snout2").geometry.uuid');
  await drag('voice2','lips0');
  assert.equal(await ev('obj("snout0").geometry.uuid'),cow);
  await drag('voice1','voice0');
  assert.equal(await ev('obj("snout0").geometry===obj("snout1").geometry && obj("ears0").geometry!==obj("ears1").geometry'),true);
  for(const i of [0,1,2])await tap('voice'+i);
  await advance(45);
  assert.deepEqual(await masks(),original);
  assert.equal(await ev('obj("duck-bill").visible'),true);

  await touch('Start',await at('lips0'));
  await move(await at('lips2'));await advance(3);
  assert.ok(await ev('[0,1,2].every(i=>obj("lips"+i).visible)'),'a fast brush sings the middle voice too');
  await touch('End');await advance(62);
  await touch('Start',await at('lips0'),await at('lips2'));await advance(3);
  assert.ok(await ev('obj("lips0").visible && obj("lips2").visible'));
  await touch('End');await advance(50);
  await touch('Start',await at('voice0'),await at('voice2'));
  await move(await point(-.38,3.91),await point(.38,3.91));
  await touch('End');await advance(54);
  assert.equal((await masks()).filter(Boolean).length,1,'two moving bubbles meet in midair');
  await flip();await flip();
  assert.deepEqual(await masks(),original);
  assert.equal(await pieces(),begin,'every voice and costume is recycled');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [w,h] of [[320,568],[740,320],[1180,800]]){
    await resize(w,h);
    for(let i=0;i<3;i++)assert.equal(await hit('voice'+i),'voice'+i,'large bubble tap target at '+w);
    await flip();await flip();
    await p.key('Enter');await advance(57);
    assert.deepEqual(await masks(),[true,true,false],'follow a bubble by keyboard at '+w);
    await flip();await flip();
    assert.deepEqual(await masks(),original);
  }
  await resize(390,844);

  // A silent output device, with the voice bank deliberately unavailable.
  // The pitch must also change for the instant, synthesised fallback.
  await ev(`
    const ask=window.fetch;
    window.fetch=async(url,...args)=>{
      if(String(url).endsWith('friends.mp3'))await new Promise(r=>window.download=r);
      return ask(url,...args);
    };
    const decode=BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData=async function(...args){
      const bank=await decode.apply(this,args);
      window.decoded=true;
      return bank;
    };
    window.pitches=[];window.rates=[];
    window.AudioContext=class extends OfflineAudioContext{
      constructor(){super(1,1,44100)}
      get state(){return 'running'}
      async resume(){}
      async suspend(){}
      async setSinkId(){}
      createBufferSource(){
        const v=super.createBufferSource();
        v.start=(_when,offset)=>{if(offset!==undefined)rates.push(v.playbackRate.value)};
        v.stop=()=>{};
        return v;
      }
      createOscillator(){
        const v=super.createOscillator();
        v.frequency.setValueCurveAtTime=curve=>pitches.push(curve[0]);
        v.stop=()=>queueMicrotask(()=>v.dispatchEvent(new Event('ended')));
        return v;
      }
    };
  `);
  await p.clickSel('button[aria-label=Sound]');
  const span=async(d,method)=>touch(method,await point(-d,5.39),await point(d,5.39));
  await span(.46,'Start');await advance(4);
  const width=await ev('obj("voice1").scale.x');
  await wait('pitches.length>0');
  await ev('await new Promise(r=>setTimeout(r,205))');
  await span(1.62,'Move');await advance(11);
  await wait('pitches.length>1');
  assert.ok(await ev('obj("voice1").scale.x')>width);
  const tones=await ev('pitches');
  assert.ok(tones.at(-1)<tones[0]*.74,'a stretched bubble has a deeper voice');
  await touch('End');await advance(36);
  await tap('voice1');await advance(33);
  await touch('Start',await at('voice1'));await advance(22);
  await advance(58);
  assert.ok(await ev('obj("voice1").scale.x')<width*.79);
  await ev('await new Promise(r=>setTimeout(r,205))');
  await touch('End');
  assert.ok(await ev('pitches.at(-1)>pitches[0]*1.2'),'a squeeze makes it squeak');
  await ev('download()');
  await wait('window.decoded');
  await ev('await new Promise(r=>setTimeout(r,205))');
  await tap('lips1');
  assert.ok(await ev('rates.at(-1)>1.5'),'the recording keeps the same squeeze after it loads');
  await p.clickSel('button[aria-label=Sound]');
});
