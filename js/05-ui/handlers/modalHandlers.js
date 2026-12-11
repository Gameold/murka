// ============================================
// js/05-ui/handlers/modalHandlers.js
// ОБРАБОТЧИКИ МОДАЛЬНЫХ ОКОН
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let store = null;
let modalService = null;

export function initModalHandlers(storeInstance) {
    store = storeInstance;
    modalService = window.modalService || null;
    attachEvents();
}

function attachEvents() {
    eventBus.on('modal:open', (modalName, data) => {
        if (modalName === 'hint') {
            if (modalService && typeof modalService.showHint === 'function') {
                modalService.showHint(data?.taskName, data?.taskIcon, data?.taskDescription);
            } else {
                showHintFallback(data?.taskName, data?.taskIcon, data?.taskDescription);
            }
            return;
        }
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });
    
    const showAchievementsBtn = document.getElementById('showAchievementsBtn');
    if (showAchievementsBtn) {
        showAchievementsBtn.addEventListener('click', () => {
            eventBus.emit('modal:open', 'achievements');
        });
    }
    
    const achievementsTab = document.querySelector('.tab[data-tab="achievements"]');
    if (achievementsTab) {
        achievementsTab.addEventListener('click', () => {
            eventBus.emit('modal:open', 'achievements');
        });
    }
}

function showHintFallback(taskName, taskIcon, taskDescription) {
    const modal = document.createElement('div');
    modal.className = 'hint-modal';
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
        <div class="hint-content" style="background: white; border-radius: 48px; padding: 24px; max-width: 340px; width: 90%; text-align: center;">
            <div style="font-size: 48px; margin-bottom: 12px;">${taskIcon || '💡'}</div>
            <h3 style="color: #e890b0; margin-bottom: 12px;">${taskName || 'Задание'}</h3>
            <p style="color: #4a2a3b; margin-bottom: 12px; font-size: 14px; line-height: 1.4;">${taskDescription || 'Выполни это задание и попроси родителей подтвердить.'}</p>
            <p style="color: #b87492; margin-bottom: 16px; font-size: 11px;">После выполнения — отметь галочкой и позови родителей</p>
            <button class="close-hint" style="background: #e890b0; color: white; padding: 10px 20px; border-radius: 40px; border: none; cursor: pointer;">Понятно!</button>
        </div>
    `;
    document.body.appendChild(modal);
    
    const closeBtn = modal.querySelector('.close-hint');
    if (closeBtn) closeBtn.onclick = () => modal.remove();
    
    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };
}

function closeAllModals() {
    const modals = [
        'nameModal', 'levelsModal', 'levelDetailModal', 'levelInstructionModal',
        'rewardModal', 'giftModal', 'achievementsModal', 'roomModal',
        'notificationsModal'
    ];
    
    modals.forEach(id => {
        const modal = document.getElementById(id);
        if (modal && modal.classList.contains('active')) {
            modal.classList.remove('active');
        }
    });
}