// ============================================
// js/03-entities/Pet.js
// ИСПРАВЛЕННАЯ ВЕРСИЯ 2.0
// Единый источник истины — store
// ============================================

import { eventBus } from '../02-core/EventBus.js';
import { CONFIG, ACTIONS } from '../00-config/game.js';
import { getLevelByDays, getNextLevel } from '../00-config/levels.js';

class Pet {
    constructor(store) {
        this.store = store;
        this._lastUpdate = Date.now();
        this._personality = null;
        this._aiInterval = null;
        this._unsubscribers = [];
        
        this._initPersonality();
        this._initSubscriptions();
    }

    // ========== ВСЕ ДАННЫЕ ТОЛЬКО ИЗ STORE ==========
    
    get name() { 
        return this.store.get('petName') || 'Мурка'; 
    }
    
    get data() { 
        return this.store.get('pet') || {}; 
    }
    
    get hunger() { 
        return this.data.hunger || 0; 
    }
    
    get happiness() { 
        return this.data.happiness || 0; 
    }
    
    get energy() { 
        return this.data.energy || 0; 
    }
    
    get clean() { 
        return this.data.clean || 0; 
    }
    
    get isSleeping() { 
        return this.data.sleepUntil && Date.now() < this.data.sleepUntil; 
    }
    
    get isSick() { 
        return this.data.sickUntil && Date.now() < this.data.sickUntil; 
    }
    
    get isDead() { 
        return this.store.get('catIsDead') || false; 
    }
    
    get level() { 
        const days = this.store.get('streak') || 0;
        return getLevelByDays(days);
    }
    
    get daysToNextLevel() {
        const days = this.store.get('streak') || 0;
        const nextLevel = getNextLevel(days);
        return nextLevel ? nextLevel.minDays - days : 0;
    }

    // ========== ХАРАКТЕР (сохраняется в store) ==========
    
    _initPersonality() {
        const saved = this.store.get('personality');
        if (saved) {
            this._personality = saved;
            return;
        }
        
        const types = [
            { name: 'playful', emoji: '🎾', happinessBonus: 5, hungerBonus: 0, energyBonus: -3 },
            { name: 'lazy', emoji: '😴', happinessBonus: 0, hungerBonus: -3, energyBonus: 5 },
            { name: 'hungry', emoji: '🍗', happinessBonus: -2, hungerBonus: 5, energyBonus: 0 },
            { name: 'affectionate', emoji: '❤️', happinessBonus: 5, hungerBonus: 0, energyBonus: 0 },
            { name: 'grumpy', emoji: '😾', happinessBonus: -3, hungerBonus: 0, energyBonus: 0 }
        ];
        
        this._personality = types[Math.floor(Math.random() * types.length)];
        this.store.set('personality', this._personality);
    }

    _initSubscriptions() {
        // AI-действия (раз в минуту)
        this._aiInterval = setInterval(() => {
            if (!this.isDead && !this.isSleeping && !this.isSick) {
                this._aiAct();
            }
        }, 60000);
    }

    _aiAct() {
        const rand = Math.random();
        switch(this._personality.name) {
            case 'playful':
                if (rand < 0.05) eventBus.emit('pet:wantsToPlay');
                break;
            case 'hungry':
                if (this.hunger < 60 && rand < 0.08) eventBus.emit('pet:meow');
                break;
            case 'grumpy':
                if (this.happiness < 70 && rand < 0.05) eventBus.emit('pet:scratch');
                break;
            case 'affectionate':
                if (rand < 0.03) eventBus.emit('pet:purr');
                break;
        }
    }

    // ========== ЕДИНЫЙ МЕТОД ДЛЯ ОБНОВЛЕНИЯ СТАТОВ ==========
    
    _updateStat(stat, newValue, minVal = 0, maxVal = 100) {
        // Для сытости максимум 110
        if (stat === 'hunger') maxVal = 110;
        
        const clamped = Math.min(maxVal, Math.max(minVal, newValue));
        const current = this.data[stat];
        
        if (Math.abs(current - clamped) < 0.01) return false;
        
        // ✅ ЕДИНСТВЕННОЕ МЕСТО ОБНОВЛЕНИЯ СТАТОВ
        this.store.set(`pet.${stat}`, clamped);
        return true;
    }

