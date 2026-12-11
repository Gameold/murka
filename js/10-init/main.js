// ============================================
// js/10-init/main.js
// ВЕРСИЯ 2.6
// + dailyHistory — история по дням (7 дней)
// + fixDailyHistory — фиксация в 23:59 / при закрытии
// + fallback — если 23:59 пропущено
// + checkAndResetTasks читает dailyHistory[вчера]
// + streak сбрасывается при пропуске
// + death:warning только при смене дня
// + fallback обязательных = 2 (не 6)
// ============================================

import Store from '../02-core/Store.js';
import { eventBus } from '../02-core/EventBus.js';
import { soundManager } from '../02-core/SoundManager.js';
import Storage from '../02-core/Storage.js';
import { createInitialState } from '../02-core/State.js';
import { initThemeService } from '../04-services/themeService.js';
import AchievementService from '../04-services/AchievementService.js';
import HistoryService from '../04-services/HistoryService.js';
import BackupService from '../04-services/BackupService.js';
import TelemetryService from '../04-services/TelemetryService.js';
import KioskMode from '../07-pwa/KioskMode.js';
import NetworkService from '../04-services/NetworkService.js';
import ModalService from '../04-services/ModalService.js';
import Pet from '../03-entities/Pet.js';
import { initHeaderRenderer } from '../05-ui/renderers/renderHeader.js';
import { initPetRenderer, destroyPetRenderer } from '../05-ui/renderers/renderPet.js';
import { initTasksRenderer, render as renderTasks } from '../05-ui/renderers/renderTasks.js';
import { initShopRenderer } from '../05-ui/renderers/renderShop.js';
import { initRoomRenderer } from '../05-ui/renderers/renderRoom.js';
import { initTabs } from '../05-ui/Tabs.js';
import { initHeader } from '../05-ui/Header.js';
import { initParentMode } from '../05-ui/ParentMode.js';
import { initAuth } from '../05-ui/Auth.js';
import { initNameModal } from '../05-ui/modals/NameModal.js';
import { initLevelsModal } from '../05-ui/modals/LevelsModal.js';
import { initDeathModal } from '../05-ui/modals/DeathModal.js';
import { initRewardModal } from '../05-ui/modals/RewardModal.js';
import { initGiftModal } from '../05-ui/modals/GiftModal.js';
import { initAchievementsModal } from '../05-ui/modals/AchievementsModal.js';
import { initEventHandlers } from '../05-ui/handlers/eventHandlers.js';
import { initPetHandlers } from '../05-ui/handlers/petHandlers.js';
import { initTaskHandlers } from '../05-ui/handlers/taskHandlers.js';
import { initShopHandlers } from '../05-ui/handlers/shopHandlers.js';
import { initModalHandlers } from '../05-ui/handlers/modalHandlers.js';
import { initConfetti } from '../06-effects/Confetti.js';
import { initParticles } from '../06-effects/Particles.js';
import { initWeather } from '../06-effects/Weather.js';
import { initAnimations } from '../06-effects/Animations.js';
import { initFloatingEmoji } from '../06-effects/FloatingEmoji.js';
import { registerServiceWorker } from './registerSW.js';
import { getLevelByDays } from '../00-config/levels.js';
import { initTutorial } from '../05-ui/Tutorial.js';
import {
    showLoadingScreen,
    hideLoadingScreen,
    updateLoadingProgress,
    addLoadingLog,
    finishLoading,
    showLoadingError,
    hideError
} from './LoadingScreen.js';

// ========== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ==========
window.eventBus = eventBus;
window.__levels__ = { getLevelByDays };

let store = null;
let storage = null;
let pet = null;
let services = {};
let unloadCleanupFunctions = [];

// ========== ОПРЕДЕЛЕНИЕ РЕЖИМА ==========
const IS_DEV = window.location.hostname === 'localhost' ||
               window.location.hostname === '127.0.0.1' ||
               localStorage.getItem('dev_mode') === 'true';

const REQUIRE_AUTH = true;

// ========== БЕЗОПАСНАЯ ИНИЦИАЛИЗАЦИЯ ==========

