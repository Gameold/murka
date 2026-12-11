// ============================================
// js/06-effects/FloatingEmoji.js
// ВСПЛЫВАЮЩИЕ ЭМОДЗИ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let container = null;

export function initFloatingEmoji() {
    container = document.body;
    eventBus.on('emoji:float', (emoji, x, y) => showFloatingEmoji(emoji, x, y));
    eventBus.on('emoji:floatAbove', (emoji, element) => showAboveElement(emoji, element));
}

function showFloatingEmoji(emoji, x, y) {
    const el = document.createElement('div');
    el.innerHTML = emoji;
    el.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        font-size: 32px;
        pointer-events: none;
        z-index: 10000;
        animation: floatUp 1.8s ease-out forwards;
    `;
    container.appendChild(el);
    setTimeout(() => el.remove(), 1800);
}

function showAboveElement(emoji, element) {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top - 20;
    showFloatingEmoji(emoji, x, y);
}

// Функции для быстрого вызова
export function showHappy(element) {
    showAboveElement('😊', element);
}

export function showHungry(element) {
    showAboveElement('🍗', element);
}

export function showSleepy(element) {
    showAboveElement('😴', element);
}

export function showHeart(element) {
    showAboveElement('❤️', element);
}

export function showStar(element) {
    showAboveElement('⭐', element);
}

export function showGift(element) {
    showAboveElement('🎁', element);
}