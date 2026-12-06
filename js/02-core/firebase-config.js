// ============================================
// js/02-core/firebase-config.js
// FIREBASE КОНФИГУРАЦИЯ И ИНИЦИАЛИЗАЦИЯ
// ============================================

// Конфигурация Firebase (замени на свои ключи!)
const firebaseConfig = {
    apiKey: "AIzaSyDcglHN5Z4gAVLhw89QHzPg2tOowNrp8po",
    authDomain: "murpaner.firebaseapp.com",
    databaseURL: "https://murpaner-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "murpaner",
    storageBucket: "murpaner.firebasestorage.app",
    messagingSenderId: "1068464058937",
    appId: "1:1068464058937:web:1ee38e6074c95ab7be53e8",
    measurementId: "G-0SV6QYZJHM"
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