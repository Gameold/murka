// ============================================
// js/07-pwa/PushManager.js
// PUSH-УВЕДОМЛЕНИЯ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let store = null;

export function initPushManager(storeInstance) {
    store = storeInstance;
    
    if (!('Notification' in window)) {
        console.log('Notifications not supported');
        return;
    }
    
    if (Notification.permission === 'granted') {
        subscribeToPush();
    }
    
    eventBus.on('notification:request', requestPermission);
}

async function requestPermission() {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
        subscribeToPush();
        eventBus.emit('notification:show', '🔔 Уведомления включены');
    }
}

async function subscribeToPush() {
    if (!('serviceWorker' in navigator)) return;
    
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array('YOUR_VAPID_PUBLIC_KEY')
    });
    
    console.log('Push subscription:', subscription);
    // Отправляем subscription на сервер
}

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export function sendHungerNotification(petName) {
    if (!store) return;
    if (!store.get('notificationsEnabled')) return;
    if (Notification.permission !== 'granted') return;
    
    new Notification(`🍗 ${petName} голодна!`, {
        body: 'Покорми питомицу, чтобы она не заболела!',
        icon: '/assets/images/ui/icons/chest.png',
        badge: '/assets/images/ui/icons/star.png',
        vibrate: [200, 100, 200]
    });
}