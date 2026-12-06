// ============================================
// js/06-effects/Particles.js
// ЧАСТИЦЫ ДЛЯ ЭФФЕКТОВ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let container = null;
let activeParticles = [];

export function initParticles() {
    container = document.body;
    eventBus.on('particles:sparkle', (x, y) => createSparkle(x, y));
    eventBus.on('particles:heart', (x, y) => createHearts(x, y));
    eventBus.on('particles:star', (x, y) => createStars(x, y));
}

function createSparkle(x, y) {
    for (let i = 0; i < 8; i++) {
        createParticle(x, y, '⭐', Math.random() * 10 + 10);
    }
}

function createHearts(x, y) {
    for (let i = 0; i < 12; i++) {
        createParticle(x, y, '❤️', Math.random() * 8 + 8);
    }
}

function createStars(x, y) {
    for (let i = 0; i < 10; i++) {
        createParticle(x, y, '✨', Math.random() * 12 + 8);
    }
}

function createParticle(x, y, emoji, duration) {
    const particle = document.createElement('div');
    particle.innerHTML = emoji;
    particle.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        font-size: 24px;
        pointer-events: none;
        z-index: 10000;
        animation: floatUp ${duration / 1000}s ease-out forwards;
    `;
    container.appendChild(particle);
    
    setTimeout(() => {
        particle.remove();
    }, duration);
    
    activeParticles.push(particle);
    setTimeout(() => {
        const index = activeParticles.indexOf(particle);
        if (index !== -1) activeParticles.splice(index, 1);
    }, duration);
}

export function clearParticles() {
    activeParticles.forEach(p => p.remove());
    activeParticles = [];
}