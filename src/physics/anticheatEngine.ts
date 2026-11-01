/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Anticheat & Biometric Kinetic Verification Engine
 * Developed for Master's Thesis (TFM): Video Game Development with AI.
 * 
 * Mathematically protects against:
 * 1. Multitouch speed boosting (2+ fingers alternating or dragging simultaneously).
 * 2. "Infinite Finger Glue" (refusing to lift the finger to micromanage position indefinitely).
 * 3. Directional inversion exploits (scrubbing back and forth during a single flick).
 * 4. Micro-script / bot velocity injection (superhuman acceleration/jerk spikes).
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
    biometricTrustScore: number; // 0 to 100%
    fingerContactDuration: number;
}

export class AnticheatEngine {
    private activePointerId: number | null = null;
    private touchStartTime: number = 0;
    private touchStartPos: { x: number; y: number } = { x: 0, y: 0 };
    private trajectory: SwipePoint[] = [];
    private violations: AnticheatViolation[] = [];
    private trustScore: number = 100;
    private inversionCount: number = 0;
    private maxAllowedContactMs: number = 850; // A human flick completes within 100-750ms. Beyond 850ms, dragging is penalized.
    private onViolationCallback?: (violation: AnticheatViolation) => void;

    constructor(onViolation?: (violation: AnticheatViolation) => void) {
        this.onViolationCallback = onViolation;
    }

    /**
     * Call on pointerdown / touchstart
     * Returns false if rejected (e.g. second finger down).
     */
    public handlePointerDown(pointerId: number, x: number, y: number, time: number = performance.now()): boolean {
        // MULTITOUCH CHECK: If a pointer is already active, reject new touches immediately
        if (this.activePointerId !== null && this.activePointerId !== pointerId) {
            this.recordViolation({
                type: 'MULTITOUCH_DETECTED',
                timestamp: time,
                severity: 'penalty',
                message: 'Multitouch exploit blocked: Only 1 finger permitted.'
            });
            return false;
        }

        this.activePointerId = pointerId;
        this.touchStartTime = time;
        this.touchStartPos = { x, y };
        this.trajectory = [{ x, y, time }];
        this.inversionCount = 0;
        return true;
    }

    /**
     * Call on pointermove / touchmove
     * Returns true if movement is legitimate, false if clamped/cancelled by anticheat.
     */
    public handlePointerMove(
        pointerId: number,
        x: number,
        y: number,
        time: number = performance.now()
    ): { valid: boolean; forceRelease: boolean; dampedVelocityFactor: number; message?: string } {
        // Discard any events from non-tracked pointers
        if (this.activePointerId !== pointerId) {
            return { valid: false, forceRelease: false, dampedVelocityFactor: 0 };
        }

        const contactDuration = time - this.touchStartTime;

        // "INFINITE FINGER GLUE" DEFENSE: If player drags continuously past the human flick window
        if (contactDuration > this.maxAllowedContactMs) {
            this.recordViolation({
                type: 'DRAG_TIMEOUT',
                timestamp: time,
                severity: 'penalty',
                message: 'Ballistic flick timeout: Must release finger after swipe.'
            });
            // Force flick completion with high friction damping
            return { valid: false, forceRelease: true, dampedVelocityFactor: 0.1, message: 'FINGER TIMEOUT' };
        }

        // DIRECTION INVERSION CHECK: In a ballistic upward scroll, dragging back down repeatedly
        const lastPoint = this.trajectory[this.trajectory.length - 1];
        if (lastPoint) {
            const dy = y - lastPoint.y;
            // Upward scroll is negative dy (screen coordinates). If dy > 15 (moving opposite direction)
            if (dy > 18) {
                this.inversionCount++;
                if (this.inversionCount > 3) {
                    this.recordViolation({
                        type: 'DIRECTION_INVERSION',
                        timestamp: time,
                        severity: 'penalty',
                        message: 'Scrubbing / oscillating finger exploit blocked.'
                    });
                    return { valid: false, forceRelease: true, dampedVelocityFactor: 0.05, message: 'SCRUB DETECTED' };
                }
            }
        }

        // RECORD VALID TRAJECTORY POINT
        this.trajectory.push({ x, y, time });
        if (this.trajectory.length > 30) this.trajectory.shift();

        // Calculate Jerk & human biomechanical limits
        if (this.trajectory.length >= 3) {
            const p1 = this.trajectory[this.trajectory.length - 3];
            const p2 = this.trajectory[this.trajectory.length - 2];
            const p3 = this.trajectory[this.trajectory.length - 1];

            const dt1 = Math.max((p2.time - p1.time) / 1000, 0.001);
            const dt2 = Math.max((p3.time - p2.time) / 1000, 0.001);

            const v1 = (p1.y - p2.y) / dt1; // px/s upward
            const v2 = (p2.y - p3.y) / dt2;
            const a1 = (v2 - v1) / dt2; // px/s^2

            // Human maximum finger acceleration is < 250,000 px/s^2. Macro software injects step jumps
            if (Math.abs(a1) > 280000) {
                this.recordViolation({
                    type: 'SUPERHUMAN_JERK',
                    timestamp: time,
                    severity: 'penalty',
                    message: 'Anomalous kinetic jerk detected (possible script).'
                });
                return { valid: false, forceRelease: true, dampedVelocityFactor: 0.2, message: 'ANOMALY DETECTED' };
            }
        }

        return { valid: true, forceRelease: false, dampedVelocityFactor: 1.0 };
    }

    /**
     * Call on pointerup / touchend
     */
    public handlePointerUp(pointerId: number): void {
        if (this.activePointerId === pointerId) {
            this.activePointerId = null;
            this.trajectory = [];
        }
    }

    /**
     * Reset pointer tracking on cancel or state transition
     */
    public reset(): void {
        this.activePointerId = null;
        this.trajectory = [];
        this.inversionCount = 0;
    }

    private recordViolation(violation: AnticheatViolation): void {
        this.violations.push(violation);
        if (this.violations.length > 20) this.violations.shift();
        this.trustScore = Math.max(10, this.trustScore - (violation.severity === 'penalty' ? 15 : 5));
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
