// ============================================
// js/05-ui/renderers/renderPet.js
// ИСПРАВЛЕННАЯ ВЕРСИЯ
// + баннер смерти с кнопкой воскрешения
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { ACTIONS } from '../../00-config/game.js';
import { IMAGES } from '../../00-config/assets.js';
import { imgOrEmoji } from '../../02-core/ImgHelper.js';

let pet = null;
let store = null;
let statsUpdateInterval = null;
let unsubscribers = [];

export function initPetRenderer(petInstance, storeInstance) {
    pet = petInstance;
    store = storeInstance;
    
    render();
    attachEvents();
    subscribeToStore();
    startCooldownUpdater();
}

function startCooldownUpdater() {
    if (statsUpdateInterval) clearInterval(statsUpdateInterval);
    
    statsUpdateInterval = setInterval(() => {
        updateCooldownDisplays();
        updateStatsFromStore();
    }, 1000);
}

function updateStatsFromStore() {
    const petData = store.get('pet');
    if (!petData) return;
    
    updateStatUI('hunger', petData.hunger);
    updateStatUI('happiness', petData.happiness);
    updateStatUI('energy', petData.energy);
    updateStatUI('clean', petData.clean);
}

function updateStatUI(stat, value) {
    const fill = document.getElementById(`${stat}Fill`);
    const val = document.getElementById(`${stat}Value`);
    if (fill) fill.style.width = `${Math.min(100, value)}%`;
    if (val) val.innerText = `${Math.floor(value)}%`;
}

// ========== ОСНОВНАЯ ОТРИСОВКА ==========

