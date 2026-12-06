// ============================================
// js/05-ui/components/Modal.js
// ПЕРЕИСПОЛЬЗУЕМЫЙ КОМПОНЕНТ МОДАЛЬНОГО ОКНА
// ============================================

export class Modal {
    constructor(options = {}) {
        this.id = options.id || `modal_${Date.now()}`;
        this.title = options.title || '';
        this.content = options.content || '';
        this.closeOnOverlay = options.closeOnOverlay !== false;
        this.onClose = options.onClose || null;
        this.onOpen = options.onOpen || null;
        
        this.element = null;
        this.isOpen = false;
    }
    
    render() {
        if (document.getElementById(this.id)) return;
        
        this.element = document.createElement('div');
        this.element.id = this.id;
        this.element.className = 'modal';
        
        this.element.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <span class="modal-title">${this.title}</span>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    ${this.content}
                </div>
                <div class="modal-footer">
                    <button class="modal-btn modal-close-btn">Закрыть</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(this.element);
        
        // Обработчики закрытия
        const closeBtns = this.element.querySelectorAll('.modal-close, .modal-close-btn');
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => this.close());
        });
        
        if (this.closeOnOverlay) {
            this.element.addEventListener('click', (e) => {
                if (e.target === this.element) this.close();
            });
        }
        
        return this.element;
    }
    
    setContent(content) {
        this.content = content;
        const body = this.element?.querySelector('.modal-body');
        if (body) body.innerHTML = content;
    }
    
    open() {
        if (!this.element) this.render();
        this.element.classList.add('active');
        this.isOpen = true;
        if (this.onOpen) this.onOpen();
    }
    
    close() {
        if (this.element) {
            this.element.classList.remove('active');
        }
        this.isOpen = false;
        if (this.onClose) this.onClose();
    }
    
    destroy() {
        if (this.element) {
            this.element.remove();
        }
        this.element = null;
    }
}