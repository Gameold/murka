// ============================================
// js/05-ui/handlers/shopHandlers.js
// ОБРАБОТЧИКИ МАГАЗИНА
// ============================================

import { eventBus } from '../../02-core/EventBus.js';

let store = null;

export function initShopHandlers(storeInstance) {
    store = storeInstance;
    attachEvents();
    store.subscribe('itemCounts', () => recalcStats());   // ← ДОБАВИТЬ
}

function attachEvents() {
    eventBus.on('shop:buy', (item) => {
        buyItem(item);
    });
    
    eventBus.on('room:toggle', ({ itemId, category }) => {
        toggleRoomItem(itemId, category);
    });
}

function buyItem(item) {
    const gems = store.get('gems') || 0;
    
    if (gems < item.price) {
        eventBus.emit('notification:show', `💔 Нужно ${item.price}💎 для покупки "${item.name}"!`);
        return;
    }
    
    // Проверка, не куплен ли уже
    let purchased = false;
    switch (item.category) {
        case 'accessory':
            purchased = (store.get('purchasedAccessories') || []).includes(item.id);
            break;
        case 'furniture':
            purchased = (store.get('purchasedFurniture') || []).includes(item.id);
            break;
        case 'decor':
            purchased = (store.get('purchasedDecor') || []).includes(item.id);
            break;
        case 'smart':
            purchased = (store.get('purchasedSmart') || []).includes(item.id);
            break;
    }
    
    if (purchased) {
        eventBus.emit('notification:show', `❌ "${item.name}" уже есть в коллекции!`);
        return;
    }
    
    const confirmed = confirm(`💎 Купить "${item.name}" за ${item.price}💎?\n\nНа счету: ${gems}💎`);
    if (!confirmed) return;
    
    // Покупка
    store.set('gems', gems - item.price);
    
    switch (item.category) {
        case 'accessory':
            const accessories = store.get('purchasedAccessories') || [];
            accessories.push(item.id);
            store.set('purchasedAccessories', accessories);
            break;
        case 'furniture':
            const furniture = store.get('purchasedFurniture') || [];
            furniture.push(item.id);
            store.set('purchasedFurniture', furniture);
            break;
        case 'decor':
            const decor = store.get('purchasedDecor') || [];
            decor.push(item.id);
            store.set('purchasedDecor', decor);
            break;
        case 'smart':
            const smart = store.get('purchasedSmart') || [];
            smart.push(item.id);
            store.set('purchasedSmart', smart);
            break;
    }
    
    // Пересчёт статов
    recalcStats();
    
    eventBus.emit('sound:play', 'reward');
    eventBus.emit('confetti:start');
    eventBus.emit('notification:show', `🎉 "${item.name}" куплен! +${item.statValue} к ${getStatName(item.statType)}`);
}

function toggleRoomItem(itemId, category) {
    let currentActive = null;
    let slot = null;
    
    switch (category) {
        case 'accessory':
            currentActive = store.get('pet')?.currentAccessory;
            slot = 'accessory';
            break;
        case 'furniture':
            currentActive = store.get('activeRight');
            slot = 'right';
            break;
        case 'decor':
            currentActive = store.get('activeLeft');
            slot = 'left';
            break;
        case 'smart':
            currentActive = store.get('activeTop');
            slot = 'top';
            break;
    }
    
    const item = getItemById(itemId);
    if (!item) return;
    
    if (currentActive === itemId) {
        if (slot === 'accessory') {
            store.set('pet.currentAccessory', null);   // ← точечно
        } else if (slot === 'right') {
            store.set('activeRight', null);
        } else if (slot === 'left') {
            store.set('activeLeft', null);
        } else if (slot === 'top') {
            store.set('activeTop', null);
        }
        eventBus.emit('notification:show', `❌ ${item.name} снят`);
    } else {
        if (slot === 'accessory') {
            store.set('pet.currentAccessory', itemId);   // ← точечно
        } else if (slot === 'right') {
            store.set('activeRight', itemId);
        } else if (slot === 'left') {
            store.set('activeLeft', itemId);
        } else if (slot === 'top') {
            store.set('activeTop', itemId);
        }
        eventBus.emit('notification:show', `✨ ${item.name} активирован! ✨`);
    }
    
    eventBus.emit('sound:play', 'equip');
    recalcStats();
    
    // ✅ ОБНОВИТЬ КОМНАТУ И ПИТОМЦА
    eventBus.emit('room:render');
    eventBus.emit('pet:update');
}