function render() {
    const container = document.getElementById('petSection');
    if (!container) return;

    const isDead = store.get('catIsDead') || false;
    const petName = store.get('petName') || 'Мурка';
    
    if (isDead) {
        container.innerHTML = `
            <div class="pet-dead-container" style="text-align: center; padding: 40px 20px;">
                ${imgOrEmoji(IMAGES.pets.dead, '💀😿💀', 120, 'Мурка уснула')}
                <div style="font-size: 24px; font-weight: bold; color: #ff4444; margin-bottom: 16px;">${petName} УСНУЛА НАВСЕГДА</div>
                <div style="font-size: 14px; color: #b87492; margin-bottom: 24px;">Ты не заботилась о питомце, и она не выдержала...</div>
                <button id="resurrectFromPetBtn" style="background: linear-gradient(135deg, #ff8800, #ff6600); color: white; border: none; padding: 14px 28px; border-radius: 60px; font-size: 18px; font-weight: bold; cursor: pointer; animation: pulse 1s ease infinite; box-shadow: 0 4px 15px rgba(255,68,0,0.4);">🌸 ВОСКРЕСИТЬ МУРКУ 🌸</button>
                <div style="font-size: 12px; color: #aaa; margin-top: 20px;">После воскрешения игра продолжится с сохранением имени</div>
            </div>
        `;
        
        const resurrectBtn = document.getElementById('resurrectFromPetBtn');
        if (resurrectBtn) {
            resurrectBtn.onclick = () => resurrectPet();
        }
        return;
    }
    
    const petData = store.get('pet');
    const level = pet.level;
    const isSleeping = pet.isSleeping;
    const isSick = pet.isSick;

    let avatarHtml = '';
    
    if (isSleeping) {
        avatarHtml = imgOrEmoji(IMAGES.pets.sleep, '💤😴💤', 100, 'спит');
    } else if (isSick) {
        avatarHtml = imgOrEmoji(IMAGES.pets.sick, '😷🐱', 100, 'болеет');
    } else {
        const imageKey = level.imageKey || 'kitten';
        
        // Формируем ключ комбинации: level_accessory_right_left_top
        const accKey = petData?.currentAccessory || '';
        const rightKey = store.get('activeRight') || '';
        const leftKey = store.get('activeLeft') || '';
        const topKey = store.get('activeTop') || '';
        
        const parts = [accKey, rightKey, leftKey, topKey].filter(Boolean);
        const comboKey = parts.length > 0 ? `${imageKey}_${parts.join('_')}` : null;
        
        // Проверяем комбо для конкретного уровня
        const comboImg = comboKey && IMAGES.pets.combos?.[comboKey];
        
        if (comboImg) {
            avatarHtml = imgOrEmoji(comboImg, level.emoji || '🐱', 100, level.name);
        } else {
            if (comboKey) {
                console.warn(`⚠️ Нет картинки для комбо: ${comboKey}.png`);
            }
            const imgSrc = IMAGES.pets[imageKey] || '';
            avatarHtml = imgOrEmoji(imgSrc, level.emoji || '🐱', 100, level.name);
        }
    }

    // Предметы вокруг больше не нужны — всё в комбо-картинке
    const rightHtml = '';
    const leftHtml = '';
    const topHtml = '';

    container.innerHTML = `
        ${rightHtml}
        ${leftHtml}
        ${topHtml}
        <div class="pet-avatar-container">
            ${avatarHtml}
        </div>
        <div class="name-wrapper">
            <div class="name-with-edit">
                <span class="pet-name" id="petName">${store.get('petName') || 'Мурка'}</span>
                <button class="edit-name-btn" id="editNameBtn">✏️</button>
            </div>
        </div>
        ${pet.isSleeping ? `
            <div class="sleep-timer-banner" id="sleepTimerBanner" style="
                background: linear-gradient(135deg, rgba(102,102,170,0.15), rgba(102,102,170,0.05));
                border-radius: 20px;
                padding: 10px 16px;
                margin: 12px 0;
                text-align: center;
                font-size: 14px;
                font-weight: 600;
                color: #6666aa;
                border-left: 4px solid #6666aa;
            ">
                💤 Питомец сладко спит: <span id="sleepTimerText">--:--</span>
            </div>
        ` : ''}
        ${renderStatBar('🍗 Сытость', 'hunger', petData?.hunger || 0)}
        ${renderStatBar('😊 Счастье', 'happiness', petData?.happiness || 0)}
        ${renderStatBar('⚡ Энергия', 'energy', petData?.energy || 0)}
        ${renderStatBar('🧼 Чистота', 'clean', petData?.clean || 0)}
        <div class="stats-grid">
            <div class="stat-card"><div class="stat-card-icon">🧥</div><div class="stat-card-value" id="styleStat">${store.get('style') || 0}</div><div class="stat-card-label">Стиль</div></div>
            <div class="stat-card"><div class="stat-card-icon">📚</div><div class="stat-card-value" id="smartStat">${store.get('smart') || 0}</div><div class="stat-card-label">Ум</div></div>
            <div class="stat-card"><div class="stat-card-icon">🏠</div><div class="stat-card-value" id="cozyStat">${store.get('cozy') || 0}</div><div class="stat-card-label">Уют</div></div>
            <div class="stat-card"><div class="stat-card-icon">🌸</div><div class="stat-card-value" id="beautyStat">${store.get('beauty') || 0}</div><div class="stat-card-label">Красота</div></div>
        </div>
        <div class="action-buttons" id="actionButtonsContainer"></div>
        <button id="openRoomBtn" class="room-btn">🏠 ВОЙТИ В КОМНАТУ 🏠</button>
        <div style="font-size:10px; color:#b87492; text-align:center; margin-top:8px;">✨ нажми на Мурку — она мяукнет ✨</div>
    `;

    renderActionButtons();
    attachEvents();
}


