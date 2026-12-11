// ============================================
// js/04-services/HistoryService.js
// ИСТОРИЯ ДЕЙСТВИЙ (лог событий)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

class HistoryService {
    constructor(store) {
        this.store = store;
        this._maxHistorySize = 100;
        this._init();
        this._subscribe();
    }

    _init() {
        // Убеждаемся, что история есть
        if (!this.store.get('history')) {
            this.store.set('history', []);
        }
    }

    _subscribe() {
        // Подписка на события
        eventBus.on('pet:action', (data) => {
            this.addEntry('pet_action', {
                action: data.actionType,
                subAction: data.subType,
                effects: data.effects,
                free: data.free
            });
        });
        
        eventBus.on('pet:sleep', () => {
            this.addEntry('pet_sleep', { message: 'Мурка уснула' });
        });
        
        eventBus.on('pet:wakeup', () => {
            this.addEntry('pet_wakeup', { message: 'Мурка проснулась' });
        });
        
        eventBus.on('pet:sick', () => {
            this.addEntry('pet_sick', { message: 'Мурка заболела' });
        });
        
        eventBus.on('pet:cured', () => {
            this.addEntry('pet_cured', { message: 'Мурка выздоровела' });
        });
        
        eventBus.on('pet:levelUp', (level) => {
            this.addEntry('level_up', { level: level.name, reward: '20💎' });
        });
        
        eventBus.on('task:complete', (task) => {
            this.addEntry('task_complete', { taskId: task.id, reward: task.reward });
        });
        
        eventBus.on('task:approved', (task) => {
            this.addEntry('task_approved', { taskId: task.id });
        });
        
        eventBus.on('shop:buy', (item) => {
            this.addEntry('shop_buy', { itemId: item.id, price: item.price });
        });
        
        eventBus.on('chest:open', () => {
            this.addEntry('chest_open', { reward: '50💎, 15% счастья' });
        });
        
        eventBus.on('achievement:unlock', (achievement) => {
            this.addEntry('achievement', { name: achievement.name });
        });
    }

    addEntry(type, data) {
        const history = this.store.get('history') || [];
        
        const entry = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 6),
            timestamp: Date.now(),
            type: type,
            data: data,
            petState: {
                hunger: Math.floor(this.store.get('pet')?.hunger || 0),
                happiness: Math.floor(this.store.get('pet')?.happiness || 0),
                energy: Math.floor(this.store.get('pet')?.energy || 0),
                clean: Math.floor(this.store.get('pet')?.clean || 0)
            },
            resources: {
                gems: this.store.get('gems') || 0,
                streak: this.store.get('streak') || 0
            }
        };
        
        history.unshift(entry);
        
        // Ограничиваем размер
        while (history.length > this._maxHistorySize) {
            history.pop();
        }
        
        this.store.set('history', history);
    }

    getHistory(limit = 50, type = null) {
        let history = this.store.get('history') || [];
        
        if (type) {
            history = history.filter(entry => entry.type === type);
        }
        
        return history.slice(0, limit);
    }

    getHistoryByDate(date) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        
        const history = this.store.get('history') || [];
        return history.filter(entry => 
            entry.timestamp >= startOfDay.getTime() && 
            entry.timestamp <= endOfDay.getTime()
        );
    }

    getTodayStats() {
        const today = new Date();
        const history = this.getHistoryByDate(today);
        
        const stats = {
            feedCount: 0,
            playCount: 0,
            petCount: 0,
            taskCompleteCount: 0,
            gemsEarned: 0,
            gemsSpent: 0
        };
        
        for (const entry of history) {
            switch (entry.type) {
                case 'pet_action':
                    if (entry.data.action === 'feed') stats.feedCount++;
                    if (entry.data.action === 'play') stats.playCount++;
                    if (entry.data.action === 'pet') stats.petCount++;
                    break;
                case 'task_complete':
                    stats.taskCompleteCount++;
                    stats.gemsEarned += entry.data.reward;
                    break;
                case 'shop_buy':
                    stats.gemsSpent += entry.data.price;
                    break;
                case 'chest_open':
                    stats.gemsEarned += 50;
                    break;
            }
        }
        
        return stats;
    }

    clearHistory() {
        this.store.set('history', []);
        eventBus.emit('notification:show', '🗑️ История очищена');
    }

    // Форматирование для отображения
    formatEntry(entry) {
        const date = new Date(entry.timestamp);
        const time = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        
        switch (entry.type) {
            case 'pet_action':
                const actionNames = {
                    feed: 'покормила',
                    milk: 'напоила',
                    pet: 'погладила',
                    play: 'поиграла',
                    brush: 'расчесала',
                    bathe: 'искупала',
                    gift: 'подарила подарок'
                };
                const actionName = actionNames[entry.data.action] || entry.data.action;
                const effects = [];
                if (entry.data.effects?.hunger) effects.push(`+${entry.data.effects.hunger}% сытости`);
                if (entry.data.effects?.happiness) effects.push(`+${entry.data.effects.happiness}% счастья`);
                if (entry.data.effects?.energy) effects.push(`+${entry.data.effects.energy}% энергии`);
                if (entry.data.effects?.clean) effects.push(`+${entry.data.effects.clean}% чистоты`);
                
                return {
                    time,
                    icon: this._getActionIcon(entry.data.action),
                    text: `Ты ${actionName} Мурку`,
                    details: effects.join(', '),
                    type: entry.type
                };
                
            case 'task_complete':
                return {
                    time,
                    icon: '✅',
                    text: `Выполнено задание: ${entry.data.taskId}`,
                    details: `+${entry.data.reward}💎`,
                    type: entry.type
                };
                
            case 'level_up':
                return {
                    time,
                    icon: '⭐',
                    text: `Новый уровень! ${entry.data.level}`,
                    details: entry.data.reward,
                    type: entry.type
                };
                
            case 'chest_open':
                return {
                    time,
                    icon: '🎁',
                    text: 'Открыт сундучок',
                    details: entry.data.reward,
                    type: entry.type
                };
                
            case 'achievement':
                return {
                    time,
                    icon: '🏆',
                    text: `Достижение: ${entry.data.name}`,
                    details: '',
                    type: entry.type
                };
                
            default:
                return {
                    time,
                    icon: '📝',
                    text: entry.data.message || entry.type,
                    details: '',
                    type: entry.type
                };
        }
    }

    _getActionIcon(action) {
        const icons = {
            feed: '🍗',
            milk: '🥛',
            pet: '✋',
            play: '🎮',
            brush: '🪮',
            bathe: '🛁',
            gift: '🎁'
        };
        return icons[action] || '🐱';
    }
}

export default HistoryService;