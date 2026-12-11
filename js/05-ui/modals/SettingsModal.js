// ============================================
// js/05-ui/modals/SettingsModal.js
// ВЕРСИЯ 2.2
// + переключатель логов загрузки (для родителя)
// + кнопка воскрешения в отдельном контейнере
// + updateParentActionButton не перезаписывает контейнер воскрешения
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { createInitialState } from '../../02-core/State.js';

let store = null;
let backupService = null;
let modalService = null;

const LOGS_KEY = 'murka_show_loading_logs';

export function initSettingsModal(storeInstance, backupServiceInstance, modalServiceInstance) {
    store = storeInstance;
    backupService = backupServiceInstance;
    modalService = modalServiceInstance;
    attachEvents();
    ensureResurrectContainer();
    updateParentActionButton();
    updateResurrectButton();
    subscribeToStore();
}

function subscribeToStore() {
    store.subscribe('catIsDead', () => updateResurrectButton());
    store.subscribe('parentModeActive', () => updateParentActionButton());
}

function ensureResurrectContainer() {
    const parentContainer = document.getElementById('parentActionContainer');
    if (!parentContainer) return;

    let resurrectContainer = document.getElementById('resurrectContainer');
    if (!resurrectContainer) {
        resurrectContainer = document.createElement('div');
        resurrectContainer.id = 'resurrectContainer';
        parentContainer.parentNode.insertBefore(resurrectContainer, parentContainer.nextSibling);
    }
}

function updateResurrectButton() {
    const container = document.getElementById('resurrectContainer');
    if (!container) return;

    const isDead = store.get('catIsDead') || false;
    container.innerHTML = '';

    if (!isDead) return;

    const resurrectBtn = document.createElement('button');
    resurrectBtn.id = 'resurrectFromSettingsBtn';
    resurrectBtn.style.cssText = `
        background: linear-gradient(135deg, #ff8800, #ff6600);
        color: white;
        border: none;
        padding: 14px 20px;
        border-radius: 60px;
        font-weight: bold;
        cursor: pointer;
        width: 100%;
        margin-top: 12px;
        margin-bottom: 12px;
        font-size: 16px;
        animation: pulse 1s ease infinite;
        box-shadow: 0 4px 15px rgba(255,68,0,0.4);
    `;
    resurrectBtn.innerHTML = '🌸 ВОСКРЕСИТЬ МУРКУ 🌸';
    resurrectBtn.onclick = () => {
        if (modalService && typeof modalService.resurrectPet === 'function') {
            modalService.resurrectPet();
            setTimeout(() => {
                updateResurrectButton();
                if (window.renderTasks) window.renderTasks();
                if (window.updatePetBars) window.updatePetBars();
                eventBus.emit('tasks:render');
            }, 100);
        } else {
            console.warn('ModalService не доступен, воскрешаем через store');
            store.set('catIsDead', false);
            store.set('consecutiveMissedDays', 0);
            const pet = store.get('pet') || {};
            pet.hunger = 80;
            pet.happiness = 80;
            pet.energy = 80;
            pet.clean = 80;
            pet.sleepUntil = null;
            pet.sickUntil = null;
            store.set('pet', pet);
            store.set('dailyChestCollected', false);
            eventBus.emit('notification:show', '✨ Питомец воскрес! Заботься о нем! ✨');
            eventBus.emit('confetti:start');
            updateResurrectButton();
        }
    };

    container.appendChild(resurrectBtn);
}