    // ========== КУЛДАУНЫ (единый источник) ==========
    
    getCooldownRemaining(actionKey, subType = null) {
        let actionConfig = null;
        let lastTimeKey = `${actionKey}LastTime`;
        
        if (subType) {
            actionConfig = ACTIONS[actionKey]?.[subType];
            if (actionKey === 'play') {
                lastTimeKey = `play${subType.charAt(0).toUpperCase() + subType.slice(1)}LastTime`;
            } else {
                lastTimeKey = `${actionKey}${subType.charAt(0).toUpperCase() + subType.slice(1)}LastTime`;
            }
        } else {
            actionConfig = ACTIONS[actionKey];
        }
        
        if (!actionConfig) return null;
        
        const lastTime = this.data[lastTimeKey] || 0;
        if (!lastTime) return null;
        
        const cooldownMs = (actionConfig.cooldownMinutes || 5) * 60 * 1000;
        const elapsed = Date.now() - lastTime;
        
        if (elapsed >= cooldownMs) return null;
        
        return Math.ceil((cooldownMs - elapsed) / 1000);
    }

    // ========== ПРОВЕРКА, МОЖНО ЛИ ВЫПОЛНИТЬ ДЕЙСТВИЕ ==========
    
    canPerformAction(actionKey, subType = null) {
        if (this.isDead) return { ok: false, reason: 'dead' };
        if (this.isSleeping && actionKey !== 'wakeup') return { ok: false, reason: 'sleeping' };
        if (this.isSick && actionKey !== 'medicine') return { ok: false, reason: 'sick' };
        
        const cooldown = this.getCooldownRemaining(actionKey, subType);
        if (cooldown !== null && cooldown > 0) {
            const mins = Math.floor(cooldown / 60);
            const secs = cooldown % 60;
            return { ok: false, reason: 'cooldown', time: `${mins}:${secs.toString().padStart(2, '0')}` };
        }
        
        return { ok: true };
    }

    // ========== СТОИМОСТЬ И ЛИМИТЫ ==========
    
    getActionCostAndLimits(actionKey, subType = null) {
        let actionConfig = null;
        let countKey = `${actionKey}Count`;
        
        if (subType) {
            actionConfig = ACTIONS[actionKey]?.[subType];
            if (actionKey === 'play') {
                countKey = `play${subType.charAt(0).toUpperCase() + subType.slice(1)}Count`;
            } else {
                countKey = `${actionKey}${subType.charAt(0).toUpperCase() + subType.slice(1)}Count`;
            }
        } else {
            actionConfig = ACTIONS[actionKey];
        }
        
        if (!actionConfig) return null;
        
        const currentCount = this.data[countKey] || 0;
        const remainingFree = Math.max(0, actionConfig.freeLimit - currentCount);
        const needsPayment = remainingFree === 0;
        const price = needsPayment ? actionConfig.price : 0;
        const canAfford = !needsPayment || (this.store.get('gems') || 0) >= price;
        
        return {
            actionConfig,
            countKey,
            currentCount,
            remainingFree,
            needsPayment,
            price,
            canAfford,
            freeLimit: actionConfig.freeLimit
        };
    }

    // ========== ВЫПОЛНЕНИЕ ДЕЙСТВИЯ ==========
    
