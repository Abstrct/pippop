#!/usr/bin/env node
/* Play the actual press by touch. Check the castings on the performer,
 * including when a storage write isn't possible or has not run yet. */
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/factory');
process.env.VITE_GA_ID='off';
build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
const server = await serve(site);
const browser = await launchChrome();

try {
  const p = await browser.newPage({isolated:true});
  const ev = s=>p.eval(s);
  const wait = s=>p.waitFor(s,{every:50,timeout:15000});
  const touch = (type,...points)=>p.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],id)=>({id,x,y})),
  });
  const ready = async ()=>{
    await wait(`!document.querySelector('#boot,.play-retry') &&
      document.querySelector('.play-room')?.dataset.toy==='51' &&
      !!document.querySelector('.play-surface:not([aria-busy])')`);
    await ev(`
      const entry=await import(document.querySelector('script[type=module][src]').src);
      window.game=Object.values(entry).find(o=>o?.renderer && o?.toScreen);
      window.rows=['head','body','feet'];
      window.tool=label=>game.current.pickables().find(m=>m.userData.pick==='factory-'+label);
      window.xy=label=>{
        const {x,y}=game.toScreen(tool(label).position);
        return [x,y];
      };
      window.selection=()=>rows.map(name=>{
        const group=game.current.group;
        const index=[0,1,2,3].filter(k=>{
          const o=group.getObjectByName('factory-'+name+'-'+k);
          return o.visible && o.parent.userData.pick==='factory-friend';
        });
        if(index.length!==1)throw Error('Wrong number of '+name+' parts on the animal');
        return index[0];
      });
      window.count=()=>{let n=0;game.current.group.traverse(()=>n++);return n;};
      window.step=n=>{for(let i=0;i<n;i++)game.current.tick(i/60,1/60)};
      window.performing=()=>game.current.group.getObjectByName('factory-spark').visible;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    `);
  };
  const handles=()=>ev(`
    await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
    return game.current.pickables().every(o=>{
      const {x,y}=game.toScreen(o.position);
      return document.elementFromPoint(x,y)?.closest('.play-surface') && game.hit(x,y,true)===o.userData.pick;
    })
  `);
  const point=key=>ev('xy("'+key+'")');
  const tap=async (...keys)=>{
    await touch('Start',...await Promise.all(keys.map(k=>point(k))));
    await touch('End');
  };
  const selection=()=>ev('selection()');
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    localStorage.setItem('pippop.quiet','1');
  `});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await p.setViewport(390,844,{mobile:true,scale:1});
  await p.goto(server.origin+site.BASE+'#/play/51');
  await ready();
  assert.ok(await handles(),'each target should be accessible on the phone');
  const initial=await ev('count()');
  assert.deepEqual(await selection(),[0,0,0]);
  await p.key('Enter');
  await ev('step(64)');
  assert.deepEqual(await selection(),[1,0,0],'keyboard follows the sliding hand');
  await touch('Start',await point('head'));
  await touch('Move',await point('right-head'));
  await ev('step(3)');
  assert.ok(await ev("game.current.group.getObjectByName('factory-head-0').scale.x>.8"),
    'the incoming part grows under the moving finger');
  await touch('End');
  assert.deepEqual(await selection(),[0,0,0],'dragging back restores the previous piece');
  await touch('Start',await point('left-body'));
  await touch('Move',await point('body'));
  await touch('Cancel');
  assert.deepEqual(await selection(),[0,0,0],'cancel leaves the animal alone');
  await tap('body','feet');
  assert.deepEqual(await selection(),[0,1,1],'two fingers operate separate rows');
  await ev('step(38)');
  assert.ok(await ev('performing()'),'changing all three rows brings the animal to life');
  await ev('step(156)');
  assert.equal(await ev('performing()'),false);
  await tap('play');await ev('step(21)');
  assert.ok(await ev('performing()'),'the red triangle replays the same animal');
  await tap('left-body','left-feet');
  assert.deepEqual(await selection(),[0,0,0]);
  console.log('Sliding hint, reversal, cancellation, simultaneous taps and replay');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const [width,height] of [[1280,800],[568,320],[320,568]]) {
    await p.setViewport(width,height,{mobile:width<700,scale:1});
    assert.ok(await handles(),'all ten hit centres at '+width+'x'+height);
  }
  // Turn each carousel all the way around. Every model is assembled and
  // rendered at least once without adding any new objects to the scene.
  for(let h=0;h<4;h++) {
    for(let b=0;b<4;b++) {
      for(let f=0;f<4;f++) {
        await ev('await new Promise(requestAnimationFrame)');
        assert.deepEqual(await selection(),[h,b,f]);
        assert.equal(await ev('count()'),initial);
        await tap('right-feet');
      }
      await tap('right-body');
    }
    await tap('right-head');
  }
  assert.deepEqual(await selection(),[0,0,0]);
  console.log('All 64 combinations, reduced motion, stable scene size and narrow screens');

  await tap('left-head','right-body','left-feet');
  await p.reload();await ready();
  assert.deepEqual(await selection(),[3,1,3],'the favourite survives a reload');
  await ev('localStorage.setItem("pippop.play.factory","[3,4,1]")');
  await p.reload();await ready();
  assert.deepEqual(await selection(),[0,0,0],'discard malformed choices');
  await ev('Storage.prototype.setItem=()=>{window.writeAttempted=true;throw Error("Full")};');
  await tap('body');await wait("window.writeAttempted && selection()[1]===1");
  await ev("location.hash='#/play/4'");
  await wait("document.querySelector('.play-room')?.dataset.toy==='4' && !!document.querySelector('.play-surface:not([aria-busy])')");
  await ev("location.hash='#/play/51'");await ready();
  assert.deepEqual(await selection(),[0,1,0],'a full store keeps the newest choice in this tab');
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(server.outside,[]);
  assert.deepEqual(p.requests.filter(r=>r.method==='POST'),[]);
  console.log('Reload, malformed choices and unavailable storage');
} finally {
  await browser.close();
  server.close();
}
