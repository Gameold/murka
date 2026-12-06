// ============================================
// js/10-init/main.js
// ГЛАВНЫЙ ЗАПУСК ИГРЫ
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
import { initSettingsModal } from '../05-ui/modals/SettingsModal.js';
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
import { initTutorial } from '../05-ui/Tutorial.js';

// ========== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ==========
window.eventBus = eventBus;

let store = null;
let storage = null;
let pet = null;
let services = {};
let unloadCleanupFunctions = [];

// ========== ОПРЕДЕЛЕНИЕ РЕЖИМА ==========
const IS_DEV = window.location.hostname === 'localhost' || 
               window.location.hostname === '127.0.0.1' ||
               localStorage.getItem('dev_mode') === 'true';

// ========== ЭКРАН ЗАГРУЗКИ ==========
let loadingScreenElement = null;
let currentProgress = 0;
let targetProgress = 0;
let progressAnimationId = null;

function showLoadingScreen() {
    if (document.getElementById('loadingScreen')) return;
    
    loadingScreenElement = document.createElement('div');
    loadingScreenElement.id = 'loadingScreen';
    loadingScreenElement.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(145deg, #fff5e8, #fce8f0);
        z-index: 200000;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        transition: opacity 0.5s ease;
    `;
    
    loadingScreenElement.innerHTML = `
        <div style="text-align: center;">
            <div class="loading-cat" style="font-size: 80px; margin-bottom: 20px; animation: bounce 0.6s ease infinite;">🐱</div>
            <div style="font-size: 24px; font-weight: 800; color: #e890b0; margin-bottom: 8px;">Мурка</div>
            <div style="font-size: 12px; color: #b87492; margin-bottom: 30px;">Тамагочи с заданиями</div>
            <div style="width: 250px; height: 6px; background: rgba(232,144,176,0.2); border-radius: 10px; overflow: hidden; margin: 0 auto;">
                <div class="loading-progress" style="width: 0%; height: 100%; background: linear-gradient(90deg, #e890b0, #d47a9e); border-radius: 10px; transition: width 0.1s linear;"></div>
            </div>
            <div class="loading-text" style="margin-top: 12px; font-size: 13px; color: #d47a9e; font-weight: 500;">Загрузка... 0%</div>
            <div class="loading-message" style="margin-top: 20px; font-size: 11px; color: #b87492;">Подготавливаем Мурку 🐾</div>
        </div>
    `;
    
    document.body.appendChild(loadingScreenElement);
    
    if (!document.getElementById('loadingAnimationStyle')) {
        const style = document.createElement('style');
        style.id = 'loadingAnimationStyle';
        style.textContent = `
            @keyframes bounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-10px); }
            }
        `;
        document.head.appendChild(style);
    }
    
    currentProgress = 0;
    targetProgress = 0;
    startProgressAnimation();
}

function startProgressAnimation() {
    if (progressAnimationId) cancelAnimationFrame(progressAnimationId);
    
    function animate() {
        if (Math.abs(currentProgress - targetProgress) > 0.5) {
            currentProgress += (targetProgress - currentProgress) * 0.25;
        } else {
            currentProgress = targetProgress;
        }
        
        const progressBar = loadingScreenElement?.querySelector('.loading-progress');
        const progressText = loadingScreenElement?.querySelector('.loading-text');
        
        if (progressBar) {
            progressBar.style.width = `${Math.floor(currentProgress)}%`;
        }
        if (progressText) {
            progressText.textContent = `Загрузка... ${Math.floor(currentProgress)}%`;
        }
        
        progressAnimationId = requestAnimationFrame(animate);
    }
    
    animate();
}

function updateLoadingProgress(percent, message) {
    if (!loadingScreenElement) return;
    
    targetProgress = Math.min(100, Math.max(0, percent));
    
    const messageEl = loadingScreenElement.querySelector('.loading-message');
    if (messageEl && message) messageEl.textContent = message;
}

function finishLoading() {
    targetProgress = 100;
    
    let waited = 0;
    const checkInterval = setInterval(() => {
        waited += 50;
        if (currentProgress >= 99.5 || waited > 1000) {
            clearInterval(checkInterval);
            currentProgress = 100;
            const progressBar = loadingScreenElement?.querySelector('.loading-progress');
            const progressText = loadingScreenElement?.querySelector('.loading-text');
            if (progressBar) progressBar.style.width = '100%';
            if (progressText) progressText.textContent = 'Загрузка... 100%';
            
            setTimeout(() => {
                hideLoadingScreen();
            }, 150);
        }
    }, 50);
}

function hideLoadingScreen() {
    if (!loadingScreenElement) return;
    
    if (progressAnimationId) {
        cancelAnimationFrame(progressAnimationId);
        progressAnimationId = null;
    }
    
    loadingScreenElement.style.opacity = '0';
    setTimeout(() => {
        if (loadingScreenElement?.parentNode) {
            loadingScreenElement.remove();
            loadingScreenElement = null;
        }
    }, 300);
}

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

// ========== СБРОС ЗАДАНИЙ ПРИ СМЕНЕ ДНЯ ==========

function areAllRequiredTasksCompletedForReset() {
    const REQUIRED_IDS = ['make_bed', 'tidy_clothes', 'pack_backpack', 'feed_cat', 'brush_teeth_evening', 'do_homework'];
    const taskStatuses = store.get('taskStatuses') || {};
    
    for (const id of REQUIRED_IDS) {
        const statusData = taskStatuses[`daily_${id}`];
        const status = typeof statusData === 'string' ? statusData : statusData?.status;
        if (status !== 'rewarded') return false;
    }
    return true;
}

function checkAndResetTasks() {
    if (!store) return false;
    
    const now = new Date();
    const lastDate = store.get('lastDate');
    
    // ✅ Сброс в 07:30 (до 07:30 — "вчера")
    const gameDate = new Date(now);
    const resetTime = new Date(now);
    resetTime.setHours(7, 30, 0, 0);
    
    if (now < resetTime) {
        gameDate.setDate(gameDate.getDate() - 1);
    }
    const today = gameDate.toDateString();
    
    const getWeekNumber = (date) => {
        const d = new Date(date);
        const date2 = new Date(d.getFullYear(), 0, 1);
        const days = Math.floor((d - date2) / (24 * 3600 * 1000));
        return Math.ceil((days + date2.getDay()) / 7);
    };
    
    const getMonthKey = (date) => {
        return `${date.getMonth()}-${date.getFullYear()}`;
    };
    
    const lastWeek = store.get('lastWeek');
    const lastMonth = store.get('lastMonth');
    const currentWeek = getWeekNumber(now);
    const currentMonth = getMonthKey(now);
    
    let changed = false;
    
    // ЕЖЕДНЕВНЫЙ СБРОС
    if (lastDate !== today) {
        console.log(`📅 Смена дня: ${lastDate} → ${today}`);
        
        // ✅ СНАЧАЛА проверяем, были ли выполнены обязательные ВЧЕРА
        const allRequiredDone = areAllRequiredTasksCompletedForReset();
        
        // Потом сбрасываем задания
        const taskStatuses = store.get('taskStatuses') || {};
        let resetCount = 0;
        
        for (const key in taskStatuses) {
            if (key.startsWith('daily_')) {
                const statusData = taskStatuses[key];
                const status = typeof statusData === 'string' ? statusData : statusData?.status;
                if (status !== 'pending_review' && status !== 'parent_approved') {
                    taskStatuses[key] = 'pending';
                    resetCount++;
                }
            }
        }
        
        store.set('taskStatuses', taskStatuses);
        store.set('lastDate', today);
        
        if (!allRequiredDone) {
            const consecutiveMissed = (store.get('consecutiveMissedDays') || 0) + 1;
            store.set('consecutiveMissedDays', consecutiveMissed);
            const streak = store.get('streak') || 0;
            console.log(`⚠️ Пропущен день! ${consecutiveMissed}/3`);
            
            if (consecutiveMissed >= 3) {
                store.set('catIsDead', true);
                eventBus.emit('pet:death');
                eventBus.emit('sound:play', 'death');
                eventBus.emit('notification:show', `💀 ${store.get('petName') || 'Мурка'} умерла от невнимания...`);
            } else {
                eventBus.emit('death:warning', { daysLeft: 3 - consecutiveMissed, streak: streak });
            }
        } else {
            const newStreak = (store.get('streak') || 0) + 1;
            store.set('streak', newStreak);
            store.set('consecutiveMissedDays', 0);
            console.log(`✅ Серия продолжается! ${newStreak} дней`);
        }
        
        store.set('dailyChestCollected', false);
        changed = true;
    }
    
    // ЕЖЕНЕДЕЛЬНЫЙ СБРОС
    if (lastWeek !== currentWeek) {
        console.log(`📅 Смена недели: ${lastWeek} → ${currentWeek}`);
        const taskStatuses = store.get('taskStatuses') || {};
        for (const key in taskStatuses) {
            if (key.startsWith('weekly_')) {
                const statusData = taskStatuses[key];
                const status = typeof statusData === 'string' ? statusData : statusData?.status;
                if (status !== 'pending_review' && status !== 'parent_approved') {
                    taskStatuses[key] = 'pending';
                }
            }
        }
        store.set('taskStatuses', taskStatuses);
        store.set('lastWeek', currentWeek);
        changed = true;
    }
    
    // ЕЖЕМЕСЯЧНЫЙ СБРОС
    if (lastMonth !== currentMonth) {
        console.log(`📅 Смена месяца: ${lastMonth} → ${currentMonth}`);
        const taskStatuses = store.get('taskStatuses') || {};
        for (const key in taskStatuses) {
            if (key.startsWith('monthly_')) {
                const statusData = taskStatuses[key];
                const status = typeof statusData === 'string' ? statusData : statusData?.status;
                if (status !== 'pending_review' && status !== 'parent_approved') {
                    taskStatuses[key] = 'pending';
                }
            }
        }
        store.set('taskStatuses', taskStatuses);
        store.set('lastMonth', currentMonth);
        changed = true;
    }
    
    if (changed) {
        if (window.renderTasks) window.renderTasks();
        eventBus.emit('tasks:render');
        console.log('✅ UI обновлён после сброса заданий');
    }
    
    return changed;
}

// ✅ Делаем глобальной (для DevPanel)
window.checkAndResetTasks = checkAndResetTasks;

// ========== ОСНОВНАЯ ИНИЦИАЛИЗАЦИЯ ==========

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

async function initServices() {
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

async function initPet() {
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
    await safeInit('SettingsModal', initSettingsModal, store, services.backupService, services.modalService);
    await safeInit('AchievementsModal', initAchievementsModal, store, services.achievementService);
    
    // ✅ История уведомлений
    const { initNotificationsModal } = await import('../05-ui/modals/NotificationsModal.js');
    await safeInit('NotificationsModal', initNotificationsModal, store);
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
    
    // ✅ Очередь баннеров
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
        
        if (check()) {
            resolve(true);
            return;
        }
        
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

async function initAuth_() {
    updateLoadingProgress(90, 'Настройка авторизации...');
    
    const firebaseReady = await waitForFirebase(8000);
    
    if (!firebaseReady) {
        console.warn('⚠️ Firebase не загружен за 8 сек, авторизация отключена');
        return;
    }
    
    await safeInit('Auth', initAuth, store, storage);
}

async function initDevTools() {
    if (!IS_DEV) return;
    
    updateLoadingProgress(94, 'Загрузка dev-инструментов...');
    
    try {
        const { initDevPanel } = await import('../09-dev/DevPanel.js');
        initDevPanel(store, pet, storage);
    } catch (e) {
        console.warn('DevPanel not loaded:', e);
    }
    
    try {
        const { initStateInspector } = await import('../09-dev/StateInspector.js');
        initStateInspector(store);
    } catch (e) {
        console.warn('StateInspector not loaded:', e);
    }
    
    try {
        const { initQuickActions } = await import('../09-dev/QuickActions.js');
        initQuickActions(store, pet);
    } catch (e) {
        console.warn('QuickActions not loaded:', e);
    }
    
    try {
        const { formatTime } = await import('../02-core/Utils.js');
        window.__utils = { formatTime };
    } catch (e) {
        window.__utils = {};
    }
    
    console.log('🛠️ Dev утилиты доступны: window.__utils');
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
        if (storage && storage._saveLocal) {
            storage._saveLocal();
        }
    }, 5 * 60 * 1000);
    unloadCleanupFunctions.push(() => clearInterval(saveInterval));
    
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

function showApp() {
    const appEl = document.querySelector('.app');
    if (appEl) appEl.classList.add('ready');
    
    setTimeout(() => {
        if (store.get('catIsDead')) {
            console.log('💀 Мурка мертва при загрузке, показываем окно');
            eventBus.emit('death:show');
        }
        
        // ✅ Показать предупреждение при загрузке, если есть пропуски
        const missed = store.get('consecutiveMissedDays') || 0;
        if (missed > 0 && !store.get('catIsDead')) {
            setTimeout(() => {
                eventBus.emit('death:warning', {
                    daysLeft: 3 - missed,
                    streak: store.get('streak') || 0
                });
            }, 1000);
        }
    }, 500);
}

function setupUnloadCleanup() {
    window.addEventListener('beforeunload', () => {
        unloadCleanupFunctions.forEach(fn => {
            try {
                fn();
            } catch (e) {
                console.warn('Cleanup error:', e);
            }
        });
        
        if (storage && storage._saveLocal) {
            storage._saveLocal();
        }
    });
}

// ========== ГЛАВНЫЙ ЗАПУСК ==========

async function startGame() {
    console.log('🚀 Запуск игры Мурка v2.0...');
    console.log(`📱 Режим: ${IS_DEV ? 'DEV' : 'PROD'}`);
    
    showLoadingScreen();
    
    try {
        await initStore();
        await initStorage();
        await initServices();
        await initPet();
        
        // ✅ Утренний сброс статов (будни 07:30, выходные 09:00)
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
        
        if (now >= resetTime && now < resetWindowEnd && hunger <= 0) {
            petData.hunger = 10 + Math.floor(Math.random() * 10);
            petData.happiness = 20 + Math.floor(Math.random() * 40);
            petData.energy = 30 + Math.floor(Math.random() * 40);
            petData.clean = 30 + Math.floor(Math.random() * 40);
            store.set('pet', petData);
            store.set('catIsDead', false);
            store.set('consecutiveMissedDays', 0);
            console.log(`☀️ Утренний сброс (${isWeekend ? 'выходной' : 'будний'}): голод ${petData.hunger}%`);
        }
        
        await initUIRenderers();
        await initNavigation();
        await initModals();
        await initEventHandlers_();
        await initEffects();
        await initTutorial_();
        await initAuth_();
        await initDevTools();
        
        startTimers();
        initSounds();
        initServiceWorker();
        
        setVersion();
        initialRender();
        showApp();
        
        setupUnloadCleanup();
        
        // ✅ Вызываем сброс заданий при загрузке
        checkAndResetTasks();
        
        finishLoading();
        
        console.log('✅ Игра Мурка v2.0 успешно запущена!');
        eventBus.emit('game:ready');
        
    } catch (error) {
        console.error('❌ КРИТИЧЕСКАЯ ОШИБКА при запуске:', error);
        
        if (error instanceof ModuleInitError) {
            console.error(`  Модуль: ${error.moduleName}`);
            console.error(`  Причина: ${error.originalError?.message || error.message}`);
        }
        
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0,0,0,0.9);
            color: #ff6666;
            padding: 20px;
            border-radius: 20px;
            text-align: center;
            z-index: 999999;
            max-width: 90%;
        `;
        errorDiv.innerHTML = `
            <div style="font-size: 48px;">💀</div>
            <div style="font-size: 18px; font-weight: bold; margin: 10px 0;">Ошибка запуска</div>
            <div style="font-size: 12px; margin-bottom: 10px;">${error.message}</div>
            <button onclick="location.reload()" style="background: #e890b0; color: white; border: none; padding: 8px 20px; border-radius: 30px;">Перезагрузить</button>
        `;
        document.body.appendChild(errorDiv);
        
        setTimeout(() => hideLoadingScreen(), 2000);
    }
}

// ========== ЗАПУСК ==========
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startGame);
} else {
    startGame();
}