    performAction(actionKey, subType = null) {
        // 1. Проверка возможности
        const can = this.canPerformAction(actionKey, subType);
        if (!can.ok) {
            this._showCannotPerformMessage(can);
            return { success: false, reason: can.reason };
        }
        
        // 2. Специальные действия
        if (actionKey === 'wakeup') return this._wakeup();
        if (actionKey === 'medicine') return this._medicine();
        if (actionKey === 'sleep') return this._sleep();
        if (actionKey === 'gift') return this._openGiftModal();
        
        // 3. Получаем стоимость и лимиты
        const costInfo = this.getActionCostAndLimits(actionKey, subType);
        if (!costInfo || !costInfo.canAfford) {
            if (costInfo?.needsPayment) {
                eventBus.emit('notification:show', `💔 Нужно ${costInfo.price}💎 для этого действия!`);
            }
            return { success: false, reason: 'cannot_afford' };
        }
        
        // 4. Применяем эффекты
        const effects = this._getActionEffects(actionKey, subType);
        let appliedEffects = {};
        
        for (const [stat, delta] of Object.entries(effects)) {
            const newValue = this[stat] + delta;
            this._updateStat(stat, newValue);
            appliedEffects[stat] = delta;
        }
        
        // 5. Добавляем бонус характера
        if (this._personality.happinessBonus) {
            this._updateStat('happiness', this.happiness + this._personality.happinessBonus);
        }
        if (this._personality.hungerBonus) {
            this._updateStat('hunger', this.hunger + this._personality.hungerBonus);
        }
        if (this._personality.energyBonus) {
            this._updateStat('energy', this.energy + this._personality.energyBonus);
        }
        
        // 6. Списываем алмазы (если нужно)
        let gemsSpent = 0;
        if (costInfo.needsPayment) {
            const currentGems = this.store.get('gems') || 0;
            this.store.set('gems', currentGems - costInfo.price);
            gemsSpent = costInfo.price;
        }
        
        // 7. Увеличиваем счётчик
        const newCount = costInfo.currentCount + 1;
        this.store.set(`pet.${costInfo.countKey}`, newCount);
        
        // 8. Обновляем время последнего действия
        let lastTimeKey = `${actionKey}LastTime`;
        if (subType && actionKey === 'play') {
            lastTimeKey = `play${subType.charAt(0).toUpperCase() + subType.slice(1)}LastTime`;
        } else if (subType) {
            lastTimeKey = `${actionKey}${subType.charAt(0).toUpperCase() + subType.slice(1)}LastTime`;
        }
        this.store.set(`pet.${lastTimeKey}`, Date.now());
        
        // 9. Проверка на смерть
        if (this.hunger <= 0 && !this.isDead) {
            this.store.set('catIsDead', true);
            eventBus.emit('pet:death');
            eventBus.emit('notification:show', `💀 ${this.name} умерла от голода...`);
            return { success: false, dead: true };
        }
        
        // 10. Проверка на переедание
        if (this.hunger > 100 && !this.isSick) {
            this._makeSick();
        }
        
        // 11. Авто-сон после игры
        if (actionKey === 'play' && this.energy <= 15) {
            this._autoSleep();
        }
        
        // 12. Уведомления
        const actionName = this._getActionName(actionKey, subType);
        const isFree = !costInfo.needsPayment;
        const message = isFree 
            ? `${actionName} бесплатно! ${this._formatEffects(appliedEffects)}`
            : `${actionName}! -${gemsSpent}💎, ${this._formatEffects(appliedEffects)}`;
        
        eventBus.emit('notification:show', message);
        eventBus.emit('pet:action', { actionKey, subType, effects: appliedEffects, free: isFree, gemsSpent });
        eventBus.emit('sound:play', this._getActionSound(actionKey));
        
        return { success: true, effects: appliedEffects, free: isFree, gemsSpent };
    }

    _showCannotPerformMessage(can) {
        const messages = {
            dead: `💀 ${this.name} уснула навсегда! Воскреси её в настройках 💀`,
            sleeping: `😴 ${this.name} спит! Разбуди её.`,
            sick: `🤢 ${this.name} болеет! Дай лекарство.`,
            cooldown: `⏳ Подожди ${can.time} перед следующим действием!`
        };
        eventBus.emit('notification:show', messages[can.reason] || 'Действие недоступно');
    }

    _getActionEffects(actionKey, subType = null) {
        const action = subType ? ACTIONS[actionKey]?.[subType] : ACTIONS[actionKey];
        if (!action) return {};
        
        const effects = {};
        if (action.hunger) effects.hunger = action.hunger;
        if (action.happiness) effects.happiness = action.happiness;
        if (action.energy) effects.energy = action.energy;
        if (action.clean) effects.clean = action.clean;
        
        return effects;
    }

    _getActionName(actionKey, subType) {
        const names = {
            feed: 'Покормить 🍗',
            milk: 'Напоить 🥛',
            pet: 'Погладить ✋',
            brush: 'Расчесать 🪮',
            bathe: 'Искупать 🛁',
            gift: 'Подарок 🎁',
            litter: 'Убрать лоток 🚽',
            play: { yarn: 'Клубок 🧶', ball: 'Мячик ⚽', laser: 'Лазер 🔴', candy: 'Фантик 🍬' }
        };
        
        if (subType && names.play?.[subType]) return names.play[subType];
        return names[actionKey] || actionKey;
    }

