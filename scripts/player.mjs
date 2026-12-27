#!/usr/bin/env node
/* Exercise the player layout with local, read-only data. Run from the
 * project root with node scripts/player.mjs. LAB_GPU=1 uses the Mac GPU. */
import assert from 'node:assert/strict';
import { build } from 'vite';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/player-check');
Object.assign(process.env,{
  VITE_SITE_URL:site.SITE, VITE_BASE:site.BASE, VITE_GA_ID:'off',
  VITE_LCD_URL:'https://offline.invalid', VITE_RELAY_URL:'off',
});
// Replace entire modules before bundling, including the background queue.
// Refuse to run if the production paths change and a mock wasn't installed.
const modules = ['wallet/wallet','wallet/queue','game/empire','game/enlist','pow/pow','guild/data','guild/directory','chain/live'];
const mocked = new Set();
await build({
  logLevel:'error', build:{ outDir:site.OUT, emptyOutDir:true },
  plugins:[{ name:'offline-player', enforce:'pre',
    transform(code,id) {
      const module = modules.find(name=>id.endsWith('/src/'+name+'.ts'));
      if (module) {
        mocked.add(module);
        return "export * from '/scripts/lib/player-fixture.mjs';";
      }
      if (id.endsWith('/src/main.ts')) return code+'\nwindow.scene = world;';
    },
  }],
});
assert.deepEqual(mocked,new Set(modules));