class ModuleInitError extends Error {
    constructor(moduleName, originalError) {
        super(`Module "${moduleName}" failed to initialize: ${originalError.message}`);
        this.moduleName = moduleName;
        this.originalError = originalError;
    }
}

async function safeInit(moduleName, initFn, ...args) {
    try {
        console.log(`🔧 [${moduleName}] инициализация...`);
        const result = initFn(...args);
        if (result && typeof result.then === 'function') {
            await result;
        }
        console.log(`✅ [${moduleName}] — OK`);
        return result;
    } catch (error) {
        console.error(`❌ [${moduleName}] — ОШИБКА:`, error);

        const silentModules = ['Tutorial', 'Auth', 'TelemetryService', 'DevPanel', 'QuickActions', 'StateInspector'];
        if (!silentModules.includes(moduleName)) {
            eventBus.emit('notification:show', `⚠️ Ошибка: ${moduleName}. Функция может быть недоступна.`);
        }

        throw new ModuleInitError(moduleName, error);
    }
}

// ========== ОБЯЗАТЕЛЬНЫЕ ЗАДАЧИ ==========

function areAllRequiredTasksCompletedForReset() {
    const { getLevelByDays } = window.__levels__ || {};
    const streak = store.get('streak') || 0;

    if (!getLevelByDays) {
        // ✅ Fallback: 2 обязательных (1 уровень)
        const REQUIRED_IDS = ['brush_teeth_evening', 'feed_cat'];
        const taskStatuses = store.get('taskStatuses') || {};
        for (const id of REQUIRED_IDS) {
            const statusData = taskStatuses[`daily_${id}`];
            const status = typeof statusData === 'string' ? statusData : statusData?.status;
            if (status !== 'rewarded') return false;
        }
        return true;
    }

    const level = getLevelByDays(streak);
    const requiredTasks = level.requiredTasks || [];
    const taskStatuses = store.get('taskStatuses') || {};
    const dayOfWeek = new Date().getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    for (const id of requiredTasks) {
        if (isWeekend && (id === 'pack_backpack' || id === 'do_homework')) continue;

        const statusData = taskStatuses[`daily_${id}`];
        const status = typeof statusData === 'string' ? statusData : statusData?.status;
        if (status !== 'rewarded') return false;
    }
    return true;
}

// ========== ДАТА (07:30) ==========

function getGameDate() {
    const now = new Date();
    const gameDate = new Date(now);
    const resetTime = new Date(now);
    resetTime.setHours(7, 30, 0, 0);
    if (now < resetTime) gameDate.setDate(gameDate.getDate() - 1);
    return gameDate;
}

// ✅ Фиксация «вчера» в dailyHistory (23:59 или при закрытии)
function fixDailyHistory() {
    if (!store) return false;

    const gameDate = getGameDate();
    const today = gameDate.toDateString();

    // Уже зафиксировано сегодня?
    if (store.get('lastFixedDate') === today) return false;

    const done = areAllRequiredTasksCompletedForReset();
    const history = store.get('dailyHistory') || {};
    const level = window.__levels__?.getLevelByDays(store.get('streak') || 0);

    history[today] = {
        done,
        required: level?.requiredTasks || ['brush_teeth_evening', 'feed_cat']
    };

    // Оставляем только 7 дней
    const keys = Object.keys(history).sort();
    while (keys.length > 7) {
        delete history[keys.shift()];
    }

    store.set('dailyHistory', history);
    store.set('lastFixedDate', today);

    console.log(`📝 dailyHistory[${today}] =`, history[today]);
    if (window.__storage__) window.__storage__._saveLocal(true);
    return true;
}

// ========== ПРОВЕРКА СМЕНЫ ДНЯ ==========

