#!/usr/bin/env node
/* Use the live stage clock and actual pointer hits to catch Duck.
 * Tap the little thief and leave the important handles underneath alone. */
import assert from 'node:assert/strict';
import {launchChrome,sleep} from '../playtest/lib/cdp.mjs';
import {build,serve,siteOf} from './lib/pages.mjs';
const site=siteOf('https://example.github.io/pranks');
process.env.VITE_GA_ID='off';
build(site);
const server=await serve(site);
const browser=await launchChrome();
try {
  const p=await browser.newPage({isolated:true});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {}; localStorage.setItem('pippop.quiet','1');
  `});
  const wait=s=>p.waitFor(s,{every:36,timeout:10000});
  const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const shot=async name=>{if(process.env.PLAY_PREVIEW)await p.screenshot('.smoke/'+process.env.PLAY_PREVIEW+'-'+name+'.png');};
  await p.setViewport(390,844,{mobile:true,scale:1});
  await p.goto(server.origin+site.BASE+'#/play/1');
  await wait('!!document.querySelector(".play-pocket")');
  await p.eval(`
    const entry=await import(document.querySelector('script[type=module][src]').src);
    window.game=Object.values(entry).find(x=>x?.toScreen && x?.renderer);
    window.find=name=>game.current.group.getObjectByName(name);
    window.thief=()=>find("little-theatre");
    window.advance=(n=1)=>{for(let i=0;i<n;i++)game.current.tick(0,.04)};
    window.point=o=>{const {x,y}=game.toScreen(o.localToWorld(o.position.clone().set(0,.56,0)));return [x,y]};
    window.caught=()=>thief()?.userData.act==="caught";
  `);
  for (const [id,n] of [[1,'crown'],[41,'house'],[17,'brick']]) {
    if (id!==1) {
      await p.eval('location.hash="#/play/'+id+'"');
      await wait('document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-pocket")');
    }
    await sleep(120);
    await p.eval('for(let i=0;i<245&&!thief()?.visible;i++) advance(); advance(16)');
    await wait('!!thief()?.visible');
    await shot(n+'-peek');
    await p.eval('advance(60)');
    await sleep(60);await shot(n+'-walk');
    await p.eval('advance(51)');
    await wait('thief().userData.act==="escape"');
    if(id===1)assert.ok(await p.eval('!!document.querySelector(".play-hand.tap")'),'the hand points to Duck during his pause');
    await shot(n+'-grab');
    await touch('Start',await p.eval('point(find("tiptoe"))'));
    await touch('End');
    assert.equal(await p.eval('caught()'),true,'catching Duck');
    await sleep(220);await shot(n+'-caught');
    await p.eval('advance(33)');
    await shot(n+'-return');
    await p.eval('advance(43)');
    assert.equal(await p.eval('thief().visible'),false);
    assert.deepEqual(p.exceptions,[]);
    console.log('Caught the thief and returned the stud in toy',id);
  }
  assert.ok(!await p.eval('localStorage.getItem("pippop.pats")||localStorage.getItem("pippop.play.village")'));
  console.log('Underlying toys left untouched');
  // The little house used to land on top of a toy or inside the floor.
  for(const id of [10,23,34,35,37,47]) {
    await p.eval('location.hash="#/play/'+id+'"');
    await wait('document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-pocket:enabled")');
    assert.ok(await p.eval('for(let i=0;i<600;i++){advance();if(thief()?.visible)return false;}return true;'),
      'leave the front of toy '+id+' clear');
  }
  // Start afresh with a single pat. The drawer should get its turn
  // before a long visit, even if the child never taps again.
  await p.eval('location.hash="#/play/17"');
  await wait('document.querySelector(".play-room")?.dataset.toy==="17" && !!document.querySelector(".play-pocket:enabled")');
  await touch('Start',[195,420]);await touch('End');
  assert.ok(await p.eval(`
    let found=false;
    for(let i=0;i<700;i++){
      advance();
      if(document.querySelector('.play-control-hint'))found=true;
      if(thief()?.visible)return found;
    }
    return false;
  `),'a first pat reveals the drawer before Duck visits');
  console.log('Clear landing areas and unhurried first pat');
  await p.eval('location.hash="#/play/9"');
  await wait('document.querySelector(".play-room")?.dataset.toy==="9" && !!document.querySelector(".play-pocket:enabled")');
  const pair=[[65,446],[325,448]];
  await touch('Start',...pair);
  await wait('find("finger-rainbow")?.visible');
  await sleep(270); await shot('ribbon');
  await touch('Move',[162,510],[162,269]);
  await sleep(160);
  assert.ok(await p.eval('find("finger-rainbow").geometry.attributes.position.array.every(Number.isFinite)'));
  await touch('Cancel');
  await wait('!find("finger-rainbow").visible');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await touch('Start',...pair);await sleep(120);
  assert.ok(await p.eval('!find("finger-rainbow").visible'));
  await touch('End');
  assert.deepEqual(p.exceptions,[]);
  console.log('Two-finger ribbon, cancellation and reduced motion');
  await p.eval('location.hash="#/play/1"');
  await wait('document.querySelector(".play-room")?.dataset.toy==="1" && !!document.querySelector(".play-pocket:enabled")');
  assert.ok(await p.eval(`
    for(let i=0;i<500;i++) {
      advance();
      if(thief()?.visible && document.querySelector(".play-hand.tap")) {
        document.querySelector(".play-surface").click();
        return caught();
      }
    }
    return false;
  `),'an assistive tap catches Duck during the reduced-motion hint');
  assert.deepEqual(p.exceptions,[]);
} finally {await browser.close();server.close();}
