// Nur die App-Hülle wird zwischengespeichert. Mitschriften liegen im Browser-Speicher und gehen nie übers Netz.
const CACHE = 'mitschrift-cb0130a8d3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mitschrift-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Cache zuerst: startet im Saal auch ohne Empfang sofort. Neue Version beim nächsten Start.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).catch(() => caches.match('./index.html'))));
});
