#!/usr/bin/env node
/* Exercise every local toy through the browser input pipeline, with an empty profile.
 * No accounts, enrollment, or game transactions. PLAY_FRAMES=60 samples a longer loop.
 * Use LAB_GPU=1 to measure with the local hardware renderer. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { siteOf, build, serve } from './lib/pages.mjs';
import { decodePng, measure } from './lib/png.mjs';

const site = siteOf('https://example.github.io/playtest');
process.env.VITE_GA_ID = 'off';
build(site, { reuse: !!process.env.SMOKE_NO_BUILD });
const server = await serve(site);
// Exercise the real Web Audio graph with a silent device on headless hosts.
const browser = await launchChrome({extraArgs:['--disable-audio-output']});
let status = 1;
try {
  const page = await browser.newPage({ isolated: true });
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.WebSocket = class {}'});
  await page.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  const allowed = [/\[network\].*(?:ERR_|404|cors)/i,/WebSocket connection to 'wss:/i,/GL Driver Message \(OpenGL, Performance/i];
  const ready = id => page.waitFor('document.querySelector(".play-room")?.dataset.toy === "'+id+
    '" && !!document.querySelector(".play-surface:not([aria-busy])")', { every: 45, timeout: 9000 });
  const touch = (type, ...points) => page.send('Input.dispatchTouchEvent', { type, touchPoints:points.map(([x,y],id)=>({x,y,id})) });
  const pictures = () => page.waitFor(`document.querySelectorAll('.play-key img').length===9 &&
    [...document.querySelectorAll('.play-key img')].every(i=>i.complete && i.naturalWidth===224)`);
  const targets = async selector => assert.deepEqual(await page.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter((el,i,buttons)=>{
    const r = el.getBoundingClientRect();
    // Checking only the centre missed the entire bottom row slipping
    // beneath the arrows in square windows.
    if (buttons.slice(i+1).some(other=>{
      const b=other.getBoundingClientRect();
      return Math.min(b.right,r.right)-Math.max(b.left,r.left)>1 &&
        Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>1;
    })) return true;
    return r.width<42 || r.height<42 || r.top<0 || r.left<0 || r.bottom>innerHeight || r.right>innerWidth ||
      !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }).map(el=>el.getAttribute("aria-label"))`), []);
  await page.goto(server.origin + site.BASE + '#/hi');
  await page.waitFor('!document.querySelector("#boot")');
  await page.clickSel('.start-btn');
  await ready(4);
  await page.waitFor('!!document.querySelector(".play-hand")');
  await page.setViewport(390,844,{mobile:true,scale:2});
  // Delay the entire tray. Each button needs a picture immediately,
  // even before any of the photos have arrived. The page's Fetch
  // interceptor can't delay requests made inside the service worker.
  await page.send('Network.setBypassServiceWorker',{bypass:true});
  await page.send('Fetch.enable',{patterns:[{urlPattern:'*.webp*'}]});
  await page.clickSel('.play-choose');
  await sleep(350);
  assert.equal(await page.eval('document.querySelectorAll(".play-key:has(.play-art svg)").length'),9);
  await page.send('Fetch.disable');
  await pictures();
  await page.send('Network.setBypassServiceWorker',{bypass:false});
  await page.waitFor('!document.querySelector(".play-key .play-art svg, .play-key img[hidden]")');
  // Start on a picture. A swipe must turn a page without opening that toy.
  await touch('touchStart',[321,417]);
  for (let x=300;x>=80;x-=20) await touch('touchMove',[x,417]);
  await touch('touchEnd');
  await page.waitFor('document.querySelector(".play-pages [aria-pressed=true]")?.getAttribute("aria-label")==="Touch"');
  await sleep(230);
  await page.clickSel('.play-key[data-toy="15"]');
  await ready(15);
  await page.waitFor('!!document.querySelector(".play-hand.sliding")');
  await page.eval(`const entry=await import(document.querySelector('script[type=module][src]').src);
    window.stage = Object.values(entry).find(x=>x?.toScreen && x?.renderer);
    window.slide = stage.current.pickables().find(x=>x.userData.pick==='pull');`);
  assert.ok(await page.eval('slide.position.x < -3'));
  await page.key('Enter');
  await page.waitFor('slide.position.x > 3');
  await page.eval('delete window.slide;');
  await page.clickSel('.play-choose');
  // A quick pat during the opening bounce must land on the same tab
  // when the finger lifts. Moving the whole tray used to lose the tap.
  await sleep(80);
  const make = '.play-pages button[aria-label="Make"]';
  await touch('touchStart',await page.eval(`const r = document.querySelector('${make}').getBoundingClientRect();
    return [r.x + r.width/2,r.y + r.height/2];`));
  await sleep(125);
  await touch('touchEnd');
  await page.waitFor(`document.querySelector('${make}').getAttribute('aria-pressed') === 'true'`);
  const order = [];
  for (let n=0;n<6;n++) {
    await page.clickSel('.play-pages button',{index:n});
    await pictures();
    const ids = await page.eval('[...document.querySelectorAll(".play-key")].map(b=>Number(b.dataset.toy))');
    assert.deepEqual(ids,n===3?[25,26,27,28,29,30,31,49,32]:[...Array.from({length:8},(_,i)=>8*n+i+1),[54,52,51,49,50,53][n]]);
    order.push(...ids.flatMap(id=>id===33 ? [33,55] : [id]));
    assert.ok(await page.eval('!!document.querySelector(".play-bedroom")'));
    await targets('.play-key, .play-pages button');
  }
  await page.clickSel('.play-key[data-toy="41"]');
  await ready(41);
  // Pull an arch out of its well, drop it into the empty lane, then
  // interrupt another drag. The saved village must keep the first brick.
  const village = () => page.eval('JSON.parse(localStorage.getItem("pippop.play.village"))');
  const dragArch = async end => {
    const [x,y] = await page.eval(`const well=stage.current.pickables().find(m=>m.parent?.userData.pick==='well0');
      const point=stage.toScreen(well.localToWorld(well.position.clone().set(0,0,0)));
      return [point.x,point.y];`);
    await touch('touchStart',[x,y]);
    for(let i=1;i<=9;i++) await touch('touchMove',[x+(255-x)*i/9,y-i*12]);
    await touch(end);
  };
  await sleep(200);
  await dragArch('touchEnd');
  const built=await village();
  assert.deepEqual(built[3],[0]);
  await dragArch('touchCancel');
  assert.deepEqual(await village(),built);
  // Lift two storeys from the same tower. Cancelling must restore their
  // order even though the upper brick fell into the first one's slot.
  const middle = () => page.eval(`return stage.current.pickables()
    .filter(m=>['brick4','brick5'].includes(m.parent?.userData.pick))
    .map(m=>{const p=stage.toScreen(m.getWorldPosition(m.position.clone())); return [p.x,p.y];});`);
  await touch('touchStart',...await middle());
  assert.equal((await middle()).length,0);
  await touch('touchCancel');
  assert.deepEqual(await village(),built);
  // A finger lifted after rotation must not remove the brick it held.
  await sleep(270);
  await touch('touchStart',(await middle())[0]);
  assert.equal((await middle()).length,1);
  await page.setViewport(844,390,{mobile:true,scale:2}); await sleep(180);
  await touch('touchEnd');
  assert.deepEqual(await village(),built);
  await page.setViewport(390,844,{mobile:true,scale:2}); await sleep(180);
  await page.clickSel('.play-choose'); await sleep(350);
  await page.clickSel('.play-key[data-toy="48"]');
  await ready(48);
  await sleep(180);
  // Record one sweep. If playback only bounced the puppets in place, the
  // left actor could never cross the middle of the proscenium.
  await touch('touchStart',[113,409]);
  for(let i=1;i<=12;i++) {
    await touch('touchMove',[113+i*12,409-i*5]);
    await sleep(29);
  }
  await touch('touchEnd'); await sleep(400);
  const actor='stage.current.pickables().find(m=>m.userData.pick==="player0").position.x';
  assert.ok(await page.eval(actor+'<-1.8'));
  await touch('touchStart',[195,470]); await touch('touchEnd');
  await page.waitFor(actor+'>0',{every:24,timeout:4000,what:'the puppet to replay the sweep'});
  await page.clickSel('.play-next');
  // The arrows must walk pictures in tray order, not link-number order.
  const last=order.at(-1);
  assert.equal(new Set(order).size,55);
  await ready(last);
  const keys = '.play-nav button,.play-head button,button[aria-label=Sound]';
  for (const [w,h,mobile] of [[1280,800,false],[390,844,true]]) {
    await page.setViewport(w,h,{mobile,scale:mobile?2:1});
    await sleep(170);
    await targets(keys);
    const stats=[];
    for (const id of order) {
      await page.clickSel('.play-next');
      await ready(id);
      await sleep(130);
      const x=w*.5, y=h*.5, offset=Math.min(w,h)*.23;
      if (mobile) {
        await touch('touchStart',[x,y]); await touch('touchEnd');
        await touch('touchStart',[x-offset,y+offset/2]);
        for(let i=-3;i<=4;i++) await touch('touchMove',[x+offset*i/4,y-offset*i/8]);
        await touch('touchEnd');
        if(id===14) {
          await touch('touchStart',[x-offset,y],[x+offset,y],[x,y-50],[x,y+50]);
          await touch('touchMove',[x-90,y+20],[x+90,y+20],[x,y],[x,y+60]);
          await touch('touchCancel');
        }
      } else {
        await page.click(x,y);
        await page.drag(x-offset,y+offset/2,x+offset,y-offset/2);
      }
      if(id===11 && mobile) {
        // A swipe out of Paint, a wash, and even leaving with the paper
        // blank must keep exactly one drawing available on Duck.
        const sheet=() => page.eval(`let paper;
          stage.current.group.traverse(o=>{
            const c=o.material?.map?.image;
            if(c instanceof HTMLCanvasElement && c.width===768 && c.height===442)paper=c;
          });
          return paper?.toDataURL() ?? null;`);
        const show=async expected=>{
          await page.eval('location.hash="#/play/48"');
          await ready(48);
          assert.ok(await sheet()===expected,'the show should only hang an unwashed painting');
          await page.eval('location.hash="#/play/11"');
          await ready(11); await sleep(180);
        };
        const back=async()=>{
          await page.clickSel('.play-next'); await ready(12);
          await page.clickSel('.play-prev'); await ready(11); await sleep(180);
        };
        const wash=async()=>{
          const pt=await page.eval(`const m=stage.current.pickables().find(m=>m.userData.pick==='wash');
            const p=stage.toScreen(m.getWorldPosition(m.position.clone())); return [p.x,p.y]`);
          await touch('touchStart',pt); await touch('touchEnd');
        };
        const art=await sheet();
        assert.ok(art);
        await back();
        assert.ok(art===await sheet(),'lost drawing while switching toys');
        await show(art);
        await wash(); await sleep(970);
        assert.ok(art!==await sheet(),'Duck did not wash the drawing');
        await show(null); await wash();
        assert.ok(art===await sheet(),'Duck did not bring back the drawing');
      }
      if(id===13 && mobile) {
        // Pull the duck cord, then pat the passing ducks along the front of
        // the stage. Their pick IDs used to be mistaken for cord indices.
        await touch('touchStart',[236,388]); await touch('touchEnd');
        await sleep(520);
        for (const x of [220,240,265,285,309]) {
          await touch('touchStart',[x,464]); await touch('touchEnd');
        }
      }
      if(id===20 || id===34) {
        if(id===20) {
          for(let n=0;n<3;n++) await page.click(x,y);
          assert.ok(await page.eval('document.body.classList.contains("land-ducks")'));
        }
        const paint=()=>page.eval(`const c=getComputedStyle(document.querySelector('.play-next'));
          return c.backgroundColor`);
        const theme=await paint();
        await page.clickSel('.play-choose');
        assert.ok(await page.eval(`await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
          const key=document.querySelector('.play-choose');
          const a=getComputedStyle(key,'::before'),b=getComputedStyle(key,'::after');
          return document.querySelector('.play-exits').inert &&
            ['width','height','top','left'].every(k=>a[k]===b[k])`),'tray close icon split');
        assert.equal(await paint(),'rgb(250, 33, 72)','the tray keeps the red Next key');
        await page.key('Escape');
        assert.equal(await paint(),theme);
      }
      if(id===21) assert.ok(!await page.eval('document.body.classList.contains("land-ducks")'));
      if(id===30) assert.equal(await page.eval('JSON.parse(localStorage.getItem("pippop.music.pegs")).length'),12);
      const times=await page.eval(`const stamps=[]; for(let i=0;i<=${Number(process.env.PLAY_FRAMES)||12};i++) stamps.push(await new Promise(requestAnimationFrame));
        return stamps.slice(1).map((t,i)=>t-stamps[i]);`);
      stats.push(...times);
      const shot=decodePng(await page.screenshot());
      const {stddev}=measure(shot,{x:Math.floor(shot.width*.28),y:Math.floor(shot.height*.36),w:Math.ceil(shot.width*.44),h:Math.ceil(shot.height*.35)});
      assert.ok(stddev>12,'blank stage '+id+' at '+w+'px');
      const errors=page.errors(allowed);
      assert.deepEqual(errors.slice(0,3),[], 'toy '+id+' '+JSON.stringify(errors.slice(0,3)));
    }
    stats.sort((a,b)=>a-b);
    console.log(w+'×'+h+' · 55 scenes · '+stats.length+' intervals · median '+stats[stats.length>>1].toFixed(1)+'ms · p95 '+stats[Math.floor(.95*stats.length)].toFixed(1)+'ms');
  }
  await page.emulateMedia({'prefers-reduced-motion':'reduce'});
  // Allow for the address bar and tab strip. At these short heights
  // the top button in the rail used to disappear underneath Sound.
  for(const [w,h] of [[320,402],[320,568],[390,390],[460,560],[540,532],[320,245],[360,260],[375,367],[568,320],[812,245],[844,390]]) {
    await page.setViewport(w,h,{mobile:true});
    await sleep(200); await targets(keys);
    await page.clickSel('.play-choose'); await sleep(360);
    await pictures();
    if (process.env.PLAY_PREVIEW) await page.screenshot('.smoke/'+process.env.PLAY_PREVIEW+'-tray'+w+'-'+h+'.png');
    await targets('.play-key, .play-pages button, .play-doors button, .play-nav button, button[aria-label=Sound]');
    await page.key('Escape');
    assert.ok(await page.eval('document.querySelector(".play-drawer").hidden'));
  }
  await page.clickSel('[aria-label=Sound]');
  assert.equal(await page.eval('document.querySelector("[aria-label=Sound]").getAttribute("aria-pressed")'),'false');
  // Cold-starts and quick switches matter as much as settled frames. Run each
  // room with the motion preference set before mounting and change again rapidly.
  const saved = await page.eval('localStorage.getItem("pippop.music.pegs")');
  await page.eval(`for (const id of ${JSON.stringify(order)}) {
    document.querySelector('.play-next').click();
    while (document.querySelector('.play-surface[aria-busy]')) await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    if (document.querySelector('.play-room').dataset.toy!==String(id)) throw new Error('wrong toy '+id);
    if (id!==30) document.querySelector('.play-surface').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  } return true;`,{timeout:30000});
  assert.equal(await page.eval('localStorage.getItem("pippop.music.pegs")'),saved);
  await page.eval('for (let n=0;n<55;n++) document.querySelector(".play-next").click(); return true;');
  await ready(last);
  assert.ok(await page.eval('!document.body.classList.contains("land-ducks") && !document.querySelector(".play-drawer:not([hidden])")'));
  assert.deepEqual(page.errors(allowed).slice(0,3),[]);
  await page.key('ArrowRight'); await ready(1);
  await page.key('ArrowLeft'); await ready(last);
  // After the complete pass above the die starts a new round. Rapid
  // rolls must still visit each of the 54 other toys exactly once.
  const rolls=await page.eval(`const picks=[];
    for(let i=0;i<54;i++){
      document.querySelector('.play-dice').click();
      picks.push(Number(document.querySelector('.play-room').dataset.toy));
    }
    return picks;`);
  assert.deepEqual([...rolls].sort((a,b)=>a-b),order.filter(n=>n!==last).sort((a,b)=>a-b));
  await ready(rolls.at(-1));
  await page.clickSel('.play-dice');
  const again=await page.eval('Number(document.querySelector(".play-room").dataset.toy)');
  assert.notEqual(again,rolls.at(-1));
  await ready(again);
  await page.clickSel('.play-head button');
  await page.waitFor('!!document.querySelector(".start-btn")');
  assert.deepEqual(server.outside,[]);
  assert.deepEqual(page.requests.filter(r=>r.method==='POST' && /\/txs(?:$|\?)/.test(r.url)),[]);
  // Hold a cold Mac audio output open. The first tap must still start
  // Play, and a mute before the device wakes must cancel any first note.
  const cold = await browser.newPage({isolated:true});
  await cold.send('Emulation.setUserAgentOverride',{platform:'MacIntel',userAgent:'Chrome/140'});
  await cold.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await cold.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    window.contexts=0; window.probes=0;
    window.AudioContext=class {constructor(){contexts++;throw Error('no device')}};
    HTMLMediaElement.prototype.play=function(){
      probes++; return new Promise(resolve=>{window.ready=resolve});
    };
  `});
  await cold.goto(server.origin+site.BASE+'#/hi');
  await cold.waitFor('!document.querySelector("#boot") && !!document.querySelector(".start-btn")');
  await cold.clickSel('.start-btn');
  await cold.waitFor('!!document.querySelector(".play-surface:not([aria-busy])")');
  await cold.clickSel('.play-next');
  await cold.waitFor('location.hash==="#/play/5"');
  await cold.clickSel('button[aria-label=Sound]');
  assert.deepEqual(await cold.eval(`ready(); await new Promise(requestAnimationFrame); return [probes,contexts]`),[1,0]);
  await cold.clickSel('button[aria-label=Sound]');
  assert.ok(await cold.eval('contexts>0'));
  assert.deepEqual(cold.exceptions,[]);
  console.log('Passed drawer, gesture, keyboard, reduced-motion layout, sound startup, mute, guest and base-path checks');
  status=0;
} catch(e) { console.error(e); }
finally { await browser.close(); server.close(); process.exit(status); }
