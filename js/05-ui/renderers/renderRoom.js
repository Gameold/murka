// ============================================
// js/05-ui/renderers/renderRoom.js
// ОТРИСОВКА КОМНАТЫ
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { IMAGES } from '../../00-config/assets.js';
import { imgOrEmoji } from '../../02-core/ImgHelper.js';
import { ITEM_GRADES } from '../../00-config/game.js';

let store = null;

const SHOP_ITEMS = [
    { id: "hat", name: "Розовый бант", icon: "🎀", image: IMAGES.accessories.hat, category: "accessory", statType: "style", statValue: 5 },
    { id: "glasses", name: "Модные очки", icon: "👓", image: IMAGES.accessories.glasses, category: "accessory", statType: "style", statValue: 7 },
    { id: "scarf", name: "Шарфик", icon: "🧣", image: IMAGES.accessories.scarf, category: "accessory", statType: "style", statValue: 4 },
    { id: "crown", name: "Корона", icon: "👑", image: IMAGES.accessories.crown, category: "accessory", statType: "style", statValue: 15 },
    { id: "bed", name: "Лежанка", icon: "🛏️", image: IMAGES.furniture.bed, category: "furniture", statType: "cozy", statValue: 12, slot: "right" },
    { id: "pillow", name: "Подушка", icon: "☁️", image: IMAGES.furniture.pillow, category: "furniture", statType: "cozy", statValue: 7, slot: "right" },
    { id: "house", name: "Домик", icon: "🏠", image: IMAGES.furniture.house, category: "furniture", statType: "cozy", statValue: 20, slot: "right" },
    { id: "cactus", name: "Кактус", icon: "🌵", image: IMAGES.decor.cactus, category: "decor", statType: "beauty", statValue: 5, slot: "left" },
    { id: "plant", name: "Цветок", icon: "🌻", image: IMAGES.decor.plant, category: "decor", statType: "beauty", statValue: 5, slot: "left" },
    { id: "toy", name: "Игрушка", icon: "🧸", image: IMAGES.decor.toy, category: "decor", statType: "beauty", statValue: 6, slot: "left" },
    { id: "shelf", name: "Книжная полка", icon: "📚", image: IMAGES.smart.shelf, category: "smart", statType: "smart", statValue: 10, slot: "top" },
    { id: "picture", name: "Картина", icon: "🖼️", image: IMAGES.smart.picture, category: "smart", statType: "smart", statValue: 8, slot: "top" }
];

export function initRoomRenderer(storeInstance) {
    store = storeInstance;
    
    eventBus.on('modal:open', (modalName) => {
        console.log('🔔 Событие modal:open:', modalName);
        if (modalName === 'room') {
            renderRoomModal();
            const modal = document.getElementById('roomModal');
            if (modal) modal.classList.add('active');
        }
    });
    
    eventBus.on('room:render', () => {
        const modal = document.getElementById('roomModal');
        if (!modal || !modal.classList.contains('active')) return;
        
        // Обновляем только сетки, не трогая модалку
        updateItemsGrids();
    });
    
    console.log('🏠 RoomRenderer инициализирован, подписка добавлена');
}

function updateItemsGrids() {
    const activeRight = store.get('activeRight');
    const activeLeft = store.get('activeLeft');
    const activeTop = store.get('activeTop');
    const currentAccessory = store.get('pet.currentAccessory') || null;
    
    // Обновляем бейджи БЕЗ пересоздания
    document.querySelectorAll('.collectible-item').forEach(el => {
        const itemId = el.dataset.itemId;
        const category = el.dataset.category;
        
        let isActive = false;
        if (category === 'accessory') isActive = currentAccessory === itemId;
        else if (category === 'furniture') isActive = activeRight === itemId;
        else if (category === 'decor') isActive = activeLeft === itemId;
        else if (category === 'smart') isActive = activeTop === itemId;
        
        // Удаляем старый бейдж
        const oldBadge = el.querySelector('.equipped-badge');
        if (oldBadge) oldBadge.remove();
        
        // Добавляем новый, если активен
        if (isActive) {
            const badge = document.createElement('div');
            badge.className = 'equipped-badge';
            badge.textContent = '✔️';
            el.appendChild(badge);
        }
    });
}

