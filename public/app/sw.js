// Keeps a copy of the page, so the icon on the Home Screen also opens without the Internet.
const FILES = ['./', 'app.js', 'jsqr.js', 'icon.png'];
const copy = () => caches.open('sideview');
addEventListener('install', e => { skipWaiting(); e.waitUntil(copy().then(c => c.addAll(FILES))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // The copy at once, and a newer one for the next time.
  e.respondWith(copy().then(async c => {
    const saved = await c.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(async r => { if (r.ok) await c.put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return saved;
  }));
});
