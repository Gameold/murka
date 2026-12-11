// ============================================
// js/05-ui/modals/ProfileModals.js
// ВЕРСИЯ 2.0
// + блок «Оформление»: темы, фоны, цвет, прозрачность
// + превью фона
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import {
    getAvailableBackgrounds,
    getAvailableBgColors,
    getCurrentBg,
    setBg,
    setBgColor,
    setBgOpacity
} from '../../04-services/themeService.js';

let store = null;
let achievementService = null;
let backupService = null;

export function initProfileModals(storeInstance, achievementServiceInstance, backupServiceInstance) {
    store = storeInstance;
    achievementService = achievementServiceInstance;
    backupService = backupServiceInstance;
    attachEvents();
}

function attachEvents() {
    eventBus.on('profile:openTitles', () => showTitlesModal());
    eventBus.on('profile:openThemes', () => showThemesModal());
    eventBus.on('profile:openSettings', () => showSettingsModal());
    eventBus.on('profile:openBackup', () => showBackupModal());
}

// ========== ОФОРМЛЕНИЕ (темы + фоны + цвет + прозрачность) ==========

function showThemesModal() {
    const old = document.getElementById('profileSubModal');
    if (old) old.remove();

    const themes = [
        { id: 'light', name: '☀️ Светлая', bg: 'linear-gradient(135deg, #fff5e8, #ffffff)', color: '#4a2a3b' },
        { id: 'dark', name: '🌌 Тёмная', bg: 'linear-gradient(135deg, #1a1735, #2a2450)', color: '#e8e6f5' },
        { id: 'sky', name: '☁️ Небесная', bg: 'linear-gradient(135deg, #ffffff, #b8e4ff)', color: '#1a3a5c' },
        { id: 'cozy', name: '🕯️ Уютная', bg: 'linear-gradient(135deg, #fdf6e3, #fef0d8)', color: '#5c4a3a' },
        { id: 'emerald', name: '💚 Изумрудная', bg: 'linear-gradient(135deg, #10403a, #22c08a)', color: '#e8fff6' }
    ];
    const current = localStorage.getItem('murka_theme') || 'light';

    const backgrounds = getAvailableBackgrounds();
    const colors = getAvailableBgColors();
    const currentBg = getCurrentBg();

    const modal = document.createElement('div');
    modal.id = 'profileSubModal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.85); z-index: 30000;
        display: flex; align-items: center; justify-content: center;
    `;

    modal.innerHTML = `
        <div style="background: var(--bg-card); border-radius: 32px; padding: 20px; max-width: 420px; width: 92%; max-height: 88vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <h3 style="font-size: 18px; font-weight: 800; color: var(--text-primary);">🎨 Оформление</h3>
                <button class="profile-sub-close" style="background: rgba(0,0,0,0.05); border: none; width: 32px; height: 32px; border-radius: 40px; font-size: 18px; cursor: pointer;">✕</button>
            </div>

            <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 8px;">🎨 Тема</div>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 16px;">
                ${themes.map(t => `
                    <button class="theme-choice" data-theme="${t.id}" style="
                        background: ${t.bg};
                        color: ${t.color};
                        border: 2px solid ${current === t.id ? 'var(--color-accent)' : 'transparent'};
                        padding: 10px 6px;
                        border-radius: 12px;
                        font-weight: 700;
                        font-size: 11px;
                        cursor: pointer;
                        min-height: 50px;
                    ">${t.name}</button>
                `).join('')}
            </div>

            <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 8px;">👁️ Превью фона</div>
            <div id="bg-preview" style="
                width: 100%; height: 80px; border-radius: 16px;
                border: 1px solid var(--border-color);
                margin-bottom: 16px;
                position: relative;
                overflow: hidden;
                background: var(--bg-card);
            "></div>

            <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 8px;">🖼️ Фон</div>
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 16px;">
                ${backgrounds.map(b => `
                    <button class="bg-choice" data-bg="${b.id}" style="
                        background: ${currentBg.bg === b.id ? 'var(--color-primary)' : 'var(--bg-card)'};
                        color: ${currentBg.bg === b.id ? 'white' : 'var(--text-primary)'};
                        border: 1px solid var(--border-color);
                        padding: 10px 6px;
                        border-radius: 12px;
                        font-size: 11px;
                        font-weight: 600;
                        cursor: pointer;
                    ">${b.icon}<br>${b.name}</button>
                `).join('')}
            </div>

            <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 8px;">🎨 Цвет фона</div>
            <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 16px; justify-items: center;">
                ${colors.map(c => `
                    <button class="bg-color-choice" data-color="${c.id}" style="
                        background: ${c.value};
                        border: 3px solid ${currentBg.color === c.id ? 'var(--color-accent)' : 'transparent'};
                        width: 40px;
                        height: 40px;
                        min-width: 40px;
                        border-radius: 50%;
                        cursor: pointer;
                        padding: 0;
                        flex-shrink: 0;
                    " title="${c.name}"></button>
                `).join('')}
            </div>
            <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 8px;">🌫️ Прозрачность: <span id="opacity-value">${currentBg.opacity}%</span></div>
            <input type="range" id="bg-opacity-slider" min="5" max="8" value="${currentBg.opacity}" style="width: 100%; margin-bottom: 16px;">

            <button class="profile-sub-close-btn" style="width: 100%; background: var(--color-primary); color: white; border: none; padding: 12px; border-radius: 40px; font-weight: 700; cursor: pointer;">Готово</button>
        </div>
    `;

    document.body.appendChild(modal);

    const close = () => modal.remove();
    modal.querySelector('.profile-sub-close').onclick = close;
    modal.querySelector('.profile-sub-close-btn').onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };

    // Обработчики
    modal.querySelectorAll('.theme-choice').forEach(btn => {
        btn.onclick = () => {
            eventBus.emit('theme:change', btn.dataset.theme);
            showThemesModal();
        };
    });

    modal.querySelectorAll('.bg-choice').forEach(btn => {
        btn.onclick = () => {
            setBg(btn.dataset.bg);
            showThemesModal();
        };
    });

    modal.querySelectorAll('.bg-color-choice').forEach(btn => {
        btn.onclick = () => {
            setBgColor(btn.dataset.color);
            showThemesModal();
        };
    });

    const slider = modal.querySelector('#bg-opacity-slider');
    const opacityValue = modal.querySelector('#opacity-value');
    slider.oninput = () => {
        opacityValue.textContent = slider.value + '%';
        setBgOpacity(parseInt(slider.value));
    };

    // Превью
    renderBgPreview();
}

function renderBgPreview() {
    const preview = document.getElementById('bg-preview');
    if (!preview) return;

    const bg = getCurrentBg();
    const styleEl = document.getElementById('dynamic-bg-style');

    if (styleEl && bg.bg !== 'none') {
        const match = styleEl.textContent.match(/background-image:\s*(url\([^)]+\))/);
        if (match) {
            preview.style.backgroundImage = match[1];
            preview.style.backgroundSize = '60px 60px';
            preview.style.backgroundRepeat = 'repeat';
            preview.style.opacity = bg.opacity / 100;
            return;
        }
    }

    preview.style.backgroundImage = 'none';
    preview.style.opacity = 1;
    preview.style.background = 'var(--bg-card)';
}

// ========== ОСТАЛЬНЫЕ МОДАЛКИ (титулы, настройки, бэкап) ==========

function showTitlesModal() {
    const titles = store.get('unlockedTitles') || [];
    const activeTitle = store.get('playerTitle') || null;
    const modal = createBaseModal('🎖️ Мои титулы');

    if (titles.length === 0) {
        modal.body.innerHTML = '<div style="text-align: center; padding: 30px; color: var(--text-secondary);">Пока нет титулов. Получай достижения!</div>';
    } else {
        modal.body.innerHTML = `
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                <button class="title-btn ${!activeTitle ? 'active' : ''}" data-title="">❌ Без титула</button>
                ${titles.map(t => `<button class="title-btn ${activeTitle === t ? 'active' : ''}" data-title="${t}">🎖️ ${t}</button>`).join('')}
            </div>
        `;
        modal.body.querySelectorAll('.title-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const title = btn.dataset.title || null;
                store.set('playerTitle', title);
                eventBus.emit('notification:show', title ? `🎖️ Титул: ${title}` : '🎖️ Титул снят');
                if (window.__storage__) window.__storage__._saveNow();
                const el = document.getElementById('profileTitle');
                if (el) el.textContent = title ? `🎖️ ${title}` : '';
                showTitlesModal();
            });
        });
    }
    addTitleStyles();
    modal.open();
}

function showSettingsModal() {
    const isParentMode = store.get('parentModeActive');
    const modal = createBaseModal('⚙️ Настройки родителя');
    modal.body.innerHTML = `
        <div class="settings-section">
            <div class="settings-title">🔐 Код родителя</div>
            <input type="password" id="pmCurrentCode" placeholder="Текущий код" maxlength="6" inputmode="numeric" class="settings-input">
            <input type="password" id="pmNewCode" placeholder="Новый код" maxlength="6" inputmode="numeric" class="settings-input">
            <input type="password" id="pmConfirmCode" placeholder="Подтвердите" maxlength="6" inputmode="numeric" class="settings-input">
            <button id="pmChangeCodeBtn" class="settings-btn">🔒 Сменить код</button>
        </div>
        <div class="settings-divider"></div>
        <div class="settings-section">
            <div class="settings-title">🔐 Режим родителя</div>
            ${isParentMode
                ? '<div class="parent-active-badge">🔐 Режим активен</div><button id="pmExitParentBtn" class="settings-btn reset">🚪 Выйти из режима</button>'
                : '<button id="pmEnterParentBtn" class="settings-btn">🔐 Войти в режим родителя</button>'}
        </div>
        <div class="settings-divider"></div>
        <div class="settings-section">
            <div class="settings-title">🔔 Уведомления</div>
            <div class="toggle-switch">
                <span class="toggle-label">🔔 Уведомления о голоде</span>
                <input type="checkbox" id="pmNotifToggle" class="toggle-checkbox" ${store.get('notificationsEnabled') ? 'checked' : ''}>
            </div>
        </div>
        <div class="settings-divider"></div>
        <div class="settings-section">
            <div class="settings-title">🐛 Отладка</div>
            <div class="toggle-switch">
                <span class="toggle-label">📋 Показывать логи загрузки</span>
                <input type="checkbox" id="pmLoadingLogsToggle" class="toggle-checkbox" ${localStorage.getItem('murka_show_loading_logs') === 'true' ? 'checked' : ''}>
            </div>
        </div>
        <div class="settings-divider"></div>
        <div class="settings-section">
            <div class="settings-title">🔒 Киоск-режим</div>
            <div class="toggle-switch">
                <span class="toggle-label">📱 Режим киоска</span>
                <input type="checkbox" id="pmKioskToggle" class="toggle-checkbox" ${localStorage.getItem('murka_kiosk_mode') === 'true' ? 'checked' : ''}>
            </div>
        </div>
        <div class="settings-divider"></div>
        <div class="settings-section">
            <div class="settings-title">📊 Анонимная статистика</div>
            <div class="toggle-switch">
                <span class="toggle-label">🔍 Помочь улучшить игру</span>
                <input type="checkbox" id="pmTelemetryToggle" class="toggle-checkbox" ${localStorage.getItem('murka_telemetry_consent') === 'true' ? 'checked' : ''}>
            </div>
        </div>
    `;

    modal.body.querySelector('#pmChangeCodeBtn')?.addEventListener('click', () => {
        const cur = document.getElementById('pmCurrentCode').value;
        const nw = document.getElementById('pmNewCode').value;
        const cf = document.getElementById('pmConfirmCode').value;
        if (cur !== store.get('parentCode')) { eventBus.emit('notification:show', '❌ Неверный код!'); return; }
        if (nw.length < 4 || nw.length > 6 || !/^\d+$/.test(nw)) { eventBus.emit('notification:show', '❌ 4-6 цифр!'); return; }
        if (nw !== cf) { eventBus.emit('notification:show', '❌ Не совпадают!'); return; }
        store.set('parentCode', nw);
        eventBus.emit('notification:show', '✅ Код изменён!');
        modal.close();
    });

    modal.body.querySelector('#pmEnterParentBtn')?.addEventListener('click', () => { modal.close(); eventBus.emit('parent:enter'); });
    modal.body.querySelector('#pmExitParentBtn')?.addEventListener('click', () => { modal.close(); eventBus.emit('parent:exit'); });
    modal.body.querySelector('#pmNotifToggle')?.addEventListener('change', (e) => {
        store.set('notificationsEnabled', e.target.checked);
        if (e.target.checked && Notification.permission === 'default') Notification.requestPermission();
    });
    modal.body.querySelector('#pmLoadingLogsToggle')?.addEventListener('change', (e) => {
        localStorage.setItem('murka_show_loading_logs', e.target.checked ? 'true' : 'false');
    });
    modal.body.querySelector('#pmKioskToggle')?.addEventListener('change', () => eventBus.emit('kiosk:toggle'));
    modal.body.querySelector('#pmTelemetryToggle')?.addEventListener('change', (e) => {
        localStorage.setItem('murka_telemetry_consent', e.target.checked ? 'true' : 'false');
        if (window.telemetryService) window.telemetryService.setConsent(e.target.checked);
    });

    addSettingsStyles();
    modal.open();
}

function showBackupModal() {
    const modal = createBaseModal('💾 Резервная копия');
    modal.body.innerHTML = `
        <button id="pmExportBtn" class="settings-btn">📁 Экспорт игры</button>
        <button id="pmImportBtn" class="settings-btn">📂 Импорт игры</button>
        <input type="file" id="pmImportFile" style="display: none;" accept=".json">
    `;
    modal.body.querySelector('#pmExportBtn')?.addEventListener('click', () => {
        if (backupService) backupService.exportGame ? backupService.exportGame() : eventBus.emit('notification:show', 'Экспорт недоступен');
    });
    modal.body.querySelector('#pmImportBtn')?.addEventListener('click', () => document.getElementById('pmImportFile')?.click());
    modal.body.querySelector('#pmImportFile')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file && backupService) {
            try {
                await backupService.importBackup(file);
                eventBus.emit('notification:show', '✅ Импорт успешен, перезагрузка...');
                setTimeout(() => location.reload(), 1000);
            } catch (err) { eventBus.emit('notification:show', '❌ Ошибка: ' + err.message); }
        }
    });
    modal.open();
}

function createBaseModal(title) {
    const old = document.getElementById('profileSubModal');
    if (old) old.remove();
    const modal = document.createElement('div');
    modal.id = 'profileSubModal';
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.85); z-index: 30000; display: flex; align-items: center; justify-content: center;';
    modal.innerHTML = `
        <div style="background: var(--bg-card); border-radius: 32px; padding: 20px; max-width: 400px; width: 92%; max-height: 85vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <h3 style="font-size: 18px; font-weight: 800; color: var(--text-primary);">${title}</h3>
                <button class="profile-sub-close" style="background: rgba(0,0,0,0.05); border: none; width: 32px; height: 32px; border-radius: 40px; font-size: 18px; cursor: pointer; color: var(--text-secondary);">✕</button>
            </div>
            <div id="profileSubBody"></div>
        </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('.profile-sub-close').onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };
    return { body: modal.querySelector('#profileSubBody'), open: () => {}, close };
}

