// ============================================
// js/04-services/TelemetryService.js
// СТАТИСТИКА (ЗАДАНИЯ + ПОКУПКИ + ДЕЙСТВИЯ)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

class TelemetryService {
    constructor(store) {
        this.store = store;
        this._isEnabled = localStorage.getItem('murka_telemetry_consent') === 'true';
        
        this._init();
        window.telemetryService = this;
    }

    setConsent(enabled) {
        this._isEnabled = enabled;
        localStorage.setItem('murka_telemetry_consent', enabled.toString());
    }

    _init() {
        if (!this._isEnabled) return;
        
        window.addEventListener('beforeunload', () => this._sendStats());
        setInterval(() => this._sendStats(), 5 * 60 * 1000);
        this._subscribeToEvents();
        
        console.log('📊 Статистика включена');
    }

    _subscribeToEvents() {
        // Счётчики действий
        let feedCount = 0;
        let playCount = 0;
        
        // ДЕТАЛЬНЫЙ СЧЁТЧИК ЗАДАНИЙ
        const заданияСчётчик = {
            make_bed: 0, tidy_clothes: 0, pack_backpack: 0, feed_cat: 0,
            brush_teeth_evening: 0, do_homework: 0, make_breakfast: 0,
            clear_table: 0, wash_dishes: 0, clean_room: 0, vacuum: 0,
            wash_windows: 0, help_dinner: 0, go_shopping: 0,
            organize_wardrobe: 0, deep_clean: 0, clean_fridge: 0, family_dinner: 0
        };
        
        // ✅ ДЕТАЛЬНЫЙ СЧЁТЧИК ПОКУПОК
        const покупкиСчётчик = {
            // Аксессуары
            hat: 0,        // розовый бант
            glasses: 0,    // модные очки
            scarf: 0,      // шарфик
            crown: 0,      // корона
            // Мебель
            bed: 0,        // лежанка
            pillow: 0,     // подушка
            house: 0,      // домик
            // Декор
            cactus: 0,     // кактус
            plant: 0,      // цветок
            toy: 0,        // игрушка
            // Умные вещи
            shelf: 0,      // книжная полка
            picture: 0     // картина
        };
        
        eventBus.on('pet:action', (data) => {
            if (data.actionType === 'feed') feedCount++;
            if (data.actionType === 'play') playCount++;
        });
        
        eventBus.on('shop:buy', (item) => {
            if (покупкиСчётчик[item.id] !== undefined) {
                покупкиСчётчик[item.id]++;
            }
        });
        
        eventBus.on('task:complete', (task) => {
            if (заданияСчётчик[task.id] !== undefined) {
                заданияСчётчик[task.id]++;
            }
        });
        
        eventBus.on('pet:levelUp', (level) => {
            this._saveEvent('повышение_уровня', { уровень: level.name });
        });
        
        eventBus.on('pet:death', () => {
            this._saveEvent('смерть_питомца', { серия: this.store.get('streak') });
        });
        
        eventBus.on('pet:resurrect', () => {
            this._saveEvent('воскрешение', {});
        });
        
        this._getCounters = () => ({ feedCount, playCount });
        this._getTaskCounters = () => ({ ...заданияСчётчик });
        this._getPurchaseCounters = () => ({ ...покупкиСчётчик });
        this._resetCounters = () => {
            feedCount = 0;
            playCount = 0;
            for (const key in заданияСчётчик) заданияСчётчик[key] = 0;
            for (const key in покупкиСчётчик) покупкиСчётчик[key] = 0;
        };
    }

    _getItemName(itemId) {
        const названия = {
            hat: 'розовый бант',
            glasses: 'модные очки',
            scarf: 'шарфик',
            crown: 'корона',
            bed: 'лежанка',
            pillow: 'подушка',
            house: 'домик',
            cactus: 'кактус',
            plant: 'цветок',
            toy: 'игрушка',
            shelf: 'книжная полка',
            picture: 'картина'
        };
        return названия[itemId] || itemId;
    }

    _getTaskName(taskId) {
        const названия = {
            make_bed: 'заправил постель',
            tidy_clothes: 'убрал одежду',
            pack_backpack: 'собрал рюкзак',
            feed_cat: 'покормил Мурку',
            brush_teeth_evening: 'почистил зубы',
            do_homework: 'сделал уроки',
            make_breakfast: 'приготовил завтрак',
            clear_table: 'убрал со стола',
            wash_dishes: 'помыл посуду',
            clean_room: 'убрал в комнате',
            vacuum: 'пропылесосил',
            wash_windows: 'помыл окна',
            help_dinner: 'помог с ужином',
            go_shopping: 'сходил в магазин',
            organize_wardrobe: 'разобрал шкаф',
            deep_clean: 'генеральная уборка',
            clean_fridge: 'помыл холодильник',
            family_dinner: 'семейный ужин'
        };
        return названия[taskId] || taskId;
    }

