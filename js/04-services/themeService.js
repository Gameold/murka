// ============================================
// js/04-services/themeService.js
// ВЕРСИЯ 3.0
// + темы (5)
// + фоны (7 + без фона) с генерацией SVG
// + цвет фона (10)
// + прозрачность (5–100%)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

const THEMES = {
    light:   { name: 'Светлая',   icon: '☀️', file: 'css/themes/light.css' },
    dark:    { name: 'Тёмная',    icon: '🌌', file: 'css/themes/dark.css' },
    sky:     { name: 'Небесная',  icon: '☁️', file: 'css/themes/sky.css' },
    cozy:    { name: 'Уютная',    icon: '🕯️', file: 'css/themes/cozy.css' },
    emerald: { name: 'Изумрудная', icon: '💚', file: 'css/themes/emerald.css' }
};

const BACKGROUNDS = {
    cats:    { name: 'Котики',   icon: '🐱' },
    paws:    { name: 'Лапки',    icon: '🐾' },
    clouds:  { name: 'Облака',   icon: '☁️' },
    stars:   { name: 'Звёзды',   icon: '⭐' },
    hearts:  { name: 'Сердечки', icon: '❤️' },
    rockets: { name: 'Ракеты',   icon: '🚀' },
    balls:   { name: 'Мячи',     icon: '⚽' },
    none:    { name: 'Без фона', icon: '❌' }
};

const BG_COLORS = {
    blue:     { name: 'Голубой',    value: '#1e8ad6' },
    pink:     { name: 'Розовый',    value: '#e890b0' },
    green:    { name: 'Зелёный',    value: '#46b8a5' },
    yellow:   { name: 'Жёлтый',     value: '#ffb703' },
    purple:   { name: 'Фиолетовый', value: '#7c5cff' },
    orange:   { name: 'Оранжевый',  value: '#ff8800' },
    gray:     { name: 'Серый',      value: '#888888' },
    white:    { name: 'Белый',      value: '#ffffff' },
    navy:     { name: 'Тёмно-синий',value: '#0e3a5c' },
    red:      { name: 'Красный',    value: '#e63946' }
};

let currentTheme = 'light';
let currentBg = 'none';
let currentBgColor = 'blue';
let currentBgOpacity = 15;