export function renderRoomModal() {
    const purchasedAccessories = store.get('purchasedAccessories') || [];
    const purchasedFurniture = store.get('purchasedFurniture') || [];
    const purchasedDecor = store.get('purchasedDecor') || [];
    const purchasedSmart = store.get('purchasedSmart') || [];
    
    const accessories = SHOP_ITEMS.filter(i => i.category === 'accessory' && purchasedAccessories.includes(i.id));
    const furniture = SHOP_ITEMS.filter(i => i.category === 'furniture' && purchasedFurniture.includes(i.id));
    const decor = SHOP_ITEMS.filter(i => i.category === 'decor' && purchasedDecor.includes(i.id));
    const smart = SHOP_ITEMS.filter(i => i.category === 'smart' && purchasedSmart.includes(i.id));
    
    const activeRight = store.get('activeRight');
    const activeLeft = store.get('activeLeft');
    const activeTop = store.get('activeTop');
    const currentAccessory = store.get('pet.currentAccessory') || null;
    
    let modal = document.getElementById('roomModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'roomModal';
        modal.className = 'room-modal';
        document.body.appendChild(modal);
    }
    
    modal.innerHTML = `
        <div class="room-modal-content">
            <div class="close-room-x" id="closeRoomX">✕</div>
            
            <div class="room-title">👗 Аксессуары (надеваются на Мурку)</div>
            <div id="accessoriesRoom" class="items-grid">${renderItemsGrid(accessories, 'accessory', currentAccessory)}</div>
            
            <div class="room-title">🛋️ Мебель (справа)</div>
            <div id="furnitureRoom" class="items-grid">${renderItemsGrid(furniture, 'furniture', activeRight)}</div>
            
            <div class="room-title">🌸 Декор (слева)</div>
            <div id="decorRoom" class="items-grid">${renderItemsGrid(decor, 'decor', activeLeft)}</div>
            
            <div class="room-title">📚 Умные вещи (сверху)</div>
            <div id="smartRoom" class="items-grid">${renderItemsGrid(smart, 'smart', activeTop)}</div>
        </div>
    `;
    
    const closeBtn = document.getElementById('closeRoomX');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }
    
    attachItemEvents();
}

function renderItemsGrid(items, category, activeItemId) {
    if (items.length === 0) {
        return '<div style="grid-column:span 3; text-align:center; padding:20px;">✨ Купите что-нибудь в магазине ✨</div>';
    }
    
    return items.map(item => {
        const isActive = (category === 'accessory' && activeItemId === item.id) ||
                        (category === 'furniture' && activeItemId === item.id) ||
                        (category === 'decor' && activeItemId === item.id) ||
                        (category === 'smart' && activeItemId === item.id);
        
        const statIcons = { style: '🧥', smart: '📚', cozy: '🏠', beauty: '🌸' };
        
        // ✅ Градация
        const counts = store.get('itemCounts') || {};
        const count = counts[item.id] || 0;
        const grade = Math.min(5, Math.floor(count / 10) + 1);
        const grades = ITEM_GRADES[item.id];
        const displayName = (grade > 1 && grades) ? grades[grade - 1] : item.name;
        
        // ✅ Счётчик (X/10)
        let counterText = '';
        if (grade >= 5) {
            counterText = 'Lv.5 MAX';
        } else {
            const nextThreshold = grade * 10;
            counterText = `${count}/${nextThreshold}`;
        }
        
        return `
            <div class="collectible-item" data-item-id="${item.id}" data-category="${category}">
                <div class="collectible-icon">${imgOrEmoji(item.image, item.icon, 32, item.name)}</div>
                <div class="collectible-name">${displayName}</div>
                <div style="font-size:10px;color:#b87492;font-weight:600;">(${counterText})</div>
                <div class="collectible-stat">+${item.statValue} ${statIcons[item.statType]}</div>
                ${isActive ? '<div class="equipped-badge">✔️</div>' : ''}
            </div>
        `;
    }).join('');
}

function attachItemEvents() {
    document.querySelectorAll('.collectible-item').forEach(el => {
        el.addEventListener('click', () => {
            const itemId = el.dataset.itemId;
            const category = el.dataset.category;
            eventBus.emit('room:toggle', { itemId, category });
        });
    });
}