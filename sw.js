// ให้ระบบขายเปิดได้แม้ไม่มีอินเทอร์เน็ต (เก็บหน้าเว็บล่าสุดไว้ในเครื่อง)
const C = 'pos-page-v3-4-cart-reminder';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', './index.html', './manifest.webmanifest'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('pos-page-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // ข้อมูลจาก Google Sheets ไม่เก็บ
  e.respondWith(
    fetch(e.request).then(r => { if(r.ok){const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)).catch(()=>{});} return r; })
      .catch(() => caches.match(e.request).then(r => r || (e.request.mode==='navigate' ? caches.match('./index.html') : Response.error())))
  );
});

// Push payload contains only the cart reference and amount (no customer details).
self.addEventListener('push',e=>{
  let x;try{x=e.data.json()}catch(_){return;}
  if(x?.type!=='pos-cart'||typeof x.id!=='string'||!Number.isFinite(x.amount))return;
  e.waitUntil(self.registration.showNotification('ยังไม่ได้คิดเงิน',{body:'มีรายการค้าง '+x.amount.toLocaleString('th-TH',{maximumFractionDigits:2})+' บาท',tag:'pos-cart-'+x.id,silent:true,renotify:false,data:{id:x.id}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();e.waitUntil((async()=>{
    const url=new URL('index.html#pos-cart',self.registration.scope).href;
    const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const c=cs.find(c=>c.url.startsWith(self.registration.scope));
    if(c){await c.focus();c.postMessage({type:'pos-open-cart'});return;}
    await self.clients.openWindow(url);
  })());
});
self.addEventListener('message',e=>{if(e.data?.type==='pos-close-cart-notification'&&typeof e.data.id==='string')e.waitUntil(self.registration.getNotifications({tag:'pos-cart-'+e.data.id}).then(ns=>ns.forEach(n=>n.close())));});