function resurrectPet() {
    console.log('🌸 Воскрешение через баннер в питомце');
    
    const petName = store.get('petName') || 'Мурка';
    
    store.set('catIsDead', false);
    store.set('consecutiveMissedDays', 0);
    
    const pet = store.get('pet') || {};
    pet.hunger = 80;
    pet.happiness = 80;
    pet.energy = 80;
    pet.clean = 80;
    pet.sleepUntil = null;
    pet.sickUntil = null;
    store.set('pet', pet);
    
    store.set('dailyChestCollected', false);
    
    // Сбрасываем зависшие задания
    const taskStatuses = store.get('taskStatuses') || {};
    let changed = false;
    for (const key in taskStatuses) {
        const statusData = taskStatuses[key];
        const status = typeof statusData === 'string' ? statusData : statusData?.status;
        if (status === 'pending_review' || status === 'parent_approved') {
            taskStatuses[key] = 'pending';
            changed = true;
        }
    }
    if (changed) store.set('taskStatuses', taskStatuses);
    
    eventBus.emit('notification:show', `✨ ЧУДО! ${petName} воскресла! Заботься о ней! ✨`);
    eventBus.emit('sound:play', 'levelup');
    eventBus.emit('confetti:start');
    
    setTimeout(() => {
        render();
        if (window.renderTasks) window.renderTasks();
        eventBus.emit('tasks:render');
    }, 100);
}

function getAccessoryEmoji(accessory) {
    const emojis = { hat: '🎀', glasses: '👓', scarf: '🧣', crown: '👑' };
    return emojis[accessory] || '✨';
}

function getAroundItemHtml(itemId, position, category, fallbackEmoji) {
    const imageMap = {
        furniture: IMAGES.furniture,
        decor: IMAGES.decor,
        smart: IMAGES.smart
    };
    const imgSrc = imageMap[category]?.[itemId];
    
    if (imgSrc) {
        return `<img class="around-item ${position}" src="${imgSrc}" alt="предмет">`;
    }
    return `<div class="around-item ${position}">${fallbackEmoji}</div>`;
}

function renderStatBar(label, stat, value) {
    return `
        <div class="stat-bar">
            <div class="stat-header"><span>${label}</span><span id="${stat}Value">${Math.floor(value)}%</span></div>
            <div class="bar-bg"><div class="bar-fill ${stat}" id="${stat}Fill" style="width:${Math.min(100, value)}%"></div></div>
        </div>
    `;
}

// ========== ОТРИСОВКА КНОПОК ДЕЙСТВИЙ ==========

