// ============================================
// js/05-ui/handlers/taskHandlers.js
// ОБРАБОТЧИКИ ЗАДАНИЙ (ИСПРАВЛЕННАЯ ВЕРСИЯ)
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { TASK_STATUS, REWARD_CONFIG } from '../../00-config/tasks.js';

let store = null;

// Константы для статусов
const STATUS = {
    PENDING: 'pending',
    PENDING_REVIEW: 'pending_review',
    PARENT_APPROVED: 'parent_approved',
    REWARDED: 'rewarded'
};

export function initTaskHandlers(storeInstance) {
    store = storeInstance;
    attachEvents();
}

function attachEvents() {
    eventBus.on('task:mark', ({ taskId, task }) => {
        markTaskPendingReview(taskId, task);
    });
    
    eventBus.on('task:approve', ({ taskId, task }) => {
        parentApproveTask(taskId, task);
    });
    
    eventBus.on('task:parentUndo', ({ taskId }) => {
        parentUndoTask(taskId);
    });
    
    eventBus.on('task:childUndo', ({ taskId }) => {
        childUndoTask(taskId);
    });
    
    eventBus.on('task:collect', ({ taskId, task }) => {
        childCollectReward(taskId, task);
    });
}

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

function getTaskStatus(taskId) {
    const taskStatuses = store.get('taskStatuses') || {};
    const statusData = taskStatuses[taskId];
    
    // Унифицируем формат: всегда объект
    if (typeof statusData === 'string') {
        return { status: statusData, rewardReady: null };
    }
    return statusData || { status: STATUS.PENDING, rewardReady: null };
}

function setTaskStatus(taskId, status, rewardReady = null) {
    const taskStatuses = store.get('taskStatuses') || {};
    
    taskStatuses[taskId] = { status, rewardReady };
    store.set('taskStatuses', taskStatuses);
    
    console.log(`📝 Задание ${taskId}: статус изменён на ${status}`);
}

function forceUIUpdate() {
    // Эмитим события для обновления UI
    eventBus.emit('tasks:render');
    
    // Вызываем рендер, если функция доступна
    if (window.renderTasks) {
        window.renderTasks();
    }
    
    // Обновляем сундучок
    if (window.updateChestUI) {
        window.updateChestUI();
    }
    
    // Обновляем прогресс в шапке
    if (window.updateDailyProgress) {
        window.updateDailyProgress();
    }
}

// ========== ОСНОВНЫЕ ФУНКЦИИ ==========

/**
 * Ребёнок отмечает задание как выполненное
 * Статус: pending → pending_review
 */
function markTaskPendingReview(taskId, task) {
    console.log('📝 markTaskPendingReview:', taskId);
    
    const current = getTaskStatus(taskId);
    
    // Проверка: уже выполнено?
    if (current.status === STATUS.REWARDED) {
        eventBus.emit('notification:show', '✅ Задание уже выполнено!');
        forceUIUpdate();
        return;
    }
    
    // Проверка: уже на проверке?
    if (current.status === STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '⏳ Задание уже ожидает проверки родителя!');
        forceUIUpdate();
        return;
    }
    
    // Проверка: родитель уже подтвердил?
    if (current.status === STATUS.PARENT_APPROVED) {
        eventBus.emit('notification:show', '💎 Задание уже подтверждено! Забери награду!');
        forceUIUpdate();
        return;
    }
    
    // Меняем статус
    setTaskStatus(taskId, STATUS.PENDING_REVIEW);
    
    // Звук и уведомление
    eventBus.emit('sound:play', 'click');
    eventBus.emit('notification:show', `📋 Задание "${task.name}" отправлено на проверку родителю!`);
    
    // Обновляем UI
    forceUIUpdate();
    
    // Если родительский режим активен — показываем уведомление родителю
    const isParentMode = store.get('parentModeActive');
    if (isParentMode) {
        eventBus.emit('notification:show', `🔔 Новое задание на проверку: "${task.name}"`);
    }
}

