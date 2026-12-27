#!/usr/bin/env node
/* Rotate the guest rooms through a short browser window, cutout phones
 * and portrait. Test rendered touch targets before any auto-scrolling. */
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/compact');
process.env.VITE_GA_ID = 'off';
process.env.VITE_LCD_URL = 'https://compact.invalid';
build(site, { reuse: !!process.env.SMOKE_NO_BUILD });
const server = await serve(site);
const browser = await launchChrome();
let status = 1;
const page = await browser.newPage({ isolated:true });
try {
  const roster = Array.from({length:23}, (_,i) => ({
    id:'1-'+(i+1), name:'Pudding '+(i+1), planetId:'2-'+(i+1), guildId:'0-2',
  }));
  const jars = Array.from({length:10}, (_,i) => ({id:'4-'+(i+1),guildId:'0-2',defaultCommission:'.2'}));
  await page.emulateMedia({'prefers-reduced-motion':'reduce'});
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.WebSocket=class{}'});
  let showPictures;
  const pictures = new Promise(resolve => { showPictures = resolve; });
  page.on('Fetch.requestPaused', ({requestId,request}) => {
    if(request.url.endsWith('/play/tales.webp'))
      return pictures.then(()=>page.send('Fetch.continueRequest',{requestId}));
    const path = new URL(request.url).pathname;
    const data = path.endsWith('/player') ? { Player:roster }
      : path.endsWith('/reactor') ? { Reactor:jars }
      : path.endsWith('/guild') ? { Guild:[] }
      : path.endsWith('/blocks/latest') ? { block:{header:{height:'1'}} } : {};
    return page.send('Fetch.fulfillRequest',{requestId,responseCode:200,
      responseHeaders:[{name:'Access-Control-Allow-Origin',value:'*'}],
      body:Buffer.from(JSON.stringify(data)).toString('base64')});
  });
  await page.send('Fetch.enable',{patterns:[{urlPattern:'https://*'},{urlPattern:'*/play/tales.webp'}]});
  const wait = expression => page.waitFor(expression,{timeout:12000,every:60});
  const frame = () => page.eval('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  const point = selector => wait('target('+JSON.stringify(selector)+')');
  const tap = async selector => {
    const at = await point(selector);
    await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]});
    await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await page.setViewport(390,844,{mobile:true});
  await page.goto(server.origin+site.BASE+'#/book',{waitLoad:false});
  await wait('!document.getElementById("boot") && !!document.querySelector(".book-page")');
  // Three drawings keep the book playable during a slow response.
  // Only the pictures may change under a focused control.
  await wait('document.querySelectorAll(".flow .toy-portrait svg").length===3');
  await page.eval('document.querySelector(".book .flow").focus()');
  showPictures();
  await wait(`const actors=[...document.querySelectorAll('.flow .toy-portrait img')];
    return actors.length===3 && actors.every(img=>!img.hidden && img.naturalWidth>0);`);
  assert.equal(await page.eval('document.activeElement===document.querySelector(".book .flow")'),true);
  assert.equal(page.requests.filter(r=>r.url.endsWith('/play/tales.webp')).length,1);
  assert.ok(!page.requests.some(r=>r.url.endsWith('/toys.webp')), 'The story page fetched the full shelf');
  await page.eval(`
    const entry=await import(document.querySelector('script[type=module][src]').src);
    window.scene=Object.values(entry).find(x=>x?.renderer && x?.toScreen);
    window.target = selector => {
      const el=typeof selector==='string'?document.querySelector(selector):selector;
      if(!el) return false;
      const r=el.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
      return r.width>=44 && r.height>=44 && x>=cut.left && x<=innerWidth-cut.right &&
        y>=cut.top && y<=innerHeight-cut.bottom && el.contains(document.elementFromPoint(x,y)) && {x,y,id:0};
    };
    window.onStage = p => p.x>=cut.left && p.x<=innerWidth-cut.right && p.y>=cut.top &&
      p.y<=innerHeight-cut.bottom && document.elementFromPoint(p.x,p.y)===scene.canvas;
    window.dockReady = () => {
      const dock = document.querySelector('.dock');
      const keys = [...dock.querySelectorAll('a')];
      const play = target('.top .play-launch'), sound = target('.top button.meter');
      if(!play || !sound || play.x>=sound.x || keys.length!==6 || !keys.every(target)) return false;
      const style = getComputedStyle(dock);
      if(style.display!=='grid') return true;
      // Chromium also fits automatic rows. iOS WebKit can stretch them
      // on each navigation, eventually pushing links off the screen.
      const box = dock.getBoundingClientRect();
      return Math.abs(parseFloat(style.gridAutoRows)-keys[0].offsetHeight)<1 &&
        box.top>=document.querySelector('.top').getBoundingClientRect().bottom &&
        box.bottom<=innerHeight-cut.bottom;
    };
    window.reachable = n => {
      const picks=scene.current.pickables().filter(o=>n===3 || o.userData.pick?.startsWith("egg-"));
      return picks.length===n && picks.every((o,i)=>{
        const p=scene.toScreen(o.getWorldPosition(o.position.clone()));
        return onStage(p) && scene.hit(p.x,p.y,true)===(n===9?'egg-':'')+i;
      });
    };
  `);
  const sizes = [[320,568], [568,320], [844,390,true], [812,245,true], [380,320], [568,320,true], [390,844,true]];
  async function rotate([w,h,cut]) {
    const insets = cut ? w>h ? {top:0,left:59,right:59,bottom:21}
      : {top:56,left:0,right:0,bottom:34} : {top:0,left:0,right:0,bottom:0};
    await page.setViewport(w,h,{mobile:true});
    await page.send('Emulation.setSafeAreaInsetsOverride',{insets});
    await page.eval('window.cut='+JSON.stringify(insets));
    await wait(`scene.camera.view?.fullWidth===${w} && scene.camera.view?.fullHeight===${h}`);
    await frame();
    await wait('dockReady()');
  }

  for(const size of sizes) {
    await rotate(size);
    await wait(`const tabs=[...document.querySelectorAll('.book-tab')];
      return tabs.length===6 && tabs.every(target) && target('.book .flow') &&
        onStage(scene.toScreen(scene.current.view.look));`);
    await tap('.book .flow');
    await wait('!!document.querySelector(".flow.telling")');
    await tap('#book-tab-5');
    await wait('target(".book .wcard") && target(".book-more.on")');
    await tap('.book-more');
    await wait('document.querySelector(".book-page").scrollTop>0');
    await tap('#book-tab-0');
    await wait('target(".book .flow")');
  }
  console.log('Book · story, six tabs, carousel and page turn through rotations');

  await tap('.d-fridge');
  await wait('!!document.querySelector(".fridge-turns:not([hidden])")');
  for(const size of sizes) {
    await rotate(size);
    await wait('reachable(9) && target(".fridge-room .guest .pill.red") && target(".hatch-button")');
  }
  await tap('.d-bonk');
  await wait('!!document.querySelector(".arena-room.pop-up")');
  for(const size of sizes) {
    await rotate(size);
    await wait('reachable(3) && target(".strike .pill.red")');
  }
  console.log('Fridge and Bonk · all eggs, spring pads and local Play buttons clear of the tray');

  await tap('.d-toys');
  await wait('target(".toy-strip button")');
  await tap('.toy-strip button');
  for(const size of sizes) {
    await rotate(size);
    await wait(`const turns=[...document.querySelectorAll('.shelf-turns button')];
      return turns.length===2 && turns.every(target) && target('.toy-card .x') &&
        target('.toy-card .pill.red') && onStage(scene.toScreen(scene.current.view.look));`);
  }
  console.log('Shelf · close, turn and Play with the toy still in view');

  await tap('.d-sky');
  await wait('target(".sky-dice")');
  for(const size of sizes) {
    await rotate(size);
    await tap('.sky-find');
    await wait('target(".sky-next") && target(".sky-search .x")');
    await tap('.sky-search .x');
    await tap('.sky-dice');
    await wait('target(".sky-next") && target(".sky-pet .x") && target(".sky-pet .sky-play")');
    const current = await page.eval('document.querySelector(".sky-pet h2").textContent');
    await tap('.sky-next');
    await wait('document.querySelector(".sky-pet h2")?.textContent!=='+JSON.stringify(current));
    await tap('.sky-pet .x');
  }
  console.log('Sky · Find and Next stay reachable over the open sheets');
  await rotate([568,245]);
  for(const room of ['book','toys','fridge','bonk','sky','book']) {
    await tap('.d-'+room);
    await wait(`document.body.dataset.room==='${room}' && dockReady()`);
    await frame();
    assert.equal(await page.eval('dockReady()'),true,room+' shifted the dock');
  }
  console.log('Landscape · all six room links, Play and Sound stay within reach through repeated navigation');
  assert.deepEqual(page.errors([/GL Driver Message/i]).slice(0,3),[]);
  assert.deepEqual(server.outside,[]);
  status = 0;
} catch (e) {
  console.error(e);
  console.error(page.viewport);
  await page.screenshot('.smoke/compact-failed.png').catch(()=>{});
} finally { await browser.close(); server.close(); process.exit(status); }
