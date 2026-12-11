// ============================================
// js/05-ui/ParentMode.js
// РОДИТЕЛЬСКИЙ РЕЖИМ
// ============================================

import { eventBus } from '../02-core/EventBus.js';
import { TASK_STATUS } from '../00-config/tasks.js';

let store = null;

export function initParentMode(storeInstance) {
    store = storeInstance;
    attachEvents();
    updateUI();
}

function attachEvents() {
    eventBus.on('parent:enter', () => {
        console.log('🎯 parent:enter событие получено');
        enterParentMode();
    });
    
    eventBus.on('parent:exit', () => {
        exitParentMode();
    });
    
    const exitBtn = document.getElementById('exitParentModeBtn');
    if (exitBtn) {
        exitBtn.addEventListener('click', () => {
            exitParentMode();
        });
    }
}

function enterParentMode() {
    console.log('🏁 enterParentMode вызвана');
    
    // Удаляем старую модалку, если есть
    const oldModal = document.querySelector('.modal.parent-modal');
    if (oldModal) oldModal.remove();
    
    // Создаём модальное окно
    const modal = document.createElement('div');
    modal.className = 'modal parent-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>🔐 Вход для родителя</h3>
            <p>Введите пин-код</p>
            <input type="password" id="parentCodeInput" class="code-input" maxlength="6" placeholder="****" autocomplete="off" inputmode="numeric">
            <div class="modal-buttons" style="display:flex; gap:8px; justify-content:center; margin-top:8px;">
                <button class="modal-btn confirm" id="confirmCode" style="background:#58cc71; color:white; padding:8px 20px; border:none; border-radius:40px;">Войти</button>
                <button class="modal-btn cancel" id="cancelModal" style="background:#f0e0ea; padding:8px 20px; border:none; border-radius:40px;">Отмена</button>
            </div>
            <div style="font-size: 10px; color: #999; margin-top: 12px;">
                💡 Код по умолчанию: 1234
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    console.log('📦 Модалка добавлена в DOM');
    
    // ✅ КРИТИЧНО: добавляем класс active для отображения
    setTimeout(() => {
        modal.classList.add('active');
        console.log('✅ Класс active добавлен');
    }, 10);
    
    const confirmBtn = document.getElementById('confirmCode');
    const cancelBtn = document.getElementById('cancelModal');
    const codeInput = document.getElementById('parentCodeInput');
    
    if (confirmBtn) {
        confirmBtn.onclick = () => {
            const code = codeInput ? codeInput.value : "";
            const storedCode = store.get('parentCode') || '1234';
            
            if (code === storedCode) {
                store.set('parentModeActive', true);
                modal.classList.remove('active');
                setTimeout(() => modal.remove(), 300);
                eventBus.emit('notification:show', '🔓 Режим родителя активирован');
                updateUI();
                eventBus.emit('tasks:render');
            } else {
                eventBus.emit('notification:show', '❌ Неверный пин-код!');
                if (codeInput) {
                    codeInput.value = '';
                    codeInput.focus();
                }
            }
        };
    }
    
    if (cancelBtn) {
        cancelBtn.onclick = () => {
            modal.classList.remove('active');
            setTimeout(() => modal.remove(), 300);
        };
    }
    
    if (codeInput) {
        codeInput.focus();
    }
    
    modal.onclick = (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
            setTimeout(() => modal.remove(), 300);
        }
    };
}

function exitParentMode() {
    store.set('parentModeActive', false);
    
    const taskStatuses = store.get('taskStatuses') || {};
    for (const taskId in taskStatuses) {
        const status = taskStatuses[taskId];
        if (status && status.status === TASK_STATUS.PENDING_REVIEW) {
            taskStatuses[taskId] = TASK_STATUS.PENDING;
        }
    }
    store.set('taskStatuses', taskStatuses);
    
    updateUI();
    eventBus.emit('notification:show', '👶 Режим игры активирован');
    eventBus.emit('tasks:render');
}

function updateUI() {
    const isParentMode = store.get('parentModeActive');
    
    const parentModeBar = document.getElementById('parentModeBar');
    const resetParentBtn = document.getElementById('resetParentBtn');
    const parentActionContainer = document.getElementById('parentActionContainer');
    
    if (parentModeBar) {
        parentModeBar.style.display = isParentMode ? 'flex' : 'none';
    }
    
    if (resetParentBtn) {
        resetParentBtn.style.display = isParentMode ? 'block' : 'none';
    }
    
    if (parentActionContainer) {
        if (!isParentMode) {
            parentActionContainer.innerHTML = '<button id="enterParentFromSettingsBtn" class="enter-parent-btn">🔐 Войти в режим родителя</button>';
            const enterBtn = document.getElementById('enterParentFromSettingsBtn');
            if (enterBtn) {
                enterBtn.addEventListener('click', () => {
                    eventBus.emit('parent:enter');
                });
            }
        } else {
            parentActionContainer.innerHTML = '<div class="parent-active-badge">🔐 Родительский режим активен</div>';
        }
    }
    
    if (isParentMode) {
        document.body.classList.add('parent-mode');
    } else {
        document.body.classList.remove('parent-mode');
    }
}