    _getActionSound(actionKey) {
        const sounds = {
            feed: 'eat',
            pet: 'meow_happy',
            play: 'play',
            gift: 'reward',
            wakeup: 'wakeup',
            sleep: 'sleep',
            medicine: 'levelup'
        };
        return sounds[actionKey] || 'click';
    }

    _formatEffects(effects) {
        const parts = [];
        if (effects.hunger) parts.push(`${effects.hunger > 0 ? '+' : ''}${effects.hunger}% сытости`);
        if (effects.happiness) parts.push(`${effects.happiness > 0 ? '+' : ''}${effects.happiness}% счастья`);
        if (effects.energy) parts.push(`${effects.energy > 0 ? '+' : ''}${effects.energy}% энергии`);
        if (effects.clean) parts.push(`${effects.clean > 0 ? '+' : ''}${effects.clean}% чистоты`);
        return parts.join(', ');
    }

    // ========== СПЕЦИАЛЬНЫЕ ДЕЙСТВИЯ ==========
    
    _openGiftModal() {
        eventBus.emit('gift:select');
        return { success: true };
    }

    _sleep() {
        const can = this.canPerformAction('sleep');
        if (!can.ok) {
            if (can.reason === 'cooldown') {
                eventBus.emit('notification:show', `⏳ Подожди ${can.time} перед сном!`);
            }
            return { success: false };
        }
        
        const costInfo = this.getActionCostAndLimits('sleep');
        if (!costInfo || !costInfo.canAfford) {
            eventBus.emit('notification:show', `💔 Нужно ${costInfo?.price || 5}💎 для сна!`);
            return { success: false };
        }
        
        let gemsSpent = 0;
        if (costInfo.needsPayment) {
            const currentGems = this.store.get('gems') || 0;
            this.store.set('gems', currentGems - costInfo.price);
            gemsSpent = costInfo.price;
        }
        
        const newCount = costInfo.currentCount + 1;
        this.store.set(`pet.${costInfo.countKey}`, newCount);
        this.store.set('pet.sleepLastTime', Date.now());
        this.store.set('pet.sleepUntil', Date.now() + CONFIG.SLEEP_DURATION_MS);
        
        const message = costInfo.needsPayment
            ? `😴 ${this.name} уснула на 15 минут! -${gemsSpent}💎`
            : `😴 ${this.name} уснула на 15 минут!`;
        
        eventBus.emit('notification:show', message);
        eventBus.emit('pet:sleep');
        eventBus.emit('sound:play', 'sleep');
        
        return { success: true };
    }

    _wakeup() {
        if (!this.isSleeping) {
            eventBus.emit('notification:show', `😸 ${this.name} не спит!`);
            return { success: false };
        }
        
        const price = 30;
        const gems = this.store.get('gems') || 0;
        
        if (gems < price) {
            eventBus.emit('notification:show', `💔 Нужно ${price}💎 для пробуждения! У тебя ${gems}💎`);
            return { success: false };
        }
        
        this.store.set('gems', gems - price);
        this.store.set('pet.sleepUntil', null);
        this._updateStat('happiness', this.happiness - 20);
        
        eventBus.emit('notification:show', `🔔 ${this.name} разбужена! -${price}💎, счастье -20%`);
        eventBus.emit('sound:play', 'wakeup');
        
        return { success: true };
    }

    _makeSick() {
        if (this.isSick) return;
        this.store.set('pet.sickUntil', Date.now() + CONFIG.SICK_DURATION_MS);
        this._updateStat('happiness', 0);
        eventBus.emit('notification:show', `🤢 ${this.name} переела! Счастье = 0. Поправится через 2 часа`);
        eventBus.emit('pet:sick');
		eventBus.emit('sound:play', 'sick');
    }

    _medicine() {
        if (!this.isSick) {
            eventBus.emit('notification:show', `😊 ${this.name} не болеет!`);
            return { success: false };
        }
        
        const price = ACTIONS.medicine.price;
        const gems = this.store.get('gems') || 0;
        
        if (gems < price) {
            eventBus.emit('notification:show', `💔 Нужно ${price}💎 для лекарства!`);
            return { success: false };
        }
        
        this.store.set('gems', gems - price);
        this.store.set('pet.sickUntil', null);
        this._updateStat('hunger', 99);
        
        eventBus.emit('notification:show', `💊 ${this.name} вылечена! -${price}💎`);
        eventBus.emit('pet:cured');
        eventBus.emit('sound:play', 'levelup');
        
        return { success: true };
    }

