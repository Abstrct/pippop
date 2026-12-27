#!/usr/bin/env node
/* Exercise a real WebGL loss with fingers on the glass. Run with
 * node scripts/graphics.mjs, or LAB_GPU=1 on a Mac for the Metal path. */
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/graphics');
process.env.VITE_GA_ID = 'off';
build(site);
const server = await serve(site);
const browser = await launchChrome();
let status = 1;
try {
  const p = await browser.newPage({ isolated: true });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.WebSocket = class {}' });
  await p.send('Network.setBlockedURLs', { urls: ['https://*'] });
  const viewport = (w,h) => p.setViewport(w,h,{ mobile: true, scale: 1 });
  const touch = (type,...points) => p.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x,y],id) => ({x,y,id})),
  });
  const ready = id => p.waitFor(`!document.getElementById('boot') &&
    !!document.querySelector('.play-surface:not([aria-busy])') &&
    document.querySelector('.play-room')?.dataset.toy === '${id}'`, { timeout: 15000 });
  await viewport(390,844);
  await p.goto(server.origin+site.BASE+'#/play/11');
  await ready(11);
  await p.eval(`
    const entry = await import(document.querySelector('script[type=module][src]').src);
    window.game = Object.values(entry).find(x => x?.toScreen && x?.renderer);
    window.canvas = game.renderer.domElement;
    window.waitFrames = async n => { while (n--) await new Promise(requestAnimationFrame); };
    window.contextEvent = name => new Promise(resolve => canvas.addEventListener(name,resolve,{once:true}));
    await waitFrames(2);
    game.current.group.traverseVisible(o => {
      const map = o.material?.map;
      if (o.material?.isMeshBasicMaterial && map?.isCanvasTexture && !map.generateMipmaps) window.ink = map;
    });
    if (!window.ink) throw Error('Missing painting surface');
    window.version = ink.version;
    window.ticks = 0;
    const tick = game.current.tick;
    game.current.tick = (...args) => { ticks++; tick(...args); };
  `);
  const lose = async () => {
    assert.equal(await p.eval(`
      const lost = contextEvent('webglcontextlost');
      game.renderer.forceContextLoss();
      const event = await lost;
      const t = ticks;
      await waitFrames(3);
      return event.defaultPrevented && !game.ok && ticks === t;
    `), true, 'world should pause during context loss');
  };
  const restore = async () => {
    assert.equal(await p.eval(`
      const restored = contextEvent('webglcontextrestored');
      game.renderer.forceContextRestore();
      await restored;
      await waitFrames(4);
      return game.ok && game.renderer.info.render.calls > 0 &&
        canvas.width > 0 && canvas.height > 0 && game.renderer.getContext().getError() === 0;
    `, {timeout: 20000}), true, 'renderer should draw cleanly after restoration');
  };

  // Old fingers are still physically down when the same paint room returns.
  await touch('touchStart',[159,362],[228,383]);
  assert.ok(await p.eval('ink.version > version'));
  await lose();
  await p.eval('window.painted = ink.version;');
  await restore();
  await touch('touchMove',[199,349],[241,345]);
  await touch('touchEnd');
  assert.ok(await p.eval('ink.version === painted'), 'cancelled brushes must stay up');
  await touch('touchStart',[199,339]);
  await touch('touchEnd');
  assert.ok(await p.eval('ink.version > painted'), 'a new finger should paint');

  await p.clickSel('.play-choose');
  assert.ok(await p.eval(`
    await waitFrames(5);
    const frame = game.renderer.info.render.frame;
    await waitFrames(6);
    return !document.querySelector('.play-drawer').hidden && game.renderer.info.render.frame === frame;
  `), 'the covered stage should rest while browsing pictures');

  // Change both the room and the screen orientation during a second outage.
  await lose();
  await viewport(844,390);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await p.eval("window.old = game.current; location.hash = '#/toys';");
  await p.waitFor('game.current && game.current !== old');
  await restore();
  assert.ok(await p.eval('canvas.width > canvas.height && game.camera.aspect > 1'));
  await viewport(390,844);
  await p.eval("location.hash = '#/play/15';");
  await ready(15);
  assert.equal(await p.eval(`
    await waitFrames(3);
    window.tab = game.current.pickables().find(o => o.userData.pick === 'pull');
    const p = game.toScreen(tab.getWorldPosition(tab.position.clone()));
    return game.hit(p.x,p.y,true);
  `), 'pull', 'a new room should still receive hits under reduced motion');
  await p.eval("document.querySelector('.play-surface').focus();");
  await p.key('Enter');
  await p.waitFor('tab.position.x > 3');
  assert.equal(await p.eval('game.renderer.getContext().getError()'), 0);
  assert.deepEqual(p.errors([/\[network\].*(?:ERR_|404|cors)/i, /GL Driver Message \(OpenGL, Performance/i]), []);
  assert.equal(p.requests.filter(r => r.method === 'POST').length, 0);
  assert.deepEqual(server.outside, []);
  console.log('Passed WebGL recovery, interrupted paint, drawer pause, rotation, navigation, hit testing and keyboard checks');
  status = 0;
} catch (e) { console.error(e); }
finally { await browser.close(); server.close(); process.exit(status); }
