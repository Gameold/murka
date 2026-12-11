// ============================================
// js/06-effects/Confetti.js
// КОНФЕТТИ (canvas) — С ПОДДЕРЖКОЙ RESIZE
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let canvas = null;
let ctx = null;
let particles = [];
let active = false;
let animationId = null;
let resizeTimeout = null;

// Конфигурация
const CONFIG = {
    PARTICLE_COUNT: 100,
    DURATION: 2000,        // 2 секунды
    GRAVITY: 0.2,
    COLORS: ['#ff99cc', '#ffcc99', '#99ffcc', '#ffb3ba', '#c5e99b', '#ffd700', '#ff6b6b', '#e890b0']
};

export function initConfetti() {
    canvas = document.getElementById('confettiCanvas');
    if (!canvas) {
        console.warn('❌ confettiCanvas не найден в DOM');
        return;
    }
    
    ctx = canvas.getContext('2d');
    resizeCanvas();
    
    // Подписка на события
    window.addEventListener('resize', handleResize);
    eventBus.on('confetti:start', startConfetti);
    
    console.log('✅ Конфетти инициализировано');
}

// ========== ОБРАБОТКА RESIZE ==========

function handleResize() {
    // Очищаем предыдущий таймаут
    if (resizeTimeout) {
        clearTimeout(resizeTimeout);
    }
    
    // Если конфетти активны — останавливаем их
    if (active) {
        stopConfetti();
    }
    
    // Обновляем размер canvas с задержкой (для производительности)
    resizeTimeout = setTimeout(() => {
        resizeCanvas();
        
        // Если нужна реакция на ресайз — можно перезапустить эффект
        // Но обычно это не требуется, так как конфетти уже остановлены
    }, 150);
}

function resizeCanvas() {
    if (!canvas) return;
    
    // Сохраняем старые размеры для логирования
    const oldWidth = canvas.width;
    const oldHeight = canvas.height;
    
    // Устанавливаем новые размеры
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Очищаем canvas
    if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    
    // Если были активные частицы — пересоздаём их с новыми координатами
    if (active && particles.length > 0) {
        // Пересчитываем позиции частиц относительно новых размеров
        const widthRatio = canvas.width / (oldWidth || canvas.width);
        const heightRatio = canvas.height / (oldHeight || canvas.height);
        
        for (const p of particles) {
            if (widthRatio !== 1) p.x = p.x * widthRatio;
            if (heightRatio !== 1) p.y = p.y * heightRatio;
        }
    }
    
    console.log(`📐 Canvas resized: ${oldWidth}x${oldHeight} → ${canvas.width}x${canvas.height}`);
}

// ========== ЗАПУСК КОНФЕТТИ ==========

export function startConfetti(duration = CONFIG.DURATION) {
    if (!canvas || !ctx) {
        // Если canvas не инициализирован, пробуем ещё раз
        initConfetti();
        if (!canvas || !ctx) {
            console.warn('❌ Не удалось инициализировать конфетти');
            return;
        }
    }
    
    // Останавливаем текущие конфетти
    if (active) {
        stopConfetti();
    }
	  eventBus.emit('sound:play', 'confetti');
    
    // Обновляем размер canvas перед созданием частиц
    resizeCanvas();
    
    // Создаём новые частицы
    createParticles();
    
    active = true;
    animate();
    
    // Автоматическая остановка через заданное время
    setTimeout(() => {
        if (active) {
            stopConfetti();
        }
    }, duration);
}

// ========== СОЗДАНИЕ ЧАСТИЦ ==========

function createParticles() {
    if (!canvas) return;
    
    particles = [];
    
    for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: canvas.height + 5 + Math.random() * 50,
            size: Math.random() * 8 + 3,
            speedY: -Math.random() * 8 - 5,
            speedX: (Math.random() - 0.5) * 4,
            color: CONFIG.COLORS[Math.floor(Math.random() * CONFIG.COLORS.length)],
            rot: Math.random() * 360,
            spin: (Math.random() - 0.5) * 15,
            alpha: 1
        });
    }
}

// ========== АНИМАЦИЯ ==========

function animate() {
    if (!active || !ctx || !canvas) return;
    
    // Очищаем canvas (с сохранением прозрачности)
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    let alive = false;
    
    for (const p of particles) {
        // Обновляем позицию
        p.x += p.speedX;
        p.y += p.speedY;
        p.speedY += CONFIG.GRAVITY;
        p.rot += p.spin;
        
        // Уменьшаем прозрачность при приближении к краю
        if (p.y > canvas.height - 50) {
            p.alpha -= 0.02;
        }
        
        // Проверяем, жива ли частица
        if (p.y < canvas.height + 100 && p.y > -100 && p.alpha > 0) {
            alive = true;
        }
        
        // Рисуем частицу
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot * Math.PI / 180);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
    }
    
    if (alive) {
        animationId = requestAnimationFrame(animate);
    } else {
        stopConfetti();
    }
}

// ========== ОСТАНОВКА КОНФЕТТИ ==========

export function stopConfetti() {
    active = false;
    
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    
    if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    
    particles = [];
}

// ========== БЫСТРЫЙ ТЕСТ (ДЛЯ КОНСОЛИ) ==========

export function testConfetti() {
    startConfetti(1500);
    console.log('🎉 Тестовые конфетти запущены!');
}

// ========== ОЧИСТКА ПРИ ВЫХОДЕ ==========

export function destroyConfetti() {
    stopConfetti();
    
    if (resizeTimeout) {
        clearTimeout(resizeTimeout);
        resizeTimeout = null;
    }
    
    window.removeEventListener('resize', handleResize);
    
    if (canvas && canvas.parentNode) {
        canvas.remove();
    }
    
    canvas = null;
    ctx = null;
    
    console.log('🧹 Конфетти уничтожены');
}

// ========== ГЛОБАЛЬНЫЙ ДОСТУП ДЛЯ КОНСОЛИ ==========

if (typeof window !== 'undefined') {
    window.startConfetti = startConfetti;
    window.stopConfetti = stopConfetti;
    window.testConfetti = testConfetti;
    window.initConfetti = initConfetti;
}