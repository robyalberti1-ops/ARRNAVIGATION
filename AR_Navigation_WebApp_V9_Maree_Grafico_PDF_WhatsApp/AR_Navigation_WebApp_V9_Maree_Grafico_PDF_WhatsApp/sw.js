self.addEventListener('install',e=>e.waitUntil(caches.open('ar-nav-v1').then(c=>c.addAll(['index.html','style.css','app.js','manifest.json','assets/ar_logo_transparent.png']))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
