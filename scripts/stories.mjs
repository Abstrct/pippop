#!/usr/bin/env node
/* Exercise the pieces whose friends can move between rooms. Use real touches
 * on the running game, including reversal, cancellation and interrupted turns. */
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('stories',19,async ({p,ev,point,touch,tap,advance,wait,resize})=>{
  await p.send('Network.setBypassServiceWorker',{bypass:true});
  const visit=async n=>{
    await ev('location.hash="#/play/'+n+'"');
    await wait('document.querySelector(".play-room")?.dataset.toy==="'
      +(typeof n==='number'?n:48)+'" && document.querySelector(".play-surface:not([aria-busy])")');
    await advance(6);
  };
  await ev(`
    window.piece=key=>{
      let hit;
      game.current.group.traverse(o=>{if(!hit && o.userData.pick===key)hit=o;});
      if(!hit)throw Error('Missing '+key);
      return hit;
    };
    window.anchor=key=>{
      const o=piece(key);
      return xy(...o.getWorldPosition(o.position.clone()).toArray());
    };
    window.actors=()=>[0,1,2].map(i=>piece('player'+i).children.filter(o=>o.isGroup&&o.visible).length);
  `);
  const pos=key=>ev('anchor("'+key+'")');
  const pat=async key=>tap(await pos(key));
  const flip=()=>ev('piece("flip").rotation.x');
  const handle=await point(3.14,2.91);
  await touch('Start',handle);
  await touch('Move',await point(1.38,4.75));await advance(28);
  assert.ok(await flip() < -2);
  await touch('Move',handle);await touch('End');await advance(48);
  assert.ok(await flip() > -1,'pull back to undo');
  await touch('Start',handle);
  await touch('Move',await point(1.1,4.66));
  await touch('Cancel');await advance(42);
  assert.ok(await flip() > -1);
  await tap(handle);await advance(52);
  assert.ok(await flip() < -3);
  const angle=()=>ev('piece("work1").rotation.z');
  const was=await angle();
  await touch('Start',await pos('work0'),await pos('work2'));
  await touch('Move',await point(-1,3),await point(1,1.9));await touch('End');await advance(12);
  assert.notEqual(was,await angle());
  await tap(handle);await advance(50);assert.ok(await flip() > -1);
  console.log('Underneath · both sides, reversing a turn, cancellation and two hands on the wheels');

  await visit(21);
  const original=await pos('bump0');
  const flower=()=>ev('piece("bump0").position.toArray()');
  const origin=await flower();
  await touch('Start',original);
  await touch('Move',await point(-3,2));await advance(3);
  assert.notDeepEqual(origin,await flower());
  await touch('Cancel');await advance(6);
  assert.deepEqual(origin,await flower());
  const start=await Promise.all(['bug0','bug1','bug2','bump0','bump1'].map(pos));
  await touch('Start',...start);
  const ends=[[-1.88,2.84],[1.257,4.39],[.14,1.182],[-3.137,4.54],[3.04,2.34]];
  const targets=await Promise.all(ends.map(v=>point(...v)));
  await touch('Move',...targets);await touch('End');await advance(56);
  for(const [i,key] of ['bug0','bug1','bug2','bump0','bump1'].entries()){
    const [x,y]=await ev('piece("'+key+'").position.toArray()');
    assert.ok(Math.hypot(x-ends[i][0],y-ends[i][1])<.15,'independent '+key+' at '+[x,y]);
  }
  const flowers=await ev('obj("garden-trail").count');
  assert.ok(flowers>=4 && flowers<=15);
  await advance(161);
  assert.equal(await ev('obj("garden-trail").count'),0);
  console.log('Garden · all five pieces at once, interrupted drags, growing and clearing the trail');

  await visit(28);
  const key=i=>ev('const a=game.current.pickables().find(m=>m.userData.pick==="'
    +i+'");return xy(...a.getWorldPosition(a.position.clone()).toArray())');
  const symbols=()=>ev('Array.from({length:8},(_,i)=>obj("piano-note-"+i)).filter(o=>o.visible).length');
  await tap(await key('switch'));await advance(80);
  assert.equal(await symbols(),0,'automatic march leaves room for a hand');
  await tap(await key('switch'));await advance(58);
  const endsOfKeys=await Promise.all([0,7].map(key));
  await touch('Start',endsOfKeys[0]);await touch('Move',endsOfKeys[1]);await touch('End');
  await advance(2);
  assert.equal(await symbols(),8,'answer even a single fast swipe with sound off');
  await advance(60);
  assert.equal(await symbols(),0);
  await visit(42);
  await tap(await point(0,2.4));
  const beads=()=>ev('[obj("marble-rims").count,obj("marble-trail").count]');
  let best=0;
  for(let i=0;i<20;i++) {
    await advance(3);
    const [balls,trail]=await beads();
    assert.ok(balls<=22 && trail<=balls*3);
    best=Math.max(best,trail);
  }
  assert.ok(best>0);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await tap(await point(0,2.4));await advance(23);
  const [balls,trail]=await beads();
  assert.ok(balls>0 && !trail);
  await visit(28);await tap(await key(3));
  const note=()=>ev('obj("piano-note-3").position.toArray()');
  const place=await note();await advance(15);
  assert.equal(await symbols(),1);assert.deepEqual(await note(),place);
  await p.emulateMedia({'prefers-reduced-motion':'no-preference'});
  console.log('Quiet play · eight-key sweep, visible marble motion and reduced-motion alternatives');

  await ev('localStorage.setItem("pippop.play.factory","[2,-1,0]")');
  await visit(48);
  const guest=()=>ev('!!obj("animal-puppet")?.visible');
  assert.ok(!await guest());
  assert.ok(!p.requests.some(r=>/factory-(parts|puppet)/.test(r.url)),'no guest download');
  await visit(51);
  for(const name of ['head','body','feet']){
    await pat('factory-'+name); await advance(23);
  }
  // Keep the optional actor in transit until the curtain and controls work.
  let request;
  const stop=p.on('Fetch.requestPaused',event=>{request=event.requestId;});
  await p.send('Fetch.enable',{patterns:[{urlPattern:'*/factory-puppet-*.js'}]});
  await visit(48);
  assert.ok(!await guest());
  assert.deepEqual(await ev('actors()'),[1,1,1]);
  await pat('player1');
  assert.ok(request,'optional guest requested');
  await p.send('Fetch.continueRequest',{requestId:request});
  await p.send('Fetch.disable');stop();
  await advance(62);
  assert.ok(!await guest(),'never swap an actor after the child has picked it up');
  await visit(19);await visit(48);
  const onStage=async()=>{
    await wait('!!obj("animal-puppet")?.visible');
    assert.ok(await guest());
    assert.equal(await ev('obj("animal-puppet").parent.userData.pick'),'player1');
    assert.deepEqual(await ev('obj("animal-puppet").children.map(o=>o.name)'),
      ['puppet-head-1','puppet-body-1','puppet-feet-1']);
    assert.deepEqual(await ev('actors()'),[1,1,1]);
  };
  await onStage();
  await touch('Start',await point(0,2.35));
  for(let i=1;i<=11;i++){
    await touch('Move',await point(i*.12,2.35+.082*i));await advance(3);
  }
  await touch('End');await advance(40);
  await pat('play');await advance(32);
  assert.ok(await ev('piece("player1").position.x')>.25,'replay the child’s take');
  await advance(198);
  await pat('curtain');await advance(78);
  assert.deepEqual(await ev('actors()'),[1,1,1]);
  assert.ok(!await guest());
  await visit(21);await visit(48);
  assert.ok(!await guest(),'the chosen cast takes precedence');
  await resize(720,330);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(let i=0;i<8;i++){
    await pat('curtain');await advance(4);
    assert.deepEqual(await ev('actors()'),[1,1,1]);
  }
  await onStage();
  await visit(19);await visit('show-11');
  assert.ok(!await guest(),'visiting from the shelf');
  for(let i=0;i<8;i++){await pat('curtain');await advance(4);}
  await visit(19);await visit(48);await onStage();
  console.log('Show · real creation, replay, rotating cast, saved choices and shelf leads');
  await visit(19);
});
