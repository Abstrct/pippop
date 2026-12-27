/* The build prefixes this worker with the static shell and the exact
 * public asset names. Never cache a route response, player, API or POST. */
const scope = self.registration.scope;
const prefix = 'pippop:' + scope + ':';
const current = prefix + version;
const known = new Set(files.map(file => new URL(file,scope).href));
const cache = caches.open(current).catch(() => undefined);

self.addEventListener('activate', event => {
  // Let the previous worker finish with its open tabs before upgrading.
  event.waitUntil((async () => {
    if (!await cache) return;
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith(prefix) && n !== current).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

function safe(r) {
  return r && r.status === 200 && !r.redirected && r.type === 'basic' &&
    !r.headers.get('content-type')?.includes('text/html') &&
    !/no-store|private/i.test(r.headers.get('cache-control') || '');
}

// The first frame has already arrived by the time we take control. Copy
// its static files from the HTTP cache only. No second download, no scan
// of the rest of the toy box, even on a metered connection.
self.addEventListener('message', event => {
  if (!Array.isArray(event.data?.loaded) || !event.source?.url?.startsWith(scope)) return;
  const urls = new Set(event.data.loaded.filter(url => known.has(url)));
  event.waitUntil((async () => {
    const store = await cache;
    if (!store) return;
    for (const url of urls) {
      try {
        if (await store.match(url)) continue;
        const req = new Request(url,{mode:'same-origin',cache:'only-if-cached'});
        if (req.cache !== 'only-if-cached') return;
        const r = await fetch(req);
        if (safe(r)) await store.put(url,r);
      } catch { /* No HTTP entry, private browsing, or out of space. */ }
    }
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range') || req.headers.has('authorization')) return;
  if (req.mode === 'navigate') {
    // A live document always wins, including a new version or a 404.
    // Only a genuine network failure can use the plain, public app shell.
    const url = req.url.split('#')[0];
    if (url === scope || url === scope+'index.html') {
      event.respondWith(fetch(req).catch(() => new Response(shell,{headers:{
        'Content-Type':'text/html;charset=utf-8', 'X-Frame-Options':'DENY',
        'Content-Security-Policy':"frame-ancestors 'none'", 'Cache-Control':'no-store',
      }})));
    }
    return;
  }
  if (!known.has(req.url) || req.cache === 'no-store') return;
  event.respondWith((async () => {
    const store = await cache;
    // Only Vite chunks have content hashes. Let the normal HTTP cache
    // refresh art, voices and fonts at stable URLs, even across releases.
    const immutable = req.url.startsWith(scope+'assets/');
    const saved = () => store?.match(req).catch(() => undefined);
    if (immutable && req.cache !== 'reload' && req.cache !== 'no-cache') {
      const hit = await saved();
      if (hit) return hit;
    }
    let r;
    try { r = await fetch(req); }
    catch (e) {
      const hit = await saved();
      if (hit) return hit;
      throw e;
    }
    if (store && safe(r)) event.waitUntil(store.put(req,r.clone()).catch(() => {}));
    return r;
  })());
});
