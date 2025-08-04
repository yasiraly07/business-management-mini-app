// sw.js

const CACHE_NAME = 'ali-mobile-billing-cache-v1';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/styles/style.css',
  '/scripts/app.js',
  '/scripts/db.js',
  '/scripts/chart-util.js',
  '/images/dashboard.svg',
  '/images/inventory.svg',
  '/images/customers.svg',
  '/images/invoices.svg',
  '/images/expenses.svg',
  '/images/reports.svg',
  '/images/backup.svg',
  '/images/plus.svg',
  '/images/edit.svg',
  '/images/delete.svg',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(URLS_TO_CACHE);
      })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(event.request);
      }
    )
  );
});

self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});