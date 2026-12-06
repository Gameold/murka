// ============================================
// js/04-services/BackupService.js
// РЕЗЕРВНОЕ КОПИРОВАНИЕ И ВОССТАНОВЛЕНИЕ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

class BackupService {
    constructor(store) {
        this.store = store;
        this._backupKey = 'murka_backups';
        this._maxBackups = 5;
        this._init();
        this._scheduleAutoBackup();
    }

    _init() {
        // Создаём хранилище для бэкапов, если его нет
        if (!localStorage.getItem(this._backupKey)) {
            localStorage.setItem(this._backupKey, JSON.stringify([]));
        }
        
        // Восстанавливаем из аварийного бэкапа при первом запуске
	// this._checkCrashRecovery(); // Отключено для разработки
    }

    // Создать бэкап
    createBackup(name = null, isAuto = false) {
        const state = this.store.getState();
        const backup = {
            id: Date.now(),
            name: name || this._generateBackupName(),
            timestamp: Date.now(),
            date: new Date().toISOString(),
            version: '2.0.0',
            isAuto: isAuto,
            data: JSON.parse(JSON.stringify(state)), // Глубокое копирование
            stats: {
                gems: state.gems,
                streak: state.streak,
                level: this._getLevelIndex(state.streak || 0),
                petName: state.petName,
                achievementsCount: Object.keys(state.achievements || {}).length
            }
        };
        
        // Получаем существующие бэкапы
        let backups = this.getBackups();
        
        // Добавляем новый
        backups.unshift(backup);
        
        // Ограничиваем количество
        if (backups.length > this._maxBackups) {
            backups = backups.slice(0, this._maxBackups);
        }
        
        // Сохраняем
        localStorage.setItem(this._backupKey, JSON.stringify(backups));
        
        // Для авто-бэкапа также сохраняем отдельно
        if (isAuto) {
            localStorage.setItem('murka_auto_backup', JSON.stringify(backup));
        }
        
        eventBus.emit('notification:show', `💾 Бэкап "${backup.name}" создан`);
        eventBus.emit('backup:created', backup);
        
        return backup;
    }

    _generateBackupName() {
        const now = new Date();
        return `Бэкап ${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()} ${now.getHours()}:${now.getMinutes()}`;
    }

    _getLevelIndex(days) {
        if (days >= 21) return 4;
        if (days >= 14) return 3;
        if (days >= 7) return 2;
        if (days >= 3) return 1;
        return 0;
    }

    // Получить все бэкапы
    getBackups() {
        try {
            const backups = JSON.parse(localStorage.getItem(this._backupKey) || '[]');
            return backups.sort((a, b) => b.timestamp - a.timestamp);
        } catch (e) {
            console.error('Failed to load backups:', e);
            return [];
        }
    }

    // Восстановить из бэкапа
    restoreBackup(backupId) {
        const backups = this.getBackups();
        const backup = backups.find(b => b.id === backupId);
        
        if (!backup) {
            eventBus.emit('notification:show', '❌ Бэкап не найден');
            return false;
        }
        
        const confirmed = confirm(`Восстановить игру из бэкапа "${backup.name}"?\n\nТекущий прогресс будет потерян!`);
        
        if (!confirmed) return false;
        
        // Восстанавливаем состояние
        this.store.setState(backup.data);
        
        // Сохраняем
        this.store.set('_lastRestore', Date.now());
        
        eventBus.emit('notification:show', `🔄 Игра восстановлена из бэкапа "${backup.name}"`);
        eventBus.emit('game:reload');
        
        return true;
    }

    // Удалить бэкап
    deleteBackup(backupId) {
        let backups = this.getBackups();
        backups = backups.filter(b => b.id !== backupId);
        localStorage.setItem(this._backupKey, JSON.stringify(backups));
        
        eventBus.emit('notification:show', '🗑️ Бэкап удалён');
        return true;
    }

