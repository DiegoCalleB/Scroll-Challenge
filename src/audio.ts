/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Layered Procedural Web Audio Engine
 * Zero external assets, zero latency, tuned for tactile mobile arcade feel.
 */

class AudioEngine {
    private ctx: AudioContext | null = null;
    private noiseBuffer: AudioBuffer | null = null;
    private enabled: boolean = true;

    init() {
        if (!this.ctx) {
            try {
                const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                this.ctx = new AudioCtx();
                this.noiseBuffer = this.createNoiseBuffer(this.ctx);
            } catch (e) {
                console.warn('Web Audio API not supported', e);
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
        const bufferSize = ctx.sampleRate * 0.5;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    private ensureReady(): AudioContext | null {
        if (!this.enabled || !this.ctx) return null;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    setEnabled(enabled: boolean) {
        this.enabled = enabled;
    }

    get isEnabled() {
        return this.enabled;
    }

    playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1, delaySec: number = 0) {
        const ctx = this.ensureReady();
        if (!ctx) return;
        try {
            const t0 = ctx.currentTime + delaySec;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, t0);

            gain.gain.setValueAtTime(0.0001, t0);
            gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(t0);
            osc.stop(t0 + duration + 0.02);
        } catch (e) { /* ignore */ }
    }

    /** Crisp tactile mechanical UI tap */
    playClick() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        try {
            const t0 = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(760, t0);
            osc.frequency.exponentialRampToValueAtTime(280, t0 + 0.045);

            gain.gain.setValueAtTime(0.09, t0);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + 0.055);
        } catch (e) { /* ignore */ }
    }

    playHover() {
        this.playTone(520, 'sine', 0.035, 0.03);
    }

