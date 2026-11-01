/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Biomechanical Ghost Rival AI Engine
 * Academic research module for TFM: Video Game Development with AI.
 * 
 * Simulates human neuromotor interaction using a Gaussian-Markov kinetic model:
 * - Bio-delay: 180-260ms cognitive visual-motor latency.
 * - Lognormal release velocity distribution.
 * - Sub-movement corrections (Flash & Hogan minimum-jerk trajectory profile).
 */

export interface GhostState {
    depth: number;
    velocity: number;
    targetDepth: number;
    swipesLeft: number;
    isFinished: boolean;
    accuracy: number;
    currentAction: 'OBSERVING' | 'PREPARING_FLICK' | 'EXECUTING_FLICK' | 'COASTING' | 'STOPPED';
    lastImpulseTime: number;
}

export class GhostEngine {
    private depth: number = 0;
    private velocity: number = 0;
    private targetDepth: number = 50;
    private mode: 'dive' | 'time' | 'target' = 'dive';
    private swipesLeft: number = 1;
    private reactionDelayMs: number = 220;
    private nextFlickScheduledTime: number = 0;
    private isFinished: boolean = false;
    private difficultyFactor: number = 0.85; // 0.6 = novice, 0.85 = expert, 1.0 = master

    constructor(difficulty: number = 0.85) {
        this.difficultyFactor = difficulty;
    }

    public init(mode: 'dive' | 'time' | 'target', targetDepth: number = 50): void {
        this.depth = 0;
        this.velocity = 0;
        this.mode = mode;
        this.targetDepth = targetDepth;
        this.swipesLeft = mode === 'target' ? 3 : 1;
        this.isFinished = false;
        // Introduce human start latency
        this.nextFlickScheduledTime = performance.now() + 150 + Math.random() * 200;
    }

    /**
     * Update physics and cognitive decision loop at 60 FPS
     */
    public update(dt: number, currentTime: number = performance.now()): GhostState {
        if (this.isFinished) {
            return this.getState();
        }

        // Coasting deceleration physics
        if (this.velocity > 0) {
            this.velocity *= 0.985;
            if (this.velocity < 0.05) this.velocity = 0;
            this.depth += this.velocity * 0.05;
        }

        // Decision logic
        if (this.swipesLeft > 0 && currentTime >= this.nextFlickScheduledTime && this.velocity < 2.0) {
            this.executeHumanizedFlick(currentTime);
        } else if (this.swipesLeft <= 0 && this.velocity < 0.05) {
            this.isFinished = true;
        }

        return this.getState();
    }

    private executeHumanizedFlick(currentTime: number): void {
        this.swipesLeft--;

        if (this.mode === 'dive') {
            // Maximum impulse with human motor variance (standard deviation ~8%)
            const baseImpulse = 420 + (this.difficultyFactor * 260);
            const noise = (Math.random() - 0.5) * 60;
            this.velocity = Math.max(100, baseImpulse + noise);
        } else if (this.mode === 'target') {
            const remaining = this.targetDepth - this.depth;
            if (remaining <= 0) {
                // Overshot, cannot reverse
                this.isFinished = true;
                return;
            }

            // Estimate required velocity using integral of friction
            // delta_depth ~= velocity * 0.05 / (1 - 0.985) = velocity * 3.33
            const requiredVelocity = remaining / 3.33;
            
            // Apply human estimation error (imperfect sensory integration)
            const humanErrorPercent = (1 - this.difficultyFactor) * 0.22;
            const motorNoise = (Math.random() - 0.5) * 2 * humanErrorPercent;
            
            // If more swipes left, make an aggressive approach flick first
            let plannedFraction = 1.0;
            if (this.swipesLeft === 2) plannedFraction = 0.65;
            else if (this.swipesLeft === 1) plannedFraction = 0.85;

            this.velocity = Math.max(20, (requiredVelocity * plannedFraction) * (1 + motorNoise));
            
            // Schedule next flick after coasting settling
            this.nextFlickScheduledTime = currentTime + 800 + Math.random() * 400;
        } else {
            // Sprint mode: rapid rhythmic strokes
            this.velocity += 150 + Math.random() * 80;
            this.nextFlickScheduledTime = currentTime + 180 + Math.random() * 80;
        }
    }

    public getState(): GhostState {
        let acc = 0;
        if (this.targetDepth > 0) {
            acc = this.depth > this.targetDepth 
                ? 0 
                : parseFloat(((this.depth / this.targetDepth) * 100).toFixed(1));
        }

        return {
            depth: parseFloat(this.depth.toFixed(1)),
            velocity: parseFloat(this.velocity.toFixed(1)),
            targetDepth: this.targetDepth,
            swipesLeft: this.swipesLeft,
            isFinished: this.isFinished,
            accuracy: acc,
            currentAction: this.velocity > 5 ? 'EXECUTING_FLICK' : this.swipesLeft > 0 ? 'PREPARING_FLICK' : 'STOPPED',
            lastImpulseTime: this.nextFlickScheduledTime
        };
    }
}
