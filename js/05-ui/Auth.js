// ============================================
// js/05-ui/Auth.js
// АВТОРИЗАЦИЯ (Google, Email) - ИСПРАВЛЕННАЯ ВЕРСИЯ
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let store = null;
let storage = null;

export function initAuth(storeInstance, storageInstance) {
    store = storeInstance;
    storage = storageInstance;
    
    if (!isFirebaseAvailable()) {
        console.warn('⚠️ Firebase не доступен, авторизация отключена');
        updateProfileUIForOffline();
        return;
    }
    
    updateProfileUI();
    attachEvents();
    
    // ✅ Ждём восстановления сессии (onAuthStateChanged)
    const auth = firebase.auth();
    let authResolved = false;
    
    auth.onAuthStateChanged((user) => {
        authResolved = true;
        updateProfileUI();
        
        if (user && storage && storage.loadFromCloud) {
            storage.loadFromCloud(user.uid).catch(e => {
                console.warn('Ошибка загрузки из облака:', e);
            });
        }
        
        // ✅ Показать модалку только если ТОЧНО не авторизован
        if (!user) {
            setTimeout(() => {
                if (!auth.currentUser) {
                    showLoginModal();
                }
            }, 500);
        }
        
        eventBus.emit('auth:changed', user);
    });
    
    // ✅ Fallback: если через 5 сек auth не ответил — показать модалку
    setTimeout(() => {
        if (!authResolved && !auth.currentUser) {
            showLoginModal();
        }
    }, 5000);
}

// ========== ПРОВЕРКА НАЛИЧИЯ FIREBASE ==========

function isFirebaseAvailable() {
    return typeof window !== 'undefined' 
        && window.firebase 
        && window.firebase.auth 
        && window.firebase.database;
}

function isAuthAvailable() {
    return isFirebaseAvailable() && firebase.auth;
}

// ========== ПОДПИСКА НА ИЗМЕНЕНИЯ АВТОРИЗАЦИИ ==========

function subscribeToAuth() {
    if (!isAuthAvailable()) {
        console.log('⚠️ Firebase Auth не доступен');
        return;
    }
    
    const auth = window.firebase.auth();  // ← window.firebase
    
    auth.onAuthStateChanged(async (user) => {
        updateProfileUI();
        
        if (user && storage && storage.loadFromCloud) {
            try {
                await storage.loadFromCloud(user.uid);
            } catch (e) {
                console.warn('Ошибка загрузки из облака:', e);
                eventBus.emit('notification:show', '⚠️ Не удалось загрузить сохранение из облака');
            }
        }
        
        eventBus.emit('auth:changed', user);
    });
}

// ========== ОБНОВЛЕНИЕ UI ПРОФИЛЯ ==========

function updateProfileUI() {
    if (!isAuthAvailable()) {
        updateProfileUIForOffline();
        return;
    }
    
    const auth = firebase.auth();
    const user = auth?.currentUser;
    
    const profileName = document.getElementById('profileName');
    const profileStatus = document.getElementById('profileStatus');
    const profileAvatar = document.getElementById('profileAvatar');
    const profileLogoutBtn = document.getElementById('profileLogoutBtn');
    
    if (!profileName) return;
    
    if (user) {
        const email = user.email;
        const name = user.displayName || (email ? email.split('@')[0] : 'Пользователь');
        profileName.innerText = name.length > 12 ? name.substring(0, 10) + '..' : name;
        profileStatus.innerText = 'В сети';
        profileStatus.style.color = '#8bc34a';
        profileAvatar.innerHTML = '🐱';
        if (profileLogoutBtn) profileLogoutBtn.style.display = 'block';
    } else {
        profileName.innerText = 'Гость';
        profileStatus.innerText = '🔓 Войти';
        profileStatus.style.color = '#b68199';
        profileAvatar.innerHTML = '👤';
        if (profileLogoutBtn) profileLogoutBtn.style.display = 'none';
    }
}

function updateProfileUIForOffline() {
    const profileName = document.getElementById('profileName');
    const profileStatus = document.getElementById('profileStatus');
    const profileAvatar = document.getElementById('profileAvatar');
    const profileLogoutBtn = document.getElementById('profileLogoutBtn');
    
    if (profileName) profileName.innerText = 'Гость';
    if (profileStatus) {
        profileStatus.innerText = '📡 Офлайн';
        profileStatus.style.color = '#ffaa44';
    }
    if (profileAvatar) profileAvatar.innerHTML = '📡';
    if (profileLogoutBtn) profileLogoutBtn.style.display = 'none';
}

// ========== ПРИКРЕПЛЕНИЕ ОБРАБОТЧИКОВ ==========

function attachEvents() {
    const profileBlock = document.getElementById('profileBlock');
    if (profileBlock) {
        profileBlock.addEventListener('click', (e) => {
            const logoutBtn = document.getElementById('profileLogoutBtn');
            if (e.target === logoutBtn || logoutBtn?.contains(e.target)) {
                logout();
            } else {
                showLoginModal();
            }
        });
    }
}