// ===== SVG-генераторы (цвет подставляется) =====
function getSvgPattern(bgId, color) {
    const c = encodeURIComponent(color);

    switch (bgId) {
        case 'cats':
            return `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'><g fill='none' stroke='${c}' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M20 50 L20 30 L32 38 L42 30 L42 50 Q42 60 31 60 Q20 60 20 50 Z'/><circle cx='27' cy='46' r='1.5' fill='${c}'/><circle cx='35' cy='46' r='1.5' fill='${c}'/><g transform='translate(90 100)'><ellipse cx='0' cy='8' rx='6' ry='5'/><circle cx='-6' cy='0' r='2.5'/><circle cx='0' cy='-2' r='2.5'/><circle cx='6' cy='0' r='2.5'/></g><g transform='translate(160 30)'><path d='M0 20 L0 5 L9 11 L16 5 L16 20 Q16 28 8 28 Q0 28 0 20 Z'/><circle cx='5' cy='18' r='1.2' fill='${c}'/><circle cx='11' cy='18' r='1.2' fill='${c}'/></g><g transform='translate(50 180)'><ellipse cx='0' cy='8' rx='6' ry='5'/><circle cx='-6' cy='0' r='2.5'/><circle cx='0' cy='-2' r='2.5'/><circle cx='6' cy='0' r='2.5'/></g><g transform='translate(180 160)'><path d='M0 18 L0 6 L7 10 L13 6 L13 18 Q13 24 6.5 24 Q0 24 0 18 Z'/><circle cx='4' cy='16' r='1' fill='${c}'/><circle cx='9' cy='16' r='1' fill='${c}'/></g></g></svg>`;

        case 'paws':
            return `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><g fill='${c}'><ellipse cx='20' cy='35' rx='8' ry='6'/><circle cx='14' cy='26' r='3'/><circle cx='20' cy='24' r='3'/><circle cx='26' cy='26' r='3'/><ellipse cx='80' cy='90' rx='8' ry='6'/><circle cx='74' cy='81' r='3'/><circle cx='80' cy='79' r='3'/><circle cx='86' cy='81' r='3'/></g></svg>`;

        case 'clouds':
            return `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'><g fill='none' stroke='${c}' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M20 50 Q20 40 30 40 Q35 32 45 35 Q52 30 60 38 Q70 38 70 50 Q70 58 60 58 L30 58 Q20 58 20 50 Z'/><path d='M100 130 Q100 120 110 120 Q115 112 125 115 Q132 110 140 118 Q150 118 150 130 Q150 138 140 138 L110 138 Q100 138 100 130 Z'/></g></svg>`;

        case 'stars':
            return `<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140'><g fill='none' stroke='${c}' stroke-width='1.5' stroke-linejoin='round'><path d='M20 10 L23 18 L32 18 L25 23 L27 32 L20 27 L13 32 L15 23 L8 18 L17 18 Z'/><path d='M110 90 L112 96 L118 96 L113 100 L115 106 L110 102 L105 106 L107 100 L102 96 L108 96 Z'/></g></svg>`;

        case 'hearts':
            return `<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140'><g fill='none' stroke='${c}' stroke-width='1.5' stroke-linejoin='round'><path d='M30 30 Q30 22 38 22 Q46 22 46 30 Q46 22 54 22 Q62 22 62 30 Q62 42 46 52 Q30 42 30 30 Z'/><path d='M100 90 Q100 82 108 82 Q116 82 116 90 Q116 82 124 82 Q132 82 132 90 Q132 102 116 112 Q100 102 100 90 Z'/></g></svg>`;

       case 'rockets':
            return `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='${c}' fill-opacity='0.9'><path d='M30 90 Q30 70 40 55 Q45 45 50 55 Q60 70 60 90 L55 100 L35 100 Z'/><circle cx='45' cy='65' r='4' fill='%23ffffff'/><path d='M35 100 L30 115 L40 105 L45 115 L50 105 L60 115 L55 100 Z' fill='${c}' fill-opacity='0.6'/><path d='M100 130 Q100 110 110 95 Q115 85 120 95 Q130 110 130 130 L125 140 L105 140 Z'/><circle cx='115' cy='105' r='4' fill='%23ffffff'/><path d='M105 140 L100 155 L110 145 L115 155 L120 145 L130 155 L125 140 Z' fill='${c}' fill-opacity='0.6'/></g></svg>`;
		case 'balls':
            return `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g><circle cx='40' cy='40' r='18' fill='none' stroke='${c}' stroke-width='2'/><path d='M40 22 L46 30 L42 40 L38 40 L34 30 Z' fill='${c}'/><path d='M22 40 L30 34 M58 40 L50 34 M40 58 L40 46 M30 52 L34 46 M50 52 L46 46' stroke='${c}' stroke-width='1.5' stroke-linecap='round'/><circle cx='115' cy='115' r='18' fill='none' stroke='${c}' stroke-width='2'/><path d='M115 97 L121 105 L117 115 L113 115 L109 105 Z' fill='${c}'/><path d='M97 115 L105 109 M133 115 L125 109 M115 133 L115 121 M105 127 L109 121 M125 127 L121 121' stroke='${c}' stroke-width='1.5' stroke-linecap='round'/></g></svg>`;
        default:
            return null;
    }
}

// ===== Применение фона =====
export function applyBackground(bgId, colorId, opacity) {
    const color = BG_COLORS[colorId]?.value || '#1e8ad6';
     const opacityValue = Math.min(8, Math.max(5, opacity)) / 100; // ✅ 5-8%

    document.body.classList.remove(
        'bg-cats', 'bg-paws', 'bg-clouds', 'bg-stars', 'bg-hearts',
        'bg-rockets', 'bg-balls', 'bg-none'
    );
    document.body.classList.add(`bg-${bgId}`);

    document.body.style.setProperty('--bg-opacity', opacityValue);
    document.body.style.setProperty('--bg-color', color);

    if (bgId === 'none') {
        document.body.style.removeProperty('--bg-opacity');
        return;
    }

    const svg = getSvgPattern(bgId, color);
    if (svg) {
        // ✅ НЕ кодируем SVG — только цвет уже закодирован в getSvgPattern
        const dataUrl = `url("data:image/svg+xml,${svg}")`;
        const styleId = 'dynamic-bg-style';
        let styleEl = document.getElementById(styleId);
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = styleId;
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = `body.bg-${bgId}::after { background-image: ${dataUrl}; }`;
    }

    localStorage.setItem('murka_bg', bgId);
    localStorage.setItem('murka_bg_color', colorId);
    localStorage.setItem('murka_bg_opacity', opacity);

    eventBus.emit('bg:applied', { bgId, colorId, opacity });
    console.log(`🖼️ Фон: ${bgId}, цвет: ${colorId}, прозрачность: ${opacity}%`);
}

