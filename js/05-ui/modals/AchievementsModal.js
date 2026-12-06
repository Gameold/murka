// ============================================
// js/05-ui/modals/AchievementsModal.js
// МОДАЛЬНОЕ ОКНО ДОСТИЖЕНИЙ (СЕТКА, ФИЛЬТРЫ, ПРОГРЕСС)
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let store = null;
let achievementService = null;
let currentFilter = 'all'; // all | unlocked | locked

export function initAchievementsModal(storeInstance, achievementServiceInstance) {
    store = storeInstance;
    achievementService = achievementServiceInstance;
    
    createModal();
    attachEvents();
}

function createModal() {
    if (document.getElementById('achievementsModal')) return;
    
    const modal = document.createElement('div');
    modal.id = 'achievementsModal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content achievements-content">
            <div class="modal-header">
                <span class="modal-title">🏆 ДОСТИЖЕНИЯ</span>
                <button class="modal-close">&times;</button>
            </div>
            
            <div class="achievements-progress-bar">
                <div class="achievements-progress-fill" id="achievementsProgressFill"></div>
            </div>
            <div class="achievements-counter" id="achievementsCounter">0 / 0</div>
            
            <div class="achievements-filters">
                <button class="ach-filter-btn active" data-filter="all">Все</button>
                <button class="ach-filter-btn" data-filter="unlocked">Открытые</button>
                <button class="ach-filter-btn" data-filter="locked">Закрытые</button>
            </div>
            
            <button class="claim-all-btn" id="claimAllBtn" style="display:none;">🎁 Забрать всё</button>
            
            <div class="achievements-grid" id="achievementsGrid"></div>
            
            <div class="modal-footer">
                <button class="modal-btn" id="closeAchievementsBtn">Закрыть</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    const closeBtn = modal.querySelector('.modal-close');
    const closeFooterBtn = document.getElementById('closeAchievementsBtn');
    
    closeBtn?.addEventListener('click', () => modal.classList.remove('active'));
    closeFooterBtn?.addEventListener('click', () => modal.classList.remove('active'));
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });
    
    // Фильтры
    modal.querySelectorAll('.ach-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            modal.querySelectorAll('.ach-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderAchievements();
        });
    });
    
    // Забрать всё
    document.getElementById('claimAllBtn')?.addEventListener('click', () => {
        claimAllRewards();
    });
}

function attachEvents() {
    eventBus.on('modal:open', (modalName) => {
        if (modalName === 'achievements') {
            renderAchievements();
            const modal = document.getElementById('achievementsModal');
            if (modal) modal.classList.add('active');
        }
    });
    
    eventBus.on('achievement:unlock', () => {
        if (document.getElementById('achievementsModal')?.classList.contains('active')) {
            renderAchievements();
        }
    });
}

function renderAchievements() {
    const unlocked = achievementService.getUnlockedAchievements();
    const locked = achievementService.getLockedAchievements();
    const progress = achievementService.getProgress();
    
    // Прогресс-бар
    const fill = document.getElementById('achievementsProgressFill');
    const counter = document.getElementById('achievementsCounter');
    if (fill) fill.style.width = `${progress.percent}%`;
    if (counter) counter.textContent = `${progress.unlocked} / ${progress.total}`;
    
    // Кнопка «Забрать всё»
    const claimAllBtn = document.getElementById('claimAllBtn');
    const unclaimedCount = unlocked.filter(a => !a.claimed).length;
    if (claimAllBtn) {
        claimAllBtn.style.display = unclaimedCount > 0 ? 'block' : 'none';
        claimAllBtn.textContent = `🎁 Забрать всё (${unclaimedCount})`;
    }
    
    // Сетка
    const grid = document.getElementById('achievementsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    
    let items = [];
    if (currentFilter === 'all') items = [...unlocked, ...locked];
    else if (currentFilter === 'unlocked') items = unlocked;
    else if (currentFilter === 'locked') items = locked;
    
    if (items.length === 0) {
        grid.innerHTML = `<div class="ach-empty">${
            currentFilter === 'unlocked' ? 'Пока нет открытых достижений' :
            currentFilter === 'locked' ? 'Все достижения открыты!' :
            'Нет достижений'
        }</div>`;
        return;
    }
    
    items.forEach(ach => {
        const isUnlocked = unlocked.some(u => u.id === ach.id);
        grid.appendChild(createCard(ach, isUnlocked));
    });
}

function createCard(ach, isUnlocked) {
    const card = document.createElement('div');
    card.className = `ach-card ${isUnlocked ? 'unlocked' : 'locked'}`;
    if (isUnlocked && ach.claimed) card.classList.add('claimed');
    
    const progressText = getProgressText(ach);
    
    card.innerHTML = `
        <div class="ach-icon">${isUnlocked ? (ach.icon || '🏆') : '🔒'}</div>
        <div class="ach-name">${ach.name}</div>
        <div class="ach-desc">${isUnlocked ? ach.description : 'Выполни условие, чтобы открыть'}</div>
        ${progressText ? `<div class="ach-progress">${progressText}</div>` : ''}
        ${ach.reward ? `<div class="ach-reward">+${ach.reward.gems || 0}💎${ach.reward.happiness ? ` +${ach.reward.happiness}%❤️` : ''}</div>` : ''}
        ${isUnlocked && !ach.claimed ? `<button class="ach-claim-btn" data-id="${ach.id}">Забрать</button>` : ''}
        ${isUnlocked && ach.claimed ? `<div class="ach-claimed-badge">✅ Получено</div>` : ''}
    `;
    
    if (isUnlocked && !ach.claimed) {
        card.querySelector('.ach-claim-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            achievementService.claimReward(ach.id);
            renderAchievements();
        });
    }
    
    return card;
}

function getProgressText(ach) {
    if (!achievementService || !ach.id) return '';
    const prog = achievementService.getProgressForAchievement(ach.id);
    if (!prog) return '';
    return `${prog.current} / ${prog.max}`;
}

function claimAllRewards() {
    const unlocked = achievementService.getUnlockedAchievements();
    const unclaimed = unlocked.filter(a => !a.claimed);
    
    if (unclaimed.length === 0) return;
    
    unclaimed.forEach(ach => {
        achievementService.claimReward(ach.id);
    });
    
    eventBus.emit('notification:show', `🎁 Получено наград: ${unclaimed.length}`);
    renderAchievements();
}