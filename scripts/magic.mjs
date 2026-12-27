#!/usr/bin/env node
// Project the actual moving parts, then use the browser's multi-touch
// pipeline. Between touches run the little springs at a known 60 Hz.
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site=siteOf('https://example.github.io/magic');
process.env.VITE_GA_ID='off';
build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
const server=await serve(site);
const browser=await launchChrome();
try {
  const p=await browser.newPage({isolated:true});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    localStorage.setItem('pippop.quiet','1');
  `});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  const run=s=>p.eval(s);
  const wait=s=>p.waitFor(s,{timeout:12000,every:50});
  const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id})),
  });
  const view=(w,h)=>p.setViewport(w,h,{mobile:true,scale:1});
  const at=(key,y=0)=>run('point(item("'+key+'"),0,'+y+')');
  const advance=n=>run('advance('+n+')');
  await view(390,844);
  await p.goto(server.origin+site.BASE+'#/play/14');
  await wait('!document.getElementById("boot") && !!document.querySelector(".play-surface:not([aria-busy])")');
  await run(`
    const entry=await import(document.querySelector('script[type=module][src]').src);
    const world=Object.values(entry).find(o=>o?.renderer && o?.toScreen);
    const stage=world.current;
    window.item=key=>{
      let pick;
      stage.group.traverse(o=>{if(o.name===key || o.userData.pick===key)pick??=o});
      return pick;
    };
    window.point=(node,x=0,y=0,z=0)=>{
      const p=world.toScreen(node.localToWorld(node.position.clone().set(x,y,z)));
      return [p.x,p.y];
    };
    window.pad=(x,y)=>point(stage.group,x,y,.91);
    window.advance=n=>{while(n-->0)stage.tick(0,1/60)};
    window.healthy=()=>['trampoline','rainbow','elastic'].every(n=>{
      const attr=item(n).geometry.attributes;
      return attr.position.array.every(Number.isFinite)&&attr.normal.array.every(Number.isFinite);
    });
    window.two=()=>item('two-hands').visible;
    window.paw=()=>item('helping-paw').visible;
    window.mill=()=>item('pocket-windmill').visible;
    window.hug=()=>item('friendship-hearts').visible;
    window.star=i=>item('star'+i);
    await new Promise(requestAnimationFrame);
  `);
  // The paired visual hint only invites a pull. It can't open the
  // box or award a catch without a real gesture.
  assert.ok(await run(`
    for(let i=0;i<540;i++){
      advance(1);
      if(document.querySelectorAll('.play-stretch .play-hand.sliding').length===2)return !mill() && !two();
    }
    return false;`),'two helping hands rehearse the cloud pull');
  await touch('Start',await at('left'));
  const one=await run('pad(-3.22,2.45)');
  await touch('Move',one);
  await advance(24);
  assert.ok(await run('two() && paw() && healthy()'));
  const [x,y]=await at('left');
  assert.ok(Math.hypot(x-one[0],y-one[1])<6,'the handle stayed under the finger');
  await touch('Start',one,await at('right'));
  await touch('Move',...await run('[pad(-3.1,2.35),pad(3.1,2.35)]'));
  assert.ok(await run(`
    advance(16);
    if(!two() || paw())return false;
    for(let i=0;i<150;i++){
      advance(1);
      for(let j=0;j<5;j++) {
        const a=star(j);
        if(a.visible && a.position.y>2.18 && a.rotation.z>.38)return true;
      }
    }
    return false;`),'a star bounced off the hands');
  await touch('Move',...await run('[pad(-3.12,.73),pad(3.12,.73)]'));
  await advance(76);
  await touch('End');
  assert.ok(await run('advance(13);return item("toy0").position.y>1.06 && item("toy1").position.y>1.06'),'both friends bounced on release');
  await advance(250);
  assert.equal(await run('two() || paw()'),false);
  console.log('Stretch · exact touch, one helping paw, two hands, star catch and spring recoil');

  await touch('Start',await at('toy1',.59));
  await touch('Move',await run('pad(.19,2.16)'));
  await advance(20);
  assert.ok(await run('hug() && item("toy1").position.x-item("toy0").position.x < 1.8'));
  await touch('End');
  await advance(180);
  assert.equal(await run('hug()'),false);
  await touch('Start',await at('toy0',.87),await at('toy1',.59));
  await touch('Move',...await run('[pad(-.67,2.28),pad(.67,2.28)]'));
  await advance(20);
  assert.ok(await run('hug() && two()'));
  await touch('Move',...await run('[pad(-2.1,2.28),pad(2.1,2.28)]'));
  // The compositor may coalesce repeated moves until the next frame.
  await run('await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  await advance(46);
  assert.equal(await run('hug()'),false);
  await touch('End');await advance(148);
  await touch('Start',await at('cloudL'),await at('cloudR'));
  await touch('Move',...await run('[pad(-2.39,5),pad(2.39,5)]'));
  await advance(33);
  assert.ok(await run('mill() && !paw() && two()'));
  await touch('End');
  assert.ok(await run('const a=item("mill-sails").rotation.z;advance(28);return item("mill-sails").rotation.z<a'));
  await touch('Start',await at('cloudR'));
  await touch('End');
  await advance(60);
  assert.equal(await run('mill()'),false);
  console.log('Together · bring the friends close, pull the clouds apart, turn the mill and close it');

  const ten=await run('Array.from({length:10},(_,i)=>pad((i%5-2)*1.34,.793+Math.floor(i/5)*1.61))');
  await touch('Start',...ten);
  await touch('Move',...ten.toReversed());
  await advance(22);
  assert.ok(await run('healthy()'));
  await touch('Cancel');
  await advance(185);
  assert.ok(await run('!paw() && !two() && healthy()'));
  await view(844,390);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await run('await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  await touch('Start',await at('cloudR'));
  await touch('Move',await run('pad(2.56,5.04)'));
  await advance(2);
  assert.ok(await run('mill() && paw()'));
  await touch('Cancel');
  await advance(2);
  assert.equal(await run('mill() || paw() || two()'),false);
  await run('window.released=false;item("rainbow").geometry.addEventListener("dispose",()=>{window.released=true})');
  await p.clickSel('.play-next');
  await wait('window.released');
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(server.outside,[]);
  console.log('Recovery · ten overlapping touches, cancellation, landscape, reduced motion and disposal');
} finally {
  await browser.close();server.close();
}
