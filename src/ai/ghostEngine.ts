/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Biomechanical Ghost Rival AI Engine (dt-normalized for 60Hz–240Hz fairness)
 */

import { targetAccuracy2D } from '../game/targetScoring';

export type GhostDifficulty = 'novice' | 'pro' | 'legend';

export const GHOST_DIFFICULTY_FACTOR: Record<GhostDifficulty, number> = {
  novice: 0.65,
  pro: 0.85,
  legend: 0.96,
};

export interface GhostState {
  depth: number;
  velocity: number;
  lateralCm: number;
  targetDepth: number;
  swipesLeft: number;
  isFinished: boolean;
  accuracy: number;
  difficulty: GhostDifficulty;
  currentAction: 'OBSERVING' | 'PREPARING_FLICK' | 'EXECUTING_FLICK' | 'COASTING' | 'STOPPED';
  lastImpulseTime: number;
}

export class GhostEngine {
  private depth: number = 0;
  private velocity: number = 0;
  private lateralCm: number = 0;
  private lateralVel: number = 0;
  private holeLateralCm: number = 0;
  private hasHoleLateral: boolean = false;
  private targetDepth: number = 50;
  private mode: 'dive' | 'time' | 'target' | 'pcg' = 'dive';
  private swipesLeft: number = 1;
  private nextFlickScheduledTime: number = 0;
  private isFinished: boolean = false;
  private difficulty: GhostDifficulty = 'pro';
  private difficultyFactor: number = 0.85;
  private elapsedSec: number = 0;

  constructor(difficulty: GhostDifficulty = 'pro') {
    this.setDifficulty(difficulty);
  }

  public setDifficulty(difficulty: GhostDifficulty): void {
    this.difficulty = difficulty;
    this.difficultyFactor = GHOST_DIFFICULTY_FACTOR[difficulty] ?? 0.85;
  }

  public getDifficulty(): GhostDifficulty {
    return this.difficulty;
  }

  public init(
    mode: 'dive' | 'time' | 'target' | 'pcg',
    targetDepth: number = 50,
    difficulty?: GhostDifficulty,
    holeLateralCm?: number
  ): void {
    if (difficulty) this.setDifficulty(difficulty);
    this.depth = 0;
    this.velocity = 0;
    this.lateralCm = 0;
    this.lateralVel = 0;
    this.holeLateralCm = holeLateralCm ?? 0;
    this.hasHoleLateral = holeLateralCm !== undefined;
    this.mode = mode;
    this.targetDepth = targetDepth;
    this.swipesLeft = mode === 'target' ? 3 : mode === 'time' ? 999 : 1;
    this.isFinished = false;
    this.elapsedSec = 0;
    // Human visual-motor reaction latency (160–340ms)
    this.nextFlickScheduledTime = performance.now() + 160 + Math.random() * 180;
  }

  /**
   * dt-normalized physics and cognitive decision loop (identical on 60Hz, 90Hz, 120Hz, 240Hz)
   */
  public update(dtSec: number, currentTime: number = performance.now()): GhostState {
    if (this.isFinished) {
      return this.getState();
    }

    const safeDt = Math.min(0.05, Math.max(0.001, dtSec));
    const frameScale = safeDt * 60;
    this.elapsedSec += safeDt;

    if (this.mode === 'time' && this.elapsedSec >= 15) {
      this.velocity = 0;
      this.isFinished = true;
      return this.getState();
    }

    // Coasting deceleration physics normalized to 60Hz baseline
    if (this.velocity > 0) {
      const depthFriction = Math.min(0.02, this.depth * 0.00005);
      const friction = Math.max(0.85, 0.985 - depthFriction);
      this.velocity *= Math.pow(friction, frameScale);
      if (this.velocity < 0.05) this.velocity = 0;
      this.depth += this.velocity * 0.05 * frameScale;
    }

    // Lateral coasting mirrors the depth physics so the ghost's ball
    // travels in a straight line along its launch direction, like the
    // player's.
    if (this.hasHoleLateral && this.lateralVel !== 0) {
      const depthFriction = Math.min(0.02, this.depth * 0.00005);
      const friction = Math.max(0.85, 0.985 - depthFriction);
      this.lateralVel *= Math.pow(friction, frameScale);
      if (Math.abs(this.lateralVel) < 0.05) this.lateralVel = 0;
      this.lateralCm += this.lateralVel * 0.05 * frameScale;
    }

    // Decision logic
    if (this.mode === 'time') {
      if (currentTime >= this.nextFlickScheduledTime) {
        this.executeHumanizedFlick(currentTime);
      }
    } else if (this.swipesLeft > 0 && currentTime >= this.nextFlickScheduledTime && this.velocity < 1.5) {
      this.executeHumanizedFlick(currentTime);
    } else if (this.swipesLeft <= 0 && this.velocity < 0.05) {
      this.isFinished = true;
    }

    return this.getState();
  }

