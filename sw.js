// ให้ระบบขายเปิดได้แม้ไม่มีอินเทอร์เน็ต (เก็บหน้าเว็บล่าสุดไว้ในเครื่อง)
const C = 'pos-page-v4-2-1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', './index.html', './manifest.webmanifest'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('pos-page-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // ข้อมูลจาก Google Sheets ไม่เก็บ
  if(e.request.mode==='navigate'){
    // The current worker's shell is fully cached at install. New versions use a different cache.
    e.respondWith(caches.open(C).then(async c=>await c.match('./index.html')||fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => { if(r.ok){const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)).catch(()=>{});} return r; })
      .catch(() => caches.open(C).then(c=>c.match(e.request)).then(r => r || Response.error()))
  );
});

// V3.5: stop old lock-screen notifications, if the previous version registered one.
self.addEventListener('activate', e => e.waitUntil((async()=>{
  try { const sub=await self.registration.pushManager?.getSubscription(); if(sub)await sub.unsubscribe(); } catch(_) {}
  try { const ns=await self.registration.getNotifications(); ns.filter(n=>n.tag.startsWith('pos-cart-')).forEach(n=>n.close()); } catch(_) {}
})()));
