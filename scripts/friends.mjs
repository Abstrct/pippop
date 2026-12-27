#!/usr/bin/env node
/* Real phone gestures on the welcome drum and in the playroom. Check
 * where the 3D pieces went, as well as what survived the next room. */
import assert from 'node:assert/strict';
import {launchChrome,sleep} from '../playtest/lib/cdp.mjs';
import {build,serve,siteOf} from './lib/pages.mjs';

const site=siteOf('https://example.github.io/friends');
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
  const wait=s=>p.waitFor(s,{every:40,timeout:15500});
  const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id})),
  });
  const tap=async point=>{await touch('Start',point);await touch('End');};
  async function welcome() {
    await p.goto(server.origin+site.BASE+'#/hi');
    await wait('!document.getElementById("boot") && !!document.querySelector(".start-btn")');
    await p.eval(`
      const entry=await import(document.querySelector('script[type=module][src]').src);
      window.game=Object.values(entry).find(v=>v?.renderer && v?.toScreen);
      window.pick=k=>game.current.group.children.find(o=>o.userData.pick===k);
      window.findToy=n=>game.current.group.getObjectByName(n);
      window.point=(o,y=0)=>{
        const p=game.toScreen(o.localToWorld(o.position.clone().set(0,y,0)));
        return [p.x,p.y];
      };
      window.saved=k=>localStorage.getItem('pippop.play.'+k);
    `);
    await wait('findToy("parcel-star")?.scale.x===1 && findToy("parcel-star").rotation.z===0');
  }
  await welcome();
  const [x,y]=await p.eval('point(pick("left"))');
  const spin=await p.eval('game.current.group.rotation.y');
  await touch('Start',[x,y]);
  await touch('Move',[x+78,y-35]);
  await wait('point(pick("left"))[0]>'+ (x+55));
  await touch('End');
  await wait('Math.abs(point(pick("left"))[0]-'+x+')<14');
  assert.equal(await p.eval('game.current.group.rotation.y'),spin);
  await sleep(850);
  await tap(await p.eval('point(pick("left"))'));
  await wait('pick("left").scale.x<.01');
  await touch('Start',[75,402]);
  for (const x of [135,190,240,175,110,175,240,177,128,157,156]) {
    await touch('Move',[x,402]); await sleep(35);
  }
  await touch('End');
  await wait('saved("parcel")==="8"');
  await p.goto('about:blank');
  await welcome();
  await tap(await p.eval('point(pick("box"),1.2)'));
  await wait('saved("parcel")==="17"');
  console.log('Welcome · clasp, balloon tug, pop, shake and next surprise on reload');

  await tap(await p.eval('point(pick("duck"),.5)'));
  await wait('saved("traveller")==="true"');
  await p.clickSel('.start-btn');
  const duck='findToy("travelling-duck")';
  const visiting=duck+'?.visible && point('+duck+')[0]<innerWidth-50 && point('+duck+')[0]>50';
  await wait(visiting);
  const [dx,dy]=await p.eval('point('+duck+')');
  await touch('Start',[dx,dy]);
  await touch('Move',[dx-108,dy+90]);
  await wait('point('+duck+')[1]>'+ (dy+57));
  await touch('End');
  await wait('saved("traveller")==="true" && !'+duck+'.visible');
  await p.clickSel('.play-next');
  await wait('document.querySelector(".play-room").dataset.toy==="5" && '+visiting);
  await wait('saved("traveller")==="false"');
  console.log('Duck · home invitation, bubble drag, flick and following to a second toy');

  await p.clickSel('.play-prev');
  await wait('document.querySelectorAll(".play-stretch .play-hand.sliding").length===2');
  if (process.env.PLAY_PREVIEW) {
    await sleep(430);
    await p.screenshot('.smoke/friends-hint.png');
  }
  await wait('findToy("bead-butterfly")?.visible');
  await tap([195,430]);
  assert.equal(await p.eval('document.querySelectorAll(".play-stretch").length'),0);
  await p.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await wait('!findToy("bead-butterfly").visible');
  // One experimental pat is enough to discover the tray, even if the
  // child never fills all five hearts. Following the hand really opens it.
  const tip=await p.eval(`
    for(let n=0;n<1400;n++){
      game.current.tick(0,1/60);
      const hand=document.querySelector('.play-control-hint .play-hand');
      if(hand){
        const m=new DOMMatrix(hand.style.transform);
        const x=m.m41+31,y=m.m42+11;
        if(document.elementFromPoint(x,y)?.closest('.play-choose'))return [x,y];
      }
    }
  `);
  assert.ok(tip,'a single pat introduces the picture tray');
  await tap(tip);
  await wait('document.querySelector(".play-choose").ariaExpanded==="true"');
  assert.equal(await p.eval('document.querySelectorAll(".play-key").length'),9);
  assert.deepEqual(p.exceptions,[]);
  console.log('Tickles · paired hands, butterfly, dismissing help and live reduced motion');
} finally {
  await browser.close();
  server.close();
}
