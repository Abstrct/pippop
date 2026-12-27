#!/usr/bin/env node
// Carry real toy miniatures through fresh documents, drops and interrupted gestures.
import assert from 'node:assert/strict';
import {launchChrome,sleep} from '../playtest/lib/cdp.mjs';
import {build,serve,siteOf} from './lib/pages.mjs';
const site=siteOf('https://example.github.io/patch');
process.env.VITE_GA_ID='off';
build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
const server=await serve(site);
const browser=await launchChrome();
try {
  const p=await browser.newPage({isolated:true});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {}; localStorage.setItem('pippop.quiet','1');
  `});
  const wait=s=>p.waitFor(s,{every:40,timeout:11000});
  const tap=()=>p.clickSel('.play-pocket');
  const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const shot=async name=>{if (process.env.PLAY_PREVIEW)await p.screenshot('.smoke/'+process.env.PLAY_PREVIEW+'-'+name+'.png');};
  const view=async(w,h)=>{await p.setViewport(w,h,{mobile:true,scale:1});await sleep(260);};
  async function room(id,fresh=false) {
    if (fresh) {
      await p.goto('about:blank');
      await p.goto(server.origin+site.BASE+'#/play/'+id);
    } else await p.eval('location.hash="#/play/'+id+'"');
    await wait('!document.getElementById("boot") && document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-pocket:enabled")');
    await p.eval(`
      const entry=await import(document.querySelector('script[type=module][src]').src);
      window.game=Object.values(entry).find(x=>x?.toScreen && x?.renderer);
      window.find=name=>game.current.group.getObjectByName(name);
      window.thing=name=>find("keepsake-"+name);
      window.kind=()=>document.querySelector(".play-pocket").dataset.contains;
      window.point=o=>{const {x,y}=game.toScreen(o.getWorldPosition(o.position.clone()));return [x,y]};
      window.button=()=>{const r=document.querySelector('.play-pocket').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};
      window.advance=(n=1)=>{for(let i=0;i<n;i++)game.current.tick(0,.034)};
    `);
    await sleep(180);
  }
  const load=async kind=>{
    await tap();
    await wait('kind()==="'+kind+'" && !!thing("'+kind+'")');
    await sleep(675);
  };
  const release=async()=>{await tap();await wait('!kind()');};
  await view(390,844);
  await room(44,true);await shot('cart');await load('cone');await shot('carry');
  await room(35,true);
  assert.equal(await p.eval('kind()'),'cone');
  await shot('train');
  assert.ok(await p.eval(`
    advance(78);
    const hand=document.querySelector('.play-hand.sliding');
    return hand && Math.abs(new DOMMatrix(hand.style.transform).m41+31-button()[0])<5;
  `),'a full pocket demonstrates taking the toy out');
  await release();await sleep(670);await shot('passenger');
  const x=await p.eval('thing("cone").position.x');
  await p.eval('advance(120)');
  assert.ok(Math.abs(await p.eval('thing("cone").position.x')-x)>.125,'passenger must move');
  console.log('Ice cream rides the train after a full reload');
  await room(47);await load('flower');
  await room(20);
  await touch('Start',await p.eval('button()'));
  await touch('Move',[195,420]);await sleep(120);await touch('Cancel');
  await sleep(150);
  assert.equal(await p.eval('kind()'),'flower');
  await touch('Start',await p.eval('button()'));
  await touch('Move',[195,420]);await sleep(120);await touch('End');
  await wait('!kind()');await sleep(405);await shot('flower');
  assert.ok(await p.eval('thing("flower").position.z>1'));
  await room(25);await load('trumpet');await room(4);
  await release();await wait('find("musical-hiccup")?.visible');await sleep(230);await shot('hic');
  await p.eval('advance(95)');assert.equal(await p.eval('!!thing("trumpet")'),false);
  console.log('Duck holds a flower, Bear hiccups and a cancelled drag keeps the present');
  await room(42);await load('marble');
  await room(28);await release();await sleep(100);await shot('piano');
  const a=await p.eval('thing("marble").position.x');
  await p.eval('advance(21)');
  assert.ok(await p.eval('thing("marble").position.x')>a+1);
  await room(44);
  const centre=[196,385];
  await touch('Start',centre);await touch('Move',[177,202]);
  await touch('Move',await p.eval('button()'));await touch('End');
  await wait('kind()==="cone"');
  await room(8);await p.eval('advance(3)');
  const [px,py]=await p.eval('point(game.current.group.children[1].children.find(o=>o.userData.pick==="pocket"))');
  await p.click(px,py);await wait('!kind()');
  await room(41);
  await load('brick');
  for (const [w,h] of [[320,568],[844,390],[360,260],[1280,800]]) {
    await view(w,h);await shot('size'+w);
    assert.ok(await p.eval('const [x,y]=button(); return !!document.elementFromPoint(x,y)?.closest(".play-pocket")'),'reach pocket at '+w);
  }
  // Exercise every source and delivery. In particular, the musical
  // instruments have different numbers of mallets, keys and bells.
  await release();
  await view(375,667);
  for (let id=1;id<=49;id++) {
    if ([3,11,14,33,48,49].includes(id)) continue;
    await room(id);
    assert.ok(await p.eval(`
      const patch=document.querySelector('.play-pocket');
      patch.click();advance(22);
      const gift=thing(kind());
      if (!kind()||!gift?.parent||!gift.visible) return false;
      patch.click();
      for(let f=0;f<108;f++) {
        advance();
        if(!gift.position.toArray().every(Number.isFinite))return false;
      }
      return !kind();
    `),'give and take at toy '+id);
  }
  console.log('Every pocket can give and take a present');
  await room(12);
  const pig=await p.eval(`
    let target;
    game.current.group.traverse(o=>{if(o.userData.pick==="toy1")target=o});
    const {x,y}=game.toScreen(target.localToWorld(target.position.clone().set(0,.49,0)));
    return [x,y];
  `);
  await touch('Start',pig);await touch('Move',[180,192]);
  await touch('Move',await p.eval('button()'));await touch('End');
  await wait('kind()==="pig"');
  await room(35);await release();await shot('pig');
  assert.ok(await p.eval('!!thing("pig")'),'the actual passenger made the trip');
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(server.outside,[]);
  console.log('Marble plays the piano, drag to tuck, real tummy pocket and four screen sizes');
} finally {
  await browser.close();server.close();
}
