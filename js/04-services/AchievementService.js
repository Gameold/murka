// ============================================
// js/04-services/AchievementService.js
// СИСТЕМА ДОСТИЖЕНИЙ И КВЕСТОВ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

class AchievementService {
    constructor(store) {
        this.store = store;
        this._achievements = this._loadAchievements();
        this._trackedStats = new Map();
        this._initTracking();
        this._subscribeToEvents();
    }

    _loadAchievements() {
        return {
            // Достижения за кормление
            'first_meal': {
                id: 'first_meal',
                name: 'Первая кормёжка',
                description: 'Покормить Мурку в первый раз',
                icon: '🍗',
                condition: (state) => (state.pet.feedCount || 0) >= 1,
                reward: { gems: 5, happiness: 5 },
                hidden: false
            },
            'care_master': {
                id: 'care_master',
                name: 'Заботливая хозяйка',
                description: 'Покормить Мурку 100 раз',
                icon: '👩‍🍼',
                condition: (state) => (state.pet.feedCount || 0) >= 100,
                reward: { gems: 100, title: 'Мастер заботы' },
                hidden: false,
                chain: ['first_meal']
            },
            
            // Достижения за серию
            'week_streak': {
                id: 'week_streak',
                name: 'Неделя заботы',
                description: '7 дней подряд заботиться о Мурке',
                icon: '📅',
                condition: (state) => (state.streak || 0) >= 7,
                progress: (state) => ({ current: Math.min(7, state.streak || 0), max: 7 }),
                reward: { gems: 50, happiness: 20 },
                hidden: false
            },
            'month_streak': {
                id: 'month_streak',
                name: 'Месяц с Муркой',
                description: '30 дней подряд заботиться о Мурке',
                icon: '🌟',
                condition: (state) => (state.streak || 0) >= 30,
                progress: (state) => ({ current: Math.min(30, state.streak || 0), max: 30 }),
                reward: { gems: 200, title: 'Верный друг' },
                hidden: false,
                chain: ['week_streak']
            },
            'care_master': {
                id: 'care_master',
                name: 'Заботливая хозяйка',
                description: 'Покормить Мурку 100 раз',
                icon: '👩‍🍼',
                condition: (state) => (state.pet.feedCount || 0) >= 100,
                progress: (state) => ({ current: Math.min(100, state.pet.feedCount || 0), max: 100 }),
                reward: { gems: 100, title: 'Мастер заботы' },
                hidden: false,
                chain: ['first_meal']
            },
            'legendary_streak': {
                id: 'legendary_streak',
                name: 'Легендарная забота',
                description: '100 дней подряд заботиться о Мурке',
                icon: '👑',
                condition: (state) => (state.streak || 0) >= 100,
                reward: { gems: 500, title: 'Легенда', badge: '🏆' },
                hidden: true  // Скрытое достижение
            },
            
            // Достижения за уровень
            'level_3': {
                id: 'level_3',
                name: 'Красавчик',
                description: 'Достичь 3-го уровня',
                icon: '😸',
                condition: (state) => this._getLevelIndex(state.streak || 0) >= 2,
                reward: { gems: 30, happiness: 15 },
                hidden: false
            },
            'level_4': {
                id: 'level_4',
                name: 'Королевская особа',
                description: 'Достичь 4-го уровня',
                icon: '😻',
                condition: (state) => this._getLevelIndex(state.streak || 0) >= 3,
                reward: { gems: 50, happiness: 25 },
                hidden: false,
                chain: ['level_3']
            },
            'level_5': {
                id: 'level_5',
                name: 'Живая легенда',
                description: 'Достичь 5-го уровня',
                icon: '😺🌟',
                condition: (state) => this._getLevelIndex(state.streak || 0) >= 4,
                reward: { gems: 100, title: 'Легендарная хозяйка' },
                hidden: false,
                chain: ['level_4']
            },
            
            // Достижения за алмазы
            'saver': {
                id: 'saver',
                name: 'Копилочка',
                description: 'Накопить 500 алмазов',
                icon: '💰',
                condition: (state) => (state.gems || 0) >= 500,
                reward: { gems: 50 },
                hidden: false
            },
            'millionaire': {
                id: 'millionaire',
                name: 'Алмазный магнат',
                description: 'Накопить 2000 алмазов',
                icon: '💎💎💎',
                condition: (state) => (state.gems || 0) >= 2000,
                reward: { gems: 200, title: 'Магнат' },
                hidden: true,
                chain: ['saver']
            },
            
            // Достижения за коллекцию
            'collector': {
                id: 'collector',
                name: 'Коллекционер',
                description: 'Купить 10 предметов',
                icon: '🛍️',
                condition: (state) => {
                    const total = (state.purchasedAccessories?.length || 0) +
                                 (state.purchasedFurniture?.length || 0) +
                                 (state.purchasedDecor?.length || 0) +
                                 (state.purchasedSmart?.length || 0);
                    return total >= 10;
                },
                reward: { gems: 75 },
                hidden: false
            },
            'full_collection': {
                id: 'full_collection',
                name: 'Всё для любимой',
                description: 'Купить все предметы',
                icon: '🏆',
                condition: (state) => {
                    const totalItems = 13; // Всего предметов в магазине
                    const purchased = (state.purchasedAccessories?.length || 0) +
                                     (state.purchasedFurniture?.length || 0) +
                                     (state.purchasedDecor?.length || 0) +
                                     (state.purchasedSmart?.length || 0);
                    return purchased >= totalItems;
                },
                reward: { gems: 300, title: 'Щедрая душа' },
                hidden: false,
                chain: ['collector']
            },
            
            // Секретные достижения
            'speedrun': {
                id: 'speedrun',
                name: 'Быстрый старт',
                description: 'Достичь 7-й серии за первую неделю',
                icon: '🏃‍♀️',
                condition: (state) => {
                    const firstWeek = state.firstWeekDate;
                    if (!firstWeek) return false;
                    const daysSinceStart = (Date.now() - firstWeek) / (1000 * 3600 * 24);
                    return daysSinceStart <= 7 && (state.streak || 0) >= 7;
                },
                reward: { gems: 100, badge: '⚡' },
                hidden: true
            },
            'night_owl': {
                id: 'night_owl',
                name: 'Ночная сова',
                description: 'Покормить Мурку после полуночи',
                icon: '🦉',
                condition: (state) => {
                    const lastFeed = state.pet.feedLastTime;
                    if (!lastFeed) return false;
                    const hour = new Date(lastFeed).getHours();
                    return hour >= 0 && hour <= 5;
                },
                reward: { gems: 25, happiness: 10 },
                hidden: true
            },
            'rescuer': {
                id: 'rescuer',
                name: 'Спасатель',
                description: 'Воскресить Мурку после смерти',
                icon: '🌸',
                condition: (state) => (state.deathCount || 0) >= 1,
                reward: { gems: 50 },
                hidden: true
            }
        };
    }

