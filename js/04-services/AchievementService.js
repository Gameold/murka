// ============================================
// js/04-services/AchievementService.js
// ВЕРСИЯ 3.0 — новая система достижений
// + 22 достижения с прогресс-барами
// + 3 секретных с интригой
// + титулы (без бонусов)
// + компактные данные для UI
// ============================================

import { eventBus } from '../02-core/EventBus.js';

class AchievementService {
    constructor(store) {
        this.store = store;
        this._achievements = this._loadAchievements();
        this._initTracking();
        this._subscribeToEvents();
    }

    _loadAchievements() {
        return {
            // ===== КОРМЛЕНИЕ =====
            'feed_1': {
                id: 'feed_1',
                name: 'Первая ложка',
                description: 'Покорми Мурку 1 раз',
                icon: '🍗',
                category: 'care',
                rarity: 'common',
                order: 1,
                condition: (s) => (s.pet?.feedCount || 0) >= 1,
                progress: (s) => ({ current: Math.min(1, s.pet?.feedCount || 0), max: 1 }),
                reward: { gems: 5 },
                hidden: false
            },
            'feed_50': {
                id: 'feed_50',
                name: 'Заботливая хозяйка',
                description: 'Покорми Мурку 50 раз',
                icon: '👩‍🍼',
                category: 'care',
                rarity: 'rare',
                order: 2,
                condition: (s) => (s.pet?.feedCount || 0) >= 50,
                progress: (s) => ({ current: Math.min(50, s.pet?.feedCount || 0), max: 50 }),
                reward: { gems: 50 },
                hidden: false
            },
            'feed_200': {
                id: 'feed_200',
                name: 'Мастер заботы',
                description: 'Покорми Мурку 200 раз',
                icon: '🏅',
                category: 'care',
                rarity: 'epic',
                order: 3,
                condition: (s) => (s.pet?.feedCount || 0) >= 200,
                progress: (s) => ({ current: Math.min(200, s.pet?.feedCount || 0), max: 200 }),
                reward: { gems: 150, title: 'Мастер заботы' },
                hidden: false
            },

            // ===== СЕРИЯ =====
            'streak_3': {
                id: 'streak_3',
                name: 'Первые шаги',
                description: '3 дня подряд выполняй обязательные дела',
                icon: '🌱',
                category: 'streak',
                rarity: 'common',
                order: 10,
                condition: (s) => (s.streak || 0) >= 3,
                progress: (s) => ({ current: Math.min(3, s.streak || 0), max: 3 }),
                reward: { gems: 10 },
                hidden: false
            },
            'streak_7': {
                id: 'streak_7',
                name: 'Неделя силы',
                description: '7 дней подряд',
                icon: '📅',
                category: 'streak',
                rarity: 'rare',
                order: 11,
                condition: (s) => (s.streak || 0) >= 7,
                progress: (s) => ({ current: Math.min(7, s.streak || 0), max: 7 }),
                reward: { gems: 40 },
                hidden: false
            },
            'streak_30': {
                id: 'streak_30',
                name: 'Месяц с Муркой',
                description: '30 дней подряд',
                icon: '🌟',
                category: 'streak',
                rarity: 'epic',
                order: 12,
                condition: (s) => (s.streak || 0) >= 30,
                progress: (s) => ({ current: Math.min(30, s.streak || 0), max: 30 }),
                reward: { gems: 150, title: 'Верный друг' },
                hidden: false
            },
            'streak_100': {
                id: 'streak_100',
                name: 'Железная воля',
                description: '100 дней подряд',
                icon: '👑',
                category: 'streak',
                rarity: 'legendary',
                order: 13,
                condition: (s) => (s.streak || 0) >= 100,
                progress: (s) => ({ current: Math.min(100, s.streak || 0), max: 100 }),
                reward: { gems: 500, title: 'Легенда' },
                hidden: false
            },

            // ===== УРОВЕНЬ =====
            'level_3': {
                id: 'level_3',
                name: 'Красавчик',
                description: 'Достичь 3 уровня (7 дней серии)',
                icon: '😸',
                category: 'level',
                rarity: 'common',
                order: 20,
                condition: (s) => this._getLevelIndex(s.streak || 0) >= 2,
                reward: { gems: 30 },
                hidden: false
            },
            'level_5': {
                id: 'level_5',
                name: 'Легендарный кот',
                description: 'Достичь 5 уровня (21 день серии)',
                icon: '😺🌟',
                category: 'level',
                rarity: 'epic',
                order: 21,
                condition: (s) => this._getLevelIndex(s.streak || 0) >= 4,
                reward: { gems: 100, title: 'Легендарный' },
                hidden: false
            },

            // ===== АЛМАЗЫ =====
            'gems_200': {
                id: 'gems_200',
                name: 'Копилочка',
                description: 'Накопи 200 алмазов',
                icon: '💰',
                category: 'gems',
                rarity: 'common',
                order: 30,
                condition: (s) => (s.gems || 0) >= 200,
                progress: (s) => ({ current: Math.min(200, s.gems || 0), max: 200 }),
                reward: { gems: 20 },
                hidden: false
            },
            'gems_1000': {
                id: 'gems_1000',
                name: 'Богач',
                description: 'Накопи 1000 алмазов',
                icon: '💎',
                category: 'gems',
                rarity: 'rare',
                order: 31,
                condition: (s) => (s.gems || 0) >= 1000,
                progress: (s) => ({ current: Math.min(1000, s.gems || 0), max: 1000 }),
                reward: { gems: 100 },
                hidden: false
            },
            'gems_5000': {
                id: 'gems_5000',
                name: 'Алмазный магнат',
                description: 'Накопи 5000 алмазов',
                icon: '💎💎💎',
                category: 'gems',
                rarity: 'epic',
                order: 32,
                condition: (s) => (s.gems || 0) >= 5000,
                progress: (s) => ({ current: Math.min(5000, s.gems || 0), max: 5000 }),
                reward: { gems: 500, title: 'Магнат' },
                hidden: false
            },

            // ===== КОЛЛЕКЦИЯ =====
            'buy_5': {
                id: 'buy_5',
                name: 'Начинающий коллекционер',
                description: 'Купи 5 предметов',
                icon: '🛍️',
                category: 'collection',
                rarity: 'common',
                order: 40,
                condition: (s) => this._countPurchases(s) >= 5,
                progress: (s) => ({ current: Math.min(5, this._countPurchases(s)), max: 5 }),
                reward: { gems: 25 },
                hidden: false
            },
            'buy_all': {
                id: 'buy_all',
                name: 'Всё для любимой',
                description: 'Купи все 12 предметов',
                icon: '🏆',
                category: 'collection',
                rarity: 'epic',
                order: 41,
                condition: (s) => this._countPurchases(s) >= 12,
                progress: (s) => ({ current: Math.min(12, this._countPurchases(s)), max: 12 }),
                reward: { gems: 200, title: 'Щедрая душа' },
                hidden: false
            },

            // ===== ГАЧА =====
            'gacha_10': {
                id: 'gacha_10',
                name: 'Первая удача',
                description: 'Прокрути гачу 10 раз',
                icon: '🎲',
                category: 'gacha',
                rarity: 'common',
                order: 50,
                condition: (s) => (s.gachaTotalSpins || 0) >= 10,
                progress: (s) => ({ current: Math.min(10, s.gachaTotalSpins || 0), max: 10 }),
                reward: { gems: 15 },
                hidden: false
            },
            'gacha_50': {
                id: 'gacha_50',
                name: 'Азартный игрок',
                description: 'Прокрути гачу 50 раз',
                icon: '🎰',
                category: 'gacha',
                rarity: 'rare',
                order: 51,
                condition: (s) => (s.gachaTotalSpins || 0) >= 50,
                progress: (s) => ({ current: Math.min(50, s.gachaTotalSpins || 0), max: 50 }),
                reward: { gems: 75 },
                hidden: false
            },
            'gacha_200': {
                id: 'gacha_200',
                name: 'Мастер рулетки',
                description: 'Прокрути гачу 200 раз',
                icon: '🎯',
                category: 'gacha',
                rarity: 'epic',
                order: 52,
                condition: (s) => (s.gachaTotalSpins || 0) >= 200,
                progress: (s) => ({ current: Math.min(200, s.gachaTotalSpins || 0), max: 200 }),
                reward: { gems: 300, title: 'Мастер рулетки' },
                hidden: false
            },
            'gacha_500': {
                id: 'gacha_500',
                name: 'Легенда гачи',
                description: 'Прокрути гачу 500 раз',
                icon: '🍀',
                category: 'gacha',
                rarity: 'legendary',
                order: 53,
                condition: (s) => (s.gachaTotalSpins || 0) >= 500,
                progress: (s) => ({ current: Math.min(500, s.gachaTotalSpins || 0), max: 500 }),
                reward: { gems: 1000, title: 'Король удачи' },
                hidden: false
            },
            'gacha_1000': {
                id: 'gacha_1000',
                name: 'Безумный крутильщик',
                description: 'Прокрути гачу 1000 раз',
                icon: '🎲✨',
                category: 'gacha',
                rarity: 'mythic',
                order: 54,
                condition: (s) => (s.gachaTotalSpins || 0) >= 1000,
                progress: (s) => ({ current: Math.min(1000, s.gachaTotalSpins || 0), max: 1000 }),
                reward: { gems: 2500, title: 'Безумный' },
                hidden: false
            },

            // ===== ПИТОМЕЦ =====
            'first_full': {
                id: 'first_full',
                name: 'Идеальный день',
                description: 'Все 4 стата Мурки = 100% одновременно',
                icon: '✨',
                category: 'pet',
                rarity: 'rare',
                order: 60,
                condition: (s) => {
                    const p = s.pet || {};
                    return p.hunger >= 100 && p.happiness >= 100 && p.energy >= 100 && p.clean >= 100;
                },
                reward: { gems: 30 },
                hidden: false
            },

            // ===== СЕКРЕТНЫЕ =====
            'secret_sprout': {
                id: 'secret_sprout',
                name: 'Первый росток',
                description: 'Заботься о Мурке 30 дней подряд без единого пропуска',
                secretDescription: '❓ Говорят, если заботиться о Мурке каждый день — однажды случится маленькое чудо...',
                icon: '🌱',
                category: 'secret',
                rarity: 'epic',
                order: 90,
                condition: (s) => (s.streak || 0) >= 30,
                progress: (s) => ({ current: Math.min(30, s.streak || 0), max: 30 }),
                reward: { gems: 500, title: 'Садовник' },
                hidden: true
            },
            'secret_artist': {
                id: 'secret_artist',
                name: 'Художник',
                description: 'Купи и активируй одновременно: аксессуар + мебель + декор + умную вещь',
                secretDescription: '❓ Мурка любит красивые вещи. Говорят, если украсить комнату по-особенному...',
                icon: '🎨',
                category: 'secret',
                rarity: 'rare',
                order: 91,
                condition: (s) => {
                    return !!(s.pet?.currentAccessory && s.activeRight && s.activeLeft && s.activeTop);
                },
                reward: { gems: 80, title: 'Дизайнер' },
                hidden: true
            },
            'secret_marathon': {
                id: 'secret_marathon',
                name: 'Марафонец',
                description: 'Выполни 50 действий за один день (кормления, игры, уход)',
                secretDescription: '❓ Говорят, у Мурки есть скрытая энергия. Но чтобы её разбудить...',
                icon: '🏃',
                category: 'secret',
                rarity: 'epic',
                order: 92,
                condition: (s) => {
                    return (s.dailyActionsCount || 0) >= 50;
                },
                progress: (s) => ({ current: Math.min(50, s.dailyActionsCount || 0), max: 50 }),
                reward: { gems: 150, title: 'Марафонец' },
                hidden: true
            }
        };
    }

