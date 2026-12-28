#!/usr/bin/env node
/* A cold guest visit on a modest connection. Use a fresh browser context
 * for each link. Times are diagnostics, the invariants are independent of
 * GPU speed. No external traffic, accounts or microphone/speaker needed. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/startup');
process.env.VITE_GA_ID = 'off';
build(site);
const server = await serve(site, { compress: true });
const base = server.origin + site.BASE;
const browser = await launchChrome();
const began = `
  window.WebSocket = class {};
  localStorage.setItem('pippop.quiet','1');
  window.first = {};
  const mark = name => first[name] ??= Math.round(performance.now());
  const observe = new MutationObserver(() => {
    if (!document.body?.dataset.room) return;
    mark('room');
    if (!document.querySelector('[aria-busy=true]') && document.querySelector('.play-surface,.start-btn')) {
      mark('built');
      observe.disconnect();
      import(document.querySelector('script[type=module][src]').src).then(m => {
        const world = Object.values(m).find(a => a?.toScreen && a?.renderer);
        requestAnimationFrame(function frame(){
          const cover = document.getElementById('boot');
          if (world?.current && world.renderer.info.render.calls > 10 &&
              (!cover || Number(getComputedStyle(cover).opacity) < .1)) mark('visible');
          else requestAnimationFrame(frame);
        });
      });
    }
  });
  observe.observe(document,{ childList:true, subtree:true, attributes:true, attributeFilter:['aria-busy'] });
  document.addEventListener('pointerdown', () => {
    const start = performance.now();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      first.tap = Math.round(performance.now() - start);
    }));
  }, {once:true,capture:true});
`;
async function page() {
  const p = await browser.newPage({isolated:true});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:began});
  await p.setViewport(390,844,{mobile:true, scale:2});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  return p;
}
const noSetup = p => assert.ok(!p.requests.some(r => /\/assets\/(player|wallet)-/.test(r.url)), 'guest downloaded player tools');
function clean(p) {
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(p.requests.filter(r => r.method === 'POST'),[]);
}

try {
  const rates = (process.env.STARTUP_CPU || '4').split(',').map(Number);
  for (const rate of rates) for (const hash of ['', '#/play/3', '#/play/4', '#/play/6', '#/play/10', '#/play/11', '#/play/14', '#/play/17', '#/play/18', '#/play/20', '#/play/29', '#/play/30', '#/play/31', '#/play/32', '#/play/34', '#/play/41', '#/play/44', '#/play/49', '#/play/50', '#/play/51', '#/play/52', '#/play/53', '#/play/54', '#/play/55', '#/play/show-8']) {
    const p = await page();
    await p.send('Emulation.setCPUThrottlingRate',{rate});
    if (rate > 1) await p.send('Network.emulateNetworkConditions',{
      offline:false, latency:100, downloadThroughput:200000, uploadThroughput:125000,
    });
    await p.goto(base+hash);
    await p.waitFor('first.visible',{every:30});
    const expected = hash==='#/play/show-8' ? '48' : hash.slice(7);
    assert.equal(await p.eval(`document.querySelector('.play-room')?.dataset.toy || ''`),expected);
    if (hash) {
      await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:195,y:422}]});
      await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await p.waitFor('first.tap');
      if (hash==='#/play/4') {
        await p.waitFor(`const faces=[...document.querySelectorAll('.play-bunch img')];
          return faces.length===3 && faces.every(i=>!i.hidden && i.naturalWidth===300 && i.naturalHeight===100)`);
        assert.equal(p.requests.filter(r=>r.url.endsWith('/play/bunch.webp')).length,1,'shared tray strip');
      }
      assert.ok(!p.requests.some(r=>r.url.endsWith('/toys.webp')), 'Play downloaded the full shelf');
    }
    const stats = await p.eval(`
      const files = performance.getEntriesByType('resource').filter(f=>f.startTime<first.built);
      const kb = files.reduce((n,f)=>n+f.encodedBodySize,0)/1024;
      return {...first,firstPaint:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
        KiB:Math.round(kb),files:files.map(f=>f.name.split('/').at(-1))};
    `);
    const { files, ...timing } = stats;
    assert.equal(new Set(files).size,files.length,'duplicate startup request');
    if (!hash) assert.ok(!files.some(f=>/^(antics|big-yawn|red-button|little-gifts|animal-voices|land-jelly|magic|mess|express|factory|flood|machine|giant|bedroom|water-play|build-treat|easel-pin)-/.test(f)),'optional play delayed the parcel');
    if (!hash) {
      // Give the parcel a moment on screen, then measure the actual
      // Play tap including any preparation still unfinished at that time.
      await sleep(900);
      await p.eval(`document.addEventListener('click', () => {
        const start = performance.now();
        requestAnimationFrame(function draw(){
          if (!document.querySelector('.play-surface:not([aria-busy])')) return requestAnimationFrame(draw);
          requestAnimationFrame(() => first.play = Math.round(performance.now()-start));
        });
      },{capture:true,once:true})`);
      await p.clickSel('.start-btn');
      await p.waitFor('first.play');
      timing.play = await p.eval('first.play');
    }
    noSetup(p);
    clean(p);
    console.log(rate+'×',hash || '/',timing);
    await p.close();
  }

  // Hold back the largest graphics module. The star must still be a toy.
  const p = await page();
  await p.send('Fetch.enable',{patterns:[{urlPattern:'*/assets/three-*.js'}]});
  await p.goto(base,{waitLoad:false});
  await p.waitFor('!!document.querySelector(".boot-buddy img")?.naturalWidth');
  await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await p.eval(`
    const b = document.querySelector('.boot-buddy').getBoundingClientRect();
    return {id:1,x:b.x+b.width/2,y:b.y+b.height/2};
  `)]});
  assert.ok(await p.eval('!!document.querySelector(".boot-buddy.pressed") && !document.body.dataset.room'));
  await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.send('Fetch.disable');
  await p.waitFor('first.visible');
  noSetup(p);

  // A late setup download may finish in the playroom. No stray form
  // and no second sound button or loss of the current mute setting.
  let requested = false;
  p.on('Fetch.requestPaused', () => { requested = true; });
  await p.send('Fetch.enable',{patterns:[{urlPattern:'*/assets/player-*.js'}]});
  await p.clickSel('.return-btn');
  await p.waitFor('!!document.querySelector(".return-btn:disabled")');
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*','*/play/bunch.webp']});
  await p.clickSel('.start-btn');
  await p.waitFor('!!document.querySelector(".play-surface:not([aria-busy])")');
  assert.ok(requested);
  await p.send('Fetch.disable');
  await p.waitFor('!!document.querySelector(".kid-chip")');
  assert.equal(await p.eval('document.querySelectorAll(".play-bunch svg").length'),3,'draw all three faces without pictures');
  assert.equal(await p.eval('document.querySelectorAll("button[aria-label=Sound]").length'),1);
  assert.equal(await p.eval('document.querySelector("button[aria-label=Sound]").ariaPressed'),'false');
  assert.ok(await p.eval('!document.querySelector("#words-in") && location.hash==="#/play/4"'));
  await p.clickSel('.play-head button');
  await p.waitFor('!!document.querySelector(".return-btn:not(:disabled)")');
  await p.clickSel('.return-btn');
  await p.waitFor('!!document.querySelector("#words-in")');
  clean(p);
  await p.close();

  // Switch rooms while the parcel is still downloading. Finishing the
  // old request mustn't dismiss the star over a blank screen.
  const jump = await page();
  const held = new Map();
  jump.on('Fetch.requestPaused', ({requestId,request}) => {
    held.set(request.url.includes('/hi-') ? 'hi' : 'play', requestId);
  });
  await jump.send('Fetch.enable',{patterns:['hi','play'].map(name=>({urlPattern:'*/assets/'+name+'-*.js'}))});
  await jump.goto(base,{waitLoad:false});
  await jump.waitFor('!!document.querySelector("#hud")');
  assert.ok(held.has('hi'));
  await jump.eval("location.hash='#/play/11'");
  await jump.waitFor("!!document.querySelector('link[href*=\"/play-\"]')");
  assert.ok(held.has('play'));
  await jump.send('Fetch.continueRequest',{requestId:held.get('hi')});
  await jump.waitFor("performance.getEntriesByType('resource').some(r=>r.name.includes('/assets/hi-'))");
  await sleep(100);
  assert.ok(await jump.eval('!!document.querySelector("#boot:not(.gone)") && !document.body.dataset.room'));
  await jump.send('Fetch.disable');
  await jump.waitFor('first.visible');
  assert.equal(await jump.eval('document.querySelector(".play-room").dataset.toy'),'11');
  clean(jump);
  await jump.close();

  // Rail styles load with the room. A missing stylesheet should offer
  // the room retry, a missing toy should leave the drawer available.
  for (const [file,retry] of [['play-*.css','.room-retry'],['land-*.js','.play-retry']]) {
    const broken = await page();
    await broken.send('Network.setBlockedURLs',{urls:['https://*','wss://*','*/assets/'+file]});
    await broken.goto(base+'#/play/10');
    await broken.waitFor(`!!document.querySelector('${retry}')`);
    await broken.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
    await broken.reload();
    await broken.waitFor('first.visible');
    assert.ok(await broken.eval('!document.querySelector(".room-retry,.play-retry")'));
    clean(broken);
    await broken.close();
  }
  assert.deepEqual(server.outside,[]);
  console.log('Passed cold launch, early input and delayed setup checks');
} finally {
  await browser.close();
  server.close();
}
