// ============================================
// js/07-pwa/KioskMode.js
// ИСПРАВЛЕННАЯ ВЕРСИЯ: код выхода в localStorage
// ============================================

import { eventBus } from '../02-core/EventBus.js';

class KioskMode {
    constructor(store) {
        this.store = store;
        this._isActive = false;
        this._pressTimer = null;
        this._exitAttempts = 0;
        this._lockTimer = null;
        this._exitCode = '4321';
        this._exitCodeSet = false;
        
        this._init();
    }

    _init() {
        // Загружаем код выхода из localStorage
        this._loadExitCode();
        
        // Проверяем, был ли включён режим
        const saved = localStorage.getItem('murka_kiosk_mode');
        if (saved === 'true') {
            this.enable();
        }
        
        eventBus.on('kiosk:toggle', () => this.toggle());
        eventBus.on('kiosk:enable', () => this.enable());
        eventBus.on('kiosk:disable', () => this.disable());
    }

    // ========== УПРАВЛЕНИЕ КОДОМ ВЫХОДА ==========
    
    _loadExitCode() {
        const saved = localStorage.getItem('murka_kiosk_exit_code');
        if (saved && /^\d{4}$/.test(saved)) {
            this._exitCode = saved;
            this._exitCodeSet = true;
            console.log('🔑 Код выхода загружен из localStorage');
        } else {
            this._exitCode = '4321';
            localStorage.setItem('murka_kiosk_exit_code', this._exitCode);
            console.log('🔑 Установлен код выхода по умолчанию: 4321');
        }
    }

    setExitCode(code) {
        if (!code || typeof code !== 'string') return false;
        
        // Проверка: только 4 цифры
        if (!/^\d{4}$/.test(code)) {
            eventBus.emit('notification:show', '❌ Код должен быть ровно 4 цифры');
            return false;
        }
        
        this._exitCode = code;
        localStorage.setItem('murka_kiosk_exit_code', code);
        this._exitCodeSet = true;
        
        eventBus.emit('notification:show', '🔑 Код выхода изменён! Запомните его.');
        console.log('🔑 Новый код выхода установлен');
        return true;
    }

    getExitCode() {
        return this._exitCode;
    }

    resetExitCode() {
        this._exitCode = '4321';
        localStorage.setItem('murka_kiosk_exit_code', '4321');
        eventBus.emit('notification:show', '🔑 Код выхода сброшен на 4321');
        return true;
    }

    // ========== ОСНОВНАЯ ЛОГИКА ==========
    
    enable() {
        if (this._isActive) return;
        
        this._isActive = true;
        localStorage.setItem('murka_kiosk_mode', 'true');
        
        this._requestFullscreen();
        this._blockNavigation();
        this._blockContextMenu();
        this._blockSelection();
        this._setupLongPressExit();
        
        eventBus.emit('notification:show', '🔒 Киоск-режим включён. Долгое нажатие (3 сек) для выхода.');
        eventBus.emit('kiosk:enabled');
    }

    disable() {
        if (!this._isActive) return;
        
        this._isActive = false;
        localStorage.removeItem('murka_kiosk_mode');
        
        this._exitFullscreen();
        this._unblockNavigation();
        this._unblockContextMenu();
        this._unblockSelection();
        
        if (this._pressTimer) {
            clearTimeout(this._pressTimer);
            this._pressTimer = null;
        }
        
        eventBus.emit('notification:show', '🔓 Киоск-режим выключен');
        eventBus.emit('kiosk:disabled');
    }

    toggle() {
        if (this._isActive) {
            this._showExitDialog();
        } else {
            this.enable();
        }
    }

    isActive() {
        return this._isActive;
    }

    // ========== ПОЛНОЭКРАННЫЙ РЕЖИМ ==========
    
    _requestFullscreen() {
        const elem = document.documentElement;
        const requestFullscreen = elem.requestFullscreen ||
                                  elem.webkitRequestFullscreen ||
                                  elem.msRequestFullscreen;
        
        if (requestFullscreen) {
            requestFullscreen.call(elem);
        }
        
        const retryFullscreen = () => {
            if (this._isActive && !document.fullscreenElement) {
                requestFullscreen?.call(elem);
            }
        };
        
        document.addEventListener('click', retryFullscreen);
        document.addEventListener('touchstart', retryFullscreen);
        this._fullscreenRetryHandler = retryFullscreen;
    }

    _exitFullscreen() {
        const exitFullscreen = document.exitFullscreen ||
                               document.webkitExitFullscreen ||
                               document.msExitFullscreen;
        if (exitFullscreen) exitFullscreen.call(document);
        
        if (this._fullscreenRetryHandler) {
            document.removeEventListener('click', this._fullscreenRetryHandler);
            document.removeEventListener('touchstart', this._fullscreenRetryHandler);
        }
    }

    // ========== БЛОКИРОВКА НАВИГАЦИИ ==========
    
    _blockNavigation() {
        history.pushState(null, null, location.href);
        
        this._popStateHandler = () => {
            if (this._isActive) {
                history.pushState(null, null, location.href);
                eventBus.emit('notification:show', '🔒 Кнопка "Назад" заблокирована');
            }
        };
        
        window.addEventListener('popstate', this._popStateHandler);
        
        this._keydownHandler = (e) => {
            if (!this._isActive) return;
            
            const blockedKeys = [
                e.key === 'F5', e.key === 'F11',
                (e.ctrlKey && e.key === 'r'),
                (e.ctrlKey && e.shiftKey && e.key === 'R'),
                (e.altKey && e.key === 'F4'),
                (e.metaKey && e.key === 'r'),
                (e.key === 'Escape' && !this._exitDialogOpen)
            ];
            
            if (blockedKeys.some(Boolean)) {
                e.preventDefault();
                eventBus.emit('notification:show', '🔒 Клавиша заблокирована');
                return false;
            }
        };
        
        window.addEventListener('keydown', this._keydownHandler);
    }

