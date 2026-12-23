// Accès hors ligne : on affiche tout de suite la copie locale, puis on la met à jour en arrière-plan.
const CACHE = 'portfolio-6';
const BASE = ['/', '/en', '/site.css', '/site.js', '/theme.js', '/titres.woff2', '/textes.woff2', '/avatar.webp', '/favicon.svg'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(api|admin)/.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const copie = await cache.match(e.request, { ignoreVary: true });
    if (copie && url.pathname.startsWith('/f/')) return copie; // ces fichiers ne changent jamais
    const reseau = fetch(e.request).then(async (r) => {
      if (r.ok) await cache.put(e.request, r.clone());
      return r;
    });
    if (!copie) return reseau;
    e.waitUntil(reseau.catch(() => {}));
    return copie;
  })());
});
