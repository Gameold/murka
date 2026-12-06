// ============================================
// js/05-ui/Tutorial.js
// ТУТОРИАЛ ПРИ ПЕРВОМ ЗАПУСКЕ (С ПРИНУДИТЕЛЬНЫМ ФОНОМ)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let store = null;
let currentStep = 0;
let isActive = false;
let resizeTimeout = null;

// Шаги туториала
const TUTORIAL_STEPS = [
    {
        title: '🐱 Добро пожаловать в Мурку!',
        text: 'Это виртуальный питомец, который растёт вместе с тобой. Выполняй задания, заботься о котике и открывай новые уровни!',
        icon: '🐱',
        target: null,
        position: 'center'
    },
    {
        title: '⭐ Ежедневные задания',
        text: 'Здесь отображаются твои дела на сегодня. Выполни все обязательные задания (с замком 🔒), чтобы получить сундучок с наградой!',
        icon: '✨',
        target: '.tab[data-tab="tasks"]',
        selector: '.tab[data-tab="tasks"]',
        position: 'bottom'
    },
    {
        title: '🐾 Уход за питомцем',
        text: 'Во вкладке «ПИТОМЕЦ» ты можешь кормить, играть и ухаживать за Муркой. Следи за полосками сытости, счастья, энергии и чистоты!',
        icon: '🐾',
        target: '.tab[data-tab="pet"]',
        selector: '.tab[data-tab="pet"]',
        position: 'bottom'
    },
    {
        title: '🛍️ Магазин',
        text: 'Покупай аксессуары, мебель и украшения за алмазы. Предметы можно надевать на Мурку и украшать её комнату!',
        icon: '🛍️',
        target: '.tab[data-tab="shop"]',
        selector: '.tab[data-tab="shop"]',
        position: 'bottom'
    },
    {
        title: '💎 Алмазы и награды',
        text: 'Алмазы даются за выполнение заданий и открытие сундучка. Трать их в магазине на полезные и красивые вещи!',
        icon: '💎',
        target: '#gemCount',
        selector: '#gemCount',
        position: 'bottom'
    },
    {
        title: '🔥 Серия дней',
        text: 'Чем больше дней подряд ты заботишься о Мурке, тем выше её уровень. Чем выше уровень, тем больше игр и бонусов!',
        icon: '🔥',
        target: '#headerLevelBlock',
        selector: '#headerLevelBlock',
        position: 'bottom'
    },
    {
        title: '🎁 Сундучок',
        text: 'Когда все обязательные задания выполнены, сундучок становится доступным. Открой его и получи 50💎 и +15% счастья!',
        icon: '🎁',
        target: '#chestHeaderBtn',
        selector: '#chestHeaderBtn',
        position: 'bottom'
    },
    {
        title: '👨‍👩‍👧 Родительский режим',
        text: 'Родители могут подтверждать выполненные задания и менять настройки. Это помогает тебе быть ответственным!',
        icon: '👨‍👩‍👧',
        target: null,
        position: 'center'
    },
    {
        title: '💡 Советы',
        text: 'Нажимай на иконки заданий и на Мурку — они дают подсказки и приятно мяукают!',
        icon: '💡',
        target: null,
        position: 'center'
    }
];

export function initTutorial(storeInstance) {
    store = storeInstance;
    
    const tutorialShown = localStorage.getItem('murka_tutorial_shown');
    if (!tutorialShown) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                setTimeout(startTutorial, 800);
            });
        } else {
            setTimeout(startTutorial, 800);
        }
    }
}

function startTutorial() {
	return; 
//выключил    isActive = true;
    currentStep = 0;
    showStep();
}

function getTargetElement(step) {
    if (!step.target) return null;
    
    if (step.selector) {
        return document.querySelector(step.selector);
    }
    
    const byId = document.getElementById(step.target);
    if (byId) return byId;
    
    if (step.target === 'tasksTab') {
        return document.querySelector('.tab[data-tab="tasks"]');
    }
    if (step.target === 'petTab') {
        return document.querySelector('.tab[data-tab="pet"]');
    }
    if (step.target === 'shopTab') {
        return document.querySelector('.tab[data-tab="shop"]');
    }
    
    return null;
}

