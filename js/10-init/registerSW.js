// ============================================
// js/10-init/registerSW.js
// РЕГИСТРАЦИЯ SERVICE WORKER С УВЕДОМЛЕНИЯМИ ОБ ОБНОВЛЕНИИ
// ============================================

let swRegistration = null;
let waitingWorker = null;
let isUpdateAvailable = false;

export function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
        console.log('⚠️ Service Worker не поддерживается');
        return;
    }
    
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                swRegistration = registration;
                console.log('✅ Service Worker зарегистрирован:', registration.scope);
                
                // Проверяем обновления при загрузке
                checkForUpdates();
                
                // Проверяем обновления каждые 6 часов
                setInterval(checkForUpdates, 6 * 60 * 60 * 1000);
                
                // Обработчик новых версий
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    console.log('🔄 Найдено обновление Service Worker');
                    
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // Новая версия установлена, но ещё не активна
                            waitingWorker = newWorker;
                            isUpdateAvailable = true;
                            showUpdateNotification();
                        }
                    });
                });
            })
            .catch(error => {
                console.error('❌ Ошибка регистрации Service Worker:', error);
            });
        
        // Обработка сообщений от SW
        navigator.serviceWorker.addEventListener('message', (event) => {
            const data = event.data;
            
            switch (data?.type) {
                case 'SW_ACTIVATED':
                    console.log(`📱 Service Worker активирован (версия ${data.version})`);
                    break;
                case 'VERSION_INFO':
                    console.log(`📱 Текущая версия SW: ${data.version}`);
                    break;
                case 'CACHE_CLEARED':
                    console.log('🧹 Кэш очищен');
                    break;
            }
        });
    });
}

function checkForUpdates() {
    if (swRegistration) {
        swRegistration.update();
    }
}

function showUpdateNotification() {
    // Проверяем, не показывали ли уже
    const lastNotif = localStorage.getItem('sw_update_notified');
    const now = Date.now();
    
    if (lastNotif && now - parseInt(lastNotif) < 60 * 60 * 1000) {
        return; // Не чаще раза в час
    }
    
    localStorage.setItem('sw_update_notified', now.toString());
    
    // Создаём уведомление
    const notification = document.createElement('div');
    notification.className = 'sw-update-notification';
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #e890b0, #d47a9e);
        color: white;
        padding: 14px 24px;
        border-radius: 60px;
        z-index: 100000;
        display: flex;
        gap: 16px;
        align-items: center;
        box-shadow: 0 4px 20px rgba(0,0,0,0.2);
        animation: slideUp 0.3s ease;
    `;
    
    notification.innerHTML = `
        <span style="font-size: 24px;">🔄</span>
        <span>Доступна новая версия игры!</span>
        <button id="swUpdateBtn" style="
            background: white;
            color: #e890b0;
            border: none;
            padding: 8px 20px;
            border-radius: 40px;
            font-weight: bold;
            cursor: pointer;
        ">Обновить</button>
        <button id="swLaterBtn" style="
            background: transparent;
            color: white;
            border: 1px solid white;
            padding: 8px 16px;
            border-radius: 40px;
            cursor: pointer;
        ">Позже</button>
    `;
    
    document.body.appendChild(notification);
    
    const updateBtn = document.getElementById('swUpdateBtn');
    const laterBtn = document.getElementById('swLaterBtn');
    
    updateBtn?.addEventListener('click', () => {
        // Сообщаем SW об обновлении
        if (waitingWorker) {
            waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        }
        
        // Перезагружаем страницу
        setTimeout(() => {
            window.location.reload();
        }, 100);
        
        notification.remove();
    });
    
    laterBtn?.addEventListener('click', () => {
        notification.remove();
    });
    
    // Автоматическое исчезновение через 30 секунд
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 30000);
}

// Функция для ручной проверки обновлений
export async function forceUpdateCheck() {
    if (!swRegistration) return false;
    
    await swRegistration.update();
    return true;
}

// Получить текущую версию SW
export async function getCurrentSWVersion() {
    if (!swRegistration) return null;
    
    return new Promise((resolve) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = (event) => {
            resolve(event.data.version);
        };
        
        swRegistration.active?.postMessage({ type: 'GET_VERSION' }, [channel.port2]);
        
        setTimeout(() => resolve(null), 1000);
    });
}