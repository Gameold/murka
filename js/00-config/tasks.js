// ============================================
// js/00-config/tasks.js
// НАСТРОЙКИ ЗАДАНИЙ
// ============================================

export const TASK_STATUS = {
    PENDING: 'pending',
    PENDING_REVIEW: 'pending_review',
    PARENT_APPROVED: 'parent_approved',
    REWARDED: 'rewarded',
    SKIPPED: 'skipped'
};

export const REQUIRED_TASK_IDS = [
    "make_bed",
    "tidy_clothes", 
    "pack_backpack",
    "feed_cat",
    "brush_teeth_evening",
    "do_homework"
];

export const REWARD_CONFIG = {
    defaultDailyReward: 8,
    defaultWeeklyReward: 20,
    defaultMonthlyReward: 45,
    weeklyCompletionBonus: 25,
    monthlyCompletionBonus: 50,
    chestReward: 50,
    chestHappinessBonus: 15,
    smartBonusDivider: 100
};

export const DEATH_CONFIG = {
    maxMissedDays: 3,
    warningStartDay: 1,
    messages: {
        firstMiss: (petName, daysLeft, streak) => 
            `⚠️ ${petName} ждёт твоей заботы! Осталось ${daysLeft} дня до потери питомца! Серия: ${streak} дней ⚠️`,
        secondMiss: (petName, daysLeft, streak) => 
            `⚠️ ВНИМАНИЕ! ${petName} может уснуть навсегда! Осталось ${daysLeft} дня! Серия: ${streak} дней ⚠️`,
        lastMiss: (petName) => 
            `⚠️⚠️⚠️ ПОСЛЕДНЕЕ ПРЕДУПРЕЖДЕНИЕ! ${petName} может уснуть навсегда! Остался 1 день! ⚠️⚠️⚠️`,
        death: (petName, missedDays, streak) => 
            `💀 ${petName} не выдержала и уснула навсегда после ${missedDays} дней без заботы... Серия была: ${streak} дней 💀`,
        resurrect: (petName) => 
            `✨ ЧУДО! ${petName} воскресла! Заботься о ней, чтобы она не уснула снова! ✨`
    }
};