    /** Layered aerodynamic whoosh + turbine pulse scaled by flick velocity */
    playSwipe(velocity: number) {
        const ctx = this.ensureReady();
        if (!ctx) return;
        try {
            const t0 = ctx.currentTime;
            const speedNorm = Math.min(1, Math.abs(velocity) / 55);
            const dur = 0.18 + speedNorm * 0.22;

            // Layer 1: Filtered air whoosh
            if (this.noiseBuffer) {
                const noise = ctx.createBufferSource();
                noise.buffer = this.noiseBuffer;

                const bandpass = ctx.createBiquadFilter();
                bandpass.type = 'bandpass';
                bandpass.Q.setValueAtTime(2.2, t0);
                bandpass.frequency.setValueAtTime(550 + speedNorm * 1600, t0);
                bandpass.frequency.exponentialRampToValueAtTime(220, t0 + dur);

                const nGain = ctx.createGain();
                nGain.gain.setValueAtTime(0.001, t0);
                nGain.gain.linearRampToValueAtTime(0.06 + speedNorm * 0.14, t0 + 0.025);
                nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

                noise.connect(bandpass);
                bandpass.connect(nGain);
                nGain.connect(ctx.destination);
                noise.start(t0);
                noise.stop(t0 + dur + 0.02);
            }

            // Layer 2: Kinetic turbine pitch glide
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const filter = ctx.createBiquadFilter();

            osc.type = 'triangle';
            const startFreq = 180 + speedNorm * 560;
            osc.frequency.setValueAtTime(startFreq, t0);
            osc.frequency.exponentialRampToValueAtTime(62, t0 + dur);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1600 + speedNorm * 1400, t0);
            filter.frequency.exponentialRampToValueAtTime(180, t0 + dur);

            const vol = Math.max(0.015, 0.04 + speedNorm * 0.13);
            gain.gain.setValueAtTime(0.001, t0);
            gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            osc.start(t0);
            osc.stop(t0 + dur + 0.02);
        } catch (e) { /* ignore */ }
    }

    /** Crystalline ascending triad when breaking personal record live on track */
    playRecordBreak() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        this.playTone(587.33, 'sine', 0.16, 0.09, 0);
        this.playTone(880.0, 'sine', 0.18, 0.09, 0.06);
        this.playTone(1174.66, 'triangle', 0.34, 0.1, 0.12);
    }

    playMilestone() {
        this.playRecordBreak();
    }

    /** Pneumatic thermal hiss + brake lock thud */
    playJam() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        try {
            const t0 = ctx.currentTime;
            // Steam release hiss
            if (this.noiseBuffer) {
                const noise = ctx.createBufferSource();
                noise.buffer = this.noiseBuffer;
                const hp = ctx.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.setValueAtTime(1800, t0);
                const ng = ctx.createGain();
                ng.gain.setValueAtTime(0.14, t0);
                ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
                noise.connect(hp);
                hp.connect(ng);
                ng.connect(ctx.destination);
                noise.start(t0);
                noise.stop(t0 + 0.38);
            }
            // Low mechanical lock drop
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(175, t0);
            osc.frequency.exponentialRampToValueAtTime(55, t0 + 0.28);
            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(420, t0);
            g.gain.setValueAtTime(0.14, t0);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
            osc.connect(lp);
            lp.connect(g);
            g.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + 0.32);
        } catch (e) { /* ignore */ }
    }

    /** Tasteful soft low-pass cadence on regular run end */
    playGameOver() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        this.playTone(329.63, 'triangle', 0.18, 0.075, 0);
        this.playTone(261.63, 'triangle', 0.24, 0.07, 0.11);
        this.playTone(196.0, 'sine', 0.38, 0.08, 0.23);
    }

    /** Rich celebratory major-9th shimmer for New Record / Hole-in-One / Victory */
    playSuccess() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        this.playTone(523.25, 'sine', 0.22, 0.09, 0);
        this.playTone(659.25, 'sine', 0.22, 0.09, 0.07);
        this.playTone(783.99, 'sine', 0.24, 0.09, 0.14);
        this.playTone(1046.5, 'triangle', 0.42, 0.11, 0.21);
        this.playTone(1174.66, 'sine', 0.45, 0.06, 0.26);
    }

    /** Precision chronometer tick for 3-2-1 sprint countdown */
    playTick() {
        this.playTone(980, 'sine', 0.045, 0.065);
    }

    /** Tactile wooden/plastic peg click for Punishment Roulette spin */
    playRouletteTick() {
        this.playTone(640 + Math.random() * 140, 'triangle', 0.03, 0.055);
    }

    /** Subtle ready chime on match launch */
    playCountdownGo() {
        this.playTone(523.25, 'sine', 0.08, 0.05, 0);
        this.playTone(783.99, 'sine', 0.14, 0.06, 0.05);
    }

    /** Anticheat violation warning (short double low pulse) */
    playAnticheatAlarm() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        try {
            const t0 = ctx.currentTime;
            const osc = ctx.createOscillator();
            const lp = ctx.createBiquadFilter();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(210, t0);
            osc.frequency.setValueAtTime(140, t0 + 0.08);
            osc.frequency.setValueAtTime(210, t0 + 0.15);

            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(900, t0);

            gain.gain.setValueAtTime(0.13, t0);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);

            osc.connect(lp);
            lp.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + 0.26);
        } catch (e) { /* ignore */ }
    }

    playBoostPad() {
        this.playTone(587.33, 'triangle', 0.08, 0.1, 0);
        this.playTone(880, 'sine', 0.18, 0.11, 0.06);
    }

    playGravelDrag() {
        this.playTone(90, 'sawtooth', 0.12, 0.06);
    }

    playFlowChime() {
        this.playTone(880, 'sine', 0.14, 0.05, 0);
        this.playTone(1174.66, 'sine', 0.22, 0.05, 0.08);
    }

    /** Ascending pentatonic chime scaled by Endless Streak count */
    playStreakCombo(streakCount: number) {
        const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
        const idx = Math.min(scale.length - 1, Math.max(0, streakCount - 1));
        const base = scale[idx];
        this.playTone(base, 'triangle', 0.14, 0.09, 0);
        this.playTone(base * 1.25, 'sine', 0.24, 0.1, 0.06);
        if (streakCount >= 3) {
            this.playTone(base * 1.5, 'sine', 0.28, 0.07, 0.12);
        }
    }

    /** Crisp reward flourish for unlocking an achievement or daily mission */
    playMissionComplete() {
        this.playTone(659.25, 'sine', 0.12, 0.08, 0);
        this.playTone(987.77, 'sine', 0.16, 0.09, 0.07);
        this.playTone(1318.51, 'triangle', 0.28, 0.09, 0.14);
    }

    /** Authentic hollow golf cup rattle + drop clink when ball sinks in the hole */
    playGolfCupSink() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        this.playTone(340, 'triangle', 0.045, 0.12, 0);
        this.playTone(465, 'sine', 0.055, 0.11, 0.045);
        this.playTone(280, 'triangle', 0.08, 0.13, 0.095);
        this.playTone(784, 'sine', 0.18, 0.08, 0.14);
        this.playTone(1046.5, 'sine', 0.28, 0.09, 0.19);
    }

    /** Classic golf cup drop: hollow "cloc" as the ball hits the cup, then a rattle against its walls */
  playCupDrop() {
    const ctx = this.ensureReady();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;

      // Hollow knock: pitch-dropping sine as the ball strikes the cup bottom
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, t0);
      osc.frequency.exponentialRampToValueAtTime(82, t0 + 0.09);
      og.gain.setValueAtTime(0.22, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.13);

      // Plastic rattle: short bandpassed noise ticks, decaying against the cup walls
      if (this.noiseBuffer) {
        const ticks = [
          { at: 0.0, vol: 0.16, freq: 1900 },
          { at: 0.085, vol: 0.11, freq: 1500 },
          { at: 0.16, vol: 0.07, freq: 1200 },
          { at: 0.235, vol: 0.04, freq: 950 },
        ];
        for (const tick of ticks) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.setValueAtTime(6, t0 + tick.at);
          bp.frequency.setValueAtTime(tick.freq, t0 + tick.at);
          const g = ctx.createGain();
          g.gain.setValueAtTime(tick.vol, t0 + tick.at);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + tick.at + 0.045);
          src.connect(bp);
          bp.connect(g);
          g.connect(ctx.destination);
          src.start(t0 + tick.at);
          src.stop(t0 + tick.at + 0.06);
        }
      }

      // Faint high "tink" of the ball clipping the flagstick on its way in
      this.playTone(2093, 'sine', 0.07, 0.03, 0.01);
    } catch (e) { /* ignore */ }
  }

  /** Stadium golden bullseye chord for 100% dead-on target hit */
    playBullseye() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        this.playTone(523.25, 'triangle', 0.22, 0.1, 0);
        this.playTone(659.25, 'sine', 0.24, 0.1, 0.04);
        this.playTone(783.99, 'sine', 0.28, 0.1, 0.08);
        this.playTone(1046.5, 'triangle', 0.42, 0.12, 0.13);
        this.playTone(1567.98, 'sine', 0.45, 0.07, 0.18);
    }

    /** Subtle rising radar/heartbeat pulse as player glides close to target line */
    playTensionPulse(closeness: number) {
        const clamped = Math.max(0, Math.min(1, closeness));
        const freq = 220 + clamped * 440;
        this.playTone(freq, 'sine', 0.065, 0.032 + clamped * 0.035, 0);
        this.playTone(freq * 1.5, 'triangle', 0.04, 0.018 + clamped * 0.02, 0.02);
    }

    /** Sub-bass kinetic punch + crystalline sweep when breaking 100/180/250/320 cm/s barriers */
    playSonicBoom(tier: number) {
        const ctx = this.ensureReady();
        if (!ctx) return;
        try {
            const t0 = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(140 + tier * 24, t0);
            osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.24);
            gain.gain.setValueAtTime(0.16, t0);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + 0.28);

            const highBase = 520 + tier * 165;
            this.playTone(highBase, 'triangle', 0.14, 0.08, 0.02);
            this.playTone(highBase * 1.5, 'sine', 0.22, 0.075, 0.07);
        } catch (e) { /* ignore */ }
    }

    /** Ascending rhythm combo surge chime in Sprint 15s */
    playComboSurge(combo: number) {
        const step = Math.min(8, Math.floor(combo / 5));
        const base = 440 * Math.pow(1.12246, step);
        this.playTone(base, 'triangle', 0.11, 0.085, 0);
        this.playTone(base * 1.25, 'sine', 0.16, 0.09, 0.05);
        this.playTone(base * 1.5, 'sine', 0.22, 0.08, 0.1);
    }

    /** Crisp laser gate shatter chime every 50 cm */
    playMilestoneGate(cm: number) {
        const step = Math.min(10, Math.floor(cm / 50));
        const base = 523.25 * Math.pow(1.05946, step);
        this.playTone(base, 'sine', 0.1, 0.06, 0);
        this.playTone(base * 1.5, 'triangle', 0.14, 0.055, 0.04);
    }

    /** Dramatic descending buzz when crossing past the target tolerance */
    playOvershootBuzz() {
        const ctx = this.ensureReady();
        if (!ctx) return;
        try {
            const t0 = ctx.currentTime;
            const osc = ctx.createOscillator();
            const lp = ctx.createBiquadFilter();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(240, t0);
            osc.frequency.exponentialRampToValueAtTime(75, t0 + 0.28);
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(720, t0);
            gain.gain.setValueAtTime(0.11, t0);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
            osc.connect(lp);
            lp.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + 0.32);
        } catch (e) { /* ignore */ }
    }
}

export const audio = new AudioEngine();
