#!/usr/bin/env node
/* Play the guest rooms with an offline fixture. No roster, account,
 * wallet setup, motion sensor, microphone or signed action is needed. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/guest');
process.env.VITE_GA_ID = 'off';
process.env.VITE_LCD_URL = 'https://toy.invalid';
build(site, { reuse: !!process.env.SMOKE_NO_BUILD });
const server = await serve(site);
// Keep the real Web Audio graph and use Chrome's headless output device.
const browser = await launchChrome({extraArgs:['--disable-audio-output']});
let status = 1;
try {
  const page = await browser.newPage({ isolated:true });
  const jars = Array.from({ length:22 }, (_,i) => ({ id:'4-'+(i+1), guildId:'0-'+(i+1), defaultCommission:'.2' }));
  let release;
  const loaded = new Promise(resolve => { release = resolve; });
  await page.emulateMedia({ 'prefers-reduced-motion':'reduce' });
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.WebSocket = class {}'});
  page.on('Fetch.requestPaused', async ({requestId,request}) => {
    const path = new URL(request.url).pathname;
    if (path.endsWith('/reactor')) await loaded;
    const data = path.endsWith('/reactor') ? { Reactor:jars }
      : path.includes('/reactor/') ? { gridAttributes:{ fuel:String(25000000-Number(path.split('-').at(-1))*1000000) } }
      : path.endsWith('/guild') ? { Guild:[] }
      : path.endsWith('/blocks/latest') ? { block:{ header:{ height:'1' } } } : {};
    await page.send('Fetch.fulfillRequest',{requestId,responseCode:200,
      responseHeaders:[{name:'Access-Control-Allow-Origin',value:'*'}],
      body:Buffer.from(JSON.stringify(data)).toString('base64')});
  });
  await page.send('Fetch.enable',{patterns:[{urlPattern:'https://*'}]});
  const wait = expression => page.waitFor(expression,{timeout:9000,every:55});
  const touch = (type,x,y) => page.send('Input.dispatchTouchEvent',{
    type,touchPoints:x===undefined ? [] : [{x,y,id:0}],
  });
  const tap = async ({x,y}) => { await touch('touchStart',x,y); await touch('touchEnd'); };
  await page.setViewport(390,844,{mobile:true});
  await page.goto(server.origin+site.BASE+'#/fridge');
  await wait('!document.getElementById("boot") && !!document.querySelector(".fridge-room")');
  await page.eval(`
    const m=await import(document.querySelector('script[type=module][src]').src);
    window.world=Object.values(m).find(x=>x?.renderer && x?.toScreen);
    window.locate = obj => {
      const p=world.toScreen(obj.getWorldPosition(obj.position.clone()));
      return {...p,id:world.hit(p.x,p.y,true),onCanvas:document.elementFromPoint(p.x,p.y)?.id==='world'};
    };
    window.contents=()=>world.current.pickables().filter(o=>o.userData.pick?.startsWith('egg-')||o.parent?.userData.pick?.startsWith('4-'));
    window.frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))));
  `);
  async function rotate(w,h) {
    await page.setViewport(w,h,{mobile:w<900});
    // A mobile rotation can resize the canvas a frame after the CSS
    // viewport. Don't press coordinates projected using the old camera.
    await wait(`world.camera.view?.fullWidth===${w} && world.camera.view?.fullHeight===${h}`);
    await page.eval('frame()');
  }
  // Even before a first touch, guest eggs stay available when the jars arrive.
  await wait('contents().length===9');
  release();
  await wait('!!document.querySelector(".fridge-turns:not([hidden])")');
  const turn = '.fridge-turns button:last-child';
  for (const [w,h] of [[390,844],[568,320],[768,1024],[1280,800]]) {
    await rotate(w,h);
    const eggs = await wait('const a=contents().map(locate);return a.length && a.every(x=>x.onCanvas) && a');
    assert.deepEqual(eggs.map(x=>x.onCanvas && x.id),Array.from({length:9},(_,i)=>'egg-'+i));
    for (const egg of eggs) await tap(egg);
    const ids = [];
    for (let i=0;i<3;i++) {
      await page.clickSel(turn);
      await page.eval('frame()');
      const items = await page.eval('contents().map(locate)');
      ids.push(...items.map(x=>x.onCanvas && x.id));
      await tap(items.at(-1));
      await wait('!!document.querySelector(".fridge-room .toy-card:not([hidden]) h2")');
      assert.equal(await page.eval('!!document.querySelector(".fridge-room .toy-card .acts")'),false);
      await page.clickSel('.fridge-room .x');
    }
    assert.deepEqual(ids,jars.map(j=>j.id));
    await page.clickSel('.hatch-button');
    await wait('contents()[0]?.userData.pick==="egg-0"');
  }
  console.log('Fridge · 22 jars and 9 eggs at four sizes, including a delayed reply');

  // The last egg opened on this shelf comes along to the cart.
  await tap(await page.eval('locate(contents()[4])'));
  await page.clickSel('.fridge-room a[href="#/play/44"]');
  await wait('!!world.current.group.getObjectByName("cart-chick-4") && !!document.querySelector(".play-surface:not([aria-busy])")');
  const chick=await page.eval('locate(world.current.group.getObjectByName("cart-chick-4"))');
  assert.equal(chick.id,'chick');
  await tap(chick);
  await page.clickSel('.play-return');
  await wait('!!document.querySelector(".fridge-room") && contents().length===9');
  console.log('A hatched chick helps at the cart and returns to the egg shelf');

  await page.clickSel('.d-bonk');
  await wait('!!document.querySelector(".arena-room.pop-up") && !!world.current.sweep');
  for (const [w,h] of [[390,844],[568,320],[768,1024]]) {
    await rotate(w,h);
    const pads = await wait('const a=world.current.pickables().map(locate);return a.length && a.every(x=>x.onCanvas) && a');
    assert.deepEqual(pads.map(p=>p.id),['0','1','2']);
    const touchPoints=pads.map(({x,y},id)=>({x,y,id}));
    await page.send('Input.dispatchTouchEvent',{type:'touchStart', touchPoints});
    await wait('!world.current.guide()');
    await touch('touchCancel');
    await wait('!!world.current.guide()');
    for(const pt of touchPoints) await touch(pt.id===0?'touchStart':'touchMove',pt.x,pt.y);
    await touch('touchEnd');
    await wait('!world.current.guide()');
    await wait('!!world.current.guide()');
    await page.eval(`for (const key of '123') window.dispatchEvent(new KeyboardEvent('keydown',{key}))`);
    await wait('!world.current.guide()');
    await wait('!!world.current.guide()');
  }
  console.log('Bonk · all nine spring pets by three fingers, sweep and keyboard');

  await page.setViewport(390,844,{mobile:true});
  await page.clickSel('.d-book');
  await wait('!!document.querySelector(".book-page") && world.current?.pickables().length===22');
  const guided = await wait('const pt=world.current.guide();if(!pt)return;const pos=world.toScreen(pt);return {...pos,id:world.hit(pos.x,pos.y,true)}');
  assert.ok(guided.id);
  await tap(guided);
  await wait('document.querySelector(".book .picked")?.dataset.toy==="'+guided.id+'"');
  for (let id=1;id<=22;id++) {
    const sel='.book .wcard[data-toy="'+id+'"]';
    await page.eval('document.querySelector('+JSON.stringify(sel)+').scrollIntoView({block:"nearest",behavior:"instant"})');
    await page.clickSel(sel);
    await wait('document.querySelector(".book .picked")?.dataset.toy==="'+id+'" && world.current.pickables()['+(id-1)+'].parent.scale.x>1.5');
    const point=await page.eval('locate(world.current.pickables()['+(id-1)+'])');
    assert.equal(point.id,String(id));
    assert.ok(point.onCanvas);
    if(id===14) {
      const curtain='.book-show[href="#/play/show-14"]';
      await page.clickSel(curtain);
      await wait('document.querySelector(".play-room")?.dataset.toy==="48" && !!document.querySelector(".play-surface:not([aria-busy])")');
      await page.clickSel('.play-return');
      await wait(`
        const pick=document.querySelector('.book .wcard.picked'),leaf=document.querySelector('.book-page');
        if(pick?.dataset.toy!=='14'||!document.activeElement.matches('${curtain}'))return false;
        const c=pick.getBoundingClientRect(),p=leaf.getBoundingClientRect();
        return c.top>=p.top && c.bottom<=p.bottom;`);
    }
  }
  await page.setViewport(320,568,{mobile:true});
  await page.eval('frame()');
  for (let i=4;i>=0;i--) {
    await touch('touchStart',60,290);
    for(let k=1;k<=8;k++) await touch('touchMove',60+21*k,290);
    await touch('touchEnd');
    await wait('document.querySelector(".book [aria-selected=true]")?.id==="book-tab-'+i+'"');
  }
  // The three sequences open working models. The child can run them
  // one step at a time with either the row or the model itself.
  await wait('document.querySelectorAll(".book-page .flow").length===3');
  await sleep(310);
  await page.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(let i=0;i<3;i++){
    const row='.book-page .flow:nth-child('+(i+1)+')';
    await page.eval('document.querySelector('+JSON.stringify(row)+').scrollIntoView({block:"nearest",behavior:"instant"})');
    for(let step=0;step<4;step++){
      if(step%2) {
        const pt=await page.eval('return world.toScreen(world.current.view.look)');
        await tap(pt);
      } else await page.clickSel(row);
      await wait('!!document.querySelector('+JSON.stringify(row+'.telling > .playing:nth-child('+(step*2+1)+')')+')');
      assert.equal(await page.eval('world.current.pickables().length'),0);
    }
    await page.clickSel(row);
    await wait('!document.querySelector(".flow.telling") && world.current.pickables().length===22');
  }
  // A child can take the reward on to the next row. Duck comes along
  // on the wagon. The very last rock can start the whole thing again.
  await page.eval(`window.storyPoint = name=>{
    let item;
    world.current.group.traverseVisible(o=>{if(o.name===name)item=o});
    if(item)return locate(item);
  }`);
  const active=i=>'.flow:nth-child('+(i+1)+').telling';
  const first=i=>wait('!!document.querySelector("'+active(i)+' > .playing:first-child")');
  await page.clickSel('.flow');
  await first(0);
  for(const [i,item] of ['story-star','story-duck','story-stone'].entries()){
    for(let k=0;k<3;k++){
      await page.clickSel(active(i));
      await wait('!!document.querySelector("'+active(i)+' > .playing:nth-child('+(2*k+3)+')")');
    }
    await wait('!!document.querySelector(".flow.invited")');
    const [p,q]=await page.eval('return [storyPoint("'+item+'"),storyPoint("story-port")]');
    assert.ok(p.onCanvas && q.onCanvas);
    await touch('touchStart',p.x,p.y);
    for(let j=1;j<=6;j++)await touch('touchMove',p.x+(q.x-p.x)*j/6,p.y+(q.y-p.y)*j/6);
    await touch('touchEnd');
    await first((i+1)%3);
    if(i===1)assert.ok(await page.eval('storyPoint("story-passenger")?.onCanvas'));
  }
  await page.emulateMedia({'prefers-reduced-motion':'no-preference'});
  await rotate(375,667);
  // The same horizontal swipe that turns a paper page must catch the
  // stone above it, including a long hold or a cancelled gesture.
  const stone=await wait('storyPoint("story-stone")');
  await touch('touchStart',stone.x,stone.y);
  await touch('touchMove',stone.x+52,stone.y-18);
  const shift=await page.eval(`await frame();for(let i=0;i<180;i++)world.current.tick(0,.05);
    return storyPoint("story-stone")?.x;`);
  assert.ok(shift>stone.x+30);
  await touch('touchMove',stone.x-20,stone.y);
  await page.eval('frame()');
  assert.ok(await page.eval('storyPoint("story-stone")?.x')<shift-30);
  await touch('touchCancel');
  await wait('!!document.querySelector(".flow.telling")');
  await page.eval('for(let i=0;i<180;i++)world.current.tick(0,.05)');
  await wait('!document.querySelector(".flow.telling") && world.current.pickables().length===22');
  console.log('Book · carousel, Show and return, page swipes, three handoffs, hold, reverse and release');
  await rotate(320,568);

  await page.clickSel('.d-toys');
  await wait('!!document.querySelector(".toy-strip")');
  const tapVisible = async selector => tap(await wait(`
    const el=document.querySelector(${JSON.stringify(selector)});
    if (!el) return;
    const r=el.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
    return r.width>=44 && r.height>=44 && el.contains(document.elementFromPoint(x,y)) && {x,y};`));
  for (const id of [1,14,22]) {
    const key='.toy-strip [data-key="toy:'+id+'"]';
    const lead='.toy-card a[href="#/play/show-'+id+'"]';
    await page.eval('document.querySelector('+JSON.stringify(key)+').scrollIntoView({inline:"center",block:"center",behavior:"instant"})');
    await sleep(110);
    await page.clickSel(key);
    await wait('!!document.querySelector('+JSON.stringify(lead)+')');
    if (id===14) {
      // A short browser window must not put the arrows behind the card
      // or push Play below the fold. Tap directly, without auto-scrolling.
      await rotate(380,320);
      await tapVisible('.shelf-turns button:last-child');
      await wait('location.hash==="#/toys/15"');
      await tapVisible('.shelf-turns button:first-child');
      await wait('location.hash==="#/toys/14"');
      await rotate(812,245);
    }
    await tapVisible(lead);
    await wait('document.querySelector(".play-room")?.dataset.toy==="48" && !!document.querySelector(".play-surface:not([aria-busy])")');
    if(id===14) {
      // A full turn of the scenery should put the chosen lead back in
      // the middle. Reduced motion changes the cast on the next frame.
      await page.emulateMedia({'prefers-reduced-motion':'reduce'});
      await page.eval(`await frame();
        const actors=world.current.pickables();
        window.middle=actors.find(a=>a.userData.pick==='player1');
        window.lead=middle.children.find(c=>c.isGroup&&c.visible);
        window.pediment=actors.find(a=>a.userData.pick==='curtain');`);
      for(let turn=1;turn<=8;turn++) {
        await tap(await page.eval('locate(pediment)'));
        await page.eval('frame()');
        assert.equal(await page.eval('lead.visible && lead.parent===middle'),turn===8);
      }
      await page.emulateMedia({'prefers-reduced-motion':'no-preference'});
      await page.eval('history.back()');
    } else await page.clickSel('.play-return');
    await wait('!!document.querySelector('+JSON.stringify(lead)+')');
    assert.equal(await page.eval('document.activeElement.matches('+JSON.stringify(lead)+')'),true);
    if (id===14) await rotate(320,568);
    await page.clickSel('.toy-room .x');
  }
  console.log('Shelf · puppets and return to card');
  await page.clickSel('.d-home');
  await wait('!!document.querySelector(".welcome-actions")');
  await page.eval(`
    window.box=world.current.group.children.find(t=>t.userData.pick==='box');
    window.passenger=box.children.find(t=>t.userData.pick==='guest');
    window.clasp=()=>world.toScreen(box.localToWorld(box.position.clone().set(0,1,1.4)));
  `);
  for(const [w,h] of [[390,844],[568,320],[1280,800]]) {
    await rotate(w,h);
    const point = await wait('const p=clasp();return world.hit(p.x,p.y,true)==="box" && p');
    await tap(point);
    await wait('passenger.visible');
    await page.eval('frame()');
    assert.equal(await page.eval('document.querySelector(".hello").dataset.step'),'start');
    await page.clickSel('.hello .return-btn');
    await wait('!passenger.visible && !!document.querySelector("#words-in")');
    await page.eval('frame()');
    await page.clickSel('.hello-card .pill');
    await wait('!!document.querySelector(".welcome-actions")');
  }
  await page.eval('document.querySelector(".parcel-key").focus()');
  await page.key('Enter');
  await wait('passenger.visible');
  console.log('Home · opening the parcel stays local, closing it for Words, keyboard play');
  assert.equal(page.requests.filter(r=>r.method==='POST').length,0);
  assert.deepEqual(page.errors([/GL Driver Message \(OpenGL, Performance/i]).slice(0,3),[]);
  assert.deepEqual(server.outside,[]);
  status=0;
} catch (e) { console.error(e); }
finally { await browser.close(); server.close(); process.exit(status); }
