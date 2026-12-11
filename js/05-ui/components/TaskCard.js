// ============================================
// js/05-ui/components/TaskCard.js
// КОМПОНЕНТ КАРТОЧКИ ЗАДАНИЯ
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

const STATUS = {
    PENDING: 'pending',
    PENDING_REVIEW: 'pending_review',
    PARENT_APPROVED: 'parent_approved',
    REWARDED: 'rewarded'
};

export class TaskCard {
    constructor(task, store, options = {}) {
        this.task = task;
        this.store = store;
        this.taskId = `${task.type}_${task.id}`;
        this.element = null;
        this.isDestroyed = false;
        this.parentModeActive = options.parentModeActive || false;
        
        this.handleMark = this.handleMark.bind(this);
        this.handleApprove = this.handleApprove.bind(this);
        this.handleParentUndo = this.handleParentUndo.bind(this);
        this.handleChildUndo = this.handleChildUndo.bind(this);
        this.handleCollect = this.handleCollect.bind(this);
        this.handleCallParent = this.handleCallParent.bind(this);
        this.handleIconClick = this.handleIconClick.bind(this);
    }
    
    getStatus() {
        const taskStatuses = this.store.get('taskStatuses') || {};
        const statusData = taskStatuses[this.taskId];
        
        if (!statusData) {
            return { status: STATUS.PENDING, rewardReady: null };
        }
        if (typeof statusData === 'string') {
            return { status: statusData, rewardReady: null };
        }
        return {
            status: statusData.status || STATUS.PENDING,
            rewardReady: statusData.rewardReady || null
        };
    }
    
    render() {
        if (this.isDestroyed) return null;
        
        const { status, rewardReady } = this.getStatus();
        const isRequired = this.task.required || false;
        const isPendingReview = status === STATUS.PENDING_REVIEW;
        const isParentApproved = status === STATUS.PARENT_APPROVED;
        const isRewarded = status === STATUS.REWARDED;
        const parentModeActive = this.store.get('parentModeActive') || false;
        
        let bgColor = '';
        let typeColor = '';
        
        if (isRequired) {
            bgColor = 'linear-gradient(135deg, rgba(255,215,0,0.2), rgba(255,215,0,0.08))';
            typeColor = '#8b5a2e';
        } else {
            switch(this.task.type) {
                case 'daily':
                    bgColor = 'linear-gradient(135deg, rgba(232,144,176,0.12), rgba(232,144,176,0.04))';
                    typeColor = '#d47a9e';
                    break;
                case 'weekly':
                    bgColor = 'linear-gradient(135deg, rgba(139,195,74,0.12), rgba(139,195,74,0.04))';
                    typeColor = '#6a9c2e';
                    break;
                case 'monthly':
                    bgColor = 'linear-gradient(135deg, rgba(255,179,71,0.12), rgba(255,179,71,0.04))';
                    typeColor = '#e8900c';
                    break;
                default:
                    bgColor = 'linear-gradient(135deg, rgba(184,116,146,0.1), rgba(184,116,146,0.03))';
                    typeColor = '#b87492';
            }
        }
        
        let finalBgColor = bgColor;
        let borderLeft = '';
        
        if (isPendingReview) {
            finalBgColor = 'linear-gradient(135deg, rgba(255,215,0,0.25), rgba(255,215,0,0.1))';
            borderLeft = '6px solid #ffd700';
        } else if (isRequired) {
            borderLeft = '6px solid #ffd700';
        } else {
            switch(this.task.type) {
                case 'daily': borderLeft = '6px solid #e890b0'; break;
                case 'weekly': borderLeft = '6px solid #8bc34a'; break;
                case 'monthly': borderLeft = '6px solid #ffb347'; break;
                default: borderLeft = '6px solid #b87492';
            }
        }
        
        if (isRewarded) return null;
        if (parentModeActive && isParentApproved) return null;
        
        this.element = document.createElement('div');
        this.element.className = `task-card ${isPendingReview ? 'pending-review' : ''} ${isRequired ? 'required' : ''}`;
        this.element.dataset.taskId = this.taskId;
        this.element.dataset.taskType = this.task.type;
        this.element.style.background = finalBgColor;
        this.element.style.borderLeft = borderLeft;
        
        let statusHtml = this.getStatusHtml(status, isPendingReview, isParentApproved, parentModeActive, rewardReady);
        
        this.element.innerHTML = `
            <div class="task-left">
                <span class="task-icon" data-task-name="${this.task.name}">${this.task.icon}</span>
                <span class="task-name" style="color: ${typeColor};">${this.task.name}${isRequired ? '<span class="required-badge">🔒</span>' : ''}</span>
                <span class="task-reward">+${this.task.reward}💎</span>
            </div>
            <div class="task-actions">${statusHtml}</div>
        `;
        
        this.attachEvents();
        return this.element;
    }
    
