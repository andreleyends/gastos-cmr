// Sube el número en cada publicación: así los celulares reciben la versión nueva.
const CACHE = 'gastos-cmr-1';
const ARCHIVOS = ['./', 'calculo.js', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(
  // Solo cachés propias: otras páginas de la misma cuenta comparten el dominio.
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gastos-cmr-') && k !== CACHE).map(k => caches.delete(k))))
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
