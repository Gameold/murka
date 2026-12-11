// ============================================
// js/10-init/loadAssets.js
// ПРЕДЗАГРУЗКА АССЕТОВ (С КРАСИВЫМ ЭКРАНОМ)
// ============================================

import { assetLoader } from '../02-core/AssetLoader.js';
import { eventBus } from '../02-core/EventBus.js';

let loadingScreen = null;

export async function preloadAssets(onProgress) {
    // Если картинок нет — пропускаем
    if (onProgress) onProgress(1);
    eventBus.emit('assets:loaded');
    return;
}
    
    // Анимация "Мурка загружается"
    startLoadingAnimation();
    
    await assetLoader.preloadGameAssets((progress) => {
        updateLoadingProgress(progress);
        if (onProgress) onProgress(progress);
    });
    
    // Небольшая задержка, чтобы пользователь увидел 100%
    await delay(500);
    
    hideLoadingScreen();
    eventBus.emit('assets:loaded');
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function showLoadingScreen() {
    if (document.getElementById('loadingScreen')) return;
    
    loadingScreen = document.createElement('div');
    loadingScreen.id = 'loadingScreen';
    loadingScreen.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(145deg, #fff5e8, #fce8f0);
        z-index: 100000;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        transition: opacity 0.5s;
    `;
    
    loadingScreen.innerHTML = `
        <div class="loading-container" style="text-align: center;">
            <div class="loading-cat" style="font-size: 80px; margin-bottom: 20px; animation: bounce 0.6s ease infinite;">🐱</div>
            <div class="loading-title" style="font-size: 24px; font-weight: 800; color: #e890b0; margin-bottom: 8px;">Мурка</div>
            <div class="loading-subtitle" style="font-size: 12px; color: #b87492; margin-bottom: 30px;">Тамагочи с заданиями</div>
            <div class="loading-bar-container" style="width: 250px; height: 6px; background: rgba(232,144,176,0.2); border-radius: 10px; overflow: hidden; margin: 0 auto;">
                <div id="loadingProgressFill" style="width: 0%; height: 100%; background: linear-gradient(90deg, #e890b0, #d47a9e); border-radius: 10px; transition: width 0.3s ease;"></div>
            </div>
            <div id="loadingPercent" style="margin-top: 12px; font-size: 14px; font-weight: 600; color: #d47a9e;">0%</div>
            <div id="loadingMessage" style="margin-top: 20px; font-size: 11px; color: #b87492; animation: pulse 1.5s ease infinite;">Загружаем Мурку... 🐾</div>
        </div>
    `;
    
    document.body.appendChild(loadingScreen);
    
    // Добавляем анимации, если ещё нет
    addLoadingAnimations();
}

function addLoadingAnimations() {
    if (document.getElementById('loadingAnimations')) return;
    
    const style = document.createElement('style');
    style.id = 'loadingAnimations';
    style.textContent = `
        @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
        }
        @keyframes pulse {
            0%, 100% { opacity: 0.6; }
            50% { opacity: 1; }
        }
    `;
    document.head.appendChild(style);
}

function startLoadingAnimation() {
    const messages = [
        'Загружаем Мурку... 🐾',
        'Достаём молоко... 🥛',
        'Кормим котика... 🍗',
        'Гладим Мурку... ✋',
        'Проверяем задания... 📋',
        'Открываем магазин... 🛍️',
        'Скоро будем готовы! ⭐',
        'Мурка уже спешит к тебе! 🐱'
    ];
    
    let messageIndex = 0;
    const messageEl = document.getElementById('loadingMessage');
    
    if (messageEl) {
        setInterval(() => {
            if (!messageEl.isConnected) return;
            messageIndex = (messageIndex + 1) % messages.length;
            messageEl.textContent = messages[messageIndex];
        }, 800);
    }
}

function updateLoadingProgress(progress) {
    const fill = document.getElementById('loadingProgressFill');
    const percentEl = document.getElementById('loadingPercent');
    const percent = Math.round(progress * 100);
    
    if (fill) fill.style.width = `${percent}%`;
    if (percentEl) percentEl.textContent = `${percent}%`;
}

function hideLoadingScreen() {
    if (!loadingScreen) return;
    
    // Финальная анимация
    const fill = document.getElementById('loadingProgressFill');
    if (fill) fill.style.width = '100%';
    
    setTimeout(() => {
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            if (loadingScreen && loadingScreen.parentNode) {
                loadingScreen.remove();
                loadingScreen = null;
            }
        }, 500);
    }, 300);
}