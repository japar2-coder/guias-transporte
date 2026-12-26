const CACHE_NAME = 'guias-stp-v60';
const SHARE_CACHE_NAME = 'guias-stp-share-inbox';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=60',
  './app.js?v=60',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './hero-trucks.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== SHARE_CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // Web Share Target (Android PWA): recibir comprobante compartido desde banco o WhatsApp
  if (event.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        const file = formData.get('comprobante');
        const title = String(formData.get('title') || '');
        const text = String(formData.get('text') || '');
        const shareCache = await caches.open(SHARE_CACHE_NAME);
        if (file && typeof file.arrayBuffer === 'function') {
          const buf = await file.arrayBuffer();
          await shareCache.put('./_shared_file', new Response(buf, {
            headers: {
              'Content-Type': file.type || 'image/jpeg',
              'X-File-Name': encodeURIComponent(file.name || 'comprobante.jpg'),
              'X-Share-Title': encodeURIComponent(title),
              'X-Share-Text': encodeURIComponent(text)
            }
          }));
        }
      } catch (err) {
        // Ignorar error de parseo y redirigir igual a la app
      }
      return Response.redirect('./index.html?shared=chofer_comprobante', 303);
    })());
    return;
  }

  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
