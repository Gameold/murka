// ============================================
// js/00-config/assets.js
// ПУТИ К КАРТИНКАМ (для AssetLoader)
// ============================================

export const IMAGES = {
    // Питомцы
    pets: {
        // Базовые (без предметов)
        kitten: './static/images/pets/default/kitten.png',
        grown: './static/images/pets/default/grown.png',
        handsome: './static/images/pets/default/handsome.png',
        royal: './static/images/pets/default/royal.png',
        legendary: './static/images/pets/default/legendary.png',
        
        // Состояния
        sleep: './static/images/pets/states/sleep.png',
        sick: './static/images/pets/states/sick.png',
        dead: './static/images/pets/states/dead.png',
        
        // Скины (задел на будущее)
        skins: {},
        
        // ============================================
        // КОМБИНАЦИИ: уровень_аксессуар_мебель_декор_умное
        // ============================================
         combos: {
            // ============================================
            // КОТЁНОК (kitten)
            // ============================================
            'kitten_bed': './static/images/pets/combos/kitten_bed.png',
            'kitten_glasses': './static/images/pets/combos/kitten_glasses.png',
            'kitten_glasses_bed': './static/images/pets/combos/kitten_glasses_bed.png',
            'kitten_hat': './static/images/pets/combos/kitten_hat.png',
            'kitten_hat_bed': './static/images/pets/combos/kitten_hat_bed.png',
            'kitten_scarf': './static/images/pets/combos/kitten_scarf.png',
            'kitten_scarf_bed': './static/images/pets/combos/kitten_scarf_bed.png',
            'kitten_crown': './static/images/pets/combos/kitten_crown.png',
            'kitten_crown_bed': './static/images/pets/combos/kitten_crown_bed.png',
            'kitten_pillow': './static/images/pets/combos/kitten_pillow.png',
            'kitten_house': './static/images/pets/combos/kitten_house.png',
            'kitten_cactus': './static/images/pets/combos/kitten_cactus.png',
            'kitten_plant': './static/images/pets/combos/kitten_plant.png',
            'kitten_toy': './static/images/pets/combos/kitten_toy.png',
            'kitten_shelf': './static/images/pets/combos/kitten_shelf.png',
            'kitten_picture': './static/images/pets/combos/kitten_picture.png',
            
            // ============================================
            // ПОДРОС (grown)
            // ============================================
            'grown_bed': './static/images/pets/combos/grown_bed.png',
            'grown_glasses': './static/images/pets/combos/grown_glasses.png',
            'grown_glasses_bed': './static/images/pets/combos/grown_glasses_bed.png',
            'grown_hat': './static/images/pets/combos/grown_hat.png',
            'grown_hat_bed': './static/images/pets/combos/grown_hat_bed.png',
            'grown_scarf': './static/images/pets/combos/grown_scarf.png',
            'grown_scarf_bed': './static/images/pets/combos/grown_scarf_bed.png',
            'grown_crown': './static/images/pets/combos/grown_crown.png',
            'grown_crown_bed': './static/images/pets/combos/grown_crown_bed.png',
            'grown_pillow': './static/images/pets/combos/grown_pillow.png',
            'grown_house': './static/images/pets/combos/grown_house.png',
            'grown_cactus': './static/images/pets/combos/grown_cactus.png',
            'grown_plant': './static/images/pets/combos/grown_plant.png',
            'grown_toy': './static/images/pets/combos/grown_toy.png',
            'grown_shelf': './static/images/pets/combos/grown_shelf.png',
            'grown_picture': './static/images/pets/combos/grown_picture.png',
            
            // ============================================
            // КРАСАВЧИК (handsome)
            // ============================================
            'handsome_bed': './static/images/pets/combos/handsome_bed.png',
            'handsome_glasses': './static/images/pets/combos/handsome_glasses.png',
            'handsome_glasses_bed': './static/images/pets/combos/handsome_glasses_bed.png',
            'handsome_hat': './static/images/pets/combos/handsome_hat.png',
            'handsome_hat_bed': './static/images/pets/combos/handsome_hat_bed.png',
            'handsome_scarf': './static/images/pets/combos/handsome_scarf.png',
            'handsome_scarf_bed': './static/images/pets/combos/handsome_scarf_bed.png',
            'handsome_crown': './static/images/pets/combos/handsome_crown.png',
            'handsome_crown_bed': './static/images/pets/combos/handsome_crown_bed.png',
            'handsome_pillow': './static/images/pets/combos/handsome_pillow.png',
            'handsome_house': './static/images/pets/combos/handsome_house.png',
            'handsome_cactus': './static/images/pets/combos/handsome_cactus.png',
            'handsome_plant': './static/images/pets/combos/handsome_plant.png',
            'handsome_toy': './static/images/pets/combos/handsome_toy.png',
            'handsome_shelf': './static/images/pets/combos/handsome_shelf.png',
            'handsome_picture': './static/images/pets/combos/handsome_picture.png',
            
            // ============================================
            // КОРОЛЕВСКИЙ (royal)
            // ============================================
            'royal_bed': './static/images/pets/combos/royal_bed.png',
            'royal_glasses': './static/images/pets/combos/royal_glasses.png',
            'royal_glasses_bed': './static/images/pets/combos/royal_glasses_bed.png',
            'royal_hat': './static/images/pets/combos/royal_hat.png',
            'royal_hat_bed': './static/images/pets/combos/royal_hat_bed.png',
            'royal_scarf': './static/images/pets/combos/royal_scarf.png',
            'royal_scarf_bed': './static/images/pets/combos/royal_scarf_bed.png',
            'royal_crown': './static/images/pets/combos/royal_crown.png',
            'royal_crown_bed': './static/images/pets/combos/royal_crown_bed.png',
            'royal_pillow': './static/images/pets/combos/royal_pillow.png',
            'royal_house': './static/images/pets/combos/royal_house.png',
            'royal_cactus': './static/images/pets/combos/royal_cactus.png',
            'royal_plant': './static/images/pets/combos/royal_plant.png',
            'royal_toy': './static/images/pets/combos/royal_toy.png',
            'royal_shelf': './static/images/pets/combos/royal_shelf.png',
            'royal_picture': './static/images/pets/combos/royal_picture.png',
            
            // ============================================
            // ЛЕГЕНДАРНЫЙ (legendary)
            // ============================================
            'legendary_bed': './static/images/pets/combos/legendary_bed.png',
            'legendary_glasses': './static/images/pets/combos/legendary_glasses.png',
            'legendary_glasses_bed': './static/images/pets/combos/legendary_glasses_bed.png',
            'legendary_hat': './static/images/pets/combos/legendary_hat.png',
            'legendary_hat_bed': './static/images/pets/combos/legendary_hat_bed.png',
            'legendary_scarf': './static/images/pets/combos/legendary_scarf.png',
            'legendary_scarf_bed': './static/images/pets/combos/legendary_scarf_bed.png',
            'legendary_crown': './static/images/pets/combos/legendary_crown.png',
            'legendary_crown_bed': './static/images/pets/combos/legendary_crown_bed.png',
            'legendary_pillow': './static/images/pets/combos/legendary_pillow.png',
            'legendary_house': './static/images/pets/combos/legendary_house.png',
            'legendary_cactus': './static/images/pets/combos/legendary_cactus.png',
            'legendary_plant': './static/images/pets/combos/legendary_plant.png',
            'legendary_toy': './static/images/pets/combos/legendary_toy.png',
            'legendary_shelf': './static/images/pets/combos/legendary_shelf.png',
            'legendary_picture': './static/images/pets/combos/legendary_picture.png'
        
		}
		},
    
    // Аксессуары (для магазина)
    accessories: {
        hat: './static/images/accessories/hat.png',
        glasses: './static/images/accessories/glasses.png',
        scarf: './static/images/accessories/scarf.png',
        crown: './static/images/accessories/crown.png'
    },
    
    // Мебель (справа)
    furniture: {
        bed: './static/images/furniture/bed.png',
        pillow: './static/images/furniture/pillow.png',
        house: './static/images/furniture/house.png'
    },
    
    // Декор (слева)
    decor: {
        cactus: './static/images/decor/cactus.png',
        plant: './static/images/decor/plant.png',
        toy: './static/images/decor/toy.png'
    },
    
    // Умные вещи (сверху)
    smart: {
        shelf: './static/images/smart/shelf.png',
        clock: './static/images/smart/clock.png',
        picture: './static/images/smart/picture.png'
    },
    
    // Подарки
    gifts: {
        fish: './static/images/gifts/fish.png',
        mouse: './static/images/gifts/mouse.png',
        ball: './static/images/gifts/ball.png'
    },
    
    // UI элементы
    ui: {
        gem: './static/images/ui/icons/gem.png',
        chest: './static/images/ui/icons/chest.png',
        chestOpen: './static/images/ui/icons/chest_open.png',
        star: './static/images/ui/icons/star.png',
        lock: './static/images/ui/icons/lock.png'
    },
    
    // Анимации (GIF)
    animations: {
        confetti: './static/images/animations/confetti.gif',
        sparkle: './static/images/animations/sparkle.gif',
        stars: './static/images/animations/stars.gif'
    }
};

// Fallback эмодзи на случай, если картинка не загрузилась
export const FALLBACK_EMOJIS = {
    kitten: '🐱',
    grown: '😺',
    handsome: '😸',
    royal: '😻',
    legendary: '😺🌟',
    sleep: '💤😴💤',
    sick: '😷🐱',
    dead: '💀😿💀'
};