#!/usr/bin/env node
// Real touch gestures on a local build. Advance the room clock between
// gestures so recovery, sleeping and returning a prize don't need timers.
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/bear');
process.env.VITE_GA_ID = 'off';
build(site, { reuse: !!process.env.SMOKE_NO_BUILD });
const server = await serve(site);
const browser = await launchChrome({ extraArgs: [
  '--disable-background-networking', '--disable-component-update', '--disable-sync',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
] });
try {
  const page = await browser.newPage({ isolated: true });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.WebSocket = class {};
    localStorage.setItem('pippop.quiet', '1');
  ` });
  await page.send('Network.setBlockedURLs', { urls: ['https://*', 'wss://*'] });
  await page.setViewport(390, 844, { mobile: true });
  const run = source => page.eval(source);
  const wait = source => page.waitFor(source, { timeout: 12000, every: 60 });
  const touch = (type, ...points) => page.send('Input.dispatchTouchEvent', {
    type: 'touch' + type, touchPoints: points.map(([x,y], id) => ({ x, y, id })),
  });
  async function room(id) {
    await run(`location.hash = '#/play/${id}'`);
    await wait(`!document.getElementById('boot') &&
      document.querySelector('.play-room')?.dataset.toy === '${id}' &&
      !!document.querySelector('.play-surface:not([aria-busy])')`);
    await run(`
      const app = await import(document.querySelector('script[type=module][src]').src);
      const game = Object.values(app).find(o => o?.renderer && o?.toScreen);
      const stage = game.current;
      window.advance = frames => { while (frames-- > 0) stage.tick(0,1/60); };
      window.item = key => {
        let match;
        stage.group.traverse(o => { if (o.userData.pick === key) match ??= o; });
        return match;
      };
      window.point = (node, x=0, y=0, z=0) => {
        const p = game.toScreen(node.localToWorld(node.position.clone().set(x,y,z)));
        return [p.x,p.y];
      };
      window.head = item('bear').getObjectByName('teddy-head');
      window.breath = item('bear').getObjectByName('breath');
      window.prize = () => item('pocket').parent.children.filter(o => o.userData.pick === 'prize').findIndex(o => o.visible);
      await new Promise(requestAnimationFrame);
    `);
  }

  async function stretch(reduced) {
    const [[l,ly],[r,ry]] = await run(`
      const rest = head.geometry.attributes.position.array.slice();
      window.pulled = () => {
        const {position,normal} = head.geometry.attributes;
        if (!normal.array.every(Number.isFinite)) throw Error('Invalid cheek normals');
        let left = 0, right = 0;
        for (let i=0; i<rest.length; i+=3) {
          const dx = position.array[i] - rest[i];
          left = Math.max(left,-dx);
          right = Math.max(right,dx);
        }
        return [left,right];
      };
      return [-.254,.254].map(x => point(head,x,-.039,.294));
    `);
    await touch('Start', [l,ly], [r,ry]);
    await touch('Move', [l-54,ly+23], [r+55,ry-20]);
    await run('advance(10)');
    assert.ok(await run('pulled().every(d => d > .1 && d < .21)'), 'Both sides should stretch');
    await touch(reduced ? 'Cancel' : 'End');
    await run(reduced ? 'advance(1)' : 'advance(60)');
    assert.deepEqual(await run('pulled()'), [0,0]);
  }

  await page.goto(server.origin + site.BASE + '#/play/4');
  await room(4);
  await stretch(false);
  await run(`head.geometry.addEventListener('dispose', () => { window.released = true; })`);
  const belly = await run("point(item('bear'),0,.38,.33)");
  await touch('Start', belly);
  await run('advance(137)');
  assert.ok(await run("item('bear').rotation.z > 1"), 'Holding should make Bear roll');
  await touch('End');
  await run('advance(222)');
  assert.ok(await run('breath.visible'));
  await touch('Start', belly);
  await run('advance(1)');
  assert.equal(await run('breath.visible'), false, 'The first touch wakes Bear');
  await touch('Cancel');
  await page.emulateMedia({ 'prefers-reduced-motion': 'reduce' });
  await room(1);
  assert.ok(await run('window.released'), 'Release the stretched geometry on leaving');
  await stretch(true);
  await touch('Start', belly);
  await touch('End');
  await wait(`JSON.parse(localStorage.getItem('pippop.pats'))?.[0] === 1`);
  console.log('Both cheeks stretch and recover. A hold, a nap, waking, cancellation and pats all work.');

  await page.emulateMedia({ 'prefers-reduced-motion': 'no-preference' });
  await room(8);
  const pouch = await run("point(item('pocket'))");
  const [x,y] = pouch;
  // Keep all three turns within the rocking window even when a software
  // renderer takes hundreds of milliseconds to present each frame.
  await run(`document.querySelector('.play-surface').addEventListener('pointerdown',
    e => { window.grip = e.pointerId; }, {once:true})`);
  await touch('Start', pouch);
  await run(`
    const surface = document.querySelector('.play-surface');
    for (const dx of [-50,-90,50,90,-50,-90]) {
      surface.dispatchEvent(new PointerEvent('pointermove', {
        pointerId: grip, pointerType: 'touch', buttons: 1, clientX: ${x}+dx, clientY: ${y}-90,
      }));
    }
  `);
  await touch('Move', [x-90,y-90]);
  await touch('End');
  await run('advance(77)');
  assert.ok(await run(`[0,1,2].every(i => item('button'+i).visible)`));
  await touch('Start', await run("point(item('button0'))"));
  await touch('End');
  await run('advance(11)');
  assert.ok(await run("item('button0').position.y > .6"), 'The star should hop');
  await run('advance(280)');
  assert.ok(await run(`[0,1,2].every(i => !item('button'+i).visible)`));
  await touch('Start', pouch);
  await touch('Move', [x-96,y-102]);
  await run('advance(50)');
  const gift = await run('prize()');
  assert.ok(gift >= 0);
  await touch('Move', pouch);
  await touch('End');
  await wait(`JSON.parse(localStorage.getItem('pippop.play.pocket')) === ${gift}`);
  await page.reload();
  await room(8);
  await touch('Start', pouch);
  await touch('End');
  await run('advance(50)');
  assert.equal(await run('prize()'), gift, 'The tucked present should be first after reload');
  await wait(`localStorage.getItem('pippop.play.pocket') === 'null'`);
  assert.deepEqual(page.exceptions, []);
  assert.deepEqual(server.outside, []);
  console.log('Pocket stars bounce and return. A tucked present survives a fresh document.');
} finally {
  await browser.close();
  server.close();
}
