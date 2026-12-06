// ============================================
// js/04-services/NetworkService.js
// СЕРВИС ОБРАБОТКИ ОШИБОК СЕТИ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

class NetworkService {
    constructor(store) {
        this.store = store;
        this.isOnline = navigator.onLine;
        this.offlineQueue = [];
        this.reconnectAttempts = 0;
        self.maxReconnectAttempts = 5;
        self.reconnectDelay = 3000;
        
        this._init();
    }

    _init() {
        // Подписка на события сети
        window.addEventListener('online', () => this._handleOnline());
        window.addEventListener('offline', () => this._handleOffline());
        
        // Периодическая проверка соединения с Firebase
        setInterval(() => this._checkFirebaseConnection(), 30000);
        
        // Принудительная проверка при старте
        setTimeout(() => this._checkFirebaseConnection(), 3000);
        
        // Показываем статус при старте
        if (!this.isOnline) {
            this._showOfflineWarning();
        }
        
        console.log(`🌐 NetworkService инициализирован (online: ${this.isOnline})`);
    }

    // ========== ОБРАБОТЧИКИ СОБЫТИЙ ==========
    
    _handleOnline() {
        console.log('🌐 Соединение восстановлено');
        this.isOnline = true;
        this.reconnectAttempts = 0;
        
        // Скрываем офлайн-баннер
        this._hideOfflineBanner();
        
        // Показываем уведомление
        eventBus.emit('notification:show', '🌐 Соединение восстановлено! Данные синхронизируются...');
        
        // Проверяем Firebase
        this._checkFirebaseConnection();
        
        // Отправляем отложенные запросы
        this._flushOfflineQueue();
        
        // Уведомляем другие модули
        eventBus.emit('network:online');
    }

    _handleOffline() {
        console.log('🌐 Соединение потеряно');
        this.isOnline = false;
        
        // Показываем баннер
        this._showOfflineWarning();
        
        // Уведомление
        eventBus.emit('notification:show', '📡 Нет интернета. Данные сохранятся локально и синхронизируются позже.');
        
        // Уведомляем другие модули
        eventBus.emit('network:offline');
    }

    // ========== ПРОВЕРКА СОЕДИНЕНИЯ С FIREBASE ==========
    
async _checkFirebaseConnection() {
    if (!this.isOnline) return false;
    
    const db = window.firebase?.database?.();
    if (!db) return false;
    
    try {
        const response = await fetch('https://murpaner-default-rtdb.europe-west1.firebasedatabase.app/.json?shallow=true', {
            method: 'GET'
        });
        
        // 401 = Firebase ответил (сеть работает, доступ закрыт — это норма)
        if (response.status === 401) {
            return true;
        }
        
        return response.ok;
    } catch (error) {
        console.warn('🌐 Ошибка подключения к Firebase:', error.message);
        return false;
    }
}

    // ========== UI УВЕДОМЛЕНИЯ ==========
    
    _showOfflineWarning() {
        // Удаляем старый баннер
        this._hideOfflineBanner();
        
        // Создаём новый
        const banner = document.createElement('div');
        banner.id = 'offlineBanner';
        banner.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            background: linear-gradient(135deg, #ff9800, #f57c00);
            color: white;
            text-align: center;
            padding: 8px 16px;
            font-size: 12px;
            font-weight: 500;
            z-index: 100000;
            transform: translateY(-100%);
            transition: transform 0.3s ease;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        `;
        banner.innerHTML = `
            📡 НЕТ ИНТЕРНЕТА 
            <span style="opacity: 0.7; margin-left: 8px;">Данные сохраняются локально</span>
            <button id="offlineDismissBtn" style="
                background: rgba(255,255,255,0.2);
                border: none;
                color: white;
                border-radius: 20px;
                padding: 2px 12px;
                margin-left: 12px;
                cursor: pointer;
                font-size: 11px;
            ">✕</button>
        `;
        
        document.body.appendChild(banner);
        
        // Анимация появления
        setTimeout(() => {
            banner.style.transform = 'translateY(0)';
        }, 10);
        
        // Кнопка закрытия
        const dismissBtn = document.getElementById('offlineDismissBtn');
        if (dismissBtn) {
            dismissBtn.onclick = () => this._hideOfflineBanner();
        }
        
        // Автоматическое скрытие через 10 секунд
        setTimeout(() => {
            this._hideOfflineBanner();
        }, 10000);
    }

    _hideOfflineBanner() {
        const banner = document.getElementById('offlineBanner');
        if (banner) {
            banner.style.transform = 'translateY(-100%)';
            setTimeout(() => banner.remove(), 300);
        }
    }

    _showFirebaseError() {
        // Показываем только если интернет есть (иначе и так понятно)
        if (!this.isOnline) return;
        
        const existing = document.getElementById('firebaseErrorBanner');
        if (existing) return;
        
        const banner = document.createElement('div');
        banner.id = 'firebaseErrorBanner';
        banner.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.85);
            color: #ffaa66;
            padding: 10px 20px;
            border-radius: 40px;
            font-size: 12px;
            z-index: 100000;
            display: flex;
            gap: 12px;
            align-items: center;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        `;
        banner.innerHTML = `
            <span>⚠️</span>
            <span>Не удалось подключиться к облачному сохранению</span>
            <button id="firebaseRetryBtn" style="
                background: #e890b0;
                color: white;
                border: none;
                border-radius: 30px;
                padding: 4px 12px;
                cursor: pointer;
                font-size: 11px;
            ">Повторить</button>
            <button id="firebaseDismissBtn" style="
                background: none;
                border: none;
                color: #aaa;
                cursor: pointer;
                font-size: 16px;
            ">✕</button>
        `;
        
        document.body.appendChild(banner);
        
        const retryBtn = document.getElementById('firebaseRetryBtn');
        const dismissBtn = document.getElementById('firebaseDismissBtn');
        
        if (retryBtn) {
            retryBtn.onclick = () => {
                banner.remove();
                this._checkFirebaseConnection();
            };
        }
        
        if (dismissBtn) {
            dismissBtn.onclick = () => banner.remove();
        }
        
        // Автоматическое исчезновение через 8 секунд
        setTimeout(() => {
            if (banner.parentNode) banner.remove();
        }, 8000);
    }

    // ========== ОФЛАЙН-ОЧЕРЕДЬ ==========
    
    addToOfflineQueue(action, data) {
        this.offlineQueue.push({
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 6),
            action: action,
            data: data,
            timestamp: Date.now()
        });
        
        // Ограничиваем размер очереди (макс 50)
        if (this.offlineQueue.length > 50) {
            this.offlineQueue = this.offlineQueue.slice(-50);
        }
        
        // Сохраняем в localStorage
        this._saveOfflineQueue();
        
        console.log(`📦 Добавлено в офлайн-очередь: ${action}, всего: ${this.offlineQueue.length}`);
    }

