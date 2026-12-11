// ============================================
// js/05-ui/Auth.js
// ВЕРСИЯ 2.3
// + убрана обрезка имени в JS (CSS делает ellipsis)
// + меню профиля (⚙️) с пунктами
// + eventBus.on('auth:showLogin')
// + не грузим облако при первом входе (main.js ждёт)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let store = null;
let storage = null;
let authInitialized = false;

export function initAuth(storeInstance, storageInstance) {
    if (authInitialized) {
        console.log('🔐 Auth уже инициализирован — пропускаем');
        return;
    }
    authInitialized = true;

    store = storeInstance;
    storage = storageInstance;

    if (!isFirebaseAvailable()) {
        console.warn('⚠️ Firebase не доступен, авторизация отключена');
        updateProfileUIForOffline();
        return;
    }

    updateProfileUI();
    attachProfileMenuEvents();
    attachEvents();

    eventBus.on('game:ready', () => {
        console.log('🎮 game:ready → обновляем профиль');
        updateProfileUI();
    });

    if (store) {
        store.subscribe('playerTitle', () => updateProfileTitle());
    }

    const auth = firebase.auth();

    let initialAuthResolved = false;

    const unsubscribeInitial = auth.onAuthStateChanged((user) => {
        if (initialAuthResolved) return;
        initialAuthResolved = true;
        unsubscribeInitial();

        console.log('🔐 initialAuthResolved:', user ? user.email : 'гость');

        if (user) {
            console.log(`🔐 Авторизован: ${user.email}`);
            // ✅ НЕ грузим облако здесь — main.js уже ждёт loadFromCloud (await)
        } else {
            console.log('🔐 Гость — показываем модалку входа');
            showLoginModal();
        }
    });

    // ✅ Основной слушатель (для входа/выхода после инициализации)
    auth.onAuthStateChanged((user) => {
        console.log('🔐 onAuthStateChanged:', user ? user.email : 'гость');
        updateProfileUI();

        if (user && storage && storage.loadFromCloud && window.__gameReady) {
            storage.loadFromCloud(user.uid).catch(e => {
                console.warn('Ошибка загрузки из облака:', e);
            });
        }

        eventBus.emit('auth:changed', user);
    });

    // ✅ Обработчик «Повторить вход»
    eventBus.on('auth:showLogin', () => {
        if (isAuthAvailable() && !firebase.auth().currentUser) {
            showLoginModal();
        }
    });
}

function isFirebaseAvailable() {
    return typeof window !== 'undefined'
        && window.firebase
        && window.firebase.auth
        && window.firebase.database;
}

function isAuthAvailable() {
    return isFirebaseAvailable() && firebase.auth;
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
    const profileTitle = document.getElementById('profileTitle');
    const profileAvatar = document.getElementById('profileAvatar');

    const pmName = document.getElementById('profileMenuName');
    const pmEmail = document.getElementById('profileMenuEmail');
    const pmAvatar = document.getElementById('profileMenuAvatar');
    const pmLogoutBtn = document.getElementById('pmLogoutBtn');
    const pmLoginBtn = document.getElementById('pmLoginBtn');

    if (!profileName) return;

    if (user) {
        const email = user.email;
        const name = user.displayName || (email ? email.split('@')[0] : 'Пользователь');

        // ✅ НЕ обрезаем в JS — CSS делает ellipsis
        profileName.innerText = name;
        if (profileAvatar) profileAvatar.innerHTML = '🐱';

        updateProfileTitle();

        if (pmName) pmName.innerText = name;
        if (pmEmail) pmEmail.innerText = email || 'Пользователь';
        if (pmAvatar) pmAvatar.innerHTML = '🐱';
        if (pmLogoutBtn) pmLogoutBtn.style.display = 'flex';
        if (pmLoginBtn) pmLoginBtn.style.display = 'none';
    } else {
        profileName.innerText = 'Гость';
        if (profileAvatar) profileAvatar.innerHTML = '👤';
        if (profileTitle) profileTitle.textContent = '';

        if (pmName) pmName.innerText = 'Гость';
        if (pmEmail) pmEmail.innerText = 'Не авторизован';
        if (pmAvatar) pmAvatar.innerHTML = '👤';
        if (pmLogoutBtn) pmLogoutBtn.style.display = 'none';
        if (pmLoginBtn) pmLoginBtn.style.display = 'flex';
    }
}

function updateProfileTitle() {
    const el = document.getElementById('profileTitle');
    if (!el) return;
    const title = store?.get('playerTitle');
    el.textContent = title ? `🎖️ ${title}` : '';
}