    _cleanEmptyTasks(taskCounters) {
        const result = {};
        for (const [task, count] of Object.entries(taskCounters)) {
            if (count > 0) {
                result[this._getTaskName(task)] = count;
            }
        }
        return result;
    }

    _cleanEmptyPurchases(purchaseCounters) {
        const result = {};
        for (const [item, count] of Object.entries(purchaseCounters)) {
            if (count > 0) {
                result[this._getItemName(item)] = count;
            }
        }
        return result;
    }

    async _sendStats() {
        if (!this._isEnabled) return;
        
        const state = this.store.getState();
        const counters = this._getCounters ? this._getCounters() : {};
        const taskCounters = this._getTaskCounters ? this._getTaskCounters() : {};
        const purchaseCounters = this._getPurchaseCounters ? this._getPurchaseCounters() : {};
        
        const статистика = {
            дата: new Date().toISOString().split('T')[0],
            время: new Date().toISOString(),
            
            // Прогресс игрока
            алмазы: state.gems,
            серия_дней: state.streak,
            уровень: this._getLevelName(state.streak),
            
            // Состояние питомца
            сытость: Math.round(state.pet?.hunger || 0),
            счастье: Math.round(state.pet?.happiness || 0),
            энергия: Math.round(state.pet?.energy || 0),
            чистота: Math.round(state.pet?.clean || 0),
            
            // Действия за период
            покормили: counters.feedCount || 0,
            поиграли: counters.playCount || 0,
            
            // ДЕТАЛЬНЫЕ ЗАДАНИЯ
            задания: this._cleanEmptyTasks(taskCounters),
            
            // ✅ ДЕТАЛЬНЫЕ ПОКУПКИ
            покупки: this._cleanEmptyPurchases(purchaseCounters),
            
            // Общая статистика
            выполнено_заданий_всего: this._countCompletedTasks(state.taskStatuses),
            куплено_предметов_всего: this._countPurchasedItems(state),
            открыто_достижений: Object.keys(state.achievements || {}).length
        };
        
        await this._saveToFirebase(статистика);
        if (this._resetCounters) this._resetCounters();
        
        console.log('📊 Статистика отправлена:', статистика.дата);
    }

    _saveEvent(событие, данные) {
        if (!this._isEnabled) return;
        
        const запись = {
            событие: событие,
            время: new Date().toISOString(),
            серия: this.store.get('streak') || 0,
            алмазы: this.store.get('gems') || 0,
            ...данные
        };
        
        this._saveToFirebaseEvent(запись);
    }

    _getLevelName(days) {
        if (days >= 21) return 'Легендарный';
        if (days >= 14) return 'Королевский';
        if (days >= 7) return 'Красавчик';
        if (days >= 3) return 'Подрос';
        return 'Котёнок';
    }

    _countCompletedTasks(taskStatuses) {
        let count = 0;
        for (const key in taskStatuses) {
            const status = typeof taskStatuses[key] === 'string' ? taskStatuses[key] : taskStatuses[key]?.status;
            if (status === 'rewarded') count++;
        }
        return count;
    }

    _countPurchasedItems(state) {
        return (state.purchasedAccessories?.length || 0) +
               (state.purchasedFurniture?.length || 0) +
               (state.purchasedDecor?.length || 0) +
               (state.purchasedSmart?.length || 0);
    }

    async _saveToFirebase(статистика) {
        const db = window.firebase?.database();
        if (!db) return;
        
        try {
            const путь = `статистика/${статистика.дата}`;
            await db.ref(путь).set(статистика);
        } catch (e) {
            console.warn('Ошибка сохранения статистики:', e);
        }
    }

    async _saveToFirebaseEvent(запись) {
        const db = window.firebase?.database();
        if (!db) return;
        
        try {
            const сегодня = new Date().toISOString().split('T')[0];
            const путь = `события/${сегодня}/${Date.now()}`;
            await db.ref(путь).set(запись);
        } catch (e) {
            console.warn('Ошибка сохранения события:', e);
        }
    }
}

export default TelemetryService;