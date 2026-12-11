// ============================================
// js/02-core/SoundManager.js
// УПРАВЛЕНИЕ ЗВУКАМИ + СИНТЕЗ (FALLBACK)
// ============================================

import { eventBus } from './EventBus.js';

class SoundManager {
    constructor() {
        this._sounds = new Map();
        this._queue = [];
        this._isPlaying = false;
        this._enabled = true;
        this._volume = 0.7;
        this._audioContext = null;
        this._isInitialized = false;
        this._currentSource = null;
        
        this._registerSounds();
        
        eventBus.on('sound:play', (soundName) => this.play(soundName));
        eventBus.on('sound:toggle', (enabled) => this.setEnabled(enabled));
        eventBus.on('sound:volume', (volume) => this.setVolume(volume));
        
        this._initOnFirstInteraction();
    }

    _registerSounds() {
        const soundMap = {
            // Питомец
            meow: { url: './static/sounds/meow.mp3', volume: 0.5, synth: { freqs: [600, 750], duration: 0.25, type: 'sine' } },
            meow_happy: { url: './static/sounds/meow_happy.mp3', volume: 0.6, synth: { freqs: [700, 900, 850], duration: 0.25, type: 'sine' } },
            meow_sad: { url: './static/sounds/meow_sad.mp3', volume: 0.4, synth: { freqs: [400, 300, 250], duration: 0.35, type: 'sine' } },
            eat: { url: './static/sounds/eat.mp3', volume: 0.4, synth: { freqs: [300, 250, 200], duration: 0.15, type: 'square' } },
            play: { url: './static/sounds/play.mp3', volume: 0.5, synth: { freqs: [500, 700, 900, 800], duration: 0.2, type: 'sine' } },
            
            // Действия
            click: { url: './static/sounds/click.mp3', volume: 0.3, synth: { freqs: [800], duration: 0.05, type: 'sine' } },
            equip: { url: './static/sounds/equip.mp3', volume: 0.4, synth: { freqs: [900, 1200], duration: 0.12, type: 'sine' } },
            reward: { url: './static/sounds/reward.mp3', volume: 0.6, synth: { freqs: [523, 659, 784, 1047], duration: 0.35, type: 'sine' } },
            levelup: { url: './static/sounds/levelup.mp3', volume: 0.7, synth: { freqs: [523, 659, 784, 1047, 1319], duration: 0.45, type: 'sine' } },
            
            // Гача
            spin: { url: './static/sounds/spin.mp3', volume: 0.4, synth: { freqs: [600, 700, 800, 700, 600, 500], duration: 0.25, type: 'triangle' } },
            win: { url: './static/sounds/win.mp3', volume: 0.7, synth: { freqs: [523, 659, 784, 1047, 784, 1047], duration: 0.5, type: 'sine' } },
            win_legendary: { url: './static/sounds/win_legendary.mp3', volume: 0.8, synth: { freqs: [523, 659, 784, 1047, 1319, 1568, 1319], duration: 0.6, type: 'sine' } },
            
            // Праздник
            confetti: { url: './static/sounds/confetti.mp3', volume: 0.5, synth: { freqs: [784, 880, 988, 1047], duration: 0.3, type: 'sine' } },
            
            // Грустные
            death: { url: './static/sounds/death.mp3', volume: 0.5, synth: { freqs: [400, 350, 300, 250], duration: 0.6, type: 'triangle' } },
            sick: { url: './static/sounds/sick.mp3', volume: 0.4, synth: { freqs: [200, 180], duration: 0.25, type: 'triangle' } },
            error: { url: './static/sounds/error.mp3', volume: 0.4, synth: { freqs: [200, 150], duration: 0.2, type: 'sawtooth' } },
            
            // Состояния
            sleep: { url: './static/sounds/sleep.mp3', volume: 0.3, synth: { freqs: [400, 300, 200], duration: 0.4, type: 'sine' } },
            wakeup: { url: './static/sounds/wakeup.mp3', volume: 0.5, synth: { freqs: [500, 700, 900], duration: 0.3, type: 'sine' } },
            
            // Фон
            background: { url: './static/sounds/background.mp3', volume: 0.2, type: 'loop' }
        };
        
        for (const [name, config] of Object.entries(soundMap)) {
            this._sounds.set(name, config);
        }
    }

    _initOnFirstInteraction() {
        const init = () => {
            if (this._isInitialized) return;
            this._initAudioContext();
            this._isInitialized = true;
            
            document.removeEventListener('touchstart', init);
            document.removeEventListener('click', init);
        };
        
        document.addEventListener('touchstart', init);
        document.addEventListener('click', init);
    }

    _initAudioContext() {
        try {
            this._audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported');
            this._enabled = false;
        }
    }

