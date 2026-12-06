// ============================================
// js/07-pwa/CacheManager.js
// УПРАВЛЕНИЕ КЭШЕМ
// ============================================

const CACHE_NAME = 'murka-v2.0.0';
const CACHE_URLS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/css/core/variables.css',
    '/css/core/reset.css',
    '/css/core/typography.css',
    '/css/core/animations.css',
    '/css/core/layout.css'
];

export async function precache() {
    if (!('caches' in window)) return;
    
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CACHE_URLS);
    console.log('Precache completed');
}

export async function clearOldCaches() {
    if (!('caches' in window)) return;
    
    const cacheNames = await caches.keys();
    const oldCaches = cacheNames.filter(name => name !== CACHE_NAME);
    
    await Promise.all(oldCaches.map(name => caches.delete(name)));
    console.log('Old caches cleared');
}

export async function getCached(url) {
    if (!('caches' in window)) return null;
    
    const cache = await caches.open(CACHE_NAME);
    return cache.match(url);
}

export async function cacheUrl(url, response) {
    if (!('caches' in window)) return;
    
    const cache = await caches.open(CACHE_NAME);
    await cache.put(url, response.clone());
}

export function getCacheSize() {
    if (!('caches' in window)) return 0;
    
    let total = 0;
    return caches.open(CACHE_NAME).then(cache => {
        return cache.keys().then(keys => {
            return Promise.all(keys.map(key => {
                return cache.match(key).then(response => {
                    return response.clone().blob().then(blob => {
                        total += blob.size;
                    });
                });
            })).then(() => total);
        });
    });
}