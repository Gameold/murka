// ============================================
// sw.js — Service Worker для PWA
// ВЕРСИЯ 2.1
// + precache без несуществующих иконок
// + каждый файл отдельно — 404 не рвёт установку
// + cache-first для статики, network-first для API
// ============================================

const APP_VERSION = '2.0.2';
const CACHE_NAME = `murka-v${APP_VERSION}`;
const OFFLINE_CACHE_NAME = `murka-offline-v${APP_VERSION}`;

const isApiRequest = (url) => url.includes('/firebase') || url.includes('firebasedatabase.app');
const isStaticAsset = (url) => /\.(css|js|png|jpg|jpeg|gif|webp|svg|woff2?)$/i.test(url);
const isHtmlRequest = (url) => url.endsWith('/') || url.endsWith('.html') || url === '/index.html';

// ✅ Только реально существующие файлы
const PRECACHE_URLS = [
    './',
    './index.html',
    './manifest.json',
    './css/core/variables.css',
    './css/core/reset.css',
    './css/core/typography.css',
    './css/core/animations.css',
    './css/core/layout.css',
    './css/components/header.css',
    './css/components/pet.css',
    './css/components/tasks.css',
    './css/components/shop.css',
    './css/components/room.css',
    './css/components/modals.css',
    './css/components/tabs.css',
    './css/components/buttons.css',
    './css/components/progress.css',
    './css/components/notifications.css',
    './js/02-core/Store.js',
    './js/02-core/EventBus.js',
    './js/02-core/State.js',
    './js/10-init/main.js'
];

// ========== УСТАНОВКА ==========

self.addEventListener('install', (event) => {
    console.log(`[SW] Установка версии ${APP_VERSION}...`);
    event.waitUntil(
        (async () => {
            self.skipWaiting();
            const cache = await caches.open(CACHE_NAME);

            // ✅ Каждый файл отдельно — один 404 не рвёт установку
            let ok = 0, fail = 0;
            await Promise.all(PRECACHE_URLS.map(async (url) => {
                try {
                    await cache.add(url);
                    ok++;
                } catch (e) {
                    console.warn(`[SW] Не удалось закэшировать: ${url}`);
                    fail++;
                }
            }));
            console.log(`[SW] Кэш: ${ok} ок, ${fail} ошибок`);
        })()
    );
});

// ========== АКТИВАЦИЯ ==========

self.addEventListener('activate', (event) => {
    console.log(`[SW] Активация версии ${APP_VERSION}...`);
    event.waitUntil(
        (async () => {
            const cacheNames = await caches.keys();
            const oldCaches = cacheNames.filter(name => {
                return name !== CACHE_NAME &&
                       name !== OFFLINE_CACHE_NAME &&
                       !name.startsWith(`murka-v${APP_VERSION}`);
            });

            await Promise.all(oldCaches.map(name => {
                console.log(`[SW] Удаление старого кэша: ${name}`);
                return caches.delete(name);
            }));

            await self.clients.claim();

            const clients = await self.clients.matchAll();
            clients.forEach(client => {
                client.postMessage({
                    type: 'SW_ACTIVATED',
                    version: APP_VERSION,
                    timestamp: Date.now()
                });
            });

            console.log(`[SW] Активирован, контроль над ${clients.length} клиентами`);
        })()
    );
});

// ========== СООБЩЕНИЯ ==========

self.addEventListener('message', (event) => {
    const data = event.data;

    switch (data?.type) {
        case 'SKIP_WAITING':
            self.skipWaiting();
            break;
        case 'GET_VERSION':
            event.source.postMessage({
                type: 'VERSION_INFO',
                version: APP_VERSION,
                cacheName: CACHE_NAME
            });
            break;
        case 'CLEAR_CACHE':
            (async () => {
                await caches.delete(CACHE_NAME);
                await caches.delete(OFFLINE_CACHE_NAME);
                event.source.postMessage({ type: 'CACHE_CLEARED' });
            })();
            break;
    }
});

// ========== СТРАТЕГИИ ==========

async function cacheFirstWithRefresh(request) {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);

    const fetchPromise = fetch(request.clone()).then(async (response) => {
        if (response && response.status === 200) {
            await cache.put(request, response.clone());
        }
        return response;
    }).catch(() => null);

    if (cachedResponse) {
        fetchPromise.catch(() => {});
        return cachedResponse;
    }
    return fetchPromise;
}

async function networkFirstWithCache(request) {
    try {
        const response = await fetch(request.clone());
        if (response && response.status === 200) {
            const cache = await caches.open(OFFLINE_CACHE_NAME);
            await cache.put(request, response.clone());
            return response;
        }
        throw new Error('Network response not ok');
    } catch (error) {
        console.log(`[SW] Сеть недоступна, берём из кэша: ${request.url}`);
        const cache = await caches.open(OFFLINE_CACHE_NAME);
        const cachedResponse = await cache.match(request);
        if (cachedResponse) return cachedResponse;
        throw error;
    }
}

async function staleWhileRevalidate(request) {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);

    const fetchPromise = fetch(request.clone()).then(async (response) => {
        if (response && response.status === 200) {
            await cache.put(request, response.clone());
        }
        return response;
    }).catch(() => null);

    return cachedResponse || fetchPromise;
}

// ========== ПЕРЕХВАТ ==========

self.addEventListener('fetch', (event) => {
    const url = event.request.url;
    const request = event.request;

    if (request.method !== 'GET') return;

    if (isApiRequest(url)) {
        event.respondWith(networkFirstWithCache(request));
        return;
    }

    if (isStaticAsset(url)) {
        event.respondWith(cacheFirstWithRefresh(request));
        return;
    }

    if (isHtmlRequest(url)) {
        event.respondWith(networkFirstWithCache(request));
        return;
    }

    event.respondWith(staleWhileRevalidate(request));
});

// ========== PUSH ==========

self.addEventListener('push', (event) => {
    let data = {};
    if (event.data) {
        try { data = event.data.json(); }
        catch (e) { data = { title: 'Мурка', body: event.data.text() }; }
    }

    const options = {
        body: data.body || 'Пора позаботиться о питомце!',
        icon: data.icon || '../static/images/ui/icons/icon-192.png',
        badge: '../static/images/ui/icons/badge.png',
        vibrate: [200, 100, 200],
        data: { url: data.url || './', timestamp: Date.now() },
        actions: [
            { action: 'open', title: 'Открыть' },
            { action: 'dismiss', title: 'Позже' }
        ]
    };

    event.waitUntil(
        self.registration.showNotification(data.title || '🐱 Мурка', options)
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    if (event.action === 'dismiss') return;

    const urlToOpen = event.notification.data?.url || './';

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                for (const client of clientList) {
                    if (client.url === urlToOpen && 'focus' in client) {
                        return client.focus();
                    }
                }
                if (self.clients.openWindow) {
                    return self.clients.openWindow(urlToOpen);
                }
            })
    );
});