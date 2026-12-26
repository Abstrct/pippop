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
const ids = Array.from({length:40}, (_,i)=>i+1);
const b = await launchChrome();
try {
  await server.listen();
  const url = new URL('scripts/brand/play.html',server.resolvedUrls.local[0]);
  const page = await b.newPage({width:1360,height:875,isolated:true});
  await page.send('Network.enable');
  await page.send('Network.setBlockedURLs', {urls:['https://*','wss://*']});
  await page.goto(url.href);
  await page.waitFor('!!window.renderToys');
  const urls = await page.eval(`window.renderToys(${JSON.stringify(ids)})`);
  await mkdir('.smoke',{recursive:true});
  await page.screenshot('.smoke/play-icons.png');
  if (!process.argv.includes('--proof')) {
    await mkdir('public/play',{recursive:true});
    for (const [i, data] of urls.entries()) {
      if (!data.startsWith('data:image/webp;base64,')) throw new Error('Missing WebP support');
      await writeFile('public/play/'+ids[i]+'.webp', Buffer.from(data.split(',')[1],'base64'));
    }
  }
  console.log('Rendered',urls.length,'toys,',Math.round(urls.join('').length*.75/1024),'KiB');
} catch (e) { console.error(e); process.exitCode=1; }
finally { await server.close(); await b.close(); process.exit(); }
