// ============================================
// js/02-core/Storage.js
// ВЕРСИЯ 4.0 — ИСПРАВЛЕННАЯ
// + _saveLocal НЕ мутирует state._timestamp
// + _hash НЕ уходит в облако (только локально)
// + _timestamp из облака с защитой от «будущего»
// + Всегда объект {status, rewardReady} для задач
// + _saveNow сбрасывает throttle облака
// + Ждём реальный промис загрузки облака
// ============================================

import { eventBus } from './EventBus.js';
import { DEFAULT_GAME_DATA, MIGRATIONS, needsMigration, createInitialState, getWeekNumber, getCurrentMonthKey } from './State.js';

// ✅ HMAC-подпись для защиты от случайной порчи (НЕ от читов)
function generateHash(data, secret = 'murka_secret_key_2026') {
    const str = JSON.stringify(data) + secret;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString(16);
}

class Storage {
    constructor(store) {
        this.store = store;
        this._saveTimeout = null;
        this._isCloudLoading = false;
        this._isCloudLoaded = false;
        this._pendingCloudSave = null;
        this._lastCloudSaveTime = 0;
        this._isSaving = false;
        this._cloudQueue = [];
        this._networkService = null;

        this._loadCloudQueue();
        store.subscribeAll(() => this._scheduleAutoSave());

        window.addEventListener('online', () => this._flushCloudQueue());

        setTimeout(() => {
            if (window.networkService) this._networkService = window.networkService;
        }, 500);

        this._loadLocal();
        this._cleanupOldData();
    }

    // ========== ЛОКАЛЬНОЕ СОХРАНЕНИЕ ==========

    _loadLocal() {
        const saved = localStorage.getItem('murka_game');

        if (saved) {
            try {
                let data = JSON.parse(saved);
                const savedHash = data._hash;
                delete data._hash;

                if (savedHash !== undefined) {
                    if (savedHash !== generateHash(data)) {
                        console.error('🚨 ОБНАРУЖЕНА ПОДДЕЛКА ЛОКАЛЬНЫХ ДАННЫХ!');
                        eventBus.emit('notification:show', '🚨 Данные повреждены. Загружаем облако...');
                        this._resetToDefault();
                        return;
                    }
                } else {
                    console.log('💾 Сохранение старого формата (без подписи). Принимаем.');
                }

                if (needsMigration(data)) data = this._migrate(data);
                data = this._ensureDefaultFields(data);
                this.store.batch(data);
                console.log('💾 Локальные данные загружены');

                if (savedHash === undefined) {
                    this._saveLocal(true);
                    if (this._saveTimeout) {
                        clearTimeout(this._saveTimeout);
                        this._saveTimeout = null;
                    }
                }
            } catch (e) {
                console.error('Ошибка загрузки:', e);
                this._resetToDefault();
            }
        } else {
            this._resetToDefault();
        }
    }

    _resetToDefault() {
        const initialState = createInitialState();
        this.store.setState(initialState);
        this._saveLocal(true);
    }

