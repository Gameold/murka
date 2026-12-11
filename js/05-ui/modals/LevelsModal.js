// ============================================
// js/05-ui/modals/LevelsModal.js
// МОДАЛЬНЫЕ ОКНА УРОВНЕЙ
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { LEVELS } from '../../00-config/levels.js';

let store = null;

export function initLevelsModal(storeInstance) {
    store = storeInstance;
    createModal();
    createDetailModal();
    createInstructionModal();
    attachEvents();
}

function createModal() {
    if (document.getElementById('levelsModal')) return;
    
    const modal = document.createElement('div');
    modal.id = 'levelsModal';
    modal.className = 'levels-modal';
    modal.innerHTML = `
        <div class="levels-content">
            <div class="levels-close" id="levelsCloseBtn">✕</div>
            <div class="levels-title">⭐ УРОВНИ МУРКИ ⭐</div>
            <div class="levels-list" id="levelsList"></div>
            <div class="levels-footer">💡 Уровень растёт с каждым днём заботы о питомице</div>
        </div>
    `;
    document.body.appendChild(modal);
}

function createDetailModal() {
    if (document.getElementById('levelDetailModal')) return;
    
    const modal = document.createElement('div');
    modal.id = 'levelDetailModal';
    modal.className = 'level-detail-modal';
    modal.innerHTML = `
        <div class="level-detail-content">
            <div class="level-detail-close" id="levelDetailCloseBtn">✕</div>
            <div class="level-detail-icon" id="levelDetailIcon">🐱</div>
            <div class="level-detail-name" id="levelDetailName">Котёнок</div>
            <div class="level-detail-days" id="levelDetailDays">Старт</div>
            <div class="level-detail-section">
                <div class="level-detail-section-title">🎁 Бонус уровня</div>
                <div class="level-detail-bonus" id="levelDetailBonus">−30% к расходу статов</div>
            </div>
            <div class="level-detail-section">
                <div class="level-detail-section-title">🎮 Доступные игры</div>
                <div class="level-detail-games" id="levelDetailGames"></div>
            </div>
            <div class="level-detail-status" id="levelDetailStatus"></div>
            <div class="level-detail-next" id="levelDetailNext"></div>
        </div>
    `;
    document.body.appendChild(modal);
}

function createInstructionModal() {
    if (document.getElementById('levelInstructionModal')) return;
    
    const modal = document.createElement('div');
    modal.id = 'levelInstructionModal';
    modal.className = 'instruction-modal';
    modal.innerHTML = `
        <div class="instruction-content">
            <div class="instruction-close" id="instructionCloseBtn">✕</div>
            <div class="instruction-title">📖 КАК ПОВЫСИТЬ УРОВЕНЬ МУРКИ</div>
            <div class="instruction-section">
                <div class="instruction-section-title">⭐ Что такое уровень?</div>
                <div class="instruction-text">Уровень показывает, насколько выросла Мурка. Чем выше уровень, тем больше игр доступно и лучше бонусы!</div>
            </div>
            <div class="instruction-section">
                <div class="instruction-section-title">✨ Как повысить уровень?</div>
                <div class="instruction-text">Нужно каждый день выполнять <strong>6 обязательных заданий</strong> (с иконкой 🔒).</div>
            </div>
            <div class="instruction-section">
                <div class="instruction-section-title">📊 Таблица уровней</div>
                <div class="instruction-table">
                    <div class="table-row"><span>0–2 дня</span><span>🍼 Котёнок</span></div>
                    <div class="table-row"><span>3–6 дней</span><span>😊 Подрос</span></div>
                    <div class="table-row"><span>7–13 дней</span><span>🐱 Красавчик</span></div>
                    <div class="table-row"><span>14–20 дней</span><span>👑 Королевский</span></div>
                    <div class="table-row"><span>21+ дней</span><span>🌟 Легендарный</span></div>
                </div>
            </div>
            <button class="instruction-ok-btn" id="instructionOkBtn">Понятно! ❤️</button>
        </div>
    `;
    document.body.appendChild(modal);
}

function attachEvents() {
    eventBus.on('modal:open', (modalName) => {
        if (modalName === 'levels') {
            renderLevelsList();
            const modal = document.getElementById('levelsModal');
            if (modal) modal.classList.add('active');
        }
    });
    
    const closeBtn = document.getElementById('levelsCloseBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            document.getElementById('levelsModal')?.classList.remove('active');
        });
    }
    
    const detailCloseBtn = document.getElementById('levelDetailCloseBtn');
    if (detailCloseBtn) {
        detailCloseBtn.addEventListener('click', () => {
            document.getElementById('levelDetailModal')?.classList.remove('active');
        });
    }
    
    const instructionCloseBtn = document.getElementById('instructionCloseBtn');
    const instructionOkBtn = document.getElementById('instructionOkBtn');
    if (instructionCloseBtn) {
        instructionCloseBtn.addEventListener('click', () => {
            document.getElementById('levelInstructionModal')?.classList.remove('active');
        });
    }
    if (instructionOkBtn) {
        instructionOkBtn.addEventListener('click', () => {
            document.getElementById('levelInstructionModal')?.classList.remove('active');
        });
    }
    
    // Закрытие по клику на фон
    document.querySelectorAll('.levels-modal, .level-detail-modal, .instruction-modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });
    });
}

