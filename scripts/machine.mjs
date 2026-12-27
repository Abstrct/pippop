#!/usr/bin/env node
/* Touch the actual moving rig. Drive its clock between events so slow
 * software renderers and a 120 Hz display visit the same contact points. */
import assert from 'node:assert/strict';
import { launchChrome } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site=siteOf('https://example.github.io/machine');
process.env.VITE_GA_ID='off';
build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
const server=await serve(site);
const browser=await launchChrome();
try{
  const p=await browser.newPage({isolated:true});
  const ev=s=>p.eval(s);
  const settle=()=>ev('await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],id)=>({id,x,y})),
  });
  const point=k=>ev('xy("'+k+'")');
  const tap=async k=>{await touch('Start',await point(k));await touch('End')};
  const step=n=>ev('advance('+n+')');
  const view=(width,height)=>p.setViewport(width,height,{mobile:width<800,scale:1});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.WebSocket=class {};
    localStorage.setItem('pippop.quiet','1');
  `});
  await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
  async function ready(){
    await p.waitFor(`!document.getElementById("boot") &&
      document.querySelector('.play-room')?.dataset.toy==='53' &&
      !!document.querySelector('.play-surface:not([aria-busy])')`,{timeout:12000,every:50});
    await ev(`
      const entry=await import(document.querySelector('script[type=module][src]').src);
      window.game=Object.values(entry).find(o=>o?.renderer && o?.toScreen);
      window.stage=game.current;
      const tick=stage.tick;
      stage.tick=()=>{};
      window.advance=n=>{while(n-->0)tick(0,1/60);stage.group.updateMatrixWorld(true)};
      window.item=k=>stage.pickables().find(o=>o.userData.pick===k)??stage.group.getObjectByName(k);
      window.xy=k=>{
        const o=item(k);
        const q=game.toScreen(o.localToWorld(o.position.clone().set(0,0,0)));
        return [q.x,q.y];
      };
      window.installed=()=>['spring','drum','puffer'].find(k=>item(k).position.z<0);
      window.toy=()=>item('duck').parent.position;
      window.ball=()=>item('candy-marble').position;
      window.catchable=()=>{
        const [x,y]=xy('candy');
        return [[20,0],[-20,0],[0,20],[0,-20]].every(([dx,dy])=>game.hit(x+dx,y+dy,true)==='candy');
      };
      window.nObjects=()=>{let n=0;stage.group.traverse(()=>n++);return n};
      window.inspect=()=>{
        let peak=0, height=0;
        for(let i=0;i<330;i++){
          advance(1);
          if(ball().x>0)peak=Math.max(peak,ball().y);
          height=Math.max(height,toy().y);
        }
        return [peak,height];
      };
    `);
    await settle();
  }
  await view(390,844);
  await p.goto(server.origin+site.BASE+'#/play/53');
  await ready();
  const count=await ev('nObjects()');
  for(const [w,h] of [[320,568],[568,320],[667,375],[812,245],[1280,840],[390,844]]){
    await view(w,h);await settle();
    assert.deepEqual(await ev(`
      const missed=[];
      for(const o of stage.pickables()){
        const key=o.userData.pick,[x,y]=xy(key);
        if(!document.elementFromPoint(x,y)?.closest('.play-surface')||game.hit(x,y,true)!==key)missed.push(key);
      }
      return missed;
    `),[],'target centres at '+w+' by '+h);
    assert.ok(await ev('catchable()'),'catch a near miss on the ramp at '+w);
  }

  assert.equal(await ev('installed()'),'drum');
  const home=await ev('ball().toArray()');
  assert.equal(await ev('item("candy-trail").count'),7,'beads preview the actual bounce');
  const [sx,sy]=await point('candy');
  await touch('Start',[sx+15,sy]);await step(65);
  assert.deepEqual(await ev('ball().toArray()'),home,'resting a finger on the marble catches it immediately');
  await touch('Cancel');await step(18);
  assert.deepEqual(await ev('ball().toArray()'),home,'an interrupted catch never starts the ride');
  await tap('back');await step(12);
  assert.ok(await ev('ball().x<-2.3'),'starting with blue winds forward first');
  await step(390);
  assert.deepEqual(await ev('ball().toArray()'),home,'blue completes a round trip');
  await p.key('Enter');await step(56);
  assert.ok(await ev('ball().x>-2.4 && ball().x<-1.3 && ball().y>3.7'),'rolling');
  await step(26);
  assert.ok(await ev('item("drum").scale.y<.93 && Math.abs(ball().x+.59)<.01'),'drum compresses on contact');
  const [drum,jump]=await ev('inspect()');
  assert.ok(drum>3.4&&drum<3.9&&jump>3.4&&jump<3.9);
  assert.ok(await ev('item("seesaw").rotation.z>.37 && ball().x>1'));
  const end=await ev('ball().toArray()');
  for(const [w,h] of [[375,667],[667,375],[812,245],[390,844]]){
    await view(w,h);await settle();
    assert.ok(await ev('catchable()'),'catch a near miss at the cup at '+w);
  }
  await touch('Start',await point('candy'));await step(6);
  assert.deepEqual(await ev('ball().toArray()'),end,'catch the candy without jumping home');
  await touch('Cancel');
  await tap('back');await step(80);
  assert.ok(await ev('item("seesaw").rotation.z<0 && ball().x<0'));
  await step(110);
  assert.deepEqual(await ev('ball().toArray()'),home,'rewind recovers the original pose');
  await step(128);await settle();
  assert.ok(await ev(`
    const hand=document.querySelector('.play-hand.sliding');
    const stop=document.querySelector('.play-stop');
    if(!hand || !stop)return false;
    const pos=new DOMMatrix(hand.style.transform);
    return game.hit(pos.e+31,pos.f+11,true)==='candy' && parseFloat(stop.style.left)>pos.e+59;
  `),'after a roll and rewind, show how to roll the marble by hand');
  const play=await point('play');
  for(let i=0;i<8;i++){
    await p.click(...play);await step(15);
  }
  assert.ok(await ev('toy().y>3'),'a flurry of pats still launches Duck');
  await tap('back');await step(186);
  // Slow repeated pats used to leave the candy on the first slope.
  for(let i=0;i<3;i++){await tap('play');await step(41);}
  await step(21);
  assert.ok(await ev('toy().y>3'),'slow repeated pats keep the same launch going');
  await tap('back');await step(186);
  console.log('Machine · all controls in reach, rolling, drum contact, seesaw, flight, rewind');

  // Hold the drum, then catch the candy between the drum and the seat.
  await touch('Start',await point('link'));await step(24);
  const compressed=await ev('ball().toArray()');
  assert.ok(await ev('item("drum").scale.y<.86 && item("launch-stars").count>0'));
  await step(86);
  assert.deepEqual(await ev('ball().toArray()'),compressed,'holding the drum stores the bounce');
  await touch('End');await step(28);
  assert.ok(await ev('ball().y>3.4 && item("replay-light").visible'));
  await touch('Start',await point('candy'));
  const caught=await ev('ball().toArray()');
  await step(104);
  assert.deepEqual(await ev('ball().toArray()'),caught,'a midair catch freezes the clock');
  await touch('End');await step(15);
  assert.ok(await ev('ball().x')>caught[0]+.4,'lifting continues from the catch');
  await step(142);
  const [cx,cy]=await point('candy');
  await touch('Start',[cx,cy]);await touch('Move',[cx-36,cy]);await step(19);
  assert.ok(await ev('toy().y>3&&item("rewind-light").visible'),'a short pull at the cup winds the leap back');
  await touch('Cancel');await step(2);
  assert.deepEqual(await ev('ball().toArray()'),end);
  await tap('back');await step(190);
  console.log('Touch · hold to compress, catch in flight, release, wind from the cup and cancel');

  await touch('Start',await point('part1'));
  await touch('Move',await point('link'));
  await settle();await step(1);
  assert.ok(await ev('item("spring").position.y>.8'));
  await touch('Cancel');await step(2);
  assert.equal(await ev('installed()'),'drum','cancelled swaps stay put');
  await touch('Start',await point('part1'));
  await touch('Move',await point('link'));
  await touch('End');await step(26);
  assert.equal(await ev('installed()'),'spring');
  const [high,twirl]=await ev('inspect()');
  assert.ok(high>drum+1.45&&twirl>jump+.8,'a spring launches both higher');
  await tap('part2');await step(118);
  assert.equal(await ev('installed()'),'puffer');
  assert.ok(await ev('ball().y>4 && ball().x<.25'),'puffer carries the marble slowly');
  await step(106);
  assert.ok(await ev('toy().x<1.8 && toy().y>3.6'),'duck floats away');
  assert.equal(await ev('nObjects()'),count);
  await tap('link');await step(5);
  assert.ok(await ev('item("puffer").scale.y<.85 && item("launch-bubbles").count>0'),'direct tap starts halfway');
  await tap('launch');await step(22);
  assert.ok(await ev('toy().y>3 && ball().x>1'),'seesaw works on its own');
  console.log('Attachments · drag, cancel, tap, higher bounce, bubble ride and local starts');

  await tap('back');await step(230);await settle();
  const start=await point('candy');
  await touch('Start',start);
  await touch('Move',await point('launch'));
  await settle();await step(8);
  assert.ok(await ev('toy().y>3'),'hold Duck aloft');
  await touch('Move',await point('ramp'));
  await settle();await step(12);
  assert.ok(await ev('ball().x< -2.3 && toy().y<2'),'wind backwards');
  await touch('Cancel');await step(6);
  assert.deepEqual(await ev('ball().toArray()'),home);
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});await settle();
  await tap('play');
  await step(81);
  assert.ok(await ev('!item("launch-stars").count&&!item("launch-bubbles").count&&!item("candy-trail").count'));
  const calm=await ev('inspect()');
  assert.ok(calm[1]<2.48&&calm[0]<3.1,'short travel with reduced motion');
  const ten=await ev("Array.from({length:10},(_,i)=>xy(['part1','part2','duck','play','back'][i%5]))");
  await touch('Start',...ten);await touch('Move',...ten.toReversed());
  await touch('Cancel');await step(38);
  assert.equal(await ev('nObjects()'),count);
  assert.equal(await ev('installed()'),'puffer');
  await ev(`window.freed=0;stage.group.traverse(o=>{if(o.isInstancedMesh)o.addEventListener('dispose',()=>freed++)})`);
  await p.clickSel('.play-next');
  await p.waitFor('window.freed>=2',{timeout:9000});
  await p.clickSel('.play-prev');await ready();
  assert.equal(await ev('installed()'),'puffer','restore latest complete swap');
  assert.deepEqual(await ev('ball().toArray()'),home,'restore at rest');
  await p.emulateMedia({'prefers-reduced-motion':'no-preference'});await settle();
  await ev('document.querySelector(".play-surface").focus()');
  // The complete wordless tour must offer both spare parts, even if a
  // previous visit rearranged the rack. Follow the actual hand each time.
  await step(174);
  for(const [key,slide,pad] of [['candy',false,'puffer'],['part1',true,'drum'],
      ['back',false,'drum'],['candy',true,'drum'],['part2',true,'spring']]){
    assert.deepEqual(await ev(`
      const hand=document.querySelector('.play-hand');
      if(!hand)return null;
      const pos=new DOMMatrix(hand.style.transform);
      return [game.hit(pos.e+31,pos.f+11,true),hand.classList.contains('sliding')];
    `),[key,slide],'demonstrate '+key);
    await p.key('Enter');await step(392);await settle();
    assert.equal(await ev('installed()'),pad,'follow '+key);
  }
  assert.deepEqual(p.exceptions,[]);
  assert.deepEqual(server.outside,[]);
  console.log('Recovery · finger scrub, reverse, reduced motion, ten touches, disposal, return and full gesture tour');
}finally{
  await browser.close();server.close();
}
