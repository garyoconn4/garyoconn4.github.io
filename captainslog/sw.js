/* Captain's Log service worker.
   The page is network first (so an update reaches every phone), pictures are cache first.
   It only ever touches caches whose name starts "lvcl-": other apps on the same github.io site are left alone. */
const CACHE = 'lvcl-v4';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'img/icon-192.png', 'img/apple-touch-icon.png', 'img/favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('lvcl-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;              // Apps Script calls go straight out
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;          // not ours
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isPage) {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); return r; })
      .catch(() => caches.match('index.html', { cacheName: CACHE })));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; });
    if (hit) { net.catch(() => { }); return hit; }
    return net;
  }));
});
