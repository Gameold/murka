// ============================================
// js/05-ui/handlers/petHandlers.js
// ОБРАБОТЧИКИ ДЕЙСТВИЙ С ПИТОМЦЕМ
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let petInstance = null;

export function initPetHandlers(petInstanceRef) {
    petInstance = petInstanceRef;
    attachEvents();
}

function attachEvents() {
    eventBus.on('pet:action', (data) => {
        // Дополнительная логика после действия
        if (data.effects) {
            if (data.effects.happiness && data.effects.happiness > 0) {
                showFloatingEmotion('❤️');
            }
            if (data.effects.hunger && data.effects.hunger > 0) {
                showFloatingEmotion('🍗');
            }
            if (data.effects.energy && data.effects.energy > 0) {
                showFloatingEmotion('⚡');
            }
            if (data.effects.clean && data.effects.clean > 0) {
                showFloatingEmotion('🧼');
            }
        }
    });
    
    eventBus.on('pet:sleep', () => {
        showFloatingEmotion('💤😴');
    });
    
    eventBus.on('pet:wakeup', () => {
        showFloatingEmotion('😸🌞');
    });
    
    eventBus.on('pet:sick', () => {
        showFloatingEmotion('🤢💔');
    });
    
    eventBus.on('pet:cured', () => {
        showFloatingEmotion('💊✨');
        eventBus.emit('confetti:start');
    });
    
    eventBus.on('pet:levelUp', (level) => {
        showFloatingEmotion('🎉⭐');
        eventBus.emit('confetti:start');
        eventBus.emit('sound:play', 'levelup');
        eventBus.emit('notification:show', `🎉 УРА! Мурка достигла уровня "${level.name}"! 🎉`);
    });
    
    eventBus.on('pet:autoSleep', () => {
        showFloatingEmotion('💤😴💤');
        eventBus.emit('notification:show', '😴 Мурка устала и уснула!');
    });
    
    eventBus.on('pet:meow', () => {
        eventBus.emit('sound:play', 'meow');
        showFloatingEmotion('😺');
    });
    
    eventBus.on('pet:meow_sad', () => {
        eventBus.emit('sound:play', 'meow_sad');
        showFloatingEmotion('😿');
    });
    
    eventBus.on('pet:purr', () => {
        eventBus.emit('sound:play', 'meow_happy');
        showFloatingEmotion('😻💕');
    });
    
    eventBus.on('pet:scratch', () => {
        eventBus.emit('sound:play', 'meow_sad');
        showFloatingEmotion('😾✋');
    });
    
    eventBus.on('pet:wantsToPlay', () => {
        eventBus.emit('notification:show', '🎾 Мурка хочет играть! Поиграй с ней!');
        showFloatingEmotion('🎾😸');
    });
    
    eventBus.on('pet:resurrect', () => {
        eventBus.emit('confetti:start');
        eventBus.emit('sound:play', 'levelup');
        eventBus.emit('notification:show', '✨ ЧУДО! Мурка воскресла! Заботься о ней! ✨');
    });
}

function showFloatingEmotion(emoji) {
    const container = document.querySelector('.pet-avatar-container');
    if (!container) return;
    
    const emotion = document.createElement('div');
    emotion.className = 'pet-emotion';
    emotion.innerHTML = emoji;
    emotion.style.cssText = `
        position: absolute;
        top: -40px;
        left: 50%;
        transform: translateX(-50%);
        font-size: 40px;
        pointer-events: none;
        animation: floatUp 1.8s ease-out forwards;
        z-index: 10;
    `;
    container.appendChild(emotion);
    setTimeout(() => emotion.remove(), 1800);
}