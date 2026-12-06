// ============================================
// js/05-ui/Header.js
// КОМПОНЕНТ ШАПКИ (дата, профиль, обновления)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let store = null;

export function initHeader(storeInstance) {
    store = storeInstance;
    updateDate();
    attachEvents();
    subscribeToStore();
    
    // Обновляем дату каждую минуту
    setInterval(updateDate, 60000);
}

function updateDate() {
    const now = new Date();
    const weekdays = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    
    const weekdayEl = document.getElementById('weekdayLabel');
    const dateEl = document.getElementById('dateLabel');
    
    if (weekdayEl) weekdayEl.innerHTML = weekdays[now.getDay()];
    if (dateEl) dateEl.innerHTML = `${now.getDate()} ${months[now.getMonth()]}`;
}

function attachEvents() {
    // Блок уровня
    const levelBlock = document.getElementById('headerLevelBlock');
    if (levelBlock) {
        levelBlock.addEventListener('click', () => {
            eventBus.emit('modal:open', 'levels');
        });
    }
    
    // Сундучок
    const chestBtn = document.getElementById('chestHeaderBtn');
    if (chestBtn) {
        chestBtn.addEventListener('click', () => {
            eventBus.emit('chest:open');
        });
    }
}

function subscribeToStore() {
    store.subscribe('gems', (value) => {
        const el = document.getElementById('gemCount');
        if (el) el.innerText = value;
    });
    
    store.subscribe('streak', (value) => {
        updateLevelDisplay(value);
    });
    
    store.subscribe('taskStatuses', () => {
        updateDailyProgress();
        updateMonthProgress();
    });
}

function updateLevelDisplay(streak) {
    const levelNameEl = document.getElementById('headerLevelName');
    const levelIconEl = document.getElementById('headerLevelIcon');
    const levelProgressFill = document.getElementById('headerLevelProgressFill');
    const levelNextEl = document.getElementById('headerLevelNext');
    
    if (!levelNameEl) return;
    
    const level = getLevelByDays(streak || 0);
    const levelIndex = getLevelIndex(streak || 0);
    const nextLevel = LEVELS[levelIndex + 1];
    const daysToNext = nextLevel ? nextLevel.minDays - (streak || 0) : 0;
    const percentToNext = nextLevel ? ((streak - level.minDays) / (nextLevel.minDays - level.minDays)) * 100 : 100;
    
    levelNameEl.innerHTML = `${level.name} (день ${streak || 0})`;
    levelIconEl.innerHTML = levelIndex >= 3 ? '👑' : (levelIndex >= 1 ? '⭐' : '🍼');
    
    if (levelProgressFill) {
        levelProgressFill.style.width = `${Math.min(100, percentToNext)}%`;
        levelProgressFill.style.background = nextLevel ? '#8bc34a' : '#ffd700';
    }
    
    if (levelNextEl) {
        if (!nextLevel) {
            levelNextEl.innerHTML = `🌟 Легенда! День ${streak || 0} 🌟`;
        } else if (daysToNext > 0) {
            levelNextEl.innerHTML = `До ${nextLevel.name}: ${daysToNext} ${getDaysWord(daysToNext)}`;
        } else {
            levelNextEl.innerHTML = `✅ Все дела сделаны! Завтра будет день ${(streak || 0) + 1}!`;
        }
    }
}

function updateDailyProgress() {
    const taskStatuses = store.get('taskStatuses') || {};
    const dailyRewarded = Object.keys(taskStatuses).filter(key => 
        key.startsWith('daily_') && taskStatuses[key] === 'rewarded'
    ).length;
    
    const dayProgress = document.getElementById('dayProgress');
    if (dayProgress) dayProgress.innerHTML = `${dailyRewarded}/21`;
}

function updateMonthProgress() {
    const taskStatuses = store.get('taskStatuses') || {};
    const monthlyTasks = ['organize_wardrobe', 'deep_clean', 'clean_fridge', 'sort_toys', 'family_dinner'];
    let completed = 0;
    monthlyTasks.forEach(task => {
        if (taskStatuses[`monthly_${task}`] === 'rewarded') completed++;
    });
    const percent = Math.round((completed / monthlyTasks.length) * 100);
    
    const monthProgress = document.getElementById('monthProgress');
    if (monthProgress) monthProgress.innerHTML = percent + '%';
}

function getLevelByDays(days) {
    const LEVELS_DATA = [
        { minDays: 0, name: "Котёнок", bonusMultiplier: 0.7 },
        { minDays: 3, name: "Подрос", bonusMultiplier: 0.85 },
        { minDays: 7, name: "Красавчик", bonusMultiplier: 1.0 },
        { minDays: 14, name: "Королевский", bonusMultiplier: 1.2 },
        { minDays: 21, name: "Легендарный", bonusMultiplier: 1.5 }
    ];
    
    let level = LEVELS_DATA[0];
    for (let i = LEVELS_DATA.length - 1; i >= 0; i--) {
        if (days >= LEVELS_DATA[i].minDays) {
            level = LEVELS_DATA[i];
            break;
        }
    }
    return level;
}

function getLevelIndex(days) {
    if (days >= 21) return 4;
    if (days >= 14) return 3;
    if (days >= 7) return 2;
    if (days >= 3) return 1;
    return 0;
}

function getDaysWord(days) {
    if (days >= 11 && days <= 19) return 'дней';
    const lastDigit = days % 10;
    if (lastDigit === 1) return 'день';
    if (lastDigit >= 2 && lastDigit <= 4) return 'дня';
    return 'дней';
}

const LEVELS = [
    { minDays: 0, name: "Котёнок" },
    { minDays: 3, name: "Подрос" },
    { minDays: 7, name: "Красавчик" },
    { minDays: 14, name: "Королевский" },
    { minDays: 21, name: "Легендарный" }
];