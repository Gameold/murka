// ============================================
// js/08-locales/index.js
// МЕНЕДЖЕР ЛОКАЛИЗАЦИИ
// ============================================

import ru from './ru.json';
import en from './en.json';
import kk from './kk.json';

const locales = { ru, en, kk };
let currentLocale = 'ru';

export function initLocales() {
    const saved = localStorage.getItem('murka_locale');
    if (saved && locales[saved]) {
        currentLocale = saved;
    }
    return currentLocale;
}

export function t(key, params = {}) {
    let text = locales[currentLocale][key] || locales['ru'][key] || key;
    
    // Замена параметров {{name}}
    Object.keys(params).forEach(param => {
        text = text.replace(new RegExp(`{{${param}}}`, 'g'), params[param]);
    });
    
    return text;
}

export function setLocale(locale) {
    if (locales[locale]) {
        currentLocale = locale;
        localStorage.setItem('murka_locale', locale);
        document.dispatchEvent(new CustomEvent('locale:changed', { detail: { locale } }));
        return true;
    }
    return false;
}

export function getCurrentLocale() {
    return currentLocale;
}

export function getAvailableLocales() {
    return Object.keys(locales);
}