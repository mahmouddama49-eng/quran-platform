// خدمة بسيطة عشان الموقع يتثبّت كتطبيق، وبتحفظ الملفات اللي اتفتحت عشان تفتح أسرع.
// الصفحة والكود: من النت الأول (عشان التحديثات توصل)، ولو مفيش نت من المحفوظ.
// الصور والأصوات: من المحفوظ الأول.
const C = 'quran-v3';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.headers.has('range')) return; // الصوت بيطلب أجزاء، سيبه للمتصفح
  const media = /\/(audio|mushaf|icons)\//.test(u.pathname);
  if (media) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok && res.status === 200) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; })));
  } else {
    e.respondWith(fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; }).catch(() => caches.match(e.request)));
  }
});