/**
 * Родитель подтверждает задание
 * Статус: pending_review → parent_approved (с указанием награды)
 */
function parentApproveTask(taskId, task) {
    console.log('✅ parentApproveTask:', taskId);
    
    const current = getTaskStatus(taskId);
    
    // Проверка: есть ли задание на проверке?
    if (current.status !== STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '❌ Нет задания на проверку');
        forceUIUpdate();
        return;
    }
    
    // Расчёт награды (особый случай — мытьё окон)
    let reward = task.reward;
    if (task.id === 'wash_windows') {
        const windowCount = store.get('windowCount') || 0;
        reward = windowCount * 5;
        if (reward === 0) reward = 5; // Минимум 5 алмазов
    }
    
    // Меняем статус на подтверждённый, награда готова к получению
    setTaskStatus(taskId, STATUS.PARENT_APPROVED, reward);
    
    // Звук и уведомление
    eventBus.emit('sound:play', 'reward');
    eventBus.emit('notification:show', `✅ Задание "${task.name}" подтверждено! +${reward}💎 ожидают получения!`);
    
    // Обновляем UI
    forceUIUpdate();
    
    // Проверяем, не открылся ли сундучок
    checkChestAvailability();
}

/**
 * Родитель отклоняет задание (отмена на этапе проверки)
 * Статус: pending_review → pending
 */
function parentUndoTask(taskId) {
    console.log('❌ parentUndoTask:', taskId);
    
    const current = getTaskStatus(taskId);
    
    // Проверка: есть ли задание на проверке?
    if (current.status !== STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '❌ Нет задания для отмены');
        forceUIUpdate();
        return;
    }
    
    // Возвращаем в статус ожидания
    setTaskStatus(taskId, STATUS.PENDING);
    
    // Звук и уведомление
    eventBus.emit('sound:play', 'error');
    eventBus.emit('notification:show', '❌ Задание отклонено родителем');
    
    // Обновляем UI
    forceUIUpdate();
}

/**
 * Ребёнок отменяет задание (на этапе проверки)
 * Статус: pending_review → pending
 */
function childUndoTask(taskId) {
    console.log('🔙 childUndoTask:', taskId);
    
    const current = getTaskStatus(taskId);
    
    // Проверка: есть ли задание на проверке?
    if (current.status !== STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '❌ Нет задания для отмены');
        forceUIUpdate();
        return;
    }
    
    // Возвращаем в статус ожидания
    setTaskStatus(taskId, STATUS.PENDING);
    
    // Звук и уведомление
    eventBus.emit('sound:play', 'click');
    eventBus.emit('notification:show', '❌ Задание отменено');
    
    // Обновляем UI
    forceUIUpdate();
}

/**
 * Ребёнок забирает награду за подтверждённое задание
 * Статус: parent_approved → rewarded
 * Выдаются алмазы и эффекты
 */
function childCollectReward(taskId, task) {
    console.log('💰 childCollectReward:', taskId);
    
    const current = getTaskStatus(taskId);
    
    if (current.status !== STATUS.PARENT_APPROVED) {
        eventBus.emit('notification:show', '❌ Нет доступной награды');
        forceUIUpdate();
        return;
    }
    
    const reward = current.rewardReady || task.reward;
    const currentGems = store.get('gems') || 0;
    
    store.set('gems', currentGems + reward);
    setTaskStatus(taskId, STATUS.REWARDED);
    
    // ✅ Прогресс к крутке (только обязательные)
    if (task.required) {
        eventBus.emit('gacha:addRequiredProgress');
    }
    
    eventBus.emit('sound:play', 'reward');  // 1. Звук награды
    eventBus.emit('confetti:start');  // 2. Конфетти
    eventBus.emit('notification:show', `💎 +${reward} алмазов за задание "${task.name}"! 🎉`); // 3. Уведомление
    eventBus.emit('emoji:floatAbove', '✨', document.querySelector(`[data-task-id="${taskId}"]`));  // 4. Парящие звёздочки (эмуляция через событие)
    checkAchievements(); // 6. Проверяем достижения (алмазы)
    forceUIUpdate(); // 7. Обновляем UI 
    checkChestAvailability();  // 8. Проверяем сундучок
}

