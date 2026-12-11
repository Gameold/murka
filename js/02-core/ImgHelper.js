// ============================================
// js/02-core/ImgHelper.js
// ЕДИНЫЙ ХЕЛПЕР: КАРТИНКА ИЛИ ЭМОДЗИ (FALLBACK)
// ============================================

/**
 * Возвращает HTML: <img> если путь есть и файл загрузился, иначе эмодзи.
 * @param {string|null} imagePath - путь к PNG (из IMAGES)
 * @param {string} emoji - fallback-эмодзи
 * @param {number} size - размер в px
 * @param {string} alt - alt-текст
 * @returns {string} HTML-строка
 */
export function imgOrEmoji(imagePath, emoji, size = 48, alt = '') {
    const emojiFallback = `<span style="font-size:${size}px; line-height:1; display:inline-block;">${emoji || '🐱'}</span>`;
    
    if (!imagePath) {
        return emojiFallback;
    }
    
    // Экранируем кавычки для onerror
    const safeFallback = emojiFallback.replace(/'/g, '&#39;').replace(/"/g, '&quot;');
    
    return `<img src="${imagePath}" alt="${alt}" style="width:${size}px; height:${size}px; object-fit:contain; display:inline-block; vertical-align:middle;" onerror="this.style.display='none'; this.insertAdjacentHTML('afterend','${safeFallback}')">`;
}