const server = await serve(site);
const browser = await launchChrome({ extraArgs:['--disable-background-networking'] });
const page = await browser.newPage({ isolated:true });
const blocked = [];
let status = 1;
try {
  await page.emulateMedia({ 'prefers-reduced-motion':'reduce' });
  await page.send('Page.addScriptToEvaluateOnNewDocument',{ source:'window.WebSocket=class{}; window.Worker=class{};' });
  // Only static files go to the local server. Answer the read-only player
  // list and jar requests here and fail anything else before it leaves Chrome.
  const jars = Array.from({length:10},(_,i)=>({id:'4-'+(i+1),guildId:'0-'+(i+1),defaultCommission:'.2'}));
  function reply({url,method}) {
    const { origin, pathname } = new URL(url);
    if (method!=='GET' || origin!==process.env.VITE_LCD_URL) return;
    if (pathname.endsWith('/player')) return { Player:[] };
    if (pathname.endsWith('/reactor')) return { Reactor:jars };
    if (pathname.includes('/reactor/')) return { gridAttributes:{fuel:String(20000000-Number(pathname.split('-').at(-1))*1000000)} };
    if (pathname.includes('/infusion/')) return { Infusion:null };
  }
  page.on('Fetch.requestPaused', ({requestId,request}) => {
    if (request.method==='GET' && request.url.startsWith(server.origin+site.BASE))
      return page.send('Fetch.continueRequest',{requestId});
    const data = reply(request);
    if (data) return page.send('Fetch.fulfillRequest',{requestId,responseCode:200,
      responseHeaders:[{name:'Access-Control-Allow-Origin',value:server.origin}],
      body:Buffer.from(JSON.stringify(data)).toString('base64')});
    blocked.push([request.method,request.url]);
    return page.send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
  });
  await page.send('Fetch.enable',{ patterns:[{urlPattern:'http*'}] });

  const wait = expression => page.waitFor(expression,{timeout:30000,every:60});
  const frame = () => page.eval('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  const point = selector => wait('hit('+JSON.stringify(selector)+')');
  const finger = (type,...touchPoints) => page.send('Input.dispatchTouchEvent',{type,touchPoints});
  async function tap(selector) {
    const p = await point(selector);
    if (!page.viewport.mobile) return page.click(p.x,p.y);
    await finger('touchStart',p);
    await finger('touchEnd');
  }
  async function reveal(selector) {
    await page.eval(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({inline:'center',block:'nearest',behavior:'instant'})`);
    await frame();
    await tap(selector);
  }
  await page.setViewport(320,568,{mobile:true});
  await page.goto(server.origin+site.BASE+'#/');
  await wait('window.fixture && window.scene?.ok && !document.getElementById("boot") && !!document.querySelector(".mat-room")');
  await page.eval(`
    window.hit = target => {
      const el = typeof target==='string' ? document.querySelector(target) : target;
      if (!el || el.disabled) return false;
      const r = el.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
      return r.width>=44 && r.height>=44 && el.contains(document.elementFromPoint(x,y)) && {x,y,id:0};
    };
  `);
  const closed = () => wait('document.querySelector(".toy-card").hidden');
  const last = '.toybox .toy-row button:last-child';
  assert.equal(await page.eval('document.querySelectorAll(".toybox .toy-row button").length'),22);
  await wait(`const pictures=document.querySelectorAll('.toybox .toy-row button img');
    return pictures.length===22 && [...pictures].every(img=>img.naturalWidth>0);`);
  assert.equal(await page.eval('document.querySelectorAll(".busy .timer").length'),5);
  const key = await page.eval(`document.querySelector('${last}').dataset.key`);
  for (const [width,height] of [[320,568],[568,320],[390,844],[1280,800]]) {
    await page.setViewport(width,height,{mobile:width<900});
    await wait(`innerWidth===${width} && innerHeight===${height}`);
    await frame();
    await wait(`const box=document.querySelector('.toybox').getBoundingClientRect();
      return box.top>=0 && box.left>=0 && box.bottom<=innerHeight && box.right<=innerWidth;`);
    await reveal(last);
    await wait('!!document.querySelector(".mat-room.inspecting .toy-card .toy-head")');
    // Verify the selected toy really is under the fingertip in the open
    // region between cards and counters after the camera catches up.
    await wait(`const r=document.querySelector('.mat-window').getBoundingClientRect();
      const x=r.x+r.width/2,y=r.y+r.height/2;
      return document.elementFromPoint(x,y)===scene.canvas && scene.hit(x,y,true)===${JSON.stringify(key)};`);
    await tap('.mat-room .toy-card .x');
    await closed();
    await wait(`document.activeElement.dataset.key===${JSON.stringify(key)}`);
    await point(last);

    // All 22 must also be available with one press, without scrolling.
    await tap('.mat-all');
    await wait(`const grid=document.querySelectorAll('.mat-grid[open] .toy-row button');
      return grid.length===22 && [...grid].every(hit);`);
    await tap('.mat-grid .toy-row button:first-child');
    await wait('!document.querySelector(".mat-grid[open]") && !!document.querySelector(".mat-room.inspecting")');
    await frame(); // let the native dialog leave the browser's top layer
    assert.equal(await page.eval('document.querySelector(".toybox button.on").dataset.key'),'5-1');
    await tap('.mat-room .toy-card .x');
    await closed();

    await tap('.busytab');
    await wait('!!document.querySelector("#busy-board[open]")');
    await frame();
    await wait(`const buttons=[...document.querySelectorAll('#busy-board .bb-grab,#busy-board .busy-x')];
      return buttons.length===11 && buttons.every(hit);`);
    assert.equal(await page.eval('document.querySelector("#busy-board text").textContent'),'86s');
    await tap('#busy-board [aria-label=Peekaboo]');
    await wait('document.querySelector("[aria-label=Peekaboo]").getAttribute("aria-pressed")==="true"');
    const red = `document.querySelector('#busy-board [aria-label="Red light"]').getAttribute("aria-checked")`;
    const before = await page.eval(red);
    await tap('#busy-board [aria-label="Red light"]');
    await wait(`${red}==="${before==='true'?'false':'true'}"`);
    await page.key('Escape');
    await wait('!document.querySelector("#busy-board[open]")');
    console.log('Mat and activity board · '+width+'×'+height);
  }

  // On a short browser window the counters, timer and Make must leave
  // space for the mat, including when the six room buttons move aside.
  const compact = [[380,320],[568,320],[812,245]];
  async function rotate(width,height) {
    await page.setViewport(width,height,{mobile:true});
    await wait(`scene.camera.view?.fullWidth===${width} && scene.camera.view?.fullHeight===${height}`);
    await frame();
    await wait(`const keys=[...document.querySelectorAll('.dock a')];
      return keys.length===6 && keys.every(hit) && hit('.busytab') &&
        hit('.play-launch').x<hit('.top button.meter').x;`);
  }
  for(const [w,h] of compact) {
    await rotate(w,h);
    await wait(`const r=document.querySelector('.mat-window').getBoundingClientRect();
      return r.height>=135 && r.width>=140 && hit('.fab') && hit('.mat-all');`);
    await tap('.mat-all');
    await wait(`const grid=document.querySelectorAll('.mat-grid[open] .toy-row button');
      return grid.length===22 && [...grid].every(hit);`);
    await tap('.mat-grid .round');
    await closed();
  }
  console.log('Mat · counters, flower, Make and all 22 toys on short screens');

  // On a full Mat a cloud, propeller or sail may sit across a
  // neighbour's face. Aim at the centre of each real toy at rest.
  await page.setViewport(390,844,{mobile:true});
  await frame();
  const hits=await page.eval(`
    const misses=[];
    let tested=0;
    scene.current.group.traverse(o=>{
      const id=o.userData.pick;
      if(!id?.startsWith('5-'))return;
      const centre=o.children.find(p=>p.material?.visible===false);
      if(!centre)return;
      const {x,y}=scene.toScreen(centre.getWorldPosition(centre.position.clone()));
      if(scene.hit(x,y,true)!==id)misses.push(id);
      tested++;
    });
    return {tested,misses};`);
  assert.deepEqual(hits,{tested:22,misses:[]});

  // All views are local until a real tool is chosen. Turn the shelf in
  // both directions, open every plate and page to all of Bear's levels.
  await page.setViewport(320,568,{mobile:true});
  await frame();
  await tap('.mat-all');
  await tap('.mat-grid [data-key="5-1"]');
  const currentToy=()=>page.eval('document.querySelector(".toybox button.on")?.dataset.key');
  const shelf=await page.eval('[...document.querySelectorAll(".toybox .toy-row button")].map(e=>e.dataset.key)');
  await page.key('ArrowLeft');
  assert.equal(await currentToy(),shelf.at(-1));
  await page.key('ArrowRight');
  for (const [i,id] of shelf.entries()) {
    if (i===11) await rotate(568,320);
    assert.equal(await currentToy(),id);
    assert.equal(await page.eval('!!document.querySelector(".mat-tools")'),false);
    await point('.turn-prev');
    const {x,y}=await point('.more-toy');
    await tap('.more-toy');
    await wait('document.querySelector(".more-toy").ariaExpanded==="true"');
    assert.equal(await page.eval(`!!document.elementFromPoint(${x},${y})?.closest(".mat-tools")`),false);
    await wait('!!document.querySelector(".mat-tools .acts")');
    if (!i) {
      for(let j=0;j<4 && !await page.eval('!!document.querySelector(".mat-page.up")');j++) {
        await tap('.mat-page');
        await frame();
      }
      assert.equal(await page.eval('!!document.querySelector(".mat-page.up")'),true);
      await wait('[...document.querySelectorAll(".levels button")].filter(hit).length===4');
      await tap('.mat-page');
      await wait('document.querySelector(".mat-tools").scrollTop===0');
    }
    if (i%2) await tap('.more-toy');
    else await page.key('Escape');
    await tap('.turn-next');
    await frame();
  }
  assert.equal(await currentToy(),'5-1');
  await page.key('Escape');
  await closed();
  // The wagon may leave while a card is open. Its toys are still on
  // the shelf, and must only appear on the stand until the wagon returns.
  const onStand=async id=>{
    await frame();
    await wait(`const r=document.querySelector('.mat-window').getBoundingClientRect();
      return scene.hit(r.x+r.width/2,r.y+r.height/2,true)===${JSON.stringify(id)};`);
  };
  await page.eval('fixture.away(true)');
  await tap('.mat-all');
  await tap('.mat-grid [data-key="5-1"]');
  await onStand('5-1');
  await tap('.turn-next');
  await onStand(shelf[1]);
  await tap('.more-toy');
  await page.eval('fixture.away(false)');
  await onStand(shelf[1]);
  await page.eval('fixture.away(true)');
  await onStand(shelf[1]);
  await tap('.mat-room .x');
  await closed();
  assert.equal(await page.eval('scene.current.anchor("5-1")'),null);
  await page.eval('fixture.away(false)');
  console.log('Turntable · all toys, controls, wrap, keyboard, rotation and away previews');

  await page.setViewport(390,844,{mobile:true});
  await frame();
  await page.eval(`
    window.star=()=>{
      const {x,y}=scene.toScreen(scene.current.guide());
      return document.elementFromPoint(x,y)===scene.canvas && scene.hit(x,y,true)==='deco:wind' && {x,y,id:0};
    };
    window.yaw=()=>scene.current.group.rotation.y;
    window.cap=()=>scene.current.group.getObjectByName("mat-winder");
  `);
  const still=await page.eval('yaw()');
  await finger('touchStart',await wait('star()'));
  await finger('touchEnd');
  await frame();
  assert.equal(await page.eval('yaw()'),still);
  await page.emulateMedia({'prefers-reduced-motion':'no-preference'});
  await frame();
  const knob=await wait('star()');
  await finger('touchStart',knob);
  await wait('cap().position.z<.1');
  await finger('touchMove',{...knob,x:knob.x+102});
  await wait('cap().rotation.z>1');
  await finger('touchCancel');
  await frame();
  assert.equal(await page.eval('yaw()'),still);
  await finger('touchStart',knob);
  await finger('touchMove',{...knob,x:knob.x-100});
  await finger('touchEnd');
  await wait('yaw()<'+(still-1.8));
  // Let the trailing bubbles finish. An overshooting return can leave a
  // giant bubble in front of the button even though the first tap worked.
  await wait(`const g=scene.current.group;
    const bubbles=[];g.traverse(o=>{if(o.userData.pick?.startsWith('deco:suds:')) bubbles.push(o)});
    return bubbles.length===16 && bubbles.every(o=>o.scale.x>.14 && o.scale.x<.31) && star();`);
  await finger('touchStart',await wait('star()'));
  await finger('touchEnd');
  await wait('yaw()>'+(still-2.1));
  await page.emulateMedia({'prefers-reduced-motion':'reduce'});
  await frame();
  await closed();
  console.log('Mat · wind, cancel, release, settle, repeat and reduced motion');


  await page.setViewport(390,844,{mobile:true});
  await frame();
  await tap('.mat-all');
  await finger('touchStart',await point('.mat-grid button[data-key="5-14"]'));
  await page.eval('fixture.remove("5-14")');
  await frame();
  await finger('touchEnd');
  await frame();
  assert.equal(await page.eval('document.querySelectorAll(".mat-grid[open] .toy-row button").length'),21);
  await tap('.mat-grid .round');
  await closed();
  await frame();
  console.log('Grid · removing a toy mid-press does not select its neighbour');

  // A timer completing under a finger must not turn the release into
  // an action on the mat underneath the dialog.
  await tap('.busytab');
  await finger('touchStart',await point('#busy-board [aria-label=Peekaboo]'));
  await page.eval('fixture.timers(0)');
  await wait('!document.querySelector("#busy-board[open],.busytab,.busy .timer")');
  await finger('touchEnd');
  await frame();
  await closed();
  await page.eval('fixture.timers(1)');
  await wait('document.querySelectorAll(".busy .timer").length===1');
  console.log('Timers · dismiss during touch and restart');

  await tap('.d-toys');
  await wait('!!document.querySelector(".toy-room .toy-strip")');
  for (const id of [14,1,22]) {
    await reveal('.toy-strip [data-key="toy:'+id+'"]');
    await wait(`location.hash==='#/toys/${id}' && !!document.querySelector('.toy-card:not([hidden]) .toy-head')`);
    await tap('.toy-room .x');
    await closed();
    await wait(`document.activeElement.dataset.key==='toy:${id}'`);
  }
  console.log('Shelf · three toy cards and return to the strip');

  // A canvas pointerup can create the Back button, Play or Make directly
  // under the finger. A follow-up synthetic mouse click must never reach it.
  for (const [width,height,id] of [[320,568,14],[568,320,4]]) {
    await page.setViewport(width,height,{mobile:true});
    await wait(`scene.camera.view?.fullWidth===${width}`);
    await frame();
    const cubby=await wait(`const o=scene.current.pickables().find(t=>t.userData.pick===${id});
      if(!o) return;
      const p=scene.toScreen(o.getWorldPosition(o.position.clone()));
      return scene.hit(p.x,p.y,true)==='${id}' && document.elementFromPoint(p.x,p.y)===scene.canvas && p;`);
    await page.eval(`window.unexpected=[];
      window.probe=e=>{if(e.target!==scene.canvas)unexpected.push(e.target.tagName)};
      window.addEventListener('click',probe,true);`);
    await finger('touchStart',{x:cubby.x,y:cubby.y,id:0});
    await finger('touchEnd');
    await frame();
    assert.deepEqual(await page.eval('window.removeEventListener("click",probe,true);return unexpected'),[]);
    assert.equal(await page.eval('location.hash'),'#/toys/'+id);
    await tap('.toy-room .x');
    await closed();
  }
  console.log('Shelf · one touch never clicks a new control beneath it');

  await page.setViewport(1280,800);
  await frame();
  await tap('.d-fridge');
  await wait('!!document.querySelector(".fridge-room")');
  await tap('.fridge-turns [aria-label=Next]');
  await frame();
  const jar = await wait(`const target=scene.current.pickables().find(o=>o.parent?.userData.pick==='4-10');
    if (!target) return;
    const p=scene.toScreen(target.getWorldPosition(target.position.clone()));
    return document.elementFromPoint(p.x,p.y)===scene.canvas && scene.hit(p.x,p.y,false)==='4-10' && p;`);
  await page.click(jar.x,jar.y);
  await wait('!!document.querySelector(".fridge-room .toy-card:not([hidden]) .acts")');
  await tap('.fridge-room .x');
  await closed();
  console.log('Fridge · select the last jar and return without a write');

  for(const [w,h] of compact) {
    await rotate(w,h);
    await wait(`const r=document.querySelector('.cold-window').getBoundingClientRect();
      return r.height>=135 && r.width>=140 && hit('.hatch-button') && hit('.fridge-turns [aria-label=Next]');`);
  }
  await tap('.d-bonk');
  await wait('!!document.querySelector(".arena-room.match")');
  for(const [w,h] of compact) {
    await rotate(w,h);
    await wait(`const r=document.querySelector('.rug-window').getBoundingClientRect();
      return r.height>=135 && r.width>=140 && hit('.strike .dice-btn') && hit('.squad button.on');`);
  }
  console.log('Fridge and Bonk · player controls and stage stay available');

  assert.deepEqual(await page.eval('fixture.rejected'),[]);
  assert.deepEqual(blocked,[]);
  assert.deepEqual(page.errors([/GL Driver Message \(OpenGL, Performance/i]).slice(0,3),[]);
  assert.deepEqual(server.outside,[]);
  status = 0;
} catch (e) {
  console.error(e, blocked, page.errors().slice(0,3));
  await page.screenshot('.smoke/player-failed.png').catch(()=>{});
}
finally { await browser.close(); server.close(); process.exit(status); }