function showLoginModalOffline() {
    let modal = document.getElementById('loginModal');
    if (!modal) {
        createLoginModal();
        modal = document.getElementById('loginModal');
    }
    modal.classList.add('active');
    
    const googleBtn = document.getElementById('googleLoginBtn');
    const loginBtn = document.getElementById('doLoginBtn');
    const registerBtn = document.getElementById('doRegisterBtn');
    
    if (googleBtn) {
        googleBtn.disabled = true;
        googleBtn.style.opacity = '0.5';
        googleBtn.textContent = '⚠️ Нет подключения к Firebase';
    }
    if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.style.opacity = '0.5';
    }
    if (registerBtn) {
        registerBtn.disabled = true;
        registerBtn.style.opacity = '0.5';
    }
}

// ========== ПОКАЗ МОДАЛЬНОГО ОКНА ВХОДА ==========

function showLoginModal() {
    // ✅ Проверяем Firebase
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Авторизация недоступна. Проверьте подключение к интернету.');
        return;
    }
    
    const auth = firebase.auth();
    if (auth?.currentUser) {
        console.log('✅ Пользователь уже авторизован');
        eventBus.emit('notification:show', '✅ Вы уже авторизованы');
        return;
    }
    
    let modal = document.getElementById('loginModal');
    if (!modal) {
        createLoginModal();
        modal = document.getElementById('loginModal');
    }
    modal.classList.add('active');
}

// ========== СОЗДАНИЕ МОДАЛЬНОГО ОКНА ==========

function createLoginModal() {
    // Удаляем старую модалку, если есть
    const oldModal = document.getElementById('loginModal');
    if (oldModal) oldModal.remove();
    
    const modal = document.createElement('div');
    modal.id = 'loginModal';
    modal.className = 'login-modal';
    modal.innerHTML = `
        <div class="login-content">
            <div class="login-close" id="loginCloseBtn">✕</div>
            <div class="login-icon">🐱</div>
            <h2>Мурка</h2>
            <p>Войдите, чтобы сохранить прогресс</p>
            <button id="googleLoginBtn" class="login-btn google-btn">🅶 Войти через Google</button>
            <div class="login-divider">или</div>
            <input type="email" id="loginEmail" class="login-input" placeholder="Email">
            <input type="password" id="loginPassword" class="login-input" placeholder="Пароль">
            <div class="login-buttons">
                <button id="doLoginBtn" class="login-btn small">Войти</button>
                <button id="doRegisterBtn" class="login-btn small register">Регистрация</button>
            </div>
            <div class="login-note">💡 Данные хранятся в облаке<br>Вы можете войти с любого устройства</div>
        </div>
    `;
    document.body.appendChild(modal);
    
    addLoginStyles();
    
    const googleBtn = document.getElementById('googleLoginBtn');
    const loginBtn = document.getElementById('doLoginBtn');
    const registerBtn = document.getElementById('doRegisterBtn');
    const closeBtn = document.getElementById('loginCloseBtn');
    
    if (googleBtn) googleBtn.onclick = loginWithGoogle;
    if (loginBtn) loginBtn.onclick = () => {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        if (email && password) loginWithEmail(email, password);
        else eventBus.emit('notification:show', 'Введите email и пароль');
    };
    if (registerBtn) registerBtn.onclick = () => {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        if (email && password) registerWithEmail(email, password);
        else eventBus.emit('notification:show', 'Введите email и пароль');
    };
    if (closeBtn) closeBtn.onclick = () => modal.classList.remove('active');
    
    modal.onclick = (e) => {
        if (e.target === modal) modal.classList.remove('active');
    };
}

function addLoginStyles() {
    if (document.getElementById('loginModalStyles')) return;
    
    const style = document.createElement('style');
    style.id = 'loginModalStyles';
    style.textContent = `
        .login-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.85);
            z-index: 20000;
            display: none;
            align-items: center;
            justify-content: center;
        }
        .login-modal.active { display: flex; }
        .login-content {
            background: linear-gradient(145deg, #fff5f0, #ffe8f0);
            border-radius: 48px;
            padding: 24px;
            max-width: 320px;
            width: 85%;
            text-align: center;
            position: relative;
            border: 2px solid #ffd700;
        }
        .login-close {
            position: absolute;
            top: 12px;
            right: 16px;
            font-size: 24px;
            cursor: pointer;
            color: #b87492;
        }
        .login-icon { font-size: 60px; margin-bottom: 8px; }
        .login-content h2 { color: #e890b0; margin-bottom: 4px; }
        .login-content p { color: #b87492; font-size: 12px; margin-bottom: 20px; }
        .login-btn {
            width: 100%;
            padding: 12px;
            border-radius: 40px;
            border: none;
            font-weight: 600;
            cursor: pointer;
            margin: 8px 0;
            font-size: 14px;
        }
        .google-btn { background: #4285f4; color: white; }
        .login-input {
            width: 100%;
            padding: 10px;
            margin: 8px 0;
            border: 2px solid #f0d8e4;
            border-radius: 30px;
            text-align: center;
        }
        .login-buttons { display: flex; gap: 8px; margin-top: 8px; }
        .login-btn.small { flex: 1; padding: 10px; background: #e890b0; color: white; }
        .login-btn.small.register { background: #8bc34a; }
        .login-divider { margin: 12px 0; color: #c284a3; font-size: 12px; }
        .login-note { margin-top: 16px; font-size: 10px; color: #a57388; background: rgba(255,255,255,0.5); padding: 8px; border-radius: 20px; }
    `;
    document.head.appendChild(style);
}

