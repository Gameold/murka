// ============================================
// js/05-ui/renderers/renderShop.js
// ОТРИСОВКА МАГАЗИНА (УЛУЧШЕННАЯ ВЕРСИЯ)
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { imgOrEmoji } from '../../02-core/ImgHelper.js'; 
import { IMAGES } from '../../00-config/assets.js';
import { ITEM_GRADES } from '../../00-config/game.js'; 

let store = null;

const SHOP_ITEMS = [
    { id: "hat", name: "Розовый бант", icon: "🎀", image: IMAGES.accessories.hat, price: 500, category: "accessory", statType: "style", statValue: 5 },
    { id: "glasses", name: "Модные очки", icon: "👓", image: IMAGES.accessories.glasses, price: 800, category: "accessory", statType: "style", statValue: 7 },
    { id: "scarf", name: "Шарфик", icon: "🧣", image: IMAGES.accessories.scarf, price: 450, category: "accessory", statType: "style", statValue: 4 },
    { id: "crown", name: "Корона", icon: "👑", image: IMAGES.accessories.crown, price: 1500, category: "accessory", statType: "style", statValue: 15 },
    { id: "bed", name: "Лежанка", icon: "🛏️", image: IMAGES.furniture.bed, price: 700, category: "furniture", statType: "cozy", statValue: 12 },
    { id: "pillow", name: "Подушка", icon: "☁️", image: IMAGES.furniture.pillow, price: 520, category: "furniture", statType: "cozy", statValue: 7 },
    { id: "house", name: "Домик", icon: "🏠", image: IMAGES.furniture.house, price: 1800, category: "furniture", statType: "cozy", statValue: 20 },
    { id: "cactus", name: "Кактус", icon: "🌵", image: IMAGES.decor.cactus, price: 450, category: "decor", statType: "beauty", statValue: 5 },
    { id: "plant", name: "Цветок", icon: "🌻", image: IMAGES.decor.plant, price: 400, category: "decor", statType: "beauty", statValue: 5 },
    { id: "toy", name: "Игрушка", icon: "🧸", image: IMAGES.decor.toy, price: 600, category: "decor", statType: "beauty", statValue: 6 },
    { id: "shelf", name: "Книжная полка", icon: "📚", image: IMAGES.smart.shelf, price: 750, category: "smart", statType: "smart", statValue: 10 },
    { id: "picture", name: "Картина", icon: "🖼️", image: IMAGES.smart.picture, price: 800, category: "smart", statType: "smart", statValue: 8 }
];

export function initShopRenderer(storeInstance) {
    store = storeInstance;
    
    eventBus.on('shop:render', () => render());
    
    render();
    subscribeToStore();
}

function render() {
    const container = document.getElementById('shopContainer');
    if (!container) return;
    
    const purchasedAccessories = store.get('purchasedAccessories') || [];
    const purchasedFurniture = store.get('purchasedFurniture') || [];
    const purchasedDecor = store.get('purchasedDecor') || [];
    const purchasedSmart = store.get('purchasedSmart') || [];
    
    const categories = [
        { 
            name: 'Аксессуары', 
            icon: '🎀', 
            items: SHOP_ITEMS.filter(i => i.category === 'accessory'), 
            purchased: purchasedAccessories,
            color: '#e890b0'
        },
        { 
            name: 'Мебель', 
            icon: '🛋️', 
            items: SHOP_ITEMS.filter(i => i.category === 'furniture'), 
            purchased: purchasedFurniture,
            color: '#8bc34a'
        },
        { 
            name: 'Декор', 
            icon: '🌸', 
            items: SHOP_ITEMS.filter(i => i.category === 'decor'), 
            purchased: purchasedDecor,
            color: '#ffb347'
        },
        { 
            name: 'Умные вещи', 
            icon: '📚', 
            items: SHOP_ITEMS.filter(i => i.category === 'smart'), 
            purchased: purchasedSmart,
            color: '#4fc3f7'
        }
    ];
    
    container.innerHTML = '';
    
    categories.forEach(cat => {
        // Заголовок категории
        const categoryHeader = document.createElement('div');
        categoryHeader.className = 'shop-category-header';
        categoryHeader.style.cssText = `
            display: flex;
            align-items: center;
            gap: 10px;
            margin: 20px 0 12px 0;
            padding-bottom: 8px;
            border-bottom: 2px solid ${cat.color}40;
        `;
        categoryHeader.innerHTML = `
            <span style="font-size: 28px;">${cat.icon}</span>
            <span style="font-size: 18px; font-weight: 700; color: ${cat.color};">${cat.name}</span>
            <span style="margin-left: auto; font-size: 12px; color: ${cat.color};">${cat.items.length} шт.</span>
        `;
        container.appendChild(categoryHeader);
        
        // Сетка товаров
        const grid = document.createElement('div');
        grid.className = 'shop-grid';
        grid.style.cssText = `
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 12px;
            margin-bottom: 20px;
        `;
        
        cat.items.forEach(item => {
            const isPurchased = cat.purchased.includes(item.id);
            const card = createShopCard(item, isPurchased, cat.color);
            grid.appendChild(card);
        });
        
        container.appendChild(grid);
    });
    
    // Если всё куплено
    if (container.children.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:40px; color:#b87492;">🎉 Всё куплено! Ждите новых поступлений! 🎉</div>';
    }
}

function createShopCard(item, isPurchased, categoryColor) {
    const div = document.createElement('div');
    div.className = 'shop-item';
    div.style.cssText = `
        background: white;
        border-radius: 24px;
        padding: 16px 12px;
        text-align: center;
        cursor: ${isPurchased ? 'default' : 'pointer'};
        transition: all 0.2s ease;
        box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        opacity: ${isPurchased ? '0.7' : '1'};
        position: relative;
        border: 1px solid ${categoryColor}30;
    `;
    
    if (!isPurchased) {
        div.onclick = () => {
            eventBus.emit('shop:buy', item);
        };
    }
    
    const statNames = {
        style: '🧥 Стиль',
        smart: '📚 Ум',
        cozy: '🏠 Уют',
        beauty: '🌸 Красота'
    };
    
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
    
    div.innerHTML = `
        <div style="margin-bottom: 8px;">${imgOrEmoji(item.image, item.icon, 48, item.name)}</div>
        <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px; color: #4a2a3b;">${displayName}</div>
        <div style="font-size: 10px; color: #b87492; font-weight: 600; margin-bottom: 6px;">(${counterText})</div>
        <div style="font-size: 11px; color: ${categoryColor}; margin-bottom: 8px;">+${item.statValue} ${statNames[item.statType]}</div>
        <div style="font-weight: 700; font-size: 16px; color: #e890b0;">${item.price} 💎</div>
        ${isPurchased ? '<div style="margin-top: 8px; font-size: 20px;">✅</div>' : '<div style="margin-top: 8px; font-size: 20px; opacity: 0.5;">🛒</div>'}
    `;
    
    return div;
}


function subscribeToStore() {
    store.subscribe('activeRight', () => render());
    store.subscribe('activeLeft', () => render());
    store.subscribe('activeTop', () => render());
    store.subscribe('pet.currentAccessory', () => render());
    store.subscribe('purchasedAccessories', () => render());
    store.subscribe('purchasedFurniture', () => render());
    store.subscribe('purchasedDecor', () => render());
    store.subscribe('purchasedSmart', () => render());
}