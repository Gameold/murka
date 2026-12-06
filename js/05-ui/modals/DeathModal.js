// ============================================
// js/05-ui/modals/DeathModal.js
// МОДАЛЬНЫЕ ОКНА СМЕРТИ И ПРЕДУПРЕЖДЕНИЙ
// С РАЗНЫМИ ПРЕДУПРЕЖДЕНИЯМИ ПО ДНЯМ
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { IMAGES } from '../../00-config/assets.js';
import { imgOrEmoji } from '../../02-core/ImgHelper.js';

let store = null;
let modalService = null;

export function initDeathModal(storeInstance, modalServiceInstance) {
    store = storeInstance;
    modalService = modalServiceInstance;
    attachEvents();
}

function attachEvents() {
    eventBus.on('death:warning', (data) => {
        showDeathWarning(data.daysLeft, data.streak);
    });
    
    eventBus.on('death:show', () => {
        showCatDeathModal();
    });
    
    eventBus.on('pet:death', () => {
        console.log('💀 Событие pet:death получено, показываем модалку');
        showCatDeathModal();
    });
    
    eventBus.on('pet:resurrected', () => {
        closeAllModals();
    });
}

function showDeathWarning(daysLeft, streak) {
    const oldModal = document.getElementById('deathWarningModal');
    if (oldModal) oldModal.remove();
    
    const petName = store.get('petName') || 'Мурка';
    const consecutiveMissed = store.get('consecutiveMissedDays') || 0;
    const missed = Math.min(3, Math.max(1, consecutiveMissed));
    
    // ✅ Разные предупреждения по дням
    let title, icon, borderColor, bgGradient, message, buttonText;
    
    if (missed === 1) {
        // День 1 — мягко
        title = "😿 Мурка скучает...";
        icon = "😿";
        borderColor = "#ffaa44";
        bgGradient = "linear-gradient(145deg, #2a2a1a, #1a1a0a)";
        message = `Мурка ждёт тебя! Покорми её и выполни обязательные дела.<br><br>
                   <span style="color: #ffdd99;">Осталось ${daysLeft} дня до того, как она уснёт навсегда!</span>`;
        buttonText = "Я ПОЗАБОЧУСЬ О МУРКЕ! ❤️";
    } else if (missed === 2) {
        // День 2 — жёстче
        title = "⚠️ МУРКА В ОПАСНОСТИ! ⚠️";
        icon = "⚠️😿⚠️";
        borderColor = "#ff8800";
        bgGradient = "linear-gradient(145deg, #3a2a1a, #2a1a0a)";
        message = `Мурка слабеет! Ты пропустил уже 2 дня.<br><br>
                   <span style="color: #ffaa44; font-weight: bold;">Остался ВСЕГО 1 ДЕНЬ! Если не покормишь сегодня — она уснёт навсегда!</span>`;
        buttonText = "СРОЧНО СПАСУ МУРКУ! ❤️";
    } else {
        // День 3 — ужас
        title = "💀 ПОСЛЕДНИЙ ШАНС! 💀";
        icon = "💀😿💀";
        borderColor = "#ff0000";
        bgGradient = "linear-gradient(145deg, #3a1a1a, #2a0a0a)";
        message = `ЭТО ПОСЛЕДНИЙ ДЕНЬ!<br><br>
                   <span style="color: #ff4444; font-size: 20px; font-weight: bold;">Если ты СЕГОДНЯ не выполнишь обязательные дела,<br>
                   ${petName} УСНЁТ НАВСЕГДА!</span>`;
        buttonText = "ПОНЯТНО, СПАСУ МУРКУ! ❤️";
    }
    
    const modal = document.createElement('div');
    modal.id = 'deathWarningModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.95);
        z-index: 45000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    
    modal.innerHTML = `
        <div style="border-color: ${borderColor}; background: ${bgGradient}; border-radius: 60px; padding: 24px; max-width: 380px; width: 85%; text-align: center; animation: shake 0.5s ease;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <div style="font-size: 60px;">${icon}</div>
                <button id="deathWarningCloseBtn" style="background: rgba(255,255,255,0.2); border: none; color: white; font-size: 24px; width: 40px; height: 40px; border-radius: 40px; cursor: pointer;">✕</button>
            </div>
            <div style="font-size: 22px; font-weight: 800; margin-bottom: 20px; color: #ffaa44;">${title}</div>
            <div style="font-size: 15px; color: #ffdd99; margin-bottom: 20px; line-height: 1.5;">
                ${message}
            </div>
            <div style="font-size: 18px; font-weight: 700; color: #ff8844; margin-bottom: 12px; background: rgba(0,0,0,0.5); padding: 8px; border-radius: 40px;">Пропущено дней: ${missed}/3</div>
            <div style="font-size: 14px; color: #ffaa66; margin-bottom: 24px;">Текущая серия: ${streak || 0} дней</div>
            <button id="deathWarningOkBtn" style="background: #ff6600; color: white; border: none; padding: 14px 20px; border-radius: 60px; font-size: 16px; font-weight: 700; cursor: pointer; width: 100%;">${buttonText}</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // ✅ Звук в зависимости от серьёзности
    if (missed === 1) {
        eventBus.emit('sound:play', 'meow_sad');
    } else if (missed === 2) {
        eventBus.emit('sound:play', 'error');
    } else {
        eventBus.emit('sound:play', 'death');
    }
    
    const closeModal = () => modal.remove();
    
    document.getElementById('deathWarningCloseBtn')?.addEventListener('click', closeModal);
    document.getElementById('deathWarningOkBtn')?.addEventListener('click', closeModal);
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
}

function showCatDeathModal() {
    const oldModal = document.getElementById('catDeathModal');
    if (oldModal) oldModal.remove();
    
    const petName = store.get('petName') || 'Мурка';
    const consecutiveMissed = store.get('consecutiveMissedDays') || 0;
    const streak = store.get('streak') || 0;
    
    const modal = document.createElement('div');
    modal.id = 'catDeathModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.95);
        z-index: 45000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    
    modal.onclick = (e) => {
        if (e.target === modal) {
            eventBus.emit('notification:show', '⚠️ Мурка мертва! Воскреси её!');
        }
    };
    
    modal.innerHTML = `
        <div style="background: linear-gradient(145deg, #2a1a1a, #1a0a0a); border-radius: 60px; padding: 32px 24px; max-width: 350px; width: 85%; text-align: center; border: 3px solid #ff4444; animation: shake 0.5s ease;">
            <div style="margin-bottom: 16px; animation: pulse 1.5s ease infinite;">${imgOrEmoji(IMAGES.pets.dead, '💀😿💀', 120, 'Мурка уснула')}</div>
            <div style="font-size: 24px; font-weight: 800; color: #ff4444; margin-bottom: 16px;">${petName} УСНУЛА НАВСЕГДА</div>
            <div style="font-size: 14px; color: #ffaaaa; margin-bottom: 16px; line-height: 1.4;">
                Ты не заботилась о ней ${consecutiveMissed} ${getDaysWord(consecutiveMissed)} подряд.<br>
                Она не выдержала равнодушия...
            </div>
            <div style="font-size: 18px; font-weight: 700; color: #ff8888; margin-bottom: 24px;">Серия была: ${streak} дней</div>
            <button id="deathResurrectBtn" style="background: linear-gradient(135deg, #ff8800, #ff6600); color: white; border: none; padding: 14px 24px; border-radius: 60px; font-size: 18px; font-weight: 700; cursor: pointer; width: 100%; margin-bottom: 12px; box-shadow: 0 4px 15px rgba(255,68,0,0.4);">🌸 ВОСКРЕСИТЬ ${petName} 🌸</button>
            <div style="font-size: 10px; color: #886666; margin-top: 12px;">После воскрешения игра продолжится с сохранением имени</div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // ✅ Звук смерти
    eventBus.emit('sound:play', 'death');
    
    const resurrectBtn = document.getElementById('deathResurrectBtn');
    if (resurrectBtn) {
        resurrectBtn.onclick = () => {
            console.log('🌸 Кнопка воскрешения нажата');
            
            if (modalService && typeof modalService.resurrectPet === 'function') {
                modalService.resurrectPet();
            } else {
                if (store) {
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
                    eventBus.emit('notification:show', `✨ ЧУДО! ${petName} воскресла! ✨`);
                    eventBus.emit('confetti:start');
                }
            }
            
            modal.remove();
            setTimeout(() => {
                if (window.renderTasks) window.renderTasks();
                eventBus.emit('tasks:render');
            }, 100);
        };
    }
}

function getDaysWord(days) {
    if (days >= 11 && days <= 19) return 'дней';
    const lastDigit = days % 10;
    if (lastDigit === 1) return 'день';
    if (lastDigit >= 2 && lastDigit <= 4) return 'дня';
    return 'дней';
}

function closeAllModals() {
    const modals = ['deathWarningModal', 'catDeathModal'];
    modals.forEach(id => {
        const modal = document.getElementById(id);
        if (modal) modal.remove();
    });
}