export function setBgColor(colorId) {
    if (BG_COLORS[colorId]) {
        currentBgColor = colorId;
        applyBackground(currentBg, colorId, currentBgOpacity);
    }
}

export function setBgOpacity(opacity) {
    currentBgOpacity = Math.min(100, Math.max(5, opacity));
    applyBackground(currentBg, currentBgColor, currentBgOpacity);
}

export function setBg(bgId) {
    if (BACKGROUNDS[bgId]) {
        currentBg = bgId;
        applyBackground(bgId, currentBgColor, currentBgOpacity);
    }
}

// ===== ТЕМЫ (как было) =====
export function initThemeService() {
    const savedTheme = localStorage.getItem('murka_theme');
    if (savedTheme && THEMES[savedTheme]) {
        currentTheme = savedTheme;
    }
    applyTheme(currentTheme);

    // ✅ Восстановить фон
    const savedBg = localStorage.getItem('murka_bg') || 'none';
    const savedBgColor = localStorage.getItem('murka_bg_color') || 'blue';
    const savedBgOpacity = parseInt(localStorage.getItem('murka_bg_opacity') || '15');

    currentBg = savedBg;
    currentBgColor = savedBgColor;
    currentBgOpacity = savedBgOpacity;

    if (savedBg !== 'none') {
        applyBackground(savedBg, savedBgColor, savedBgOpacity);
    }

    attachThemeButtons();
    eventBus.on('theme:change', setTheme);
    eventBus.on('bg:change', setBg);
    eventBus.on('bg:color', setBgColor);
    eventBus.on('bg:opacity', setBgOpacity);

    console.log('🎨 ThemeService инициализирован');
}

function attachThemeButtons() {
    setTimeout(() => {
        const buttons = {
            light:   document.getElementById('themeLightBtn'),
            dark:    document.getElementById('themeDarkBtn'),
            sky:     document.getElementById('themeSkyBtn'),
            cozy:    document.getElementById('themeCozyBtn'),
            emerald: document.getElementById('themeEmeraldBtn')
        };
        Object.entries(buttons).forEach(([key, btn]) => {
            if (btn) {
                btn.addEventListener('click', () => setTheme(key));
                updateButtonStyle(btn, key);
            }
        });
    }, 500);
}

function updateButtonStyle(btn, themeName) {
    if (!btn) return;
    const isActive = currentTheme === themeName;
    btn.style.opacity = isActive ? '1' : '0.6';
    btn.style.transform = isActive ? 'scale(1.05)' : 'scale(1)';
    btn.style.boxShadow = isActive ? '0 0 0 2px #ffd700' : 'none';
}

export function applyTheme(themeName) {
    const theme = THEMES[themeName];
    if (!theme) return;

    const link = document.getElementById('theme-link');
    if (link) link.href = theme.file;

    const allThemes = ['theme-light', 'theme-dark', 'theme-sky', 'theme-cozy', 'theme-emerald'];
    document.documentElement.classList.remove(...allThemes);
    document.body.classList.remove(...allThemes);
    document.documentElement.classList.add(`theme-${themeName}`);
    document.body.classList.add(`theme-${themeName}`);
    document.documentElement.setAttribute('data-theme', themeName);

    localStorage.setItem('murka_theme', themeName);
    currentTheme = themeName;

    const buttons = {
        light:   document.getElementById('themeLightBtn'),
        dark:    document.getElementById('themeDarkBtn'),
        sky:     document.getElementById('themeSkyBtn'),
        cozy:    document.getElementById('themeCozyBtn'),
        emerald: document.getElementById('themeEmeraldBtn')
    };
    Object.entries(buttons).forEach(([k, b]) => updateButtonStyle(b, k));

    eventBus.emit('theme:applied', themeName);
    eventBus.emit('notification:show', `🎨 Тема: «${theme.name}»`);
}

export function getTheme() { return currentTheme; }
export function setTheme(name) { if (THEMES[name]) applyTheme(name); }
export function getAvailableThemes() { return Object.entries(THEMES).map(([id, data]) => ({ id, ...data })); }
export function getAvailableBackgrounds() { return Object.entries(BACKGROUNDS).map(([id, data]) => ({ id, ...data })); }
export function getAvailableBgColors() { return Object.entries(BG_COLORS).map(([id, data]) => ({ id, ...data })); }
export function getCurrentBg() { return { bg: currentBg, color: currentBgColor, opacity: currentBgOpacity }; }