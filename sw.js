// ============================================
// sw.js
// SERVICE WORKER ДЛЯ PWA
// ИСПРАВЛЕННАЯ ВЕРСИЯ 2.0
// + автоматическое управление кэшем
// + уведомление об обновлении
// + стратегия "сеть сначала" для API
// ============================================

// ========== КОНФИГУРАЦИЯ ==========
const APP_VERSION = '2.0.2';
const CACHE_NAME = `murka-v${APP_VERSION}`;
const OFFLINE_CACHE_NAME = `murka-offline-v${APP_VERSION}`;

// Версия для очистки старых кэшей (увеличивать при смене структуры)
const CACHE_VERSION = 3;

// Регулярные выражения для определения типа запроса
const isApiRequest = (url) => url.includes('/firebase') || url.includes('firebasedatabase.app');
const isStaticAsset = (url) => /\.(css|js|png|jpg|jpeg|gif|webp|svg|woff2?)$/i.test(url);
const isHtmlRequest = (url) => url.endsWith('/') || url.endsWith('.html') || url === '/index.html';

// Список файлов для предварительного кэширования
const PRECACHE_URLS = [
    './',
    './index.html',
    './manifest.json',
    
    // CSS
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
    
    // JS (критические для запуска)
    './js/02-core/Store.js',
    './js/02-core/EventBus.js',
    './js/02-core/State.js',
    './js/10-init/main.js',
    
    // Иконки (если есть)
    './static/images/ui/icons/icon-72.png',
    './static/images/ui/icons/icon-96.png',
    './static/images/ui/icons/icon-128.png',
    './static/images/ui/icons/icon-144.png',
    './static/images/ui/icons/icon-152.png',
    './static/images/ui/icons/icon-192.png',
    './static/images/ui/icons/icon-384.png',
    './static/images/ui/icons/icon-512.png'
];

// URL, которые всегда должны загружаться из сети (не кэшируются)
const NETWORK_ONLY_URLS = [
    '/api/',
    '/firebase',
    'firebasedatabase.app'
];

// ========== УСТАНОВКА ==========

self.addEventListener('install', (event) => {
    console.log(`[SW] Установка версии ${APP_VERSION}...`);
    
    event.waitUntil(
        (async () => {
            // Принудительно активируем новый SW сразу
            self.skipWaiting();
            
            // Открываем кэш и добавляем файлы
            const cache = await caches.open(CACHE_NAME);
            await cache.addAll(PRECACHE_URLS);
            
            console.log(`[SW] Предварительно закэшировано ${PRECACHE_URLS.length} файлов`);
        })()
    );
});

// ========== АКТИВАЦИЯ ==========

self.addEventListener('activate', (event) => {
    console.log(`[SW] Активация версии ${APP_VERSION}...`);
    
    event.waitUntil(
        (async () => {
            // Очищаем старые кэши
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
            
            // Принимаем контроль над всеми страницами
            await self.clients.claim();
            
            // Уведомляем все клиенты об активации нового SW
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

// ========== ОБРАБОТКА СООБЩЕНИЙ ОТ КЛИЕНТА ==========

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

// ========== СТРАТЕГИИ ЗАГРУЗКИ ==========

/**
 * Стратегия: Cache First (с обновлением в фоне)
 * Для статических ресурсов
 */
async function cacheFirstWithRefresh(request) {
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    
    // Фоном обновляем кэш
    const fetchPromise = fetch(request.clone()).then(async (response) => {
        if (response && response.status === 200) {
            await cache.put(request, response.clone());
        }
        return response;
    }).catch(() => null);
    
    // Если есть в кэше — возвращаем, но фоном обновляем
    if (cachedResponse) {
        fetchPromise.catch(() => {}); // игнорируем ошибки фонового обновления
        return cachedResponse;
    }
    
    // Нет в кэше — ждём сеть
    return fetchPromise;
}

/**
 * Стратегия: Network First (с фолбэком на кэш)
 * Для API и динамического контента
 */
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
        
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Для HTML-запросов возвращаем офлайн-страницу
        if (isHtmlRequest(request.url)) {
            return caches.match('./offline.html');
        }
        
        throw error;
    }
}

/**
 * Стратегия: Network Only
 * Для критических данных (авторизация, покупки)
 */
async function networkOnly(request) {
    const response = await fetch(request.clone());
    return response;
}

/**
 * Стратегия: Stale While Revalidate
 * Для изображений и некритичных ресурсов
 */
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

// ========== ПЕРЕХВАТ ЗАПРОСОВ ==========

self.addEventListener('fetch', (event) => {
    const url = event.request.url;
    const request = event.request;
    
    // Пропускаем non-GET запросы
    if (request.method !== 'GET') {
        return;
    }
    
    // Стратегия для API запросов (Firebase)
    if (isApiRequest(url)) {
        event.respondWith(networkFirstWithCache(request));
        return;
    }
    
    // Стратегия для статических ассетов (CSS, JS, изображения)
    if (isStaticAsset(url)) {
        event.respondWith(cacheFirstWithRefresh(request));
        return;
    }
    
    // Стратегия для HTML страниц
    if (isHtmlRequest(url)) {
        event.respondWith(networkFirstWithCache(request));
        return;
    }
    
    // По умолчанию — stale-while-revalidate
    event.respondWith(staleWhileRevalidate(request));
});

// ========== ОБРАБОТКА PUSH-УВЕДОМЛЕНИЙ ==========

self.addEventListener('push', (event) => {
    let data = {};
    
    if (event.data) {
        try {
            data = event.data.json();
        } catch (e) {
            data = { title: 'Мурка', body: event.data.text() };
        }
    }
    
    const options = {
        body: data.body || 'Пора позаботиться о питомце!',
        icon: data.icon || '../static/images/ui/icons/icon-192.png',
        badge: '../static/images/ui/icons/badge.png',
        vibrate: [200, 100, 200],
        data: {
            url: data.url || './',
            timestamp: Date.now()
        },
        actions: [
            { action: 'open', title: 'Открыть' },
            { action: 'dismiss', title: 'Позже' }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification(data.title || '🐱 Мурка', options)
    );
});

// ========== ОБРАБОТКА КЛИКОВ ПО УВЕДОМЛЕНИЯМ ==========

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    if (event.action === 'dismiss') {
        return;
    }
    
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

// ========== ФОНОВАЯ СИНХРОНИЗАЦИЯ (для офлайн-сохранений) ==========

self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-saves') {
        event.waitUntil(syncSaves());
    }
});

async function syncSaves() {
    console.log('[SW] Фоновая синхронизация сохранений...');
    
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const pendingSaves = await cache.match('/pending-saves');
    
    if (pendingSaves) {
        const saves = await pendingSaves.json();
        // Отправляем сохранения на сервер
        // ...
        
        await cache.delete('/pending-saves');
    }
}