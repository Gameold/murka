// ============================================
// js/10-init/initServices.js
// ИНИЦИАЛИЗАЦИЯ ВСЕХ СЕРВИСОВ
// ============================================

import Storage from '../02-core/Storage.js';
import AchievementService from '../04-services/AchievementService.js';
import HistoryService from '../04-services/HistoryService.js';
import BackupService from '../04-services/BackupService.js';
import TelemetryService from '../04-services/TelemetryService.js';
import KioskMode from '../07-pwa/KioskMode.js';

let services = {};

export function initServices(store) {
    services.storage = new Storage(store);
    services.achievementService = new AchievementService(store);
    services.historyService = new HistoryService(store);
    services.backupService = new BackupService(store);
    services.telemetryService = new TelemetryService(store);
    services.kioskMode = new KioskMode(store);
    
    return services;
}

export function getServices() {
    return services;
}