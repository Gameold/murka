// ============================================
// js/05-ui/components/Toast.js
// КОМПОНЕНТ ВСПЛЫВАЮЩИХ УВЕДОМЛЕНИЙ
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

class ToastManager {
    constructor() {
        this.container = null;
        this.queue = [];
        this.isShowing = false;
        this.defaultDuration = 2000;
        
        this.init();
    }
    
    init() {
        this.container = document.createElement('div');
        this.container.id = 'toast-container';
        this.container.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 10000;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            pointer-events: none;
        `;
        document.body.appendChild(this.container);
        
        eventBus.on('toast:show', (options) => this.show(options));
        eventBus.on('notification:show', (message) => this.show({ message, type: 'info' }));
    }
    
    show(options) {
        const message = typeof options === 'string' ? options : options.message;
        const type = options.type || 'info';
        const duration = options.duration || this.defaultDuration;
        
        this.queue.push({ message, type, duration });
        this.processQueue();
    }
    
    processQueue() {
        if (this.isShowing || this.queue.length === 0) return;
        
        this.isShowing = true;
        const { message, type, duration } = this.queue.shift();
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.style.cssText = `
            background: rgba(0, 0, 0, 0.85);
            backdrop-filter: blur(8px);
            color: white;
            padding: 10px 20px;
            border-radius: 40px;
            font-size: 13px;
            font-weight: 500;
            text-align: center;
            max-width: 85%;
            word-wrap: break-word;
            animation: slideUp 0.3s ease;
            pointer-events: none;
        `;
        
        if (type === 'success') {
            toast.style.background = 'rgba(76, 175, 80, 0.9)';
        } else if (type === 'error') {
            toast.style.background = 'rgba(244, 67, 54, 0.9)';
        } else if (type === 'warning') {
            toast.style.background = 'rgba(255, 152, 0, 0.9)';
        }
        
        toast.innerHTML = message;
        this.container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(20px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => {
                toast.remove();
                this.isShowing = false;
                this.processQueue();
            }, 300);
        }, duration);
    }
    
    success(message, duration) {
        this.show({ message, type: 'success', duration });
    }
    
    error(message, duration) {
        this.show({ message, type: 'error', duration });
    }
    
    warning(message, duration) {
        this.show({ message, type: 'warning', duration });
    }
    
    info(message, duration) {
        this.show({ message, type: 'info', duration });
    }
}

export const toast = new ToastManager();