function calculateTooltipPosition(targetElement, position, tooltipWidth = 280, tooltipHeight = 260) {
    if (position === 'center' || !targetElement) {
        return {
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            margin: '0'
        };
    }
    
    const rect = targetElement.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const PADDING = 15;
    
    let top, left;
    
    if (position === 'bottom') {
        let candidateTop = rect.bottom + PADDING;
        
        if (candidateTop + tooltipHeight > viewportHeight - PADDING) {
            candidateTop = rect.top - tooltipHeight - PADDING;
            if (candidateTop < PADDING) {
                return {
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    margin: '0'
                };
            }
        }
        
        top = candidateTop;
        let candidateLeft = rect.left + (rect.width / 2);
        left = candidateLeft;
        
        if (left - (tooltipWidth / 2) < PADDING) {
            left = tooltipWidth / 2 + PADDING;
        } else if (left + (tooltipWidth / 2) > viewportWidth - PADDING) {
            left = viewportWidth - tooltipWidth / 2 - PADDING;
        }
        
        return {
            top: `${top}px`,
            left: `${left}px`,
            transform: 'translateX(-50%)',
            margin: '0'
        };
    }
    
    return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        margin: '0'
    };
}

// Определяет тип элемента для специальной стилизации
function getElementType(element) {
    if (!element) return 'default';
    
    const id = element.id || '';
    const className = element.className || '';
    const parentClass = element.parentElement?.className || '';
    
    if (id === 'chestHeaderBtn' || className.includes('daily-chest') || element.querySelector('#chestStatus')) {
        return 'chest';
    }
    if (id === 'gemCount' || className.includes('stats-value') || parentClass.includes('stats-item')) {
        return 'gem';
    }
    if (id === 'headerLevelBlock' || className.includes('level-in-header')) {
        return 'level';
    }
    if (element.classList?.contains('tab') || element.getAttribute?.('data-tab')) {
        return 'tab';
    }
    
    return 'default';
}