function attachEvents() {
    // Экспорт
    const exportBtn = document.getElementById('exportBackupBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            if (backupService) {
                const backups = backupService.getBackups();
                if (backups.length > 0) {
                    backupService.exportBackup(backups[0].id);
                } else {
                    backupService.createBackup('Ручной бэкап', false);
                    setTimeout(() => {
                        const newBackups = backupService.getBackups();
                        if (newBackups.length > 0) {
                            backupService.exportBackup(newBackups[0].id);
                        }
                    }, 100);
                }
            }
        });
    }

    // Импорт
    const importBtn = document.getElementById('importBackupBtn');
    const importFile = document.getElementById('importBackupFile');
    if (importBtn && importFile) {
        importBtn.addEventListener('click', () => importFile.click());
        importFile.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file && backupService) {
                try {
                    await backupService.importBackup(file);
                    eventBus.emit('game:reload');
                    setTimeout(() => location.reload(), 1000);
                } catch (err) {
                    eventBus.emit('notification:show', '❌ Ошибка импорта: ' + err.message);
                }
            }
            importFile.value = '';
        });
    }

    // Киоск-режим
    const kioskToggle = document.getElementById('kioskToggle');
    if (kioskToggle) {
        const saved = localStorage.getItem('murka_kiosk_mode');
        kioskToggle.checked = saved === 'true';
        kioskToggle.addEventListener('change', () => {
            eventBus.emit('kiosk:toggle');
        });
    }

    // Уведомления
    const notifToggle = document.getElementById('notifToggle');
    if (notifToggle) {
        notifToggle.checked = store.get('notificationsEnabled') || false;
        notifToggle.addEventListener('change', (e) => {
            store.set('notificationsEnabled', e.target.checked);
            if (e.target.checked && Notification.permission === 'default') {
                Notification.requestPermission();
            }
        });
    }

    // Смена кода родителя
    const changeCodeBtn = document.getElementById('changeCodeBtn');
    if (changeCodeBtn) {
        changeCodeBtn.addEventListener('click', () => {
            const currentInput = document.getElementById('currentCodeInput');
            const newInput = document.getElementById('newCodeInput');
            const confirmInput = document.getElementById('confirmCodeInput');

            const currentCode = currentInput?.value || '';
            const newCode = newInput?.value || '';
            const confirmCode = confirmInput?.value || '';

            if (currentCode !== store.get('parentCode')) {
                eventBus.emit('notification:show', '❌ Неверный текущий код!');
                return;
            }
            if (newCode.length < 4 || newCode.length > 6 || !/^\d+$/.test(newCode)) {
                eventBus.emit('notification:show', '❌ Код должен быть 4-6 цифр!');
                return;
            }
            if (newCode !== confirmCode) {
                eventBus.emit('notification:show', '❌ Коды не совпадают!');
                return;
            }

            store.set('parentCode', newCode);

            if (store.get('parentModeActive')) {
                store.set('parentModeActive', false);
                eventBus.emit('notification:show', '🔓 Код изменён. Режим родителя деактивирован.');
                eventBus.emit('parent:exit');
            } else {
                eventBus.emit('notification:show', '✅ Код изменён!');
            }

            if (currentInput) currentInput.value = '';
            if (newInput) newInput.value = '';
            if (confirmInput) confirmInput.value = '';
        });
    }

    // ✅ Переключатель логов загрузки
    const loadingLogsToggle = document.getElementById('loadingLogsToggle');
    if (loadingLogsToggle) {
        loadingLogsToggle.checked = localStorage.getItem(LOGS_KEY) === 'true';
        loadingLogsToggle.addEventListener('change', (e) => {
            localStorage.setItem(LOGS_KEY, e.target.checked ? 'true' : 'false');
            eventBus.emit('notification:show', e.target.checked
                ? '📋 Логи загрузки включены (при следующем запуске)'
                : '📋 Логи загрузки отключены');
        });
    }

    // Телеметрия
    const telemetryToggle = document.getElementById('telemetryToggle');
    if (telemetryToggle) {
        const telemetryEnabled = localStorage.getItem('murka_telemetry_consent') === 'true';
        telemetryToggle.checked = telemetryEnabled;
        telemetryToggle.addEventListener('change', (e) => {
            const isEnabled = e.target.checked;
            localStorage.setItem('murka_telemetry_consent', isEnabled.toString());
            if (window.telemetryService) {
                window.telemetryService.setConsent(isEnabled);
            }
            eventBus.emit('notification:show', isEnabled ?
                '🔍 Спасибо! Вы помогаете улучшать игру' :
                '🔍 Анонимная статистика отключена');
        });
    }

    const telemetryInfoBtn = document.getElementById('telemetryInfoBtn');
    if (telemetryInfoBtn) {
        telemetryInfoBtn.addEventListener('click', showTelemetryInfo);
    }

    // Сброс игры
    const resetBtn = document.getElementById('resetParentBtn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (store.get('parentModeActive')) {
                if (confirm('⚠️ ВНИМАНИЕ! Это полностью удалит весь прогресс. Вы уверены?')) {
                    store.set('gems', 100);
                    store.set('taskStatuses', {});
                    store.set('lastDate', new Date().toDateString());
                    store.set('purchasedAccessories', []);
                    store.set('purchasedFurniture', []);
                    store.set('purchasedDecor', []);
                    store.set('purchasedSmart', []);
                    store.set('achievements', {});
                    store.set('history', []);

                    localStorage.clear();

                    if ('caches' in window) {
                        caches.keys().then(names => {
                            for (let name of names) caches.delete(name);
                        });
                    }
                    if ('serviceWorker' in navigator) {
                        navigator.serviceWorker.getRegistrations().then(registrations => {
                            for (let registration of registrations) registration.unregister();
                        });
                    }

                    if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
                        firebase.auth().signOut();
                    }

                    setTimeout(() => location.reload(true), 300);
                }
            } else {
                eventBus.emit('notification:show', '🔒 Только в режиме родителя');
            }
        });
    }
}

