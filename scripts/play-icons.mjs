/* Pose and photograph the playroom toys in an isolated Chrome profile with
 * the game's own lights. Use --proof for the contact sheet without new assets. */
import { writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { launchChrome } from '../playtest/lib/cdp.mjs';
const server = await createServer({
  configFile:false, cacheDir:'.smoke/icon-tools', logLevel:'error',
  server:{ host:'127.0.0.1', port:0, hmr:false, watch:null },
  optimizeDeps:{ include:['three', 'three/addons/geometries/RoundedBoxGeometry.js'] },
});
const portraits = process.argv.includes('--shelf');
const requested = process.argv.slice(2).filter(s=>/^\d+$/.test(s)).map(Number);
const ids = requested.length ? requested : Array.from({length:54}, (_,i)=>i+1);
const height = portraits ? 576 : Math.ceil(ids.length/8) * 171;
const b = await launchChrome();
try {
  await server.listen();
  const url = new URL('scripts/brand/play.html',server.resolvedUrls.local[0]);
  const page = await b.newPage({width:portraits?864:1360,height,isolated:true});
  await page.send('Network.enable');
  await page.send('Network.setBlockedURLs', {urls:['https://*','wss://*']});
  await page.goto(url.href);
  await page.waitFor('!!window.renderToys');
  const urls = portraits ? await page.eval("window.renderPortraits()") : await page.eval(`window.renderToys(${JSON.stringify(ids)})`);
  await mkdir('.smoke',{recursive:true});
  await page.screenshot(portraits?'.smoke/toy-icons.png':'.smoke/play-icons.png');
  if (!process.argv.includes('--proof')) {
    await mkdir('public/play',{recursive:true});
    for (const [i, data] of urls.entries()) {
      if (!data.startsWith('data:image/webp;base64,')) throw new Error('Missing WebP support');
      const path=portraits?['public/toys.webp','public/play/bunch.webp','public/play/tales.webp'][i]:'public/play/'+ids[i]+'.webp';
      await writeFile(path, Buffer.from(data.split(',')[1],'base64'));
    }
  }
  console.log('Rendered',portraits?22:urls.length,'toys,',Math.round(urls.join('').length*.75/1024),'KiB');
} catch (e) { console.error(e); process.exitCode=1; }
finally { await server.close(); await b.close(); process.exit(); }
