// ============================================
// js/06-effects/Animations.js
// CSS-АНИМАЦИИ ЧЕРЕЗ JS
// ============================================

import { eventBus } from '../02-core/EventBus.js';

export function initAnimations() {
    eventBus.on('animation:pulse', (element) => pulse(element));
    eventBus.on('animation:shake', (element) => shake(element));
    eventBus.on('animation:bounce', (element) => bounce(element));
    eventBus.on('animation:fadeOut', (element) => fadeOut(element));
}

function pulse(element) {
    if (!element) return;
    element.style.transition = 'transform 0.2s ease';
    element.style.transform = 'scale(1.1)';
    setTimeout(() => {
        element.style.transform = 'scale(1)';
    }, 200);
}

function shake(element) {
    if (!element) return;
    element.style.animation = 'shake 0.5s ease';
    setTimeout(() => {
        element.style.animation = '';
    }, 500);
}

function bounce(element) {
    if (!element) return;
    element.style.animation = 'bounce 0.6s ease';
    setTimeout(() => {
        element.style.animation = '';
    }, 600);
}

function fadeOut(element, duration = 300) {
    if (!element) return;
    element.style.transition = `opacity ${duration}ms ease`;
    element.style.opacity = '0';
    setTimeout(() => {
        if (element.parentNode) element.remove();
    }, duration);
}

export function addRipple(element, event) {
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.cssText = `
        position: absolute;
        left: ${x}px;
        top: ${y}px;
        width: 0;
        height: 0;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.5);
        transform: translate(-50%, -50%);
        animation: ripple 0.6s ease-out;
        pointer-events: none;
    `;
    
    element.style.position = 'relative';
    element.style.overflow = 'hidden';
    element.appendChild(ripple);
    
    setTimeout(() => ripple.remove(), 600);
}

// Добавляем ключевые кадры для ripple
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        0% {
            width: 0;
            height: 0;
            opacity: 0.5;
        }
        100% {
            width: 200px;
            height: 200px;
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);