function showTelemetryInfo() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.85);
        z-index: 20000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;

    modal.innerHTML = `
        <div style="background: white; border-radius: 48px; padding: 24px; max-width: 320px; width: 85%; text-align: center; border: 2px solid #ffd700;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <span style="font-size: 18px; font-weight: 800; color: #e890b0;">📊 Анонимная статистика</span>
                <button class="modal-close" style="background: #f0e0ea; border: none; width: 32px; height: 32px; border-radius: 40px; font-size: 20px; cursor: pointer;">✕</button>
            </div>
            <div style="text-align: left; margin-bottom: 20px;">
                <p>Мы собираем <strong>только анонимные данные</strong> для улучшения игры:</p>
                <ul style="margin: 12px 0 12px 20px; line-height: 1.5;">
                    <li>✅ Какие кнопки нажимают чаще</li>
                    <li>✅ На каком уровне бросают игру</li>
                    <li>✅ Баги и ошибки</li>
                </ul>
                <p style="font-size: 12px; color: #b87492; margin-top: 12px;">
                    🔒 <strong>Никакие личные данные не собираются!</strong>
                </p>
            </div>
            <button id="telemetryInfoClose" style="background: #e890b0; color: white; border: none; padding: 10px 20px; border-radius: 40px; font-weight: 600; cursor: pointer; width: 100%;">Понятно, спасибо! ❤️</button>
        </div>
    `;

    document.body.appendChild(modal);
    modal.classList.add('active');

    const closeBtn = modal.querySelector('.modal-close');
    const closeFooterBtn = document.getElementById('telemetryInfoClose');
    const closeModal = () => modal.remove();

    closeBtn?.addEventListener('click', closeModal);
    closeFooterBtn?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
}

function updateParentActionButton() {
    const container = document.getElementById('parentActionContainer');
    const isParentMode = store.get('parentModeActive');

    if (container) {
        if (!isParentMode) {
            container.innerHTML = '<button id="enterParentFromSettingsBtn" class="enter-parent-btn">🔐 Войти в режим родителя</button>';
            const enterBtn = document.getElementById('enterParentFromSettingsBtn');
            if (enterBtn) {
                enterBtn.addEventListener('click', () => eventBus.emit('parent:enter'));
            }
        } else {
            container.innerHTML = '<div class="parent-active-badge">🔐 Родительский режим активен</div>';
        }
    }

    const resetBtn = document.getElementById('resetParentBtn');
    if (resetBtn) resetBtn.style.display = isParentMode ? 'block' : 'none';

    const parentModeBar = document.getElementById('parentModeBar');
    if (parentModeBar) parentModeBar.style.display = isParentMode ? 'flex' : 'none';

    if (isParentMode) document.body.classList.add('parent-mode');
    else document.body.classList.remove('parent-mode');
}