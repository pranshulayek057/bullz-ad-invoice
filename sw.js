// Offline copy of the app. Only this app's own old copies are ever deleted.
importScripts('version.js');
const PRE = 'bullzad-invoice-', NAME = PRE + self.APP_VERSION;
const FILES = ['./', 'index.html', 'styles.css', 'early.js', 'version.js', 'main.js', 'core.js', 'store.js', 'ui.js', 'icons.js', 'common.js', 'docs.js', 'money.js', 'admin.js', 'reports.js', 'device.js', 'legal.js', 'ops.js', 'pdf.js', 'demo.js', 'festive.js', 'scene.js', 'dash.js', 'insight.js', 'touch.js', 'word.js', 'logo.js', 'staff.js', 'import.js', 'views.js', 'files.js', 'extra.js', 'pop.js', 'pay.js', 'stamp.js', 'month.js', 'send.js', 'pdfmake.js', 'firebase.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'icon-180.png', 'noto-regular.woff2', 'noto-bold.woff2', 'hindi-regular.woff2', 'hindi-bold.woff2', 'bengali-regular.woff2', 'bengali-bold.woff2', 'barlow.woff2', 'inter-regular.woff2', 'inter-bold.woff2', 'jakarta-bold.woff2', 'jakarta-extra.woff2', 'noto-regular.ttf', 'noto-bold.ttf', 'hindi-regular.ttf', 'hindi-bold.ttf', 'bengali-regular.ttf', 'bengali-bold.ttf', 'barlow.ttf', 'LICENSE.txt', 'THIRD-PARTY-LICENSES.txt'];
// 'no-cache' asks the server about every file, and downloads only the ones that changed. That keeps updates quick.
const fresh = f => new Request(f, { cache: 'no-cache' });
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll([...FILES, 'firebase-config.js'].map(fresh))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(PRE) && x !== NAME).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// If another app on the same web address removed this offline copy, build it again.
self.addEventListener('message', e => { if (e.data === 'repair') e.waitUntil(caches.open(NAME).then(async c => { const have = new Set((await c.keys()).map(r => r.url)); for (const f of [...FILES, 'firebase-config.js']) if (!have.has(new URL(f, self.registration.scope).href)) await c.add(fresh(f)).catch(() => { }); })); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith('/version.js') && u.search) return;                    // the check for a new version always goes to the server
  if (u.pathname.endsWith('/firebase-config.js')) { e.respondWith(fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(NAME).then(x => x.put('firebase-config.js', c)); } return r; }).catch(() => caches.match('firebase-config.js', { cacheName: NAME }))); return; }
  e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' && /(\/|index\.html)$/.test(u.pathname) ? 'index.html' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
});
