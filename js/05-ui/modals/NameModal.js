// ============================================
// js/05-ui/modals/NameModal.js
// МОДАЛЬНОЕ ОКНО СМЕНЫ ИМЕНИ (С ВАЛИДАЦИЕЙ)
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let store = null;

export function initNameModal(storeInstance) {
    store = storeInstance;
    createModal();
    attachEvents();
}

function createModal() {
    if (document.getElementById('nameModal')) return;
    
    const modal = document.createElement('div');
    modal.id = 'nameModal';
    modal.className = 'name-modal';
    modal.innerHTML = `
        <div class="name-content">
            <h3>🐱 Новое имя питомицы</h3>
            <input type="text" id="newNameInput" class="name-input" placeholder="Введите новое имя" maxlength="15">
            <div class="name-error" id="nameError" style="color:#ff4444; font-size:11px; margin-top:4px; display:none;"></div>
            <div class="name-note" id="nameChangeNote">Бесплатно — 1 раз в месяц | За 100💎 — в любое время</div>
            <div class="name-buttons">
                <button class="name-btn free" id="freeNameBtn">🎁 Бесплатно (раз в месяц)</button>
                <button class="name-btn paid" id="paidNameBtn">💎 Сменить за 100💎</button>
                <button class="name-btn cancel" id="cancelNameBtn">❌ Отмена</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function attachEvents() {
    eventBus.on('modal:open', (modalName, data) => {
        if (modalName === 'name') {
            updateFreeNameButtonState();
            clearError();
            const modal = document.getElementById('nameModal');
            if (modal) modal.classList.add('active');
            // Фокус на поле ввода
            setTimeout(() => {
                const input = document.getElementById('newNameInput');
                if (input) input.focus();
            }, 100);
        }
    });
    
    eventBus.on('modal:close', (modalName) => {
        if (modalName === 'name') {
            const modal = document.getElementById('nameModal');
            if (modal) modal.classList.remove('active');
        }
    });
    
    const freeBtn = document.getElementById('freeNameBtn');
    const paidBtn = document.getElementById('paidNameBtn');
    const cancelBtn = document.getElementById('cancelNameBtn');
    
    if (freeBtn) freeBtn.addEventListener('click', changeNameFree);
    if (paidBtn) paidBtn.addEventListener('click', changeNamePaid);
    if (cancelBtn) cancelBtn.addEventListener('click', () => eventBus.emit('modal:close', 'name'));
    
    // Валидация при вводе
    const nameInput = document.getElementById('newNameInput');
    if (nameInput) {
        nameInput.addEventListener('input', validateNameInput);
        nameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const freeBtn = document.getElementById('freeNameBtn');
                if (freeBtn && freeBtn.style.display !== 'none') {
                    changeNameFree();
                } else {
                    changeNamePaid();
                }
            }
        });
    }
}

function validateNameInput() {
    const input = document.getElementById('newNameInput');
    const errorEl = document.getElementById('nameError');
    if (!input || !errorEl) return;
    
    const name = input.value;
    const trimmed = name.trim();
    
    if (name.length > 15) {
        errorEl.textContent = '❌ Имя не может быть длиннее 15 символов';
        errorEl.style.display = 'block';
        return false;
    }
    
    if (trimmed === '') {
        errorEl.textContent = '❌ Имя не может быть пустым';
        errorEl.style.display = 'block';
        return false;
    }
    
    if (trimmed.length < 2) {
        errorEl.textContent = '❌ Имя должно содержать минимум 2 символа';
        errorEl.style.display = 'block';
        return false;
    }
    
    // Запрещаем только цифры
    if (/^\d+$/.test(trimmed)) {
        errorEl.textContent = '❌ Имя не может состоять только из цифр';
        errorEl.style.display = 'block';
        return false;
    }
    
    // Запрещаем специальные символы (кроме дефиса и пробела)
    if (/[<>{}[\]\\\/|]/.test(trimmed)) {
        errorEl.textContent = '❌ Имя содержит недопустимые символы';
        errorEl.style.display = 'block';
        return false;
    }
    
    errorEl.style.display = 'none';
    return true;
}

function clearError() {
    const errorEl = document.getElementById('nameError');
    if (errorEl) errorEl.style.display = 'none';
    const input = document.getElementById('newNameInput');
    if (input) input.value = '';
}

function isValidName() {
    const input = document.getElementById('newNameInput');
    if (!input) return false;
    const trimmed = input.value.trim();
    return trimmed.length >= 2 && trimmed.length <= 15 && !/^\d+$/.test(trimmed) && !/[<>{}[\]\\\/|]/.test(trimmed);
}

function updateFreeNameButtonState() {
    const freeBtn = document.getElementById('freeNameBtn');
    if (!freeBtn) return;
    
    const lastNameChange = store.get('lastNameChange');
    const now = Date.now();
    const monthInMs = 30 * 24 * 60 * 60 * 1000;
    
    if (lastNameChange && (now - lastNameChange) < monthInMs) {
        const daysLeft = Math.ceil((monthInMs - (now - lastNameChange)) / (24 * 60 * 60 * 1000));
        freeBtn.style.display = 'none';
        
        let timerText = document.getElementById('freeNameTimer');
        if (!timerText) {
            timerText = document.createElement('div');
            timerText.id = 'freeNameTimer';
            timerText.className = 'name-timer';
            const nameNote = document.getElementById('nameChangeNote');
            if (nameNote && nameNote.parentNode) {
                nameNote.parentNode.insertBefore(timerText, nameNote.nextSibling);
            }
        }
        timerText.innerHTML = `⏳ Бесплатная смена имени через ${daysLeft} ${getDaysWord(daysLeft)}`;
        timerText.style.display = 'block';
    } else {
        freeBtn.style.display = 'block';
        const timerText = document.getElementById('freeNameTimer');
        if (timerText) timerText.style.display = 'none';
    }
}

function getDaysWord(days) {
    if (days >= 11 && days <= 19) return 'дней';
    const lastDigit = days % 10;
    if (lastDigit === 1) return 'день';
    if (lastDigit >= 2 && lastDigit <= 4) return 'дня';
    return 'дней';
}

function changeNameFree() {
    if (!isValidName()) {
        eventBus.emit('notification:show', '❌ Введите корректное имя (2-15 символов)');
        return;
    }
    
    const input = document.getElementById('newNameInput');
    const newName = input.value.trim();
    
    const lastNameChange = store.get('lastNameChange');
    const now = Date.now();
    const monthInMs = 30 * 24 * 60 * 60 * 1000;
    
    if (lastNameChange && (now - lastNameChange) < monthInMs) {
        eventBus.emit('notification:show', '❌ Бесплатная смена имени ещё недоступна!');
        return;
    }
    
    store.set('petName', newName);
    store.set('lastNameChange', now);
    
    eventBus.emit('notification:show', `✅ Теперь питомицу зовут ${newName}!`);
    eventBus.emit('sound:play', 'meow_happy');
    
    // ✅ Мгновенное сохранение
    if (window.__storage__) window.__storage__._saveNow();
    
    eventBus.emit('modal:close', 'name');
}

function changeNamePaid() {
    if (!isValidName()) {
        eventBus.emit('notification:show', '❌ Введите корректное имя (2-15 символов)');
        return;
    }
    
    const input = document.getElementById('newNameInput');
    const newName = input.value.trim();
    const price = 100;
    const gems = store.get('gems') || 0;
    
    if (gems >= price) {
        store.set('gems', gems - price);
        store.set('petName', newName);
        
        eventBus.emit('notification:show', `✅ Теперь питомицу зовут ${newName}! -${price}💎`);
        eventBus.emit('sound:play', 'reward');
        
        // ✅ Мгновенное сохранение
        if (window.__storage__) window.__storage__._saveNow();
        
        eventBus.emit('modal:close', 'name');
    } else {
        eventBus.emit('notification:show', `💔 Нужно ${price}💎 для смены имени! У вас ${gems}💎`);
    }
}