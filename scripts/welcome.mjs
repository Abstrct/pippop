#!/usr/bin/env node
/* Exercise the door between local play and joining. This private build
 * only records an intended join. It has no account, workers or network. */
import assert from 'node:assert/strict';
import { build } from 'vite';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/welcome-check');
Object.assign(process.env, {
  VITE_SITE_URL:site.SITE, VITE_BASE:site.BASE, VITE_GA_ID:'off',
  VITE_LCD_URL:'https://offline.invalid', VITE_RELAY_URL:'off',
});
const modules = ['wallet/wallet','wallet/queue','game/empire','game/enlist','pow/pow','guild/data','guild/directory','chain/live'];
const mocked = new Set();
await build({
  logLevel:'error', build:{ outDir:site.OUT, emptyOutDir:true },
  plugins:[{ name:'offline-welcome', enforce:'pre',
    transform(_,id) {
      const module = modules.find(name=>id.endsWith('/src/'+name+'.ts'));
      if (module) {
        mocked.add(module);
        return "export * from '/scripts/lib/welcome-fixture.mjs';";
      }
    },
  }],
});
assert.deepEqual(mocked, new Set(modules));
const server = await serve(site);
const browser = await launchChrome({extraArgs:['--disable-background-networking']});
try {
  const p=await browser.newPage({isolated:true});
  const blocked=[];
  await p.emulateMedia({ 'prefers-reduced-motion':'reduce' });
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class{};
    window.Worker=class{};
    if (location.search) localStorage.setItem('pippop.soulstone.v1', '{"v":1,"ct":"fixture"}');
  `});
  p.on('Fetch.requestPaused',async ({requestId,request})=>{
    try {
      if (request.method==='GET' && request.url.startsWith(server.origin+site.BASE))
        return await p.send('Fetch.continueRequest',{requestId});
      const {origin,pathname}=new URL(request.url);
      if (request.method==='GET' && origin===process.env.VITE_LCD_URL && pathname.endsWith('/player'))
        return await p.send('Fetch.fulfillRequest',{requestId,responseCode:200,
          responseHeaders:[{name:'Access-Control-Allow-Origin',value:server.origin}],
          body:Buffer.from('{"Player":[]}').toString('base64')});
      blocked.push([request.method,request.url]);
      await p.send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
    } catch (e) {
      // A reload can cancel an optional toy preload before Chrome resumes it.
      if (!e.message.includes('Invalid InterceptionId')) throw e;
    }
  });
  await p.send('Fetch.enable',{patterns:[{urlPattern:'http*'}]});
  const ev = source => p.eval(source);
  const wait = expr => p.waitFor(expr,{every:55,timeout:15000});
  const step = name => wait('!document.querySelector("#boot") && document.querySelector(".hello")?.dataset.step==="'+name+'"');
  const touch = (type,...points) => p.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id})),
  });
  const point = selector => ev(`
    const b=document.querySelector(${JSON.stringify(selector)});
    const r=b.getBoundingClientRect(), x=r.left+r.width/2,y=r.top+r.height/2;
    if (r.width<44 || r.height<44 || !b.contains(document.elementFromPoint(x,y))) throw Error('Unavailable control '+b.outerHTML.slice(0,95));
    return [x,y];
  `);
  const tap = async selector => { await touch('Start',await point(selector));await touch('End'); };
  const check = async (joins=[]) => {
    assert.deepEqual(await ev('fixture.joins'), joins);
    assert.deepEqual(await ev('fixture.rejected'), []);
    assert.deepEqual(p.exceptions,[]);
    assert.deepEqual(blocked,[]);
    assert.deepEqual(server.outside,[]);
  };
  const input = (selector,text) => ev(`
    const t=document.querySelector('${selector}');
    t.value=${JSON.stringify(text)};
    t.dispatchEvent(new Event('input'));
    return t.value;
  `);
  const reset = async (profile='') => {
    await p.goto(server.origin+site.BASE+(profile?'?profile='+profile:'')+'#/hi');
    await wait('!document.querySelector("#boot") && !!document.querySelector(".hello")');
  };
  const size = async (w,h,cutout=false) => {
    await p.setViewport(w,h,{mobile:w<900});
    const insets=cutout ? {top:0,left:59,right:59,bottom:21} : {top:0,left:0,right:0,bottom:0};
    await p.send('Emulation.setSafeAreaInsetsOverride',{insets});
    await ev('await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  };
  await size(320,440);
  await reset();
  assert.ok(await ev('document.querySelector(".return-btn").getBoundingClientRect().right < document.querySelector(".wordmark").getBoundingClientRect().left'));
  await tap('.new-btn');await step('name');
  await tap('.setup-home');await step('start');
  await tap('.return-btn');await step('back');
  await input('#words-in','fixture');
  await p.key('Escape');await step('start');
  await tap('.return-btn');await step('back');
  assert.equal(await ev('document.querySelector("#words-in").value'),'');
  await tap('.hello-card .pill');await step('start');
  // Reload keeps the browser entry but closes the panel. Opening New
  // must replace the old Words marker so Forward reopens the right form.
  await tap('.return-btn');await step('back');
  await p.reload();await step('start');
  await tap('.new-btn');await step('name');
  assert.equal(await ev('history.state?.welcomePage'),'name');
  await ev('history.back()');await step('start');
  await ev('history.forward()');await step('name');
  for (const exit of ['Back','Home']) {
    if (exit==='Home') { await tap('.new-btn');await step('name'); }
    await tap('.play-launch');
    await wait('!!document.querySelector(".play-exits button")');
    if (exit==='Home') await tap('.play-exits button');
    else await ev('history.back()');
    await step('start');
  }
  assert.equal(await ev('localStorage.getItem("pippop.soulstone.v1")'),null);
  await check();
  await p.reload();
  await step('start');
  console.log('Welcome · Words, New, Home, Escape, browser history and Play stay local');

  await size(390,844);
  await tap('.new-btn');await step('name');
  assert.equal(await input('#kid-name','A !'),'A_');
  assert.ok(await ev('document.querySelector(".hello-card .leaf").disabled'));
  await tap('[aria-label=Dice]');
  assert.ok(await ev('document.querySelector("#kid-name").value.length>=3'));
  await input('#kid-name','Bumble');
  await ev('fixture.offline(true)');
  await tap('.hello-card .leaf');await step('club');
  await wait('!!document.querySelector(".chips .pill")');
  assert.ok(await ev('document.querySelector(".setup-join").disabled'));
  await ev('fixture.offline(false)');
  await ev('document.querySelector(".chips .pill").focus()');
  await p.key('Enter');
  await wait('document.querySelectorAll(".flag").length===12');
  assert.ok(await ev('document.activeElement.matches(".flag[aria-checked=true]")'),'focus follows the loaded choice');
  await p.key('ArrowRight');
  assert.ok(await ev('document.activeElement.matches(".flag:nth-child(2)[aria-checked=true]")'));
  await tap('.flag:nth-child(2)');
  await tap('.setup-back');await step('name');
  assert.equal(await ev('document.querySelector("#kid-name").value'),'Bumble');
  await tap('.hello-card .leaf');await step('club');
  assert.equal(await ev('document.querySelector(".flag:nth-child(2)").ariaChecked'),'true');
  for (const [w,h] of [[320,568],[568,320],[812,245],[1280,800],[390,844]]) {
    await size(w,h,w===568 || w===812);
    for (const selector of ['.setup-home','.setup-back','.setup-join']) await point(selector);
    assert.ok(await ev('const c=document.querySelector(".hello-card");return c.scrollWidth<=c.clientWidth+1'));
    if(w===568 || w===812) assert.ok(await ev(`
      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
      return rect('.setup-join').right<=innerWidth-59 && rect('.setup-home').right<rect('.steps').left;
    `));
  }
  const join = await point('.setup-join');
  await tap('.setup-join');
  await touch('Start',join);await touch('Move',[30,190]);
  await sleep(1550);await touch('End');
  await touch('Start',join);await touch('Start',join,[45,200]);
  await sleep(1550);await touch('End');
  await check();
  await touch('Start',join);await step('wait');await touch('End');
  await check([['Bumble','0-2']]);
  assert.equal(await ev('fixture.profile()'),'fresh-fixture');
  console.log('Join · offline retry, choice retained, tap, interrupted and completed holds');

  await reset('local');await step('start');
  assert.ok(!await ev('!!document.querySelector(".return-btn")'));
  await tap('[aria-label="Continue setup"]');await step('name');
  assert.equal(await ev('getComputedStyle(document.querySelector(".hello")).transitionDuration'),'0s');
  await tap('.setup-home');await step('start');await check();
  const resume = async () => {
    await tap('[aria-label="Continue setup"]');await step('name');
    await input('#kid-name','Noodle');
    await tap('.hello-card .leaf');await step('club');
    await wait('!!document.querySelector(".setup-join:enabled")');
    await tap('.flag:nth-child(2)');
  };
  await resume();
  await touch('Start',await point('.setup-join'));
  await ev('fixture.dropProfile()');
  assert.equal(await ev('document.querySelector(".hello").dataset.step'),'start');
  await sleep(1550);await touch('End');
  await check();
  assert.equal(await ev('fixture.profile()'),null);
  await point('.return-btn');
  await tap('.new-btn');await step('name');
  assert.notEqual(await ev('document.querySelector("#kid-name").value'),'Noodle');
  await tap('.hello-card .leaf');await step('club');
  assert.equal(await ev('document.querySelector(".flag").ariaChecked'),'true');
  await tap('.setup-home');await step('start');
  await tap('.start-btn');await wait('!!document.querySelector(".play-exits button")');
  assert.equal(await ev('fixture.forgetListeners()'),0);
  console.log('Forget · another tab cancels Continue and its hold, leaving no listener');

  for (const [profile,page] of [['locked','key'],['pending','wait'],['player','done']]) {
    await reset(profile);await step(page);await check();
  }
  await reset('local');await step('start');
  await resume();
  assert.equal(await ev('fixture.profile()'),'fixture');
  await touch('Start',await point('.setup-join'));await step('wait');await touch('End');
  await check([['Noodle','0-2']]);
  assert.equal(await ev('fixture.profile()'),'fixture');
  console.log('Continue · the completed hold keeps the local profile');

  await size(1280,800);
  await reset('retry');await step('club');
  await wait('!!document.querySelector(".setup-join:enabled")');
  await ev('document.querySelector(".setup-join").focus()');
  const enter=type=>p.send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await enter('keyDown');await step('wait');await enter('keyUp');
  await check([['retry']]);
  console.log('Return · local, locked, pending, active and retry profiles');
} finally {
  await browser.close();
  server.close();
}