function checkAndResetTasks() {
    if (!store) return false;

    const now = new Date();
    const gameDate = getGameDate();
    const today = gameDate.toDateString();
    const lastDate = store.get('lastDate');

    // Уже проверили сегодня?
    if (lastDate === today) return false;

    const history = store.get('dailyHistory') || {};

    // Дата «вчера» относительно gameDate
    const prevDate = new Date(gameDate);
    prevDate.setDate(prevDate.getDate() - 1);
    const yesterday = prevDate.toDateString();

    // ✅ Fallback: если вчера не зафиксировано, но lastDate === вчера — проверяем taskStatuses СЕЙЧАС (до сброса)
    if (!history[yesterday] && lastDate === yesterday) {
        const doneNow = areAllRequiredTasksCompletedForReset();
        const level = window.__levels__?.getLevelByDays(store.get('streak') || 0);
        history[yesterday] = {
            done: doneNow,
            required: level?.requiredTasks || ['brush_teeth_evening', 'feed_cat']
        };
        console.log(`📝 Fallback dailyHistory[${yesterday}] =`, history[yesterday]);
    }

    let changed = false;

    // ✅ Если пропущено > 1 дня — заполняем history[день] = false за каждый
    if (lastDate && lastDate !== today) {
        const lastDateObj = new Date(lastDate);
        const cursor = new Date(lastDateObj);
        cursor.setDate(cursor.getDate() + 1);

        while (cursor.toDateString() !== today) {
            const dayStr = cursor.toDateString();
            if (!history[dayStr]) {
                history[dayStr] = { done: false, required: [] };
                console.log(`📝 dailyHistory[${dayStr}] = false (пропущен)`);
            }
            cursor.setDate(cursor.getDate() + 1);
        }
    }

    // ✅ Читаем вчерашнюю запись
    const yesterdayRecord = history[yesterday];

    if (yesterdayRecord) {
        if (yesterdayRecord.done) {
            store.set('streak', (store.get('streak') || 0) + 1);
            store.set('consecutiveMissedDays', 0);
            console.log(`✅ Серия +1, streak = ${store.get('streak')}`);
        } else {
            const missed = (store.get('consecutiveMissedDays') || 0) + 1;
            store.set('consecutiveMissedDays', missed);
            store.set('streak', 0);
            console.log(`⚠️ Пропуск! ${missed}/3`);

            if (missed >= 3) {
                store.set('catIsDead', true);
                eventBus.emit('pet:death');
                eventBus.emit('sound:play', 'death');
                eventBus.emit('notification:show', `💀 ${store.get('petName') || 'Питомец'} умер...`);
            } else {
                eventBus.emit('death:warning', { daysLeft: 3 - missed, streak: 0 });
            }
        }
        changed = true;
    } else {
        // Нет записи — первый день игры. Не штрафуем.
        console.log(`❓ Нет dailyHistory[${yesterday}] — первый день, не штрафуем`);
    }

    // ✅ Сброс daily-заданий
    const taskStatuses = store.get('taskStatuses') || {};
    for (const key in taskStatuses) {
        if (key.startsWith('daily_')) {
            const statusData = taskStatuses[key];
            const status = typeof statusData === 'string' ? statusData : statusData?.status;
            if (status !== 'pending_review' && status !== 'parent_approved') {
                taskStatuses[key] = 'pending';
            }
        }
    }
    store.set('taskStatuses', taskStatuses);
    store.set('lastDate', today);
    store.set('requiredProgress', 0);
    store.set('dailyActionsCount', 0);
    store.set('dailyChestCollected', false);
    store.set('dailyHistory', history);

    // Неделя / месяц
    const getWeekNumber = (date) => {
        const d = new Date(date);
        const date2 = new Date(d.getFullYear(), 0, 1);
        const days = Math.floor((d - date2) / (24 * 3600 * 1000));
        return Math.ceil((days + date2.getDay()) / 7);
    };
    const getMonthKey = (date) => `${date.getMonth()}-${date.getFullYear()}`;
    const currentWeek = getWeekNumber(now);
    const currentMonth = getMonthKey(now);

    if (store.get('lastWeek') !== currentWeek) {
        const ts = store.get('taskStatuses') || {};
        for (const key in ts) if (key.startsWith('weekly_')) ts[key] = 'pending';
        store.set('taskStatuses', ts);
        store.set('lastWeek', currentWeek);
        changed = true;
    }

    if (store.get('lastMonth') !== currentMonth) {
        const ts = store.get('taskStatuses') || {};
        for (const key in ts) if (key.startsWith('monthly_')) ts[key] = 'pending';
        store.set('taskStatuses', ts);
        store.set('lastMonth', currentMonth);
        changed = true;
    }

    if (changed) {
        if (window.renderTasks) window.renderTasks();
        eventBus.emit('tasks:render');
        if (window.__storage__) window.__storage__._saveLocal(true);
        const userId = window.__storage__?._getUserId?.();
        if (userId && window.__storage__) {
            window.__storage__._lastCloudSaveTime = 0;
            setTimeout(() => window.__storage__._saveToCloud(), 200);
        }
    }

    return changed;
}

