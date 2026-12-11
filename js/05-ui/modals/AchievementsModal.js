// ============================================
// js/05-ui/modals/AchievementsModal.js
// ВЕРСИЯ 3.1 — INLINE-ВКЛАДКА (без модалки)
// + рендер прямо в #achievementsInline
// + 4 фильтра: Все / В процессе / Выполненные / Секретные
// + компактные карточки 2 колонки
// + детали по клику (модалка)
// + секретные с интригой
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let store = null;
let achievementService = null;
let currentFilter = 'all';
let listenersAttached = false;

const RARITY_LABEL = {
    common: 'Обычное',
    rare: 'Редкое',
    epic: 'Эпическое',
    legendary: 'Легендарное',
    mythic: 'Мифическое'
};

const RARITY_COLOR = {
    common: '#b87492',
    rare: '#4fc3f7',
    epic: '#ab47bc',
    legendary: '#ffd700',
    mythic: '#ff4081'
};

export function initAchievementsModal(storeInstance, achievementServiceInstance) {
    store = storeInstance;
    achievementService = achievementServiceInstance;
    createInline();
    attachEvents();
}

function createInline() {
    const container = document.getElementById('achievementsInline');
    if (!container) {
        console.warn('⚠️ #achievementsInline не найден в DOM');
        return;
    }

    container.innerHTML = `
        <div class="ach-progress-wrap" style="margin-bottom: 14px;">
            <div class="ach-progress-bar" style="height: 10px; background: rgba(232,144,176,0.2); border-radius: 10px; overflow: hidden;">
                <div class="ach-progress-fill" id="achProgressFill" style="height: 100%; background: linear-gradient(90deg, #ffd700, #ffaa00, #ff6b6b); background-size: 200% 100%; animation: achShine 3s linear infinite; border-radius: 10px; width: 0%; transition: width 0.5s ease;"></div>
            </div>
            <div class="ach-progress-label" id="achProgressLabel" style="text-align: center; font-size: 12px; font-weight: 700; color: var(--color-primary-dark, #d47a9e); margin-top: 6px;">0 / 0</div>
        </div>

        <div class="ach-filters" style="display: flex; gap: 6px; justify-content: center; margin-bottom: 14px; flex-wrap: wrap;">
            <button class="ach-filter-btn active" data-filter="all">Все</button>
            <button class="ach-filter-btn" data-filter="progress">В процессе</button>
            <button class="ach-filter-btn" data-filter="done">Выполненные</button>
            <button class="ach-filter-btn" data-filter="secret">🔮 Секретные</button>
        </div>

        <button class="ach-claim-all" id="achClaimAll" style="display: none; width: 100%; background: linear-gradient(135deg, #58cc71, #3aa856); color: white; border: none; padding: 12px; border-radius: 40px; font-weight: 700; font-size: 14px; cursor: pointer; margin-bottom: 14px; box-shadow: 0 4px 14px rgba(88,204,113,0.4);">🎁 Забрать всё</button>

        <div class="ach-grid" id="achGrid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;"></div>
    `;

    // Стили
    if (!document.getElementById('achStyles')) {
        const style = document.createElement('style');
        style.id = 'achStyles';
        style.textContent = `
            @keyframes achShine {
                0% { background-position: 0% 0; }
                100% { background-position: 200% 0; }
            }
            @keyframes achPulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.05); }
            }
            .ach-filter-btn {
                background: var(--bg-card);
                border: 1px solid var(--border-color);
                padding: 7px 14px;
                border-radius: 30px;
                font-size: 12px;
                font-weight: 600;
                color: var(--text-primary);
                cursor: pointer;
                transition: all 0.2s;
            }
            .ach-filter-btn:active { transform: scale(0.96); }
            .ach-filter-btn.active {
                background: var(--color-primary, #e890b0) !important;
                color: white !important;
                border-color: var(--color-primary, #e890b0) !important;
                box-shadow: 0 3px 10px rgba(232,144,176,0.35);
            }
            .ach-card {
                background: var(--bg-card);
                border-radius: 16px;
                padding: 10px;
                display: flex;
                flex-direction: column;
                gap: 4px;
                border: 2px solid var(--border-color);
                cursor: pointer;
                transition: all 0.2s;
                position: relative;
                min-height: 90px;
            }
            .ach-card:active { transform: scale(0.97); }
            .ach-card.locked { opacity: 0.75; }
            .ach-card.locked .ach-icon { filter: grayscale(0.7); }
            .ach-card.unlocked { border-color: var(--color-success, #58cc71); }
            .ach-card.ready { border-color: var(--color-success, #58cc71); animation: achPulse 1.5s ease infinite; }
            .ach-card.claimed { opacity: 0.7; border-color: var(--color-secondary, #8bc34a); }
            .ach-card.secret { border-style: dashed; border-color: #ab47bc; }
            .ach-card.rarity-common { border-left: 4px solid #b87492; }
            .ach-card.rarity-rare { border-left: 4px solid #4fc3f7; }
            .ach-card.rarity-epic { border-left: 4px solid #ab47bc; }
            .ach-card.rarity-legendary { border-left: 4px solid #ffd700; }
            .ach-card.rarity-mythic { border-left: 4px solid #ff4081; }
            .ach-top { display: flex; justify-content: space-between; align-items: center; width: 100%; }
            .ach-icon { font-size: 24px; line-height: 1; }
            .ach-rarity { font-size: 8px; font-weight: 700; padding: 2px 6px; border-radius: 10px; text-transform: uppercase; }
            .ach-name { font-size: 12px; font-weight: 700; color: var(--text-primary); line-height: 1.2; }
            .ach-desc { font-size: 9px; color: var(--text-secondary); line-height: 1.2; }
            .ach-progress-mini { width: 100%; height: 4px; background: rgba(0,0,0,0.1); border-radius: 4px; overflow: hidden; margin-top: 2px; }
            .ach-progress-fill-mini { height: 100%; background: linear-gradient(90deg, var(--color-primary, #e890b0), var(--color-accent, #ffd700)); border-radius: 4px; transition: width 0.4s ease; }
            .ach-progress-text { font-size: 9px; font-weight: 600; color: var(--text-secondary); text-align: right; }
            .ach-reward { font-size: 10px; font-weight: 700; color: var(--color-primary); }
            .ach-claim-btn { background: var(--color-success, #58cc71); color: white; border: none; padding: 5px 10px; border-radius: 20px; font-size: 10px; font-weight: 700; cursor: pointer; margin-top: 4px; width: 100%; }
            .ach-claim-btn:active { transform: scale(0.95); }
            .ach-claimed { font-size: 9px; font-weight: 600; color: #3aa856; background: rgba(88,204,113,0.15); padding: 3px 8px; border-radius: 10px; text-align: center; }
            .ach-secret-label { font-size: 9px; font-weight: 600; color: #ab47bc; background: rgba(171,71,188,0.15); padding: 3px 8px; border-radius: 10px; text-align: center; }
            .ach-empty { grid-column: span 2; text-align: center; padding: 30px 10px; color: var(--text-secondary); font-size: 13px; }

            @media (max-width: 420px) {
                .ach-grid { grid-template-columns: 1fr; }
                .ach-card { flex-direction: row; align-items: center; gap: 8px; min-height: auto; }
                .ach-top { flex-direction: column; gap: 2px; flex-shrink: 0; }
                .ach-card > div:not(.ach-top) { flex: 1; text-align: left; }
            }
        `;
        document.head.appendChild(style);
    }

    container.querySelectorAll('.ach-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('.ach-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderAchievements();
        });
    });

    document.getElementById('achClaimAll')?.addEventListener('click', claimAllRewards);

    renderAchievements();
}

