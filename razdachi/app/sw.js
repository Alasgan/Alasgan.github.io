// Service worker «Эпические раздачи» — GitHub Pages копия приложения (/razdachi/app/)
const VER = 'epic-gh-v2';
const BASE = new URL('./', self.location).pathname;   // /razdachi/app/
const SHELL = [
  './',
  './manifest.webmanifest',
  './icon-maskable-512.png',
  '../icon-192.png',
  '../icon-512.png',
  '../apple-touch-icon.png',
  '../favicon-32.png',
  '../favicon.ico',
  '../fonts/unb-cyr.woff2',
  '../fonts/unb-lat.woff2',
  '../fonts/golos-cyr.woff2',
  '../fonts/golos-lat.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VER)
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VER) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const p = url.pathname;
  const isData = p.endsWith('/now.json') || p.endsWith('/history.json');

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(VER);
      const hit = await c.match(BASE);
      if (hit) {
        (async () => { try { const r = await fetch(req); if (r && r.ok) await c.put(BASE, r.clone()); } catch (err) {} })();
        return hit;
      }
      try {
        const res = await fetch(req);
        if (res && res.ok) c.put(BASE, res.clone());
        return res;
      } catch (err) { throw err; }
    })());
    return;
  }

  if (isData) {
    e.respondWith((async () => {
      const c = await caches.open(VER);
      const hit = await c.match(p);
      const net = fetch(req).then((r) => { if (r && r.ok) c.put(p, r.clone()); return r; }).catch(() => null);
      if (!hit) { const r = await net; if (r) return r; return new Response(p.indexOf('now') >= 0 ? '{"now":[],"next":[]}' : '[]', {headers: {'Content-Type': 'application/json'}}); }
      const r = await Promise.race([net, new Promise((res) => setTimeout(() => res(null), 2500))]);
      return r || hit;
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(VER);
    const hit = await c.match(req, {ignoreSearch: true});
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok && (p.includes('/fonts/') || p.includes('/covers/') || /\.(png|ico|jpg|webp)$/.test(p))) {
      c.put(req, res.clone());
    }
    return res;
  })());
});
