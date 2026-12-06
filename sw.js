/* Service worker: chạy offline + nhận tín hiệu 21:00 từ Google Sheet rồi tự soạn thông báo. Đổi VERSION mỗi lần phát hành. */
const VERSION = 'chitieu-2.0.1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/logic.js', 'js/icons.js', 'js/store.js', 'js/ui.js', 'js/mobile.js', 'js/desktop.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/badge-96.png', 'icons/logo.svg', 'icons/favicon-32.png', 'icons/apple-180.png', 'fonts/fonts.css', 'fonts/bvp-400-latin-ext.woff2', 'fonts/bvp-400-latin.woff2', 'fonts/bvp-400-vietnamese.woff2', 'fonts/bvp-500-latin-ext.woff2', 'fonts/bvp-500-latin.woff2', 'fonts/bvp-500-vietnamese.woff2', 'fonts/bvp-600-latin-ext.woff2', 'fonts/bvp-600-latin.woff2', 'fonts/bvp-600-vietnamese.woff2', 'fonts/bvp-700-latin-ext.woff2', 'fonts/bvp-700-latin.woff2', 'fonts/bvp-700-vietnamese.woff2'];
importScripts('js/logic.js');

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'chitieu-data').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url); if (url.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put('index.html', cp)); return res; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; })));
});

async function loadState() {
  const c = await caches.open('chitieu-data'), hit = await c.match('./__state.json');
  if (!hit) return null;
  const s = await hit.json();
  if (s.conn && s.conn.url) {   // lấy dữ liệu mới nhất (vd khoản nhập trên laptop), tối đa 6 giây
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(`${s.conn.url}?a=pull&k=${encodeURIComponent(s.conn.token)}`, { signal: ctl.signal }); clearTimeout(t);
      const j = await r.json(); if (j.ok) { s.tx = j.tx; if (j.cfg) s.cfg = Object.assign({}, CT.DEFAULT_CFG, j.cfg); }
    } catch (e) { }
  }
  return s;
}

self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let n = { tag: 'nightly', title: '🌙 Xem chi tiêu hôm nay nha', body: 'Mở app để xem còn bao nhiêu cho tuần này 💪' };
    try { const s = await loadState(); if (s && s.cfg) n = CT.nightly({ cfg: s.cfg, tx: s.tx || [], checks: s.checks || {} }, new Date()); } catch (err) { }
    await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', renotify: true, data: { url: './?tab=dash' } });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => { for (const w of ws) if ('focus' in w) return w.focus(); return clients.openWindow(target); }));
});