// Создаёт клон элемента с ПРИНУДИТЕЛЬНЫМ фоном
function createCloneElement(originalElement) {
    if (!originalElement) return null;
    
    const rect = originalElement.getBoundingClientRect();
    const clone = originalElement.cloneNode(true);
    const elementType = getElementType(originalElement);
    
    // Базовые стили позиционирования
    clone.style.position = 'fixed';
    clone.style.top = `${rect.top}px`;
    clone.style.left = `${rect.left}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.margin = '0';
    clone.style.zIndex = '200003';
    clone.style.pointerEvents = 'none';
    clone.style.display = 'flex';
    clone.style.alignItems = 'center';
    clone.style.justifyContent = 'center';
    clone.style.gap = '8px';
    
    // ✅ ПРИНУДИТЕЛЬНО ДОБАВЛЯЕМ ФОН В ЗАВИСИМОСТИ ОТ ТИПА ЭЛЕМЕНТА
    switch (elementType) {
        case 'chest':
            // Сундучок — золотой фон
            clone.style.backgroundColor = '#fff8e7';
            clone.style.background = 'linear-gradient(135deg, #fff8e7, #fff0d0)';
            clone.style.borderRadius = '40px';
            clone.style.padding = '8px 16px';
            clone.style.boxShadow = '0 4px 15px rgba(255,215,0,0.3)';
            
            // Анимация для иконки сундучка
            const chestIcon = clone.querySelector('#chestStatus');
            if (chestIcon) {
                chestIcon.style.fontSize = '28px';
                chestIcon.style.animation = 'pulse 1s ease infinite';
            }
            break;
            
        case 'gem':
            // Кристаллы — розоватый фон
            clone.style.backgroundColor = 'rgba(232, 144, 176, 0.85)';
            clone.style.background = 'linear-gradient(135deg, rgba(232, 144, 176, 0.9), rgba(200, 100, 130, 0.85))';
            clone.style.borderRadius = '30px';
            clone.style.padding = '8px 20px';
            clone.style.color = '#ffffff';
            clone.style.textShadow = '0 1px 2px rgba(0,0,0,0.2)';
            clone.style.fontWeight = 'bold';
            clone.style.fontSize = '18px';
            clone.style.boxShadow = '0 4px 15px rgba(232,144,176,0.4)';
            break;
            
        case 'level':
            // Уровень — золотистый фон
            clone.style.backgroundColor = 'rgba(255, 215, 0, 0.85)';
            clone.style.background = 'linear-gradient(135deg, rgba(255, 215, 0, 0.9), rgba(255, 180, 0, 0.85))';
            clone.style.borderRadius = '30px';
            clone.style.padding = '8px 16px';
            clone.style.color = '#5a3e1a';
            clone.style.fontWeight = 'bold';
            clone.style.boxShadow = '0 4px 15px rgba(255,215,0,0.4)';
            
            // Прогресс-бар внутри уровня
            const progressFill = clone.querySelector('.level-progress-header-fill');
            if (progressFill) {
                progressFill.style.width = '70%';
                progressFill.style.background = '#ffd700';
            }
            break;
            
        case 'tab':
            // Вкладки — персиковый фон
            clone.style.backgroundColor = 'rgba(255, 245, 240, 0.95)';
            clone.style.background = 'linear-gradient(135deg, rgba(255, 245, 240, 0.95), rgba(255, 235, 220, 0.95))';
            clone.style.borderRadius = '30px';
            clone.style.padding = '10px 20px';
            clone.style.color = '#e890b0';
            clone.style.fontWeight = 'bold';
            clone.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)';
            break;
            
        default:
            // Обычные элементы — светлый персиковый фон
            clone.style.backgroundColor = 'rgba(255, 245, 240, 0.95)';
            clone.style.background = 'linear-gradient(135deg, rgba(255, 245, 240, 0.95), rgba(255, 235, 220, 0.95))';
            clone.style.borderRadius = '20px';
            clone.style.padding = '8px 16px';
            clone.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)';
            break;
    }
    
    // Добавляем золотую рамку для всех элементов
    clone.style.outline = '3px solid #ffd700';
    clone.style.outlineOffset = '2px';
    
    // Добавляем свечение
    clone.style.filter = 'drop-shadow(0 0 6px rgba(255,215,0,0.5))';
    
    return clone;
}

function showStep() {
    if (!isActive || currentStep >= TUTORIAL_STEPS.length) {
        finishTutorial();
        return;
    }
    
    const step = TUTORIAL_STEPS[currentStep];
    
    // Удаляем старый туториал
    const oldTutorial = document.getElementById('tutorialOverlay');
    if (oldTutorial) {
        if (oldTutorial._resizeHandler) {
            window.removeEventListener('resize', oldTutorial._resizeHandler);
        }
        oldTutorial.remove();
    }
    
    // Находим целевой элемент
    const targetElement = getTargetElement(step);
    
    // Рассчитываем позицию подсказки
    let tooltipPosition;
    if (step.position === 'center' || !targetElement) {
        tooltipPosition = {
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            margin: '0'
        };
    } else {
        tooltipPosition = calculateTooltipPosition(targetElement, step.position);
    }
    
    // Создаём оверлей с размытием
    const overlay = document.createElement('div');
    overlay.id = 'tutorialOverlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.3);
        backdrop-filter: blur(6px);
        z-index: 200000;
        animation: fadeIn 0.3s ease;
    `;
    
    // Создаём клон целевого элемента
    let cloneHtml = '';
    let cloneElement = null;
    if (targetElement && step.position !== 'center') {
        cloneElement = createCloneElement(targetElement);
        if (cloneElement) {
            const tempDiv = document.createElement('div');
            tempDiv.appendChild(cloneElement);
            cloneHtml = tempDiv.innerHTML;
        }
    }
    
    // Формируем HTML оверлея
    if (cloneHtml) {
        overlay.innerHTML = `
            <div class="tutorial-clone" style="position: fixed; top: 0; left: 0; z-index: 200003;">
                ${cloneHtml}
            </div>
            <div class="tutorial-tooltip" style="
                position: fixed;
                top: ${tooltipPosition.top};
                left: ${tooltipPosition.left};
                ${tooltipPosition.transform};
                max-width: 280px;
                width: 85%;
                z-index: 200004;
                background: linear-gradient(145deg, #fff5f0, #ffe8f0);
                border-radius: 48px;
                padding: 20px;
                text-align: center;
                border: 2px solid #ffd700;
                box-shadow: 0 20px 40px rgba(0,0,0,0.3);
                animation: slideUp 0.3s ease;
            ">
                <div style="font-size: 48px; margin-bottom: 12px;">${step.icon}</div>
                <h3 style="color: #e890b0; margin-bottom: 12px; font-size: 18px;">${step.title}</h3>
                <p style="color: #4a2a3b; font-size: 14px; line-height: 1.4; margin-bottom: 20px;">${step.text}</p>
                <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                    <button id="tutorialPrevBtn" class="tutorial-btn" style="
                        background: #f0e0ea;
                        color: #b87492;
                        border: none;
                        padding: 10px 20px;
                        border-radius: 40px;
                        font-weight: 600;
                        cursor: pointer;
                        ${currentStep === 0 ? 'opacity:0.5; pointer-events:none;' : ''}
                    ">← Назад</button>
                    <button id="tutorialNextBtn" class="tutorial-btn" style="
                        background: #e890b0;
                        color: white;
                        border: none;
                        padding: 10px 20px;
                        border-radius: 40px;
                        font-weight: 600;
                        cursor: pointer;
                    ">${currentStep === TUTORIAL_STEPS.length - 1 ? '✨ Завершить' : 'Далее →'}</button>
                </div>
                <div style="margin-top: 12px; font-size: 11px; color: #b87492;">
                    Шаг ${currentStep + 1} из ${TUTORIAL_STEPS.length}
                </div>
                <button id="tutorialSkipBtn" style="
                    background: none;
                    border: none;
                    color: #b87492;
                    font-size: 11px;
                    margin-top: 12px;
                    cursor: pointer;
                    text-decoration: underline;
                ">Пропустить обучение</button>
            </div>
        `;
    } else {
        overlay.innerHTML = `
            <div class="tutorial-tooltip" style="
                position: fixed;
                top: ${tooltipPosition.top};
                left: ${tooltipPosition.left};
                ${tooltipPosition.transform};
                max-width: 280px;
                width: 85%;
                z-index: 200004;
                background: linear-gradient(145deg, #fff5f0, #ffe8f0);
                border-radius: 48px;
                padding: 20px;
                text-align: center;
                border: 2px solid #ffd700;
                box-shadow: 0 20px 40px rgba(0,0,0,0.3);
                animation: slideUp 0.3s ease;
            ">
                <div style="font-size: 48px; margin-bottom: 12px;">${step.icon}</div>
                <h3 style="color: #e890b0; margin-bottom: 12px; font-size: 18px;">${step.title}</h3>
                <p style="color: #4a2a3b; font-size: 14px; line-height: 1.4; margin-bottom: 20px;">${step.text}</p>
                <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                    <button id="tutorialPrevBtn" class="tutorial-btn" style="
                        background: #f0e0ea;
                        color: #b87492;
                        border: none;
                        padding: 10px 20px;
                        border-radius: 40px;
                        font-weight: 600;
                        cursor: pointer;
                        ${currentStep === 0 ? 'opacity:0.5; pointer-events:none;' : ''}
                    ">← Назад</button>
                    <button id="tutorialNextBtn" class="tutorial-btn" style="
                        background: #e890b0;
                        color: white;
                        border: none;
                        padding: 10px 20px;
                        border-radius: 40px;
                        font-weight: 600;
                        cursor: pointer;
                    ">${currentStep === TUTORIAL_STEPS.length - 1 ? '✨ Завершить' : 'Далее →'}</button>
                </div>
                <div style="margin-top: 12px; font-size: 11px; color: #b87492;">
                    Шаг ${currentStep + 1} из ${TUTORIAL_STEPS.length}
                </div>
                <button id="tutorialSkipBtn" style="
                    background: none;
                    border: none;
                    color: #b87492;
                    font-size: 11px;
                    margin-top: 12px;
                    cursor: pointer;
                    text-decoration: underline;
                ">Пропустить обучение</button>
            </div>
        `;
    }
    
    document.body.appendChild(overlay);
    
    // Обновляем позицию клона при ресайзе
    if (targetElement && step.position !== 'center' && cloneElement) {
        const updateClonePosition = () => {
            const cloneDiv = overlay.querySelector('.tutorial-clone');
            if (cloneDiv && targetElement && targetElement.isConnected) {
                const rect = targetElement.getBoundingClientRect();
                const cloneInner = cloneDiv.children[0];
                if (cloneInner) {
                    cloneInner.style.top = `${rect.top}px`;
                    cloneInner.style.left = `${rect.left}px`;
                    cloneInner.style.width = `${rect.width}px`;
                    cloneInner.style.height = `${rect.height}px`;
                }
            }
        };
        
        overlay._updateClone = updateClonePosition;
    }
    
    // Добавляем стили анимации
    if (!document.getElementById('tutorialStyles')) {
        const style = document.createElement('style');
        style.id = 'tutorialStyles';
        style.textContent = `
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes slideUp {
                from {
                    opacity: 0;
                    transform: translateY(20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
            @keyframes pulse {
                0%, 100% { transform: scale(1); opacity: 1; }
                50% { transform: scale(1.1); opacity: 0.9; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Обработчики кнопок
    const prevBtn = document.getElementById('tutorialPrevBtn');
    const nextBtn = document.getElementById('tutorialNextBtn');
    const skipBtn = document.getElementById('tutorialSkipBtn');
    
    if (prevBtn && currentStep > 0) {
        prevBtn.onclick = () => {
            currentStep--;
            showStep();
        };
    }
    
    if (nextBtn) {
        nextBtn.onclick = () => {
            if (currentStep === TUTORIAL_STEPS.length - 1) {
                finishTutorial();
            } else {
                currentStep++;
                showStep();
            }
        };
    }
    
    if (skipBtn) {
        skipBtn.onclick = () => {
            if (confirm('Пропустить обучение? Вы всегда можете пройти его заново в настройках.')) {
                finishTutorial();
            }
        };
    }
    
    // Обработка ресайза окна
    const handleResize = () => {
        if (resizeTimeout) clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (isActive) {
                if (overlay._updateClone) {
                    overlay._updateClone();
                }
                // Обновляем позицию подсказки
                const newTargetElement = getTargetElement(step);
                let newTooltipPosition;
                if (step.position === 'center' || !newTargetElement) {
                    newTooltipPosition = {
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        margin: '0'
                    };
                } else {
                    newTooltipPosition = calculateTooltipPosition(newTargetElement, step.position);
                }
                
                const tooltip = overlay.querySelector('.tutorial-tooltip');
                if (tooltip) {
                    tooltip.style.top = newTooltipPosition.top;
                    tooltip.style.left = newTooltipPosition.left;
                    if (newTooltipPosition.transform) {
                        tooltip.style.transform = newTooltipPosition.transform;
                    }
                }
            }
        }, 100);
    };
    
    window.addEventListener('resize', handleResize);
    overlay._resizeHandler = handleResize;
}

function finishTutorial() {
    isActive = false;
    const overlay = document.getElementById('tutorialOverlay');
    if (overlay) {
        if (overlay._resizeHandler) {
            window.removeEventListener('resize', overlay._resizeHandler);
        }
        overlay.remove();
    }
    
    if (resizeTimeout) {
        clearTimeout(resizeTimeout);
        resizeTimeout = null;
    }
    
    localStorage.setItem('murka_tutorial_shown', 'true');
    eventBus.emit('notification:show', '🎉 Обучение пройдено! Удачи с Муркой! 🎉');
    eventBus.emit('sound:play', 'reward');
}

export function resetTutorial() {
    localStorage.removeItem('murka_tutorial_shown');
    setTimeout(startTutorial, 300);
}

if (typeof window !== 'undefined') {
    window.resetTutorial = resetTutorial;
}