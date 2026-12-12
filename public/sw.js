/* Tajer Soft Service Worker (PWA, Offline Shell & Background Notifications) */
const CACHE_VERSION = 'tajer-soft-v3';
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const ORIGINAL_APP_ICON = '/icon-192.png';

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/assets/aistudio/1796994253675_8faf2eb9.jpg',
];

const NETWORK_ONLY_HOST_PATTERNS = [
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebase.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'accounts.google.com',
  'graph.facebook.com',
  'www.facebook.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== APP_SHELL_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data.type === 'SHOW_VOUCHER_NOTIFICATION' && event.data.payload) {
    const { title, options } = event.data.payload;
    event.waitUntil(
      self.registration.showNotification(title || 'تاجر سوفت — إشعار سند جديد', {
        icon: ORIGINAL_APP_ICON,
        badge: ORIGINAL_APP_ICON,
        dir: 'rtl',
        lang: 'ar',
        vibrate: [180, 90, 180],
        ...(options || {}),
      })
    );
  }
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'تاجر سوفت — سند مالي جديد';
  const body = payload.body || 'تمت إضافة سند جديد في نظام تاجر سوفت.';
  const route = payload.route || 'vouchers';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: ORIGINAL_APP_ICON,
      badge: ORIGINAL_APP_ICON,
      dir: 'rtl',
      lang: 'ar',
      renotify: true,
      vibrate: [180, 90, 180],
      tag: payload.tag || `tajer-push-${Date.now()}`,
      data: {
        route,
        url: `/?view=${route}`,
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const route = notifData.route || 'vouchers';
  const targetUrl = notifData.url || `/?view=${route}`;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ('focus' in client) {
            client.postMessage({
              type: 'OPEN_NOTIFICATION_ROUTE',
              route,
              voucherId: notifData.voucherId || null,
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});

function isFontAsset(url) {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  );
}

function shouldBypassCache(request, url) {
  if (request.method !== 'GET') return true;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.well-known/')) {
    return true;
  }
  if (NETWORK_ONLY_HOST_PATTERNS.some((host) => url.hostname.includes(host))) {
    return true;
  }
  return false;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (shouldBypassCache(request, url)) {
    return;
  }

  // Navigation requests: Network-first with cached SPA shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(async () => {
          const cachedIndex = await caches.match('/index.html');
          if (cachedIndex) return cachedIndex;
          const cachedRoot = await caches.match('/');
          return (
            cachedRoot ||
            new Response('تاجر سوفت — وضع عدم الاتصال بالإنترنت', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        })
    );
    return;
  }

  // Google Fonts: Cache-first
  if (isFontAsset(url)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const fresh = await fetch(request);
          if (fresh && (fresh.status === 200 || fresh.type === 'opaque')) {
            cache.put(request, fresh.clone());
          }
          return fresh;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Same-origin static assets: Stale-While-Revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const fresh = await networkPromise;
        if (fresh) return fresh;
        const shellFallback = await caches.match(request);
        return shellFallback || Response.error();
      })
    );
  }
});
