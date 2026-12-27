#!/usr/bin/env node
/* Exercise Sky as a guest with an offline roster and real browser input. */
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/skytest');
process.env.VITE_GA_ID = 'off';
process.env.VITE_LCD_URL = 'https://sky.invalid';
build(site, { reuse: !!process.env.SMOKE_NO_BUILD });
const server = await serve(site);
const browser = await launchChrome();
// Fill the mobile, then leave a short final page with a pet reachable via search.
const cap = 420;
const roster = Array.from({ length: cap + 7 }, (_, i) => ({
  id: '1-' + (i + 1), name: 'Pet ' + (i + 1), guildId: '0-5', planetId: '2-' + (i + 1),
}));
roster.at(-1).name = 'Pudding';
let status = 1;
try {
  const page = await browser.newPage({ isolated: true });
  await page.emulateMedia({ 'prefers-reduced-motion': 'reduce' });
  // The live feed stays disconnected. Chrome fulfills ledger requests locally, including card reads.
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.WebSocket = class {}' });
  let response = 'truncated';
  page.on('Fetch.requestPaused', ({ requestId, request }) => {
    const path = new URL(request.url).pathname;
    const data = path === '/structs/player' ? { Player: response === 'empty' ? [] : roster }
      : path.startsWith('/structs/player/') ? { Player: roster.find(k => path.endsWith('/' + k.id)) }
      : path.startsWith('/structs/planet/') ? { Planet: { id: path.split('/').at(-1) } }
      : path === '/structs/grid' ? { gridRecords: [] }
      : path === '/structs/guild' ? { Guild: [] }
      : path.endsWith('/blocks/latest') ? { block: { header: { height: '1' } } } : {};
    return page.send('Fetch.fulfillRequest', { requestId, responseCode: 200,
      responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: '*' }],
      body: Buffer.from(response === 'truncated' && path === '/structs/player' ? '' : JSON.stringify(data)).toString('base64') });
  });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
  const wait = expression => page.waitFor(expression, { timeout: 9000, every: 50 });
  const touch = (type, x, y) => page.send('Input.dispatchTouchEvent', {
    type, touchPoints: x == null ? [] : [{ x, y, id: 1 }],
  });
  const reachable = async keys => {
    assert.deepEqual(await page.eval(`${JSON.stringify(keys)}.filter(key => {
      const el = document.querySelector(key);
      if (!el) return true;
      const r = el.getBoundingClientRect();
      return r.width < 42 || r.height < 42 || r.top < 0 || r.left < 0 || r.bottom > innerHeight ||
        r.right > innerWidth || !el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
    })`), [], 'unreachable Sky controls at ' + page.viewport.width + 'px');
  };
  const controls = full => {
    const keys = ['.sky-find', '.sky-dice', '.sky-scale[aria-pressed="' + full + '"]'];
    if (!full) keys.push('.sky-prev', '.sky-next');
    return reachable(keys);
  };
  const card = () => wait('document.querySelector(".sky-pet:not([hidden]) h2")?.textContent');
  const close = async () => {
    await page.clickSel('.sky-pet .x');
    await wait('document.querySelector(".sky-pet").hidden');
  };
  const tapPet = async (i, dismiss = true) => {
    // Resizing can change the available space a frame after the roster reflows.
    // In reduced motion the intended target stays still once the camera has caught up.
    const { x, y } = await wait(`(async () => {
      const locate = () => {
        const p = sky.current.anchor(${i});
        return p && sky.toScreen(p);
      };
      const before = locate();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const spot = locate();
      if (!before || !spot || Math.hypot(spot.x - before.x, spot.y - before.y) > 1) return;
      return document.elementFromPoint(spot.x, spot.y)?.id === 'world' && spot;
    })()`);
    if (page.viewport.mobile) {
      await touch('touchStart', x, y);
      await touch('touchEnd');
    } else await page.click(x, y);
    await wait(`document.querySelector(".sky-pet:not([hidden]) h2")?.textContent === ${JSON.stringify(roster[i].name)}`);
    assert.equal(await page.eval('document.querySelector(".sky-pet .acts .sky").hash'), '#/mat/' + roster[i].id);
    if (dismiss) await close();
  };
  await page.setViewport(320, 568, { mobile: true });
  await page.goto(server.origin + site.BASE + '#/sky');
  await wait('!document.querySelector("#boot") && !!document.querySelector(".sky-tools [role=status] button")');
  // Use the same projected target as the helping hand, regardless of Vite's export names.
  await page.eval(`const entry = await import(document.querySelector('script[type=module][src]').src);
    window.sky = Object.values(entry).find(x => x?.toScreen && x.current?.anchor);
    window.hanging = () => Array.from({ length: sky.current.count().n }, (_, i) => i)
      .filter(i => sky.current.anchor(i));`);
  const play = '.sky-tools a[href="#/play/37"]', retry = '.sky-tools [role=status] button';
  const starColor = () => page.eval(`const star = sky.current.pickables().flatMap(o => [o, ...o.children])
    .find(o => o.isMesh && o.userData.pick === 'star'); return star.material.color.getHex();`);
  for (const [w, h] of [[320, 568], [568, 320]]) {
    await page.setViewport(w, h, { mobile: true });
    await wait(`sky.camera.view?.fullWidth === ${w} && sky.camera.view?.fullHeight === ${h}`);
    const star = await wait(`const spot = sky.toScreen(sky.current.guide());
      return document.elementFromPoint(spot.x, spot.y)?.id === 'world' && sky.hit(spot.x, spot.y, true) === 'star' && spot;`);
    const before = await starColor();
    await touch('touchStart', star.x, star.y);
    await touch('touchEnd');
    assert.notEqual(await starColor(), before, 'a pat needs feedback even with reduced motion');
    if (w > h) await page.eval('document.querySelector(".d-sky").focus()');
    await page.key('Space');
    assert.equal(await starColor(), before);
    await reachable([play, retry]);
    assert.deepEqual(await page.eval('hanging()'), []);
  }
  await wait(`document.querySelector('${play} img')?.naturalWidth`);
  await page.eval(`document.querySelector('${play}').focus()`);
  await page.key('Enter');
  await wait('document.querySelector(".play-room")?.dataset.toy === "37" && !!document.querySelector(".play-surface:not([aria-busy])")');
  await page.clickSel('.play-return[aria-label=Sky]');
  await wait(`!!document.querySelector('${retry}')`);
  // An empty roster is a valid reply, but Again should still make a fresh read.
  response = 'empty';
  await page.eval(`document.querySelector('${retry}').focus()`);
  await page.key('Enter');
  await wait(`document.querySelector('${retry}') === document.activeElement && document.querySelector('.sky-tools').textContent.includes('Empty')`);
  await reachable([play, retry]);
  response = 'ready';
  await page.key('Enter');
  await wait('document.activeElement.matches(".sky-dice:not([hidden])")');
  console.log('Sky · guest star, local mobile, return and keyboard retry after failed and empty reads');
  for (const [w, h, mobile] of [[1280, 800, false], [390, 844, true]]) {
    await page.setViewport(w, h, { mobile });
    await controls(false);
    await tapPet(0, false);
    await tapPet(0, false); // A pat on the focused animal leaves its card in place.
    await page.clickSel('.sky-prev');
    assert.equal(await card(), roster[cap - 1].name);
    await page.clickSel('.sky-next');
    assert.equal(await card(), roster[0].name);
    await close();
    const first = await page.eval('hanging()');
    assert.ok(first.length > 0 && first.length < roster.length);
    if (mobile) {
      await touch('touchStart', w * .8, h * .45);
      for (const x of [.6, .4, .2]) await touch('touchMove', w * x, h * .45);
      await touch('touchEnd');
    } else await page.clickSel('.sky-next');
    await wait('!sky.current.anchor(0) && hanging().length');
    assert.ok(await page.eval('document.querySelector(".sky-pet").hidden'));
    await tapPet(first.length);
    await page.clickSel('.sky-prev');
    await wait('!!sky.current.anchor(0)');
    assert.deepEqual(await page.eval('hanging()'), first);
    await page.clickSel('.sky-scale');
    await wait(`hanging().length === ${cap}`);
    await controls(true);
    if (mobile) await tapPet(0); // Picking on the whole mobile brings that pet back up close.
    else await page.clickSel('.sky-scale');
    await wait(`hanging().length === ${first.length}`);
    await controls(false);
    console.log(w + '×' + h + ' · ' + first.length + ' close · ' + cap + ' full');
  }
  for (const [w, h] of [[900, 520], [568, 320], [320, 568]]) {
    await page.setViewport(w, h, { mobile: true });
    await controls(false);
    await tapPet(0, false);
    await controls(false);
    await close();
  }
  await page.clickSel('.sky-find');
  await page.clickSel('.sky-results [aria-label=Next]');
  await wait('sky.current.count().n === 7');
  await page.clickSel('.sky-search .x');
  await page.setViewport(390, 844, { mobile: true });
  await wait('hanging().length === 7');
  await page.clickSel('.sky-find');
  await page.clickSel('.sky-results [aria-label=Back]');
  await wait(`sky.current.count().n === ${cap}`);
  await page.clickSel('#kid-find');
  await page.send('Input.insertText', { text: 'pudding' });
  await page.key('Enter');
  assert.equal(await card(), 'Pudding');
  await close();
  await page.clickSel('.sky-dice');
  assert.equal(await card(), 'Pudding');
  await close();
  // The selected species takes the front spot without putting the
  // roster ID in the Play link. Returning finds the card on its page.
  await page.clickSel('.sky-dice');
  assert.equal(await card(), 'Pudding');
  const species=['kitten','bunny','panda','mouse','cub','frog','fox','chick'];
  const index=roster.length-1;
  const pal=species[(index+3*Math.floor(index/8))%8];
  assert.equal(await page.eval('document.querySelector(".sky-pet .sky-play").hash'),'#/play/mobile-'+pal);
  await page.clickSel('.sky-pet .sky-play');
  await wait(`const friend=sky.current?.group.getObjectByName("mobile-${pal}");
    if(!friend)return false;
    const v=friend.getWorldPosition(friend.position.clone());
    return v.z>3 && Math.abs(v.x)<.24;`);
  // Simulate a long ride. A new arrival shifts Pudding's position
  // when Sky reads the roster again after its five-minute cache expires.
  roster.push({id:'1-428',name:'Mango',guildId:'0-2',planetId:'2-428'});
  await page.eval('const now=Date.now; Date.now=()=>now()+360000;');
  await page.clickSel('.play-return[aria-label=Sky]');
  await wait('!document.querySelector(".sky-pet")?.hidden && !!document.querySelector(".sky-pet h2")');
  assert.equal(await card(),'Pudding');
  assert.equal(await page.eval('sky.current.count().n'),8);
  assert.equal(await page.eval('document.querySelector(".sky-pet .sky-play").hash'),'#/play/mobile-'+pal);
  console.log('Sky · the chosen pet comes to the front, then returns to its own card');
  assert.deepEqual(page.errors([/GL Driver Message \(OpenGL, Performance/i]), []);
  assert.deepEqual(page.requests.filter(r => r.method === 'POST'), []);
  assert.deepEqual(server.outside, []);
  console.log('Passed Sky guest checks for picking, paging, swiping, zoom, Find and Dice');
  status = 0;
} catch (e) { console.error(e); }
finally { await browser.close(); server.close(); process.exit(status); }
