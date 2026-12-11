// ============================================
// js/02-core/Utils.js
// ВЕРСИЯ 2.1
// + getEffectiveRequiredTasks — единый источник обязательных задач
// + остальные утилиты без изменений
// ============================================

export function padZero(num, length = 2) {
    return num.toString().padStart(length, '0');
}

export function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${padZero(mins)}:${padZero(secs)}`;
}

export function pluralize(count, one, few, many) {
    if (count >= 11 && count <= 19) return many;
    const lastDigit = count % 10;
    if (lastDigit === 1) return one;
    if (lastDigit >= 2 && lastDigit <= 4) return few;
    return many;
}

export function generateId() {
    return Date.now() + '_' + Math.random().toString(36).substr(2, 8);
}

export function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

export function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

export function getNested(obj, path, defaultValue = undefined) {
    const keys = path.split('.');
    let result = obj;
    for (const key of keys) {
        if (result === undefined || result === null) return defaultValue;
        result = result[key];
    }
    return result === undefined ? defaultValue : result;
}

export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

export function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function deepMerge(target, source) {
    const result = { ...target };
    for (const key in source) {
        if (isObject(source[key]) && isObject(result[key])) {
            result[key] = deepMerge(result[key], source[key]);
        } else {
            result[key] = source[key];
        }
    }
    return result;
}

export function getWeekNumber(date = new Date()) {
    const d = new Date(date);
    const date2 = new Date(d.getFullYear(), 0, 1);
    const days = Math.floor((d - date2) / (24 * 3600 * 1000));
    return Math.ceil((days + date2.getDay()) / 7);
}

export function getMonthKey(date = new Date()) {
    return `${date.getMonth()}-${date.getFullYear()}`;
}

export function isSameDay(date1, date2) {
    return date1.toDateString() === date2.toDateString();
}

// ============================================
// ✅ НОВОЕ: единый источник обязательных задач
// ============================================

/**
 * Возвращает список ОБЯЗАТЕЛЬНЫХ задач для текущего уровня с учётом выходных.
 * Использовать ВЕЗДЕ, где проверяются обязательные задачи:
 * - renderHeader.js → areAllRequiredTasksCompleted
 * - taskHandlers.js → checkChestAvailability
 * - renderTasks.js → updateChestAvailability
 * - ModalService → getRequiredTasksForLevel
 * - main.js → areAllRequiredTasksCompletedForReset
 *
 * @param {number} streak - текущая серия дней
 * @param {boolean} isWeekend - выходной? (по умолчанию — определяется по Date)
 * @returns {string[]}
 */
export function getEffectiveRequiredTasks(streak, isWeekend = null) {
    const { getLevelByDays } = window.__levels__ || {};
    const level = getLevelByDays ? getLevelByDays(streak) : null;
    let required = level?.requiredTasks || ['brush_teeth_evening', 'feed_cat'];

    if (isWeekend === null) {
        const dayOfWeek = new Date().getDay();
        isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    }

    if (isWeekend) {
        required = required.filter(id => id !== 'pack_backpack' && id !== 'do_homework');
    }

    return required;
}