    _countPurchases(s) {
        return (s.purchasedAccessories?.length || 0) +
               (s.purchasedFurniture?.length || 0) +
               (s.purchasedDecor?.length || 0) +
               (s.purchasedSmart?.length || 0);
    }

    _getLevelIndex(days) {
        if (days >= 21) return 4;
        if (days >= 14) return 3;
        if (days >= 7) return 2;
        if (days >= 3) return 1;
        return 0;
    }

    _initTracking() {
        const state = this.store.getState();
        if (state.deathCount === undefined) {
            this.store.set('deathCount', 0);
        }
        if (state.dailyActionsCount === undefined) {
            this.store.set('dailyActionsCount', 0);
        }
        if (state.unlockedTitles === undefined) {
            this.store.set('unlockedTitles', []);
        }
    }

    _subscribeToEvents() {
        this.store.subscribeAll(() => {
            this._checkAllAchievements(this.store.getState());
        });

        eventBus.on('pet:action', () => {
            // ✅ Счётчик действий за день для «Марафонца»
            const count = (this.store.get('dailyActionsCount') || 0) + 1;
            this.store.set('dailyActionsCount', count);
            this._checkAllAchievements(this.store.getState());
        });

        eventBus.on('pet:death', () => {
            const deathCount = (this.store.get('deathCount') || 0) + 1;
            this.store.set('deathCount', deathCount);
        });
    }

