#!/usr/bin/env node
/* Touch the actual easel and proscenium. Isolated local profile, no remote
 * requests. Keep one print, never a finger path or an automatic archive. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { playroom } from './lib/playroom.mjs';

await playroom('kept-art',11,async ({p,ev,tap,touch,point,advance,wait,resize})=>{
  const shot=async label=>{
    if(!process.env.ART_SHOTS)return;
    await mkdir('.smoke/kept-art',{recursive:true});
    await p.screenshot('.smoke/kept-art/'+label+'.png');
  };
  const ready=id=>wait('!document.querySelector("#boot,.play-retry") && document.querySelector(".play-room")?.dataset.toy==="'
    +id+'" && !!document.querySelector(".play-surface:not([aria-busy])")');
  const visit=async id=>{
    await ev('location.hash="#/play/'+id+'"');await ready(id);await advance(6);
  };
  const follow=async id=>{
    await p.clickSel('.play-choose');
    await wait('document.querySelector(".play-visit")?.dataset.visit==="'+id+'"');
    await p.clickSel('.play-visit');await ready(id);await advance(6);
  };
  const inspect=()=>ev(`
    window.slot=()=>localStorage.getItem('pippop.picture');
    window.handle=key=>{
      const o=game.current.pickables().find(o=>o.userData.pick===key);
      if(!o || !o.visible)throw Error('Missing '+key);
      return xy(...o.getWorldPosition(o.position.clone()).toArray());
    };
    window.paper=()=>{
      let paper;
      game.current.group.traverse(o=>{
        const c=o.material?.map?.image;
        if(c instanceof HTMLCanvasElement && c.width===768 && c.height===442)paper=c;
      });
      return paper?.toDataURL()??null;
    };
  `);
  const target=key=>ev('handle("'+key+'")');
  const press=async key=>tap(await target(key));
  const reload=async(id=11)=>{
    await p.reload();await ready(id);
    await ev(`
      const app=await import(document.querySelector('script[type=module][src]').src);
      window.game=Object.values(app).find(v=>v?.renderer && v?.toScreen);
      window.obj=key=>game.current.group.getObjectByName(key);
      window.xy=(x,y,z=0)=>{
        const p=game.toScreen(game.camera.position.clone().set(x,y,z));
        return [p.x,p.y];
      };
      window.advance=n=>{
        while(n-->0)game.current.tick(0,1/60);
        game.current.group.updateMatrixWorld(true);
      };
    `);
    await inspect();
  };
  await inspect();
  const blank=await ev('paper()');
  assert.ok(blank && !await ev('obj("easel-pin").visible'));
  await touch('Start',await point(-2.4,3.42));
  for(let i=1;i<=15;i++)await touch('Move',await point(-2.4+.3*i,3.45+.94*Math.sin(i*.57)));
  await touch('End');
  await advance(32);
  const drawing=await ev('paper()');
  assert.notEqual(blank,drawing);assert.equal(await ev('slot()'),null);
  await touch('Start',await target('pin'));await touch('Cancel');
  assert.equal(await ev('slot()'),null);
  await press('pin');
  await wait('obj("easel-print").visible');
  assert.equal(await ev('document.querySelector(".play-choose [data-card]")?.dataset.card'),'55');
  const print=await ev('slot()');
  assert.ok(print?.startsWith('data:image/jpeg;base64,') && print.length<=65536);
  await advance(32);await shot('phone');
  for(const [w,h] of [[320,568],[844,390],[1366,850]]) {
    await resize(w,h);
    assert.ok(await ev(`['pin','print'].every(key=>{
      const [x,y]=handle(key);
      return document.elementFromPoint(x,y)?.closest('.play-surface') && game.hit(x,y,true)===key;
    })`),'touch the clip and photo at '+w+'×'+h);
    await shot('easel-'+w);
  }
  if(!process.env.ART_SHOTS)await resize(390,844);
  await press('wash');await advance(70);
  assert.equal(await ev('slot()'),print);
  await follow(55);
  await wait('!!obj("bedroom-drawing")');
  assert.equal(await ev('obj("bedroom-drawing").material.map.image.width'),480,'the bedroom displays the print');
  await tap('bedroom-picture');await advance(52);await shot('bedroom');
  console.log('Heart and print on the phone and desktop, drawer shortcut, independent bedroom wall.');
  await visit(48);
  assert.equal(await ev('paper()'),null,'the washed page should stay hidden');
  await visit(11);await press('wash');await advance(12);
  assert.equal(await ev('paper()'),drawing,'Duck brings back the full-resolution sheet');
  await ev('localStorage.setItem("pippop.play.cast","3")');
  await visit(51);
  for(const part of ['head','body','feet','head','head','body','feet']) {
    await tap('factory-'+part);await advance(32);
  }
  await follow(48);
  await wait('!!obj("animal-friend")?.visible');
  assert.equal(await ev('localStorage.getItem("pippop.play.cast")'),'3','invited duet preserves usual cast');
  const joints=actor=>ev('obj("'+actor+'").children.map(o=>+o.name.slice(-1))');
  assert.deepEqual(await joints('animal-friend'),[1,1,1]);
  assert.deepEqual(await joints('animal-puppet'),[3,2,2]);
  assert.equal(await ev('paper()'),drawing);
  await advance(86);await shot('stage');
  await press('play');await advance(24);
  assert.ok(await ev('obj("paint-puff").visible'));
  await shot('duet');
  await advance(181);
  assert.equal(await ev('obj("paint-puff").visible'),false);
  await resize(390,844);
  const positions=()=>ev('["animal-friend","animal-puppet"].map(key=>obj(key).parent.position.x)');
  const [near,centre]=await positions();
  const both=async d=>[await point(near-d,2.34),await point(centre+d,2.34)];
  await touch('Start',...await both(0));
  await touch('Move',...await both(.55));await touch('End');
  await advance(60);await press('play');await advance(17);
  const [left,right]=await positions();
  assert.ok(left<near-.08 && right>centre+.08,'two independent puppet takes');
  await shot('two-hands');await advance(176);
  console.log('The last completed animal joins the current one. Two hands, two takes and a colour-matched visitor.');
  await reload(48);
  await wait(`(()=>{let print=false;game.current.group.traverse(o=>{
    const c=o.material?.map?.image;
    if(c instanceof HTMLCanvasElement && c.width===480 && c.height===276)print=true;
  });return print;})()`);
  await visit(11);
  await wait('obj("easel-print").visible && obj("easel-pin").visible');
  const restored=await ev('paper()');
  assert.notEqual(restored,blank);
  await tap(await point(2.47,2.73));await advance(12);
  assert.equal(await ev('slot()'),print,'no automatic overwrite');
  const draft=await ev('paper()');
  assert.notEqual(draft,restored);
  await press('print');await advance(8);
  assert.equal(await ev('paper()'),restored);
  await visit(48);await visit(11);
  await press('wash');await advance(8);
  assert.equal(await ev('paper()'),draft,'Duck rescues a drawing covered by a print');
  await press('print');await advance(8);
  await press('pin');
  assert.equal(await ev('slot()'),null);
  assert.equal(await ev('paper()'),restored,'taking the print down preserves the working copy');
  await reload();
  assert.equal(await ev('paper()'),blank);
  await ev('localStorage.setItem("pippop.picture","data:image/jpeg;base64,broken")');
  await reload();await advance(6);
  assert.equal(await ev('obj("easel-print").visible'),false);
  await ev('localStorage.removeItem("pippop.picture")');
  console.log('One local print ('+print.length+' characters), independent of the reversible working copy.');
  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await ev(`Storage.prototype.setItem=function(){throw Error('full')};`);
  await tap(await point(0,3.71));await press('pin');
  await wait('obj("easel-print").visible');
  await visit(48);await visit(11);
  assert.ok(await ev('obj("easel-print").visible'));
  await press('pin');
  assert.equal(await ev('obj("easel-print").visible'),false);
});
