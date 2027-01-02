/* Runs in the background of the phone: shows notifications, and keeps a copy of the pages so they open without internet. */
const BOX = 'shvil-7', FILES = ['./', 'coach.html', 'app.css', 'config.js', 'logic.js', 'data.js', 'method.js', 'sync.js', 'push.js', 'sales-rules.js', 'sales-leads.js', 'sales-subs.js', 'sales-nums.js', 'sales.js', 'sales.css', 'pilot.js', 'factory.js', 'factory.css', 'app.js', 'icon.png', '../assets/aviv.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then(c => Promise.allSettled(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))))); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('shvil-') && k != BOX) await caches.delete(k); await self.clients.claim(); })()));
/* The newest version always wins. The copy is used only when there is no internet, or when it is very slow. */
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.registration.scope); if (e.request.method != 'GET' || u.origin != base.origin || !(u.pathname.startsWith(base.pathname) || u.pathname.endsWith('/assets/aviv.png'))) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX), net = fetch(e.request).then(r => { if (r.ok && r.type == 'basic' && !r.redirected) e.waitUntil(box.put(e.request, r.clone()).catch(() => { })); return r; }); net.catch(() => { });
    const old = await box.match(e.request, { ignoreSearch: true }) || (e.request.mode == 'navigate' && !u.pathname.includes('coach') ? await box.match('./') : null); if (!old) return net;
    return Promise.race([net.then(r => r.status >= 500 ? old : r).catch(() => old), new Promise(r => setTimeout(() => r(old), 5000))]);
  })());
});
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch { } /* something is always shown: an iPhone cancels the permission otherwise */
  e.waitUntil(self.registration.showNotification(m.t || 'שביל ההתמדה', { body: m.b || 'יש משהו חדש בשביל שלך.', tag: m.tag || 'x', renotify: !m.q, silent: !!m.q, icon: 'icon.png', badge: 'badge.png', dir: 'rtl', lang: 'he', data: { u: m.u || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL(e.notification.data?.u || './', self.registration.scope), coach = u.pathname.endsWith('coach.html');
  e.waitUntil((async () => {
    const w = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.startsWith(self.registration.scope) && new URL(c.url).pathname.endsWith('coach.html') == coach);
    if (w) { try { await w.focus(); w.postMessage({ open: coach ? u.hash.slice(1) : '' }); return; } catch { } } await self.clients.openWindow(u.href);
  })());
});
