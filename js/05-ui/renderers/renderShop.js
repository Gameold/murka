// ============================================
// js/05-ui/renderers/renderShop.js
// ВЕРСИЯ 2.1
// + компактные карточки
// + модалка деталей при клике
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { imgOrEmoji } from '../../02-core/ImgHelper.js';
import { IMAGES } from '../../00-config/assets.js';
import { ITEM_GRADES } from '../../00-config/game.js';

let store = null;

const SHOP_ITEMS = [
    { id: "hat", name: "Розовый бант", icon: "🎀", image: IMAGES.accessories.hat, price: 500, category: "accessory", statType: "style", statValue: 5, description: "Милый бантик для Мурки. Добавляет стиль и делает её ещё красивее!" },
    { id: "glasses", name: "Модные очки", icon: "👓", image: IMAGES.accessories.glasses, price: 800, category: "accessory", statType: "style", statValue: 7, description: "Стильные очки. Мурка будет выглядеть как настоящая звезда!" },
    { id: "scarf", name: "Шарфик", icon: "🧣", image: IMAGES.accessories.scarf, price: 450, category: "accessory", statType: "style", statValue: 4, description: "Тёплый шарфик. Уютно и красиво!" },
    { id: "crown", name: "Корона", icon: "👑", image: IMAGES.accessories.crown, price: 1500, category: "accessory", statType: "style", statValue: 15, description: "Королевская корона. Мурка — настоящая принцесса!" },
    { id: "bed", name: "Лежанка", icon: "🛏️", image: IMAGES.furniture.bed, price: 700, category: "furniture", statType: "cozy", statValue: 12, description: "Мягкая лежанка. Мурка будет спать как на облаке!" },
    { id: "pillow", name: "Подушка", icon: "☁️", image: IMAGES.furniture.pillow, price: 520, category: "furniture", statType: "cozy", statValue: 7, description: "Пушистая подушка. Идеально для сладкого сна." },
    { id: "house", name: "Домик", icon: "🏠", image: IMAGES.furniture.house, price: 1800, category: "furniture", statType: "cozy", statValue: 20, description: "Собственный домик. Уютное убежище для Мурки!" },
    { id: "cactus", name: "Кактус", icon: "🌵", image: IMAGES.decor.cactus, price: 450, category: "decor", statType: "beauty", statValue: 5, description: "Забавный кактус. Добавляет комнате зелени." },
    { id: "plant", name: "Цветок", icon: "🌻", image: IMAGES.decor.plant, price: 400, category: "decor", statType: "beauty", statValue: 5, description: "Красивый цветок. Делает комнату ярче!" },
    { id: "toy", name: "Игрушка", icon: "🧸", image: IMAGES.decor.toy, price: 600, category: "decor", statType: "beauty", statValue: 6, description: "Мягкая игрушка. Мурка будет с ней играть!" },
    { id: "shelf", name: "Книжная полка", icon: "📚", image: IMAGES.smart.shelf, price: 750, category: "smart", statType: "smart", statValue: 10, description: "Полка с книгами. Мурка станет умнее!" },
    { id: "picture", name: "Картина", icon: "🖼️", image: IMAGES.smart.picture, price: 800, category: "smart", statType: "smart", statValue: 8, description: "Красивая картина. Добавляет ума и красоты." }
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
        { name: 'Аксессуары', icon: '🎀', items: SHOP_ITEMS.filter(i => i.category === 'accessory'), purchased: purchasedAccessories, className: 'shop-cat-accessory' },
        { name: 'Мебель', icon: '🛋️', items: SHOP_ITEMS.filter(i => i.category === 'furniture'), purchased: purchasedFurniture, className: 'shop-cat-furniture' },
        { name: 'Декор', icon: '🌸', items: SHOP_ITEMS.filter(i => i.category === 'decor'), purchased: purchasedDecor, className: 'shop-cat-decor' },
        { name: 'Умные вещи', icon: '📚', items: SHOP_ITEMS.filter(i => i.category === 'smart'), purchased: purchasedSmart, className: 'shop-cat-smart' }
    ];

    container.innerHTML = '';

    categories.forEach(cat => {
        const categoryHeader = document.createElement('div');
        categoryHeader.className = `shop-category-header ${cat.className}`;
        categoryHeader.innerHTML = `
            <span class="shop-category-icon">${cat.icon}</span>
            <span class="shop-category-name">${cat.name}</span>
            <span class="shop-category-count">${cat.items.length} шт.</span>
        `;
        container.appendChild(categoryHeader);

        const grid = document.createElement('div');
        grid.className = 'shop-grid';

        cat.items.forEach(item => {
            const isPurchased = cat.purchased.includes(item.id);
            grid.appendChild(createShopCard(item, isPurchased, cat.className));
        });

        container.appendChild(grid);
    });

    if (container.children.length === 0) {
        container.innerHTML = '<div class="shop-empty">🎉 Всё куплено! Ждите новых поступлений! 🎉</div>';
    }
}

function createShopCard(item, isPurchased, catClass) {
    const div = document.createElement('div');
    div.className = `shop-item ${catClass} ${isPurchased ? 'purchased' : ''}`;

    // ✅ Клик всегда открывает детали (даже если куплено)
    div.onclick = () => eventBus.emit('shop:showDetails', { item, isPurchased });

    const statNames = {
        style: '🧥',
        smart: '📚',
        cozy: '🏠',
        beauty: '🌸'
    };

    const counts = store.get('itemCounts') || {};
    const count = counts[item.id] || 0;
    const grade = Math.min(5, Math.floor(count / 10) + 1);
    const grades = ITEM_GRADES[item.id];
    const displayName = (grade > 1 && grades) ? grades[grade - 1] : item.name;

    div.innerHTML = `
        <div class="shop-icon-wrap">${imgOrEmoji(item.image, item.icon, 32, item.name)}</div>
        <div class="shop-name">${displayName}</div>
        <div class="shop-stat">+${item.statValue} ${statNames[item.statType]}</div>
        <div class="shop-price">${item.price}💎</div>
        ${isPurchased ? '<div class="shop-owned">✅</div>' : '<div class="shop-buy">🛒</div>'}
    `;

    return div;
}

function subscribeToStore() {
    store.subscribe('purchasedAccessories', () => render());
    store.subscribe('purchasedFurniture', () => render());
    store.subscribe('purchasedDecor', () => render());
    store.subscribe('purchasedSmart', () => render());
    store.subscribe('itemCounts', () => render());
}