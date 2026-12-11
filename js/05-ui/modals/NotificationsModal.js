// ============================================
// js/05-ui/modals/NotificationsModal.js
// ВЕРСИЯ 2.1
// + защита от дублирования обработчиков
// + markAllRead сбрасывает badge
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { getBannerHistory, clearBannerHistory } from '../../06-effects/BannerQueue.js';

let store = null;
let listenersAttached = false;

export function initNotificationsModal(storeInstance) {
    store = storeInstance;
    createModal();
    attachEvents();
}

function createModal() {
    if (document.getElementById('notificationsModal')) return;

    const modal = document.createElement('div');
    modal.id = 'notificationsModal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content notifications-content" style="max-width: 420px; width: 92%; max-height: 88vh; overflow-y: auto; padding: 20px;">
            <div class="modal-header">
                <span class="modal-title">🔔 УВЕДОМЛЕНИЯ</span>
                <button class="modal-close">&times;</button>
            </div>

            <div style="display: flex; gap: 8px; margin-bottom: 12px;">
                <button id="clearHistoryBtn" style="
                    flex: 1;
                    background: #f0e0ea;
                    color: #b87492;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 30px;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                ">🗑️ Очистить</button>
                <button id="closeHistoryBtn" style="
                    flex: 1;
                    background: #e890b0;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 30px;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                ">Закрыть</button>
            </div>

            <div id="notificationsList"></div>
        </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => modal.classList.remove('active');

    modal.querySelector('.modal-close')?.addEventListener('click', closeModal);
    document.getElementById('closeHistoryBtn')?.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    document.getElementById('clearHistoryBtn')?.addEventListener('click', () => {
        if (confirm('Очистить историю уведомлений?')) {
            clearBannerHistory();
            renderHistory();
        }
    });
}

function attachEvents() {
    if (listenersAttached) return;
    listenersAttached = true;

    eventBus.on('modal:open', (modalName) => {
        if (modalName === 'notifications') {
            markAllRead();
            renderHistory();
            const modal = document.getElementById('notificationsModal');
            if (modal) modal.classList.add('active');
        }
    });

    eventBus.on('banner:historyUpdated', () => {
        if (document.getElementById('notificationsModal')?.classList.contains('active')) {
            renderHistory();
        }
        updateBadge();
    });

    document.getElementById('notificationBtn')?.addEventListener('click', () => {
        markAllRead();
        eventBus.emit('modal:open', 'notifications');
    });

    updateBadge();
}

function renderHistory() {
    const list = document.getElementById('notificationsList');
    if (!list) return;

    const history = getBannerHistory();

    if (history.length === 0) {
        list.innerHTML = '<div style="text-align: center; padding: 40px 20px; color: #b87492; font-size: 14px;">📭 Пока нет уведомлений</div>';
        return;
    }

    list.innerHTML = history.map(item => {
        const date = new Date(item.timestamp);
        const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        const dateStr = `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}`;

        return `
            <div style="
                display: flex;
                gap: 12px;
                padding: 12px;
                background: #fff5e8;
                border-radius: 20px;
                margin-bottom: 8px;
                align-items: flex-start;
            ">
                <div style="font-size: 28px; flex-shrink: 0;">${item.icon || '✨'}</div>
                <div style="flex: 1; text-align: left;">
                    ${item.title ? `<div style="font-weight: 700; font-size: 13px; color: #4a2a3b;">${item.title}</div>` : ''}
                    ${item.subtitle ? `<div style="font-size: 12px; color: #b87492; margin-top: 2px;">${item.subtitle}</div>` : ''}
                    <div style="font-size: 10px; color: #c284a3; margin-top: 4px;">${dateStr} ${timeStr}</div>
                </div>
            </div>
        `;
    }).join('');
}

function updateBadge() {
    const badge = document.getElementById('notificationBadge');
    if (!badge) return;

    const history = getBannerHistory();
    const lastSeen = parseInt(localStorage.getItem('murka_banner_last_seen') || '0');
    const unread = history.filter(item => item.timestamp > lastSeen).length;

    if (unread > 0) {
        badge.textContent = unread > 9 ? '9+' : unread;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

export function markAllRead() {
    localStorage.setItem('murka_banner_last_seen', Date.now().toString());
    updateBadge();
}