/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Academic Defense & HCI Telemetry Modal
 * Component for TFM: Video Game Development with Artificial Intelligence.
 * 
 * Displays scientific telemetry, Fitts' Law benchmarks, DDA Flow State,
 * Biometric Anticheat audits, and exports datasets for empirical academic evaluation.
 * 0 tokens consumed - 100% mathematical client-side computation.
 */

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Activity, Award, Download, Cpu, RefreshCw, X, Zap, AlertTriangle } from 'lucide-react';
import { academicTelemetry, KinematicSample, FittsMetric } from '../telemetry/academicMetrics';
import { DDAState } from '../ai/ddaEngine';
import { AnticheatStatus } from '../physics/anticheatEngine';

interface AcademicDefenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    ddaState: DDAState;
    anticheatStatus: AnticheatStatus;
    onResetDDA?: () => void;
}

export const AcademicDefenseModal: React.FC<AcademicDefenseModalProps> = ({
    isOpen,
    onClose,
    ddaState,
    anticheatStatus,
    onResetDDA
}) => {
    const [samples, setSamples] = useState<KinematicSample[]>([]);
    const [fittsList, setFittsList] = useState<FittsMetric[]>([]);
    const [activeTab, setActiveTab] = useState<'KINEMATICS' | 'DDA_FLOW' | 'ANTICHEAT' | 'FITTS_HCI'>('KINEMATICS');
    const [exportNotice, setExportNotice] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        const interval = setInterval(() => {
            setSamples([...academicTelemetry.getRecentSamples()]);
            setFittsList([...academicTelemetry.getFittsRecords()]);
        }, 150);
        return () => clearInterval(interval);
    }, [isOpen]);

    if (!isOpen) return null;

    const handleDownloadCSV = () => {
        const csv = academicTelemetry.exportCSV();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `TFM_Kinematics_ScrollChallenge_${Date.now()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        setExportNotice('CSV dataset exported successfully for tribunal statistical analysis!');
        setTimeout(() => setExportNotice(null), 3500);
    };

    const handleDownloadJSON = () => {
        const json = academicTelemetry.exportJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `TFM_Telemetry_Complete_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setExportNotice('Full JSON telemetry dataset exported!');
        setTimeout(() => setExportNotice(null), 3500);
    };

    // Helper for rendering SVG mini-sparkline
    const renderSparkline = (data: number[], color: string, height: number = 50) => {
        if (data.length < 2) return <div className="text-xs text-neutral-500 py-3">Waiting for kinematic motion...</div>;
        const min = Math.min(...data);
        const max = Math.max(...data);
        const range = max - min || 1;
        const width = 280;
        const points = data
            .map((v, i) => {
                const x = (i / (data.length - 1)) * width;
                const y = height - ((v - min) / range) * (height - 8) - 4;
                return `${x},${y}`;
            })
            .join(' ');

        return (
            <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
                <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={points}
                />
            </svg>
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md text-neutral-100 font-sans">
            <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#0d0f17] border border-cyan-500/30 rounded-2xl shadow-2xl shadow-cyan-950/40 overflow-hidden">
                
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800 bg-[#121524]">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                            <Cpu className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-bold tracking-wider text-cyan-300 font-mono">
                                    TFM ACADEMIC DEFENSE SUITE
                                </h2>
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                                    0 TOKENS / 100% DETERMINISTIC
                                </span>
                            </div>
                            <p className="text-xs text-neutral-400">
                                Empirical Kinematics, DDA Flow Controller & Biometric Anticheat
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-neutral-800 bg-[#0a0c13] px-3 gap-2 overflow-x-auto text-xs font-mono">
                    <button
                        onClick={() => setActiveTab('KINEMATICS')}
                        className={`py-2.5 px-3 border-b-2 font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                            activeTab === 'KINEMATICS'
                                ? 'border-cyan-400 text-cyan-300 bg-cyan-950/20'
                                : 'border-transparent text-neutral-400 hover:text-neutral-200'
                        }`}
                    >
                        <Activity className="w-3.5 h-3.5" /> KINEMATICS & JERK
                    </button>
                    <button
                        onClick={() => setActiveTab('DDA_FLOW')}
                        className={`py-2.5 px-3 border-b-2 font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                            activeTab === 'DDA_FLOW'
                                ? 'border-purple-400 text-purple-300 bg-purple-950/20'
                                : 'border-transparent text-neutral-400 hover:text-neutral-200'
                        }`}
                    >
                        <Zap className="w-3.5 h-3.5" /> DDA FLOW STATE
                    </button>
                    <button
                        onClick={() => setActiveTab('ANTICHEAT')}
                        className={`py-2.5 px-3 border-b-2 font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                            activeTab === 'ANTICHEAT'
                                ? 'border-emerald-400 text-emerald-300 bg-emerald-950/20'
                                : 'border-transparent text-neutral-400 hover:text-neutral-200'
                        }`}
                    >
                        <ShieldCheck className="w-3.5 h-3.5" /> BIOMETRIC ANTICHEAT
                    </button>
                    <button
                        onClick={() => setActiveTab('FITTS_HCI')}
                        className={`py-2.5 px-3 border-b-2 font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                            activeTab === 'FITTS_HCI'
                                ? 'border-amber-400 text-amber-300 bg-amber-950/20'
                                : 'border-transparent text-neutral-400 hover:text-neutral-200'
                        }`}
                    >
                        <Award className="w-3.5 h-3.5" /> FITTS' LAW (HCI)
                    </button>
                </div>

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                    {exportNotice && (
                        <div className="p-3 bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 text-xs rounded-xl flex items-center gap-2 animate-fadeIn">
                            <ShieldCheck className="w-4 h-4 shrink-0" />
                            {exportNotice}
                        </div>
                    )}

                    {/* TAB 1: KINEMATICS */}
                    {activeTab === 'KINEMATICS' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="p-3.5 rounded-xl bg-neutral-900/70 border border-neutral-800">
                                    <div className="text-[11px] text-cyan-400 font-mono uppercase">Instant Velocity</div>
                                    <div className="text-xl font-bold font-mono mt-1 text-white">
                                        {samples.length > 0 ? samples[samples.length - 1].velocity.toFixed(0) : '0'}{' '}
                                        <span className="text-xs text-neutral-400 font-normal">px/s</span>
                                    </div>
                                    <div className="mt-2 h-10">
                                        {renderSparkline(samples.map(s => s.velocity), '#00f5ff', 40)}
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-xl bg-neutral-900/70 border border-neutral-800">
                                    <div className="text-[11px] text-purple-400 font-mono uppercase">Acceleration (d²x/dt²)</div>
                                    <div className="text-xl font-bold font-mono mt-1 text-white">
                                        {samples.length > 0 ? samples[samples.length - 1].accel.toFixed(0) : '0'}{' '}
                                        <span className="text-xs text-neutral-400 font-normal">px/s²</span>
                                    </div>
                                    <div className="mt-2 h-10">
                                        {renderSparkline(samples.map(s => s.accel), '#c084fc', 40)}
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-xl bg-neutral-900/70 border border-neutral-800">
                                    <div className="text-[11px] text-amber-400 font-mono uppercase">Jerk (d³x/dt³) - Smoothness</div>
                                    <div className="text-xl font-bold font-mono mt-1 text-white">
                                        {samples.length > 0 ? (samples[samples.length - 1].jerk / 1000).toFixed(1) : '0'}k{' '}
                                        <span className="text-xs text-neutral-400 font-normal">px/s³</span>
                                    </div>
                                    <div className="mt-2 h-10">
                                        {renderSparkline(samples.map(s => s.jerk), '#fbbf24', 40)}
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-neutral-900/50 border border-neutral-800">
                                <h3 className="text-xs font-bold text-neutral-300 font-mono uppercase tracking-wider mb-2">
                                    Modelado Cinemático de Flash & Hogan (Minimum Jerk Trajectory)
                                </h3>
                                <p className="text-xs text-neutral-400 leading-relaxed">
                                    El perfil de aceleración táctil sigue una curva lognormal con descompresión asintótica. 
                                    La derivada de tercer orden (Jerk) confirma la transición natural de energía cinética entre la fase de impulso balístico humano y el rozamiento mecánico del sistema.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: DDA FLOW STATE */}
                    {activeTab === 'DDA_FLOW' && (
                        <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div>
                                    <div className="text-xs text-neutral-400 font-mono uppercase">Estado de Flujo Actual (Csikszentmihalyi)</div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className={`px-2.5 py-1 text-xs font-bold font-mono rounded-lg border ${
                                            ddaState.flowState === 'FLOW_OPTIMAL'
                                                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/50'
                                                : ddaState.flowState === 'FRUSTRATION'
                                                ? 'bg-rose-950/60 text-rose-300 border-rose-500/50'
                                                : 'bg-amber-950/60 text-amber-300 border-amber-500/50'
                                        }`}>
                                            {ddaState.flowState} (Index: {ddaState.flowIndex > 0 ? `+${ddaState.flowIndex}` : ddaState.flowIndex})
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 text-xs font-mono">
                                    <div>
                                        <div className="text-neutral-400">Skill Rating</div>
                                        <div className="text-lg font-bold text-cyan-400">{ddaState.skillRating}/100</div>
                                    </div>
                                    <div>
                                        <div className="text-neutral-400">Challenge Level</div>
                                        <div className="text-lg font-bold text-purple-400">{ddaState.challengeLevel}/100</div>
                                    </div>
                                    {onResetDDA && (
                                        <button
                                            onClick={onResetDDA}
                                            className="p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                                            title="Reset DDA Calibration"
                                        >
                                            <RefreshCw className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                                <div className="p-3 rounded-xl bg-neutral-900/50 border border-neutral-800">
                                    <span className="text-neutral-400">Friction Multiplier:</span>
                                    <div className="text-base font-bold text-cyan-300 mt-1">{ddaState.frictionMultiplier}x</div>
                                    <p className="text-[10px] text-neutral-500 mt-1">Regulación PID de desaceleración</p>
                                </div>
                                <div className="p-3 rounded-xl bg-neutral-900/50 border border-neutral-800">
                                    <span className="text-neutral-400">Thermal Dissipation:</span>
                                    <div className="text-base font-bold text-purple-300 mt-1">{ddaState.thermalDissipationMod}x</div>
                                    <p className="text-[10px] text-neutral-500 mt-1">Velocidad de enfriamiento del burnout</p>
                                </div>
                                <div className="p-3 rounded-xl bg-neutral-900/50 border border-neutral-800">
                                    <span className="text-neutral-400">Target Window Mod:</span>
                                    <div className="text-base font-bold text-amber-300 mt-1">{ddaState.targetWindowModifier}x</div>
                                    <p className="text-[10px] text-neutral-500 mt-1">Tolerancia milimétrica del objetivo</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 3: BIOMETRIC ANTICHEAT */}
                    {activeTab === 'ANTICHEAT' && (
                        <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 flex items-center justify-between">
                                <div>
                                    <div className="text-xs text-neutral-400 font-mono uppercase">Biometric Trust Integrity</div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <div className="text-2xl font-bold font-mono text-emerald-400">
                                            {anticheatStatus.biometricTrustScore}%
                                        </div>
                                        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 font-mono">
                                            HARDENED
                                        </span>
                                    </div>
                                </div>
                                <div className="text-right text-xs font-mono">
                                    <div className="text-neutral-400">Active Pointer Lock:</div>
                                    <div className="text-neutral-200 mt-0.5">
                                        {anticheatStatus.activePointerId !== null ? `ID #${anticheatStatus.activePointerId}` : 'IDLE (Unpinned)'}
                                    </div>
                                    <div className="text-[11px] text-neutral-500 mt-1">
                                        Contact: {anticheatStatus.fingerContactDuration}ms / Max 850ms
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-xs font-bold text-neutral-300 font-mono uppercase tracking-wider">
                                    Mecanismos de Protección Implementados (Respuesta a Preguntas de TFM)
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                    <div className="p-3 rounded-lg bg-neutral-900/40 border border-neutral-800/80">
                                        <div className="font-bold text-cyan-300 font-mono">1. Bloqueo de Multitouch</div>
                                        <p className="text-neutral-400 mt-1 text-[11px]">
                                            El sistema bloquea inmediatamente cualquier puntero secundario concurrente, anulando impulsos deshonestos con dos o más dedos simultáneos.
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-neutral-900/40 border border-neutral-800/80">
                                        <div className="font-bold text-cyan-300 font-mono">2. Prevención de Infinite Finger Drag</div>
                                        <p className="text-neutral-400 mt-1 text-[11px]">
                                            Un swipe humano balístico dura entre 100 y 750ms. Si el usuario retiene el dedo para controlar milimétricamente el avance, el drag expira y aplica frenada de alta fricción.
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-neutral-900/40 border border-neutral-800/80">
                                        <div className="font-bold text-cyan-300 font-mono">3. Filtro de Inversión Direccional</div>
                                        <p className="text-neutral-400 mt-1 text-[11px]">
                                            Previene que el jugador suba y baje el dedo oscilando en la misma tirada sin levantarlo, cancelando la inercia acumulada.
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-neutral-900/40 border border-neutral-800/80">
                                        <div className="font-bold text-cyan-300 font-mono">4. Detección de Jerk Sobrehumano</div>
                                        <p className="text-neutral-400 mt-1 text-[11px]">
                                            Filtra saltos de posición instantáneos inyectados por bots o scripts automáticos (&gt;280,000 px/s²).
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {anticheatStatus.lastViolation && (
                                <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 font-mono">
                                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                                    <span>Última alerta: {anticheatStatus.lastViolation.message}</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 4: FITTS' LAW HCI */}
                    {activeTab === 'FITTS_HCI' && (
                        <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800">
                                <h3 className="text-xs font-bold text-neutral-300 font-mono uppercase tracking-wider mb-2">
                                    Formulación de Shannon de la Ley de Fitts: $ID = \log_2(2D / W)$
                                </h3>
                                <p className="text-xs text-neutral-400 leading-relaxed">
                                    Evalúa la eficiencia de interacción del usuario comparando la dificultad de adquisición ($ID$ en bits) con el tiempo de ejecución motora ($MT$ en segundos) para obtener el rendimiento ($IP = ID/MT$).
                                </p>
                            </div>

                            {fittsList.length === 0 ? (
                                <div className="p-6 text-center text-xs text-neutral-500 font-mono rounded-xl bg-neutral-900/30 border border-neutral-800">
                                    Juega una ronda en modo Target Match o Versus AI para registrar ensayos empíricos de Fitts.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs font-mono">
                                        <thead>
                                            <tr className="border-b border-neutral-800 text-neutral-400">
                                                <th className="py-2 px-3">Target (cm)</th>
                                                <th className="py-2 px-3">Tolerance W</th>
                                                <th className="py-2 px-3">ID (bits)</th>
                                                <th className="py-2 px-3">Time MT (s)</th>
                                                <th className="py-2 px-3">IP (bits/s)</th>
                                                <th className="py-2 px-3">Accuracy</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
                                            {fittsList.map((f, i) => (
                                                <tr key={i} className="hover:bg-neutral-800/30">
                                                    <td className="py-2 px-3 text-cyan-300 font-bold">{f.targetDistance}</td>
                                                    <td className="py-2 px-3">{f.targetWidth}</td>
                                                    <td className="py-2 px-3 text-purple-300">{f.indexOfDifficulty}</td>
                                                    <td className="py-2 px-3">{f.movementTime}</td>
                                                    <td className="py-2 px-3 text-emerald-300 font-bold">{f.throughput}</td>
                                                    <td className="py-2 px-3">{f.accuracy}%</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer with Academic Data Exporters */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 border-t border-neutral-800 bg-[#0d0f17]">
                    <div className="text-[11px] text-neutral-400 font-mono">
                        Dataset listo para tribunales de TFM (SPSS / R / Pandas / LaTeX).
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                            onClick={handleDownloadCSV}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-mono font-medium rounded-lg transition-colors border border-neutral-700"
                        >
                            <Download className="w-3.5 h-3.5 text-cyan-400" /> EXPORT CSV
                        </button>
                        <button
                            onClick={handleDownloadJSON}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold rounded-lg transition-colors shadow-lg shadow-cyan-900/30"
                        >
                            <Download className="w-3.5 h-3.5" /> EXPORT JSON
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};
