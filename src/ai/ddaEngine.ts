/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Dynamic Difficulty Adjustment (DDA) Engine
 * Academic research module for TFM: Video Game Development with AI.
 * 
 * Implements Csikszentmihalyi's Flow Theory via a real-time PID controller.
 * Balances Challenge vs. Player Skill to maintain optimal engagement:
 * - Skill < Challenge (Frustration): increases cooling, expands target tolerance, lowers friction.
 * - Skill > Challenge (Boredom): increases micro-drag, tightens tolerances, accelerates thermal burnout.
 */

export interface DDAState {
    skillRating: number;        // [0..100] Estimated kinetic skill
    challengeLevel: number;     // [0..100] Current mechanical demand
    flowState: 'BOREDOM' | 'FLOW_OPTIMAL' | 'FRUSTRATION';
    flowIndex: number;          // [-1..+1] -1 = extreme boredom, 0 = optimal flow, +1 = extreme frustration
    frictionMultiplier: number; // Modulates base drag (e.g. 0.92 to 1.08)
    thermalDissipationMod: number; // Faster cooling if struggling
    targetWindowModifier: number; // Bullseye tolerance modifier (0.8x to 1.3x)
    consecutiveFails: number;
    consecutiveSuccesses: number;
    adaptationHistory: { timestamp: number; flowIndex: number; friction: number }[];
}

export class DDAEngine {
    private skillRating: number = 50;
    private challengeLevel: number = 50;
    private consecutiveFails: number = 0;
    private consecutiveSuccesses: number = 0;
    private history: { timestamp: number; flowIndex: number; friction: number }[] = [];

    // PID control gains for smooth adaptation without sudden jarring shifts
    private Kp: number = 0.05;
    private Ki: number = 0.01;
    private integralError: number = 0;

    constructor() {
        this.reset();
    }

    public reset(): void {
        this.skillRating = 50;
        this.challengeLevel = 50;
        this.consecutiveFails = 0;
        this.consecutiveSuccesses = 0;
        this.integralError = 0;
        this.history = [];
    }

    /**
     * Record outcome of a shot or sprint segment
     * @param accuracyPercentage 0 to 100%
     * @param wasJammed whether user overheated
     * @param targetOverflown whether target was overshoot
     */
    public recordPerformance(accuracyPercentage: number, wasJammed: boolean, targetOverflown: boolean): void {
        if (accuracyPercentage >= 90 && !wasJammed) {
            this.consecutiveSuccesses++;
            this.consecutiveFails = 0;
            this.skillRating = Math.min(100, this.skillRating + 4);
        } else if (accuracyPercentage < 50 || wasJammed || targetOverflown) {
            this.consecutiveFails++;
            this.consecutiveSuccesses = 0;
            this.skillRating = Math.max(10, this.skillRating - 5);
        } else {
            // Balanced outcome
            this.consecutiveFails = 0;
            this.consecutiveSuccesses = 0;
        }

        // Adjust challenge level towards skill rating with gentle hysteresis
        const error = this.skillRating - this.challengeLevel;
        this.integralError += error * 0.1;
        this.integralError = Math.max(-20, Math.min(20, this.integralError));
        
        const delta = (this.Kp * error) + (this.Ki * this.integralError);
        this.challengeLevel = Math.max(15, Math.min(95, this.challengeLevel + delta * 2));

        const state = this.getState();
        this.history.push({
            timestamp: performance.now(),
            flowIndex: state.flowIndex,
            friction: state.frictionMultiplier
        });
        if (this.history.length > 50) this.history.shift();
    }

    public getState(): DDAState {
        // Flow index: (Challenge - Skill) / 100
        // If Challenge >> Skill => +FlowIndex (Frustration)
        // If Skill >> Challenge => -FlowIndex (Boredom)
        const flowIndex = Math.max(-1, Math.min(1, (this.challengeLevel - this.skillRating) / 50));
        
        let flowState: 'BOREDOM' | 'FLOW_OPTIMAL' | 'FRUSTRATION' = 'FLOW_OPTIMAL';
        if (flowIndex > 0.35) {
            flowState = 'FRUSTRATION';
        } else if (flowIndex < -0.35) {
            flowState = 'BOREDOM';
        }

        // Friction adjustment:
        // When frustrated (struggling to reach target or overshoot), slightly increase friction to stabilize, or decrease to help reach.
        // For boredom, slightly increase speed & challenge
        const frictionMultiplier = 1.0 + (flowIndex * 0.08); // [0.92 .. 1.08]
        const thermalDissipationMod = flowState === 'FRUSTRATION' ? 1.4 : flowState === 'BOREDOM' ? 0.8 : 1.0;
        const targetWindowModifier = flowState === 'FRUSTRATION' ? 1.25 : flowState === 'BOREDOM' ? 0.85 : 1.0;

        return {
            skillRating: Math.round(this.skillRating),
            challengeLevel: Math.round(this.challengeLevel),
            flowState,
            flowIndex: parseFloat(flowIndex.toFixed(2)),
            frictionMultiplier: parseFloat(frictionMultiplier.toFixed(3)),
            thermalDissipationMod: parseFloat(thermalDissipationMod.toFixed(2)),
            targetWindowModifier: parseFloat(targetWindowModifier.toFixed(2)),
            consecutiveFails: this.consecutiveFails,
            consecutiveSuccesses: this.consecutiveSuccesses,
            adaptationHistory: this.history
        };
    }
}
