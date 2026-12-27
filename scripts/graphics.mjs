#!/usr/bin/env node
/* Exercise a real WebGL loss with fingers on the glass. Run with
 * node scripts/graphics.mjs, or LAB_GPU=1 on a Mac for the Metal path. */
import assert from 'node:assert/strict';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { geo } from '../src/world/kit.ts';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

// Compare every triangle corner, including depth, shading normals and
// UV seams. Cover three bevel resolutions and a radius limited by depth.
for (const radius of [.015,.065,.115,.54]) {
  const w = 3.72, h = 1.82, d = .29;
  const r = Math.min(radius,d/2.01);
  const box = geo.box(w,h,d,radius);
  const ref = new RoundedBoxGeometry(w,h,d,r<.04 ? 2 : r<.08 ? 3 : 4,r);
  assert.equal(box,geo.box(w,h,d,radius));
  assert.equal(box.index.count,ref.attributes.position.count);
  for (const key of ['position','normal','uv']) {
    const {array,itemSize} = box.attributes[key];
    const target = ref.attributes[key].array;
    let error = 0;
    for (let i=0; i<box.index.count; i++) for (let j=0; j<itemSize; j++) {
      error = Math.max(error,Math.abs(array[box.index.array[i]*itemSize+j] - target[i*itemSize+j]));
    }
    assert.ok(error<1e-6, 'rounded box '+key+' error '+error);
  }
}

