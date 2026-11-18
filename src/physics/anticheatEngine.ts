/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Anticheat & Biometric Kinetic Verification Engine
 * Developed for Master's Thesis (TFM): Video Game Development with AI.
 * 
 * Enforces strict ballistic mechanics:
 * 1. No slow continuous dragging or holding finger on screen indefinitely (Max contact 500ms).
 * 2. No moving down (reversing direction) without lifting the finger first.
 * 3. Multitouch blocking.
 */

export interface SwipePoint {
    x: number;
    y: number;
    time: number;
}

export interface AnticheatViolation {
    type: 'MULTITOUCH_DETECTED' | 'DRAG_TIMEOUT' | 'DIRECTION_INVERSION' | 'SUPERHUMAN_JERK';
    timestamp: number;
    severity: 'warning' | 'penalty';
    message: string;
}

export interface AnticheatStatus {
    isActive: boolean;
    activePointerId: number | null;
    violationCount: number;
    lastViolation: AnticheatViolation | null;
    biometricTrustScore: number;
    fingerContactDuration: number;
}

export class AnticheatEngine {
    private activePointerId: number | null = null;
    private touchStartTime: number = 0;
    private touchStartPos: { x: number; y: number } = { x: 0, y: 0 };
    private trajectory: SwipePoint[] = [];
    private violations: AnticheatViolation[] = [];
    private trustScore: number = 100;
    private maxAllowedContactMs: number = 500; // Strict ballistic flick window (max 0.5s contact)
    private onViolationCallback?: (violation: AnticheatViolation) => void;

    constructor(onViolation?: (violation: AnticheatViolation) => void) {
        this.onViolationCallback = onViolation;
    }

    public handlePointerDown(pointerId: number, x: number, y: number, time: number = performance.now()): boolean {
        if (this.activePointerId !== null && this.activePointerId !== pointerId) {
            this.recordViolation({
                type: 'MULTITOUCH_DETECTED',
                timestamp: time,
                severity: 'penalty',
                message: 'Multitouch blocked: Only 1 finger permitted.'
            });
            return false;
        }

        this.activePointerId = pointerId;
        this.touchStartTime = time;
        this.touchStartPos = { x, y };
        this.trajectory = [{ x, y, time }];
        return true;
    }

    public handlePointerMove(
        pointerId: number,
        x: number,
        y: number,
        time: number = performance.now()
    ): { valid: boolean; forceRelease: boolean; dampedVelocityFactor: number; message?: string } {
        if (this.activePointerId !== pointerId) {
            return { valid: false, forceRelease: false, dampedVelocityFactor: 0 };
        }

        const contactDuration = time - this.touchStartTime;

        // 1. NO SLOW CONTINUOUS DRAGGING: Force release if contact exceeds 500ms
        if (contactDuration > this.maxAllowedContactMs) {
            this.recordViolation({
                type: 'DRAG_TIMEOUT',
                timestamp: time,
                severity: 'warning',
                message: 'Slow drag / holding not permitted: Lift finger for ballistic flick.'
            });
            return { valid: false, forceRelease: true, dampedVelocityFactor: 0.1, message: 'LIFT FINGER' };
        }

        // 2. NO GOING DOWN (REVERSING DIRECTION) WITHOUT LIFTING:
        const lastPoint = this.trajectory[this.trajectory.length - 1];
        if (lastPoint) {
            const dy = y - lastPoint.y; // positive dy is downward movement on screen
            // If moving downwards while swiping upwards
            if (dy > 2) {
                this.recordViolation({
                    type: 'DIRECTION_INVERSION',
                    timestamp: time,
                    severity: 'warning',
                    message: 'Cannot move down without lifting finger!'
                });
                return { valid: false, forceRelease: true, dampedVelocityFactor: 0.05, message: 'NO GOING DOWN' };
            }
        }

        this.trajectory.push({ x, y, time });
        if (this.trajectory.length > 30) this.trajectory.shift();

        return { valid: true, forceRelease: false, dampedVelocityFactor: 1.0 };
    }

    public handlePointerUp(pointerId: number): void {
        if (this.activePointerId === pointerId) {
            this.activePointerId = null;
            this.trajectory = [];
        }
    }

    public reset(): void {
        this.activePointerId = null;
        this.trajectory = [];
    }

    private recordViolation(violation: AnticheatViolation): void {
        this.violations.push(violation);
        if (this.violations.length > 20) this.violations.shift();
        this.trustScore = Math.max(20, this.trustScore - (violation.severity === 'penalty' ? 10 : 2));
        if (this.onViolationCallback) {
            this.onViolationCallback(violation);
        }
    }

    public getStatus(): AnticheatStatus {
        const contactDuration = this.activePointerId !== null ? performance.now() - this.touchStartTime : 0;
        return {
            isActive: true,
            activePointerId: this.activePointerId,
            violationCount: this.violations.length,
            lastViolation: this.violations.length > 0 ? this.violations[this.violations.length - 1] : null,
            biometricTrustScore: Math.round(this.trustScore),
            fingerContactDuration: Math.round(contactDuration)
        };
    }

    public getViolations(): AnticheatViolation[] {
        return [...this.violations];
    }
}
