// Notifiche + uso senza internet (prima la rete, se manca la copia salvata)
const CACHE = 'flessioni-v13';
const FILES = ['./', 'index.html', 'style.css?v=13', 'phrases.js?v=13', 'script.js?v=13', 'push.js?v=13', 'manrope.woff?v=13', 'bg.gif?v=13', 'bg.jpg?v=13', 'icon-180.png?v=13', 'manifest.webmanifest?v=13'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(l => Promise.all(l.filter(k => k.startsWith('flessioni-v') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); }
    return res;
  }).catch(async () => (await caches.match(r)) || (await caches.match(r, { ignoreSearch: true })) || Response.error()));
});

// testo della notifica: dipende dai giorni che l'app ha lasciato in cache
async function body() {
  try {
    const days = new Set(await (await (await caches.open('flessioni-stato')).match('stato')).json());
    const pad = n => String(n).padStart(2, '0'), key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    const done = days.has(key(d));
    if (!done) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
    const serie = n === 1 ? '1 giorno' : `${n} giorni`;
    if (done) return `Fatto ✓ Sei a ${serie} di fila.`;
    return n ? `Ti mancano le 20 di oggi. Non fermare la serie: ${serie}.` : 'Ti mancano le 20 di oggi.';
  } catch (e) { return 'Hai già fatto le flessioni di oggi?'; }
}
self.addEventListener('push', e => e.waitUntil(body().then(b => self.registration.showNotification('20 flessioni', { body: b, icon: 'icon-180.png', tag: 'flessioni' }))));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./')));
});
