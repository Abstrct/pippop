import { defineConfig, type Plugin } from 'vite';
import { readFileSync, writeFileSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
// @ts-expect-error — plain ESM module, no types
import { relayPlugin } from './relay/relay.mjs';

/* In dev the relay (borrowed from the ledger client) proxies guild signup and the guild directory,
 * which send no CORS headers. A build talks to the guild servers directly unless it was built with
 * VITE_RELAY_URL (src/guild/relay.ts). Nothing else here talks to anything but the chain. */
const headers = { 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'" };

/* Where the site lives. VITE_SITE_URL sets the whole address (canonical, Open Graph, sitemap) and,
 * through its path, the base the build is served under: https://pippop.pet → "/",
 * https://owner.github.io/pippop → "/pippop/". VITE_BASE overrides the base on its own. Empty
 * counts as unset (CI passes unset repository variables as empty strings). */
const SITE = (process.env.VITE_SITE_URL || 'https://pippop.pet').replace(/\/+$/, '');
const BASE = process.env.VITE_BASE || (new URL(SITE + '/').pathname.replace(/\/?$/, '/'));
const HOME = 'https://pippop.pet';
const version = Date.now().toString(36);

/* Google Analytics: only in a build, only for pippop.pet itself (a fork's Pages site or a dev server
 * sends nothing) unless VITE_GA_ID names a measurement id; VITE_GA_ID=off turns it off. Each room is
 * counted as a page by the router (src/main.ts), since the rooms live in the address's hash. */
const GA_ID = process.env.VITE_GA_ID === 'off' ? '' : process.env.VITE_GA_ID || (new URL(SITE).hostname === new URL(HOME).hostname ? 'G-4F21XWVQV0' : '');
function analytics(): Plugin {
  return {
    name: 'pippop-analytics',
    apply: 'build',
    transformIndexHtml: () => (GA_ID ? [
      // Queue the initial view as usual. Keep third-party code off the first-frame path.
      { tag: 'script', children: `
        window.dataLayer=window.dataLayer||[];
        function gtag(){dataLayer.push(arguments);}
        gtag('js',new Date());gtag('config','${GA_ID}',{send_page_view:false});
        window.addEventListener('pippop:ready',()=>{
          const tag=document.createElement('script');
          tag.src='https://www.googletagmanager.com/gtag/js?id=${GA_ID}';
          tag.fetchPriority='low';
          document.head.append(tag);
        },{once:true});`, injectTo: 'head' },
    ] : []),
  };
}

/** Points every absolute address at this build's site, dates the sitemap, and writes 404.html
 * (GitHub Pages serves it for any unknown path: it is the app shell, and the game routes itself). */
function site(): Plugin {
  let outDir = 'dist', base = '/';
  let building = false;
  const swap = (s: string) => s.split(HOME + '/').join(SITE + '/').split(HOME).join(SITE);
  // The star has its own art and CSS. Let it render during the download
  // while preserving cascade order before any room styles Vite adds later.
  function starFirst(html: string) {
    return html.replaceAll('<link rel="stylesheet"', '<link rel="stylesheet" data-entry-style media="print" fetchpriority="high"');
  }
  return {
    name: 'pippop-site',
    configResolved(c) { outDir = c.build.outDir; base = c.base; building = c.command === 'build'; },
    transformIndexHtml: { order: 'post', handler(html, { bundle }) {
      const shell = starFirst(swap(html));
      if (!bundle) return shell;
      // A module script normally waits for all dependencies of the
      // preceding entry. Let the tiny star and room loader run on arrival.
      const launch = Object.values(bundle).find(f => f.type === 'chunk' && f.isEntry && f.name === 'launch');
      if (!launch) throw new Error('Missing launch module');
      return { html: shell, tags: [{ tag: 'script', injectTo: 'body',
        attrs: { type: 'module', async: true, crossorigin: true, src: base + launch.fileName } }] };
    } },
    closeBundle() {
      if (!building) return;
      const dist = resolve(process.cwd(), outDir);   // outDir may be absolute (the smoke test builds into .smoke/)
      for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
        const p = join(dist, f);
        if (!existsSync(p)) continue;
        let s = swap(readFileSync(p, 'utf8'));
        if (f === 'sitemap.xml') s = s.replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>`);
        writeFileSync(p, s);
      }
      const index = join(dist,'index.html');
      if (!existsSync(index)) return;
      copyFileSync(index, join(dist, '404.html'));
      const files = ['toys.webp','fonts/fredoka.woff2',
        ...readdirSync(join(dist,'assets')).filter(n => /\.(js|css|wasm)$/.test(n)).map(n => 'assets/'+n),
        ...readdirSync(join(dist,'play')).filter(n => /\.(webp|mp3)$/.test(n)).map(n => 'play/'+n)];
      const data = {version,files,shell:readFileSync(index,'utf8')};
      writeFileSync(join(dist,'sw.js'), 'const {version,files,shell}='+JSON.stringify(data)+';\n'+readFileSync('scripts/toy-worker.js','utf8'));
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [relayPlugin(), site(), analytics()],
  define: { __BUILD_ID__: JSON.stringify(version) },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    // The HTML always requests index. A dynamic preload of the same script
    // costs another request in WebKit when responses aren't cached.
    modulePreload: {
      resolveDependencies: (_, files, { hostType }) => hostType === 'js'
        ? files.filter(file => !/^assets\/index-[\w-]+\.js$/.test(file)) : files,
    },
    rollupOptions: {
      input: { index: resolve('index.html'), launch: resolve('src/launch.ts') },
      // Avoid spending a connection on each tiny shared helper before
      // the renderer and the first room's CSS can begin downloading.
      output: { codeSplitting: { groups: [
        { name: 'three', test: /[\\/]node_modules[\\/]three[\\/]/ },
        { name: 'controls', test: /[\\/]src[\\/](?:core[\\/](?:dom|util|rock)\.ts|play[\\/](?:memory|book-trip)\.ts|lore\.ts|ui[\\/](?:icons\.ts|wordmark\.svg))$/ },
        { name: 'stage', test: /[\\/]world[\\/](?:craft|drum)\.ts$/ },
        { name: 'parts', test: /[\\/]play[\\/](?:land-kit|network-kit|network-finish)\.ts$/ },
      ] } },
    },
  },
  worker: { format: 'es' },
  server: { port: 5197, host: true, cors: false, headers },
  preview: { port: 5197, cors: false, headers },
});
