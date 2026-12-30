/* Øk tallet når filene endres, så får telefonene den nye versjonen. */
const CACHE = 'oktbok-v2';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'js/figure.js', 'js/exercises.js', 'js/programs.js', 'js/store.js', 'js/charts.js', 'js/milestones.js', 'js/app.js', 'fonts/schibsted-grotesk-latin-wght-normal.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('oktbok-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'bytt') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