    _getLevelIndex(days) {
        if (days >= 21) return 4;
        if (days >= 14) return 3;
        if (days >= 7) return 2;
        if (days >= 3) return 1;
        return 0;
    }

    _initTracking() {
        // Отмечаем первую неделю, если её нет
        const state = this.store.getState();
        if (!state.firstWeekDate && state.streak > 0) {
            this.store.set('firstWeekDate', Date.now());
        }
        
        // Счётчик смертей
        if (state.deathCount === undefined) {
            this.store.set('deathCount', 0);
        }
    }

    _subscribeToEvents() {
        // Подписка на изменения состояния
        this.store.subscribeAll((key, newValue, oldValue, state) => {
            this._checkAllAchievements(state);
        });
        
        // Подписка на события
        eventBus.on('pet:death', () => {
            const deathCount = (this.store.get('deathCount') || 0) + 1;
            this.store.set('deathCount', deathCount);
            this._checkAllAchievements(this.store.getState());
        });
        
        eventBus.on('pet:feed', () => {
            this._checkAllAchievements(this.store.getState());
        });
        
        eventBus.on('shop:buy', () => {
            this._checkAllAchievements(this.store.getState());
        });
    }

    _checkAllAchievements(state) {
        const completed = this.store.get('achievements') || {};
        let newCompleted = false;
        
        for (const [id, achievement] of Object.entries(this._achievements)) {
            if (completed[id]) continue;
            
            // Проверка цепочки
            if (achievement.chain) {
                const allPrevCompleted = achievement.chain.every(prevId => completed[prevId]);
                if (!allPrevCompleted) continue;
            }
            
            // Проверка условия
            if (achievement.condition(state)) {
                this._unlockAchievement(id, achievement);
                newCompleted = true;
            }
        }
        
        if (newCompleted) {
            this._saveAchievements();
        }
    }

