// ============================================
// js/03-entities/StateMachine.js
// КОНЕЧНЫЙ АВТОМАТ ДЛЯ УПРАВЛЕНИЯ СОСТОЯНИЯМИ ПИТОМЦА
// ============================================

import { eventBus } from '../02-core/EventBus.js';

// Определение всех состояний
const PET_STATES = {
    HAPPY: {
        id: 'happy',
        name: 'Счастлива',
        emoji: '😊',
        icon: '😊',
        bgColor: '#ffd70020',
        transitions: ['hungry', 'sleepy', 'sick', 'dirty'],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:moodChange', { from: sm._lastStateId, to: 'happy' });
        },
        onExit: (pet, sm) => {}
    },
    
    HUNGRY: {
        id: 'hungry',
        name: 'Голодна',
        emoji: '😾',
        icon: '🍗',
        bgColor: '#ff880020',
        transitions: ['happy', 'very_hungry', 'sick'],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:moodChange', { from: sm._lastStateId, to: 'hungry' });
            if (Math.random() < 0.3) eventBus.emit('pet:meow');
        },
        onExit: (pet, sm) => {}
    },
    
    VERY_HUNGRY: {
        id: 'very_hungry',
        name: 'Очень голодна',
        emoji: '😿',
        icon: '⚠️🍗',
        bgColor: '#ff440020',
        transitions: ['hungry', 'dead'],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:moodChange', { from: sm._lastStateId, to: 'very_hungry' });
            eventBus.emit('pet:meow_sad');
            eventBus.emit('notification:show', `⚠️ ${pet.name} очень голодна! Покорми её! ⚠️`);
        },
        onExit: (pet, sm) => {}
    },
    
    SLEEPY: {
        id: 'sleepy',
        name: 'Хочет спать',
        emoji: '😴',
        icon: '💤',
        bgColor: '#aaaaff20',
        transitions: ['happy', 'asleep', 'sick'],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:moodChange', { from: sm._lastStateId, to: 'sleepy' });
        },
        onExit: (pet, sm) => {}
    },
    
    ASLEEP: {
        id: 'asleep',
        name: 'Спит',
        emoji: '💤😴💤',
        icon: '😴💤',
        bgColor: '#6666aa20',
        transitions: ['happy'],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:moodChange', { from: sm._lastStateId, to: 'asleep' });
            eventBus.emit('pet:sleep');
        },
        onExit: (pet, sm) => {
            eventBus.emit('pet:wakeup');
        }
    },
    
    DIRTY: {
        id: 'dirty',
        name: 'Грязнуля',
        emoji: '😖',
        icon: '🧹',
        bgColor: '#aa886620',
        transitions: ['happy', 'sick'],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:moodChange', { from: sm._lastStateId, to: 'dirty' });
        },
        onExit: (pet, sm) => {}
    },
    
    SICK: {
        id: 'sick',
        name: 'Болеет',
        emoji: '🤢',
        icon: '😷',
        bgColor: '#aa444420',
        transitions: ['happy', 'dead'],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:moodChange', { from: sm._lastStateId, to: 'sick' });
            eventBus.emit('pet:sick');
            eventBus.emit('notification:show', `🤒 ${pet.name} заболела! Нужно лекарство!`);
        },
        onExit: (pet, sm) => {
            eventBus.emit('pet:cured');
        }
    },
    
    DEAD: {
        id: 'dead',
        name: 'Уснула навсегда',
        emoji: '💀😿💀',
        icon: '💀',
        bgColor: '#22222220',
        transitions: [],
        onEnter: (pet, sm) => {
            eventBus.emit('pet:death');
            eventBus.emit('notification:show', `💀 ${pet.name} уснула навсегда...`);
        },
        onExit: (pet, sm) => {
            eventBus.emit('pet:resurrect');
        }
    }
};

class PetStateMachine {
    constructor(pet) {
        this.pet = pet;
        this._currentState = PET_STATES.HAPPY;
        this._lastStateId = PET_STATES.HAPPY.id;  // ← исправлено: храним id
        this._stateHistory = [];
        this._maxHistory = 50;
        
        this._init();
    }

    _init() {
        // Восстанавливаем состояние из данных питомца, если есть
        const savedState = this.pet.data.lastState;
        if (savedState && PET_STATES[savedState]) {
            this._currentState = PET_STATES[savedState];
        }
        
        // Запускаем проверку состояний
        this._startStateChecker();
    }

    get current() {
        return this._currentState;
    }

    get currentId() {
        return this._currentState.id;
    }

    getCurrentEmoji() {
        return this._currentState.emoji;
    }

    getCurrentBgColor() {
        return this._currentState.bgColor;
    }

    // Проверка, можно ли перейти в состояние
    canTransition(toStateId) {
        const toState = PET_STATES[toStateId];
        if (!toState) return false;
        
        // Мёртвый не может перейти никуда (только воскрешение)
        if (this._currentState.id === 'dead' && toStateId !== 'happy') {
            return false;
        }
        
        return this._currentState.transitions.includes(toStateId);
    }