function attachEvents() {
    if (listenersAttached) return;
    listenersAttached = true;

    eventBus.on('tab:switch', (tabId) => {
        if (tabId === 'achievements') {
            renderAchievements();
        }
    });

    eventBus.on('achievement:unlock', () => {
        const container = document.getElementById('achievementsInline');
        if (container && container.offsetParent !== null) {
            renderAchievements();
        }
    });
}

function renderAchievements() {
    if (!achievementService) return;

    const unlocked = achievementService.getUnlockedAchievements();
    const locked = achievementService.getLockedAchievements();
    const secrets = achievementService.getSecretAchievements();
    const progress = achievementService.getProgress();

    const fill = document.getElementById('achProgressFill');
    const label = document.getElementById('achProgressLabel');
    if (fill) fill.style.width = `${progress.percent}%`;
    if (label) label.textContent = `${progress.unlocked} / ${progress.total} (${progress.percent}%)`;

    const claimAllBtn = document.getElementById('achClaimAll');
    const unclaimed = unlocked.filter(a => !a.claimed).length;
    if (claimAllBtn) {
        claimAllBtn.style.display = unclaimed > 0 ? 'block' : 'none';
        claimAllBtn.textContent = `🎁 Забрать всё (${unclaimed})`;
    }

    const grid = document.getElementById('achGrid');
    if (!grid) return;
    grid.innerHTML = '';

    let items = [];
    if (currentFilter === 'all') items = [...unlocked, ...locked, ...secrets];
    else if (currentFilter === 'progress') items = unlocked.filter(a => !a.claimed);
    else if (currentFilter === 'done') items = unlocked.filter(a => a.claimed);
    else if (currentFilter === 'secret') items = secrets;

    if (items.length === 0) {
        grid.innerHTML = `<div class="ach-empty">${
            currentFilter === 'progress' ? 'Нет активных достижений' :
            currentFilter === 'done' ? 'Пока нет выполненных' :
            currentFilter === 'secret' ? 'Секретные ещё не открыты' :
            'Нет достижений'
        }</div>`;
        return;
    }

    items.forEach(ach => {
        if (ach.hidden && !ach.unlocked) {
            grid.appendChild(createSecretCard(ach));
        } else {
            const isUnlocked = unlocked.some(u => u.id === ach.id);
            grid.appendChild(createCard(ach, isUnlocked));
        }
    });
}

