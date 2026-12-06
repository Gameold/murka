// ============================================
// js/05-ui/components/PetAvatar.js
// КОМПОНЕНТ АВАТАРА ПИТОМЦА
// ============================================

import { eventBus } from '../../02-core/EventBus.js';
import { IMAGES } from '../../../00-config/assets.js';

export class PetAvatar {
    constructor(options = {}) {
        this.level = options.level || 'kitten';
        this.isSleeping = options.isSleeping || false;
        this.isSick = options.isSick || false;
        this.isDead = options.isDead || false;
        this.accessory = options.accessory || null;
        this.onClick = options.onClick || null;
        this.size = options.size || 'large'; // small, medium, large
        
        this.element = null;
        this.imgElement = null;
        this.accessoryElement = null;
    }
    
    render() {
        this.element = document.createElement('div');
        this.element.className = `pet-avatar-container pet-avatar-${this.size}`;
        
        // Аватар
        this.imgElement = document.createElement('div');
        this.imgElement.className = 'pet-avatar';
        this.updateAvatar();
        
        // Аксессуар
        this.accessoryElement = document.createElement('div');
        this.accessoryElement.className = 'accessory-on-pet';
        this.updateAccessory();
        
        this.element.appendChild(this.imgElement);
        this.element.appendChild(this.accessoryElement);
        
        if (this.onClick) {
            this.element.addEventListener('click', this.onClick);
        }
        
        return this.element;
    }
    
    updateAvatar() {
        if (!this.imgElement) return;
        
        if (this.isDead) {
            this.imgElement.innerHTML = '💀😿💀';
            this.imgElement.className = 'pet-avatar dead';
        } else if (this.isSleeping) {
            this.imgElement.innerHTML = '💤😴💤';
            this.imgElement.className = 'pet-avatar sleeping';
        } else if (this.isSick) {
            this.imgElement.innerHTML = '😷🐱';
            this.imgElement.className = 'pet-avatar sick';
        } else {
            const imgSrc = IMAGES.pets[this.level];
            if (imgSrc) {
                this.imgElement.innerHTML = `<img src="${imgSrc}" alt="Мурка" class="pet-avatar-img">`;
                this.imgElement.className = 'pet-avatar with-image';
            } else {
                const emojis = { kitten: '🐱', grown: '😺', handsome: '😸', royal: '😻', legendary: '😺🌟' };
                this.imgElement.innerHTML = emojis[this.level] || '🐱';
                this.imgElement.className = 'pet-avatar emoji';
            }
        }
    }
    
    updateAccessory() {
        if (!this.accessoryElement) return;
        
        if (this.accessory && IMAGES.accessories[this.accessory]) {
            this.accessoryElement.innerHTML = `<img src="${IMAGES.accessories[this.accessory]}" alt="аксессуар" class="accessory-img">`;
        } else if (this.accessory) {
            const accessoryEmojis = { hat: '🎀', glasses: '👓', scarf: '🧣', crown: '👑' };
            this.accessoryElement.innerHTML = accessoryEmojis[this.accessory] || '';
        } else {
            this.accessoryElement.innerHTML = '';
        }
    }
    
    setState({ level, isSleeping, isSick, isDead, accessory }) {
        if (level !== undefined) this.level = level;
        if (isSleeping !== undefined) this.isSleeping = isSleeping;
        if (isSick !== undefined) this.isSick = isSick;
        if (isDead !== undefined) this.isDead = isDead;
        if (accessory !== undefined) this.accessory = accessory;
        
        this.updateAvatar();
        this.updateAccessory();
    }
    
    destroy() {
        if (this.element && this.onClick) {
            this.element.removeEventListener('click', this.onClick);
        }
        this.element = null;
        this.imgElement = null;
        this.accessoryElement = null;
    }
}