function renderActionButtons() {
    const container = document.getElementById('actionButtonsContainer');
    if (!container) return;

    const actions = [
        { id: 'actionFeed', emoji: '🍗', name: 'Покормить', action: 'feed' },
        { id: 'actionMilk', emoji: '🥛', name: 'Напоить', action: 'milk' },
        { id: 'actionSleep', emoji: pet.isSleeping ? '🔔' : '😴', name: pet.isSleeping ? 'Разбудить' : 'Уложить спать', action: pet.isSleeping ? 'wakeup' : 'sleep' },
        { id: 'actionMedicine', emoji: '💊', name: 'Лекарство', action: 'medicine' },
        { id: 'actionPet', emoji: '✋', name: 'Погладить', action: 'pet' },
        { id: 'actionPlayYarn', emoji: '🧶', name: 'Клубок', action: 'play', sub: 'yarn' },
        { id: 'actionPlayBall', emoji: '⚽', name: 'Мячик', action: 'play', sub: 'ball' },
        { id: 'actionPlayLaser', emoji: '🔴', name: 'Лазер', action: 'play', sub: 'laser' },
        { id: 'actionPlayCandy', emoji: '🍬', name: 'Фантик', action: 'play', sub: 'candy' },
        { id: 'actionBrush', emoji: '🪮', name: 'Расчесать', action: 'brush' },
        { id: 'actionBathe', emoji: '🛁', name: 'Искупать', action: 'bathe' },
        { id: 'actionGift', emoji: '🎁', name: 'Фартуна', action: 'gift' },
        { id: 'actionLitter', emoji: '🚽', name: 'Убрать лоток', action: 'litter' }
    ];

    container.innerHTML = '';
	
    // ✅ Фильтр по уровню (игры открываются постепенно)
    const currentLevel = pet.level;
    const unlockedGames = currentLevel.unlockGames || [];
    
    const filteredActions = actions.filter(actionDef => {
        if (actionDef.action === 'play' && actionDef.sub) {
            return unlockedGames.includes(actionDef.sub);
        }
        return true;
    });
    
    container.innerHTML = '';

     for (const actionDef of filteredActions) {
        const canPerform = pet.canPerformAction(actionDef.action, actionDef.sub);
        const costInfo = pet.getActionCostAndLimits(actionDef.action, actionDef.sub);
        const cooldownRemaining = pet.getCooldownRemaining(actionDef.action, actionDef.sub);
        
        if (!costInfo) continue;
        
        const isOnCooldown = cooldownRemaining !== null && cooldownRemaining > 0;
        const isDisabled = isOnCooldown || !canPerform.ok || !costInfo.canAfford;

        let limitHtml = '';
        if (isOnCooldown) {
            const mins = Math.floor(cooldownRemaining / 60);
            const secs = cooldownRemaining % 60;
            limitHtml = `<span class="action-limit cooldown">⏳ ${mins}:${secs.toString().padStart(2, '0')}</span>`;
        } else if (costInfo.remainingFree > 0) {
            limitHtml = `<span class="action-limit free">🎁 ${costInfo.remainingFree}/${costInfo.freeLimit}</span>`;
        } else {
            limitHtml = `<span class="action-limit paid">💰 ${costInfo.price}💎</span>`;
        }

        const btn = document.createElement('div');
        btn.className = `action-btn ${isDisabled ? 'disabled' : ''}`;
        btn.dataset.action = actionDef.action;
        btn.dataset.sub = actionDef.sub || '';
        btn.innerHTML = `
            <span class="action-emoji">${actionDef.emoji}</span>
            <span class="action-name">${actionDef.name}</span>
            ${limitHtml}
        `;

        if (!isDisabled) {
            btn.onclick = (e) => {
                e.stopPropagation();
                const result = pet.performAction(actionDef.action, actionDef.sub);
                if (result.success) {
                    setTimeout(() => {
                        renderActionButtons();
                        updateStatsFromStore();
                    }, 100);
                }
            };
        }

        container.appendChild(btn);
    }
}

// ========== ОБНОВЛЕНИЕ КУЛДАУНОВ ==========

