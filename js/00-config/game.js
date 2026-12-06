// ============================================
// js/00-config/game.js
// ОСНОВНЫЕ НАСТРОЙКИ ИГРЫ
// ============================================

export const VERSION = '2.0.0';

export const CONFIG = {
    // Время в миллисекундах
    COOLDOWN_MS: 5 * 60 * 1000,           // 5 минут между действиями
    SLEEP_DURATION_MS: 15 * 60 * 1000,     // Сон 15 минут
    SICK_DURATION_MS: 2 * 60 * 60 * 1000,  // Болезнь 2 часа
    
    // Интервалы обновления
    STATS_UPDATE_INTERVAL: 1000,           // Обновление статов каждую секунду
    SAVE_INTERVAL_MS: 5 * 60 * 1000,       // Автосохранение каждые 5 минут
    
    // Длительность эффектов
    CONFETTI_DURATION: 1700,               // Конфетти 1.7 сек
    PET_EMOTION_DURATION: 1800,            // Эмоция 1.8 сек
    MESSAGE_DURATION: 1500,                // Сообщение 1.5 сек
    
    // Бэкап
    BACKUP_INTERVAL_MS: 24 * 60 * 60 * 1000, // Раз в сутки
};

export const ACTIONS = {
    feed: { price: 3, freeLimit: 5, cooldownMinutes: 5, hunger: 35, energy: 5 },
    milk: { price: 3, freeLimit: 5, cooldownMinutes: 5, hunger: 15, happiness: 10, energy: 3 },
    sleep: { price: 5, freeLimit: 3, cooldownMinutes: 5, energy: 50 },
    wakeup: { price: 30, freeLimit: 0, cooldownMinutes: 0 },
    pet: { price: 2, freeLimit: 8, cooldownMinutes: 3, happiness: 5 },
    medicine: { price: 50, freeLimit: 0, cooldownMinutes: 0 },
    brush: { price: 3, freeLimit: 5, cooldownMinutes: 5, clean: 10, happiness: 10 },
    bathe: { price: 4, freeLimit: 3, cooldownMinutes: 10, clean: 30, happiness: 5 },
    gift: { price: 0, freeLimit: 0, cooldownMinutes: 15, happiness: 40 },
    litter: { price: 3, freeLimit: 6, cooldownMinutes: 5, clean: 15, happiness: 5 },
    play: {
        yarn: { price: 4, freeLimit: 4, cooldownMinutes: 5, happiness: 20, energy: -12 },
        ball: { price: 4, freeLimit: 4, cooldownMinutes: 5, happiness: 20, energy: -12 },
        laser: { price: 4, freeLimit: 4, cooldownMinutes: 5, happiness: 20, energy: -12 },
        candy: { price: 4, freeLimit: 4, cooldownMinutes: 5, happiness: 20, energy: -12 }
    }
};

export const ITEM_GRADES = {
    // Аксессуары
    hat:      ['Бант', 'Красивый бант', 'Золотой бант', 'Эпический бант', 'Легендарный бант'],
    glasses:  ['Очки', 'Стильные очки', 'Золотые очки', 'Эпические очки', 'Легендарные очки'],
    scarf:    ['Шарфик', 'Тёплый шарфик', 'Золотой шарфик', 'Эпический шарфик', 'Легендарный шарфик'],
    crown:    ['Корона', 'Королевская корона', 'Золотая корона', 'Эпическая корона', 'Легендарная корона'],
    
    // Мебель
    bed:      ['Лежанка', 'Мягкая лежанка', 'Золотая лежанка', 'Эпическая лежанка', 'Легендарная лежанка'],
    pillow:   ['Подушка', 'Мягкая подушка', 'Золотая подушка', 'Эпическая подушка', 'Легендарная подушка'],
    house:    ['Домик', 'Уютный домик', 'Золотой домик', 'Эпический домик', 'Легендарный домик'],
    
    // Декор
    cactus:   ['Кактус', 'Красивый кактус', 'Золотой кактус', 'Эпический кактус', 'Легендарный кактус'],
    plant:    ['Цветок', 'Красивый цветок', 'Золотой цветок', 'Эпический цветок', 'Легендарный цветок'],
    toy:      ['Игрушка', 'Мягкая игрушка', 'Золотая игрушка', 'Эпическая игрушка', 'Легендарная игрушка'],
    
    // Умные вещи
    shelf:    ['Полка', 'Книжная полка', 'Золотая полка', 'Эпическая полка', 'Легендарная полка'],
    picture:  ['Картина', 'Красивая картина', 'Золотая картина', 'Эпическая картина', 'Легендарная картина']
};