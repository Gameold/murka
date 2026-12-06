// ============================================
// js/05-ui/components/ProgressBar.js
// ПЕРЕИСПОЛЬЗУЕМЫЙ КОМПОНЕНТ ПОЛОСКИ ПРОГРЕССА
// ============================================

export class ProgressBar {
    constructor(options = {}) {
        this.value = options.value || 0;
        this.max = options.max || 100;
        this.type = options.type || 'default'; // default, hunger, happiness, energy, clean
        this.size = options.size || 'md'; // sm, md, lg
        this.showLabel = options.showLabel || false;
        this.label = options.label || '';
        
        this.element = null;
        this.fillElement = null;
        this.labelElement = null;
    }
    
    render() {
        this.element = document.createElement('div');
        this.element.className = `progress progress-${this.size}`;
        
        if (this.showLabel && this.label) {
            this.labelElement = document.createElement('div');
            this.labelElement.className = 'progress-label';
            this.labelElement.innerHTML = `<span>${this.label}</span><span>${Math.floor(this.value)}%</span>`;
            this.element.appendChild(this.labelElement);
        }
        
        const barBg = document.createElement('div');
        barBg.className = 'progress-bg';
        
        this.fillElement = document.createElement('div');
        this.fillElement.className = `progress-fill ${this.type !== 'default' ? this.type : ''}`;
        this.fillElement.style.width = `${(this.value / this.max) * 100}%`;
        
        barBg.appendChild(this.fillElement);
        this.element.appendChild(barBg);
        
        return this.element;
    }
    
    setValue(value) {
        this.value = Math.min(this.max, Math.max(0, value));
        if (this.fillElement) {
            this.fillElement.style.width = `${(this.value / this.max) * 100}%`;
        }
        if (this.labelElement) {
            const span = this.labelElement.querySelector('span:last-child');
            if (span) span.innerText = `${Math.floor(this.value)}%`;
        }
    }
    
    setMax(max) {
        this.max = max;
        this.setValue(this.value);
    }
    
    destroy() {
        this.element = null;
        this.fillElement = null;
        this.labelElement = null;
    }
}