const site = siteOf('https://example.github.io/graphics');
process.env.VITE_GA_ID = 'off';
build(site);
const server = await serve(site);
const browser = await launchChrome();
let status = 1;
try {
  const p = await browser.newPage({ isolated: true });
  // Some devices refuse pixel reads independently of WebGL availability.
  // Neither the drum texture nor the paper toys should depend on them.
  const noReadback = `
    window.WebSocket = class {};
    CanvasRenderingContext2D.prototype.getImageData = () => {
      throw new DOMException('No readback','InvalidStateError');
    };
  `;
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: noReadback });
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

  // Use real touch IDs, then deliver each group of five moves in one
  // task so a slow CI runner cannot split the group across frames.
  await p.eval(`
    window.surface = document.querySelector('.play-surface');
    window.ids = [];
    surface.addEventListener('pointerdown', e => ids.push(e.pointerId));
  `);
  await touch('touchStart',[112,364],[152,364],[192,364],[232,364],[272,364]);
  assert.deepEqual(await p.eval(`
    const measure = canvas.getBoundingClientRect;
    const counts = [];
    for (const y of [387,405]) {
      await waitFrames(1);
      let reads = 0;
      canvas.getBoundingClientRect = () => { reads++; return measure.call(canvas); };
      ids.forEach((pointerId,i) => surface.dispatchEvent(new PointerEvent('pointermove',{
        pointerId, pointerType:'touch', clientX:112+i*40, clientY:y, buttons:1
      })));
      delete canvas.getBoundingClientRect;
      counts.push(reads);
    }
    return [ids.length, ...counts];
  `), [5,1,1], 'moving fingers share one fresh canvas measurement each frame');
  await touch('touchEnd');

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
  await p.waitFor('document.querySelectorAll(".paper-box").length === 1');
  await p.eval('document.querySelector(".paper-box").focus()');
  await p.key('Enter');
  assert.equal(await p.eval('document.querySelectorAll(".paper-key.lit").length'), 1);
  await restore();
  assert.ok(await p.eval('!document.querySelector(".paper-box, .paper-sky, .paper-sparks")'),
    'the restored room should take over from the picture toy');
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
  await p.close();

  // A fresh visitor might have neither WebGL nor any cached toy photos.
  // The welcome toy and playroom still work with the local vector symbols.
  const guest = await browser.newPage({ isolated: true });
  await guest.send('Page.addScriptToEvaluateOnNewDocument', { source: noReadback + `
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type.startsWith('webgl') ? null : context.call(this,type,...args);
    };
  ` });
  await guest.setViewport(390,844,{mobile:true});
  // Interrupt the initial download, before even the fallback can mount.
  // Both the star and the reload control must already be on the page.
  const blocked = ['https://*','*.webp*'];
  for (const asset of ['css','js']) {
    await guest.send('Network.setBlockedURLs', { urls: [...blocked,'*/assets/index-*.'+asset] });
    await guest.goto(server.origin+site.BASE+'#/hi');
    await guest.waitFor('!!document.querySelector("#boot.slow .boot-again")?.offsetHeight',{timeout:4000});
    assert.ok(!await guest.eval('document.body.dataset.room'));
  }
  assert.equal(await guest.eval(`const star = document.querySelector(".boot-buddy img");
    await star.decode(); return star.naturalWidth>0`),true);
  await guest.send('Network.setBlockedURLs', { urls: blocked });
  await guest.clickSel('.boot-again');
  await guest.waitFor('!document.getElementById("boot") && document.querySelectorAll(".paper-puppet svg").length === 3');
  // A context lost during renderer construction can signal restoration
  // later, even though no stage was ever mounted to replace the paper toy.
  await guest.eval('document.querySelector("#world").dispatchEvent(new Event("webglcontextrestored"))');
  assert.equal(await guest.eval('document.querySelectorAll(".paper-box").length'),1);
  assert.equal(await guest.eval('location.hash'),'#/hi');
  assert.equal(await guest.eval('document.querySelector(".parcel-key").inert'),true);
  await guest.clickSel('.paper-box');
  await guest.waitFor('!!document.querySelector(".paper-key.lit")');
  await guest.clickSel('.start-btn');
  await guest.waitFor('!!document.querySelector(".play-surface") && document.querySelectorAll(".paper-puppet svg").length === 3');
  await guest.drag(58,410,320,410,8);
  assert.equal(await guest.eval('document.querySelectorAll(".paper-key.lit").length'),3);
  await guest.key('ArrowRight');
  await guest.waitFor('document.querySelector(".play-room")?.dataset.toy === "5"');
  assert.equal(await guest.eval('document.querySelectorAll(".paper-key.lit").length'),0);
  // Even if old settings are readable, a failed write must not undo mute.
  await guest.eval(`
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key,value) {
      if (key === 'pippop.quiet') throw new DOMException('Full','QuotaExceededError');
      return save.call(this,key,value);
    };
  `);
  for (const enabled of ['false','true']) {
    await guest.clickSel('button[aria-label=Sound]');
    assert.equal(await guest.eval('document.querySelector("button[aria-label=Sound]").ariaPressed'),enabled);
  }
  // Give a tiny rotated screen large camera cutouts. Keep both arrows
  // and all three paper friends reachable in the actual opening.
  await guest.emulateMedia({'prefers-reduced-motion':'reduce'});
  await guest.eval('location.hash="#/toys"');
  await guest.waitFor('!!document.querySelector(".toy-row button")');
  await guest.clickSel('.toy-row button');
  await guest.waitFor('!!document.querySelector(".paper-detail")');
  for (const [w,h] of [[390,844],[568,320],[460,320],[320,568]]) {
    await guest.setViewport(w,h,{mobile:true});
    const insets = w>h ? {top:0,left:59,right:59,bottom:21} : {top:56,left:0,right:0,bottom:34};
    await guest.send('Emulation.setSafeAreaInsetsOverride',{insets});
    await guest.waitFor(`innerWidth===${w} && innerHeight===${h} && (() => {
      const buttons=document.querySelectorAll('.shelf-turns button');
      const puppets=document.querySelectorAll('.paper-puppet');
      if (buttons.length!==2 || puppets.length!==3) return false;
      return [...buttons,...puppets].every(el=>{
        const r=el.getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return r.width>0 && r.left>=0 && r.right<=innerWidth &&
          (el.closest('.paper-box') ?? el).contains(hit);
      });
    })()`,{timeout:4500});
  }
  assert.deepEqual(guest.errors([/Error creating WebGL context/, /\[network\].*(?:ERR_|404|cors)/i]), []);
  assert.equal(guest.requests.filter(r => r.method === 'POST').length, 0);
  await guest.close();

  // The browser can refuse 2D contexts independently of WebGL. Neither
  // the sky nor unrendered texture maps should strand this visitor.
  const flat = await browser.newPage({ isolated: true });
  await flat.send('Page.addScriptToEvaluateOnNewDocument', { source: noReadback + `
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type === '2d' ? null : context.call(this,type,...args);
    };
  ` });
  await flat.send('Network.setBlockedURLs', { urls: ['https://*'] });
  await flat.setViewport(390,844,{mobile:true});
  await flat.goto(server.origin+site.BASE+'#/play/4');
  // An empty mat sends a guest back to the present.
  for (const room of ['play','fridge','bonk','toys','sky','book','hi']) {
    if (room !== 'play') await flat.eval('location.hash="#/'+(room === 'hi' ? '' : room)+'"');
    await flat.waitFor(`document.body.dataset.room === '${room}' && !document.querySelector('#boot') &&
      document.querySelectorAll('.paper-puppet').length === 3`);
    await flat.clickSel('.paper-box');
    await flat.waitFor('!!document.querySelector(".paper-key.lit")');
  }
  assert.deepEqual(flat.errors([/\[network\].*(?:ERR_|404|cors)/i]), []);
  assert.equal(flat.requests.filter(r => r.method === 'POST').length, 0);
  assert.deepEqual(server.outside, []);
  console.log('Passed WebGL recovery, interrupted paint, drawer pause, rotation, navigation, input and picture fallback checks');
  status = 0;
} catch (e) { console.error(e); }
finally { await browser.close(); server.close(); process.exit(status); }
