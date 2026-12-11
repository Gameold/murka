// ============================================
// js/10-init/LoadingScreen.js
// ЭКРАН ЗАГРУЗКИ — ВЕРСИЯ 3.0
// + цвета из темы (CSS-переменные)
// + логи скрыты, включаются в настройках родителя
// + кнопка «Повторить» при ошибке Firebase
// + fallback на локальную игру
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let element = null;
let progressBar = null;
let progressText = null;
let logsContainer = null;
let currentProgress = 0;
let targetProgress = 0;
let progressAnimationId = null;
let hideTimer = null;

const LOGS_KEY = 'murka_show_loading_logs';

export function showLoadingScreen() {
    // Отменяем отложенное удаление
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }

    // Удаляем старый
    const existing = document.getElementById('loadingScreen');
    if (existing) existing.remove();
    element = null;

    // Сохраняем прогресс
    const savedProgress = currentProgress;
    const savedTarget = targetProgress;

    element = document.createElement('div');
    element.id = 'loadingScreen';
    element.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 200000;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: var(--bg-gradient, linear-gradient(145deg, #fff5e8, #fce8f0));
        font-family: var(--font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif);
        color: var(--text-primary, #4a2a3b);
        transition: opacity 0.4s ease, background 0.3s ease;
    `;

    element.innerHTML = `
        <div style="text-align: center; margin-bottom: 24px;">
            <div style="font-size: 80px; margin-bottom: 20px; animation: loadingBounce 0.6s ease infinite;">🐱</div>
            <div style="font-size: 26px; font-weight: 800; color: var(--color-primary, #e890b0); margin-bottom: 6px;">Мурка</div>
            <div style="font-size: 12px; color: var(--text-secondary, #b87492); margin-bottom: 30px;">Тамагочи с заданиями</div>

            <div style="width: 260px; height: 8px; background: rgba(0,0,0,0.1); border-radius: 10px; overflow: hidden; margin: 0 auto;">
                <div class="loading-progress" style="width: ${savedProgress}%; height: 100%; background: linear-gradient(90deg, var(--color-primary, #e890b0), var(--color-primary-dark, #d47a9e)); border-radius: 10px; transition: width 0.15s linear;"></div>
            </div>
            <div class="loading-text" style="margin-top: 12px; font-size: 13px; color: var(--text-secondary, #b87492); font-weight: 600;">${Math.floor(savedProgress)}%</div>
        </div>

        <div id="loadingLogs" style="
            position: absolute;
            bottom: 20px;
            left: 20px;
            right: 20px;
            max-height: 35vh;
            overflow-y: auto;
            background: rgba(0,0,0,0.06);
            border-radius: 16px;
            padding: 10px 15px;
            font-family: monospace;
            font-size: 11px;
            color: var(--text-secondary, #b87492);
            display: none;
            flex-direction: column;
            gap: 4px;
        "></div>

        <div id="loadingError" style="
            display: none;
            flex-direction: column;
            align-items: center;
            gap: 12px;
            margin-top: 24px;
            max-width: 320px;
            text-align: center;
        ">
            <div id="loadingErrorText" style="font-size: 13px; color: var(--color-danger, #ff6b6b); font-weight: 600;"></div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
                <button id="loadingRetryBtn" style="
                    padding: 12px 24px;
                    background: var(--color-primary, #e890b0);
                    color: white;
                    border: none;
                    border-radius: 40px;
                    font-weight: 700;
                    font-size: 14px;
                    cursor: pointer;
                    box-shadow: 0 4px 14px rgba(0,0,0,0.15);
                ">🔄 Повторить</button>
                <button id="loadingOfflineBtn" style="
                    padding: 12px 24px;
                    background: transparent;
                    color: var(--text-secondary, #b87492);
                    border: 2px solid var(--border-color, #f0d8e4);
                    border-radius: 40px;
                    font-weight: 600;
                    font-size: 14px;
                    cursor: pointer;
                ">📴 Играть офлайн</button>
            </div>
        </div>
    `;

    document.body.appendChild(element);

    // Стили анимации
    if (!document.getElementById('loadingAnimationStyle')) {
        const style = document.createElement('style');
        style.id = 'loadingAnimationStyle';
        style.textContent = `
            @keyframes loadingBounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-10px); }
            }
        `;
        document.head.appendChild(style);
    }

    progressBar = element.querySelector('.loading-progress');
    progressText = element.querySelector('.loading-text');
    logsContainer = element.querySelector('#loadingLogs');

    // ✅ Логи — только если включены в настройках
    if (localStorage.getItem(LOGS_KEY) === 'true') {
        logsContainer.style.display = 'flex';
    }

    // ✅ Кнопки
    element.querySelector('#loadingRetryBtn').onclick = () => {
        hideError();
        eventBus.emit('loading:retry');
    };
    element.querySelector('#loadingOfflineBtn').onclick = () => {
        hideError();
        eventBus.emit('loading:offline');
    };

    // Восстанавливаем прогресс
    currentProgress = savedProgress;
    targetProgress = savedTarget;
    startProgressAnimation();
}

function startProgressAnimation() {
    if (progressAnimationId) cancelAnimationFrame(progressAnimationId);

    function animate() {
        if (Math.abs(currentProgress - targetProgress) > 0.5) {
            currentProgress += (targetProgress - currentProgress) * 0.2;
        } else {
            currentProgress = targetProgress;
        }

        if (progressBar) progressBar.style.width = `${Math.floor(currentProgress)}%`;
        if (progressText) progressText.textContent = `${Math.floor(currentProgress)}%`;

        progressAnimationId = requestAnimationFrame(animate);
    }

    animate();
}

export function addLoadingLog(message, type = 'info') {
    if (!logsContainer) return;

    // ✅ Пишем в лог только если включено (но консоль — всегда)
    console.log(`[Loading] ${message}`);

    if (localStorage.getItem(LOGS_KEY) !== 'true') return;

    const colors = {
        info: 'var(--text-secondary, #b87492)',
        success: 'var(--color-success, #58cc71)',
        error: 'var(--color-danger, #ff6b6b)',
        warning: 'var(--color-warning, #ffb347)'
    };

    const logEl = document.createElement('div');
    logEl.style.color = colors[type] || colors.info;
    logEl.style.fontWeight = type === 'error' ? 'bold' : 'normal';

    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    logEl.textContent = `[${time}] ${message}`;

    logsContainer.appendChild(logEl);

    while (logsContainer.children.length > 50) {
        logsContainer.removeChild(logsContainer.firstChild);
    }

    logsContainer.scrollTop = logsContainer.scrollHeight;
}

export function updateLoadingProgress(percent, message) {
    targetProgress = Math.min(100, Math.max(0, percent));
    if (message) addLoadingLog(message, 'info');
}

export function showLoadingError(message) {
    if (!element) return;
    const errorBlock = element.querySelector('#loadingError');
    const errorText = element.querySelector('#loadingErrorText');
    if (errorText) errorText.textContent = message;
    if (errorBlock) errorBlock.style.display = 'flex';
    addLoadingLog(`❌ ${message}`, 'error');
}

export function hideError() {
    if (!element) return;
    const errorBlock = element.querySelector('#loadingError');
    if (errorBlock) errorBlock.style.display = 'none';
}

export function hideLoadingScreen() {
    if (!element) return;
    if (progressAnimationId) cancelAnimationFrame(progressAnimationId);
    if (hideTimer) clearTimeout(hideTimer);

    const el = element;
    element = null;
    progressBar = null;
    progressText = null;
    logsContainer = null;

    el.style.opacity = '0';
    hideTimer = setTimeout(() => {
        if (el.parentNode) el.remove();
        hideTimer = null;
    }, 400);
}

export function finishLoading() {
    targetProgress = 100;
    addLoadingLog('✅ Запуск игры...', 'success');

    let waited = 0;
    const checkInterval = setInterval(() => {
        waited += 50;
        if (currentProgress >= 99.5 || waited > 1000 || document.hidden) {
            clearInterval(checkInterval);
            currentProgress = 100;
            setTimeout(() => hideLoadingScreen(), 300);
        }
    }, 50);
}

// ✅ API для настроек родителя
export function setLoadingLogsEnabled(enabled) {
    localStorage.setItem(LOGS_KEY, enabled ? 'true' : 'false');
    if (logsContainer) {
        logsContainer.style.display = enabled ? 'flex' : 'none';
    }
}

export function isLoadingLogsEnabled() {
    return localStorage.getItem(LOGS_KEY) === 'true';
}