    _unlockAchievement(id, achievement) {
        const completed = this.store.get('achievements') || {};
        completed[id] = {
            unlockedAt: Date.now(),
            claimed: false
        };
        this.store.set('achievements', completed);
        
        // Показываем уведомление
        eventBus.emit('achievement:unlock', {
            id,
            name: achievement.name,
            description: achievement.description,
            icon: achievement.icon,
            reward: achievement.reward
        });
        
        eventBus.emit('notification:show', `🏆 ДОСТИЖЕНИЕ! ${achievement.name} 🏆`);
        eventBus.emit('sound:play', 'levelup');
    }

    claimReward(achievementId) {
        const completed = this.store.get('achievements') || {};
        const achievementData = completed[achievementId];
        const achievement = this._achievements[achievementId];
        
        if (!achievementData || achievementData.claimed) return false;
        if (!achievement || !achievement.reward) return false;
        
        // Выдаём награду
        const gems = this.store.get('gems');
        const pet = this.store.get('pet');
        
        if (achievement.reward.gems) {
            this.store.set('gems', gems + achievement.reward.gems);
        }
        
        if (achievement.reward.happiness && pet) {
            pet.happiness = Math.min(100, pet.happiness + achievement.reward.happiness);
            this.store.set('pet', pet);
        }
        
        if (achievement.reward.title) {
            this.store.set('playerTitle', achievement.reward.title);
        }
        
        if (achievement.reward.badge) {
            const badges = this.store.get('badges') || [];
            badges.push(achievement.reward.badge);
            this.store.set('badges', badges);
        }
        
        // Отмечаем как полученное
        achievementData.claimed = true;
        this.store.set('achievements', completed);
        
        eventBus.emit('notification:show', `🎁 Награда получена! +${achievement.reward.gems || 0}💎`);
        eventBus.emit('sound:play', 'reward');
        
        return true;
    }

    _saveAchievements() {
        // Сохраняем через store (автоматически)
        const completed = this.store.get('achievements');
        this.store.set('achievements', completed);
    }

    // ========== ПРОГРЕСС ПО ДОСТИЖЕНИЮ ==========
    
    getProgressForAchievement(achievementId) {
        const achievement = this._achievements[achievementId];
        if (!achievement || !achievement.progress) return null;
        
        const state = this.store.getState();
        try {
            return achievement.progress(state);
        } catch (e) {
            return null;
        }
    }

    getUnlockedAchievements() {  
	        const completed = this.store.get('achievements') || {};
        return Object.keys(completed).map(id => ({
            ...this._achievements[id],
            unlockedAt: completed[id].unlockedAt,
            claimed: completed[id].claimed
        }));
    }

    getLockedAchievements() {
        const completed = this.store.get('achievements') || {};
        return Object.entries(this._achievements)
            .filter(([id]) => !completed[id])
            .map(([id, achievement]) => achievement);
    }

    getProgress() {
        const completed = this.store.get('achievements') || {};
        const total = Object.keys(this._achievements).length;
        const unlocked = Object.keys(completed).length;
        const claimed = Object.values(completed).filter(c => c.claimed).length;
        
        return {
            total,
            unlocked,
            claimed,
            percent: Math.round((unlocked / total) * 100)
        };
    }
}

export default AchievementService;