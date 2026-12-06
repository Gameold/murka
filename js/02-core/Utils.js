// ============================================
// js/02-core/Utils.js
// ОБЩИЕ УТИЛИТЫ
// ============================================

/**
 * Форматирование числа с ведущим нулём
 */
export function padZero(num, length = 2) {
    return num.toString().padStart(length, '0');
}

/**
 * Форматирование времени (секунды → мм:сс)
 */
export function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${padZero(mins)}:${padZero(secs)}`;
}

/**
 * Склонение слов (1 день, 2 дня, 5 дней)
 */
export function pluralize(count, one, few, many) {
    if (count >= 11 && count <= 19) return many;
    const lastDigit = count % 10;
    if (lastDigit === 1) return one;
    if (lastDigit >= 2 && lastDigit <= 4) return few;
    return many;
}

/**
 * Генерация уникального ID
 */
export function generateId() {
    return Date.now() + '_' + Math.random().toString(36).substr(2, 8);
}

/**
 * Задержка (promise)
 */
export function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Дебаунс (задержка вызова функции)
 */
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

/**
 * Троттлинг (ограничение частоты вызовов)
 */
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

/**
 * Безопасное получение вложенного свойства
 */
export function getNested(obj, path, defaultValue = undefined) {
    const keys = path.split('.');
    let result = obj;
    for (const key of keys) {
        if (result === undefined || result === null) return defaultValue;
        result = result[key];
    }
    return result === undefined ? defaultValue : result;
}

/**
 * Глубокое клонирование объекта
 */
export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Проверка, является ли значение объектом
 */
export function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Объединение объектов (рекурсивное)
 */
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

/**
 * Получение номера недели
 */
export function getWeekNumber(date = new Date()) {
    const d = new Date(date);
    const date2 = new Date(d.getFullYear(), 0, 1);
    const days = Math.floor((d - date2) / (24 * 3600 * 1000));
    return Math.ceil((days + date2.getDay()) / 7);
}

/**
 * Получение ключа месяца (MM-YYYY)
 */
export function getMonthKey(date = new Date()) {
    return `${date.getMonth()}-${date.getFullYear()}`;
}

/**
 * Проверка, тот же день
 */
export function isSameDay(date1, date2) {
    return date1.toDateString() === date2.toDateString();
}