/* MY MONEY – chạy khi mất mạng. Chỉ quản lý bộ đệm tệp, KHÔNG đụng dữ liệu thu chi trong IndexedDB. */
importScripts('js/00-phien-ban.js');
const TIEN_TO = 'mymoney-tep-';
const BO_DEM = TIEN_TO + self.MM_PHIEN_BAN;
const TEP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'lib/chart.umd.min.js', 'lib/write-excel-file.min.js', 'js/00-phien-ban.js', 'js/00b-giao-dien.js', 'js/01-core.js', 'js/02-storage.js', 'js/03-nghiep-vu.js', 'js/03b-nhac-viec.js', 'js/03c-ngan-sach.js', 'js/03d-bao-cao.js', 'js/03e-du-bao.js', 'js/03f-thoi-quen.js', 'js/04-ui.js', 'js/05-bieu-tuong.js', 'js/06-bieu-do.js', 'js/09-tong-quan.js',
  'js/10-hom-nay.js', 'js/11-giao-dich.js', 'js/12-lich-su.js', 'js/12b-lich.js', 'js/13-cai-dat.js', 'js/14-nhac-viec.js', 'js/15-bao-cao.js', 'js/16-xuat.js', 'js/17-nut-nhanh.js', 'js/18-doi-chieu.js', 'js/19-lich-nhac.js', 'js/99-app.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(BO_DEM).then((c) => c.addAll(TEP.map((t) => new Request(t, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ds) => Promise.all(ds.filter((k) => k.startsWith(TIEN_TO) && k !== BO_DEM).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'dungBanMoi') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(BO_DEM).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request)));
});