    getStatusHtml(status, isPendingReview, isParentApproved, parentModeActive, rewardReady) {
        if (isPendingReview) {
            if (parentModeActive) {
                return `
                    <div style="display:flex; gap:8px;">
                        <div class="undo-btn" data-action="parentUndo" title="Отклонить">✗</div>
                        <div class="task-status approve-btn" data-action="approve" title="Подтвердить">✔️</div>
                    </div>
                `;
            } else {
                return `
                    <div style="display:flex; gap:8px;">
                        <div class="undo-task-btn" data-action="childUndo" title="Отменить">✖</div>
                        <div class="task-status hourglass" data-action="callParent" title="Позвать родителя">⏳</div>
                    </div>
                `;
            }
        }
        
        if (isParentApproved && !parentModeActive) {
            const rewardValue = rewardReady || this.task.reward;
            return `<div class="task-status diamond-ready" data-action="collect" title="Забрать ${rewardValue}💎">💎</div>`;
        }
        
        return `<div class="task-status circle-pending" data-action="mark" title="Отметить как выполненное"></div>`;
    }
    
    attachEvents() {
        if (!this.element) return;
        
        const iconSpan = this.element.querySelector('.task-icon');
        if (iconSpan) {
            iconSpan.addEventListener('click', this.handleIconClick);
        }
        
        const markBtn = this.element.querySelector('[data-action="mark"]');
        if (markBtn) markBtn.addEventListener('click', this.handleMark);
        
        const approveBtn = this.element.querySelector('[data-action="approve"]');
        if (approveBtn) approveBtn.addEventListener('click', this.handleApprove);
        
        const parentUndoBtn = this.element.querySelector('[data-action="parentUndo"]');
        if (parentUndoBtn) parentUndoBtn.addEventListener('click', this.handleParentUndo);
        
        const childUndoBtn = this.element.querySelector('[data-action="childUndo"]');
        if (childUndoBtn) childUndoBtn.addEventListener('click', this.handleChildUndo);
        
        const collectBtn = this.element.querySelector('[data-action="collect"]');
        if (collectBtn) collectBtn.addEventListener('click', this.handleCollect);
        
        const callParentBtn = this.element.querySelector('[data-action="callParent"]');
        if (callParentBtn) callParentBtn.addEventListener('click', this.handleCallParent);
    }
    
    handleMark(e) {
        e.stopPropagation();
        if (this.isDestroyed) return;
        eventBus.emit('task:mark', { taskId: this.taskId, task: this.task });
    }
    
    handleApprove(e) {
        e.stopPropagation();
        if (this.isDestroyed) return;
        eventBus.emit('task:approve', { taskId: this.taskId, task: this.task });
    }
    
    handleParentUndo(e) {
        e.stopPropagation();
        if (this.isDestroyed) return;
        eventBus.emit('task:parentUndo', { taskId: this.taskId });
    }
    
    handleChildUndo(e) {
        e.stopPropagation();
        if (this.isDestroyed) return;
        eventBus.emit('task:childUndo', { taskId: this.taskId });
    }
    
    handleCollect(e) {
        e.stopPropagation();
        if (this.isDestroyed) return;
        eventBus.emit('task:collect', { taskId: this.taskId, task: this.task });
    }
    
    handleCallParent(e) {
        e.stopPropagation();
        if (this.isDestroyed) return;
        eventBus.emit('parent:enter');
    }
    
    handleIconClick(e) {
        e.stopPropagation();
        if (this.isDestroyed) return;
        eventBus.emit('modal:open', 'hint', { 
            taskName: this.task.name, 
            taskIcon: this.task.icon,
            taskDescription: this.task.description || this.getDefaultHint(this.task)
        });
    }

    getDefaultHint(task) {
        const hints = {
            'make_bed': 'Заправь постель — одеяло ровно, подушка на месте.',
            'tidy_clothes': 'Убери одежду в шкаф или на стул.',
            'pack_backpack': 'Собери учебники и тетради на завтра.',
            'feed_cat': 'Покорми Мурку — налей воды и насыпь корм.',
            'brush_teeth_evening': 'Почисти зубы перед сном — 2 минуты.',
            'do_homework': 'Сделай уроки на завтра.',
            'make_breakfast': 'Приготовь себе завтрак.',
            'clear_table': 'Убери посуду со стола.',
            'wash_dishes': 'Помой посуду после еды.',
            'clean_room': 'Убери в комнате — игрушки, вещи на места.',
            'vacuum': 'Пропылесось или подмети пол.',
            'wash_windows': 'Помой окна — они станут чище.',
            'help_dinner': 'Помоги родителям с ужином.',
            'go_shopping': 'Сходи в магазин с родителями.',
            'organize_wardrobe': 'Разбери шкаф — сложи вещи по сезону.',
            'deep_clean': 'Генеральная уборка — всё блестит!',
            'clean_fridge': 'Помой холодильник внутри.',
            'family_dinner': 'Приготовь ужин для всей семьи.',
            'help_breakfast': 'Помоги приготовить завтрак для семьи.',
            'read_book': 'Почитай книгу 30 минут.'
        };
        return hints[task.id] || 'Выполни это задание и попроси родителей подтвердить.';
    }
    
    destroy() {
        if (this.isDestroyed) return;
        this.isDestroyed = true;
        
        if (this.element && this.element.parentNode) {
            const newElement = this.element.cloneNode(true);
            this.element.parentNode.replaceChild(newElement, this.element);
        }
        this.element = null;
    }
    
    update(newTask) {
        if (this.isDestroyed) return;
        this.task = newTask || this.task;
        const newElement = this.render();
        if (newElement && this.element && this.element.parentNode) {
            this.element.parentNode.replaceChild(newElement, this.element);
            this.element = newElement;
        }
    }
}