/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Anticheat & Biometric Kinetic Verification Engine
 * 
 * Enforces strict ballistic mechanics without false positives on real touchscreens:
 * 1. Single-finger lock (blocks multitouch speed boosting).
 * 2. No slow continuous dragging or holding finger on screen (Max contact 480ms).
 * 3. No reversing direction (going back down) without lifting the finger first.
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
    private minY: number = 0; // Highest point reached on screen (smaller Y = further up)
    private maxUpwardTravel: number = 0;
    private trajectory: SwipePoint[] = [];
    private violations: AnticheatViolation[] = [];
    private trustScore: number = 100;
    private maxAllowedContactMs: number = 480; // Strict ballistic flick window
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
        this.minY = y;
        this.maxUpwardTravel = 0;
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

        // 1. NO SLOW CONTINUOUS DRAGGING: Force release if contact exceeds 480ms
        if (contactDuration > this.maxAllowedContactMs) {
            this.recordViolation({
                type: 'DRAG_TIMEOUT',
                timestamp: time,
                severity: 'warning',
                message: 'Slow drag / holding not permitted: Lift finger for ballistic flick.'
            });
            return { valid: false, forceRelease: true, dampedVelocityFactor: 0.1, message: 'LIFT FINGER' };
        }

        // Track highest upward position reached during this touch
        if (y < this.minY) {
            this.minY = y;
            this.maxUpwardTravel = Math.max(this.maxUpwardTravel, this.touchStartPos.y - this.minY);
        }

        // 2. NO GOING DOWN (REVERSING DIRECTION) WITHOUT LIFTING:
        // Allow tiny capacitive touch jitter (<12px) on touch-down/release, but immediately block real downward reversal
        const downwardFromPeak = y - this.minY;
        const downwardFromStart = y - this.touchStartPos.y;
        if ((this.maxUpwardTravel > 8 && downwardFromPeak > 12) || downwardFromStart > 18) {
            this.recordViolation({
                type: 'DIRECTION_INVERSION',
                timestamp: time,
                severity: 'warning',
                message: 'Cannot move down without lifting finger!'
            });
            return { valid: false, forceRelease: true, dampedVelocityFactor: 0.05, message: 'NO GOING DOWN' };
        }

        this.trajectory.push({ x, y, time });
        if (this.trajectory.length > 30) this.trajectory.shift();

        return { valid: true, forceRelease: false, dampedVelocityFactor: 1.0 };
    }

    public getMaxUpwardTravel(): number {
        return this.maxUpwardTravel;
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
        this.maxUpwardTravel = 0;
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