    _unblockNavigation() {
        if (this._popStateHandler) {
            window.removeEventListener('popstate', this._popStateHandler);
        }
        if (this._keydownHandler) {
            window.removeEventListener('keydown', this._keydownHandler);
        }
    }

    // ========== БЛОКИРОВКА КОНТЕКСТНОГО МЕНЮ И ВЫДЕЛЕНИЯ ==========
    
    _blockContextMenu() {
        this._contextMenuHandler = (e) => {
            if (this._isActive) {
                e.preventDefault();
                return false;
            }
        };
        document.addEventListener('contextmenu', this._contextMenuHandler);
    }

    _unblockContextMenu() {
        if (this._contextMenuHandler) {
            document.removeEventListener('contextmenu', this._contextMenuHandler);
        }
    }

    _blockSelection() {
        const style = document.createElement('style');
        style.id = 'kiosk-no-select';
        style.textContent = `
            .kiosk-no-select {
                user-select: none !important;
                -webkit-tap-highlight-color: transparent !important;
            }
        `;
        document.head.appendChild(style);
        document.body.classList.add('kiosk-no-select');
    }

    _unblockSelection() {
        const style = document.getElementById('kiosk-no-select');
        if (style) style.remove();
        document.body.classList.remove('kiosk-no-select');
    }

    // ========== ДОЛГОЕ НАЖАТИЕ ДЛЯ ВЫХОДА ==========
    
    _setupLongPressExit() {
        let pressStart = null;
        
        this._longPressStartHandler = (e) => {
            if (!this._isActive) return;
            pressStart = Date.now();
            this._pressTimer = setTimeout(() => {
                this._onLongPress();
            }, 3000);
        };
        
        this._longPressEndHandler = () => {
            if (this._pressTimer) {
                clearTimeout(this._pressTimer);
                this._pressTimer = null;
            }
            pressStart = null;
            this._exitAttempts = 0;
        };
        
        document.addEventListener('touchstart', this._longPressStartHandler);
        document.addEventListener('touchend', this._longPressEndHandler);
        document.addEventListener('touchcancel', this._longPressEndHandler);
    }

    _onLongPress() {
        if (!this._isActive) return;
        
        this._exitAttempts++;
        
        if (this._exitAttempts === 1) {
            eventBus.emit('notification:show', '🔓 Ещё 2 долгих нажатия для выхода из киоск-режима');
        } else if (this._exitAttempts === 2) {
            eventBus.emit('notification:show', '🔓 Ещё 1 долгое нажатие для выхода');
        } else if (this._exitAttempts >= 3) {
            this._showExitDialog();
        }
        
        if (this._lockTimer) clearTimeout(this._lockTimer);
        this._lockTimer = setTimeout(() => {
            this._exitAttempts = 0;
        }, 5000);
    }

    // ========== ДИАЛОГ ВЫХОДА (С ПРОВЕРКОЙ КОДА) ==========
    
    _showExitDialog() {
        this._exitDialogOpen = true;
        
        const modal = document.createElement('div');
        modal.className = 'kiosk-exit-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.95);
            z-index: 100000;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        modal.innerHTML = `
            <div style="background: white; border-radius: 48px; padding: 32px; max-width: 300px; text-align: center;">
                <div style="font-size: 48px; margin-bottom: 16px;">🔒</div>
                <h3 style="margin-bottom: 16px;">Выход из киоск-режима</h3>
                <p style="margin-bottom: 20px; color: #666;">Введите код для выхода</p>
                <input type="password" id="kioskExitCode" class="kiosk-code-input" 
                       style="width: 100%; padding: 12px; font-size: 20px; text-align: center; 
                              letter-spacing: 8px; border: 2px solid #e890b0; border-radius: 30px;
                              margin-bottom: 20px;" 
                       maxlength="4" placeholder="****" autocomplete="off" inputmode="numeric">
                <button id="kioskExitConfirm" style="background: #e890b0; color: white; border: none;
                        padding: 12px 24px; border-radius: 40px; font-weight: bold; width: 100%;">
                    Выйти
                </button>
                <button id="kioskExitCancel" style="background: #f0e0ea; color: #b87492; border: none;
                        padding: 12px 24px; border-radius: 40px; margin-top: 12px; width: 100%;">
                    Отмена
                </button>
                ${this._exitCodeSet ? `<div style="margin-top: 16px; font-size: 11px; color: #999;">Подсказка: код установлен родителем</div>` : ''}
            </div>
        `;
        
        document.body.appendChild(modal);
        
        const input = document.getElementById('kioskExitCode');
        const confirmBtn = document.getElementById('kioskExitConfirm');
        const cancelBtn = document.getElementById('kioskExitCancel');
        
        const closeModal = () => {
            this._exitDialogOpen = false;
            modal.remove();
        };
        
        const tryExit = () => {
            const enteredCode = input?.value || '';
            if (enteredCode === this._exitCode) {
                this.disable();
                closeModal();
            } else {
                eventBus.emit('notification:show', '❌ Неверный код!');
                if (input) {
                    input.value = '';
                    input.focus();
                }
                this._exitAttempts = 0;
            }
        };
        
        if (confirmBtn) confirmBtn.onclick = tryExit;
        if (cancelBtn) cancelBtn.onclick = closeModal;
        
        if (input) {
            input.onkeypress = (e) => {
                if (e.key === 'Enter') tryExit();
            };
            input.focus();
        }
        
        modal.onclick = (e) => {
            if (e.target === modal) closeModal();
        };
    }
}

export default KioskMode;