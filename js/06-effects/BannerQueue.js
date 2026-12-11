// ============================================
// js/06-effects/BannerQueue.js
// ОЧЕРЕДЬ БАННЕРОВ + ГРУППИРОВКА + ИСТОРИЯ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

const queue = [];
let isShowing = false;
let batchTimer = null;
let pendingBatch = [];

const PRIORITY = {
    level: 10,
    achievement: 9,
    task: 5,
    spin: 3,
    default: 1
};

export function initBannerQueue() {
    eventBus.on('banner:show', (options) => enqueue(options));
    eventBus.on('banner:batch', (options) => enqueueBatch(options));
}

function enqueue(options) {
    // ✅ Сохраняем в историю
    saveToHistory(options);
    
    queue.push({
        ...options,
        priority: options.priority || PRIORITY.default
    });
    
    // ✅ Группировка: ждём 1 сек, копим
    if (batchTimer) clearTimeout(batchTimer);
    batchTimer = setTimeout(() => {
        processQueue();
    }, 1000);
}

function enqueueBatch(options) {
    saveToHistory(options);
    queue.push({ ...options, priority: PRIORITY.task, isBatch: true });
    
    if (batchTimer) clearTimeout(batchTimer);
    batchTimer = setTimeout(() => processQueue(), 1000);
}

function processQueue() {
    if (isShowing || queue.length === 0) return;
    
    // Сортируем по приоритету (важные первыми)
    queue.sort((a, b) => b.priority - a.priority);
    
    isShowing = true;
    
    // ✅ Группировка
    const items = queue.splice(0, queue.length);
    
    if (items.length === 1) {
        // Один баннер
        showBanner(items[0]).then(() => {
            isShowing = false;
            processQueue();
        });
    } else if (items.length === 2) {
        // Два — по одному
        showBanner(items[0])
            .then(() => showBanner(items[1]))
            .then(() => {
                isShowing = false;
                processQueue();
            });
    } else {
        // 3+ — группа
        showGroupBanner(items).then(() => {
            isShowing = false;
            processQueue();
        });
    }
}

function showBanner(options) {
    return new Promise((resolve) => {
        const { icon, title, subtitle, color, duration = 2500, priority } = options;
        
        const banner = document.createElement('div');
        banner.className = 'banner-item';
        banner.style.cssText = `
            position: fixed;
            top: ${priority >= 9 ? '20%' : '25%'};
            left: 50%;
            transform: translateX(-50%) translateY(-100px);
            background: ${color || 'linear-gradient(135deg, #ffd700, #ffaa00)'};
            color: ${color ? 'white' : '#5a3e1a'};
            padding: 16px 24px;
            border-radius: 60px;
            font-weight: bold;
            text-align: center;
            z-index: 100000;
            box-shadow: 0 8px 30px rgba(0,0,0,0.3);
            font-size: 18px;
            opacity: 0;
            transition: all 0.3s ease;
            min-width: 200px;
            max-width: 85%;
            pointer-events: none;
        `;
        banner.innerHTML = `
            ${icon ? `<div style="font-size: 40px; margin-bottom: 8px;">${icon}</div>` : ''}
            ${title ? `<div style="font-size: 16px; font-weight: 800;">${title}</div>` : ''}
            ${subtitle ? `<div style="font-size: 14px; margin-top: 4px;">${subtitle}</div>` : ''}
        `;
        document.body.appendChild(banner);
        
        requestAnimationFrame(() => {
            banner.style.opacity = '1';
            banner.style.transform = 'translateX(-50%) translateY(0)';
        });
        
        setTimeout(() => {
            banner.style.opacity = '0';
            banner.style.transform = 'translateX(-50%) translateY(-100px)';
            setTimeout(() => {
                banner.remove();
                resolve();
            }, 300);
        }, duration);
    });
}

function showGroupBanner(items) {
    return new Promise((resolve) => {
        const banner = document.createElement('div');
        banner.className = 'banner-group';
        banner.style.cssText = `
            position: fixed;
            top: 15%;
            left: 50%;
            transform: translateX(-50%) translateY(-100px);
            background: linear-gradient(135deg, #ffd700, #ffaa00);
            color: #5a3e1a;
            padding: 20px 24px;
            border-radius: 32px;
            font-weight: bold;
            text-align: center;
            z-index: 100000;
            box-shadow: 0 8px 30px rgba(0,0,0,0.3);
            font-size: 16px;
            opacity: 0;
            transition: all 0.3s ease;
            min-width: 240px;
            max-width: 85%;
            pointer-events: auto;
        `;
        
        const itemsHtml = items.slice(0, 4).map(item => `
            <div style="display: flex; align-items: center; gap: 8px; padding: 6px 0; font-size: 13px; font-weight: 600;">
                <span style="font-size: 20px;">${item.icon || '✨'}</span>
                <span>${item.title || item.subtitle || ''}</span>
            </div>
        `).join('');
        
        const moreCount = items.length - 4;
        
        banner.innerHTML = `
            <div style="font-size: 24px; margin-bottom: 8px;">🎉</div>
            <div style="font-size: 15px; font-weight: 800; margin-bottom: 12px;">${items.length} НОВЫХ СОБЫТИЙ</div>
            ${itemsHtml}
            ${moreCount > 0 ? `<div style="font-size: 12px; margin-top: 8px;">...и ещё ${moreCount}</div>` : ''}
            <button class="banner-group-btn" style="
                background: rgba(255,255,255,0.8);
                color: #5a3e1a;
                border: none;
                padding: 8px 16px;
                border-radius: 30px;
                font-weight: 700;
                font-size: 12px;
                margin-top: 12px;
                cursor: pointer;
            ">Подробнее</button>
        `;
        document.body.appendChild(banner);
        
        requestAnimationFrame(() => {
            banner.style.opacity = '1';
            banner.style.transform = 'translateX(-50%) translateY(0)';
        });
        
        // Кнопка "Подробнее" → история
        banner.querySelector('.banner-group-btn')?.addEventListener('click', () => {
            eventBus.emit('modal:open', 'notifications');
        });
        
        setTimeout(() => {
            banner.style.opacity = '0';
            banner.style.transform = 'translateX(-50%) translateY(-100px)';
            setTimeout(() => {
                banner.remove();
                resolve();
            }, 300);
        }, 4000);
    });
}

// ========== ИСТОРИЯ ==========

function saveToHistory(options) {
    const history = JSON.parse(localStorage.getItem('murka_banner_history') || '[]');
    history.unshift({
        icon: options.icon,
        title: options.title,
        subtitle: options.subtitle,
        timestamp: Date.now()
    });
    if (history.length > 50) history.pop();
    localStorage.setItem('murka_banner_history', JSON.stringify(history));
    
    eventBus.emit('banner:historyUpdated');
}

export function getBannerHistory() {
    return JSON.parse(localStorage.getItem('murka_banner_history') || '[]');
}

export function clearBannerHistory() {
    localStorage.removeItem('murka_banner_history');
    eventBus.emit('banner:historyUpdated');
}