    async _flushOfflineQueue() {
        if (this.offlineQueue.length === 0) return;
        if (!this.isOnline) return;
        
        // Проверяем Firebase доступность
        const isFirebaseAvailable = await this._checkFirebaseConnection();
        if (!isFirebaseAvailable) return;
        
        console.log(`📦 Отправка ${this.offlineQueue.length} отложенных действий...`);
        eventBus.emit('notification:show', `☁️ Синхронизация (${this.offlineQueue.length})...`);
        
        const successful = [];
        
        for (let i = 0; i < this.offlineQueue.length; i++) {
            const item = this.offlineQueue[i];
            try {
                // Эмитим событие для обработки
                eventBus.emit(`offline:${item.action}`, item.data);
                successful.push(i);
            } catch (e) {
                console.warn(`Не удалось обработать действие ${item.action}:`, e);
            }
        }
        
        // Удаляем успешные
        this.offlineQueue = this.offlineQueue.filter((_, index) => !successful.includes(index));
        this._saveOfflineQueue();
        
        if (this.offlineQueue.length === 0) {
            eventBus.emit('notification:show', '✅ Все данные синхронизированы!');
        } else {
            eventBus.emit('notification:show', `⚠️ Синхронизировано ${successful.length}. Осталось: ${this.offlineQueue.length}`);
        }
    }

    _saveOfflineQueue() {
        try {
            localStorage.setItem('murka_offline_queue', JSON.stringify(this.offlineQueue));
        } catch (e) {
            console.warn('Не удалось сохранить офлайн-очередь:', e);
        }
    }

    _loadOfflineQueue() {
        try {
            const saved = localStorage.getItem('murka_offline_queue');
            if (saved) {
                this.offlineQueue = JSON.parse(saved);
                console.log(`📦 Загружено ${this.offlineQueue.length} отложенных действий`);
            }
        } catch (e) {
            console.warn('Не удалось загрузить офлайн-очередь:', e);
            this.offlineQueue = [];
        }
    }

    // ========== ПУБЛИЧНЫЕ МЕТОДЫ ==========
    
    isConnected() {
        return this.isOnline;
    }

    async waitForConnection(maxWaitMs = 30000) {
        if (this.isOnline) return true;
        
        return new Promise((resolve) => {
            const startTime = Date.now();
            
            const checkInterval = setInterval(() => {
                if (this.isOnline) {
                    clearInterval(checkInterval);
                    clearTimeout(timeout);
                    resolve(true);
                } else if (Date.now() - startTime > maxWaitMs) {
                    clearInterval(checkInterval);
                    clearTimeout(timeout);
                    resolve(false);
                }
            }, 500);
            
            const timeout = setTimeout(() => {
                clearInterval(checkInterval);
                resolve(false);
            }, maxWaitMs);
        });
    }

    // ========== УНИЧТОЖЕНИЕ ==========
    
    destroy() {
        window.removeEventListener('online', this._handleOnline);
        window.removeEventListener('offline', this._handleOffline);
    }
}

export default NetworkService;