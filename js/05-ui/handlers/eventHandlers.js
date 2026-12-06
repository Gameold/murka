// ============================================
// js/05-ui/handlers/eventHandlers.js
// ОБРАБОТЧИКИ СОБЫТИЙ ИНТЕРФЕЙСА
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let store = null;
let petInstance = null;

export function initEventHandlers(storeInstance, petInstanceRef) {
    store = storeInstance;
    petInstance = petInstanceRef;

    initTabHandlers();
    initModalHandlers();
    initHeaderHandlers();
    initGlobalHandlers();
    initTaskHandlers();
    initShopHandlers();
}

function initTabHandlers() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            switchTab(tabId);
            eventBus.emit('tab:switch', tabId);
        });
    });
}

function switchTab(tabId) {
    // Скрываем все вкладки
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active-tab');
    });

    // Показываем выбранную
    const activeTab = document.getElementById(`${tabId}Tab`);
    if (activeTab) {
        activeTab.classList.add('active-tab');
    }

    // Обновляем активную кнопку
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('data-tab') === tabId) {
            tab.classList.add('active');
        }
    });

    // Дополнительные действия при переключении
    if (tabId === 'tasks') {
        if (window.renderTasks) window.renderTasks();
    } else if (tabId === 'shop') {
        if (window.renderShop) window.renderShop();
    } else if (tabId === 'pet') {
        if (window.updatePetBars) window.updatePetBars();
    }
}

function initModalHandlers() {
    // Обработчик открытия модалок через eventBus
    eventBus.on('modal:open', (modalName) => {
        const modal = document.getElementById(`${modalName}Modal`);
        if (modal) {
            modal.classList.add('active');
        }
    });

    eventBus.on('modal:close', (modalName) => {
        const modal = document.getElementById(`${modalName}Modal`);
        if (modal) {
            modal.classList.remove('active');
        }
    });

    // Закрытие модалок по клику на крестик
    document.querySelectorAll('.modal-close, .close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            if (modal) modal.classList.remove('active');
        });
    });

    // Закрытие по клику на фон
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

function initHeaderHandlers() {
    // Блок уровня в шапке
    const levelBlock = document.getElementById('headerLevelBlock');
    if (levelBlock) {
        levelBlock.addEventListener('click', () => {
            eventBus.emit('modal:open', 'levels');
        });
    }

    // Сундучок
    const chestBtn = document.getElementById('chestHeaderBtn');
    if (chestBtn) {
        chestBtn.addEventListener('click', () => {
            eventBus.emit('chest:open');
        });
    }

    // Профиль
    const profileBlock = document.getElementById('profileBlock');
    if (profileBlock) {
        profileBlock.addEventListener('click', (e) => {
            const logoutBtn = document.getElementById('profileLogoutBtn');
            if (e.target === logoutBtn || logoutBtn?.contains(e.target)) {
                eventBus.emit('auth:logout');
            } else {
                eventBus.emit('modal:open', 'login');
            }
        });
    }
}

function initGlobalHandlers() {
    // Обработка ошибок
    window.addEventListener('error', (e) => {
        eventBus.emit('telemetry:error', {
            message: e.message,
            filename: e.filename,
            lineno: e.lineno
        });
    });

    // Сохранение перед выходом
    window.addEventListener('beforeunload', () => {
        if (store) {
            localStorage.setItem('murka_game', JSON.stringify(store.getState()));
        }
    });

    // Горячие клавиши
    document.addEventListener('keydown', (e) => {
        // Ctrl+S - сохранение
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            eventBus.emit('game:save');
            eventBus.emit('notification:show', '💾 Игра сохранена');
        }
        
        // Ctrl+E - экспорт
        if (e.ctrlKey && e.key === 'e') {
            e.preventDefault();
            eventBus.emit('game:export');
        }
        
        // Esc - закрыть модалки
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                modal.classList.remove('active');
            });
        }
    });

    // Обработка онлайна/оффлайна
    window.addEventListener('online', () => {
        eventBus.emit('notification:show', '🌐 Соединение восстановлено');
        eventBus.emit('game:sync');
    });

    window.addEventListener('offline', () => {
        eventBus.emit('notification:show', '📡 Нет соединения. Данные сохранятся локально');
    });
}

function initTaskHandlers() {
    // Фильтры заданий
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const filter = btn.getAttribute('data-filter');
            if (window.setTaskFilter) window.setTaskFilter(filter);
            if (window.renderTasks) window.renderTasks();
        });
    });

    // Кнопка родительского режима
    const parentBtn = document.getElementById('enterParentFromSettingsBtn');
    if (parentBtn) {
        parentBtn.addEventListener('click', () => {
            eventBus.emit('parent:enter');
        });
    }

    const exitParentBtn = document.getElementById('exitParentModeBtn');
    if (exitParentBtn) {
        exitParentBtn.addEventListener('click', () => {
            eventBus.emit('parent:exit');
        });
    }
}

function initShopHandlers() {
    // Обработчик покупок через eventBus
    eventBus.on('shop:buy', (item) => {
        if (window.buyItem) window.buyItem(item);
    });
}

// Функция для показа уведомлений (заглушка, пока нет глобальной)
function showNotification(message, type = 'info') {
    const notif = document.createElement('div');
    notif.className = `notification notification-${type}`;
    notif.innerHTML = message;
    notif.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.8);
        color: white;
        padding: 10px 20px;
        border-radius: 40px;
        font-size: 14px;
        z-index: 10000;
        animation: fadeInUp 0.3s ease;
    `;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 2000);
}