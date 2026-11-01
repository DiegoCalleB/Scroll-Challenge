/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Procedural Content Generation (PCG) Engine
 * Academic module for TFM: Video Game Development with AI.
 * 
 * Generates deterministic track topologies, friction patches, and boost anomalies
 * using seeded pseudo-random number generators (PRNG) with ZERO external AI tokens.
 * 100% offline-ready, deterministic and mathematically reproducible across clients.
 */

export type TerrainFeatureType = 'BOOST_PAD' | 'GRAVEL_PATCH' | 'WIND_SHEAR' | 'PRECISION_GATE';

export interface TerrainFeature {
    id: string;
    type: TerrainFeatureType;
    startDepth: number; // in cm
    endDepth: number;
    frictionFactor: number; // e.g. 0.7 for boost (less friction), 1.6 for gravel (more friction)
    label: string;
    color: string;
}

export class PCGEngine {
    private seed: number;

    constructor(seed: number = 42) {
        this.seed = seed;
    }

    /**
     * Mulberry32 PRNG - fast, high quality 32-bit generator
     */
    private createRng(initialSeed: number) {
        let s = initialSeed | 0;
        return () => {
            s = (s + 0x6D2B79F5) | 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    /**
     * Generates a deterministic sequence of track modifiers along the infinite scroll distance
     */
    public generateCorridor(totalDistance: number = 300, corridorSeed: number = this.seed): TerrainFeature[] {
        const rng = this.createRng(corridorSeed);
        const features: TerrainFeature[] = [];

        let currentPos = 15; // Start after initial launch window
        let idCounter = 1;

        while (currentPos < totalDistance) {
            // Gap between anomalies: 20 to 60 cm
            currentPos += 20 + rng() * 40;
            if (currentPos >= totalDistance) break;

            const roll = rng();
            let type: TerrainFeatureType;
            let length = 5 + rng() * 12;
            let frictionFactor = 1.0;
            let label = '';
            let color = '';

            if (roll < 0.40) {
                type = 'BOOST_PAD';
                frictionFactor = 0.65;
                label = '⚡ KINETIC BOOST (+35% VEL)';
                color = '#00f5ff';
            } else if (roll < 0.75) {
                type = 'GRAVEL_PATCH';
                frictionFactor = 1.55;
                label = '⚠️ GRAVEL SLAG (HIGH DRAG)';
                color = '#f59e0b';
            } else if (roll < 0.90) {
                type = 'WIND_SHEAR';
                frictionFactor = 1.25;
                label = '💨 DOWNDRAFT TURBULENCE';
                color = '#818cf8';
            } else {
                type = 'PRECISION_GATE';
                frictionFactor = 0.9;
                label = '🎯 PRECISION SENSOR GATE';
                color = '#10b981';
            }

            features.push({
                id: `feat_${corridorSeed}_${idCounter++}`,
                type,
                startDepth: parseFloat(currentPos.toFixed(1)),
                endDepth: parseFloat((currentPos + length).toFixed(1)),
                frictionFactor,
                label,
                color
            });

            currentPos += length;
        }

        return features;
    }

    /**
     * Finds active feature affecting player at the given depth
     */
    public getActiveFeature(depth: number, features: TerrainFeature[]): TerrainFeature | null {
        for (const feat of features) {
            if (depth >= feat.startDepth && depth <= feat.endDepth) {
                return feat;
            }
        }
        return null;
    }
}
