#!/usr/bin/env node
/* A child leaves in the middle of making something, then comes back in a
 * fresh document. Use real touch events and inspect what is on the stage. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/lifemem');
process.env.VITE_GA_ID='off';
build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
const server=await serve(site);
const browser=await launchChrome();
const p=await browser.newPage({isolated:true});
const ev=source=>p.eval(source);
const wait=expression=>p.waitFor(expression,{every:60,timeout:12000});
const ready=async id=>{
  await wait(`!document.querySelector('#boot,.play-retry') &&
    document.querySelector('.play-room')?.dataset.toy==='${id}' &&
    !!document.querySelector('.play-surface:not([aria-busy])')`);
  await ev(`
    if(!window.game) {
      const entry=await import(document.querySelector('script[type=module][src]').src);
      window.game=Object.values(entry).find(o=>o?.renderer && o?.toScreen);
      window.memory=k=>JSON.parse(localStorage.getItem('pippop.play.'+k));
      window.pieces=key=>{
        const list=[];
        game.current.group.traverseVisible(o=>{ if(o.userData.pick===key)list.push(o); });
        return list;
      };
      window.point=(key,y=0)=>{
        const node=pieces(key)[0];
        if(!node)throw Error('Missing '+key);
        const p=game.toScreen(node.localToWorld(node.position.clone().set(0,y,0)));
        return [p.x,p.y];
      };
    }
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  `);
};
async function visit(id) {
  await ev(`location.hash='#/play/${id}'`);
  await ready(id);
}
const shot=async label=>{
  if(process.env.KEEPSAKE_SHOTS)await p.screenshot('.smoke/lifemem-'+label+'.png');
};
const lead=()=>ev(`
  const actor=pieces("player1")[0].children.find(c=>c.visible && c.isGroup);
  const shapes=[];
  actor.traverse(o=>{if(o.isMesh)shapes.push(o.geometry.attributes.position.count);});
  return shapes;
`);
const painting=()=>ev(`
  let hanging=false;
  game.current.group.traverse(o=>{
    const c=o.material?.map?.image;
    if(c instanceof HTMLCanvasElement && c.width===768 && c.height===442)hanging=true;
  });
  return hanging;
`);
const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{
  type,touchPoints:points.map(([x,y],id)=>({id,x,y})),
});
async function tap(key,y=0){
  await touch('touchStart',await ev(`point('${key}',${y})`));
  await touch('touchEnd');
}
try {
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    localStorage.setItem('pippop.quiet','1');
  `});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  await p.setViewport(390,844,{mobile:true,scale:1});
  if(!process.env.KEEPSAKE_MOTION)await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await p.goto(server.origin+site.BASE+'#/play/11');
  await ready(11);
  await tap('paint4');
  await touch('touchStart',[150,378]);
  await touch('touchMove',[207,356]);
  await touch('touchEnd');
  await wait('memory("colour")===0x9631e2');

  await visit(41);
  await tap('well0');
  await wait('memory("village.tray")?.[0]===1');
  await visit(42);
  await tap('flip0');
  await wait('memory("marbles")?.[1]===1');
  await visit(43);
  await tap('gear-1-14');
  await wait('Math.abs(memory("gears"))>.1');

  await visit(44);
  await tap('tub1');
  await tap('sprinkle');
  await wait('memory("treat")?.topping===-1');
  assert.deepEqual(await ev('memory("treat").scoops'),[0,1]);
  await visit(45);
  await tap('piece1');
  await tap('piece5');
  await tap('honk');
  await wait('memory("face")?.[9]===1');
  await visit(46);
  await touch('touchStart',await ev('point("pick3")'));
  await touch('touchMove',[221,315]);
  await touch('touchCancel');
  for(const i of [5,3,2,4])await tap('pick'+i);
  await wait('pieces("wing").length===2');
  await visit(47);
  await tap('pot0',.5);
  await visit(48);
  const firstLead=await lead();
  assert.ok(await painting());
  assert.equal(await ev('Object.keys(localStorage).filter(k=>k.startsWith("pippop.play.")).some(k=>localStorage[k].length>512)'),false);
  console.log('Made a village, ice cream, butterfly, garden and silly face by touch');

  // Leave as the curtains close. Pagehide must flush any queued choices.
  await tap('curtain');
  await p.reload();
  await ready(48);
  assert.equal(await ev('memory("cast")'),1);
  assert.notDeepEqual(await lead(),firstLead);
  assert.equal(await painting(),false);
  await shot('puppets');
  await visit(47);
  assert.equal(await ev('pieces("picked0").length'),1);
  await shot('garden');
  await touch('touchStart',await ev('point("picked0")'));
  await touch('touchMove',await ev('point("pot1",1.9)'));
  await touch('touchEnd');
  await wait('memory("garden")[1][0]===1000');
  assert.deepEqual(await ev('memory("garden").map(p=>p.slice(1))'),[[1,-1],[0,-1],[2,-1]]);
  await visit(46);
  assert.deepEqual(await ev('memory("beads")'),[0,1,5,3,2,4]);
  assert.deepEqual(await ev('memory("wings")'),[0xff2156,0x168cfe]);
  assert.equal(await ev('pieces("wing").length'),2);
  await shot('butterfly');
  await touch('touchStart',await ev('point("pick2")'));
  await touch('touchMove',[195,326]);
  await touch('touchEnd');
  await wait('memory("beads").length===1');
  assert.deepEqual(await ev('memory("beads")'),[2]);
  await visit(45);
  assert.ok(await ev('point("piece1")[0]>165 && point("piece5")[0]<225 && point("piece0")[0]<110'));
  await shot('face');
  await visit(44);
  assert.equal(await ev('pieces("serve").length'),2);
  await touch('touchStart',await ev('point("tub2")'));
  await touch('touchMove',[263,324]);
  if(process.env.KEEPSAKE_SHOTS){await sleep(430);await shot('taste');}
  await touch('touchCancel');
  assert.equal(await ev('pieces("serve").length'),2);
  await tap('tub3');
  await tap('sprinkle');
  await wait('memory("treat")?.topping===0');
  assert.deepEqual(await ev('memory("treat").scoops'),[0,1,3]);
  if(process.env.KEEPSAKE_SHOTS)await sleep(720);
  await shot('treat');
  await tap('sprinkle');
  await wait('memory("treat")?.topping===-1');
  if(process.env.KEEPSAKE_SHOTS)await sleep(720);
  await shot('cherry');
  await tap('serve');
  await wait('memory("treat").scoops.length===2');
  if(process.env.KEEPSAKE_SHOTS){await sleep(300);await shot('yum');}
  await visit(43);
  assert.ok(await ev('Math.abs(pieces("gear0-20")[0].rotation.z-memory("gears"))<.001'));
  await visit(42);
  assert.ok(await ev('pieces("flip0")[0].rotation.z>0'));
  await visit(41);
  assert.ok(await ev('pieces("well0")[0].children[1].visible'));
  await visit(11);
  assert.ok(await ev('pieces("paint4")[0].children.at(-1).visible'));
  await shot('paint');
  console.log('Restored toy positions and colours, replanted a harvest and started a new string');

  // A malformed save cannot create hidden or duplicate face pieces. When
  // storage fills up, the latest swap should still survive changing toys.
  await ev(`
    localStorage.setItem('pippop.play.face',JSON.stringify(Array(10).fill(0)));
    localStorage.setItem('pippop.play.beads','[1,2,3,-1]');
    localStorage.setItem('pippop.play.treat','not a recipe');
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v) {
      if(k.startsWith('pippop.play.'))throw new DOMException('Full','QuotaExceededError');
      return write.call(this,k,v);
    };
  `);
  await visit(45);
  assert.ok(await ev('point("piece1")[0]<110'));
  await tap('piece1');
  await sleep(240);
  await visit(46);
  assert.equal(await ev('pieces("wing").length'),0);
  await visit(44);
  assert.equal(await ev('pieces("serve").length'),1);
  await visit(45);
  assert.ok(await ev('point("piece1")[0]>165'));
  await ev(`
    const read=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k){
      if(k.startsWith('pippop.play.'))throw new DOMException('Denied','SecurityError');
      return read.call(this,k);
    };
  `);
  await visit(11);
  assert.equal(await ev('pieces("paint4")[0].children.at(-1).visible'),false);
  await tap('paint2');
  await visit(41);
  await visit(11);
  assert.equal(await ev('pieces("paint2")[0].children.at(-1).visible'),true);
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(p.requests.filter(r=>r.method==='POST'),[]);
  assert.deepEqual(server.outside,[]);
  console.log('Passed malformed, full and unavailable storage checks');
} finally {
  await browser.close();
  server.close();
}
