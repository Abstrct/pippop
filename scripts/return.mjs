#!/usr/bin/env node
/* Close the actual local server and clear Chrome's HTTP cache. A warm
 * tab shouldn't be enough to pass this test. No player or network. */
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {launchChrome,sleep} from '../playtest/lib/cdp.mjs';
import {build,serve,siteOf} from './lib/pages.mjs';

const site = siteOf('https://example.github.io/return');
process.env.VITE_GA_ID='off';
build(site);
const server=await serve(site,{compress:true,cache:true});
const base=server.origin+site.BASE;
const browser=await launchChrome();
let stopped=false;
try {
  const p=await browser.newPage({isolated:true});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    localStorage.setItem('pippop.quiet','1');
  `});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await p.setViewport(375,667,{mobile:true,scale:1});
  const wait=s=>p.waitFor(s,{timeout:14000,every:100});
  const ready='!!document.querySelector(".play-surface:not([aria-busy])") && !document.getElementById("boot")';
  const cached=async()=>p.eval(`const names=await caches.keys(); const keys=await Promise.all(names.map(async n=>(await (await caches.open(n)).keys()).map(k=>k.url))); return keys.flat();`);
  // Start this photo before there is a worker. Finish it only once
  // the worker is active, too late for the initial list of resources.
  let late;
  p.on('Fetch.requestPaused',({requestId})=>{late=requestId;});
  await p.send('Fetch.enable',{patterns:[{urlPattern:'*/play/47.webp'}]});
  await p.goto(base);
  await p.eval('void fetch("play/47.webp").then(r=>r.blob())');
  await wait('!!navigator.serviceWorker.controller && !!document.querySelector(".start-btn")');
  assert.ok(late);
  await p.send('Fetch.continueRequest',{requestId:late});
  await p.send('Fetch.disable');
  await wait('!!(await caches.match("play/47.webp"))');
  await wait('!!(await caches.match(document.querySelector("script[type=module]").src))');
  await sleep(350);
  const first=await cached();
  console.log('First visit', first.map(x=>x.split('/').at(-1)).join(' '));
  assert.ok(first.some(x=>x.includes('/assets/three-')));
  assert.ok(first.some(x=>x.includes('/assets/hi-')));
  assert.ok(!first.some(x=>x.includes('/assets/player-')));
  await p.clickSel('.start-btn');
  await wait(ready);
  await p.eval("location.hash='#/play/11'");
  await wait(ready+' && location.hash==="#/play/11" && document.querySelector(".play-room").dataset.toy==="11"');
  await p.eval('await fetch("toys.webp?test=1");await fetch("robots.txt");');
  await sleep(500);
  const files=await cached();
  assert.ok(files.length>first.length);
  assert.ok(files.every(f=>f.startsWith(base)&&!f.includes('?')&&!f.includes('robots.txt')));
  assert.deepEqual(p.exceptions,[]);

  // Deploy changed script URLs while the old worker controls a tab.
  // The new version must keep its own launch files before taking over.
  const old=await p.eval('document.querySelector("script[type=module]").src');
  process.env.VITE_LCD_URL='https://replacement.invalid';
  build(site);
  const index=join(site.OUT,'index.html');
  await writeFile(index,(await readFile(index,'utf8')).replace('<html ','<html data-version="next" '));
  await p.goto(base+'?latest');
  await wait('document.documentElement.dataset.version==="next" && !!document.querySelector(".start-btn")');
  const next=await p.eval('document.querySelector("script[type=module]").src');
  assert.notEqual(old,next);
  await p.eval('const registration=await navigator.serviceWorker.ready;await registration.update()');
  await wait('!!(await navigator.serviceWorker.ready).waiting');
  await wait('!!(await caches.match(document.querySelector("script[type=module]").src))');
  await p.goto('about:blank');
  await sleep(850);
  await p.goto(base);
  await wait('document.documentElement.dataset.version==="next" && !!document.querySelector(".start-btn")');
  await wait('!(await caches.match('+JSON.stringify(old)+'))');
  await p.clickSel('.start-btn');
  await wait(ready);
  await p.eval("location.hash='#/play/11'");
  await wait(ready+' && document.querySelector(".play-room").dataset.toy==="11"');
  // An updated photograph can have the same URL. Simulate expiry of
  // the HTTP cache without removing the worker's offline copy.
  const photo=()=>p.eval('return (await (await fetch("play/1.webp")).arrayBuffer()).byteLength');
  const original=await photo();
  const updated=await readFile(join(site.OUT,'play/2.webp'));
  assert.notEqual(original,updated.length);
  await wait('!!(await caches.match("play/1.webp"))');
  await writeFile(join(site.OUT,'play/1.webp'),updated);
  await p.send('Network.clearBrowserCache');
  assert.equal(await photo(),updated.length);
  await wait('(await (await caches.match("play/1.webp")).arrayBuffer()).byteLength==='+updated.length);
  await sleep(450);
  assert.deepEqual(server.outside,[]);
  server.close(); stopped=true;
  await p.send('Network.clearBrowserCache');
  await p.goto('about:blank');
  await p.goto(base);
  await wait('!!document.querySelector(".start-btn") && !document.querySelector("#boot")');
  assert.equal(await photo(),updated.length);
  assert.equal(await p.eval('document.querySelector("script[type=module]").src'),next);
  assert.equal(await p.eval('document.documentElement.dataset.version || ""'),'');
  await p.clickSel('.start-btn');
  await wait(ready);
  await p.eval("location.hash='#/play/11'");
  await wait(ready+' && document.querySelector(".play-room").dataset.toy==="11"');
  assert.deepEqual(p.exceptions,[]);
  console.log('Passed static cache, live updates, offline restart, Bear and Paint.');
} finally {
  if(!stopped) server.close();
  await browser.close();
}
