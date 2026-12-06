// ============================================
// js/06-effects/Weather.js
// ПОГОДА (дождь, снег)
// ============================================

import { eventBus } from '../02-core/EventBus.js';

let activeWeather = null;
let weatherInterval = null;

export function initWeather() {
    eventBus.on('weather:set', (type) => setWeather(type));
    eventBus.on('weather:clear', clearWeather);
}

function setWeather(type) {
    clearWeather();
    
    if (type === 'rain') {
        startRain();
    } else if (type === 'snow') {
        startSnow();
    } else if (type === 'stars') {
        startStars();
    }
}

function startRain() {
    const canvas = document.createElement('canvas');
    canvas.id = 'weatherCanvas';
    canvas.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 100;
    `;
    document.body.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    let drops = [];
    
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        drops = [];
        for (let i = 0; i < 150; i++) {
            drops.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                length: Math.random() * 20 + 10,
                speed: Math.random() * 5 + 5
            });
        }
    }
    
    function draw() {
        if (!canvas.parentNode) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = 'rgba(100, 150, 200, 0.6)';
        ctx.lineWidth = 2;
        
        for (const drop of drops) {
            ctx.beginPath();
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x, drop.y + drop.length);
            ctx.stroke();
            
            drop.y += drop.speed;
            if (drop.y > canvas.height) {
                drop.y = -drop.length;
                drop.x = Math.random() * canvas.width;
            }
        }
        
        weatherInterval = requestAnimationFrame(draw);
    }
    
    window.addEventListener('resize', resize);
    resize();
    draw();
    
    activeWeather = { canvas, ctx, resizeHandler: resize, type: 'rain' };
}

function startSnow() {
    const canvas = document.createElement('canvas');
    canvas.id = 'weatherCanvas';
    canvas.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 100;
    `;
    document.body.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    let flakes = [];
    
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        flakes = [];
        for (let i = 0; i < 100; i++) {
            flakes.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 4 + 2,
                speed: Math.random() * 2 + 1,
                sway: Math.random() * Math.PI * 2
            });
        }
    }
    
    function draw() {
        if (!canvas.parentNode) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        
        for (const flake of flakes) {
            ctx.beginPath();
            ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
            ctx.fill();
            
            flake.y += flake.speed;
            flake.sway += 0.05;
            flake.x += Math.sin(flake.sway) * 0.5;
            
            if (flake.y > canvas.height) {
                flake.y = -flake.radius;
                flake.x = Math.random() * canvas.width;
            }
            if (flake.x > canvas.width) flake.x = 0;
            if (flake.x < 0) flake.x = canvas.width;
        }
        
        weatherInterval = requestAnimationFrame(draw);
    }
    
    window.addEventListener('resize', resize);
    resize();
    draw();
    
    activeWeather = { canvas, ctx, resizeHandler: resize, type: 'snow' };
}

function startStars() {
    const canvas = document.createElement('canvas');
    canvas.id = 'weatherCanvas';
    canvas.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 100;
    `;
    document.body.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    let stars = [];
    
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        stars = [];
        for (let i = 0; i < 200; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 2 + 1,
                alpha: Math.random() * 0.5 + 0.2,
                twinkle: Math.random() * Math.PI * 2
            });
        }
    }
    
    function draw() {
        if (!canvas.parentNode) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        for (const star of stars) {
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 200, ${star.alpha + Math.sin(star.twinkle) * 0.2})`;
            ctx.fill();
            star.twinkle += 0.02;
        }
        
        weatherInterval = requestAnimationFrame(draw);
    }
    
    window.addEventListener('resize', resize);
    resize();
    draw();
    
    activeWeather = { canvas, ctx, resizeHandler: resize, type: 'stars' };
}

function clearWeather() {
    if (weatherInterval) {
        cancelAnimationFrame(weatherInterval);
        weatherInterval = null;
    }
    
    if (activeWeather) {
        if (activeWeather.resizeHandler) {
            window.removeEventListener('resize', activeWeather.resizeHandler);
        }
        if (activeWeather.canvas) {
            activeWeather.canvas.remove();
        }
        activeWeather = null;
    }
    
    const existingCanvas = document.getElementById('weatherCanvas');
    if (existingCanvas) existingCanvas.remove();
}