function renderLevelsList() {
    const container = document.getElementById('levelsList');
    if (!container) return;
    
    const streak = store.get('streak') || 0;
    const currentLevelIndex = getLevelIndex(streak);
    
    container.innerHTML = `
        <div class="levels-header-with-help">
            <div class="levels-help-btn" id="levelsHelpBtn">❓ Как повысить уровень?</div>
        </div>
    `;
    
    LEVELS.forEach((level, index) => {
        const isCurrent = index === currentLevelIndex;
        const isUnlocked = streak >= level.minDays;
        const daysToUnlock = isUnlocked ? 0 : level.minDays - streak;
        const bonusText = getBonusDescription(level.bonusMultiplier);
        const gamesList = getLevelGamesList(index).join(', ');
        
        const card = document.createElement('div');
        card.className = `level-card ${isCurrent ? 'current' : ''}`;
        card.style.cursor = 'pointer';
        card.dataset.levelIndex = index;
        
        card.innerHTML = `
            <div class="level-header">
                <div class="level-icon">${level.emojiBig || level.emoji}</div>
                <div class="level-name">${level.name}</div>
                <div class="level-days">${level.minDays === 0 ? 'Старт' : `${level.minDays} дн.`}</div>
            </div>
            <div class="level-bonus"><span>🎁 Бонус:</span><span>${bonusText}</span></div>
            <div class="level-games"><span>🎮 Игры:</span><span class="games-icons">${gamesList || '🧶 Клубок'}</span></div>
            ${!isUnlocked ? `<div class="current-badge" style="background:#e0d0dc; color:#a57388;">🔒 Откроется через ${daysToUnlock} ${getDaysWord(daysToUnlock)}</div>` : ''}
            ${isCurrent ? '<div class="current-badge">⭐ ТЕКУЩИЙ ⭐</div>' : ''}
        `;
        
        card.addEventListener('click', () => {
            openLevelDetail(index);
        });
        
        container.appendChild(card);
    });
    
    const helpBtn = document.getElementById('levelsHelpBtn');
    if (helpBtn) {
        helpBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            document.getElementById('levelInstructionModal')?.classList.add('active');
        });
    }
}

function openLevelDetail(levelIndex) {
    const level = LEVELS[levelIndex];
    const streak = store.get('streak') || 0;
    const isCurrent = levelIndex === getLevelIndex(streak);
    const isUnlocked = streak >= level.minDays;
    
    const iconEl = document.getElementById('levelDetailIcon');
    const nameEl = document.getElementById('levelDetailName');
    const daysEl = document.getElementById('levelDetailDays');
    const bonusEl = document.getElementById('levelDetailBonus');
    const gamesEl = document.getElementById('levelDetailGames');
    const statusEl = document.getElementById('levelDetailStatus');
    const nextEl = document.getElementById('levelDetailNext');
    
    if (iconEl) iconEl.innerHTML = level.emojiBig || level.emoji;
    if (nameEl) nameEl.innerHTML = level.name;
    if (daysEl) daysEl.innerHTML = level.minDays === 0 ? 'Старт' : `${level.minDays} день`;
    if (bonusEl) bonusEl.innerHTML = getBonusDescription(level.bonusMultiplier);
    
    if (gamesEl) {
        const gamesList = getLevelGamesList(levelIndex);
        gamesEl.innerHTML = gamesList.map(game => `<div class="level-detail-game">${game}</div>`).join('');
    }
    
    if (statusEl) {
        if (isCurrent) {
            statusEl.innerHTML = '⭐ ТЕКУЩИЙ УРОВЕНЬ ⭐';
            statusEl.className = 'level-detail-status current';
        } else if (isUnlocked) {
            statusEl.innerHTML = '✅ УРОВЕНЬ ПРОЙДЕН ✅';
            statusEl.className = 'level-detail-status unlocked';
        } else {
            const daysToUnlock = level.minDays - streak;
            statusEl.innerHTML = `🔒 Откроется через ${daysToUnlock} ${getDaysWord(daysToUnlock)}`;
            statusEl.className = 'level-detail-status locked';
        }
    }
    
    if (nextEl) {
        const nextLevel = LEVELS[levelIndex + 1];
        if (nextLevel && !isCurrent) {
            nextEl.innerHTML = `✨ Следующий уровень: ${nextLevel.name} (${nextLevel.minDays} дней) ✨`;
        } else if (isCurrent && nextLevel) {
            const daysToNext = nextLevel.minDays - streak;
            if (daysToNext > 0) {
                nextEl.innerHTML = `📈 До ${nextLevel.name}: ${daysToNext} ${getDaysWord(daysToNext)}`;
            } else {
                nextEl.innerHTML = `🌟 Ты достигла максимального уровня! 🌟`;
            }
        } else {
            nextEl.innerHTML = `👑 Ты покорила все уровни! 👑`;
        }
    }
    
    const modal = document.getElementById('levelDetailModal');
    if (modal) modal.classList.add('active');
}

function getLevelIndex(days) {
    if (days >= 21) return 4;
    if (days >= 14) return 3;
    if (days >= 7) return 2;
    if (days >= 3) return 1;
    return 0;
}

function getDaysWord(days) {
    if (days >= 11 && days <= 19) return 'дней';
    const lastDigit = days % 10;
    if (lastDigit === 1) return 'день';
    if (lastDigit >= 2 && lastDigit <= 4) return 'дня';
    return 'дней';
}

function getBonusDescription(multiplier) {
    if (multiplier === 0.7) return '−30% к расходу статов';
    if (multiplier === 0.85) return '−15% к расходу статов';
    if (multiplier === 1.0) return 'Стандартный режим';
    if (multiplier === 1.2) return '+20% к эффективности действий';
    if (multiplier === 1.5) return '+50% к эффективности действий';
    return 'Стандартный режим';
}

function getLevelGamesList(levelIndex) {
    const level = LEVELS[levelIndex];
    const gameNames = { yarn: '🧶 Клубок', ball: '⚽ Мячик', laser: '🔴 Лазер', candy: '🍬 Фантик' };
    return level.unlockGames.map(game => gameNames[game] || game);
}