  private executeHumanizedFlick(currentTime: number): void {
    if (this.mode !== 'time') {
      this.swipesLeft--;
    }

    if (this.mode === 'dive' || this.mode === 'pcg') {
      // Calibrated to real human swipe range (approx 45–165 cm depending on difficulty)
      const baseImpulse = 16 + this.difficultyFactor * 36;
      const noise = (Math.random() - 0.5) * 8;
      this.velocity = Math.max(12, baseImpulse + noise);
    } else if (this.mode === 'target') {
      const remaining = this.targetDepth - this.depth;
      if (remaining <= 0) {
        this.isFinished = true;
        return;
      }
      // Integral of v * 0.05 / (1 - 0.985) ~= v * 3.33
      const requiredVelocity = remaining / 3.33;
      const humanErrorPercent = (1 - this.difficultyFactor) * 0.22;
      const motorNoise = (Math.random() - 0.5) * 2 * humanErrorPercent;

      let plannedFraction = 1.0;
      if (this.swipesLeft === 2) plannedFraction = 0.62;
      else if (this.swipesLeft === 1) plannedFraction = 0.85;

      this.velocity = Math.max(1.8, requiredVelocity * plannedFraction * (1 + motorNoise));

      if (this.hasHoleLateral) {
        // Aim at the hole with a per-flick aim error that shrinks with
        // difficulty: novice ±3.5 cm, pro ±1.5 cm, legend ±0.4 cm.
        const aimError = (Math.random() - 0.5) * 2 * (1 - this.difficultyFactor) * 10;
        const aimPoint = this.holeLateralCm + aimError;
        const lateralNoise = (Math.random() - 0.5) * 2 * humanErrorPercent;
        this.lateralVel =
          ((aimPoint - this.lateralCm) / 3.33) * plannedFraction * (1 + lateralNoise);
      }
      this.nextFlickScheduledTime = currentTime + 750 + Math.random() * 350;
    } else {
      // 15s Sprint: rhythmic human flicks tuned so the ghost doesn't instantly overheat
      const sprintBoost = 10 + this.difficultyFactor * 14 + Math.random() * 5;
      this.velocity = Math.min(48, this.velocity * 0.55 + sprintBoost);
      const cadenceMs = 340 - this.difficultyFactor * 110 + Math.random() * 90;
      this.nextFlickScheduledTime = currentTime + cadenceMs;
    }
  }

  public getState(): GhostState {
    let acc = 0;
    if (this.targetDepth > 0) {
      if (this.hasHoleLateral) {
        acc = targetAccuracy2D(this.depth, this.targetDepth, this.lateralCm, this.holeLateralCm);
      } else {
        const rd = parseFloat(this.depth.toFixed(1));
        const rt = parseFloat(this.targetDepth.toFixed(1));
        const diff = parseFloat((rd - rt).toFixed(1));
        acc =
          Math.abs(diff) <= 0.2
            ? 100
            : diff > 0.2
              ? 0
              : parseFloat(((this.depth / this.targetDepth) * 100).toFixed(1));
      }
    }

    return {
      depth: parseFloat(this.depth.toFixed(1)),
      velocity: parseFloat(this.velocity.toFixed(1)),
      lateralCm: parseFloat(this.lateralCm.toFixed(1)),
      targetDepth: this.targetDepth,
      swipesLeft: this.swipesLeft,
      isFinished: this.isFinished,
      accuracy: acc,
      difficulty: this.difficulty,
      currentAction:
        this.velocity > 3
          ? 'EXECUTING_FLICK'
          : this.swipesLeft > 0
            ? 'PREPARING_FLICK'
            : 'STOPPED',
      lastImpulseTime: this.nextFlickScheduledTime,
    };
  }
}