function createCard(ach, isUnlocked) {
    const card = document.createElement('div');
    const isClaimed = isUnlocked && ach.claimed;
    const isReady = isUnlocked && !ach.claimed;
    card.className = `ach-card ${isUnlocked ? 'unlocked' : 'locked'} ${isReady ? 'ready' : ''} ${isClaimed ? 'claimed' : ''} rarity-${ach.rarity || 'common'}`;

    const prog = achievementService.getProgressForAchievement(ach.id);
    const progressHtml = (prog && !isClaimed)
        ? `<div class="ach-progress-mini"><div class="ach-progress-fill-mini" style="width:${Math.min(100, (prog.current / prog.max) * 100)}%"></div></div>
           <div class="ach-progress-text">${prog.current} / ${prog.max}</div>`
        : '';

    const rewardHtml = ach.reward?.gems
        ? `<div class="ach-reward">+${ach.reward.gems}💎${ach.reward.title ? ' 🎖️' : ''}</div>`
        : '';

    let statusHtml = '';
    if (isReady) {
        statusHtml = `<button class="ach-claim-btn" data-id="${ach.id}">Забрать</button>`;
    } else if (isClaimed) {
        statusHtml = `<div class="ach-claimed">✅ Получено</div>`;
    }

    card.innerHTML = `
        <div class="ach-top">
            <div class="ach-icon">${isUnlocked ? ach.icon : '🔒'}</div>
            <div class="ach-rarity" style="color: ${RARITY_COLOR[ach.rarity]}; background: ${RARITY_COLOR[ach.rarity]}20;">${RARITY_LABEL[ach.rarity] || 'Обычное'}</div>
        </div>
        <div class="ach-name">${ach.name}</div>
        <div class="ach-desc">${ach.description}</div>
        ${progressHtml}
        ${rewardHtml}
        ${statusHtml}
    `;

    if (isReady) {
        card.querySelector('.ach-claim-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            achievementService.claimReward(ach.id);
            renderAchievements();
        });
    }

    card.addEventListener('click', (e) => {
        if (e.target.closest('.ach-claim-btn')) return;
        showAchievementDetail(ach, isUnlocked, isClaimed);
    });

    return card;
}

function createSecretCard(ach) {
    const card = document.createElement('div');
    card.className = 'ach-card secret locked';

    card.innerHTML = `
        <div class="ach-top">
            <div class="ach-icon">❓</div>
            <div class="ach-rarity" style="color: #ab47bc; background: rgba(171,71,188,0.15);">Секрет</div>
        </div>
        <div class="ach-name">${ach.name}</div>
        <div class="ach-desc">${ach.secretDescription || '❓ Секрет...'}</div>
        <div class="ach-secret-label">🔮 Секретное</div>
    `;

    card.addEventListener('click', () => {
        showAchievementDetail(ach, false, false);
    });

    return card;
}

