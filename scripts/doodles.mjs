#!/usr/bin/env node
/* Draw through the browser, then play with the resulting creatures.
 * No accounts, downloads from third parties or saved brush data. */
import assert from 'node:assert/strict';
import {launchChrome,sleep} from '../playtest/lib/cdp.mjs';
import {build,serve,siteOf} from './lib/pages.mjs';
const site=siteOf('https://example.github.io/doodles');
process.env.VITE_GA_ID='off';
build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
const server=await serve(site);
const browser=await launchChrome();
try {
  const p=await browser.newPage({isolated:true});
  const ev=s=>p.eval(s), wait=s=>p.waitFor(s,{every:40,timeout:15000});
  const view=(width,height)=>p.setViewport(width,height,{mobile:true,scale:Number(process.env.DOODLE_SCALE)||1});
  const shot=async label=>{
    if(process.env.DOODLE_SHOTS)await p.screenshot('.smoke/doodle-'+process.env.DOODLE_SHOTS+'-'+label+'.png');
  };
  const touch=(type,...pts)=>p.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
  const ready=id=>wait(`!document.querySelector('#boot,.play-retry') && document.querySelector('.play-room')?.dataset.toy==='${id}' && !!document.querySelector('.play-surface:not([aria-busy])')`);
  const tap=async pt=>{await touch('Start',pt);await touch('End');};
  const line=async (...points)=>{
    const [first,...more]=await ev('return '+JSON.stringify(points)+'.map(([x,y])=>spot(x,y))');
    await touch('Start',first);
    for(const pt of more)await touch('Move',pt);
    await touch('End');
  };
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    localStorage.setItem('pippop.quiet','1');
  `});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await view(390,844);
  if (process.env.DOODLE_CPU) await p.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.DOODLE_CPU)});
  await p.goto(server.origin+site.BASE+'#/play/11');await ready(11);
  await ev(`
    const entry=await import(document.querySelector('script[type=module][src]').src);
    window.game=Object.values(entry).find(o=>o?.renderer&&o?.toScreen);
    window.toy=()=>game.current.group;
    window.pets=()=>{
      const found=[];
      toy().traverseVisible(o=> {if(o.name.startsWith('doodle-'))found.push(o)});
      return found;
    };
    window.pet=kind=>pets().find(o=>o.name==='doodle-'+kind);
    window.project=v=>{const pt=game.toScreen(v); return [pt.x,pt.y]};
    window.spot=(x,y)=>project(toy().position.clone().set(x,y,0));
    window.where=o=>project(o.getWorldPosition(o.position.clone()));
    window.sheet=()=>{
      let paper;
      toy().traverse(o=>{
        const c=o.material?.map?.image;
        if(c instanceof HTMLCanvasElement && c.width===768 && c.height===442)paper=c;
      });
      return paper?.toDataURL();
    };
    window.wash=()=>where(game.current.pickables().find(o=>o.userData.pick==='wash'));
    window.advance=n=>{while(n-->0)game.current.tick(0,1/60)};
    await new Promise(requestAnimationFrame);
  `);
  await shot('before');
  const blank=await ev('sheet()');
  assert.ok(blank);
  await wait('document.querySelectorAll(".play-demo .play-drop").length===17');
  await sleep(600);await shot('trace');
  assert.ok(await ev('sheet()')===blank,'the demonstration must never draw on the paper');
  await line([-2.42,3.91]);
  await wait('!!pet("puff")');
  await sleep(380);await shot('puff');
  const loop=Array.from({length:23},(_,i)=>{
    const a=i*.288;
    return [2.22+.81*Math.cos(a),3.56+.84*Math.sin(a)];
  });
  await line(...loop);
  await wait('!!pet("loop")');
  await sleep(510);await shot('pair');
  await line([-2.85,2.19],[-2.35,2.73],[-1.9,2.36],[-1.53,2.22],[-1.15,2.42],[-.81,2.86],[-.47,2.69],[-.13,2.3],[.26,2.7],[.59,3.19]);
  await wait('!!pet("worm")');
  await sleep(160);await shot('hatch');
  await sleep(710);await shot('trio');
  const original=await ev('sheet()');
  assert.notEqual(original,blank);
  const [x,y]=await ev('where(pet("puff"))');
  await touch('Start',[x,y]);
  await touch('Move',[x+62,y-12]);
  await wait('where(pet("puff"))[0]>'+ (x+45));
  await shot('caught');
  await touch('End');
  await tap(await ev('where(pet("loop"))'));
  await sleep(390);await shot('sneeze');
  assert.ok(await ev('sheet()')===original,'a boop must leave the painting undisturbed');
  console.log('A dot, a loop and a wriggle hatch. Patting and dragging the faces keep the original ink.');
  await view(844,390);await sleep(320);await shot('landscape');
  assert.equal(await ev('pets().length'),3);
  await view(320,568);await sleep(380);await shot('phone');
  await tap(await ev('wash()'));
  await wait('!pets().length');
  await ev('advance(65)');
  await tap(await ev('wash()'));
  assert.ok(await ev('sheet()')===original,'Duck should restore the whole drawing');
  await ev('location.hash="#/play/48"');await ready(48);
  assert.ok(await ev('sheet()')===original,'the complete drawing should hang on the puppet theatre');
  await ev('location.hash="#/play/11"');await ready(11);
  await ev('document.querySelector(".play-surface").focus()');
  await p.key('Enter');
  await wait('!!pet("loop")');
  console.log('The wordless circle demo leaves no marks. Keyboard play traces the same curve and hatches a loop.');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await ev('advance(971); await new Promise(requestAnimationFrame)');
  const two=await ev('[spot(-1.4,3.6),spot(1.4,3.6)]');
  await touch('Start',...two);await touch('Cancel');
  assert.equal(await ev('pets().length'),0);
  await touch('Start',...two);await touch('End');
  await wait('pets().length===2');
  await sleep(120); await shot('reduced');
  const poses=await ev('pets().map(t=>t.position.toArray())');
  await ev('advance(90)');
  assert.deepEqual(await ev('pets().map(t=>t.position.toArray())'),poses);
  await line([0,2.1]);
  await line([-2.56,4.38]);
  assert.equal(await ev('pets().length'),3);
  await ev('advance(974)');
  assert.equal(await ev('pets().length'),0);
  if(process.env.DOODLE_STRESS) {
    // Longer than a centreline buffer, with every supported finger on
    // the glass. The drawing can grow without spawning more characters.
    await p.emulateMedia({'prefers-reduced-motion':'no-preference'});
    await view(390,844);await sleep(220);
    const paths=await ev(`Array.from({length:149},(_,i)=>Array.from({length:10},(_,j)=>
      spot(-3.14+j*.68+.37*Math.sin(i*.51+j),3.2+1.27*Math.cos(i*.272+j))))`);
    const frames=async()=>ev(`
      const stamps=[];
      for(let i=0;i<=60;i++) stamps.push(await new Promise(requestAnimationFrame));
      const times=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((a,b)=>a-b);
      const {calls,triangles}=game.renderer.info.render;
      return {calls,triangles,median:times[30].toFixed(1),p95:times[56].toFixed(1)};
    `);
    console.log('Resting easel',await frames());
    await touch('Start',...paths[0]);
    for(const pts of paths.slice(1))await touch('Move',...pts);
    await touch('End');await sleep(930);
    assert.equal(await ev('pets().length'),3);
    console.log('After ten brushes',await frames());
    await shot('busy');
    assert.ok(await ev(`pets().every(t=>{
      const pieces=t.children.find(o=>o.isInstancedMesh);
      return pieces.count<=pieces.instanceMatrix.count && pieces.instanceMatrix.array.every(Number.isFinite);
    })`));
  }
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(server.outside,[]);
  console.log('Rotations, Duck wash and undo, Show, cancelled touches, two-finger painting and reduced motion passed.');
} finally {
  await browser.close();
  server.close();
}
