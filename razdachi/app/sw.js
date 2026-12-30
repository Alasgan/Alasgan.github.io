// Service worker «Эпические раздачи» — GitHub Pages копия приложения (/razdachi/app/)
const VER = 'epic-gh-v1';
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
      try {
        const res = await fetch(req);
        if (res && res.ok) { const c = await caches.open(VER); c.put(BASE, res.clone()); }
        return res;
      } catch (err) {
        const c = await caches.open(VER);
        const hit = await c.match(BASE);
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }

  if (isData) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res && res.ok) { const c = await caches.open(VER); c.put(p, res.clone()); }
        return res;
      } catch (err) {
        const c = await caches.open(VER);
        const hit = await c.match(p);
        if (hit) return hit;
        throw err;
      }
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