function showAchievementDetail(ach, isUnlocked, isClaimed) {
    const oldDetail = document.getElementById('achDetailModal');
    if (oldDetail) oldDetail.remove();

    const prog = achievementService.getProgressForAchievement(ach.id);
    const isSecretLocked = ach.hidden && !isUnlocked;

    const modal = document.createElement('div');
    modal.id = 'achDetailModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.85);
        z-index: 30000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;

    const progressHtml = prog
        ? `<div style="margin: 12px 0;">
             <div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 4px;">Прогресс: ${prog.current} / ${prog.max}</div>
             <div style="width: 100%; height: 8px; background: rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden;">
                 <div style="height: 100%; width: ${Math.min(100, (prog.current / prog.max) * 100)}%; background: linear-gradient(90deg, var(--color-primary, #e890b0), var(--color-accent, #ffd700)); border-radius: 8px;"></div>
             </div>
           </div>`
        : '';

    const rewardHtml = ach.reward
        ? `<div style="background: rgba(232,144,176,0.15); border-radius: 16px; padding: 10px; margin: 12px 0; text-align: center;">
             <div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 4px;">Награда</div>
             <div style="font-size: 16px; font-weight: 800; color: var(--color-primary);">
                 ${ach.reward.gems ? `+${ach.reward.gems}💎` : ''}
                 ${ach.reward.title ? `<br><span style="font-size: 13px;">🎖️ Титул: ${ach.reward.title}</span>` : ''}
             </div>
           </div>`
        : '';

    let actionHtml = '';
    if (isUnlocked && !isClaimed) {
        actionHtml = `<button id="achDetailClaim" style="width: 100%; background: var(--color-success, #58cc71); color: white; border: none; padding: 12px; border-radius: 40px; font-weight: 700; cursor: pointer; margin-top: 8px;">🎁 Забрать награду</button>`;
    } else if (isClaimed) {
        actionHtml = `<div style="text-align: center; color: #3aa856; font-weight: 700; margin-top: 8px;">✅ Получено</div>`;
    } else if (isSecretLocked) {
        actionHtml = `<div style="text-align: center; color: #ab47bc; font-weight: 600; margin-top: 8px; font-size: 12px;">🔮 Секретное достижение</div>`;
    }

    modal.innerHTML = `
        <div style="background: var(--bg-card); border-radius: 32px; padding: 20px; max-width: 340px; width: 90%; max-height: 85vh; overflow-y: auto; border: 2px solid ${RARITY_COLOR[ach.rarity] || 'var(--border-color)'};">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                <div style="font-size: 48px;">${isSecretLocked ? '❓' : ach.icon}</div>
                <button id="achDetailClose" style="background: var(--bg-card); border: 1px solid var(--border-color); width: 32px; height: 32px; border-radius: 40px; font-size: 18px; cursor: pointer; color: var(--text-secondary);">✕</button>
            </div>
            <h3 style="color: var(--text-primary); font-size: 18px; margin-bottom: 4px;">${ach.name}</h3>
            <div style="display: inline-block; font-size: 10px; font-weight: 700; padding: 3px 10px; border-radius: 20px; color: ${RARITY_COLOR[ach.rarity]}; background: ${RARITY_COLOR[ach.rarity]}20; margin-bottom: 12px;">${RARITY_LABEL[ach.rarity] || 'Обычное'}</div>
            <div style="font-size: 13px; color: var(--text-secondary); line-height: 1.5;">${isSecretLocked ? (ach.secretDescription || '❓ Секрет...') : ach.description}</div>
            ${isSecretLocked ? '' : progressHtml}
            ${isSecretLocked ? '' : rewardHtml}
            ${actionHtml}
        </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('#achDetailClose').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    if (isUnlocked && !isClaimed) {
        modal.querySelector('#achDetailClaim')?.addEventListener('click', () => {
            achievementService.claimReward(ach.id);
            modal.remove();
            renderAchievements();
        });
    }
}

function claimAllRewards() {
    const unlocked = achievementService.getUnlockedAchievements();
    const unclaimed = unlocked.filter(a => !a.claimed);
    if (unclaimed.length === 0) return;

    let totalGems = 0;
    unclaimed.forEach(a => {
        const gemsBefore = store.get('gems') || 0;
        achievementService.claimReward(a.id);
        const gemsAfter = store.get('gems') || 0;
        totalGems += (gemsAfter - gemsBefore);
    });

    eventBus.emit('notification:show', `🎁 Получено наград: ${unclaimed.length} (+${totalGems}💎)`);
    renderAchievements();
}