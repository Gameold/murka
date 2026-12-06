// ============================================
// js/05-ui/components/Button.js
// ПЕРЕИСПОЛЬЗУЕМЫЙ КОМПОНЕНТ КНОПКИ
// ============================================

export class Button {
    constructor(options = {}) {
        this.text = options.text || '';
        this.type = options.type || 'primary'; // primary, secondary, danger, outline
        this.size = options.size || 'md'; // sm, md, lg
        this.block = options.block || false;
        this.disabled = options.disabled || false;
        this.icon = options.icon || null;
        this.onClick = options.onClick || null;
        this.className = options.className || '';
        
        this.element = null;
    }
    
    render() {
        this.element = document.createElement('button');
        this.element.className = `btn btn-${this.type} btn-${this.size} ${this.block ? 'btn-block' : ''} ${this.className}`;
        
        if (this.disabled) {
            this.element.disabled = true;
            this.element.classList.add('disabled');
        }
        
        if (this.icon) {
            const iconSpan = document.createElement('span');
            iconSpan.className = 'btn-icon';
            iconSpan.innerHTML = this.icon;
            this.element.appendChild(iconSpan);
        }
        
        const textSpan = document.createElement('span');
        textSpan.className = 'btn-text';
        textSpan.innerText = this.text;
        this.element.appendChild(textSpan);
        
        if (this.onClick) {
            this.element.addEventListener('click', this.onClick);
        }
        
        return this.element;
    }
    
    setText(text) {
        this.text = text;
        const textSpan = this.element?.querySelector('.btn-text');
        if (textSpan) textSpan.innerText = text;
    }
    
    setDisabled(disabled) {
        this.disabled = disabled;
        if (this.element) {
            this.element.disabled = disabled;
            if (disabled) {
                this.element.classList.add('disabled');
            } else {
                this.element.classList.remove('disabled');
            }
        }
    }
    
    destroy() {
        if (this.element && this.onClick) {
            this.element.removeEventListener('click', this.onClick);
        }
        this.element = null;
    }
}