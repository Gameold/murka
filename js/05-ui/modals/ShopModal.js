// ============================================
// js/05-ui/modals/ShopModal.js
// ВЕРСИЯ 2.1
// + модалка деталей товара
// + кнопка «Купить» / «Уже куплено»
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { imgOrEmoji } from '../../02-core/ImgHelper.js';

let store = null;
let listenersAttached = false;

export function initShopModal(storeInstance) {
    store = storeInstance;

    if (listenersAttached) return;
    listenersAttached = true;

    eventBus.on('shop:showDetails', ({ item, isPurchased }) => {
        showItemDetails(item, isPurchased);
    });
}

function showItemDetails(item, isPurchased) {
    const oldModal = document.getElementById('shopDetailModal');
    if (oldModal) oldModal.remove();

    const gems = store.get('gems') || 0;
    const canAfford = gems >= item.price;

    const statNames = {
        style: '🧥 Стиль',
        smart: '📚 Ум',
        cozy: '🏠 Уют',
        beauty: '🌸 Красота'
    };

    const counts = store.get('itemCounts') || {};
    const count = counts[item.id] || 0;
    const grade = Math.min(5, Math.floor(count / 10) + 1);
    const counterText = grade >= 5 ? 'Lv.5 MAX' : `${count}/${grade * 10}`;

    const modal = document.createElement('div');
    modal.id = 'shopDetailModal';
    modal.className = 'shop-detail-modal';

    modal.innerHTML = `
        <div class="shop-detail-content">
            <button class="shop-detail-close" id="shopDetailCloseBtn">✕</button>

            <div class="shop-detail-icon">${imgOrEmoji(item.image, item.icon, 80, item.name)}</div>
            <div class="shop-detail-name">${item.name}</div>
            <div class="shop-detail-counter">(${counterText})</div>

            <div class="shop-detail-stat">+${item.statValue} ${statNames[item.statType]}</div>

            <div class="shop-detail-description">${item.description || 'Красивый предмет для Мурки.'}</div>

            ${isPurchased
                ? `<div style="color: var(--color-success); font-weight: 700; font-size: 15px; margin-bottom: 16px;">✅ Уже в коллекции</div>
                   <button class="shop-detail-btn close" id="shopDetailCloseFooterBtn">Закрыть</button>`
                : `<div class="shop-detail-price">${item.price} 💎</div>
                   <button class="shop-detail-btn buy" id="shopBuyConfirmBtn" ${!canAfford ? 'disabled' : ''}>
                       ${canAfford ? '🛒 Купить' : `Не хватает ${item.price - gems}💎`}
                   </button>
                   <button class="shop-detail-btn close" id="shopDetailCloseFooterBtn">Отмена</button>`
            }
        </div>
    `;

    document.body.appendChild(modal);

    const close = () => modal.remove();

    modal.querySelector('#shopDetailCloseBtn')?.addEventListener('click', close);
    modal.querySelector('#shopDetailCloseFooterBtn')?.addEventListener('click', close);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) close();
    });

    modal.querySelector('#shopBuyConfirmBtn')?.addEventListener('click', () => {
        eventBus.emit('shop:buy', item);
        close();
    });
}