    // Экспорт бэкапа в файл
    exportBackup(backupId) {
        const backups = this.getBackups();
        const backup = backups.find(b => b.id === backupId);
        
        if (!backup) return false;
        
        const exportData = {
            type: 'murka_backup',
            version: '2.0.0',
            exportDate: new Date().toISOString(),
            backup: backup
        };
        
        const json = JSON.stringify(exportData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `murka_backup_${backup.id}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        eventBus.emit('notification:show', `📁 Бэкап "${backup.name}" экспортирован`);
        return true;
    }

    // Импорт бэкапа из файла
    async importBackup(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    
                    // Валидация
                    if (data.type !== 'murka_backup') {
                        reject(new Error('Неверный формат файла бэкапа'));
                        return;
                    }
                    
                    if (!data.backup || !data.backup.data) {
                        reject(new Error('Файл не содержит данных бэкапа'));
                        return;
                    }
                    
                    const backup = data.backup;
                    
                    // Проверяем целостность
                    if (backup.data.gems === undefined || !backup.data.pet) {
                        reject(new Error('Повреждённый файл бэкапа'));
                        return;
                    }
                    
                    // Добавляем в список бэкапов
                    let backups = this.getBackups();
                    backups.unshift(backup);
                    if (backups.length > this._maxBackups) {
                        backups = backups.slice(0, this._maxBackups);
                    }
                    localStorage.setItem(this._backupKey, JSON.stringify(backups));
                    
                    eventBus.emit('notification:show', `📁 Бэкап "${backup.name}" импортирован`);
                    resolve(backup);
                } catch (err) {
                    reject(new Error('Ошибка парсинга файла'));
                }
            };
            
            reader.onerror = () => reject(new Error('Ошибка чтения файла'));
            reader.readAsText(file);
        });
    }

    // Автоматический бэкап
    _scheduleAutoBackup() {
        // Раз в день
        setInterval(() => {
            this._autoBackup();
        }, 24 * 60 * 60 * 1000);
        
        // При выходе из приложения
        window.addEventListener('beforeunload', () => {
            this._autoBackup(true);
        });
        
        // При переключении вкладок
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this._autoBackup(true);
            }
        });
    }

    _autoBackup(isExit = false) {
        const lastAutoBackup = localStorage.getItem('murka_last_auto_backup');
        const now = Date.now();
        
        // Не чаще раза в 6 часов
        if (!isExit && lastAutoBackup && now - parseInt(lastAutoBackup) < 6 * 60 * 60 * 1000) {
            return;
        }
        
        this.createBackup('Автоматический бэкап', true);
        localStorage.setItem('murka_last_auto_backup', now.toString());
    }

    // Проверка аварийного восстановления
    _checkCrashRecovery() {
        const autoBackup = localStorage.getItem('murka_auto_backup');
        if (!autoBackup) return;
        
        const lastSave = localStorage.getItem('murka_game');
        if (!lastSave) return;
        
        try {
            const backup = JSON.parse(autoBackup);
            const current = JSON.parse(lastSave);
            
            // Если последний бэкап новее текущего сохранения
            if (backup.timestamp > (current._lastSave || 0)) {
                const shouldRestore = confirm(
                    `🔄 Обнаружен аварийный бэкап от ${new Date(backup.timestamp).toLocaleString()}\n\n` +
                    `Восстановить его?`
                );
                
                if (shouldRestore) {
                    this.store.setState(backup.data);
                    eventBus.emit('notification:show', '🔄 Восстановлено из аварийного бэкапа');
                }
            }
        } catch (e) {
            console.error('Crash recovery check failed:', e);
        }
        
        // Очищаем аварийный бэкап после проверки
        localStorage.removeItem('murka_auto_backup');
    }

    // Создать бэкап перед важными действиями
    backupBeforeAction(action) {
        const state = this.store.getState();
        const lastBackup = localStorage.getItem('murka_last_action_backup');
        
        if (!lastBackup || Date.now() - parseInt(lastBackup) > 10 * 60 * 1000) {
            this.createBackup(`Перед действием: ${action}`, true);
            localStorage.setItem('murka_last_action_backup', Date.now().toString());
        }
    }

    // Получить информацию о бэкапах
    getBackupInfo() {
        const backups = this.getBackups();
        const totalSize = backups.reduce((sum, b) => {
            try {
                return sum + JSON.stringify(b).length;
            } catch (e) {
                return sum;
            }
        }, 0);
        
        return {
            count: backups.length,
            maxBackups: this._maxBackups,
            totalSizeKB: Math.round(totalSize / 1024),
            lastBackup: backups[0]?.timestamp || null,
            lastBackupDate: backups[0]?.date || null
        };
    }
}

export default BackupService;