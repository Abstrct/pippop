#!/usr/bin/env node
// Real touch, isolated guest, no live opponents or account actions.
import assert from 'node:assert/strict';
import { playroom } from './lib/playroom.mjs';

await playroom('familiar',22,async({p,ev,at,tap,touch,advance,wait,resize})=>{
  const room=async id=>{
    await ev(`location.hash="#/play/${id}"`);
    await wait(`document.querySelector('.play-room')?.dataset.toy==='${id}' && !!document.querySelector('.play-surface:not([aria-busy])')`);
    await ev('await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)');
    await advance(12);
  };
  const shot=async name=>{
    if(!process.env.PLAY_PREVIEW)return;
    await ev('await new Promise(requestAnimationFrame)');
    await p.screenshot('.smoke/'+process.env.PLAY_PREVIEW+'-'+name+'.png');
  };
  await ev(`
    window.pieces=key=>{
      const a=[];
      game.current.group.traverseVisible(o=>{if(o.userData.pick===key)a.push(o)});
      return a;
    };
    window.piece=(key,y=0)=>{
      const node=pieces(key)[0];
      if(!node)throw Error("Missing "+key);
      const a=node.localToWorld(node.position.clone().set(0,y,0));
      return xy(a.x,a.y,a.z);
    };
    window.pocket=()=>document.querySelector('.play-pocket');
  `);
  await advance(19);
  await tap(await ev('piece("hat3",.46)'));
  await advance(48);
  const favourite=()=>ev('obj("favourite-hat")?.userData.playType');
  await room(27);
  assert.equal(await favourite(),11);
  const y=await ev('obj("favourite-hat").position.y');
  await tap('favourite-hat');await advance(4);
  assert.ok(await ev('obj("favourite-hat").position.y')>y,'Duck bobs with the beat');
  await shot('drummer');
  await room(22);
  assert.equal(await favourite(),11);
  assert.equal(await ev('pieces("hat3").length'),1,'a worn hat leaves its shelf');
  await tap(await ev('piece("bear",.95)'));
  await advance(101);
  await room(27);
  assert.equal(await ev('!!obj("favourite-hat")'),false,'pat Bear to put the hat away');
  console.log('Hats to Copy Me and back');

  // Visit before and after the bead work to exercise the geometry cache.
  const painted=()=>ev(`
    const wings=obj('flutter').children.filter(o=>o.isGroup);
    return wings.map(w=>{
      const mesh=w.children[0], a=mesh.geometry.getAttribute('color');
      const c=mesh.material.color.clone();
      const colors=new Set();
      for(let i=0;i<a.count;i++)colors.add(c.fromBufferAttribute(a,i).getHex());
      return colors.has(0xff2156)&&colors.has(0x168cfe);
    });
  `);
  await room(6);
  assert.deepEqual(await painted(),[false,false]);
  await room(46);
  for(const i of [5,3,2,4])await tap(await ev('piece("pick'+i+'")'));
  await advance(91);
  await room(6);
  assert.deepEqual(await painted(),[true,true]);
  await shot('wings');
  console.log('The same two colours travel from Beads to both wings in Achoo');

  const offer=()=>p.clickSel('.play-pocket');
  const tucked=async()=>{
    await advance(255);
    assert.equal(await ev('pocket().dataset.contains'),'flower');
    assert.ok(await ev(`
      const {x,y,width,height}=pocket().getBoundingClientRect();
      const [a,b]=pt("keepsake-flower");
      return Math.hypot(a-x-width/2,b-y-height*.148)<4;
    `),'returned to pocket');
  };
  await offer();await advance(43);
  await room(37);await offer();await advance(43);
  assert.ok(await ev('obj("keepsake-flower").position.z')>2,'clip onto the front string');
  await shot('hoop');
  await tucked();

  await ev('location.hash="#/bonk"');
  await wait('!!document.querySelector(".arena-room.pop-up") && !!game.current?.sweep');
  const pad=await wait(`
    const o=game.current.pickables()[1];
    const pos=game.toScreen(o.getWorldPosition(o.position.clone()));
    return game.hit(pos.x,pos.y,true)==='1'&&[pos.x,pos.y];
  `);
  await touch('Start',pad);await touch('End');
  await p.clickSel('a[href="#/play/39"]');
  await wait('!!obj("spring-bunny")');
  await advance(22);
  await shot('bunny');
  const height=()=>ev('obj("spring-bunny").position.y');
  const tall=await height();
  await touch('Start',await at('spring-bunny'));await advance(11);
  assert.ok(await height()<tall-.12,'a pat sinks Bunny and the launch pad');
  await touch('End');await advance(176);
  await offer();await advance(41);await shot('bonk');
  const sweep=await ev(`
    const x=()=>obj('keepsake-flower').position.x;
    const start=x();advance(81);return x()-start;
  `);
  assert.ok(sweep>2,'the flower rides the marble');
  await tucked();
  await room(40);await offer();await advance(34);
  const stops=await ev(`
    const x=()=>obj('keepsake-flower').position.x;
    const a=x();advance(65);return x()-a;
  `);
  assert.ok(stops>1.6,'the flower plays the lamps from left to right');
  await shot('lamps');await tucked();

  await room(31);
  assert.equal(await ev('!!obj("sailor-cap")'),false);
  await room(38);await offer();await advance(51);
  assert.equal(await ev('pocket().dataset.aboard'),'flower');
  await shot('captain');
  for(const id of [20,31]){
    await room(id);
    assert.equal(await ev('pocket().dataset.aboard'),'flower');
    await shot('ride'+id);
  }
  assert.ok(await ev('!!obj("sailor-cap")'));
  await offer();await tucked();
  console.log('Bonk to the launcher, and a flower visits all four play machines and stays with Duck');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  await resize(568,320);
  await room(33);
  assert.equal(await ev('!!obj("quilt-heart")'),false);
  await room(18);await offer();await advance(193);
  assert.ok(await ev('obj("bear-heart").visible'));
  await room(33);
  await tap(await ev('piece("toy0",.5)'));await advance(12);
  const patch=()=>ev('obj("quilt-heart").parent.position.y');
  const low=await patch();
  await tap('quilt-heart');await advance(7);
  assert.ok(await patch()>low+.12,'the thank-you heart lifts the blanket');
  await shot('heart');
  console.log('Bear’s thank-you heart is a working handle in Night Night');

  await ev(`
    localStorage.setItem('pippop.play.hat','99');
    localStorage.setItem('pippop.play.spring','"__proto__"');
    localStorage.setItem('pippop.play.wings','[0,0]');
  `);
  await room(6);
  assert.deepEqual(await painted(),[false,false]);
  await room(39);
  assert.equal(await ev('!!obj("spring-__proto__")'),false);
  await room(22);
  assert.equal(await ev('!!obj("favourite-hat")'),false);
});