function updateCooldownDisplays() {
    // ✅ Таймер сна (отдельный баннер)
    const sleepTimerEl = document.getElementById('sleepTimerText');
    if (sleepTimerEl && pet.isSleeping) {
        const sleepUntil = pet.data.sleepUntil;
        const msLeft = Math.max(0, sleepUntil - Date.now());
        const totalSec = Math.ceil(msLeft / 1000);
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        sleepTimerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    
    if (sleepTimerEl && !pet.isSleeping) {
        render();
        return;
    }
    
    const buttons = document.querySelectorAll('.action-btn');
    if (!buttons.length) return;

    for (const btn of buttons) {
        const action = btn.dataset.action;
        const sub = btn.dataset.sub;
        
        const cooldownRemaining = pet.getCooldownRemaining(action, sub);
        const costInfo = pet.getActionCostAndLimits(action, sub);
        const limitSpan = btn.querySelector('.action-limit');
        
        if (cooldownRemaining !== null && cooldownRemaining > 0) {
            const mins = Math.floor(cooldownRemaining / 60);
            const secs = cooldownRemaining % 60;
            if (limitSpan) {
                limitSpan.className = 'action-limit cooldown';
                limitSpan.innerHTML = `⏳ ${mins}:${secs.toString().padStart(2, '0')}`;
            }
            if (!btn.classList.contains('disabled')) btn.classList.add('disabled');
        } else if (costInfo) {
            if (limitSpan) {
                if (costInfo.remainingFree > 0) {
                    limitSpan.className = 'action-limit free';
                    limitSpan.innerHTML = `🎁 ${costInfo.remainingFree}/${costInfo.freeLimit}`;
                } else {
                    limitSpan.className = 'action-limit paid';
                    limitSpan.innerHTML = `💰 ${costInfo.price}💎`;
                }
            }
            
            const canPerform = pet.canPerformAction(action, sub).ok;
            if (!canPerform || !costInfo.canAfford) {
                if (!btn.classList.contains('disabled')) btn.classList.add('disabled');
            } else {
                btn.classList.remove('disabled');
            }
        }
    }
}


// ========== ПОДПИСКА НА ИЗМЕНЕНИЯ ==========

function subscribeToStore() {
    unsubscribers.push(store.subscribe('pet.hunger', (v) => updateStatUI('hunger', v)));
    unsubscribers.push(store.subscribe('pet.happiness', (v) => updateStatUI('happiness', v)));
    unsubscribers.push(store.subscribe('pet.energy', (v) => updateStatUI('energy', v)));
    unsubscribers.push(store.subscribe('pet.clean', (v) => updateStatUI('clean', v)));
    unsubscribers.push(store.subscribe('petName', (v) => {
        const el = document.getElementById('petName');
        if (el) el.innerText = v;
    }));
    unsubscribers.push(store.subscribe('style', (v) => {
        const el = document.getElementById('styleStat');
        if (el) el.innerText = v;
    }));
    unsubscribers.push(store.subscribe('smart', (v) => {
        const el = document.getElementById('smartStat');
        if (el) el.innerText = v;
    }));
    unsubscribers.push(store.subscribe('cozy', (v) => {
        const el = document.getElementById('cozyStat');
        if (el) el.innerText = v;
    }));
    unsubscribers.push(store.subscribe('beauty', (v) => {
        const el = document.getElementById('beautyStat');
        if (el) el.innerText = v;
    }));
    unsubscribers.push(store.subscribe('catIsDead', () => render()));

    eventBus.on('pet:action', () => {
        setTimeout(() => {
            renderActionButtons();
            updateStatsFromStore();
        }, 50);
    });
    
    eventBus.on('pet:sleep', () => render());
    eventBus.on('pet:wakeup', () => render());
	eventBus.on('pet:update', () => render());
    eventBus.on('pet:sick', () => render());
    eventBus.on('pet:cured', () => render());
    eventBus.on('pet:wakeup', () => render());
    eventBus.on('pet:autoSleep', () => render());
    eventBus.on('pet:resurrected', () => render());
}

// ========== ОБРАБОТЧИКИ СОБЫТИЙ ==========

function attachEvents() {
    const section = document.getElementById('petSection');
    if (!section || section._clickBound) return;
    section._clickBound = true;
    
    section.addEventListener('click', (e) => {
        if (e.target.closest('.pet-avatar-container')) {
            eventBus.emit('sound:play', 'meow');
            showFloatingEmotion('😺');
        }
        if (e.target.closest('#editNameBtn')) {
            eventBus.emit('modal:open', 'name');
        }
        if (e.target.closest('#openRoomBtn')) {
            eventBus.emit('modal:open', 'room');
        }
    });
}

function showFloatingEmotion(emoji) {
    const container = document.querySelector('.pet-avatar-container');
    if (!container) return;

    const emotion = document.createElement('div');
    emotion.className = 'pet-emotion';
    emotion.innerHTML = emoji;
    emotion.style.cssText = `
        position: absolute;
        top: -40px;
        left: 50%;
        transform: translateX(-50%);
        font-size: 40px;
        pointer-events: none;
        animation: floatUp 1.8s ease-out forwards;
        z-index: 10;
    `;
    container.appendChild(emotion);
    setTimeout(() => emotion.remove(), 1800);
}

// ========== УНИЧТОЖЕНИЕ ==========

export function destroyPetRenderer() {
    if (statsUpdateInterval) {
        clearInterval(statsUpdateInterval);
        statsUpdateInterval = null;
    }
    
    unsubscribers.forEach(unsub => {
        if (typeof unsub === 'function') unsub();
    });
    unsubscribers = [];
}