function checkAchievements() {
    const gems = store.get('gems') || 0;
    
    // Достижение: 100 алмазов
    if (gems >= 100 && !store.get('achievement_100_gems')) {
        store.set('achievement_100_gems', true);
        showAchievementUnlock('💰 КОПИЛОЧКА!', 'Накоплено 100 алмазов!', '💰');
    }
    
    // Достижение: 500 алмазов
    if (gems >= 500 && !store.get('achievement_500_gems')) {
        store.set('achievement_500_gems', true);
        showAchievementUnlock('💎 АЛМАЗНЫЙ МАГНАТ!', 'Накоплено 500 алмазов!', '💎');
    }
}

function showAchievementUnlock(title, description, icon) {
    const achievementDiv = document.createElement('div');
    achievementDiv.style.cssText = `
        position: fixed;
        top: 20%;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #ffd700, #ffaa00);
        color: #5a3e1a;
        padding: 16px 24px;
        border-radius: 60px;
        font-weight: bold;
        text-align: center;
        z-index: 100000;
        animation: slideDown 0.5s ease, fadeOut 0.5s ease 2.5s forwards;
        box-shadow: 0 8px 30px rgba(0,0,0,0.3);
        font-size: 18px;
    `;
    achievementDiv.innerHTML = `
        <div style="font-size: 40px; margin-bottom: 8px;">${icon}</div>
        <div style="font-size: 16px;">🏆 ДОСТИЖЕНИЕ 🏆</div>
        <div style="font-size: 20px; font-weight: 800;">${title}</div>
        <div style="font-size: 12px;">${description}</div>
    `;
    document.body.appendChild(achievementDiv);
    
    eventBus.emit('sound:play', 'levelup');
    eventBus.emit('confetti:start');
    
    setTimeout(() => achievementDiv.remove(), 3000);
}

function checkChestAvailability() {
    const REQUIRED_IDS = ['make_bed', 'tidy_clothes', 'pack_backpack', 'feed_cat', 'brush_teeth_evening', 'do_homework'];
    const taskStatuses = store.get('taskStatuses') || {};
    
    let allCompleted = true;
    for (const id of REQUIRED_IDS) {
        const statusData = taskStatuses[`daily_${id}`];
        const status = typeof statusData === 'string' ? statusData : statusData?.status;
        if (status !== STATUS.REWARDED) {
            allCompleted = false;
            break;
        }
    }
    
    const dailyChestCollected = store.get('dailyChestCollected');
    const catIsDead = store.get('catIsDead');
    
    if (allCompleted && !dailyChestCollected && !catIsDead) {
        eventBus.emit('notification:show', '🎉 УРА! Все обязательные дела сделаны! Открой сундучок! 🎉');
        eventBus.emit('sound:play', 'reward');
        
        // Анимация сундучка
        const chestBtn = document.getElementById('chestHeaderBtn');
        if (chestBtn) {
            chestBtn.style.animation = 'pulse 0.5s ease 3';
            setTimeout(() => {
                if (chestBtn) chestBtn.style.animation = '';
            }, 1500);
        }
    }
}

// ========== ЭКСПОРТ ДЛЯ ВНЕШНЕГО ИСПОЛЬЗОВАНИЯ ==========

export function getTaskStatusById(taskId) {
    return getTaskStatus(taskId);
}

export function isTaskCompleted(taskId) {
    const status = getTaskStatus(taskId);
    return status.status === STATUS.REWARDED;
}

export function getTaskReward(taskId) {
    const status = getTaskStatus(taskId);
    return status.rewardReady || null;
}