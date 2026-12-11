// ============================================
// js/00-config/levels.js
// УРОВНИ ПИТОМЦА
// ============================================

export const LEVELS = [
    { 
        minDays: 0, 
        name: "Котёнок", 
        emoji: "🐱", 
        emojiBig: "🐱",
        emojiSleep: "💤🐱💤",
        emojiSick: "😷🐱",
        bonusMultiplier: 0.7, 
        unlockGames: ["yarn"],
        imageKey: "kitten",
        description: "Маленький пушистый комочек",
        // ✅ Обязательные задачи для этого уровня
        requiredTasks: ["brush_teeth_evening", "feed_cat"]
    },
    { 
        minDays: 3, 
        name: "Подрос", 
        emoji: "🐱‍👤", 
        emojiBig: "😺",
        emojiSleep: "💤😺💤",
        emojiSick: "😷😺",
        bonusMultiplier: 0.85, 
        unlockGames: ["yarn", "ball"],
        imageKey: "grown",
        description: "Уже не котёнок, но ещё не взрослый",
        requiredTasks: ["brush_teeth_evening", "feed_cat", "tidy_clothes"]
    },
    { 
        minDays: 7, 
        name: "Красавчик", 
        emoji: "🐱‍🐉", 
        emojiBig: "😸",
        emojiSleep: "💤😸💤",
        emojiSick: "😷😸",
        bonusMultiplier: 1.0, 
        unlockGames: ["yarn", "ball", "laser"],
        imageKey: "handsome",
        description: "Настоящий красавец с блестящей шерстью",
        requiredTasks: ["brush_teeth_evening", "feed_cat", "tidy_clothes", "make_bed"]
    },
    { 
        minDays: 14, 
        name: "Королевский", 
        emoji: "🐱‍👑", 
        emojiBig: "😻",
        emojiSleep: "💤😻💤",
        emojiSick: "😷😻",
        bonusMultiplier: 1.2, 
        unlockGames: ["yarn", "ball", "laser", "candy"],
        imageKey: "royal",
        description: "Грация и величие в каждой походке",
        requiredTasks: ["brush_teeth_evening", "feed_cat", "tidy_clothes", "make_bed", "pack_backpack"]
    },
    { 
        minDays: 21, 
        name: "Легендарный", 
        emoji: "🐱‍🌟", 
        emojiBig: "😺🌟",
        emojiSleep: "💤😺🌟💤",
        emojiSick: "😷😺🌟",
        bonusMultiplier: 1.5, 
        unlockGames: ["yarn", "ball", "laser", "candy"],
        imageKey: "legendary",
        description: "Живая легенда, достойная восхищения",
        requiredTasks: ["brush_teeth_evening", "feed_cat", "tidy_clothes", "make_bed", "pack_backpack", "do_homework"]
    }
];

export function getLevelByDays(days) {   
    let level = LEVELS[0];
    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (days >= LEVELS[i].minDays) {
            level = LEVELS[i];
            break;
        }
    }
    return level;
}

export function getLevelIndex(days) {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (days >= LEVELS[i].minDays) return i;
    }
    return 0;
}

export function getNextLevel(currentDays) {
    const currentIndex = getLevelIndex(currentDays);
    if (currentIndex >= LEVELS.length - 1) return null;
    return LEVELS[currentIndex + 1];
}

export function getDaysToNextLevel(currentDays) {
    const nextLevel = getNextLevel(currentDays);
    if (!nextLevel) return 0;
    return nextLevel.minDays - currentDays;
}