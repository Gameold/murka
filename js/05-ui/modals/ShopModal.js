// ============================================
// js/05-ui/modals/ShopModal.js
// МОДАЛЬНОЕ ОКНО МАГАЗИНА (детали товара)
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { Modal } from '../components/Modal.js';

let store = null;

export function initShopModal(storeInstance) {
    store = storeInstance;
    
    eventBus.on('shop:showDetails', (item) => {
        showItemDetails(item);
    });
}

function showItemDetails(item) {
    const statNames = {
        style: '🧥 Стиль',
        smart: '📚 Ум',
        cozy: '🏠 Уют',
        beauty: '🌸 Красота'
    };
    
    const gems = store.get('gems') || 0;
    const canAfford = gems >= item.price;
    
    const modal = new Modal({
        id: 'shopItemModal',
        title: item.name,
        content: `
            <div style="text-align: center;">
                <div style="font-size: 64px; margin-bottom: 16px;">${item.icon}</div>
                <p style="margin-bottom: 12px;">${item.name}</p>
                <p style="margin-bottom: 8px; color: #8bc34a;">+${item.statValue} ${statNames[item.statType]}</p>
                <p style="font-size: 20px; font-weight: bold; color: #e890b0; margin-bottom: 16px;">${item.price} 💎</p>
                <p style="font-size: 12px; color: #b87492; margin-bottom: 20px;">
                    ${item.category === 'accessory' ? '🎀 Надевается на Мурку' : 
                      item.category === 'furniture' ? '🛋️ Появляется справа от Мурки' :
                      item.category === 'decor' ? '🌸 Появляется слева от Мурки' :
                      '📚 Появляется над Муркой'}
                </p>
                <button id="shopBuyConfirmBtn" class="btn btn-primary btn-block" ${!canAfford ? 'disabled' : ''}>
                    ${canAfford ? 'Купить' : `Не хватает ${item.price - gems}💎`}
                </button>
            </div>
        `,
        onOpen: () => {
            const buyBtn = document.getElementById('shopBuyConfirmBtn');
            if (buyBtn && canAfford) {
                buyBtn.addEventListener('click', () => {
                    eventBus.emit('shop:buy', item);
                    modal.close();
                });
            }
        }
    });
    
    modal.render();
    modal.open();
}