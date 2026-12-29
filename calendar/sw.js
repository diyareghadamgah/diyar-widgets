// نسخه را با هر تغییر مهم بالا ببرید تا کش قدیمی پاک شود
const CACHE = 'diyar-calendar-v57';
const CORE = [
  './', './index.html', './manifest.json', './css/style.css',
  './js/registry.js', './js/hijri.js', './js/events.js', './js/vendor/jszip.min.js', './js/vendor/qrcode.js',
  './js/shared.js', './js/themed.js', './js/app.js', './js/accordion.js', './js/features.js',
  './js/templates/royal.js', './js/templates/announcement.js', './js/templates/a4notes.js', './js/ui.js', './assets/logo.png', './assets/megaphone.png', './css/theme.css', './js/templates/nightsky.js', './js/templates/turquoise.js', './js/templates/rosegold.js',
  './js/templates/occasions/ramadan.js', './js/templates/occasions/muharram.js', './js/templates/occasions/eid.js',
  './js/templates/occasions/ghadir.js', './js/templates/occasions/shaban15.js', './js/templates/occasions/milad.js',
  './js/templates/occasions/shahadat.js', './js/templates/occasions/fatemiyeh.js', './js/templates/occasions/qadr.js',
  './js/templates/occasions/jome.js', './js/templates/occasions/nowruz.js', './js/templates/occasions/yalda.js',
  './js/templates/occasions/melli.js', './js/templates/occasions/mothersday.js', './js/templates/occasions/fathersday.js',
  './js/templates/classic.js', './js/templates/light.js', './js/templates/dailyoccasion.js',
  './js/templates/blackgold.js', './js/templates/ribbon.js',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(CORE.map(url => c.add(url).catch(err => console.warn('Cache miss:', url, err)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  // درخواست‌های cross-origin (CDN فونت، heic2any) رو دست نزن
  if (new URL(req.url).origin !== self.location.origin) return;

  // صفحه (HTML) → همیشه اول شبکه، اگر آفلاین بود از کش
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => {
          if (r && r.ok) {
            const c = r.clone();
            caches.open(CACHE).then(x => x.put(req, c)).catch(()=>{});
          }
          return r;
        })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // فایل‌های استاتیک → stale-while-revalidate (کش سریع + آپدیت پس‌زمینه)
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      const fetchPromise = fetch(req).then(r => {
        if (r && (r.ok || r.type === 'opaque')) {
          const c = r.clone();
          caches.open(CACHE).then(x => x.put(req, c)).catch(()=>{});
        }
        return r;
      }).catch(() => hit);
      return hit || fetchPromise;
    }).catch(() => fetch(req))
  );
});
