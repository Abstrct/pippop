#!/usr/bin/env node
/* Real taps, crossed fingers and scrubbing. Inspect the ink on the CPU
 * sheet without reading back the GPU or taking a dependency on its colours. */
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site=siteOf('https://example.github.io/mess');
process.env.VITE_GA_ID='off';
build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
const server=await serve(site);
const browser=await launchChrome();
try {
  const p=await browser.newPage({isolated:true});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    localStorage.setItem('pippop.quiet','1');
  `});
  await p.setViewport(390,844,{mobile:true,scale:1});
  const wait=source=>p.waitFor(source,{every:96,timeout:14000});
  const ev=source=>p.eval(source);
  const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id})),
  });
  const tool=name=>ev('tool("'+name+'")');
  const spot=(x,y)=>ev('point('+x+','+y+')');
  const tap=async pt=>{await touch('Start',pt);await touch('End');};
  const advance=frames=>ev('advance('+frames+')');
  const coverage=()=>ev('coverage()');
  await p.goto(server.origin+site.BASE+'#/play/49');
  await wait('!document.getElementById("boot") && !!document.querySelector(".play-surface:not([aria-busy])")');
  await ev(`
    const app=await import(document.querySelector('script[type=module][src]').src);
    const game=Object.values(app).find(v=>v?.renderer && v?.toScreen);
    const room=game.current;
    window.prop=name=>room.group.getObjectByName('mess-'+name);
    window.point=(x,y,z=0)=>{
      const p=game.toScreen(game.camera.position.clone().set(x,y,z));
      return [p.x,p.y];
    };
    window.tool=name=>point(...room.pickables().find(o=>o.userData.pick==='mess-'+name).position.toArray());
    const ink=prop('pane').material.map.image.getContext('2d');
    window.coverage=()=>{
      const d=ink.getImageData(0,0,ink.canvas.width,ink.canvas.height).data;
      let total=0;
      for(let i=3;i<d.length;i+=4)total+=d[i];
      return Math.round(total/255);
    };
    let t=0;
    window.advance=frames=>{while(frames-->0)room.tick(t+=1/60,1/60);};
    window.meshCount=()=>{let n=0;room.group.traverse(()=>n++);return n;};
  `);
  // Advance the actual room clock through the first idle demonstration.
  assert.ok(await ev(`
    for(let i=0;i<165;i++){
      if(document.querySelector('.play-hand.sliding'))return true;
      advance(1);
    }
    return false;
  `),'the first hint shows how to drag a tool');
  const meshes=await ev('meshCount()');
  const original=await coverage();
  assert.ok(original>2000,'missing starter splashes');
  for(const name of ['paint','jam','cream','flour']){
    const before=await coverage();
    await tap(await tool(name));await advance(43);
    assert.ok(await coverage()>before+600,name+' tap left no mark');
  }
  const splashed=await coverage();
  await touch('Start',await tool('sponge'));
  await touch('Move',await spot(1.26,3.44));
  await advance(2);
  assert.ok(await ev('prop("sponge").scale.y<prop("sponge").scale.x'),'the sponge squeezes under a hand');
  await touch('Move',await spot(-1.67,3.46));
  await touch('End');await advance(21);
  assert.ok(await coverage()<splashed*.9,'missing sponge trail');
  const scrubbed=await coverage();
  await touch('Start',await tool('blade'));
  await touch('Move',await spot(1.83,1.41));
  await touch('Move',await spot(-1.97,1.41));
  await touch('End');await advance(14);
  assert.ok(await coverage()<scrubbed*.72,'a fast blade should wipe a continuous strip');
  console.log('Paint, jam, ice cream, flour, squishing a sponge and a fast squeegee');

  await tap(await tool('shower'));await advance(57);
  assert.equal(await coverage(),0,'the rain reaches the bottom');
  await advance(118);
  assert.ok(await coverage()>0,'Bear splashes while shaking dry');
  const marks=await coverage();
  await touch('Start',await spot(-1.74,1.66),await spot(1.83,2.12));
  await touch('Move',await spot(1.74,1.66),await spot(-1.83,2.12));
  await touch('End');
  assert.ok(await coverage()>marks*3,'both hands leave prints');
  await touch('Start',await tool('paint'),await tool('sponge'));
  await touch('Move',await spot(.68,1),await spot(-.61,2));
  await touch('Cancel');await advance(44);
  assert.ok(await ev('["sponge","paint"].every(n=>prop(n).position.z<.3)'),'cancel returns both tools');
  await tap(await tool('rain'));await advance(54);
  assert.equal(await coverage(),0,'the star on the canopy also rinses');
  console.log('Shower, shake, paw prints, simultaneous tools, cancellation and the overhead rose');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await p.setViewport(320,568,{mobile:true,scale:1});
  await ev('await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);');
  for(let i=0;i<4;i++){
    await tap(await tool('jam'));await advance(2);
    assert.ok(await coverage()>0,'a tap still works with reduced motion');
    if(i===1){
      const spot=await coverage();
      await tap(await tool('blade'));await advance(2);
      assert.ok(await coverage()<spot*.35,'the entire squeegee strip survives reduced motion');
    }
    await tap(await tool('shower'));await advance(2);
    assert.equal(await coverage(),0);
  }
  assert.equal(await ev('meshCount()'),meshes,'strokes must not allocate more meshes');
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(server.outside,[]);
  console.log('Small phone, repeated reduced-motion cleanups and fixed scene size');
} finally {
  await browser.close();
  server.close();
}