    async _loadSound(soundName) {
        const config = this._sounds.get(soundName);
        if (!config || config._buffer) return config._buffer;
        if (config._failed) return null;
        
        try {
            const response = await fetch(config.url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this._audioContext.decodeAudioData(arrayBuffer);
            config._buffer = audioBuffer;
            return audioBuffer;
        } catch (e) {
            console.warn(`[Sound] ${soundName} → синтез (файл не загружен)`);
            config._failed = true;
            return null;
        }
    }

    play(soundName) {
        if (!this._enabled) return;
        if (!this._audioContext) return;
        
        const config = this._sounds.get(soundName);
        if (!config) return;
        
        // ✅ Защита от спама (для click)
        if (soundName === 'click') {
            const now = Date.now();
            if (!this._lastClickTime) this._lastClickTime = 0;
            if (now - this._lastClickTime < 100) return;
            this._lastClickTime = now;
        }
        if (config.type === 'loop') {
            this._playLoop(soundName);
            return;
        }
        
        if (this._currentSource) {
            try { this._currentSource.stop(); } catch (e) {}
            this._currentSource = null;
        }
        
        this._queue = [];
        this._isPlaying = false;
        this._queue.push(soundName);
        this._processQueue();
    }

    async _processQueue() {
        if (this._isPlaying || this._queue.length === 0) return;
        
        this._isPlaying = true;
        const soundName = this._queue.shift();
        const config = this._sounds.get(soundName);
        
        if (!config) {
            this._isPlaying = false;
            this._processQueue();
            return;
        }
        
        let buffer = config._buffer;
        if (!buffer && !config._failed) {
            buffer = await this._loadSound(soundName);
        }
        
        if (buffer) {
            this._playBuffer(buffer, config.volume);
        } else {
            this._playSynth(soundName, config);
        }
        
        const duration = (config.synth?.duration || 0.3) * 1000 + 200;
        setTimeout(() => {
            this._isPlaying = false;
            this._processQueue();
        }, duration);
    }

    _playBuffer(buffer, volume) {
        if (!this._audioContext) return;
        
        const source = this._audioContext.createBufferSource();
        const gainNode = this._audioContext.createGain();
        
        source.buffer = buffer;
        source.connect(gainNode);
        gainNode.connect(this._audioContext.destination);
        gainNode.gain.value = volume * this._volume;
        
        if (this._audioContext.state === 'suspended') {
            this._audioContext.resume();
        }
        
        source.start();
        this._currentSource = source;
        
        source.onended = () => {
            if (this._currentSource === source) this._currentSource = null;
        };
    }

    _playSynth(soundName, config) {
        if (!this._audioContext) return;
        
        const synth = config.synth || { freqs: [440], duration: 0.1, type: 'sine' };
        const freqs = synth.freqs || [440];
        const duration = synth.duration || 0.1;
        const waveType = synth.type || 'sine';
        
        const ctx = this._audioContext;
        const now = ctx.currentTime;
        const noteDuration = duration / freqs.length;
        
        if (ctx.state === 'suspended') {
            ctx.resume();
        }
        
        freqs.forEach((freq, index) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.type = waveType;
            osc.frequency.value = freq;
            
            const startTime = now + index * noteDuration;
            const endTime = startTime + noteDuration;
            
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime((config.volume || 0.5) * this._volume, startTime + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, endTime);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.start(startTime);
            osc.stop(endTime);
        });
    }

    _playLoop(soundName) {
        if (this._loopSource) {
            try { this._loopSource.stop(); } catch (e) {}
        }
        
        const config = this._sounds.get(soundName);
        if (!config || !config._buffer) {
            this._loadSound(soundName).then(buffer => {
                if (buffer) this._startLoop(buffer, config.volume);
            });
        } else {
            this._startLoop(config._buffer, config.volume);
        }
    }

    _startLoop(buffer, volume) {
        if (!this._audioContext) return;
        
        const source = this._audioContext.createBufferSource();
        const gainNode = this._audioContext.createGain();
        
        source.buffer = buffer;
        source.loop = true;
        source.connect(gainNode);
        gainNode.connect(this._audioContext.destination);
        
        gainNode.gain.value = volume * this._volume;
        
        if (this._audioContext.state === 'suspended') {
            this._audioContext.resume();
        }
        
        source.start();
        this._loopSource = source;
    }

    stopBackground() {
        if (this._loopSource) {
            try { this._loopSource.stop(); } catch (e) {}
            this._loopSource = null;
        }
    }

    setEnabled(enabled) {
        this._enabled = enabled;
        if (!enabled) {
            this.stopBackground();
            this._queue = [];
            this._isPlaying = false;
        } else if (this._audioContext && this._audioContext.state === 'suspended') {
            this._audioContext.resume();
        }
    }

    setVolume(volume) {
        this._volume = Math.max(0, Math.min(1, volume));
    }

    getVolume() {
        return this._volume;
    }

    isEnabled() {
        return this._enabled;
    }
}

export const soundManager = new SoundManager();