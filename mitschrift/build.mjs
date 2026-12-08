// Baut die Verhandlungsmitschrift als offline-fähige iPhone-Web-App nach docs/mitschrift/.
// Aufruf: node mitschrift/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const out = new URL('../docs/mitschrift/', import.meta.url);
mkdirSync(out, { recursive: true });
const rd = (f) => readFileSync(new URL('./src/' + f, import.meta.url), 'utf8');
// Quelle: src/app.css, src/body.html, src/engine.js, src/ui.js → app.html (Claude-Artefakt) und docs/mitschrift/ (iPhone-Web-App)
const app = `<title>Verhandlungsmitschrift</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
${rd('app.css')}</style>
${rd('body.html')}
<script>
{
${rd('engine.js')}
${rd('ui.js')}
}
</script>
`;
writeFileSync(new URL('./app.html', import.meta.url), app);
const VERSION = 'mitschrift-' + createHash('sha256').update(app).digest('hex').slice(0, 10); // ändert sich mit jedem Inhalt ⇒ automatisches Update
const head = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; worker-src 'self'; manifest-src 'self'; form-action 'none'; base-uri 'none'">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Mitschrift">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#f4f3ef" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121416" media="(prefers-color-scheme: dark)">
<meta name="referrer" content="no-referrer">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-192.png">
`;
// Selbst-Update: beim Öffnen und alle 30 min nach neuer Version sehen; neue Version lädt, sobald nichts getippt wird
const sw = `<script>
if('serviceWorker' in navigator&&location.protocol==='https:'){
  let ready=false,had=!!navigator.serviceWorker.controller;
  const busy=()=>{const a=document.activeElement;return(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.value)||!document.getElementById('sheetWrap').hidden};
  navigator.serviceWorker.register('sw.js').then(r=>{const chk=()=>r.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chk();else if(ready)location.reload()});setInterval(chk,1800000)});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return}ready=true;if(!busy())location.reload();else dispatchEvent(new Event('app-update'))});
}
</script>`;
// <title> und <meta> der Quelle gehören in den Kopf, der Rest in den Körper
const i = app.indexOf('<style>');
writeFileSync(new URL('index.html', out), head + app.slice(0, i) + '</head>\n<body>\n' + app.slice(i) + '\n' + sw + '\n</body>\n</html>\n');
writeFileSync(new URL('manifest.webmanifest', out), JSON.stringify({
  name: 'Verhandlungsmitschrift', short_name: 'Mitschrift', lang: 'de',
  description: 'Mitschreiben in der Verhandlung – offline, alles bleibt auf dem Gerät',
  start_url: './index.html', scope: './', display: 'standalone',
  background_color: '#f4f3ef', theme_color: '#f4f3ef',
  icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }]
}, null, 2) + '\n');
writeFileSync(new URL('sw.js', out), `// Nur die App-Hülle wird zwischengespeichert. Mitschriften liegen im Browser-Speicher und gehen nie übers Netz.
const CACHE = '${VERSION}';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mitschrift-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Cache zuerst: startet im Saal auch ohne Empfang sofort. Neue Version beim nächsten Start.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).catch(() => caches.match('./index.html'))));
});
`);
console.log('docs/mitschrift gebaut (' + VERSION + ')');
