// ============================================
// js/05-ui/renderers/renderHeader.js
// ОТРИСОВКА ШАПКИ (статы, уровень, сундучок)
// ИСПРАВЛЕННАЯ ВЕРСИЯ: + modalService + эмит chest:opened
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { LEVELS } from '../../00-config/levels.js';

let store = null;
let petInstance = null;
let modalService = null;

export function initHeaderRenderer(storeInstance, petInstanceRef, modalServiceInstance) {
    store = storeInstance;
    petInstance = petInstanceRef;
    modalService = modalServiceInstance;
    
    render();
    subscribeToStore();
    attachEvents();
}

function render() {
    const gems = store.get('gems') || 0;
    const streak = store.get('streak') || 0;
    const level = petInstance?.level || LEVELS[0];
    const levelIndex = getLevelIndex(streak);
    const nextLevel = LEVELS[levelIndex + 1];
    const daysToNext = nextLevel ? nextLevel.minDays - streak : 0;
    const percentToNext = nextLevel ? ((streak - level.minDays) / (nextLevel.minDays - level.minDays)) * 100 : 100;

    // Ежедневный прогресс
    const taskStatuses = store.get('taskStatuses') || {};
    const dailyRewarded = Object.keys(taskStatuses).filter(key => 
        key.startsWith('daily_') && taskStatuses[key] === 'rewarded'
    ).length;

    const monthProgress = getMonthProgress();

    // Обновляем элементы
    updateElement('gemCount', gems);
    updateElement('dayProgress', `${dailyRewarded}/21`);
    updateElement('monthProgress', `${monthProgress}%`);
    
    updateElement('headerLevelIcon', levelIndex >= 3 ? '👑' : (levelIndex >= 1 ? '⭐' : '🍼'));
    updateElement('headerLevelName', `${level.name} (день ${streak})`);
    updateElement('headerLevelProgressFill', `${percentToNext}%`);
    
    if (nextLevel && daysToNext > 0) {
        updateElement('headerLevelNext', `До ${nextLevel.name}: ${daysToNext} ${getDaysWord(daysToNext)}`);
    } else if (nextLevel) {
        updateElement('headerLevelNext', `✅ Все дела сделаны! Завтра будет день ${streak + 1}!`);
    } else {
        updateElement('headerLevelNext', `🌟 Легенда! День ${streak} 🌟`);
    }

    // Сундучок
    const chestReady = areAllRequiredTasksCompleted() && !store.get('dailyChestCollected') && !store.get('catIsDead');
    const chestCollected = store.get('dailyChestCollected');

    const chestStatus = document.getElementById('chestStatus');
    if (chestStatus) {
        if (chestReady) {
            chestStatus.innerHTML = '🎁';
            chestStatus.classList.add('chest-ready');
        } else if (chestCollected) {
            chestStatus.innerHTML = '✅';
            chestStatus.classList.remove('chest-ready');
        } else {
            chestStatus.innerHTML = '🔒';
            chestStatus.classList.remove('chest-ready');
        }
    }
}

function updateElement(id, value) {
    const el = document.getElementById(id);
    if (el) {
        if (id === 'headerLevelProgressFill') {
            el.style.width = value;
        } else {
            el.innerHTML = value;
        }
    }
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

function getMonthProgress() {
    const taskStatuses = store.get('taskStatuses') || {};
    const monthlyTasks = ['organize_wardrobe', 'deep_clean', 'clean_fridge', 'family_dinner'];
    let completed = 0;
    monthlyTasks.forEach(task => {
        if (taskStatuses[`monthly_${task}`] === 'rewarded') completed++;
    });
    return Math.round((completed / monthlyTasks.length) * 100);
}

function areAllRequiredTasksCompleted() {
    const REQUIRED_IDS = ['make_bed', 'tidy_clothes', 'pack_backpack', 'feed_cat', 'brush_teeth_evening', 'do_homework'];
    const taskStatuses = store.get('taskStatuses') || {};
    
    for (const id of REQUIRED_IDS) {
        const statusData = taskStatuses[`daily_${id}`];
        const status = typeof statusData === 'string' ? statusData : statusData?.status;
        if (status !== 'rewarded') return false;
    }
    return true;
}

// ========== ОТКРЫТИЕ СУНДУЧКА (ЧЕРЕЗ MODAL SERVICE) ==========

function openChest() {
    if (!modalService) {
        console.error('❌ modalService не инициализирован в renderHeader');
        // Fallback: старая логика
        if (areAllRequiredTasksCompleted() && !store.get('dailyChestCollected') && !store.get('catIsDead')) {
            const gems = store.get('gems') || 0;
            const pet = store.get('pet');
            store.set('gems', gems + 50);
            if (pet) {
                pet.happiness = Math.min(100, pet.happiness + 15);
                store.set('pet', pet);
            }
            store.set('dailyChestCollected', true);
            store.set('consecutiveMissedDays', 0);
            eventBus.emit('notification:show', '🎉 +50💎 и +15% счастья Мурке! 🎉');
            eventBus.emit('confetti:start');
            eventBus.emit('chest:opened');
            render();
        }
        return;
    }
    
    const result = modalService.openChest();
    console.log('📦 openChest результат:', result);
    
    if (result) {
        // ✅ ЭМИТИМ СОБЫТИЕ ДЛЯ ПОКАЗА МОДАЛКИ
        eventBus.emit('chest:opened');
        render();
    }
}

function subscribeToStore() {
    store.subscribe('gems', () => render());
    store.subscribe('streak', () => render());
    store.subscribe('taskStatuses', () => render());
    store.subscribe('dailyChestCollected', () => render());
    store.subscribe('catIsDead', () => render());
}

function attachEvents() {
    const chestBtn = document.getElementById('chestHeaderBtn');
    if (chestBtn && !chestBtn._hasClick) {
        chestBtn._hasClick = true;
        chestBtn.addEventListener('click', () => {
            openChest();
        });
    }
}