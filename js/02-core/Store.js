// ============================================
// js/02-core/Store.js
// ИСПРАВЛЕННАЯ ВЕРСИЯ 2.0
// + управление подписками (возможность отписки)
// + защита от дублирования подписок
// + очистка памяти
// + ОТЛАДКА: отслеживание изменений taskStatuses
// ============================================

class Store {
    constructor(initialState) {
        this._state = this._makeReactive(initialState);
        this._listeners = new Map();        // key → Map(subscriptionId → callback)
        this._wildcardListeners = new Map(); // subscriptionId → callback
        this._subscriptionMap = new Map();   // subscriptionId → { key, callback }
        this._nextSubscriptionId = 1;
        this._isBatching = false;
        this._batchUpdates = [];
        
        // Для отладки (только в dev-режиме)
        this._enableDebug = false;
    }

    // ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ДЛЯ РАБОТЫ С ВЛОЖЕННЫМИ КЛЮЧАМИ ==========
    
    _getNested(obj, path) {
        if (!path || path === '*') return obj;
        const keys = path.split('.');
        let current = obj;
        for (const key of keys) {
            if (current === undefined || current === null) return undefined;
            current = current[key];
        }
        return current;
    }

    _setNested(obj, path, value) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        let current = obj;
        for (const key of keys) {
            if (current[key] === undefined || current[key] === null) {
                current[key] = {};
            }
            current = current[key];
        }
        current[lastKey] = value;
        return true;
    }

    _getAllNestedKeys(obj, prefix = '') {
        let keys = [];
        for (const key in obj) {
            if (!obj.hasOwnProperty(key)) continue;
            const fullKey = prefix ? `${prefix}.${key}` : key;
            keys.push(fullKey);
            if (obj[key] && typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
                keys = keys.concat(this._getAllNestedKeys(obj[key], fullKey));
            }
        }
        return keys;
    }

    // ========== REACTIVE PROXY ==========
    
    _makeReactive(state) {
        const self = this;
        
        return new Proxy(state, {
            set(target, key, value) {
                const oldValue = target[key];
                if (oldValue === value) return true;
                
                target[key] = value;
                
                if (!self._isBatching) {
                    // Уведомляем по точному ключу
                    self._notify(key, value, oldValue);
                    
                    // Уведомляем по всем вложенным ключам (если изменился объект)
                    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        const nestedKeys = self._getAllNestedKeys(value, key);
                        for (const nestedKey of nestedKeys) {
                            self._notify(nestedKey, self._getNested(self._state, nestedKey), undefined);
                        }
                    }
                } else {
                    self._batchUpdates.push({ key, value, oldValue });
                }
                
                return true;
            }
        });
    }

    _notify(key, newValue, oldValue) {
        // Уведомляем подписчиков на конкретный ключ
        const callbacks = this._listeners.get(key);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(newValue, oldValue, this._state);
                } catch (e) {
                    console.error(`Error in store subscriber for "${key}":`, e);
                }
            });
        }
        
        // Уведомляем wildcard-подписчиков
        this._wildcardListeners.forEach(callback => {
            try {
                callback(key, newValue, oldValue, this._state);
            } catch (e) {
                console.error(`Error in wildcard subscriber:`, e);
            }
        });
        
        if (this._enableDebug) {
            console.log(`📢 Store.notify: ${key} = ${JSON.stringify(newValue).substring(0, 100)}`);
        }
    }

    // ========== ПОДПИСКА (С ВОЗМОЖНОСТЬЮ ОТПИСКИ) ==========
    
    /**
     * Подписка на изменение ключа
     * @param {string} key - ключ или "key.subkey"
     * @param {Function} callback - (newValue, oldValue, fullState) => void
     * @param {boolean} immediate - вызвать сразу с текущим значением
     * @returns {Function} unsubscribe - функция для отписки
     */
    subscribe(key, callback, immediate = true) {
        const subscriptionId = this._nextSubscriptionId++;
        
        // Оборачиваем колбэк для хранения ID
        const wrappedCallback = (...args) => callback(...args);
        wrappedCallback._subscriptionId = subscriptionId;
        
        // Сохраняем в соответствующую мапу
        if (key === '*') {
            this._wildcardListeners.set(subscriptionId, wrappedCallback);
        } else {
            if (!this._listeners.has(key)) {
                this._listeners.set(key, new Map());
            }
            this._listeners.get(key).set(subscriptionId, wrappedCallback);
        }
        
        this._subscriptionMap.set(subscriptionId, { key, callback: wrappedCallback });
        
        if (this._enableDebug) {
            console.log(`🔗 Store.subscribe: ${key} (id=${subscriptionId})`);
        }
        
        // Вызываем сразу с текущим значением
        if (immediate) {
            const value = this.get(key);
            try {
                callback(value, value, this._state);
            } catch (e) {
                console.error(`Error in immediate subscriber for "${key}":`, e);
            }
        }
        
        // Возвращаем функцию отписки
        return () => this.unsubscribe(subscriptionId);
    }

    /**
     * Подписка на все изменения
     * @param {Function} callback - (key, newValue, oldValue, fullState) => void
     * @param {boolean} immediate - вызвать сразу
     * @returns {Function} unsubscribe
     */
    subscribeAll(callback, immediate = false) {
        return this.subscribe('*', callback, immediate);
    }

    /**
     * Подписка с автоматической отпиской при вызове cleanup
     * @param {string} key 
     * @param {Function} callback 
     * @param {Array} cleanupArray - массив, в который добавится функция отписки
     * @returns {Function} unsubscribe
     */
    subscribeWithCleanup(key, callback, cleanupArray) {
        const unsubscribe = this.subscribe(key, callback);
        if (cleanupArray && Array.isArray(cleanupArray)) {
            cleanupArray.push(unsubscribe);
        }
        return unsubscribe;
    }

    // ========== ОТПИСКА ==========
    
    /**
     * Отписка по ID подписки
     * @param {number} subscriptionId
     * @returns {boolean} успешно ли
     */
    unsubscribe(subscriptionId) {
        const sub = this._subscriptionMap.get(subscriptionId);
        if (!sub) {
            if (this._enableDebug) {
                console.warn(`Store.unsubscribe: subscription ${subscriptionId} not found`);
            }
            return false;
        }
        
        const { key } = sub;
        
        if (key === '*') {
            this._wildcardListeners.delete(subscriptionId);
        } else {
            const listeners = this._listeners.get(key);
            if (listeners) {
                listeners.delete(subscriptionId);
                if (listeners.size === 0) {
                    this._listeners.delete(key);
                }
            }
        }
        
        this._subscriptionMap.delete(subscriptionId);
        
        if (this._enableDebug) {
            console.log(`🔓 Store.unsubscribe: ${key} (id=${subscriptionId})`);
        }
        
        return true;
    }

    /**
     * Отписка по колбэку (ищет все подписки с этим колбэком)
     * @param {Function} callback
     * @returns {number} количество отписок
     */
    unsubscribeByCallback(callback) {
        let count = 0;
        const toRemove = [];
        
        for (const [id, sub] of this._subscriptionMap.entries()) {
            if (sub.callback === callback) {
                toRemove.push(id);
            }
        }
        
        for (const id of toRemove) {
            if (this.unsubscribe(id)) count++;
        }
        
        return count;
    }

    /**
     * Отписка всех подписчиков на ключ
     * @param {string} key
     * @returns {number} количество отписок
     */
    unsubscribeAll(key) {
        let count = 0;
        const toRemove = [];
        
        for (const [id, sub] of this._subscriptionMap.entries()) {
            if (sub.key === key) {
                toRemove.push(id);
            }
        }
        
        for (const id of toRemove) {
            if (this.unsubscribe(id)) count++;
        }
        
        return count;
    }

    /**
     * Полная очистка всех подписок
     */
    clearAllSubscriptions() {
        this._listeners.clear();
        this._wildcardListeners.clear();
        this._subscriptionMap.clear();
        
        if (this._enableDebug) {
            console.log('🧹 Store: все подписки очищены');
        }
    }

    // ========== ПОЛУЧЕНИЕ ДАННЫХ ==========
    
    get(key) {
        if (key.includes('.')) {
            return this._getNested(this._state, key);
        }
        return this._state[key];
    }

    getState() {
        return { ...this._state };
    }

    // ========== УСТАНОВКА ДАННЫХ ==========
    
    set(key, value) {
        // 🚨 ОТЛАДКА: Следим за изменениями taskStatuses
        if (key === 'taskStatuses' || key.startsWith('taskStatuses.')) {
            console.warn('🚨 КТО-ТО МЕНЯЕТ TASKSTATUSES! Новое значение:', value);
            console.trace('Стек вызовов:'); // Покажет, какой файл и строка это вызвали
        }

        if (key.includes('.')) {
            const oldValue = this.get(key);
            if (oldValue === value) return;
            this._setNested(this._state, key, value);
            if (!this._isBatching) {
                this._notify(key, value, oldValue);
            } else {
                this._batchUpdates.push({ key, value, oldValue });
            }
        } else {
            this._state[key] = value;
        }
    }

    batch(updates) {
        this._isBatching = true;
        this._batchUpdates = [];
        
        for (const [key, value] of Object.entries(updates)) {
            if (key.includes('.')) {
                const oldValue = this.get(key);
                this._setNested(this._state, key, value);
                this._batchUpdates.push({ key, value, oldValue });
            } else {
                const oldValue = this._state[key];
                this._state[key] = value;
                this._batchUpdates.push({ key, value, oldValue });
            }
        }
        
        this._isBatching = false;
        
        for (const { key, value, oldValue } of this._batchUpdates) {
            this._notify(key, value, oldValue);
        }
        this._batchUpdates = [];
    }

    setState(newState) {
        this._isBatching = true;
        this._batchUpdates = [];
        
        const updateRecursive = (target, source, prefix = '') => {
            for (const key in source) {
                if (!source.hasOwnProperty(key)) continue;
                
                const fullKey = prefix ? `${prefix}.${key}` : key;
                const oldValue = this._getNested(target, key);
                const newValue = source[key];
                
                if (oldValue === newValue) continue;
                
                if (typeof newValue === 'object' && newValue !== null && !Array.isArray(newValue)) {
                    if (!target[key]) target[key] = {};
                    updateRecursive(target[key], newValue, fullKey);
                } else {
                    if (prefix) {
                        this._setNested(this._state, fullKey, newValue);
                    } else {
                        this._state[key] = newValue;
                    }
                    this._batchUpdates.push({ key: fullKey, value: newValue, oldValue });
                }
            }
        };
        
        updateRecursive(this._state, newState);
        
        this._isBatching = false;
        
        for (const { key, value, oldValue } of this._batchUpdates) {
            this._notify(key, value, oldValue);
        }
        this._batchUpdates = [];
    }

    // ========== УТИЛИТЫ ==========
    
    /**
     * Включить/выключить отладочный режим
     */
    setDebug(enabled) {
        this._enableDebug = enabled;
        if (enabled) {
            console.log('🐛 Store debug mode enabled');
            console.log(`  Активных подписок: ${this._subscriptionMap.size}`);
        }
    }

    /**
     * Получить статистику подписок
     */
    getSubscriptionStats() {
        const stats = {
            total: this._subscriptionMap.size,
            byKey: {},
            wildcard: this._wildcardListeners.size
        };
        
        for (const [key, listeners] of this._listeners.entries()) {
            stats.byKey[key] = listeners.size;
        }
        
        return stats;
    }

    /**
     * Сбросить состояние (для тестов)
     */
    reset(newInitialState) {
        this.clearAllSubscriptions();
        this._state = this._makeReactive(newInitialState);
        this._nextSubscriptionId = 1;
    }
}

export default Store;