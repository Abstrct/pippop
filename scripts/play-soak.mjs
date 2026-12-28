#!/usr/bin/env node
/* Real-time playroom stress test. Run two warm-up circuits and compare the
 * resources still live at the same point on every subsequent trip. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const rounds = Math.max(2,Number(process.env.PLAY_ROUNDS) || 3);
const dwell = Math.max(300,Number(process.env.PLAY_DWELL) || 1200);
const site = siteOf('https://example.github.io/soak');
process.env.VITE_GA_ID = 'off';
build(site);
const server = await serve(site);
const browser = await launchChrome();
let status = 1;
try {
  const p = await browser.newPage({ isolated:true });
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.WebSocket = class {}'});
  await p.send('Network.enable');
  await p.send('Network.setBlockedURLs',{urls:['https://*']});
  await p.setViewport(390,844,{mobile:true,scale:2});
  await p.goto(server.origin+site.BASE+'#/play/53');
  const ready = id => p.waitFor('!document.getElementById("boot") && !!document.querySelector(".play-surface:not([aria-busy])") && document.querySelector(".play-room")?.dataset.toy==="'+id+'"',{timeout:9000,every:45});
  await ready(53);
  await p.eval(`const entry = await import(document.querySelector('script[type=module][src]').src);
    window.game=Object.values(entry).find(x=>x?.toScreen && x?.renderer);
    window.frames=[];
    let past;
    requestAnimationFrame(function sample(t) {
      if(past && frames.length<4096) frames.push(t-past);
      past=t;
      requestAnimationFrame(sample);
    }); return !!game;`);
  const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const errors=()=>p.errors([/\[network\].*(?:ERR_|404|cors)/i,/GL Driver Message \(OpenGL, Performance/i]).slice(0,4);
  const start = Date.now();
  let baseline;
  for(let n=0;n<rounds;n++) {
    const samples = [];
    const landscape=n%2===1;
    const [w,h]=landscape?[844,390]:[390,844];
    const x=w*.5,y=h*.5;
    await p.setViewport(w,h,{mobile:true,scale:2});
    await p.emulateMedia({'prefers-reduced-motion':n%3===2?'reduce':'no-preference'});
    const seen = new Set();
    for (let step=0;step<55;step++) {
      const begin=Date.now();
      await p.clickSel('.play-next');
      const id=await p.eval('Number(document.querySelector(".play-room").dataset.toy)');
      assert.ok(!seen.has(id),'repeated toy '+id);
      seen.add(id);
      await ready(id);
      await sleep(65);
      await touch('touchStart',[x,y]); await touch('touchEnd');
      const points=i=>Array.from({length:(n+id)%5+1},(_,k)=>[x+103*Math.sin(i*.34+k*1.2),y+72*Math.cos(i*.55+k*1.6)]);
      await touch('touchStart',...points(0));
      for(let i=1;i<=12;i++) await touch('touchMove',...points(i));
      await touch((id+n)%4?'touchEnd':'touchCancel');
      if(id%4===0) {
        await p.eval('document.querySelector(".play-surface").focus();');
        await p.key('Enter');
      }
      if((id+n)%7===0) {
        await p.clickSel('.play-choose');
        await p.key('ArrowRight'); await p.key('Escape');
      }
      await sleep(Math.max(0,dwell-(Date.now()-begin)));
      samples.push(await p.eval(`const {memory,render,programs}=game.renderer.info;
        const times=frames.splice(0).sort((a,b)=>a-b);
        return {...memory,programs:programs.length,calls:render.calls,triangles:render.triangles,
          frames:times.length,p95:times[Math.floor(times.length*.95)],id:${id}};`));
      assert.deepEqual(errors(),[],'toy '+id+' '+JSON.stringify(errors()));
    }
    assert.equal(samples.at(-1).id,53);
    await p.send('HeapProfiler.collectGarbage');
    const {nodes,jsEventListeners} = await p.send('Memory.getDOMCounters');
    const heap=Math.round((await p.send('Runtime.getHeapUsage')).usedSize/104857.6)/10;
    const {geometries,textures,programs} = samples.at(-1);
    const worst = key => samples.toSorted((a,b)=>b[key]-a[key]).slice(0,3).map(s=>[s.id,Math.round(s[key])]);
    const info={round:n+1,seconds:Math.round((Date.now()-start)/1000),geometries,textures,programs,nodes,jsEventListeners,heap,
      frames:samples.reduce((total,s)=>total+s.frames,0),calls:worst('calls'),triangles:worst('triangles'),p95:worst('p95')};
    console.log(JSON.stringify(info));
    if(n===1) baseline=info;
    // Account for optional decorations, late font loads and cached materials.
    if(n>=2) {
      assert.ok(geometries<=baseline.geometries+24,'geometry growth');
      assert.ok(textures<=baseline.textures+6,'texture growth');
      assert.ok(jsEventListeners<=baseline.jsEventListeners+48,'listener growth');
    }
  }
  assert.deepEqual(server.outside,[]);
  assert.equal(p.requests.filter(r=>r.method==='POST').length,0);
  status=0;
} catch(e) { console.error(e); }
finally { await browser.close(); server.close(); process.exit(status); }