window.checkAndResetTasks = checkAndResetTasks;
window.fixDailyHistory = fixDailyHistory;

// ========== ИНИЦИАЛИЗАЦИЯ ==========

async function initStore() {
    updateLoadingProgress(5, 'Создание хранилища...');
    const initialState = createInitialState();
    store = new Store(initialState);
    window.__store__ = store;
    return store;
}

async function initStorage() {
    updateLoadingProgress(10, 'Загрузка сохранений...');
    storage = new Storage(store);
    window.__storage__ = storage;
    return storage;
}

async function initServices_() {
    updateLoadingProgress(20, 'Загрузка сервисов...');

    services.achievementService = new AchievementService(store);
    services.historyService = new HistoryService(store);
    services.backupService = new BackupService(store);

    const telemetryConsent = localStorage.getItem('murka_telemetry_consent') === 'true';
    if (telemetryConsent) {
        services.telemetryService = new TelemetryService(store);
    }

    services.kioskMode = new KioskMode(store);
    services.networkService = new NetworkService(store);
    window.networkService = services.networkService;

    services.modalService = new ModalService(store);
    window.modalService = services.modalService;

    await safeInit('ThemeService', initThemeService);

    return services;
}

async function initPet_() {
    updateLoadingProgress(35, 'Создание питомца...');
    pet = new Pet(store);
    window.__pet__ = pet;
    return pet;
}

async function initUIRenderers() {
    updateLoadingProgress(45, 'Отрисовка интерфейса...');

    await safeInit('HeaderRenderer', initHeaderRenderer, store, pet, services.modalService);
    await safeInit('PetRenderer', initPetRenderer, pet, store);
    await safeInit('TasksRenderer', initTasksRenderer, store);
    await safeInit('ShopRenderer', initShopRenderer, store);
    await safeInit('RoomRenderer', initRoomRenderer, store);
}

async function initNavigation() {
    updateLoadingProgress(60, 'Настройка навигации...');

    await safeInit('Tabs', initTabs);
    await safeInit('Header', initHeader, store);
    await safeInit('ParentMode', initParentMode, store);
}

async function initModals() {
    updateLoadingProgress(65, 'Настройка окон...');

    await safeInit('NameModal', initNameModal, store);
    await safeInit('LevelsModal', initLevelsModal, store);
    await safeInit('DeathModal', initDeathModal, store, services.modalService);
    await safeInit('RewardModal', initRewardModal);
    await safeInit('GiftModal', initGiftModal, store, services.modalService);
    await safeInit('AchievementsModal', initAchievementsModal, store, services.achievementService);

    const { initNotificationsModal } = await import('../05-ui/modals/NotificationsModal.js');
    await safeInit('NotificationsModal', initNotificationsModal, store);

    const { initProfileModals } = await import('../05-ui/modals/ProfileModals.js');
    await safeInit('ProfileModals', initProfileModals, store, services.achievementService, services.backupService);
}

async function initEventHandlers_() {
    updateLoadingProgress(72, 'Настройка обработчиков...');

    await safeInit('EventHandlers', initEventHandlers, store, pet);
    await safeInit('PetHandlers', initPetHandlers, pet);
    await safeInit('TaskHandlers', initTaskHandlers, store);
    await safeInit('ShopHandlers', initShopHandlers, store);
    await safeInit('ModalHandlers', initModalHandlers, store);
}

async function initEffects() {
    updateLoadingProgress(78, 'Загрузка эффектов...');

    await safeInit('Confetti', initConfetti);
    await safeInit('Particles', initParticles);
    await safeInit('Weather', initWeather);
    await safeInit('Animations', initAnimations);
    await safeInit('FloatingEmoji', initFloatingEmoji);

    const { initBannerQueue } = await import('../06-effects/BannerQueue.js');
    await safeInit('BannerQueue', initBannerQueue);
}

