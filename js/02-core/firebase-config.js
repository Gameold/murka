// ============================================
// js/02-core/firebase-config.js
// FIREBASE КОНФИГУРАЦИЯ И ИНИЦИАЛИЗАЦИЯ
// ============================================

// Конфигурация Firebase (замени на свои ключи!)
const firebaseConfig = {
    apiKey: "AIzaSyDgKe407cVzwCxDdzDENuNut2EUg7-aoho",
    authDomain: "mur-2-540d1.firebaseapp.com",
    databaseURL: "https://mur-2-540d1-default-rtdb.firebaseio.com",
    projectId: "mur-2-540d1",
    storageBucket: "mur-2-540d1.firebasestorage.app",
    messagingSenderId: "973723906171",
    appId: "1:973723906171:web:12d6556d905f6a4b9732de",
};

// Инициализация Firebase
let app = null;
let auth = null;
let database = null;

try {
    if (typeof firebase !== 'undefined' && !firebase.apps.length) {
        app = firebase.initializeApp(firebaseConfig);
        auth = firebase.auth();
        database = firebase.database();
        console.log('🔥 Firebase инициализирован');
    } else if (typeof firebase !== 'undefined' && firebase.apps.length) {
        app = firebase.apps[0];
        auth = firebase.auth();
        database = firebase.database();
        console.log('🔥 Firebase уже инициализирован');
    } else {
        console.warn('⚠️ Firebase SDK не загружен! Проверь подключение в index.html');
    }
} catch (e) {
    console.error('❌ Ошибка инициализации Firebase:', e);
}

export { auth, database, firebaseConfig };