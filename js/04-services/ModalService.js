// ============================================
// js/04-services/ModalService.js
// ОБЩАЯ ЛОГИКА ДЛЯ МОДАЛЬНЫХ ОКОН + ГАЧА
// ============================================

import { eventBus } from '../02-core/EventBus.js';
import { ITEM_GRADES } from '../00-config/game.js';

const REQUIRED_TASKS = ['make_bed', 'tidy_clothes', 'pack_backpack', 'feed_cat', 'brush_teeth_evening', 'do_homework'];

class ModalService {
    constructor(store) {
        this.store = store;
        this.activeModals = new Set();
        
        eventBus.on('gacha:addRequiredProgress', () => this.addRequiredProgress());
    }

    // ========== СИНХРОНИЗАЦИЯ STORE ==========
    
    syncStore(store) {
        this.store = store;
        console.log('🔄 ModalService синхронизирован с новым store');
    }

    // ========== ОБЩИЕ МЕТОДЫ ==========
    
    showModal(modalId, options = {}) {
        const modal = document.getElementById(modalId);
        if (!modal) {
            console.warn(`Modal ${modalId} not found`);
            return false;
        }
        
        modal.classList.add('active');
        this.activeModals.add(modalId);
        
        if (options.onOpen) options.onOpen(modal);
        
        if (options.autoClose && options.autoClose > 0) {
            setTimeout(() => this.hideModal(modalId), options.autoClose);
        }
        
        return true;
    }
    
    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            this.activeModals.delete(modalId);
        }
    }
    
    hideAllModals() {
        this.activeModals.forEach(id => this.hideModal(id));
    }
    
    isModalActive(modalId) {
        return this.activeModals.has(modalId);
    }

    // ========== ЛОГИКА ВОСКРЕШЕНИЯ ==========
    
    resurrectPet() {
        console.log('🌸 Воскрешение Мурки...');
        
        const petName = this.store.get('petName') || 'Мурка';
        
        this.store.set('catIsDead', false);
        this.store.set('consecutiveMissedDays', 0);
        
        const pet = this.store.get('pet') || {};
        pet.hunger = 80;
        pet.happiness = 80;
        pet.energy = 80;
        pet.clean = 80;
        pet.sleepUntil = null;
        pet.sickUntil = null;
        this.store.set('pet', pet);
        
        this.store.set('dailyChestCollected', false);
        
        const taskStatuses = this.store.get('taskStatuses') || {};
        let changed = false;
        for (const key in taskStatuses) {
            const statusData = taskStatuses[key];
            const status = typeof statusData === 'string' ? statusData : statusData?.status;
            if (status === 'pending_review' || status === 'parent_approved') {
                taskStatuses[key] = 'pending';
                changed = true;
            }
        }
        if (changed) this.store.set('taskStatuses', taskStatuses);
        
        eventBus.emit('notification:show', `✨ ЧУДО! ${petName} воскресла! Заботься о ней! ✨`);
        eventBus.emit('sound:play', 'levelup');
        eventBus.emit('confetti:start');
        eventBus.emit('pet:resurrected');
        
        setTimeout(() => {
            if (window.renderTasks) window.renderTasks();
            eventBus.emit('tasks:render');
            eventBus.emit('pet:update');
        }, 100);
        
        return true;
    }

    // ========== ЛОГИКА СУНДУЧКА ==========
    
    areAllRequiredTasksCompleted() {
        const taskStatuses = this.store.get('taskStatuses') || {};
        const dayOfWeek = new Date().getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        
        for (const id of REQUIRED_TASKS) {
            // ✅ В выходные школьные задания не обязательны
            if (isWeekend && (id === 'pack_backpack' || id === 'do_homework')) {
                continue;
            }
            
            const statusData = taskStatuses[`daily_${id}`];
            let status = null;
            
            if (!statusData) {
                status = null;
            } else if (typeof statusData === 'string') {
                status = statusData;
            } else {
                status = statusData.status;
            }
            
            if (status !== 'rewarded') {
                return false;
            }
        }
        return true;
    }
    
    getMissingRequiredTasks() {
        const taskStatuses = this.store.get('taskStatuses') || {};
        const dayOfWeek = new Date().getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const missing = [];
        
        for (const id of REQUIRED_TASKS) {
            if (isWeekend && (id === 'pack_backpack' || id === 'do_homework')) {
                continue;
            }
            
            const statusData = taskStatuses[`daily_${id}`];
            const status = typeof statusData === 'string' ? statusData : statusData?.status;
            if (status !== 'rewarded') {
                missing.push(id);
            }
        }
        return missing;
    }
    
    canOpenChest() {
        return !this.store.get('catIsDead') && 
               !this.store.get('dailyChestCollected') && 
               this.areAllRequiredTasksCompleted();
    }
    
    openChest() {
        const dailyChestCollected = this.store.get('dailyChestCollected');
        const catIsDead = this.store.get('catIsDead');
        
        if (catIsDead) {
            eventBus.emit('notification:show', '💀 Сначала воскреси Мурку! 💀');
            return false;
        }
        
        if (dailyChestCollected) {
            eventBus.emit('notification:show', '🎁 Сундучок уже получен! Завтра будет новый');
            return false;
        }
        
        if (!this.areAllRequiredTasksCompleted()) {
            const missing = this.getMissingRequiredTasks();
            eventBus.emit('notification:show', `🔒 Осталось ${missing.length} обязательных дел`);
            return false;
        }
        
        const gems = this.store.get('gems') || 0;
        const pet = this.store.get('pet');
        
        this.store.set('gems', gems + 50);
        if (pet) {
            pet.happiness = Math.min(100, pet.happiness + 15);
            this.store.set('pet', pet);
        }
        this.store.set('dailyChestCollected', true);
        this.store.set('consecutiveMissedDays', 0);
        
        eventBus.emit('notification:show', '🎉 ПОЗДРАВЛЯЮ! +50💎 и +15% счастья Мурке! 🎉');
        eventBus.emit('chest:opened');
        
        return true;
    }

    // ========== ЛОГИКА ПОДСКАЗОК ==========
    
    showHint(taskName, taskIcon, taskDescription) {
        const modal = document.createElement('div');
        modal.className = 'hint-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.85);
            z-index: 20000;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        modal.innerHTML = `
            <div class="hint-content" style="background: white; border-radius: 48px; padding: 24px; max-width: 340px; width: 90%; text-align: center;">
                <div style="font-size: 48px; margin-bottom: 12px;">${taskIcon || '💡'}</div>
                <h3 style="color: #e890b0; margin-bottom: 12px;">${taskName}</h3>
                <p style="color: #4a2a3b; margin-bottom: 12px; font-size: 14px; line-height: 1.4;">${taskDescription || 'Выполни это задание и попроси родителей подтвердить.'}</p>
                <p style="color: #b87492; margin-bottom: 16px; font-size: 11px;">После выполнения — отметь галочкой и позови родителей</p>
                <button class="close-hint" style="background: #e890b0; color: white; padding: 10px 20px; border-radius: 40px; border: none; cursor: pointer;">Понятно!</button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        const closeBtn = modal.querySelector('.close-hint');
        closeBtn.onclick = () => modal.remove();
        
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };
    }

    // ========== КРУТКИ ЗА ЗАДАНИЯ ==========
    
    addRequiredProgress() {
        const progress = (this.store.get('requiredProgress') || 0) + 1;
        
        if (progress >= 2) {
            const spins = (this.store.get('gachaSpins') || 0) + 1;
            const totalSpins = (this.store.get('gachaTotalSpins') || 0) + 1;
            this.store.set('gachaSpins', spins);
            this.store.set('gachaTotalSpins', totalSpins);
            this.store.set('requiredProgress', 0);
            eventBus.emit('notification:show', '🎲 +1 крутка! Выполни ещё 2 задания для следующей.');
        } else {
            this.store.set('requiredProgress', progress);
            eventBus.emit('notification:show', `🎲 Ещё ${2 - progress} обязательных задания до крутки!`);
        }
    }

    // ========== ПОКУПКА КРУТОК ==========
    
    buySpin() {
        const gems = this.store.get('gems') || 0;
        if (gems < 50) {
            eventBus.emit('notification:show', `💔 Нужно 50💎 для крутки! У тебя ${gems}💎`);
            return false;
        }
        this.store.set('gems', gems - 50);
        this.store.set('gachaSpins', (this.store.get('gachaSpins') || 0) + 1);
        eventBus.emit('notification:show', '🎲 Куплена 1 крутка!');
        eventBus.emit('sound:play', 'reward');
        return true;
    }

    // ========== ГРАДАЦИИ ПРЕДМЕТОВ ==========
    
    getItemGrade(itemId) {
        const counts = this.store.get('itemCounts') || {};
        const count = counts[itemId] || 0;
        return Math.min(5, Math.floor(count / 10) + 1);
    }
    
    getItemName(itemId, baseName) {
        const grade = this.getItemGrade(itemId);
        const grades = ITEM_GRADES[itemId];
        if (!grades || grade <= 1) return baseName;
        return grades[grade - 1] || baseName;
    }

    // ========== ГАЧА ==========
    
    rollGacha() {
        const spins = this.store.get('gachaSpins') || 0;
        
        if (spins <= 0) {
            eventBus.emit('notification:show', '🎲 Нет круток! Выполни 2 обязательных задания или купи за 50💎');
            return null;
        }
        
        this.store.set('gachaSpins', spins - 1);
        
        const roll = Math.random() * 100;
        let rarity, prize;
        
        if (roll < 89) {
            rarity = 'common';
            prize = this._getCommonPrize();
        } else if (roll < 99) {
            rarity = 'rare';
            prize = this._getRarePrize();
        } else {
            rarity = 'legendary';
            prize = this._getLegendaryPrize();
        }
        
        this._applyGachaPrize(prize);
        
        const history = this.store.get('gachaHistory') || [];
        history.unshift({ prize, rarity, timestamp: Date.now() });
        if (history.length > 10) history.pop();
        this.store.set('gachaHistory', history);
        
        return { prize, rarity };
    }
    
    _getCommonPrize() {
        const actions = [
            { id: 'feed', name: '+1 Покормить', icon: '🍗', type: 'action', countKey: 'feedCount' },
            { id: 'milk', name: '+1 Напоить', icon: '🥛', type: 'action', countKey: 'milkCount' },
            { id: 'sleep', name: '+1 Уложить спать', icon: '😴', type: 'action', countKey: 'sleepCount' },
            { id: 'medicine', name: '+1 Лекарство', icon: '💊', type: 'action', countKey: 'medicineCount' },
            { id: 'pet', name: '+1 Погладить', icon: '✋', type: 'action', countKey: 'petCount' },
            { id: 'yarn', name: '+1 Клубок', icon: '🧶', type: 'action', countKey: 'playYarnCount' },
            { id: 'ball', name: '+1 Мячик', icon: '⚽', type: 'action', countKey: 'playBallCount' },
            { id: 'laser', name: '+1 Лазер', icon: '🔴', type: 'action', countKey: 'playLaserCount' },
            { id: 'candy', name: '+1 Фантик', icon: '🍬', type: 'action', countKey: 'playCandyCount' },
            { id: 'brush', name: '+1 Расчесать', icon: '🪮', type: 'action', countKey: 'brushCount' },
            { id: 'bathe', name: '+1 Искупать', icon: '🛁', type: 'action', countKey: 'batheCount' },
            { id: 'litter', name: '+1 Убрать лоток', icon: '🚽', type: 'action', countKey: 'litterCount' },
            { id: 'spin', name: '+1 крутка!', icon: '🎁', type: 'spin' }
        ];
        return actions[Math.floor(Math.random() * actions.length)];
    }
    
    _getRarePrize() {
        const prizes = [
            { id: 'hat', name: 'Розовый бант', icon: '🎀', type: 'item', category: 'accessory', itemId: 'hat' },
            { id: 'glasses', name: 'Модные очки', icon: '👓', type: 'item', category: 'accessory', itemId: 'glasses' },
            { id: 'scarf', name: 'Шарфик', icon: '🧣', type: 'item', category: 'accessory', itemId: 'scarf' },
            { id: 'bed', name: 'Лежанка', icon: '🛏️', type: 'item', category: 'furniture', itemId: 'bed' },
            { id: 'pillow', name: 'Подушка', icon: '☁️', type: 'item', category: 'furniture', itemId: 'pillow' },
            { id: 'cactus', name: 'Кактус', icon: '🌵', type: 'item', category: 'decor', itemId: 'cactus' },
            { id: 'plant', name: 'Цветок', icon: '🌻', type: 'item', category: 'decor', itemId: 'plant' },
            { id: 'toy', name: 'Игрушка', icon: '🧸', type: 'item', category: 'decor', itemId: 'toy' },
            { id: 'shelf', name: 'Книжная полка', icon: '📚', type: 'item', category: 'smart', itemId: 'shelf' },
            { id: 'picture', name: 'Картина', icon: '🖼️', type: 'item', category: 'smart', itemId: 'picture' },
            { id: 'gems50', name: '+50 алмазов', icon: '💎💎', type: 'gems', value: 50 },
            { id: 'gems100', name: '+100 алмазов', icon: '💎💎💎', type: 'gems', value: 100 }
        ];
        return prizes[Math.floor(Math.random() * prizes.length)];
    }
    
    _getLegendaryPrize() {
        const prizes = [
            { id: 'crown', name: 'Корона', icon: '👑', type: 'item', category: 'accessory', itemId: 'crown' },
            { id: 'house', name: 'Домик', icon: '🏠', type: 'item', category: 'furniture', itemId: 'house' }
        ];
        return prizes[Math.floor(Math.random() * prizes.length)];
    }
    
    _applyGachaPrize(prize) {
        if (prize.type === 'spin') {
            const spins = this.store.get('gachaSpins') || 0;
            const totalSpins = this.store.get('gachaTotalSpins') || 0;
            this.store.set('gachaSpins', spins + 1);
            this.store.set('gachaTotalSpins', totalSpins + 1);
        } else if (prize.type === 'action') {
            const pet = this.store.get('pet');
            if (pet && prize.countKey) {
                const current = pet[prize.countKey] || 0;
                if (current > 0) {
                    pet[prize.countKey] = current - 1;
                    this.store.set('pet', pet);
                }
            }
        } else if (prize.type === 'gems') {
            const gems = this.store.get('gems') || 0;
            this.store.set('gems', gems + prize.value);
        } else if (prize.type === 'item') {
            const keyMap = {
                accessory: 'purchasedAccessories',
                furniture: 'purchasedFurniture',
                decor: 'purchasedDecor',
                smart: 'purchasedSmart'
            };
            const key = keyMap[prize.category];
            
            if (key) {
                const list = this.store.get(key) || [];
                if (!list.includes(prize.itemId)) {
                    list.push(prize.itemId);
                    this.store.set(key, list);
                }
                
                const itemCounts = this.store.get('itemCounts') || {};
                itemCounts[prize.itemId] = (itemCounts[prize.itemId] || 0) + 1;
                this.store.set('itemCounts', itemCounts);
                
                const newCount = itemCounts[prize.itemId];
                if (newCount === 10 || newCount === 20 || newCount === 30 || newCount === 40) {
                    const grade = Math.floor(newCount / 10) + 1;
                    const newName = ITEM_GRADES[prize.itemId]?.[grade - 1] || prize.name;
                    eventBus.emit('notification:show', `✨ ГРАДАЦИЯ! ${newName} (уровень ${grade}) ✨`);
                }
            }
        }
        
        eventBus.emit('notification:show', `${prize.icon} ${prize.name}!`);
        eventBus.emit('sound:play', 'reward');
        eventBus.emit('confetti:start');
    }
}

export default ModalService;