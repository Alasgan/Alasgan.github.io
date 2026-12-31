// Service worker «Эпические раздачи» — GitHub Pages копия приложения (/razdachi/app/)
// Оболочка — в epic-gh-shell, данные — в epic-gh-data (переживают обновления SW).
const VER = 'epic-gh-shell-v2';
const DATA = 'epic-gh-data';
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
  e.waitUntil((async () => {
    const c = await caches.open(VER);
    await Promise.allSettled(SHELL.map((u) => c.add(new Request(u))));
    try {
      const d = await caches.open(DATA);
      for (const p of ['../now.json', '../history.json']) {
        const key = new URL(p, self.location).pathname;
        if (await d.match(key)) continue;
        const r = await fetch(p, {cache: 'no-store'});
        if (r && r.ok) await d.put(key, r.clone());
      }
    } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VER && k !== DATA) await caches.delete(k);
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
      const net = fetch(req).then((r) => { if (r && r.ok) c.put(BASE, r.clone()); return r; }).catch(() => null);
      if (hit) return hit;
      const r = await net;
      if (r) return r;
      return new Response('<!doctype html><meta charset="utf-8"><body style="background:#05060a;color:#e9f3ff;font-family:system-ui;padding:24px">Нет сети</body>', {status: 503, headers: {'Content-Type': 'text/html; charset=utf-8'}});
    })());
    return;
  }

  if (isData) {
    e.respondWith((async () => {
      const c = await caches.open(DATA);
      const hit = await c.match(p);
      const net = fetch(req).then((r) => { if (r && r.ok) c.put(p, r.clone()); return r; }).catch(() => null);
      const r = await Promise.race([net, new Promise((res) => setTimeout(() => res(null), 3000))]);
      if (r) return r;
      if (hit) return hit;
      return new Response(p.indexOf('now') >= 0 ? '{"now":[],"next":[]}' : '[]', {headers: {'Content-Type': 'application/json'}});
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

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'Эпические раздачи', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Эпические раздачи', {
    body: d.body || '',
    icon: '../icon-192.png?v=2',
    badge: '../favicon-32.png?v=2',
    tag: d.tag || 'epic',
    renotify: true,
    data: { url: d.data && d.data.url ? d.data.url : (d.url || '/razdachi/app/') }
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const u = (e.notification.data && e.notification.data.url) || '/razdachi/app/';
  e.waitUntil((async () => {
    const cls = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cls) {
      if ('focus' in c) {
        try { await c.focus(); } catch (err) {}
        if (c.navigate) { try { await c.navigate(u); } catch (err) {} }
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(u);
  })());
});
