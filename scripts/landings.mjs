#!/usr/bin/env node
// Follow borrowed toys from hand to pocket and back. Use the rendered
// positions to interact while a keepsake is in another toy's care.
import assert from 'node:assert/strict';
import {playroom} from './lib/playroom.mjs';

await playroom('landings',10,async({p,ev,tap,advance,touch,at,resize,wait})=>{
  const room=async(id)=>{
    await ev('location.hash="#/play/'+id+'"');
    await wait('document.querySelector(".play-room")?.dataset.toy==="'+id+'" && !!document.querySelector(".play-pocket:enabled")');
    await advance(7);
  };
  const shot=async name=>{
    if(!process.env.PLAY_PREVIEW)return;
    await ev('await new Promise(requestAnimationFrame)');
    await p.screenshot('.smoke/'+process.env.PLAY_PREVIEW+'-'+name+'.png');
  };
  const offer=async()=>{await p.clickSel('.play-pocket');};
  const lip=()=>ev('const r=document.querySelector(".play-pocket").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]');
  const tucked=async kind=>{
    await advance(40);
    assert.ok(await ev(`
      const button=document.querySelector('.play-pocket');
      const {x,y,width,height}=button.getBoundingClientRect();
      const [px,py]=pt("keepsake-${kind}");
      return button.dataset.contains==="${kind}" && Math.hypot(px-x-width/2,py-y-height*.148)<4
    `),kind+' returned to the pocket');
  };

  await room(10);
  await offer();await tucked('key');
  await room(19);await shot('front');
  await offer();await advance(48);await shot('key');
  const hub=await at('workshop-hub');
  const hand=r=>[hub[0]+28*Math.cos(r),hub[1]-28*Math.sin(r)];
  const turn=()=>ev('obj("workshop-hub").rotation.z');
  const align=()=>ev('obj("workshop-hub").rotation.z - obj("keepsake-key").rotation.z');
  const offset=await align();
  await touch('Start',hand(0));
  const start=await turn();
  for(let i=1;i<=8;i++)await touch('Move',hand(-i*.38));
  await advance(5);
  assert.ok(await turn()<start-1.6,'dragging can reverse the crank');
  assert.ok(Math.abs(await align()-offset)<.001,'the key turns with the centre gear');
  await advance(257);
  assert.ok(Math.abs(await align()-offset)<.001,'wait for a held finger');
  await touch('End');await advance(47);
  await tucked('key');
  // Putting a borrowed object away by hand must preserve its identity.
  // The hub behind this key normally gives a gear to the pocket.
  await offer();await advance(47);
  await touch('Start',await at('keepsake-key'));
  await touch('Move',await lip());await touch('End');
  await tucked('key');
  console.log('Wind Up opens Underneath, the key engages and reverses the gears');

  // Bear accepts the key. Go find a marble to try on different surfaces.
  await room(1);await offer();await advance(68);await room(42);
  await offer();await tucked('marble');
  await room(34);await offer();
  const dip=await ev(`
    const marble=obj("keepsake-marble"),track=[];
    for(let i=0;i<73;i++){
      advance(1);
      track.push([marble.position.y,obj("seat1").position.y]);
    }
    return [Math.min(...track.map(p=>p[0])), Math.max(...track.map(p=>p[1]))];
  `);
  assert.ok(dip[0]<1.36 && dip[1]>1.87,'the marble sinks and launches Duck');
  await tucked('marble');
  await offer();await advance(35);await shot('dent');
  await advance(21);await shot('launch');
  await room(16);
  await tucked('marble');
  await offer();await advance(60);
  await shot('bubble');
  await tap('keepsake-marble');await advance(3);
  await tucked('marble');
  console.log('A marble sinks in Jelly, leaves mid-bounce and returns from a popped bubble');

  await resize(736,320);
  await room(12);await offer();await advance(78);
  await shot('shake');
  await tap(await at('keepsake-marble'));
  assert.ok(await ev(`
    let min=Infinity,max=-Infinity;
    for(let i=0;i<70;i++){
      advance(1);
      const y=obj("keepsake-marble").position.y;
      min=Math.min(min,y);max=Math.max(max,y);
    }
    return max-min>.8;
  `),'tilting the mat can launch the guest again');
  await advance(120);await tucked('marble');
  await room(24);
  for(let i=0;i<6;i++){
    await offer();await advance(61);
  }
  assert.ok(await ev('obj("moon-mouse").visible'),'the sixth bite reveals the mouse');
  await shot('mouse');await tucked('marble');
  console.log('Shake tosses the same treasure and each landing nibbles the cheese');

  await resize(375,667);
  const check=async(id,name,frames,condition)=>{
    // Capture brief presses before the next display refresh.
    await room(id);
    assert.ok(await ev('document.querySelector(".play-pocket").click();advance('+frames+');return '+condition),name);
    await shot(name);await advance(230);await tucked('marble');
  };
  await check(9,'squish',91,'obj("squish-cap").position.y<.17');
  await check(10,'wind',61,'Math.abs(obj("wind-key").rotation.z)>.43');
  await check(13,'pull',38,'obj("rain-pull0").position.y<1.9');
  await check(15,'zip',54,'obj("zip-loop").parent.parent.position.x>1.2');
  await check(17,'button',62,'obj("bonk-specs").parent.visible');
  await check(21,'snail',92,'obj("garden-snail").parent.position.x>1');
  await check(23,'chest',51,'obj("treasure-lid").rotation.x<-.54');
  console.log('The marble lands on the buzzer, key, cloud pull, zip, Red Button, snail and chest');

  // On a short screen a real drag can replace the previous miniature.
  // A flower pulls both the rain and the rainbow to grow more flowers.
  await resize(360,260);
  await room(1);await offer();await advance(68);
  await room(47);await offer();await tucked('flower');
  await room(13);await offer();await advance(112);
  assert.ok(await ev('obj("rain-flower1").visible && obj("rain-flower-1").visible'));
  await shot('flowers');await advance(44);await tucked('flower');
  await room(23);
  const ball=await ev(`
    window.ball=game.current.pickables().find(o=>o.userData.pick==="piece1");
    return xy(...ball.getWorldPosition(ball.position.clone()).toArray());
  `);
  const pocket=await lip();
  await touch('Start',ball);await touch('Move',pocket);await touch('Cancel');
  await tucked('flower');
  await touch('Start',ball);await touch('Move',pocket);await touch('End');
  await tucked('bowling ball');
  await offer();await advance(47);
  assert.ok(await ev('ball.position.y>2.5'),'a bowling ball makes the matching toy leap out');
  await shot('twin');await advance(47);await tucked('bowling ball');
  console.log('Rain and sun lift the flowers. A miniature calls up its matching surprise');

  await p.emulateMedia({'prefers-reduced-motion':'reduce'});
  for(const id of [19,12,34,24,16,9,10,13,15,17,21,23]){
    await room(id);
    await offer();await advance(3);
    await resize(320,568);
    await advance(271);await tucked('bowling ball');
  }
  await room(10);
});
