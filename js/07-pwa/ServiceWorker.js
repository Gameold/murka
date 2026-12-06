// ============================================
// js/07-pwa/ServiceWorker.js
// РЕГИСТРАЦИЯ SERVICE WORKER
// ============================================

export function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
        console.log('Service Worker not supported');
        return;
    }
    
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registered successfully');
                
                // Проверка обновлений
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            showUpdateNotification();
                        }
                    });
                });
            })
            .catch(error => {
                console.log('ServiceWorker registration failed:', error);
            });
    });
}

function showUpdateNotification() {
    const shouldUpdate = confirm('📱 Доступна новая версия! Обновить?');
    if (shouldUpdate) {
        window.location.reload();
    }
}

export async function checkForUpdates() {
    if (!('serviceWorker' in navigator)) return false;
    
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return false;
    
    await registration.update();
    return true;
}