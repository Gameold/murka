// ============================================
// js/02-core/State.js
// НАЧАЛЬНОЕ СОСТОЯНИЕ И МИГРАЦИИ
// ============================================

export const DEFAULT_GAME_DATA = {
    // Основные ресурсы
    gems: 100,
    streak: 0,
    
    // Гача
    gachaSpins: 0,
    gachaTotalSpins: 0,
    gachaHistory: [],
    requiredProgress: 0,
    itemCounts: {},
    purchasedSkins: [],
    activeSkin: null,
    
    // Даты
    lastDate: "",
    lastWeek: "",
    lastMonth: "",
    
    // Задания
    taskStatuses: {},
    dailyChestCollected: false,
    dailyHistory: {},         // ✅ { "YYYY-MM-DD": { done, required } }
    lastFixedDate: "",        // ✅ дата последней фиксации (23:59)
    windowCount: 0,
    
    // Питомец
    petName: "Мурка",
    lastNameChange: null,
    pet: {
        hunger: 20,
        happiness: 50,
        energy: 70,
        clean: 80,
        lastUpdateTime: null,
        
        // Счётчики действий
        feedCount: 0,
        milkCount: 0,
        sleepCount: 0,
        wakeupCount: 0,
        petCount: 0,
        playCount: 0,
		playYarnCount: 0,
        playBallCount: 0,
        playLaserCount: 0,
        playCandyCount: 0,
        brushCount: 0,
        batheCount: 0,
        giftCount: 0,
        litterCount: 0,
        
        // Кулдауны
        feedLastTime: 0,
        milkLastTime: 0,
        sleepLastTime: 0,
        wakeupLastTime: 0,
        petLastTime: 0,
        playLastTime: 0,
        playBallLastTime: 0,
        playLaserLastTime: 0,
        playCandyLastTime: 0,
        brushLastTime: 0,
        batheLastTime: 0,
        giftLastTime: 0,
        litterLastTime: 0,
        
        // Аксессуары и экипировка  
        currentAccessory: null,
        
        // Состояния
        sickUntil: null,
        sleepUntil: null,
        sleepStartedAt: null,
        
        // Лоток
        lastCleaned: null,
        needsLitter: 0,
        litterWarningSent: false
    },
    
    // Родительский режим
    parentCode: "5555",
    parentModeActive: false,
    
    // Магазин
    purchasedAccessories: [],
    purchasedFurniture: [],
    purchasedDecor: [],
    purchasedSmart: [],
    activeRight: null,
    activeLeft: null,
    activeTop: null,
    
    // Характеристики
    style: 0,
    smart: 0,
    cozy: 0,
    beauty: 0,
    
    // Уровни
    currentLevel: 0,
    
    // Бонусы
    dailyBonusClaimed: false,
    lastBonusDay: "",
    lastWeekLevelUp: 0,
    
    // Смерть
    consecutiveMissedDays: 0,
    catIsDead: false,
    
    // Настройки
    notificationsEnabled: false,
    
    // История действий (макс 100)
    history: [],
    
    // Достижения
    achievements: {},
    
    // Личности питомца
    personality: null
};

// Миграции для старых сохранений
export const MIGRATIONS = [
    {
        version: "1.0.0",
        migrate: (oldData) => {
            // Добавляем недостающие поля
            if (oldData.consecutiveMissedDays === undefined) oldData.consecutiveMissedDays = 0;
            if (oldData.catIsDead === undefined) oldData.catIsDead = false;
            if (oldData.smart === undefined) oldData.smart = 0;
            if (oldData.history === undefined) oldData.history = [];
            if (oldData.achievements === undefined) oldData.achievements = {};
            if (oldData.personality === undefined) oldData.personality = null;
            return oldData;
        }
    },
    {
        version: "2.0.0",
        migrate: (oldData) => {
            // Конвертируем старые ID заданий
            const taskIdMap = {
                'd1': 'make_bed',
                'd2': 'tidy_clothes',
                'd4': 'pack_backpack',
                'd9': 'feed_cat',
                'd12-2': 'brush_teeth_evening',
                'd14': 'do_homework'
            };
            
            if (oldData.taskStatuses) {
                const newStatuses = {};
                for (const [key, value] of Object.entries(oldData.taskStatuses)) {
                    let newKey = key;
                    for (const [oldId, newId] of Object.entries(taskIdMap)) {
                        if (key.includes(oldId)) {
                            newKey = key.replace(oldId, newId);
                            break;
                        }
                    }
                    newStatuses[newKey] = value;
                }
                oldData.taskStatuses = newStatuses;
            }
            
            return oldData;
        }
    }
];

export function needsMigration(savedData) {
    const requiredFields = ['consecutiveMissedDays', 'catIsDead', 'smart', 'history', 'achievements'];
    for (const field of requiredFields) {
        if (savedData[field] === undefined) return true;
    }
    return false;
}

export function getWeekNumber() {
    const d = new Date();
    const date = new Date(d.getFullYear(), 0, 1);
    const days = Math.floor((d - date) / (24 * 3600 * 1000));
    return Math.ceil((days + date.getDay()) / 7);
}

export function getCurrentMonthKey() {
    const now = new Date();
    return `${now.getMonth()}-${now.getFullYear()}`;
}

export function createInitialState() {
    const state = JSON.parse(JSON.stringify(DEFAULT_GAME_DATA));
    const now = new Date();
    
    // ✅ Сброс в 07:30 (до 07:30 — "вчера")
    const gameDate = new Date(now);
    const resetTime = new Date(now);
    resetTime.setHours(7, 30, 0, 0);
    
    if (now < resetTime) {
        gameDate.setDate(gameDate.getDate() - 1);
    }
    
    state.lastDate = gameDate.toDateString();
    state.lastWeek = getWeekNumber();
    state.lastMonth = getCurrentMonthKey();
    state.pet.lastUpdateTime = Date.now();
    state.pet.lastCleaned = Date.now();
    return state;
}