    _checkAllAchievements(state) {
        const completed = this.store.get('achievements') || {};
        let changed = false;
        for (const [id, ach] of Object.entries(this._achievements)) {
            if (completed[id]) continue;
            try {
                if (ach.condition(state)) {
                    this._unlockAchievement(id, ach);
                    changed = true;
                }
            } catch (e) {
                console.warn(`Ошибка проверки достижения ${id}:`, e);
            }
        }
        if (changed) this._saveAchievements();
    }

    _unlockAchievement(id, ach) {
        const completed = this.store.get('achievements') || {};
        completed[id] = { unlockedAt: Date.now(), claimed: false };
        this.store.set('achievements', completed);

        eventBus.emit('achievement:unlock', {
            id, name: ach.name, description: ach.description,
            icon: ach.icon, reward: ach.reward
        });
        eventBus.emit('notification:show', `🏆 ДОСТИЖЕНИЕ! ${ach.name} 🏆`);
        eventBus.emit('sound:play', 'levelup');
        eventBus.emit('confetti:start');
    }

    claimReward(achievementId) {
        const completed = this.store.get('achievements') || {};
        const data = completed[achievementId];
        const ach = this._achievements[achievementId];
        if (!data || data.claimed || !ach || !ach.reward) return false;

        const gems = this.store.get('gems') || 0;
        const pet = this.store.get('pet');

        if (ach.reward.gems) this.store.set('gems', gems + ach.reward.gems);
        if (ach.reward.happiness && pet) {
            pet.happiness = Math.min(100, pet.happiness + ach.reward.happiness);
            this.store.set('pet', pet);
        }
        if (ach.reward.title) {
            const titles = this.store.get('unlockedTitles') || [];
            if (!titles.includes(ach.reward.title)) {
                titles.push(ach.reward.title);
                this.store.set('unlockedTitles', titles);
            }
        }

        data.claimed = true;
        this.store.set('achievements', completed);

        eventBus.emit('notification:show', `🎁 Награда получена! +${ach.reward.gems || 0}💎`);
        eventBus.emit('sound:play', 'reward');
        return true;
    }

