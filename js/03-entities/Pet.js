// ============================================
// js/03-entities/Pet.js
// ВЕРСИЯ 2.5
// + голод никогда не 0 (минимум 1)
// + смерть только по consecutiveMissedDays
// + playYarnCount в счётчиках
// + _openGiftModal проверяет кулдаун
// + wakeup/medicine обновляют счётчики
// + ПРИ ЗАСЫПАНИИ сразу +15% энергии (сохраняется в облако)
// + ВО СНЕ +1%/мин (до +30% за 15 мин)
// + _applySleepEnergy — без порога, микро-приросты
// ============================================

import { eventBus } from '../02-core/EventBus.js';
import { CONFIG, ACTIONS } from '../00-config/game.js';
import { getLevelByDays, getNextLevel } from '../00-config/levels.js';

function forceSave() {
    if (window.__storage__) {
        window.__storage__._saveLocal();
        window.__storage__._saveToCloud();
    }
}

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

    get name() { return this.store.get('petName') || 'Мурка'; }
    get data() { return this.store.get('pet') || {}; }
    get hunger() { return this.data.hunger || 0; }
    get happiness() { return this.data.happiness || 0; }
    get energy() { return this.data.energy || 0; }
    get clean() { return this.data.clean || 0; }
    get isSleeping() { return this.data.sleepUntil && Date.now() < this.data.sleepUntil; }
    get isSick() { return this.data.sickUntil && Date.now() < this.data.sickUntil; }
    get isDead() { return this.store.get('catIsDead') || false; }
    get level() {
        const days = this.store.get('streak') || 0;
        return getLevelByDays(days);
    }
    get daysToNextLevel() {
        const days = this.store.get('streak') || 0;
        const nextLevel = getNextLevel(days);
        return nextLevel ? nextLevel.minDays - days : 0;
    }

    _initPersonality() {
        const saved = this.store.get('personality');
        if (saved) { this._personality = saved; return; }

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

    // ✅ Голод: минимум 1. Остальные: 0..100. Порог 0.001 — микро-приросты не теряются
    _updateStat(stat, newValue, minVal = 0, maxVal = 100) {
        if (stat === 'hunger') {
            maxVal = 110;
            minVal = 1;
        } else {
            minVal = 0;
            maxVal = 100;
        }

        const clamped = Math.min(maxVal, Math.max(minVal, newValue));
        const current = this.data[stat];
        if (Math.abs(current - clamped) < 0.001) return false;
        this.store.set(`pet.${stat}`, clamped);
        return true;
    }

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

        return { actionConfig, countKey, currentCount, remainingFree, needsPayment, price, canAfford, freeLimit: actionConfig.freeLimit };
    }

    performAction(actionKey, subType = null) {
        const can = this.canPerformAction(actionKey, subType);
        if (!can.ok) {
            this._showCannotPerformMessage(can);
            return { success: false, reason: can.reason };
        }

        if (actionKey === 'wakeup') return this._wakeup();
        if (actionKey === 'medicine') return this._medicine();
        if (actionKey === 'sleep') return this._sleep();
        if (actionKey === 'gift') return this._openGiftModal();

        const costInfo = this.getActionCostAndLimits(actionKey, subType);
        if (!costInfo || !costInfo.canAfford) {
            if (costInfo?.needsPayment) {
                eventBus.emit('notification:show', `💔 Нужно ${costInfo.price}💎!`);
            }
            return { success: false, reason: 'cannot_afford' };
        }

        const effects = this._getActionEffects(actionKey, subType);
        const appliedEffects = {};

        for (const [stat, delta] of Object.entries(effects)) {
            const newValue = this[stat] + delta;
            this._updateStat(stat, newValue);
            appliedEffects[stat] = delta;
        }

        if (this._personality.happinessBonus) this._updateStat('happiness', this.happiness + this._personality.happinessBonus);
        if (this._personality.hungerBonus) this._updateStat('hunger', this.hunger + this._personality.hungerBonus);
        if (this._personality.energyBonus) this._updateStat('energy', this.energy + this._personality.energyBonus);

        let gemsSpent = 0;
        if (costInfo.needsPayment) {
            const currentGems = this.store.get('gems') || 0;
            this.store.set('gems', currentGems - costInfo.price);
            gemsSpent = costInfo.price;
        }

        const newCount = costInfo.currentCount + 1;
        this.store.set(`pet.${costInfo.countKey}`, newCount);

        let lastTimeKey = `${actionKey}LastTime`;
        if (subType && actionKey === 'play') {
            lastTimeKey = `play${subType.charAt(0).toUpperCase() + subType.slice(1)}LastTime`;
        } else if (subType) {
            lastTimeKey = `${actionKey}${subType.charAt(0).toUpperCase() + subType.slice(1)}LastTime`;
        }
        this.store.set(`pet.${lastTimeKey}`, Date.now());

        if (this.hunger > 100 && !this.isSick) this._makeSick();
        if (actionKey === 'play' && this.energy <= 15) this._autoSleep();

        forceSave();

        const actionName = this._getActionName(actionKey, subType);
        const isFree = !costInfo.needsPayment;
        const message = isFree
            ? `${actionName} бесплатно! ${this._formatEffects(appliedEffects)}`
            : `${actionName}! -${gemsSpent}💎, ${this._formatEffects(appliedEffects)}`;

        eventBus.emit('notification:show', message);
        eventBus.emit('pet:action', { actionKey, subType, effects: appliedEffects, free: isFree, gemsSpent });
        eventBus.emit('sound:play', this._getActionSound(actionKey));

        if (window.__storage__) window.__storage__._saveNow();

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
            feed: 'eat', pet: 'meow_happy', play: 'play', gift: 'reward',
            wakeup: 'wakeup', sleep: 'sleep', medicine: 'levelup'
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

    _openGiftModal() {
        const cooldown = this.getCooldownRemaining('gift');
        if (cooldown !== null && cooldown > 0) {
            const mins = Math.floor(cooldown / 60);
            const secs = cooldown % 60;
            eventBus.emit('notification:show', `⏳ Подарок доступен через ${mins}:${secs.toString().padStart(2, '0')}!`);
            return { success: false, reason: 'cooldown' };
        }

        const currentCount = this.data.giftCount || 0;
        this.store.set('pet.giftCount', currentCount + 1);
        this.store.set('pet.giftLastTime', Date.now());
        forceSave();

        eventBus.emit('gift:select');
        return { success: true };
    }

    _sleep() {
        const can = this.canPerformAction('sleep');
        if (!can.ok) {
            if (can.reason === 'cooldown') eventBus.emit('notification:show', `⏳ Подожди ${can.time} перед сном!`);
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

        // ✅ СРАЗУ +15% энергии при засыпании
        this._updateStat('energy', this.energy + 15);
        // ✅ sleepStartedAt — для остальных +15% (по +1%/мин)
        this.store.set('pet.sleepStartedAt', Date.now());

        forceSave();

        const message = costInfo.needsPayment
            ? `😴 ${this.name} уснула на 15 минут! -${gemsSpent}💎, +15% энергии`
            : `😴 ${this.name} уснула на 15 минут! +15% энергии`;

        eventBus.emit('notification:show', message);
        eventBus.emit('pet:sleep');
        eventBus.emit('sound:play', 'sleep');

        if (window.__storage__) window.__storage__._saveNow();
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
            eventBus.emit('notification:show', `💔 Нужно ${price}💎! У тебя ${gems}💎`);
            return { success: false };
        }

        // ✅ Досчитать остаток энергии за прошедший сон (после +15% при засыпании)
        this._applySleepEnergy();

        this.store.set('gems', gems - price);
        this.store.set('pet.sleepUntil', null);
        this.store.set('pet.sleepStartedAt', null);
        this._updateStat('happiness', this.happiness - 20);
        this.store.set('pet.wakeupCount', (this.data.wakeupCount || 0) + 1);
        this.store.set('pet.wakeupLastTime', Date.now());

        forceSave();
        eventBus.emit('notification:show', `🔔 ${this.name} разбужена! -${price}💎, счастье -20%`);
        eventBus.emit('sound:play', 'wakeup');

        if (window.__storage__) window.__storage__._saveNow();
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
            eventBus.emit('notification:show', `💔 Нужно ${price}💎!`);
            return { success: false };
        }

        this.store.set('gems', gems - price);
        this.store.set('pet.sickUntil', null);
        this._updateStat('hunger', 99);
        this.store.set('pet.medicineCount', (this.data.medicineCount || 0) + 1);

        forceSave();
        eventBus.emit('notification:show', `💊 ${this.name} вылечена! -${price}💎`);
        eventBus.emit('pet:cured');
        eventBus.emit('sound:play', 'levelup');

        if (window.__storage__) window.__storage__._saveNow();
        return { success: true };
    }

    // ✅ Автосон — тоже сразу +15% энергии
    _autoSleep() {
        if (this.isSleeping || this.isSick) return;
        this.store.set('pet.sleepUntil', Date.now() + CONFIG.SLEEP_DURATION_MS);
        this.store.set('pet.sleepStartedAt', Date.now());
        this._updateStat('energy', this.energy + 15);
        eventBus.emit('notification:show', `😴 ${this.name} устала и уснула! +15% энергии`);
        eventBus.emit('pet:autoSleep');
        forceSave();
    }

    /**
     * ✅ Досчитывает ОСТАТОК энергии за сон (+1%/мин, максимум ещё +15%).
     * Первые +15% уже даны при засыпании.
     */
    _applySleepEnergy() {
        const sleepStartedAt = this.data.sleepStartedAt;
        if (!sleepStartedAt) return;

        const now = Date.now();
        const sleepUntil = this.data.sleepUntil || now;
        const actualEnd = Math.min(now, sleepUntil);
        const sleepMs = Math.max(0, actualEnd - sleepStartedAt);
        if (sleepMs <= 0) return;

        // ✅ Остаток: 15% за 15 минут = 1%/мин = 0.01667%/сек
        const REMAINING_ENERGY = 15;
        const ENERGY_PER_MS = REMAINING_ENERGY / CONFIG.SLEEP_DURATION_MS;
        const energyGain = sleepMs * ENERGY_PER_MS;

        if (energyGain > 0.001) {
            this._updateStat('energy', this.energy + energyGain);
        }

        // Обновляем sleepStartedAt, чтобы не начислить дважды
        this.store.set('pet.sleepStartedAt', actualEnd);
    }

    updateStats() {
        if (this.isDead) return;

        const now = Date.now();
        const lastTime = this.data.lastUpdateTime || now;
        const hours = (now - lastTime) / (1000 * 3600);
        if (hours < 0.00028) return;

        const isOffline = hours > (30 / 3600);
        const offlineMultiplier = isOffline ? 0.33 : 1;

        const levelBonus = this.level.bonusMultiplier;
        const style = this.store.get('style') || 0;
        const beauty = this.store.get('beauty') || 0;

        const hungerDecay = 6 * hours * (1.5 - levelBonus) * offlineMultiplier;
        const happinessDecay = 4 * hours * (1.3 - levelBonus) * (1 - Math.min(0.7, style / 100)) * offlineMultiplier;
        const cleanDecay = 3 * hours * (1.4 - levelBonus) * (1 - Math.min(0.7, beauty / 100)) * offlineMultiplier;

        this._updateStat('hunger', this.hunger - hungerDecay);
        this._updateStat('happiness', this.happiness - happinessDecay);
        this._updateStat('clean', this.clean - cleanDecay);

        // ✅ Энергия: во сне — РАСТЁТ (+1%/мин остатка), бодрствуя — падает
        if (this.isSleeping) {
            this._applySleepEnergy();
        } else {
            const energyDecay = 5 * hours * offlineMultiplier;
            this._updateStat('energy', this.energy - energyDecay);
        }

        this._lastUpdate = now;
        this.store.set('pet.lastUpdateTime', now);

        if (this.energy <= 15 && !this.isSleeping && !this.isSick && !this.isDead) {
            console.log('😴 Автосон: energy =', this.energy);
            this._autoSleep();
            forceSave();
        }
    }

    updateTemporaryStates() {
        const now = Date.now();
        let changed = false;

        const sleepUntil = this.data.sleepUntil;
        if (sleepUntil && now >= sleepUntil) {
            // ✅ Досчитать остаток энергии за весь сон
            this._applySleepEnergy();

            this.store.set('pet.sleepUntil', null);
            this.store.set('pet.sleepStartedAt', null);
            eventBus.emit('notification:show', `😸 ${this.name} проснулась!`);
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

        if (changed) forceSave();
        return changed;
    }

    destroy() {
        if (this._aiInterval) { clearInterval(this._aiInterval); this._aiInterval = null; }
        this._unsubscribers.forEach(unsub => { if (typeof unsub === 'function') unsub(); });
        this._unsubscribers = [];
    }
}

export default Pet;