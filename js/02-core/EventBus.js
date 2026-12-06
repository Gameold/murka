// ============================================
// js/02-core/EventBus.js
// ШИНА СОБЫТИЙ ДЛЯ UI-ЭФФЕКТОВ
// ============================================

class EventBus {
    constructor() {
        this._events = new Map();
        this._onceEvents = new Map();
    }

    // Подписка на событие
    on(event, callback) {
        if (!this._events.has(event)) this._events.set(event, []);
        this._events.get(event).push(callback);
        
        // Возвращаем функцию для отписки
        return () => this.off(event, callback);
    }

    // Подписка на событие (однократно)
    once(event, callback) {
        if (!this._onceEvents.has(event)) this._onceEvents.set(event, []);
        this._onceEvents.get(event).push(callback);
    }

    // Отписка
    off(event, callback) {
        const callbacks = this._events.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback);
            if (index !== -1) callbacks.splice(index, 1);
        }
        
        const onceCallbacks = this._onceEvents.get(event);
        if (onceCallbacks) {
            const index = onceCallbacks.indexOf(callback);
            if (index !== -1) onceCallbacks.splice(index, 1);
        }
    }

    // Отправка события
    emit(event, data) {
        // Обычные подписчики
        const callbacks = this._events.get(event) || [];
        callbacks.forEach(cb => {
            try {
                cb(data);
            } catch (e) {
                console.error(`Error in event handler for "${event}":`, e);
            }
        });
        
        // Однократные подписчики
        const onceCallbacks = this._onceEvents.get(event) || [];
        onceCallbacks.forEach(cb => {
            try {
                cb(data);
            } catch (e) {
                console.error(`Error in once event handler for "${event}":`, e);
            }
        });
        this._onceEvents.delete(event);
    }

    // Очистить все подписки на событие
    clear(event) {
        this._events.delete(event);
        this._onceEvents.delete(event);
    }

    // Очистить все подписки
    clearAll() {
        this._events.clear();
        this._onceEvents.clear();
    }
}

export const eventBus = new EventBus();

// Удобные алиасы для часто используемых событий
export const emit = (event, data) => eventBus.emit(event, data);
export const on = (event, callback) => eventBus.on(event, callback);
export const once = (event, callback) => eventBus.once(event, callback);