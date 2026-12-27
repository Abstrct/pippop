#!/usr/bin/env node
/* Count actual scene draws separately from animation frames. Wait for real
 * idle periods so a browser event that keeps waking a room can't slip by.
 * Run with node scripts/idle.mjs, or LAB_GPU=1 on a Mac for Metal. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/idle');
process.env.VITE_GA_ID = 'off';
build(site);
const server = await serve(site);
const browser = await launchChrome();
let status = 1;
try {
  const p = await browser.newPage({ isolated: true });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.WebSocket = class {};
    localStorage.setItem('pippop.quiet','1');
  ` });
  await p.send('Network.setBlockedURLs', { urls: ['https://*'] });
  const viewport = (w,h) => p.setViewport(w,h,{ mobile: true, scale: process.env.LAB_GPU ? 2 : 1 });
  const touch = async ({x,y}) => {
    await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await viewport(390,844);
  await p.emulateMedia({'prefers-reduced-motion':'no-preference'});
  await p.goto(server.origin+site.BASE+'#/hi');
  await p.waitFor('!document.getElementById("boot") && !!document.querySelector(".hello")');
  await p.eval(`
    const entry = await import(document.querySelector('script[type=module][src]').src);
    window.game = Object.values(entry).find(x => x?.renderer && x?.toScreen);
    window.sample = async ms => {
      const stage = game.current, tick = stage.tick, render = game.renderer.info.render;
      const frame = () => new Promise(requestAnimationFrame);
      const start = await frame(), initial = render.frame;
      let ticks = 0, frames = 0, elapsed;
      stage.tick = function(...args) { ticks++; tick.apply(this,args); };
      try {
        do { frames++; elapsed = (await frame()) - start; } while (elapsed < ms);
        return { frames, ticks, draws:render.frame-initial, elapsed };
      } finally { stage.tick = tick; }
    };
  `);
  async function visit(room) {
    await p.eval(`location.hash = '#/${room}'`);
    await p.waitFor(`document.body.dataset.room === "${room.split('/')[0]}" && !!game.current`);
    await sleep(10600);
  }
  async function idle(room, hz) {
    await visit(room);
    const { frames, ticks, draws, elapsed } = await p.eval('sample(1250)');
    const fps = draws * 1000 / elapsed;
    console.log(room, hz+' Hz target · '+fps.toFixed(1)+' draws/s · '+ticks+' ticks in '+frames+' frames');
    assert.equal(ticks,frames,'render pacing must not change simulation timing');
    assert.ok(draws > 0 && fps <= hz + 1, 'idle draws');
    assert.ok(draws >= Math.min(frames, hz * elapsed / 1000) * .48, 'animation should keep moving');
  }
  async function awake(reason) {
    const { frames, ticks, draws } = await p.eval('sample(510)');
    assert.equal(ticks,frames,reason+' must keep the room ticking');
    assert.equal(draws,frames,reason+' must restore every draw');
    console.log(reason+' · '+draws+'/'+frames+' frames drawn');
  }
  await idle('hi',30);
  await touch(await p.eval('game.toScreen(game.current.guide())'));
  await awake('Touching the parcel');
  await p.waitFor('let up=false;game.current.group.traverseVisible(o=>{if(o.userData.pick==="guest")up=true});return up');

  await idle('book',30);
  await p.clickSel('.book-page .flow');
  await p.waitFor('!!document.querySelector(".flow.telling")');
  await awake('Opening a story');
  await p.waitFor('!document.querySelector(".flow.telling") && game.current.pickables().length===22');

  await idle('toys',30);
  await p.key('1');
  await awake('Keyboard');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await idle('hi',5);
  await viewport(844,390);
  await p.waitFor('game.camera.aspect > 1');
  await awake('Rotation');
  await viewport(390,844);

  await idle('book',5);
  await touch(await p.eval(`const r=document.querySelector('.flow').getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};`));
  await awake('Touching a story');
  assert.ok(await p.eval('!!document.querySelector(".flow.telling > .playing:first-child")'));

  await idle('toys',5);
  await p.eval('game.renderer.forceContextLoss()');
  await p.waitFor('!game.ok');
  await sleep(300);
  await p.eval('game.renderer.forceContextRestore()');
  await p.waitFor('game.ok && game.renderer.info.render.calls > 0');
  await awake('Graphics recovery');

  await visit('play/4');
  await awake('Play left alone');
  assert.deepEqual(p.errors([/\[network\].*(?:ERR_|404|cors)/i,/GL Driver Message \(OpenGL, Performance/i]),[]);
  assert.equal(p.requests.filter(r=>r.method==='POST').length,0);
  assert.deepEqual(server.outside,[]);
  status=0;
} catch (e) { console.error(e); }
finally { await browser.close(); server.close(); process.exit(status); }