    _saveAchievements() {
        this.store.set('achievements', this.store.get('achievements'));
    }

    getProgressForAchievement(id) {
        const ach = this._achievements[id];
        if (!ach || !ach.progress) return null;
        try { return ach.progress(this.store.getState()); }
        catch (e) { return null; }
    }

    getUnlockedAchievements() {
        const completed = this.store.get('achievements') || {};
        return Object.keys(completed)
            .map(id => ({
                ...this._achievements[id],
                unlockedAt: completed[id].unlockedAt,
                claimed: completed[id].claimed
            }))
            .filter(a => a.id)
            .sort((a, b) => (a.order || 999) - (b.order || 999));
    }

    getLockedAchievements() {
        const completed = this.store.get('achievements') || {};
        return Object.entries(this._achievements)
            .filter(([id]) => !completed[id])
            .filter(([id, ach]) => !ach.hidden)
            .map(([id, ach]) => ach)
            .sort((a, b) => (a.order || 999) - (b.order || 999));
    }

    getSecretAchievements() {
        const completed = this.store.get('achievements') || {};
        return Object.entries(this._achievements)
            .filter(([id, ach]) => ach.hidden)
            .map(([id, ach]) => ({
                ...ach,
                unlocked: !!completed[id],
                claimed: completed[id]?.claimed || false
            }))
            .sort((a, b) => (a.order || 999) - (b.order || 999));
    }

    getProgress() {
        const completed = this.store.get('achievements') || {};
        const total = Object.keys(this._achievements).length;
        const unlocked = Object.keys(completed).length;
        const claimed = Object.values(completed).filter(c => c.claimed).length;
        return {
            total, unlocked, claimed,
            percent: total ? Math.round((unlocked / total) * 100) : 0
        };
    }

    getTitles() {
        return this.store.get('unlockedTitles') || [];
    }

    getActiveTitle() {
        return this.store.get('playerTitle') || null;
    }

    setActiveTitle(title) {
        this.store.set('playerTitle', title);
        eventBus.emit('notification:show', title ? `🎖️ Титул: ${title}` : '🎖️ Титул снят');
        if (window.__storage__) window.__storage__._saveNow();
    }
}

export default AchievementService;