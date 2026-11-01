/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Procedural Web Audio Engine
 * Real-time synthesis with zero external audio assets and zero external tokens.
 */

class AudioEngine {
    private ctx: AudioContext | null = null;
    private enabled: boolean = true;

    init() {
        if (!this.ctx) {
            try {
                this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            } catch (e) {
                console.warn('Web Audio API not supported', e);
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setEnabled(enabled: boolean) {
        this.enabled = enabled;
    }

    get isEnabled() {
        return this.enabled;
    }

    playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1) {
        if (!this.enabled || !this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            
            gain.gain.setValueAtTime(vol, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch (e) { /* ignore */ }
    }

    playClick() {
        this.playTone(600, 'sine', 0.05, 0.1);
    }

    playHover() {
        this.playTone(400, 'sine', 0.05, 0.05);
    }

    playSwipe(velocity: number) {
        if (!this.enabled || !this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = 'triangle';
            const startFreq = 200 + Math.min(Math.abs(velocity) * 2, 800);
            osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.3);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(2000, this.ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.3);

            const vol = Math.max(0.001, Math.min(Math.abs(velocity) / 500, 0.2));
            gain.gain.setValueAtTime(vol, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.3);
        } catch (e) { /* ignore */ }
    }

    playMilestone() {
        if (!this.enabled || !this.ctx) return;
        this.playTone(440, 'sine', 0.1, 0.1);
        setTimeout(() => this.playTone(554.37, 'sine', 0.1, 0.1), 100);
        setTimeout(() => this.playTone(659.25, 'sine', 0.3, 0.1), 200);
    }

    playJam() {
        this.playTone(150, 'square', 0.3, 0.15);
    }

    playGameOver() {
        if (!this.enabled || !this.ctx) return;
        this.playTone(300, 'sawtooth', 0.2, 0.1);
        setTimeout(() => this.playTone(250, 'sawtooth', 0.3, 0.1), 200);
        setTimeout(() => this.playTone(200, 'sawtooth', 0.5, 0.1), 400);
    }

    playSuccess() {
        if (!this.enabled || !this.ctx) return;
        this.playTone(523.25, 'sine', 0.1, 0.1);
        setTimeout(() => this.playTone(659.25, 'sine', 0.1, 0.1), 100);
        setTimeout(() => this.playTone(783.99, 'sine', 0.1, 0.1), 200);
        setTimeout(() => this.playTone(1046.50, 'sine', 0.3, 0.1), 300);
    }

    playTick() {
        this.playTone(800, 'sine', 0.05, 0.02);
    }

    /**
     * Sónico de advertencia Anticheat (Multitouch / Scrubbing violation)
     */
    playAnticheatAlarm() {
        if (!this.enabled || !this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, this.ctx.currentTime);
            osc.frequency.setValueAtTime(110, this.ctx.currentTime + 0.08);
            osc.frequency.setValueAtTime(220, this.ctx.currentTime + 0.16);

            gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.28);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.28);
        } catch (e) { /* ignore */ }
    }

    /**
     * Sónico de Boost Pad (Procedural PCG)
     */
    playBoostPad() {
        if (!this.enabled || !this.ctx) return;
        this.playTone(587.33, 'triangle', 0.08, 0.12);
        setTimeout(() => this.playTone(880, 'sine', 0.18, 0.15), 60);
    }

    /**
     * Sónico de Terreno Gravilla (High Drag)
     */
    playGravelDrag() {
        if (!this.enabled || !this.ctx) return;
        this.playTone(90, 'sawtooth', 0.12, 0.08);
    }

    /**
     * Chime armónico de Flow State óptimo (DDA)
     */
    playFlowChime() {
        if (!this.enabled || !this.ctx) return;
        this.playTone(880, 'sine', 0.15, 0.06);
        setTimeout(() => this.playTone(1174.66, 'sine', 0.25, 0.06), 80);
    }
}

export const audio = new AudioEngine();
