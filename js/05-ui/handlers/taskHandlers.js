// ============================================
// js/05-ui/handlers/taskHandlers.js
// ВЕРСИЯ 2.1
// + checkChestAvailability использует getEffectiveRequiredTasks
// + обязательные задачи из уровня, а не хардкод
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { TASK_STATUS, REWARD_CONFIG } from '../../00-config/tasks.js';
import { getEffectiveRequiredTasks } from '../../02-core/Utils.js';

let store = null;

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

function forceSave() {
    if (window.__storage__) {
        window.__storage__._saveLocal();
        window.__storage__._saveToCloud();
    }
}

function getTaskStatus(taskId) {
    const taskStatuses = store.get('taskStatuses') || {};
    const statusData = taskStatuses[taskId];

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
    eventBus.emit('tasks:render');
    if (window.renderTasks) window.renderTasks();
    if (window.updateChestUI) window.updateChestUI();
    if (window.updateDailyProgress) window.updateDailyProgress();
}

function markTaskPendingReview(taskId, task) {
    console.log('📝 markTaskPendingReview:', taskId);
    const current = getTaskStatus(taskId);

    if (current.status === STATUS.REWARDED) {
        eventBus.emit('notification:show', '✅ Задание уже выполнено!');
        forceUIUpdate();
        return;
    }
    if (current.status === STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '⏳ Задание уже ожидает проверки родителя!');
        forceUIUpdate();
        return;
    }
    if (current.status === STATUS.PARENT_APPROVED) {
        eventBus.emit('notification:show', '💎 Задание уже подтверждено! Забери награду!');
        forceUIUpdate();
        return;
    }

    setTaskStatus(taskId, STATUS.PENDING_REVIEW);
    forceSave();
    eventBus.emit('sound:play', 'click');
    eventBus.emit('notification:show', `📋 Задание "${task.name}" отправлено на проверку родителю!`);
    forceUIUpdate();

    const isParentMode = store.get('parentModeActive');
    if (isParentMode) {
        eventBus.emit('notification:show', `🔔 Новое задание на проверку: "${task.name}"`);
    }
}

function parentApproveTask(taskId, task) {
    console.log('✅ parentApproveTask:', taskId);
    const current = getTaskStatus(taskId);

    if (current.status !== STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '❌ Нет задания на проверку');
        forceUIUpdate();
        return;
    }

    let reward = task.reward;
    if (task.id === 'wash_windows') {
        const windowCount = store.get('windowCount') || 0;
        reward = windowCount * 5;
        if (reward === 0) reward = 5;
    }

    setTaskStatus(taskId, STATUS.PARENT_APPROVED, reward);
    forceSave();
    eventBus.emit('sound:play', 'reward');
    eventBus.emit('notification:show', `✅ Задание "${task.name}" подтверждено! +${reward}💎 ожидают получения!`);
    forceUIUpdate();
    checkChestAvailability();
}

function parentUndoTask(taskId) {
    console.log('❌ parentUndoTask:', taskId);
    const current = getTaskStatus(taskId);

    if (current.status !== STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '❌ Нет задания для отмены');
        forceUIUpdate();
        return;
    }

    setTaskStatus(taskId, STATUS.PENDING);
    forceSave();
    eventBus.emit('sound:play', 'error');
    eventBus.emit('notification:show', '❌ Задание отклонено родителем');
    forceUIUpdate();
}

function childUndoTask(taskId) {
    console.log('🔙 childUndoTask:', taskId);
    const current = getTaskStatus(taskId);

    if (current.status !== STATUS.PENDING_REVIEW) {
        eventBus.emit('notification:show', '❌ Нет задания для отмены');
        forceUIUpdate();
        return;
    }

    setTaskStatus(taskId, STATUS.PENDING);
    forceSave();
    eventBus.emit('sound:play', 'click');
    eventBus.emit('notification:show', '❌ Задание отменено');
    forceUIUpdate();
}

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

    if (task.required) {
        eventBus.emit('gacha:addRequiredProgress');
    }

    forceSave();
    eventBus.emit('sound:play', 'reward');
    eventBus.emit('confetti:start');
    eventBus.emit('notification:show', `💎 +${reward} алмазов за задание "${task.name}"! 🎉`);
    eventBus.emit('emoji:floatAbove', '✨', document.querySelector(`[data-task-id="${taskId}"]`));
    checkAchievements();

    if (window.__storage__) window.__storage__._saveNow();

    forceUIUpdate();
    checkChestAvailability();
}

function checkAchievements() {
    const gems = store.get('gems') || 0;

    if (gems >= 100 && !store.get('achievement_100_gems')) {
        store.set('achievement_100_gems', true);
        showAchievementUnlock('💰 КОПИЛОЧКА!', 'Накоплено 100 алмазов!', '💰');
    }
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

// ✅ Единый источник — getEffectiveRequiredTasks
function checkChestAvailability() {
    const streak = store.get('streak') || 0;
    const required = getEffectiveRequiredTasks(streak);
    const taskStatuses = store.get('taskStatuses') || {};

    let allCompleted = true;
    for (const id of required) {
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

        const chestBtn = document.getElementById('chestHeaderBtn');
        if (chestBtn) {
            chestBtn.style.animation = 'pulse 0.5s ease 3';
            setTimeout(() => { if (chestBtn) chestBtn.style.animation = ''; }, 1500);
        }
    }
}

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