    _ensureDefaultFields(data) {
        const defaults = JSON.parse(JSON.stringify(DEFAULT_GAME_DATA));
        const merge = (target, source) => {
            for (const key in source) {
                if (target[key] === undefined) {
                    target[key] = source[key];
                } else if (typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])) {
                    if (typeof target[key] !== 'object') target[key] = {};
                    merge(target[key], source[key]);
                }
            }
        };
        merge(data, defaults);
        return data;
    }

    _migrate(data) {
        let currentData = { ...data };
        for (const migration of MIGRATIONS) {
            try { currentData = migration.migrate(currentData); }
            catch (e) { console.error(`Migration ${migration.version} failed:`, e); }
        }
        return currentData;
    }

    // ✅ НЕ мутируем state — собираем копию для сохранения
    _saveLocal(isImportant = false) {
        if (this._isSaving) return;
        try {
            this._isSaving = true;
            const state = this.store.getState();

            const toSave = { ...state };

            if (isImportant || !toSave._timestamp) {
                toSave._timestamp = Date.now();
            }

            toSave._hash = generateHash(toSave);

            localStorage.setItem('murka_game', JSON.stringify(toSave));
            console.log(`💾 Локальное сохранение${isImportant ? ' (важное)' : ''}`);
        } catch (e) {
            console.error('Ошибка сохранения:', e);
            eventBus.emit('notification:show', '❌ Ошибка сохранения игры');
        } finally {
            this._isSaving = false;
        }
    }

    _saveNow() {
        this._saveLocal(true);
        // ✅ Сбрасываем throttle — облако уйдёт сразу
        this._lastCloudSaveTime = 0;
        this._saveToCloud();
        console.log('💾 Мгновенное сохранение (важное)');
    }

    _emergencySave() {
        this._saveLocal(true);

        const userId = this._getUserId();
        const db = window.firebase?.database?.();
        const auth = window.firebase?.auth?.();

        if (userId && db && auth?.currentUser) {
            auth.currentUser.getIdToken().then(token => {
                if (!navigator.sendBeacon) { this._saveToCloud(); return; }
                try {
                    const state = this.store.getState();
                    const cloudData = this._prepareCloudData(state);
                    const url = `https://mur-2-540d1-default-rtdb.firebaseio.com/users/${userId}/game.json?auth=${token}`;
                    const blob = new Blob([JSON.stringify(cloudData)], { type: 'application/json' });
                    const success = navigator.sendBeacon(url, blob);
                    if (success) console.log('☁️ Экстренное облачное сохранение (sendBeacon)');
                } catch (e) { console.warn('Ошибка sendBeacon:', e); }
            }).catch(e => console.warn('Не удалось получить токен:', e));
        }
    }

    _scheduleAutoSave() {
        if (this._saveTimeout) clearTimeout(this._saveTimeout);
        this._saveTimeout = setTimeout(() => {
            this._saveLocal();
            this._saveToCloud();
            this._saveBackup();
            this._saveTimeout = null;
        }, 5000);

        const now = Date.now();
        const lastCleanup = localStorage.getItem('murka_last_cleanup');
        if (!lastCleanup || now - parseInt(lastCleanup) > 24 * 60 * 60 * 1000) {
            this._cleanupOldData();
            localStorage.setItem('murka_last_cleanup', now.toString());
        }
    }

    // ========== ПОДГОТОВКА ОБЛАЧНЫХ ДАННЫХ ==========

    _prepareCloudData(state) {
        const today = new Date().toISOString().split('T')[0];
        const auth = window.firebase?.auth?.();
        const user = auth?.currentUser;
        const userEmail = user?.email || '';
        const userName = user?.displayName || userEmail.split('@')[0] || 'Пользователь';

        return {
            "информация": {
                "email": userEmail,
                "имя": userName,
                "последний_вход": today
            },
            "игра": {
                "алмазы": state.gems,
                "серия_дней": state.streak,
                "текущий_уровень": state.currentLevel,
                "имя_питомца": state.petName,
                "пропущено_дней": state.consecutiveMissedDays || 0,
                "мертва": state.catIsDead || false
            },
            "статы": {
                "стиль": state.style,
                "ум": state.smart,
                "уют": state.cozy,
                "красота": state.beauty
            },
            "питомец": this._preparePetData(state),
            "задания": this._getTasksByType(state.taskStatuses, 'daily'),
            "dailyHistory": state.dailyHistory || {},
            "lastFixedDate": state.lastFixedDate || "",
            "еженедельные_задания": this._getTasksByType(state.taskStatuses, 'weekly'),
            "ежемесячные_задания": this._getTasksByType(state.taskStatuses, 'monthly'),
            "настройки": {
                "уведомления": state.notificationsEnabled ?? false,
                "код_родителя": state.parentCode ?? "1234",
                "режим_родителя": state.parentModeActive ?? false
            },
            "покупки": {
                "аксессуары": state.purchasedAccessories ?? [],
                "мебель": state.purchasedFurniture ?? [],
                "декор": state.purchasedDecor ?? [],
                "умные_вещи": state.purchasedSmart ?? []
            },
            "активные_предметы": {
                "справа": state.activeRight ?? null,
                "слева": state.activeLeft ?? null,
                "сверху": state.activeTop ?? null,
                "аксессуар": state.pet?.currentAccessory ?? null
            },
            "достижения": state.achievements ?? {},
            "личность": state.personality ?? null,
            "сундучок_получен": state.dailyChestCollected ?? false,
            "последнее_сохранение": today,
            "_version": "2.0.0",
            "_timestamp": state._timestamp || Date.now()
            // ✅ _hash НЕ уходит в облако
        };
    }

    _preparePetData(state) {
        const pet = state.pet || {};
        return {
            "сытость": pet.hunger ?? 20,
            "счастье": pet.happiness ?? 50,
            "энергия": pet.energy ?? 70,
            "чистота": pet.clean ?? 80,
            "спит_до": pet.sleepUntil ?? null,
            "болен_до": pet.sickUntil ?? null,
            "счётчики": {
                "кормление": pet.feedCount ?? 0,
                "молоко": pet.milkCount ?? 0,
                "сон": pet.sleepCount ?? 0,
                "гладить": pet.petCount ?? 0,
                "игры": {
                    "клубок": pet.playYarnCount ?? 0,
                    "мячик": pet.playBallCount ?? 0,
                    "лазер": pet.playLaserCount ?? 0,
                    "фантик": pet.playCandyCount ?? 0
                },
                "расчёсывание": pet.brushCount ?? 0,
                "купание": pet.batheCount ?? 0,
                "подарок": pet.giftCount ?? 0,
                "лоток": pet.litterCount ?? 0
            }
        };
    }

    // ✅ Всегда объект {status, rewardReady}
    _getTasksByType(taskStatuses, type) {
        if (!taskStatuses) return {};
        const prefix = type === 'daily' ? 'daily_' :
                      type === 'weekly' ? 'weekly_' : 'monthly_';
        const result = {};

        for (const [key, status] of Object.entries(taskStatuses)) {
            if (!key.startsWith(prefix)) continue;
            const taskId = key.substring(prefix.length);

            if (typeof status === 'string') {
                result[taskId] = { status, rewardReady: null };
            } else {
                result[taskId] = {
                    status: status?.status || 'pending',
                    rewardReady: status?.rewardReady ?? null
                };
            }
        }
        return result;
    }

    // ========== ОБЛАЧНОЕ СОХРАНЕНИЕ ==========

    async _saveToCloud(retryCount = 0) {
        const MAX_RETRIES = 3;
        const RETRY_DELAY = 2000;

        if (this._networkService && !this._networkService.isConnected()) {
            console.log('☁️ Нет интернета, сохранение в очередь');
            this._queueCloudSave();
            return;
        }

        if (!this._isCloudLoaded) {
            this._pendingCloudSave = true;
            return;
        }

        const userId = this._getUserId();
        if (!userId) return;

        const now = Date.now();
        if (now - this._lastCloudSaveTime < 60000 && retryCount === 0) return;

        const db = window.firebase?.database?.();
        if (!db) { this._queueCloudSave(); return; }

        const state = this.store.getState();

        if (state.gems > 10000) {
            console.error('🚨 ПОДОЗРИТЕЛЬНО МНОГО АЛМАЗОВ. Отмена отправки.');
            eventBus.emit('notification:show', '🚨 Ошибка синхронизации: неверные данные.');
            return;
        }

        const cloudData = this._prepareCloudData(state);

        try {
            await db.ref(`users/${userId}/game`).set(cloudData);
            this._lastCloudSaveTime = now;
            console.log('☁️ Облачное сохранение выполнено');
            eventBus.emit('cloud:saveSuccess');
        } catch (e) {
            const isNetworkError = this._isNetworkError(e);
            if (isNetworkError && retryCount < MAX_RETRIES) {
                console.log(`☁️ Ошибка сети, повтор ${retryCount + 1}/${MAX_RETRIES} через ${RETRY_DELAY}ms`);
                eventBus.emit('notification:show', `⚠️ Повтор сохранения (${retryCount + 1}/${MAX_RETRIES})...`);
                setTimeout(() => this._saveToCloud(retryCount + 1), RETRY_DELAY);
            } else {
                console.error('Cloud save error:', e);
                this._queueCloudSave(cloudData);
                let errorMsg = '⚠️ Не удалось сохранить в облако. Данные локально.';
                if (e.message?.includes('permission')) errorMsg = '⚠️ Нет прав доступа к облаку.';
                else if (e.message?.includes('timeout')) errorMsg = '⚠️ Таймаут сохранения.';
                eventBus.emit('notification:show', errorMsg);
            }
        }
    }

    _isNetworkError(e) {
        return e.message?.includes('network') ||
               e.message?.includes('offline') ||
               e.code === 'network-request-failed' ||
               e.message?.includes('timeout') ||
               e.message?.includes('fetch');
    }

    // ========== OFFLINE QUEUE ==========

    _loadCloudQueue() {
        try {
            const saved = localStorage.getItem('murka_cloud_queue');
            if (saved) {
                this._cloudQueue = JSON.parse(saved);
                console.log(`☁️ Загружено ${this._cloudQueue.length} отложенных`);
            }
        } catch (e) { this._cloudQueue = []; }
    }

    _saveCloudQueue() {
        try { localStorage.setItem('murka_cloud_queue', JSON.stringify(this._cloudQueue)); }
        catch (e) { console.error('Failed to save queue:', e); }
    }

    _queueCloudSave(data) {
        const userId = this._getUserId();
        if (!userId) return;

        this._cloudQueue.push({ data, userId, timestamp: Date.now() });
        if (this._cloudQueue.length > 10) this._cloudQueue = this._cloudQueue.slice(-10);
        this._saveCloudQueue();

        const lastNotif = localStorage.getItem('murka_cloud_queue_notif');
        const now = Date.now();
        if (!lastNotif || now - parseInt(lastNotif) > 30000) {
            localStorage.setItem('murka_cloud_queue_notif', now.toString());
            eventBus.emit('notification:show', `📦 Данные сохранены локально. Синхронизируются позже.`);
        }
    }

    async _flushCloudQueue() {
        if (this._cloudQueue.length === 0) return;
        if (this._networkService && !this._networkService.isConnected()) return;

        const db = window.firebase?.database?.();
        if (!db) return;

        console.log(`☁️ Отправка ${this._cloudQueue.length} отложенных...`);
        eventBus.emit('notification:show', `☁️ Синхронизация (${this._cloudQueue.length})...`);

        const successful = [];
        for (let i = 0; i < this._cloudQueue.length; i++) {
            const item = this._cloudQueue[i];
            try {
                await db.ref(`users/${item.userId}/game`).set(item.data);
                successful.push(i);
            } catch (e) {
                console.warn(`Не удалось отправить ${i + 1}:`, e.message);
            }
        }

        for (let i = successful.length - 1; i >= 0; i--) {
            this._cloudQueue.splice(successful[i], 1);
        }
        this._saveCloudQueue();

        if (this._cloudQueue.length === 0) {
            eventBus.emit('notification:show', '☁️ Все данные синхронизированы!');
        } else {
            eventBus.emit('notification:show', `☁️ Синхронизировано ${successful.length}. Осталось: ${this._cloudQueue.length}`);
        }
    }

    // ========== ЗАГРУЗКА ИЗ ОБЛАКА ==========

    async loadFromCloud(userId) {
        if (!userId || this._isCloudLoading) return;
        this._isCloudLoading = true;

        try {
            const db = window.firebase?.database?.();
            if (!db) { this._isCloudLoaded = true; return; }

            const snapshot = await db.ref(`users/${userId}/game`).once('value');

            if (snapshot.exists()) {
                const cloudData = snapshot.val();
                const applied = this._mergeCloudData(cloudData);

                if (applied) {
                    console.log('☁️ Облачные данные загружены');

                    const now = new Date();
                    const gameDate = new Date(now);
                    const resetTime = new Date(now);
                    resetTime.setHours(7, 30, 0, 0);
                    if (now < resetTime) gameDate.setDate(gameDate.getDate() - 1);
                    const today = gameDate.toDateString();
                    const lastDate = this.store.get('lastDate');

                    if (lastDate !== today) {
                        console.log(`📅 Смена дня (облако): ${lastDate} → ${today}`);

                        const REQUIRED = ['make_bed', 'tidy_clothes', 'pack_backpack', 'feed_cat', 'brush_teeth_evening', 'do_homework'];
                        const statuses = JSON.parse(JSON.stringify(this.store.get('taskStatuses') || {}));
                        const dayOfWeek = now.getDay();
                        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                        let allRequiredDone = true;
                        for (const id of REQUIRED) {
                            if (isWeekend && (id === 'pack_backpack' || id === 'do_homework')) continue;
                            const st = statuses[`daily_${id}`];
                            const status = typeof st === 'string' ? st : st?.status;
                            if (status !== 'rewarded') { allRequiredDone = false; break; }
                        }

                        for (const key in statuses) {
                            if (key.startsWith('daily_') || key.startsWith('weekly_') || key.startsWith('monthly_')) {
                                statuses[key] = 'pending';
                            }
                        }
                        this.store.set('taskStatuses', statuses);
                        this.store.set('lastDate', today);
                        this.store.set('dailyChestCollected', false);
                        this.store.set('requiredProgress', 0);

                        if (allRequiredDone) {
                            const newStreak = (this.store.get('streak') || 0) + 1;
                            this.store.set('streak', newStreak);
                            this.store.set('consecutiveMissedDays', 0);
                            console.log(`✅ Серия: ${newStreak} дней`);
                        } else {
                            const missed = (this.store.get('consecutiveMissedDays') || 0) + 1;
                            this.store.set('consecutiveMissedDays', missed);
                            if (missed >= 3) {
                                this.store.set('catIsDead', true);
                                eventBus.emit('pet:death');
                            } else {
                                eventBus.emit('death:warning', { daysLeft: 3 - missed, streak: this.store.get('streak') || 0 });
                            }
                        }

                        this._lastCloudSaveTime = 0;
                        setTimeout(() => this._saveToCloud(), 100);
                        eventBus.emit('tasks:render');
                    }

                    // ✅ Не трогаем _timestamp — он пришёл из облака
                    this._saveLocal();

                    eventBus.emit('notification:show', '☁️ Прогресс синхронизирован с облаком');
                } else {
                    console.log('☁️ Локальные новее. Отправляем в облако.');
                    this._lastCloudSaveTime = 0;
                    setTimeout(() => this._saveToCloud(), 200);
                }
            } else {
                console.log('☁️ В облаке нет данных, сохраняем локальные');
                await this._saveToCloud();
            }

            this._isCloudLoaded = true;

            if (this._pendingCloudSave) {
                this._pendingCloudSave = false;
                this._saveToCloud();
            }

            setTimeout(() => this._flushCloudQueue(), 1000);

        } catch (e) {
            console.error('Cloud load error:', e);
            eventBus.emit('notification:show', '⚠️ Не удалось загрузить данные из облака.');
            this._isCloudLoaded = true;
        } finally {
            this._isCloudLoading = false;
        }
    }

    _mergeCloudData(cloudData) {
        const localState = this.store.getState();
        const localTimestamp = localState._timestamp || 0;

        // ✅ Защита от «будущего» времени в облаке
        const cloudTimestamp = Math.min(
            cloudData._timestamp || 0,
            Date.now() + 60000
        );

        if (localTimestamp > cloudTimestamp && localTimestamp > 0) {
            console.log('☁️ Локальные новее. Пропускаем облако.');
            eventBus.emit('notification:show', '☁️ Ваш локальный прогресс новее. Синхронизация отложена.');
            return false;
        }

        const updates = {};

        if (cloudData.игра) {
            updates.gems = cloudData.игра.алмазы ?? 100;
            updates.streak = cloudData.игра.серия_дней ?? 0;
            updates.currentLevel = cloudData.игра.текущий_уровень ?? 0;
            updates.petName = cloudData.игра.имя_питомца ?? "Мурка";
            updates.consecutiveMissedDays = cloudData.игра.пропущено_дней ?? 0;
            updates.catIsDead = cloudData.игра.мертва ?? false;
        }

        if (cloudData.статы) {
            updates.style = cloudData.статы.стиль ?? 0;
            updates.smart = cloudData.статы.ум ?? 0;
            updates.cozy = cloudData.статы.уют ?? 0;
            updates.beauty = cloudData.статы.красота ?? 0;
        }

        if (cloudData.питомец) {
            const pet = cloudData.питомец;
            const currentPet = localState.pet || {};
            updates.pet = {
                ...currentPet,
                hunger: pet.сытость ?? currentPet.hunger ?? 20,
                happiness: pet.счастье ?? currentPet.happiness ?? 50,
                energy: pet.энергия ?? currentPet.energy ?? 70,
                clean: pet.чистота ?? currentPet.clean ?? 80,
                sleepUntil: pet.спит_до ?? currentPet.sleepUntil ?? null,
                sickUntil: pet.болен_до ?? currentPet.sickUntil ?? null,
            };

            if (pet.счётчики) {
                const c = pet.счётчики;
                updates.pet.feedCount = c.кормление ?? currentPet.feedCount ?? 0;
                updates.pet.milkCount = c.молоко ?? currentPet.milkCount ?? 0;
                updates.pet.sleepCount = c.сон ?? currentPet.sleepCount ?? 0;
                updates.pet.petCount = c.гладить ?? currentPet.petCount ?? 0;

                if (c.игры) {
                    updates.pet.playYarnCount = c.игры.клубок ?? currentPet.playYarnCount ?? 0;
                    updates.pet.playBallCount = c.игры.мячик ?? currentPet.playBallCount ?? 0;
                    updates.pet.playLaserCount = c.игры.лазер ?? currentPet.playLaserCount ?? 0;
                    updates.pet.playCandyCount = c.игры.фантик ?? currentPet.playCandyCount ?? 0;
                }

                updates.pet.brushCount = c.расчёсывание ?? currentPet.brushCount ?? 0;
                updates.pet.batheCount = c.купание ?? currentPet.batheCount ?? 0;
                updates.pet.giftCount = c.подарок ?? currentPet.giftCount ?? 0;
                updates.pet.litterCount = c.лоток ?? currentPet.litterCount ?? 0;
            }
        }

        const taskStatuses = { ...localState.taskStatuses };

        // ✅ Универсальный мерж — всегда объект
        const mergeTasks = (cloudTasks, prefix) => {
            if (!cloudTasks) return;
            for (const [id, val] of Object.entries(cloudTasks)) {
                const key = `${prefix}${id}`;
                if (typeof val === 'string') {
                    taskStatuses[key] = { status: val, rewardReady: null };
                } else if (val && typeof val === 'object') {
                    taskStatuses[key] = {
                        status: val.status || 'pending',
                        rewardReady: val.rewardReady ?? null
                    };
                }
            }
        };

        mergeTasks(cloudData.задания, 'daily_');
        mergeTasks(cloudData.еженедельные_задания, 'weekly_');
        mergeTasks(cloudData.ежемесячные_задания, 'monthly_');
        updates.taskStatuses = taskStatuses;

        // ✅ dailyHistory — мерж по ключам (более полная история)
        if (cloudData.dailyHistory) {
            const localHistory = localState.dailyHistory || {};
            const cloudHistory = cloudData.dailyHistory || {};
            updates.dailyHistory = { ...localHistory, ...cloudHistory };
        }

        // ✅ lastFixedDate — максимум
        if (cloudData.lastFixedDate) {
            const localFixed = localState.lastFixedDate || "";
            const cloudFixed = cloudData.lastFixedDate || "";
            updates.lastFixedDate = cloudFixed > localFixed ? cloudFixed : localFixed;
        }

        if (cloudData.настройки) {
            updates.notificationsEnabled = cloudData.настройки.уведомления ?? false;
            updates.parentCode = cloudData.настройки.код_родителя ?? "1234";
            updates.parentModeActive = cloudData.настройки.режим_родителя ?? false;
        }

        if (cloudData.покупки) {
            updates.purchasedAccessories = cloudData.покупки.аксессуары ?? [];
            updates.purchasedFurniture = cloudData.покупки.мебель ?? [];
            updates.purchasedDecor = cloudData.покупки.декор ?? [];
            updates.purchasedSmart = cloudData.покупки.умные_вещи ?? [];
        }

        if (cloudData.активные_предметы) {
            updates.activeRight = cloudData.активные_предметы.справа ?? null;
            updates.activeLeft = cloudData.активные_предметы.слева ?? null;
            updates.activeTop = cloudData.активные_предметы.сверху ?? null;
            if (!updates.pet) updates.pet = { ...localState.pet };
            updates.pet.currentAccessory = cloudData.активные_предметы.аксессуар ?? null;
        }

        if (cloudData.достижения) updates.achievements = cloudData.достижения;
        if (cloudData.личность) updates.personality = cloudData.личность;
        if (cloudData.сундучок_получен !== undefined) updates.dailyChestCollected = cloudData.сундучок_получен;

        // ✅ Применяем timestamp из облака (с защитой от будущего), _hash НЕ применяем
        updates._timestamp = cloudTimestamp;

        this.store.batch(updates);
        return true;
    }

    _getUserId() {
        const auth = window.firebase?.auth?.();
        return auth?.currentUser?.uid || null;
    }

    _saveBackup() {
        const lastBackup = localStorage.getItem('murka_last_backup');
        const now = Date.now();
        if (!lastBackup || now - parseInt(lastBackup) > 24 * 60 * 60 * 1000) {
            const state = this.store.getState();
            localStorage.setItem('murka_backup', JSON.stringify(state));
            localStorage.setItem('murka_last_backup', now.toString());
            console.log('💾 Автобэкап создан');
        }
    }

    _cleanupOldData() {
        console.log('🧹 Очистка старых данных...');
        try {
            const history = this.store.get('history') || [];
            if (history.length > 30) {
                this.store.set('history', history.slice(0, 30));
            }

            if (this._cloudQueue && this._cloudQueue.length > 10) {
                this._cloudQueue = this._cloudQueue.slice(-10);
                this._saveCloudQueue();
            }

            if (this._cloudQueue && this._cloudQueue.length > 0) {
                const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
                this._cloudQueue = this._cloudQueue.filter(item => item.timestamp > weekAgo);
                this._saveCloudQueue();
            }

            const backupsKey = 'murka_backups';
            const backups = JSON.parse(localStorage.getItem(backupsKey) || '[]');
            if (backups.length > 3) {
                localStorage.setItem(backupsKey, JSON.stringify(backups.slice(0, 3)));
            }

            const keysToKeep = [
                'murka_game', 'murka_backup', 'murka_backups', 'murka_last_backup',
                'murka_cloud_queue', 'murka_cloud_queue_notif', 'murka_last_cleanup',
                'murka_theme', 'murka_locale', 'murka_kiosk_mode', 'murka_kiosk_exit_code',
                'murka_telemetry_consent', 'murka_tutorial_shown', 'murka_dev_mode'
            ];

            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && !keysToKeep.includes(key) && key.startsWith('murka_')) {
                    localStorage.removeItem(key);
                }
            }

            let totalSize = 0;
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                const value = localStorage.getItem(key);
                totalSize += (key?.length || 0) + (value?.length || 0);
            }

            const sizeKB = Math.round(totalSize / 1024);
            if (sizeKB > 4000) {
                eventBus.emit('notification:show', '⚠️ Хранилище переполнено. Создайте экспорт.');
            }
        } catch (e) { console.warn('Ошибка очистки:', e); }
    }

    // ========== ЭКСПОРТ/ИМПОРТ ==========

    exportGame() {
        const state = this.store.getState();
        const exportData = {
            version: '2.0.0',
            exportDate: new Date().toISOString(),
            data: state
        };
        const json = JSON.stringify(exportData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `murka_backup_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        eventBus.emit('notification:show', '📁 Игра экспортирована!');
        eventBus.emit('sound:play', 'click');
    }

    async importGame(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            const loadingMsg = document.createElement('div');
            loadingMsg.className = 'notification notification-info';
            loadingMsg.innerHTML = '📁 Импорт игры...';
            loadingMsg.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.8);color:white;padding:10px 20px;border-radius:40px;z-index:10000;';
            document.body.appendChild(loadingMsg);

            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (!data.data || typeof data.data !== 'object') {
                        loadingMsg.remove();
                        reject(new Error('Неверный формат файла'));
                        eventBus.emit('notification:show', '❌ Неверный формат');
                        return;
                    }
                    if (data.data.gems === undefined || !data.data.pet) {
                        loadingMsg.remove();
                        reject(new Error('Файл не содержит данных игры'));
                        eventBus.emit('notification:show', '❌ Нет данных игры');
                        return;
                    }
                    this.store.setState(data.data);
                    this._saveLocal(true);
                    loadingMsg.remove();
                    eventBus.emit('notification:show', '📁 Игра импортирована!');
                    eventBus.emit('sound:play', 'reward');
                    setTimeout(() => { eventBus.emit('game:reload'); location.reload(); }, 1500);
                    resolve();
                } catch (err) {
                    loadingMsg.remove();
                    reject(new Error('Ошибка парсинга'));
                    eventBus.emit('notification:show', '❌ Ошибка чтения файла');
                }
            };
            reader.onerror = () => {
                loadingMsg.remove();
                reject(new Error('Ошибка чтения'));
                eventBus.emit('notification:show', '❌ Ошибка чтения');
            };
            reader.readAsText(file);
        });
    }

    resetGame() {
        if (confirm('💀 ВНИМАНИЕ! Весь прогресс будет удалён! Вы уверены?')) {
            const initialState = createInitialState();
            const oldName = this.store.get('petName');
            initialState.petName = oldName;
            this.store.setState(initialState);
            this._saveLocal(true);
            this._cloudQueue = [];
            this._saveCloudQueue();
            eventBus.emit('notification:show', '🔄 Игра сброшена');
            eventBus.emit('sound:play', 'error');
            setTimeout(() => { eventBus.emit('game:reload'); location.reload(); }, 1000);
        }
    }
}

export default Storage;