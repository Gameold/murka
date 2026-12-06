// ============================================
// js/02-core/Constants.js
// ЕДИНЫЕ КОНСТАНТЫ (импорт из конфигов)
// ============================================

// Реэкспорт всех констант из config файлов
export { VERSION, CONFIG, ACTIONS } from '../00-config/game.js';
export { LEVELS, getLevelByDays, getLevelIndex, getNextLevel, getDaysToNextLevel } from '../00-config/levels.js';
export { TASK_STATUS, REQUIRED_TASK_IDS, REWARD_CONFIG, DEATH_CONFIG } from '../00-config/tasks.js';
export { IMAGES, FALLBACK_EMOJIS } from '../00-config/assets.js';

// Дополнительные общие константы
export const APP_NAME = 'Мурка';
export const APP_VERSION = '2.0.0';

// Цветовая схема
export const COLORS = {
    primary: '#e890b0',
    primaryDark: '#d47a9e',
    secondary: '#8bc34a',
    accent: '#ffd700',
    danger: '#ff6b6b',
    success: '#58cc71',
    warning: '#ffb347'
};

// Размеры и отступы
export const BREAKPOINTS = {
    mobile: 480,
    tablet: 768,
    desktop: 1024
};

// Статусы заданий
export const TASK_STATUSES = {
    PENDING: 'pending',
    PENDING_REVIEW: 'pending_review',
    PARENT_APPROVED: 'parent_approved',
    REWARDED: 'rewarded'
};