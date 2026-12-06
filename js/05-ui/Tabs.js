// ============================================
// js/05-ui/Tabs.js
// УПРАВЛЕНИЕ ВКЛАДКАМИ (ПРОСТАЯ АНИМАЦИЯ)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let currentTab = 'tasks';

export function initTabs() {
    attachEvents();
    switchTab('tasks');
}

function attachEvents() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            const tabId = tab.getAttribute('data-tab');
            if (tabId && tabId !== currentTab) {
                eventBus.emit('sound:play', 'click');
                switchTab(tabId);
                eventBus.emit('tab:switch', tabId);
            }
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
    
    currentTab = tabId;
    
    // Триггерим события для рендереров
    if (tabId === 'tasks') {
        eventBus.emit('tab:tasks');
    } else if (tabId === 'pet') {
        eventBus.emit('tab:pet');
    } else if (tabId === 'shop') {
        eventBus.emit('tab:shop');
    } else if (tabId === 'achievements') {
        eventBus.emit('modal:open', 'achievements');
    }
}

export function getCurrentTab() {
    return currentTab;
}