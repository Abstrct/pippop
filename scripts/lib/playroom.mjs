/* One local playroom in a fresh guest profile. Probe the pieces through
 * their world coordinates and use the same input pipeline as the game. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './pages.mjs';

export async function playroom(name,id,exercise) {
  process.env.VITE_GA_ID='off';
  const site=siteOf('https://example.github.io/'+name);
  build(site,{reuse:!!process.env.SMOKE_NO_BUILD});
  const server=await serve(site);
  const browser=await launchChrome();
  try {
    const p=await browser.newPage({isolated:true});
    const ev=source=>p.eval(source);
    const touch=(type,...points)=>p.send('Input.dispatchTouchEvent',{
      type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id})),
    });
    const at=key=>ev('pt("'+key+'")');
    const point=(x,y)=>ev('xy('+x+','+y+')');
    const advance=n=>ev('advance('+n+')');
    const tap=async key=>{
      await touch('Start',typeof key==='string'?await at(key):key);
      await touch('End');await advance(2);
    };
    const resize=async(w,h)=>{
      await p.setViewport(w,h,{mobile:w<=900,scale:1});
      // The first resize frame can still have the old insets. Wait for
      // the actual canvas and a stable projection before aiming a touch.
      await ev(`
        const c=document.querySelector('#world');
        let prev=Infinity, stable=0;
        for(let i=0;i<90;i++){
          await new Promise(requestAnimationFrame);
          const y=xy(0,5)[1];
          if(c.clientWidth===${w} && c.clientHeight===${h} && Math.abs(y-prev)<.75){
            if(++stable===3)return;
          }else stable=0;
          prev=y;
        }
        throw Error('Playroom did not fit the viewport');
      `);
    };
    const wait=condition=>p.waitFor(condition,{every:55,timeout:12000});
    await p.send('Network.setBlockedURLs',{urls:['https://*','wss://*']});
    await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`
      window.WebSocket=class {};
      localStorage.setItem('pippop.quiet','1');
    `});
    await p.setViewport(390,844,{mobile:true,scale:1});
    await p.goto(server.origin+site.BASE+'#/play/'+id);
    await wait('!document.getElementById("boot") && !!document.querySelector(".play-surface:not([aria-busy])")');
    await ev(`
      const app=await import(document.querySelector('script[type=module][src]').src);
      window.game=Object.values(app).find(v=>v?.renderer && v?.toScreen);
      window.obj=key=>game.current.group.getObjectByName(key);
      window.xy=(x,y,z=0)=>{
        const p=game.toScreen(game.camera.position.clone().set(x,y,z));
        return [p.x,p.y];
      };
      window.pt=key=>{
        const o=obj(key);
        return xy(...o.getWorldPosition(o.position.clone()).toArray());
      };
      window.advance=n=>{
        while(n-->0)game.current.tick(0,1/60);
        game.current.group.updateMatrixWorld(true);
      };
      window.count=()=>{
        let n=0;game.current.group.traverse(()=>n++);return n;
      };
    `);
    await exercise({p,ev,touch,tap,at,point,advance,resize,wait});
    await p.clickSel('.play-choose');await sleep(220);
    assert.equal(await ev('document.querySelector(".play-key[aria-current=true]")?.dataset.toy'),String(id));
    await p.key('Escape');
    await p.clickSel('.play-next');
    await wait('!!document.querySelector(".play-surface:not([aria-busy])")');
    assert.deepEqual(p.exceptions,[]);
    assert.deepEqual(server.outside,[]);
    assert.deepEqual(p.requests.filter(r=>r.method==='POST'),[]);
    console.log('Passed '+name+' controls, gestures, reduced motion, tray and exit');
  } finally {await browser.close();server.close()}
}