function updateProfileUIForOffline() {
    const profileName = document.getElementById('profileName');
    const profileAvatar = document.getElementById('profileAvatar');

    if (profileName) profileName.innerText = 'Гость';
    if (profileAvatar) profileAvatar.innerHTML = '📡';

    const pmName = document.getElementById('profileMenuName');
    const pmEmail = document.getElementById('profileMenuEmail');
    const pmAvatar = document.getElementById('profileMenuAvatar');
    if (pmName) pmName.innerText = 'Гость';
    if (pmEmail) pmEmail.innerText = '📡 Офлайн';
    if (pmAvatar) pmAvatar.innerHTML = '📡';
}

// ========== МЕНЮ ПРОФИЛЯ ==========

function attachProfileMenuEvents() {
    const menuBtn = document.getElementById('profileMenuBtn');
    const menu = document.getElementById('profileMenu');

    if (!menuBtn || !menu) {
        console.warn('⚠️ profileMenuBtn или profileMenu не найдены');
        return;
    }

    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = menu.style.display !== 'none';
        menu.style.display = isOpen ? 'none' : 'block';
    });

    document.addEventListener('click', (e) => {
        if (!menu.contains(e.target) && e.target !== menuBtn && !menuBtn.contains(e.target)) {
            menu.style.display = 'none';
        }
    });

    document.getElementById('pmTitlesBtn')?.addEventListener('click', () => {
        menu.style.display = 'none';
        eventBus.emit('profile:openTitles');
    });

    document.getElementById('pmThemesBtn')?.addEventListener('click', () => {
        menu.style.display = 'none';
        eventBus.emit('profile:openThemes');
    });

    document.getElementById('pmSettingsBtn')?.addEventListener('click', () => {
        menu.style.display = 'none';
        eventBus.emit('profile:openSettings');
    });

    document.getElementById('pmBackupBtn')?.addEventListener('click', () => {
        menu.style.display = 'none';
        eventBus.emit('profile:openBackup');
    });

    document.getElementById('pmLogoutBtn')?.addEventListener('click', () => {
        menu.style.display = 'none';
        logout();
    });

    document.getElementById('pmLoginBtn')?.addEventListener('click', () => {
        menu.style.display = 'none';
        showLoginModal();
    });
}

// ========== ПРИКРЕПЛЕНИЕ ОБРАБОТЧИКОВ ==========

function attachEvents() {
    const profileBlock = document.getElementById('profileBlock');
    if (profileBlock) {
        profileBlock.addEventListener('click', (e) => {
            const menuBtn = document.getElementById('profileMenuBtn');
            if (e.target === menuBtn || menuBtn?.contains(e.target)) return;

            const menu = document.getElementById('profileMenu');
            if (menu) {
                const isOpen = menu.style.display !== 'none';
                menu.style.display = isOpen ? 'none' : 'block';
            }
        });
    }
}

// ========== ПОКАЗ МОДАЛЬНОГО ОКНА ВХОДА ==========

function showLoginModal() {
    console.log('🔐 showLoginModal ВЫЗВАН');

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
    const oldModal = document.getElementById('loginModal');
    if (oldModal) oldModal.remove();

    const modal = document.createElement('div');
    modal.id = 'loginModal';
    modal.className = 'login-modal';
    modal.innerHTML = `
        <div class="login-content">
            <div class="login-icon">🐱</div>
            <h2>🐱 Мур-планер</h2>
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

    modal.onclick = (e) => {
        if (e.target === modal) {
            // REQUIRE_AUTH = true — не закрываем
        }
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
            z-index: 300000;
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

// ========== ФУНКЦИИ АВТОРИЗАЦИИ ==========

async function loginWithGoogle() {
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Авторизация недоступна. Проверьте подключение.');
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
            errorMessage += 'Браузер заблокировал окно. Разрешите всплывающие окна.';
        } else if (error.code === 'auth/network-request-failed') {
            errorMessage += 'Нет подключения к интернету.';
        } else {
            errorMessage += error.message;
        }

        eventBus.emit('notification:show', errorMessage);
    }
}

async function loginWithEmail(email, password) {
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Авторизация недоступна. Проверьте подключение.');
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
    if (!isAuthAvailable()) {
        eventBus.emit('notification:show', '❌ Регистрация недоступна. Проверьте подключение.');
        return;
    }

    const auth = firebase.auth();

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
            errorMessage += 'Слишком слабый пароль. Минимум 6 символов.';
        } else if (error.code === 'auth/network-request-failed') {
            errorMessage += 'Нет подключения к интернету.';
        } else {
            errorMessage += error.message;
        }

        eventBus.emit('notification:show', errorMessage);
    }
}

async function logout() {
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