    // Переход в новое состояние
    transition(toStateId, force = false) {
        const toState = PET_STATES[toStateId];
        if (!toState) return false;
        
        if (!force && !this.canTransition(toStateId)) return false;
        
        // Выход из текущего состояния
        if (this._currentState.onExit) {
            this._currentState.onExit(this.pet, this);
        }
        
        // Сохраняем в историю
        this._stateHistory.unshift({
            from: this._currentState.id,
            to: toStateId,
            timestamp: Date.now()
        });
        
        if (this._stateHistory.length > this._maxHistory) {
            this._stateHistory.pop();
        }
        
        // Обновляем (исправлено: используем _lastStateId)
        this._lastStateId = this._currentState.id;
        this._currentState = toState;
        
        // Сохраняем в данные питомца
        this.pet.data.lastState = toStateId;
        
        // Вход в новое состояние
        if (toState.onEnter) {
            toState.onEnter(this.pet, this);
        }
        
        // Обновляем UI
        eventBus.emit('pet:stateChange', {
            from: this._lastStateId,
            to: toStateId,
            state: toState
        });
        
        return true;
    }

    // Автоматическая проверка и обновление состояния на основе статов
    updateFromStats() {
        if (this._currentState.id === 'dead') return;
        
        const hunger = this.pet.hunger;
        const happiness = this.pet.happiness;
        const energy = this.pet.energy;
        const clean = this.pet.clean;
        const isSleeping = this.pet.isSleeping;
        const isSick = this.pet.isSick;
        
        // Болезнь имеет приоритет
        if (isSick && this._currentState.id !== 'sick') {
            this.transition('SICK');
            return;
        }
        
        // Сон
        if (isSleeping && this._currentState.id !== 'asleep') {
            this.transition('ASLEEP');
            return;
        }
        
        // Смерть
        if (this.pet.isDead && this._currentState.id !== 'dead') {
            this.transition('DEAD');
            return;
        }
        
        // Не спим — проверяем остальное
        if (!isSleeping && this._currentState.id !== 'asleep') {
            // Очень голодна
            if (hunger <= 10 && this._currentState.id !== 'very_hungry') {
                this.transition('VERY_HUNGRY');
                return;
            }
            
            // Голодна
            if (hunger <= 30 && this._currentState.id !== 'hungry' && this._currentState.id !== 'very_hungry') {
                this.transition('HUNGRY');
                return;
            }
            
            // Грязная
            if (clean <= 20 && this._currentState.id !== 'dirty') {
                this.transition('DIRTY');
                return;
            }
            
            // Хочет спать
            if (energy <= 20 && this._currentState.id !== 'sleepy' && this._currentState.id !== 'asleep') {
                this.transition('SLEEPY');
                return;
            }
            
            // Счастлива (все статы в норме)
            if (hunger > 30 && happiness > 50 && energy > 30 && clean > 30 && 
                this._currentState.id !== 'happy') {
                this.transition('HAPPY');
                return;
            }
        }
    }

    _startStateChecker() {
        // Проверяем каждые 10 секунд
        setInterval(() => {
            this.updateFromStats();
        }, 10000);
    }

    // Получить историю состояний
    getHistory(limit = 10) {
        return this._stateHistory.slice(0, limit);
    }

    // Получить подсказку для текущего состояния
    getHint() {
        const hints = {
            happy: '🐱 Мурка счастлива! Продолжай заботиться о ней!',
            hungry: '🍗 Мурка голодна! Покорми её!',
            very_hungry: '⚠️ Мурка ОЧЕНЬ голодна! Срочно покорми!',
            sleepy: '😴 Мурка хочет спать! Уложи её!',
            asleep: '💤 Мурка спит. Не шуми!',
            dirty: '🧼 Мурка грязная! Искупай или расчеши её!',
            sick: '💊 Мурка заболела! Нужно лекарство!',
            dead: '💀 Мурка уснула навсегда... Воскреси её в настройках'
        };
        
        return hints[this._currentState.id] || '🐱 Заботься о Мурке!';
    }

    // Принудительное воскрешение
    resurrect() {
        if (this._currentState.id === 'dead') {
            this.transition('HAPPY', true);
            return true;
        }
        return false;
    }

    // Получить все доступные действия в текущем состоянии
    getAvailableActions() {
        const actions = {
            happy: ['feed', 'milk', 'pet', 'play', 'brush', 'bathe', 'gift'],
            hungry: ['feed', 'milk', 'pet'],
            very_hungry: ['feed', 'milk'],
            sleepy: ['sleep'],
            asleep: ['wakeup'],
            dirty: ['brush', 'bathe', 'litter'],
            sick: ['medicine'],
            dead: ['resurrect']
        };
        
        return actions[this._currentState.id] || [];
    }
}

export default PetStateMachine;