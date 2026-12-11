// ============================================
// js/02-core/AssetLoader.js
// ЗАГРУЗЧИК КАРТИНОК С КЕШИРОВАНИЕМ (ИСПРАВЛЕННЫЙ)
// ============================================

import { IMAGES, FALLBACK_EMOJIS } from '../00-config/assets.js';
import { eventBus } from './EventBus.js';

class AssetLoader {
    constructor() {
        this._cache = new Map();
        this._loading = new Map();
        this._failed = new Set();
        this._totalToLoad = 0;
        this._loaded = 0;
        this._isPreloading = false;
        this._failedCount = 0;
    }

    loadImage(url, useFallback = true) {
        return new Promise((resolve, reject) => {
            if (this._cache.has(url)) {
                resolve(this._cache.get(url));
                return;
            }
            
            if (this._loading.has(url)) {
                this._loading.get(url).then(resolve, reject);
                return;
            }
            
            if (this._failed.has(url) && useFallback) {
                reject(new Error(`Image failed to load: ${url}`));
                return;
            }
            
            const img = new Image();
            const promise = new Promise((res, rej) => {
                img.onload = () => {
                    this._cache.set(url, img);
                    this._loading.delete(url);
                    this._loaded++;
                    if (this._isPreloading) {
                        eventBus.emit('loader:progress', this._loaded / this._totalToLoad);
                    }
                    res(img);
                };
                img.onerror = () => {
                    this._loading.delete(url);
                    this._failed.add(url);
                    this._failedCount++;
                    console.warn(`Failed to load image: ${url}`);
                    rej(new Error(`Failed to load: ${url}`));
                };
                img.src = url;
            });
            
            this._loading.set(url, promise);
            promise.then(resolve, reject);
        });
    }

    async loadImageWithFallback(key, category = 'pets') {
        const url = IMAGES[category]?.[key];
        if (!url) {
            console.warn(`⚠️ Нет URL для ${category}/${key}`);
            return FALLBACK_EMOJIS[key] || '🐱';
        }
        
        try {
            const img = await this.loadImage(url);
            return img;
        } catch (e) {
            console.warn(`Fallback to emoji for: ${key}`);
            if (!sessionStorage.getItem('asset_load_error_shown')) {
                sessionStorage.setItem('asset_load_error_shown', 'true');
                eventBus.emit('notification:show', '⚠️ Некоторые картинки не загрузились. Проверьте интернет.');
            }
            return FALLBACK_EMOJIS[key] || '🐱';
        }
    }

    async preloadImages(urls, onProgress = null) {
        this._isPreloading = true;
        this._totalToLoad = urls.length;
        this._loaded = 0;
        this._failedCount = 0;
        
        const promises = urls.map(async url => {
            try {
                await this.loadImage(url);
            } catch (e) {
                this._failedCount++;
                console.warn(`Preload failed: ${url}`);
            }
            if (onProgress) onProgress(this._loaded / this._totalToLoad);
        });
        
        await Promise.all(promises);
        this._isPreloading = false;
        
        if (this._failedCount > 5) {
            eventBus.emit('notification:show', `⚠️ ${this._failedCount} картинок не загрузились. Проверьте интернет.`);
        }
        
        eventBus.emit('loader:complete');
        return this._cache;
    }

    async preloadGameAssets(onProgress) {
        const allUrls = [];
        
        for (const category of Object.values(IMAGES)) {
            for (const url of Object.values(category)) {
                allUrls.push(url);
            }
        }
        
        return this.preloadImages(allUrls, onProgress);
    }

    getCached(url) {
        return this._cache.get(url) || null;
    }

    isLoaded(url) {
        return this._cache.has(url);
    }

    clearCache() {
        this._cache.clear();
        this._failed.clear();
    }

    getStats() {
        return {
            cached: this._cache.size,
            loading: this._loading.size,
            failed: this._failed.size
        };
    }
}

export const assetLoader = new AssetLoader();