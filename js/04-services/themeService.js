// ============================================
// js/04-services/themeService.js
// СЕРВИС УПРАВЛЕНИЯ ТЕМАМИ (С КНОПКАМИ)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

const THEMES = {
    light: {
        name: 'Светлая',
        icon: '☀️',
        bg: 'linear-gradient(145deg, #fff5e8, #fce8f0)',
        text: '#4a2a3b',
        card: 'rgba(255, 255, 255, 0.9)',
        btnBg: 'linear-gradient(135deg, #fff5e8, #ffffff)',
        btnBorder: '#ffd700'
    },
    dark: {
        name: 'Тёмная',
        icon: '🌙',
        bg: 'linear-gradient(145deg, #1a1a2e, #16213e)',
        text: '#e0e0e0',
        card: 'rgba(30, 30, 50, 0.9)',
        btnBg: 'linear-gradient(135deg, #2a2a3a, #1a1a2a)',
        btnBorder: '#e890b0'
    },
    cozy: {
        name: 'Уютная',
        icon: '🕯️',
        bg: 'linear-gradient(145deg, #fdf6e3, #fef0d8)',
        text: '#5c4a3a',
        card: 'rgba(255, 248, 225, 0.95)',
        btnBg: 'linear-gradient(135deg, #fdf6e3, #fef0d8)',
        btnBorder: '#d4a574'
    }
};

let currentTheme = 'light';

export function initThemeService() {
    const saved = localStorage.getItem('murka_theme');
    if (saved && THEMES[saved]) {
        currentTheme = saved;
    }
    
    applyTheme(currentTheme);
    attachThemeButtons();
    
    eventBus.on('theme:change', (themeName) => {
        setTheme(themeName);
    });
    
    console.log('🎨 ThemeService инициализирован');
}

function attachThemeButtons() {
    // Ждём загрузки DOM
    setTimeout(() => {
        const lightBtn = document.getElementById('themeLightBtn');
        const darkBtn = document.getElementById('themeDarkBtn');
        const cozyBtn = document.getElementById('themeCozyBtn');
        
        if (lightBtn) {
            lightBtn.addEventListener('click', () => setTheme('light'));
            updateButtonStyle(lightBtn, 'light');
        }
        if (darkBtn) {
            darkBtn.addEventListener('click', () => setTheme('dark'));
            updateButtonStyle(darkBtn, 'dark');
        }
        if (cozyBtn) {
            cozyBtn.addEventListener('click', () => setTheme('cozy'));
            updateButtonStyle(cozyBtn, 'cozy');
        }
        
        console.log('🎨 Кнопки тем подключены');
    }, 500);
}

function updateButtonStyle(btn, themeName) {
    if (!btn) return;
    const isActive = currentTheme === themeName;
    btn.style.border = isActive ? `2px solid ${THEMES[themeName].btnBorder}` : '2px solid transparent';
    btn.style.opacity = isActive ? '1' : '0.7';
}

export function applyTheme(themeName) {
    const theme = THEMES[themeName];
    if (!theme) return;
    
    // Применяем CSS переменные
    document.documentElement.style.setProperty('--bg-gradient', theme.bg);
    document.documentElement.style.setProperty('--text-primary', theme.text);
    document.documentElement.style.setProperty('--bg-card', theme.card);
    
    // Сохраняем
    localStorage.setItem('murka_theme', themeName);
    currentTheme = themeName;
    
    // Обновляем стили кнопок
    updateButtonStyle(document.getElementById('themeLightBtn'), 'light');
    updateButtonStyle(document.getElementById('themeDarkBtn'), 'dark');
    updateButtonStyle(document.getElementById('themeCozyBtn'), 'cozy');
    
    // Уведомляем
    eventBus.emit('theme:applied', themeName);
    eventBus.emit('notification:show', `🎨 Тема изменена на "${theme.name}"`);
    
    console.log(`🎨 Применена тема: ${theme.name}`);
}

export function getTheme() {
    return currentTheme;
}

export function setTheme(themeName) {
    if (THEMES[themeName]) {
        applyTheme(themeName);
    }
}

export function getAvailableThemes() {
    return Object.entries(THEMES).map(([id, data]) => ({ id, ...data }));
}