// ========== ФУНКЦИИ АВТОРИЗАЦИИ С ЗАЩИТОЙ ==========

async function loginWithGoogle() {
    // ✅ Проверяем Firebase
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Авторизация недоступна. Проверьте подключение к интернету.');
        return;
    }
    
    const auth = firebase.auth();
    const provider = new firebase.auth.GoogleAuthProvider();
    
    try {
        const result = await auth.signInWithPopup(provider);
        const userName = result.user.displayName || result.user.email;
        eventBus.emit('notification:show', `✅ Добро пожаловать, ${userName}!`);
        closeLoginModal();
        setTimeout(() => location.reload(), 500);
    } catch (error) {
        console.error('Google login error:', error);
        let errorMessage = '❌ Ошибка входа: ';
        
        if (error.code === 'auth/popup-blocked') {
            errorMessage += 'Браузер заблокировал всплывающее окно. Разрешите всплывающие окна для этого сайта.';
        } else if (error.code === 'auth/network-request-failed') {
            errorMessage += 'Нет подключения к интернету.';
        } else {
            errorMessage += error.message;
        }
        
        eventBus.emit('notification:show', errorMessage);
    }
}

async function loginWithEmail(email, password) {
    // ✅ Проверяем Firebase
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Авторизация недоступна. Проверьте подключение к интернету.');
        return;
    }
    
    const auth = firebase.auth();
    
    try {
        const result = await auth.signInWithEmailAndPassword(email, password);
        eventBus.emit('notification:show', `✅ Добро пожаловать, ${result.user.email}!`);
        closeLoginModal();
        setTimeout(() => location.reload(), 500);
    } catch (error) {
        console.error('Email login error:', error);
        let errorMessage = '❌ Ошибка входа: ';
        
        if (error.code === 'auth/user-not-found') {
            errorMessage += 'Пользователь не найден. Зарегистрируйтесь.';
        } else if (error.code === 'auth/wrong-password') {
            errorMessage += 'Неверный пароль.';
        } else if (error.code === 'auth/invalid-email') {
            errorMessage += 'Неверный формат email.';
        } else if (error.code === 'auth/network-request-failed') {
            errorMessage += 'Нет подключения к интернету.';
        } else {
            errorMessage += error.message;
        }
        
        eventBus.emit('notification:show', errorMessage);
    }
}

async function registerWithEmail(email, password) {
    // ✅ Проверяем Firebase
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Регистрация недоступна. Проверьте подключение к интернету.');
        return;
    }
    
    const auth = firebase.auth();
    
    // Простая валидация пароля
    if (password.length < 6) {
        eventBus.emit('notification:show', '❌ Пароль должен быть не менее 6 символов');
        return;
    }
    
    try {
        const result = await auth.createUserWithEmailAndPassword(email, password);
        eventBus.emit('notification:show', `✅ Регистрация успешна! Добро пожаловать, ${result.user.email}!`);
        closeLoginModal();
        setTimeout(() => location.reload(), 500);
    } catch (error) {
        console.error('Registration error:', error);
        let errorMessage = '❌ Ошибка регистрации: ';
        
        if (error.code === 'auth/email-already-in-use') {
            errorMessage += 'Этот email уже зарегистрирован.';
        } else if (error.code === 'auth/invalid-email') {
            errorMessage += 'Неверный формат email.';
        } else if (error.code === 'auth/weak-password') {
            errorMessage += 'Слишком слабый пароль. Используйте минимум 6 символов.';
        } else if (error.code === 'auth/network-request-failed') {
            errorMessage += 'Нет подключения к интернету.';
        } else {
            errorMessage += error.message;
        }
        
        eventBus.emit('notification:show', errorMessage);
    }
}

async function logout() {
    // ✅ Проверяем Firebase
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Авторизация недоступна');
        return;
    }
    
    const auth = firebase.auth();
    
    if (!auth.currentUser) {
        eventBus.emit('notification:show', '👋 Вы не авторизованы');
        return;
    }
    
    if (confirm("Выйти из аккаунта? Данные останутся на устройстве.")) {
        try {
            await auth.signOut();
            eventBus.emit('notification:show', "👋 Вы вышли из аккаунта");
            setTimeout(() => location.reload(), 500);
        } catch (error) {
            console.error('Logout error:', error);
            eventBus.emit('notification:show', '❌ Ошибка выхода');
        }
    }
}

function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) modal.classList.remove('active');
}