    _autoSleep() {
        if (this.isSleeping || this.isSick) return;
        this.store.set('pet.sleepUntil', Date.now() + CONFIG.SLEEP_DURATION_MS);
        eventBus.emit('notification:show', `😴 ${this.name} устала и уснула!`);
        eventBus.emit('pet:autoSleep');
    }

    // ========== ОБНОВЛЕНИЕ СТАТОВ (РАСПАД) ==========
    
updateStats() {
    if (this.isDead) return;
    
    const now = Date.now();
    const lastTime = this.data.lastUpdateTime || now;
    const hours = (now - lastTime) / (1000 * 3600);
    
    if (hours < 0.00028) return;
    
    // ✅ Если прошло > 30 сек — считаем "офлайн" (медленнее в 3 раза)
    const isOffline = hours > (30 / 3600);
    const offlineMultiplier = isOffline ? 0.33 : 1;
    
    const levelBonus = this.level.bonusMultiplier;
    const style = this.store.get('style') || 0;
    const beauty = this.store.get('beauty') || 0;
    
    // ✅ 20 часов до полного голода (6 * 0.8 = 4.8% в час -> ~20.8 ч)
    let hungerDecay = 6 * hours * (1.5 - levelBonus) * offlineMultiplier;
    let happinessDecay = 4 * hours * (1.3 - levelBonus) * (1 - Math.min(0.7, style / 100)) * offlineMultiplier;
    let energyDecay = (this.isSleeping ? 2 : 5) * hours * offlineMultiplier;
    let cleanDecay = 3 * hours * (1.4 - levelBonus) * (1 - Math.min(0.7, beauty / 100)) * offlineMultiplier;
    
    this._updateStat('hunger', this.hunger - hungerDecay);
    this._updateStat('happiness', this.happiness - happinessDecay);
    this._updateStat('energy', this.energy - energyDecay);
    this._updateStat('clean', this.clean - cleanDecay);
    
	this._lastUpdate = now;
    this.store.set('pet.lastUpdateTime', now);
    
    // ✅ Ночью и в выходные утром кот не умирает
    const hour = new Date().getHours();
    const dayOfWeek = new Date().getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    // Ночь: 21:00–07:30 (будни) / 21:00–09:00 (выходные)
    const morningHour = isWeekend ? 9 : 7;
    const isNight = hour >= 21 || hour < morningHour;
    
    if (this.hunger <= 0 && !this.isDead && !isNight) {
        this.store.set('catIsDead', true);
        eventBus.emit('pet:death');
        eventBus.emit('sound:play', 'death');
        eventBus.emit('notification:show', `💀 ${this.name} умерла от голода...`);
    }
    
    // Авто-сон
    if (this.energy <= 15 && !this.isSleeping && !this.isSick && !this.isDead) {
        this._autoSleep();
    }
}

    updateTemporaryStates() {
        const now = Date.now();
        let changed = false;
        
        const sleepUntil = this.data.sleepUntil;
        if (sleepUntil && now >= sleepUntil) {
            this.store.set('pet.sleepUntil', null);
            this._updateStat('energy', this.energy + 50);
            eventBus.emit('notification:show', `😸 ${this.name} проснулась! +50% энергии`);
            eventBus.emit('pet:wakeup');
            changed = true;
        }
        
        const sickUntil = this.data.sickUntil;
        if (sickUntil && now >= sickUntil) {
            this.store.set('pet.sickUntil', null);
            this._updateStat('hunger', 99);
            eventBus.emit('notification:show', `😊 ${this.name} поправилась! Сытость 99%`);
            eventBus.emit('pet:recovered');
            changed = true;
        }
        
        return changed;
    }

    // ========== УНИЧТОЖЕНИЕ (ОТПИСКИ) ==========
    
    destroy() {
        if (this._aiInterval) {
            clearInterval(this._aiInterval);
            this._aiInterval = null;
        }
        
        this._unsubscribers.forEach(unsub => {
            if (typeof unsub === 'function') unsub();
        });
        this._unsubscribers = [];
    }
}

export default Pet;