// ============================================
// js/05-ui/components/LoadingScreen.js
// КОМПОНЕНТ ЭКРАНА ЗАГРУЗКИ
// ============================================

export class LoadingScreen {
    constructor(options = {}) {
        this.message = options.message || 'Загрузка...';
        this.showProgress = options.showProgress !== false;
        this.onComplete = options.onComplete || null;
        
        this.element = null;
        this.progressBar = null;
        this.progressText = null;
        this.progress = 0;
    }
    
    render() {
        this.element = document.createElement('div');
        this.element.id = 'loadingScreen';
        this.element.className = 'loading-screen';
        this.element.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(145deg, #fff5e8, #fce8f0);
            z-index: 100000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            transition: opacity 0.5s ease;
        `;
        
        this.element.innerHTML = `
            <div class="loading-icon" style="font-size: 80px; margin-bottom: 20px; animation: bounce 1s ease infinite;">🐱</div>
            <div class="loading-message" style="font-size: 24px; font-weight: bold; color: #e890b0; margin-bottom: 20px;">${this.message}</div>
            ${this.showProgress ? `
                <div style="width: 200px; height: 4px; background: #f0e0ea; border-radius: 4px; overflow: hidden;">
                    <div class="loading-progress-bar" style="width: 0%; height: 100%; background: #e890b0; transition: width 0.3s ease;"></div>
                </div>
                <div class="loading-progress-text" style="margin-top: 12px; font-size: 12px; color: #b87492;">0%</div>
            ` : ''}
        `;
        
        if (this.showProgress) {
            this.progressBar = this.element.querySelector('.loading-progress-bar');
            this.progressText = this.element.querySelector('.loading-progress-text');
        }
        
        document.body.appendChild(this.element);
        
        return this.element;
    }
    
    setProgress(progress) {
        this.progress = Math.min(1, Math.max(0, progress));
        if (this.progressBar) {
            this.progressBar.style.width = `${this.progress * 100}%`;
        }
        if (this.progressText) {
            this.progressText.innerText = `${Math.round(this.progress * 100)}%`;
        }
    }
    
    setMessage(message) {
        this.message = message;
        const msgEl = this.element?.querySelector('.loading-message');
        if (msgEl) msgEl.innerText = message;
    }
    
    hide() {
        if (!this.element) return;
        
        this.element.style.opacity = '0';
        setTimeout(() => {
            if (this.element && this.element.parentNode) {
                this.element.remove();
            }
            if (this.onComplete) this.onComplete();
        }, 500);
    }
    
    destroy() {
        if (this.element) {
            this.element.remove();
        }
        this.element = null;
        this.progressBar = null;
        this.progressText = null;
    }
}