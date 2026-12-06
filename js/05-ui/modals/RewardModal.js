// ============================================
// js/05-ui/modals/RewardModal.js
// МОДАЛЬНОЕ ОКНО НАГРАДЫ ЗА СУНДУЧОК
// ИСПРАВЛЕННАЯ ВЕРСИЯ: + закрытие
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let modalElement = null;

export function initRewardModal() {
    createModal();
    attachEvents();
    console.log('🎁 RewardModal инициализирован');
}

function createModal() {
    const oldModal = document.getElementById('rewardModal');
    if (oldModal) oldModal.remove();
    
    modalElement = document.createElement('div');
    modalElement.id = 'rewardModal';
    modalElement.className = 'reward-modal';
    modalElement.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.85);
        z-index: 20000;
        display: none;
        align-items: center;
        justify-content: center;
    `;
    
    modalElement.innerHTML = `
        <div style="background: white; border-radius: 48px; padding: 24px; max-width: 320px; width: 85%; text-align: center; border: 2px solid #ffd700; box-shadow: 0 20px 40px rgba(0,0,0,0.3);">
            <div style="font-size: 60px; margin-bottom: 8px;">🎁✨</div>
            <h2 style="color: #e890b0; margin-bottom: 12px;">🎉 ПОЗДРАВЛЯЮ! 🎉</h2>
            <p style="margin-bottom: 8px;">Ты выполнила все обязательные дела!</p>
            <p><strong>Твой приз:</strong></p>
            <p style="font-size: 20px; font-weight: bold; color: #e890b0; margin: 12px 0;">💎 +50 алмазов<br>😊 +15% счастья Мурке</p>
            <button id="closeRewardBtn" style="background: #58cc71; color: white; border: none; padding: 12px 24px; border-radius: 40px; font-weight: 600; cursor: pointer; margin-top: 8px;">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modalElement);
    
    // ✅ КНОПКА ЗАКРЫТИЯ
    const closeBtn = document.getElementById('closeRewardBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modalElement.style.display = 'none';
            modalElement.classList.remove('active');
            document.body.style.overflow = '';
            console.log('🔒 Модалка закрыта');
        });
    }
    
    // ✅ ЗАКРЫТИЕ ПО КЛИКУ НА ФОН
    modalElement.addEventListener('click', (e) => {
        if (e.target === modalElement) {
            modalElement.style.display = 'none';
            modalElement.classList.remove('active');
            document.body.style.overflow = '';
            console.log('🔒 Модалка закрыта (клик на фон)');
        }
    });
    
    // ✅ ЗАКРЫТИЕ ПО ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalElement.style.display === 'flex') {
            modalElement.style.display = 'none';
            modalElement.classList.remove('active');
            document.body.style.overflow = '';
            console.log('🔒 Модалка закрыта (ESC)');
        }
    });
}

function attachEvents() {
    eventBus.on('chest:opened', () => {
        console.log('🎁 Показываем модалку с наградой');
        if (modalElement) {
            modalElement.style.display = 'flex';
            modalElement.classList.add('active');
            document.body.style.overflow = 'hidden';
            eventBus.emit('confetti:start');
        }
    });
}