async function initTutorial_() {
    updateLoadingProgress(85, 'Проверка новичков...');

    const tutorialShown = localStorage.getItem('murka_tutorial_shown');
    if (!tutorialShown) {
        await safeInit('Tutorial', initTutorial, store);
    }
}

function waitForFirebase(timeoutMs = 8000) {
    return new Promise((resolve) => {
        const check = () => {
            return typeof window.firebase !== 'undefined'
                && window.firebase.app
                && window.firebase.auth
                && window.firebase.database;
        };

        if (check()) { resolve(true); return; }

        const start = Date.now();
        const interval = setInterval(() => {
            if (check()) {
                clearInterval(interval);
                console.log('✅ Firebase полностью загружен');
                resolve(true);
            } else if (Date.now() - start > timeoutMs) {
                clearInterval(interval);
                console.warn('⚠️ Firebase не загрузился за', timeoutMs, 'мс');
                resolve(false);
            }
        }, 100);
    });
}

async function initDevTools() {
    if (!IS_DEV) return;

    updateLoadingProgress(94, 'Загрузка dev-инструментов...');

    try {
        const { initDevPanel } = await import('../09-dev/DevPanel.js');
        initDevPanel(store, pet, storage);
    } catch (e) { console.warn('DevPanel not loaded:', e); }

    try {
        const { initStateInspector } = await import('../09-dev/StateInspector.js');
        initStateInspector(store);
    } catch (e) { console.warn('StateInspector not loaded:', e); }

    try {
        const { initQuickActions } = await import('../09-dev/QuickActions.js');
        initQuickActions(store, pet);
    } catch (e) { console.warn('QuickActions not loaded:', e); }

    try {
        const { formatTime } = await import('../02-core/Utils.js');
        window.__utils = { formatTime };
    } catch (e) { window.__utils = {}; }

    console.log('🛠️ Dev утилиты: window.__utils');
    console.log('⚡ QuickActions: $qa.gems(500), $qa.full(), $qa.tasks.all(), $qa.level(21)');
    console.log('💾 Storage: window.__storage__');
}

function startTimers() {
    updateLoadingProgress(96, 'Запуск таймеров...');

    let lastUpdateTime = Date.now();

    const statsInterval = setInterval(() => {
        if (pet && !pet.isDead) {
            const now = Date.now();
            if (now - lastUpdateTime >= 1000) {
                pet.updateStats();
                pet.updateTemporaryStates();
                lastUpdateTime = now;
            }
        }
    }, 1000);
    unloadCleanupFunctions.push(() => clearInterval(statsInterval));

    const saveInterval = setInterval(() => {
        if (storage && storage._saveLocal) storage._saveLocal();
    }, 5 * 60 * 1000);
    unloadCleanupFunctions.push(() => clearInterval(saveInterval));

    // ✅ Фиксация dailyHistory в 23:59
    const fixInterval = setInterval(() => {
        const now = new Date();
        if (now.getHours() === 23 && now.getMinutes() === 59) {
            fixDailyHistory();
        }
    }, 60000);
    unloadCleanupFunctions.push(() => clearInterval(fixInterval));

    const dayCheckInterval = setInterval(() => {
        checkAndResetTasks();
    }, 60000);
    unloadCleanupFunctions.push(() => clearInterval(dayCheckInterval));
}

function initSounds() {
    const initSound = () => {
        soundManager.setEnabled(true);
        document.removeEventListener('touchstart', initSound);
        document.removeEventListener('click', initSound);
    };
    document.addEventListener('touchstart', initSound);
    document.addEventListener('click', initSound);
}

function initServiceWorker() {
    if ('serviceWorker' in navigator) {
        safeInit('ServiceWorker', registerServiceWorker);
    }
}

function setVersion() {
    const footerVersion = document.getElementById('footerVersion');
    if (footerVersion) footerVersion.innerText = '2.0.0';
}

function initialRender() {
    if (typeof renderTasks === 'function') {
        renderTasks();
    } else if (window.renderTasks) {
        window.renderTasks();
    }
}

