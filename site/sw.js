// Kabuk önbellekten açılır, tahmin önce internetten istenir. SURUM'u scripts/surum.mjs yazar.
const SURUM = 'gelistirme';
const DOSYA = ['./'];
self.addEventListener('install', (e) => e.waitUntil(caches.open('polen-' + SURUM).then((c) => c.addAll(DOSYA.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Yeni sürüm gelince açık sayfalar hemen yenilenir; günlük yazılıyorsa dokunulmaz.
const yenile = async (eski) => { await self.clients.claim(); if (!eski) return; for (const c of await self.clients.matchAll({ type: 'window' })) if (!c.url.includes('#gunluk')) c.navigate(c.url).catch(() => {}); };
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('polen-') && x !== 'polen-' + SURUM && x !== 'polen-veri').map((x) => caches.delete(x)))).then((s) => yenile(s.length > 0))));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/data/') && !u.pathname.endsWith('/acilis.json')) {
    e.respondWith(caches.open('polen-veri').then(async (c) => { try { const eski = await c.match(u.pathname), s = new AbortController(), z = eski && setTimeout(() => s.abort(), 12000), r = await fetch(e.request, { signal: s.signal }); clearTimeout(z); if (r.ok) { await c.put(u.pathname, r.clone()); return r; } return (await c.match(u.pathname)) || r; } catch (x) { const r = await c.match(u.pathname); if (r) return r; throw x; } }));
    return;
  }
  e.respondWith(caches.open('polen-' + SURUM).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