function recalcStats() {
    let style = 0;
    let smart = 0;
    let cozy = 0;
    let beauty = 0;
    
    const itemCounts = store.get('itemCounts') || {};
    
    // ✅ Стат с учётом градации
    const getStatValue = (itemId, baseValue) => {
        const count = itemCounts[itemId] || 0;
        const grade = Math.min(5, Math.floor(count / 10) + 1);
        return Math.round(baseValue * (1 + (grade - 1) * 0.5));
    };
    
    // Аксессуары (стиль)
    const accessories = store.get('purchasedAccessories') || [];
    accessories.forEach(accId => {
        const item = getItemById(accId);
        if (item && item.statType === 'style') style += getStatValue(accId, item.statValue);
    });
    
    // Мебель (уют)
    const furniture = store.get('purchasedFurniture') || [];
    furniture.forEach(furnId => {
        const item = getItemById(furnId);
        if (item && item.statType === 'cozy') cozy += getStatValue(furnId, item.statValue);
    });
    
    // Декор (красота)
    const decor = store.get('purchasedDecor') || [];
    decor.forEach(decId => {
        const item = getItemById(decId);
        if (item && item.statType === 'beauty') beauty += getStatValue(decId, item.statValue);
    });
    
    // Умные вещи (ум)
    const smartItems = store.get('purchasedSmart') || [];
    smartItems.forEach(smartId => {
        const item = getItemById(smartId);
        if (item && item.statType === 'smart') smart += getStatValue(smartId, item.statValue);
    });
    
    store.set('style', style);
    store.set('smart', smart);
    store.set('cozy', cozy);
    store.set('beauty', beauty);
}


function getItemById(itemId) {
    const allItems = [
        { id: "hat", name: "Розовый бант", icon: "🎀", price: 500, category: "accessory", statType: "style", statValue: 5 },
        { id: "glasses", name: "Модные очки", icon: "👓", price: 800, category: "accessory", statType: "style", statValue: 7 },
        { id: "scarf", name: "Шарфик", icon: "🧣", price: 450, category: "accessory", statType: "style", statValue: 4 },
        { id: "crown", name: "Корона", icon: "👑", price: 1500, category: "accessory", statType: "style", statValue: 15 },
        { id: "bed", name: "Лежанка", icon: "🛏️", price: 700, category: "furniture", statType: "cozy", statValue: 12 },
        { id: "pillow", name: "Подушка", icon: "☁️", price: 520, category: "furniture", statType: "cozy", statValue: 7 },
        { id: "house", name: "Домик", icon: "🏠", price: 1800, category: "furniture", statType: "cozy", statValue: 20 },
        { id: "cactus", name: "Кактус", icon: "🌵", price: 450, category: "decor", statType: "beauty", statValue: 5 },
        { id: "plant", name: "Цветок", icon: "🌻", price: 400, category: "decor", statType: "beauty", statValue: 5 },
        { id: "toy", name: "Игрушка", icon: "🧸", price: 600, category: "decor", statType: "beauty", statValue: 6 },
        { id: "shelf", name: "Книжная полка", icon: "📚", price: 750, category: "smart", statType: "smart", statValue: 10 },
        { id: "picture", name: "Картина", icon: "🖼️", price: 800, category: "smart", statType: "smart", statValue: 8 }
    ];
    return allItems.find(i => i.id === itemId);
}

function getStatName(statType) {
    const names = { style: 'стилю', smart: 'уму', cozy: 'уюту', beauty: 'красоте' };
    return names[statType] || 'характеристике';
}