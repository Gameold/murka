// ============================================
// js/05-ui/renderers/renderTasks.js
// ВЕРСИЯ 2.1
// + updateChestAvailability использует getEffectiveRequiredTasks
// + выходные: замены школьных задач (help_breakfast / read_book)
// + единый источник обязательных
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { TaskCard } from '../components/TaskCard.js';
import { getEffectiveRequiredTasks } from '../../02-core/Utils.js';

let store = null;
let currentFilter = 'all';
let taskCards = new Map();

const STATUS = {
    REWARDED: 'rewarded',
    PARENT_APPROVED: 'parent_approved'
};

const TASK_ORDER = [
    'brush_teeth_evening',
    'feed_cat',
    'tidy_clothes',
    'make_bed',
    'pack_backpack',
    'do_homework',
    'make_breakfast',
    'clear_table',
    'wash_dishes',
    'clean_room'
];

function getGameDate() {
    const now = new Date();
    const gameDate = new Date(now);
    const resetTime = new Date(now);
    resetTime.setHours(7, 30, 0, 0);

    if (now < resetTime) {
        gameDate.setDate(gameDate.getDate() - 1);
    }
    return gameDate;
}

function getNextResetTime(type) {
    const gameDate = getGameDate();

    if (type === 'daily') {
        const next = new Date(gameDate);
        next.setDate(next.getDate() + 1);
        next.setHours(7, 30, 0, 0);
        return next;
    }
    if (type === 'weekly') {
        const daysUntilMonday = (8 - gameDate.getDay()) % 7 || 7;
        const next = new Date(gameDate);
        next.setDate(next.getDate() + daysUntilMonday);
        next.setHours(7, 30, 0, 0);
        return next;
    }
    if (type === 'monthly') {
        const next = new Date(gameDate.getFullYear(), gameDate.getMonth() + 1, 1);
        next.setHours(7, 30, 0, 0);
        return next;
    }
    return null;
}

function getResetText(type) {
    const now = new Date();
    const next = getNextResetTime(type);
    if (!next) return '';
    return `сброс через ${formatDuration(next - now)}`;
}