function addTitleStyles() {
    if (document.getElementById('pmTitleStyles')) return;
    const style = document.createElement('style');
    style.id = 'pmTitleStyles';
    style.textContent = `
        .title-btn { background: var(--bg-card); border: 2px solid var(--border-color); padding: 8px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; color: var(--text-primary); cursor: pointer; transition: all 0.2s; }
        .title-btn.active { background: var(--color-primary, #e890b0); color: white; border-color: var(--color-primary, #e890b0); }
    `;
    document.head.appendChild(style);
}

function addSettingsStyles() {
    if (document.getElementById('pmSettingsStyles')) return;
    const style = document.createElement('style');
    style.id = 'pmSettingsStyles';
    style.textContent = `
        .settings-section { margin-bottom: 12px; }
        .settings-title { font-size: 14px; font-weight: 700; color: var(--color-primary); margin-bottom: 8px; }
        .settings-input { width: 100%; padding: 10px 14px; margin-bottom: 8px; border: 1px solid var(--border-color); border-radius: 20px; font-size: 13px; background: var(--bg-card); color: var(--text-primary); }
        .settings-btn { background: var(--color-primary); color: white; border: none; padding: 10px 20px; border-radius: 30px; font-weight: 600; font-size: 13px; cursor: pointer; width: 100%; margin-bottom: 8px; }
        .settings-btn.reset { background: var(--color-danger, #ff6b6b); }
        .settings-divider { height: 1px; background: var(--border-color); margin: 16px 0; }
        .parent-active-badge { background: #ffd700; color: #8b5a2e; padding: 10px; border-radius: 30px; text-align: center; font-weight: 700; font-size: 13px; margin-bottom: 8px; }
        .toggle-switch { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; }
        .toggle-label { font-size: 13px; font-weight: 500; color: var(--text-primary); }
        .toggle-checkbox { width: 44px; height: 22px; appearance: none; background: #ddd; border-radius: 22px; position: relative; cursor: pointer; transition: all 0.2s; }
        .toggle-checkbox:checked { background: var(--color-primary); }
        .toggle-checkbox::before { content: ''; position: absolute; width: 18px; height: 18px; border-radius: 50%; background: white; top: 2px; left: 4px; transition: all 0.2s; }
        .toggle-checkbox:checked::before { left: 22px; }
    `;
    document.head.appendChild(style);
}