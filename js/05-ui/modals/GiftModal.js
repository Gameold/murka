// ============================================
// js/05-ui/modals/GiftModal.js
// ВЕРСИЯ 2.1
// + isSpinning сбрасывается при ошибке rollGacha
// + try/catch вокруг всего цикла
// + restoreCube() — безопасное восстановление
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let store = null;
let modalService = null;
let isSpinning = false;

const ALL_EMOJIS = ['🎲', '🎁', '🐟', '⚽', '🎀', '👑', '🏠', '💎', '🌟', '🍗', '😊', '🥛', '✋', '🧶', '🔴', '🍬', '🪮', '🛁', '🚽', '💊', '😴', '👓', '🧣', '🛏️', '☁️', '🌵', '🌻', '🧸', '📚', '🖼️'];

export function initGiftModal(storeInstance, modalServiceInstance) {
    store = storeInstance;
    modalService = modalServiceInstance;
    createModal();
    attachEvents();
}

function createModal() {
    if (document.getElementById('giftModal')) return;

    const modal = document.createElement('div');
    modal.id = 'giftModal';
    modal.className = 'gift-modal';

    modal.innerHTML = `
        <div class="gift-content" style="background: white; border-radius: 48px; padding: 24px; max-width: 340px; width: 90%; text-align: center; border: 2px solid #ffd700;">
            <div style="display: flex; justify-content: flex-end;">
                <button id="giftCloseBtn" style="background: #f0e0ea; border: none; width: 32px; height: 32px; border-radius: 40px; font-size: 20px; cursor: pointer; color: #b87492;">✕</button>
            </div>
            <h3 style="color: #e890b0; margin-bottom: 8px;">🎲 ГАЧА МУРКИ 🎲</h3>
            <p style="font-size: 12px; color: #b87492; margin-bottom: 16px;">Крути кубик и получай призы!</p>

            <div id="gachaSpinsInfo" style="background: #fff5e8; border-radius: 20px; padding: 8px; margin-bottom: 16px; font-size: 13px; font-weight: 600; color: #8b5a2e;">
                🎲 Круток: <span id="gachaSpinsCount">0</span> | 💎 Алмазов: <span id="gachaGemsCount">0</span>
                <br><span style="font-size: 11px; color: #b87492;">До крутки: <span id="requiredProgressInfo">0</span>/2 обязательных</span>
            </div>

            <div id="gachaCube" class="gacha-cube">
                <div class="gacha-cube-face">🎲</div>
            </div>

            <div id="gachaResult" style="min-height: 60px; margin: 16px 0;"></div>

            <button id="gachaBuyBtn" style="background: linear-gradient(135deg, #e890b0, #d47a9e); color: white; border: none; padding: 12px; border-radius: 40px; font-weight: 700; cursor: pointer; width: 100%; margin-bottom: 8px;">
                💎 Купить крутку за 50💎
            </button>
            <button id="gachaCloseBtn" style="background: #f0e0ea; color: #b87492; border: none; padding: 10px 20px; border-radius: 40px; cursor: pointer; width: 100%;">Закрыть</button>
        </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => {
        if (isSpinning) return;
        modal.classList.remove('active');
        modal.style.display = '';
    };

    document.getElementById('giftCloseBtn')?.addEventListener('click', closeModal);
    document.getElementById('gachaCloseBtn')?.addEventListener('click', closeModal);
    document.getElementById('gachaCube')?.addEventListener('click', spinGacha);
    document.getElementById('gachaBuyBtn')?.addEventListener('click', buySpin);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
}

function attachEvents() {
    eventBus.on('gift:select', () => {
        isSpinning = false;
        updateGachaInfo();
        const modal = document.getElementById('giftModal');
        if (modal) {
            modal.style.display = 'flex';
            modal.classList.add('active');
        }
    });

    eventBus.on('gacha:update', () => updateGachaInfo());
}

function updateGachaInfo() {
    const spins = store.get('gachaSpins') || 0;
    const gems = store.get('gems') || 0;
    const requiredProgress = store.get('requiredProgress') || 0;

    const spinsEl = document.getElementById('gachaSpinsCount');
    const gemsEl = document.getElementById('gachaGemsCount');
    const requiredEl = document.getElementById('requiredProgressInfo');
    const cube = document.getElementById('gachaCube');

    if (spinsEl) spinsEl.textContent = spins;
    if (gemsEl) gemsEl.textContent = gems;
    if (requiredEl) requiredEl.textContent = requiredProgress;

    if (cube && !isSpinning) {
        if (spins > 0) cube.classList.add('active');
        else cube.classList.remove('active');
    }
}

function buySpin() {
    const success = modalService.buySpin();
    if (success) updateGachaInfo();
}

function showToast(message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.85);
        color: #ffaa66;
        padding: 12px 20px;
        border-radius: 40px;
        font-size: 12px;
        z-index: 100000;
        display: flex;
        gap: 12px;
        align-items: center;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    `;
    toast.innerHTML = `<span>🎲</span><span>${message}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function restoreCube(cube) {
    if (!cube) return;
    cube.classList.remove('slot-mode', 'rarity-common', 'rarity-rare', 'rarity-legendary');
    cube.innerHTML = `<div class="gacha-cube-face">🎲</div>`;
}

async function spinGacha() {
    if (isSpinning) return;

    const spins = store.get('gachaSpins') || 0;
    if (spins <= 0) {
        showToast('Нет круток! Выполни 2 обязательных задания или купи за 50💎');
        return;
    }

    // ✅ try/catch вокруг rollGacha
    let result;
    try {
        result = modalService.rollGacha();
    } catch (e) {
        console.error('rollGacha error:', e);
        showToast('❌ Ошибка гачи. Попробуй ещё раз.');
        isSpinning = false;
        updateGachaInfo();
        return;
    }

    if (!result) {
        updateGachaInfo();
        return;
    }

    isSpinning = true;
    updateGachaInfo();
    eventBus.emit('sound:play', 'spin');

    const cube = document.getElementById('gachaCube');
    const resultEl = document.getElementById('gachaResult');
    if (resultEl) resultEl.innerHTML = '';

    try {
        const REEL_COUNT = 15;
        const reelItems = [];
        for (let i = 0; i < REEL_COUNT - 1; i++) {
            reelItems.push(ALL_EMOJIS[Math.floor(Math.random() * ALL_EMOJIS.length)]);
        }
        reelItems.push(result.prize.icon);

        const reelHtml = reelItems.map(e => `<div class="slot-item">${e}</div>`).join('');

        if (cube) {
            cube.innerHTML = `<div class="slot-reel" id="slotReel">${reelHtml}</div>`;
            cube.classList.add('slot-mode');
        }

        const reel = document.getElementById('slotReel');
        const itemHeight = 120;
        const totalDistance = (REEL_COUNT - 1) * itemHeight;

        if (!reel) {
            restoreCube(cube);
            isSpinning = false;
            updateGachaInfo();
            return;
        }

        reel.style.setProperty('--slot-distance', `-${totalDistance}px`);
        reel.classList.add('slot-spinning');

        let animationDone = false;

        const onAnimationEnd = () => {
            if (animationDone) return;
            animationDone = true;
            reel.removeEventListener('animationend', onAnimationEnd);
            finishSpin(result, cube, resultEl);
        };

        reel.addEventListener('animationend', onAnimationEnd);

        setTimeout(() => {
            if (!animationDone) {
                animationDone = true;
                reel.removeEventListener('animationend', onAnimationEnd);
                finishSpin(result, cube, resultEl);
            }
        }, 3000);
    } catch (e) {
        console.error('Spin animation error:', e);
        restoreCube(cube);
        if (resultEl) resultEl.innerHTML = '';
        isSpinning = false;
        updateGachaInfo();
    }
}

function finishSpin(result, cube, resultEl) {
    try {
        if (cube) {
            cube.classList.remove('slot-mode');
            cube.classList.remove('rarity-common', 'rarity-rare', 'rarity-legendary');
            cube.classList.add(`rarity-${result.rarity}`);
            cube.innerHTML = `<div class="gacha-cube-face">${result.prize.icon}</div>`;
        }
        eventBus.emit('sound:play', result.rarity === 'legendary' ? 'win_legendary' : 'win');

        const rarityColors = { common: '#b87492', rare: '#4fc3f7', legendary: '#ffd700' };
        const rarityNames = { common: 'Обычный', rare: 'Редкий', legendary: '✨ ЛЕГЕНДАРНЫЙ ✨' };

        const displayName = result.prize.type === 'item'
            ? modalService.getItemName(result.prize.itemId, result.prize.name)
            : result.prize.name;

        if (resultEl) {
            resultEl.innerHTML = `
                <div style="color: ${rarityColors[result.rarity]}; font-weight: 800; font-size: 14px; margin-bottom: 4px;">
                    ${rarityNames[result.rarity]}
                </div>
                <div style="font-weight: 700; font-size: 16px; color: #4a2a3b;">
                    ${displayName}
                </div>
            `;
        }

        updateGachaInfo();

        setTimeout(() => {
            if (resultEl) resultEl.innerHTML = '';
            if (cube) {
                cube.innerHTML = `<div class="gacha-cube-face">🎲</div>`;
                cube.classList.remove('rarity-common', 'rarity-rare', 'rarity-legendary');
            }
            isSpinning = false;
            updateGachaInfo();
        }, 1500);
    } catch (e) {
        console.error('finishSpin error:', e);
        restoreCube(cube);
        if (resultEl) resultEl.innerHTML = '';
        isSpinning = false;
        updateGachaInfo();
    }
}