// ✅ death:warning убран — он показывается ТОЛЬКО в checkAndResetTasks
function showApp() {
    const appEl = document.querySelector('.app');
    if (appEl) appEl.classList.add('ready');

    setTimeout(() => {
        if (store.get('catIsDead')) {
            console.log('💀 Питомец мертв при загрузке, показываем окно');
            eventBus.emit('death:show');
        }
    }, 500);
}

function setupUnloadCleanup() {
    window.addEventListener('beforeunload', () => {
        fixDailyHistory();   // ✅ фиксируем перед закрытием
        unloadCleanupFunctions.forEach(fn => {
            try { fn(); } catch (e) {}
        });
        if (storage && storage._saveLocal) storage._saveLocal();
    });

    let lastEmergencySave = 0;
    const tryEmergencySave = () => {
        const now = Date.now();
        if (now - lastEmergencySave > 5000) {
            lastEmergencySave = now;
            if (storage && storage._emergencySave) storage._emergencySave();
        }
    };

    window.addEventListener('pagehide', tryEmergencySave);

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            tryEmergencySave();
        }
    });
}

// ========== ГЛАВНЫЙ ЗАПУСК ==========

async function startGame() {
    console.log('🚀 Запуск игры Мурка v2.0...');
    console.log(`📱 Режим: ${IS_DEV ? 'DEV' : 'PROD'}`);

    showLoadingScreen();

    let retryHandler = null;
    let offlineHandler = null;

    const setupLoadingHandlers = () => {
        if (retryHandler) eventBus.off('loading:retry', retryHandler);
        if (offlineHandler) eventBus.off('loading:offline', offlineHandler);

        retryHandler = () => {
            console.log('🔄 Повторная загрузка...');
            hideLoadingScreen();
            setTimeout(() => startGame(), 100);
        };
        offlineHandler = () => {
            console.log('📴 Офлайн-режим...');
            hideError();
            addLoadingLog('📴 Офлайн-режим — облако отключено', 'warning');
            eventBus.emit('notification:show', '📴 Офлайн-режим появится в следующем обновлении');
        };

        eventBus.on('loading:retry', retryHandler);
        eventBus.on('loading:offline', offlineHandler);
    };

    setupLoadingHandlers();

    try {
        // ЭТАП 1: ЛОКАЛЬНЫЕ ДАННЫЕ
        updateLoadingProgress(5, '📂 Загрузка локального сохранения...');
        await initStore();
        await initStorage();
        addLoadingLog('✅ Локальные данные загружены', 'success');

        // ЭТАП 2: FIREBASE
        updateLoadingProgress(15, '🔥 Проверка соединения с Firebase...');
        const firebaseReady = await waitForFirebase(3000);

        if (!firebaseReady) {
            addLoadingLog('❌ Firebase не отвечает (таймаут 3 сек)', 'error');
            showLoadingError('Не удалось подключиться к облаку. Проверьте интернет.');
            return;
        }
        addLoadingLog('✅ Firebase подключен (WebSocket)', 'success');

        // ЭТАП 3: СЕРВИСЫ И ПИТОМЕЦ
        updateLoadingProgress(25, '⚙️ Загрузка сервисов...');
        await initServices_();
        await initPet_();
        addLoadingLog('✅ Сервисы и питомец готовы', 'success');

        // ЭТАП 4: АВТОРИЗАЦИЯ
        updateLoadingProgress(40, '🔐 Проверка авторизации...');
        await safeInit('Auth', initAuth, store, storage);

        const auth = firebase.auth();

        if (REQUIRE_AUTH && !auth.currentUser) {
            addLoadingLog('👤 Ожидание входа...', 'info');

            const authResult = await new Promise((resolve) => {
                const unsub = auth.onAuthStateChanged((user) => {
                    if (user) { unsub(); resolve({ ok: true, user }); }
                });
                setTimeout(() => { unsub(); resolve({ ok: false }); }, 5 * 60 * 1000);
            });

            if (!authResult.ok) {
                showLoadingError('Вход не выполнен. Нажмите «Повторить» или войдите заново.');
                return;
            }

            updateLoadingProgress(45, '👤 Вход выполнен, загрузка...');
        }

        const authUser = auth.currentUser;
        if (authUser) {
            addLoadingLog(`👤 Авторизован: ${authUser.email}`, 'success');
        } else {
            addLoadingLog('👤 Гость (офлайн-режим)', 'info');
        }

        // ЭТАП 5: ОБЛАКО
        updateLoadingProgress(50, '☁️ Загрузка облачного сохранения...');

        if (authUser) {
            try {
                await storage.loadFromCloud(authUser.uid);
                addLoadingLog('✅ Облако синхронизировано', 'success');
            } catch (e) {
                addLoadingLog(`⚠️ Облако недоступно: ${e.message}`, 'warning');
            }
        } else {
            addLoadingLog('☁️ Гость — облако пропущено', 'info');
        }

        // ЭТАП 6: ПЕРВЫЙ ЗАПУСК
        updateLoadingProgress(55, '🆕 Проверка первого запуска...');
        const isFirstLaunch = !localStorage.getItem('murka_game');

        if (isFirstLaunch) {
            addLoadingLog('🆕 Первый запуск. Новая игра.', 'info');
        } else {
            addLoadingLog('💾 Сохранение найдено. Продолжаем игру.', 'success');
        }

        // ЭТАП 7: ОТРИСОВКА
        updateLoadingProgress(65, '🎨 Отрисовка интерфейса...');
        await initUIRenderers();
        await initNavigation();
        await initModals();
        await initEventHandlers_();
        await initEffects();
        await initTutorial_();
        await initDevTools();
        addLoadingLog('✅ Интерфейс готов', 'success');

        // ЭТАП 8: СМЕНА ДНЯ
        updateLoadingProgress(75, '📅 Проверка смены дня...');
        const dayChanged = checkAndResetTasks();

        if (dayChanged) {
            addLoadingLog('🔄 Сброс заданий (новый день)!', 'warning');
        } else {
            addLoadingLog('✅ Смена дня не требуется', 'success');
        }

        // ЭТАП 9: УТРЕННИЙ СБРОС
        updateLoadingProgress(80, '☀️ Проверка утреннего сброса...');
        const now = new Date();
        const dayOfWeek = now.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const resetHour = isWeekend ? 9 : 7;
        const resetMinute = isWeekend ? 0 : 30;
        const resetTime = new Date(now);
        resetTime.setHours(resetHour, resetMinute, 0, 0);
        const resetWindowEnd = new Date(resetTime);
        resetWindowEnd.setHours(resetWindowEnd.getHours() + 2);

        const petData = store.get('pet');
        const hunger = petData?.hunger || 0;

        if (now >= resetTime && now < resetWindowEnd && hunger <= 1) {
            petData.hunger = 10 + Math.floor(Math.random() * 10);
            petData.happiness = 20 + Math.floor(Math.random() * 40);
            petData.energy = 30 + Math.floor(Math.random() * 40);
            petData.clean = 30 + Math.floor(Math.random() * 40);
            store.set('pet', petData);
            store.set('catIsDead', false);
            store.set('consecutiveMissedDays', 0);
            addLoadingLog(`☀️ Утренний сброс: голод ${petData.hunger}%`, 'warning');
        } else {
            addLoadingLog('✅ Утренний сброс не требуется', 'success');
        }

        // ЭТАП 10: ЗАПУСК
        updateLoadingProgress(95, '🚀 Запуск таймеров и эффектов...');
        startTimers();
        initSounds();
        initServiceWorker();
        setVersion();
        initialRender();
        showApp();
        setupUnloadCleanup();

        finishLoading();

        console.log('✅ Игра Мурка v2.0 успешно запущена!');

        window.__gameReady = true;
        eventBus.emit('game:ready');

    } catch (error) {
        console.error('❌ КРИТИЧЕСКАЯ ОШИБКА при запуске:', error);
        addLoadingLog(`❌ Ошибка: ${error.message}`, 'error');

        if (error instanceof ModuleInitError) {
            addLoadingLog(`  Модуль: ${error.moduleName}`, 'error');
            addLoadingLog(`  Причина: ${error.originalError?.message || error.message}`, 'error');
        }

        showLoadingError(error.message || 'Ошибка запуска игры');
    }
}

// ========== ЗАПУСК ==========
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startGame);
} else {
    startGame();
}