function formatDuration(ms) {
    if (ms <= 0) return 'сейчас';
    const totalMin = Math.floor(ms / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    if (days > 0) return `${days}д ${hours}ч`;
    if (hours > 0) return `${hours}ч ${mins}м`;
    return `${mins}м`;
}

const WEEKDAY_ONLY_TASKS = ['pack_backpack', 'do_homework'];

export function render() {
    const container = document.getElementById('tasksContainer');
    if (!container) {
        console.warn('⚠️ tasksContainer не найден в DOM');
        return;
    }
    if (!store) {
        console.warn('⚠️ Store не инициализирован в renderTasks');
        return;
    }

    for (const [taskId, card] of taskCards.entries()) {
        if (card && typeof card.destroy === 'function') card.destroy();
    }
    taskCards.clear();

    const taskStatuses = store.get('taskStatuses') || {};
    const parentModeActive = store.get('parentModeActive') || false;

    const streak = store.get('streak') || 0;
    const required = getEffectiveRequiredTasks(streak);

    const dayOfWeek = new Date().getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    let allTasks = getAllTasks();

    if (isWeekend) {
        const WEEKEND_REPLACEMENTS = {
            'pack_backpack': { id: 'help_breakfast', name: 'Помочь с завтраком', icon: '🍳', reward: 8, type: 'daily' },
            'do_homework': { id: 'read_book', name: 'Почитать книгу 30 мин', icon: '📖', reward: 12, type: 'daily' }
        };
        allTasks = allTasks.map(task => {
            if (WEEKEND_REPLACEMENTS[task.id]) {
                return { ...WEEKEND_REPLACEMENTS[task.id], type: task.type };
            }
            return task;
        });
    }

    allTasks = allTasks.map(task => ({
        ...task,
        required: required.includes(task.id)
    }));

    allTasks.sort((a, b) => {
        if (a.required !== b.required) return a.required ? -1 : 1;
        const ia = TASK_ORDER.indexOf(a.id);
        const ib = TASK_ORDER.indexOf(b.id);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    let filtered = allTasks.filter(task => {
        const taskId = `${task.type}_${task.id}`;
        const statusData = taskStatuses[taskId];
        let status = null;
        if (!statusData) status = null;
        else if (typeof statusData === 'string') status = statusData;
        else status = statusData.status;

        if (status === STATUS.REWARDED) return false;
        if (parentModeActive && status === STATUS.PARENT_APPROVED) return false;
        return true;
    });

    if (currentFilter === 'daily') filtered = filtered.filter(t => t.type === 'daily');
    else if (currentFilter === 'weekly') filtered = filtered.filter(t => t.type === 'weekly');
    else if (currentFilter === 'monthly') filtered = filtered.filter(t => t.type === 'monthly');

    const daily = filtered.filter(t => t.type === 'daily');
    const weekly = filtered.filter(t => t.type === 'weekly');
    const monthly = filtered.filter(t => t.type === 'monthly');

    container.innerHTML = '';

    if (currentFilter === 'all') {
        if (daily.length) renderSection(container, daily, '⭐', 'Ежедневные', 'каждый день', 'daily');
        if (weekly.length) renderSection(container, weekly, '📅', 'Еженедельные', 'раз в неделю', 'weekly');
        if (monthly.length) renderSection(container, monthly, '🌙', 'Ежемесячные', 'раз в месяц', 'monthly');
    } else if (currentFilter === 'daily') {
        if (daily.length) renderSection(container, daily, '⭐', 'Ежедневные', 'каждый день', 'daily');
    } else if (currentFilter === 'weekly') {
        if (weekly.length) renderSection(container, weekly, '📅', 'Еженедельные', 'раз в неделю', 'weekly');
    } else if (currentFilter === 'monthly') {
        if (monthly.length) renderSection(container, monthly, '🌙', 'Ежемесячные', 'раз в месяц', 'monthly');
    }

    if (daily.length === 0 && weekly.length === 0 && monthly.length === 0) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'empty-tasks';
        emptyDiv.style.cssText = 'text-align:center; padding:40px; color:#b87492;';
        emptyDiv.innerHTML = '🎉 Все задания выполнены! Отличная работа! 🎉';
        container.appendChild(emptyDiv);
    }

    updateDailyProgress(taskStatuses);
    updateMonthProgress(taskStatuses);
    updateChestAvailability(taskStatuses);
}

function renderSection(container, tasks, icon, title, badge, type) {
    const section = document.createElement('div');
    section.className = `task-section task-section-${type}`;

    let headerColor = '';
    switch(type) {
        case 'daily': headerColor = '#e890b0'; break;
        case 'weekly': headerColor = '#8bc34a'; break;
        case 'monthly': headerColor = '#ffb347'; break;
        default: headerColor = '#b87492';
    }

    section.style.background = 'transparent';
    section.style.borderRadius = '48px';
    section.style.marginBottom = '24px';

    section.innerHTML = `
        <div class="section-header" style="padding: 0 8px 0 8px; margin-bottom: 12px;">
            <span class="section-icon" style="color: ${headerColor};">${icon}</span>
            <span class="section-title" style="color: ${headerColor};">${title}</span>
            <span class="section-badge section-timer" data-type="${type}" style="background: ${headerColor}20; color: ${headerColor};">${getResetText(type)}</span>
        </div>
    `;

    tasks.forEach(task => {
        const card = new TaskCard(task, store, { parentModeActive: store.get('parentModeActive') || false });
        const element = card.render();
        if (element) {
            section.appendChild(element);
            taskCards.set(`${task.type}_${task.id}`, card);
        }
    });

    container.appendChild(section);
}

function updateDailyProgress(taskStatuses) {
    const dailyRewarded = Object.keys(taskStatuses).filter(key => {
        if (!key.startsWith('daily_')) return false;
        const statusData = taskStatuses[key];
        if (!statusData) return false;
        const status = typeof statusData === 'string' ? statusData : statusData.status;
        return status === STATUS.REWARDED;
    }).length;

    const dayProgress = document.getElementById('dayProgress');
    if (dayProgress) dayProgress.innerHTML = `${dailyRewarded}/21`;

    const dayProgressFill = document.getElementById('dayProgressFill');
    if (dayProgressFill) {
        dayProgressFill.style.width = `${(dailyRewarded / 21) * 100}%`;
    }

    return dailyRewarded;
}

function updateMonthProgress(taskStatuses) {
    const monthlyTasks = ['organize_wardrobe', 'deep_clean', 'clean_fridge', 'family_dinner'];
    let completed = 0;

    monthlyTasks.forEach(task => {
        const statusData = taskStatuses[`monthly_${task}`];
        if (!statusData) return;
        const status = typeof statusData === 'string' ? statusData : statusData.status;
        if (status === STATUS.REWARDED) completed++;
    });

    const percent = Math.round((completed / monthlyTasks.length) * 100);

    const monthProgress = document.getElementById('monthProgress');
    if (monthProgress) monthProgress.innerHTML = percent + '%';

    const monthProgressFill = document.getElementById('monthProgressFill');
    if (monthProgressFill) monthProgressFill.style.width = `${percent}%`;
}

// ✅ Единый источник — getEffectiveRequiredTasks
function updateChestAvailability(taskStatuses) {
    const streak = store.get('streak') || 0;
    const required = getEffectiveRequiredTasks(streak);

    const dayOfWeek = new Date().getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const weekendReplacements = {
        'pack_backpack': 'help_breakfast',
        'do_homework': 'read_book'
    };

    let allCompleted = true;

    for (const id of required) {
        let checkId = id;
        if (isWeekend && weekendReplacements[id]) {
            checkId = weekendReplacements[id];
        }

        const statusData = taskStatuses[`daily_${checkId}`];
        if (!statusData) { allCompleted = false; break; }
        const status = typeof statusData === 'string' ? statusData : statusData.status;
        if (status !== STATUS.REWARDED) { allCompleted = false; break; }
    }

    const chestStatus = document.getElementById('chestStatus');
    const dailyChestCollected = store.get('dailyChestCollected');
    const catIsDead = store.get('catIsDead');

    if (chestStatus) {
        if (catIsDead) {
            chestStatus.innerHTML = '💀';
            chestStatus.title = 'Мурка умерла, сундучок недоступен';
            chestStatus.style.animation = 'none';
        } else if (dailyChestCollected) {
            chestStatus.innerHTML = '✅';
            chestStatus.title = 'Сундучок уже получен сегодня';
            chestStatus.style.animation = 'none';
        } else if (allCompleted) {
            chestStatus.innerHTML = '🎁';
            chestStatus.title = 'Сундучок доступен! Нажми, чтобы открыть';
            chestStatus.style.cursor = 'pointer';
            chestStatus.style.animation = 'pulse 1s ease infinite';
        } else {
            chestStatus.innerHTML = '🔒';
            chestStatus.title = 'Выполни все обязательные задания';
            chestStatus.style.animation = 'none';
        }
    }
}

function getAllTasks() {
    const tasksData = {
        daily: [
            { id: "make_bed", name: "Заправить постель", icon: "🛏️", reward: 10, type: "daily" },
            { id: "tidy_clothes", name: "Убрать одежду", icon: "👗", reward: 10, type: "daily" },
            { id: "pack_backpack", name: "Собрать рюкзак", icon: "🎒", reward: 10, type: "daily" },
            { id: "feed_cat", name: "Забота о питомце", icon: "🐾", reward: 10, type: "daily" },
            { id: "brush_teeth_evening", name: "Почистить зубы (вечер)", icon: "🪥", reward: 5, type: "daily" },
            { id: "do_homework", name: "Сделать уроки", icon: "✍️", reward: 20, type: "daily" },
            { id: "make_breakfast", name: "Приготовить завтрак", icon: "🍳", reward: 10, type: "daily" },
            { id: "clear_table", name: "Убрать со стола", icon: "🍽️", reward: 10, type: "daily" },
            { id: "wash_dishes", name: "Помыть посуду", icon: "🧼", reward: 10, type: "daily" },
            { id: "clean_room", name: "Убрать в комнате", icon: "🧹", reward: 10, type: "daily" }
        ],
        weekly: [
            { id: "vacuum", name: "Пропылесосить", icon: "🧹", reward: 20, type: "weekly" },
            { id: "wash_windows", name: "Помыть окна", icon: "🪟", reward: 20, type: "weekly", isWindowTask: true },
            { id: "help_dinner", name: "Помочь с ужином", icon: "🍕", reward: 20, type: "weekly" },
            { id: "go_shopping", name: "Сходить в магазин", icon: "🛒", reward: 20, type: "weekly" }
        ],
        monthly: [
            { id: "organize_wardrobe", name: "Разобрать шкаф", icon: "🗄️", reward: 50, type: "monthly" },
            { id: "deep_clean", name: "Генеральная уборка", icon: "🧹✨", reward: 50, type: "monthly" },
            { id: "clean_fridge", name: "Помыть холодильник", icon: "🧊", reward: 45, type: "monthly" },
            { id: "family_dinner", name: "Семейный ужин", icon: "🍕", reward: 50, type: "monthly" }
        ]
    };

    return [...tasksData.daily, ...tasksData.weekly, ...tasksData.monthly];
}

export function setTaskFilter(filter) {
    if (currentFilter === filter) return;

    const container = document.getElementById('tasksContainer');
    if (container) {
        container.style.opacity = '0';
        container.style.transform = 'translateY(8px)';
        container.style.transition = 'all 0.15s ease';
    }

    setTimeout(() => {
        currentFilter = filter;
        render();

        if (container) {
            container.style.opacity = '1';
            container.style.transform = 'translateY(0)';
        }
    }, 100);
}

export function getCurrentFilter() {
    return currentFilter;
}

export function initTasksRenderer(storeInstance) {
    store = storeInstance;

    store.subscribe('taskStatuses', () => render());
    store.subscribe('parentModeActive', () => render());
    store.subscribe('dailyChestCollected', () => render());
    store.subscribe('catIsDead', () => render());
    store.subscribe('streak', () => render());

    eventBus.on('tasks:render', () => render());
    eventBus.on('tab:tasks', () => render());

    attachFilterEvents();

    render();

    setInterval(() => {
        document.querySelectorAll('.section-timer').forEach(el => {
            const type = el.dataset.type;
            el.textContent = getResetText(type);
        });
    }, 60000);

    console.log('✅ TasksRenderer инициализирован');
}

function attachFilterEvents() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.removeEventListener('click', filterClickHandler);
        btn.addEventListener('click', filterClickHandler);
    });
}

function filterClickHandler(e) {
    const filter = e.currentTarget.dataset.filter;
    if (!filter) return;

    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    e.currentTarget.classList.add('active');

    setTaskFilter(filter);
}

if (typeof window !== 'undefined') {
    window.renderTasks = render;
    window.setTaskFilter = setTaskFilter;
}