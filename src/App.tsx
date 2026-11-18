/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, Component } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App as CapacitorApp } from '@capacitor/app';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { InAppReview } from '@capacitor-community/in-app-review';
import { Shovel, Bone, ThumbsUp, Eye, Shield, Flame, Crown, Zap, Timer, Target as TargetIcon, Trophy, Volume2, VolumeX, Cpu, Bot, Compass, ShieldAlert, Share2 } from 'lucide-react';
import { audio } from './audio';
import { AnticheatEngine, AnticheatStatus } from './physics/anticheatEngine';
import { DDAEngine, DDAState } from './ai/ddaEngine';
import { GhostEngine, GhostState } from './ai/ghostEngine';
import { PCGEngine, TerrainFeature } from './ai/pcgEngine';
import { academicTelemetry } from './telemetry/academicMetrics';
import { AcademicDefenseModal } from './components/AcademicDefenseModal';
import { ViralShareModal } from './components/ViralShareModal';

const TRANSLATIONS = {
  en: {
    heroTitle: "SCROLL CHALLENGE",
    heroSub: "THE ULTIMATE SCROLLING SPORT",
    tfmDefenseBtn: "DEFENSE TFM",
    versusAi: "VERSUS GHOST AI",
    versusAiDesc: "Biomechanical Rival\nGaussian-Markov Delay",
    pcgCorridor: "PROCEDURAL RUN",
    pcgCorridorDesc: "Deterministic PCG\nBoosts & Gravel Traps",
    anticheatBlocked: "MULTITOUCH BLOCKED! 1 FINGER ONLY",
    anticheatTimeout: "BALLISTIC FLICK TIMEOUT! RELEASE FINGER",
    anticheatScrub: "SCRUBBING BLOCKED! OSCILLATION CANCELLED",
    loginBtn: "LOGIN WITH GOOGLE",
    rankingsBtn: "RANKINGS",
    singleFlick: "ONE SHOT",
    singleFlickDesc: "1 brutal swipe.\nMax Inertia.",
    bestOdometer: "BEST:",
    sprint15: "15s SPRINT",
    sprint15Desc: "15 seconds.\nManage the heat.",
    targetHit: "TARGET HIT",
    targetHitDesc: "3 swipes.\nHit the exact mark.",
    systemHalted: "SYSTEM HALTED",
    targetModeTitle: "TARGET MATCH",
    targetLabel: "TARGET:",
    reachedLabel: "REACHED:",
    accuracyLabel: "ACCURACY (FINAL SCORE)",
    finalDepthLabel: "SCROLL DIST. (cm)",
    shareResults: "SHARE RESULTS",
    shareAlert: "Copied to clipboard",
    shareTargetText: "I achieved {perc}% accuracy in SCROLL CHALLENGE's target mode! Surgeon precision. What about you? #ScrollChallenge",
    shareDiveText: "I just reached {depth}cm in SCROLL CHALLENGE! Beat my mark. #ScrollChallenge",
    rebootSystem: "REBOOT SYSTEM",
    worldRankings: "WORLD RANKINGS",
    authRequired: "AUTH REQUIRED",
    closeBtn: "CLOSE",
    dive: "SHOT",
    time: "SPRINT",
    target: "TARGET",
    global: "GLOBAL",
    fetchingCloud: "FETCHING CLOUD DATA...",
    noDataFound: "NO DATA FOUND FOR THIS REGION/MODE.",
    pilotId: "PILOT ID:",
    regionLabel: "REGION:",
    bullseye: "BULLSEYE",
    pilotConfig: "PILOT CONFIGURATION",
    callsignLabel: "CALLSIGN (NICKNAME)",
    placeholderNick: "Enter nickname",
    cancelBtn: "CANCEL",
    confirmBtn: "CONFIRM",
    syncingBtn: "SYNCING...",
    hudPulse: "System Pulse",
    hudAttempts: "ATTEMPTS",
    hudRemaining: "Remaining",
    hudSystemJammed: "SYSTEM JAMMED",
    hudCooling: "COOLING DOWN...",
    hudShadow: "SHADOW (RIVAL)",
    hudUnknown: "UNKNOWN",
    hudDepth: "Scroll Distance",
    hudBurnout: "FINGER BURNOUT METER",
    hudIfFull: "IF FULL = JAMMED!",
    hudFriction: "SCROLL RESISTANCE (Increases with depth)",
    milestoneUnlocked: "Achievement Unlocked",
    flicksLeft: "SWIPES | TGT:",
    flicksShort: "SWIPES",
    goShort: "GO",
    m1_name: "Office Mole",
    m1_desc: "You've started digging your own digital grave.",
    m2_name: "Tennis Elbow",
    m2_desc: "Inertia is taking its toll.",
    m3_name: "Titanium Thumb",
    m3_desc: "You definitely need a break.",
    m4_name: "End of Internet",
    m4_desc: "You've seen things no one would believe.",
    m5_name: "Helm's Deep",
    m5_desc: "Even dwarves fear digging this deep.",
    m6_name: "Earth's Core",
    m6_desc: "You are melting your screen's glass.",
    m7_name: "Scroll God",
    m7_desc: "Your thumb now has a consciousness of its own.",
    newRecordText: "NEW RECORD!",
    burnoutToggle: "FINGER BURNOUT MECHANIC",
    burnoutEnabled: "ENABLED",
    burnoutDisabled: "DISABLED",
    soundToggle: "SOUND EFFECTS",
    soundEnabled: "ENABLED",
    soundDisabled: "MUTED",
    arcadeMode: "ARCADE MODE",
    arcadeLevel: "LEVEL",
    levelClear: "LEVEL CLEARED!",
    nextLevel: "NEXT LEVEL",
    retryLevel: "RETRY LEVEL",
    arcadeCompleted: "ARCADE COMPLETED!",
    partyMode: "PARTY MODE", players: "PLAYERS", passDevice: "PASS THE DEVICE TO", player: "PLAYER", ready: "READY", results: "FINAL RESULTS", accuracy: "ACCURACY", winner: "WINS!", tie: "IT'S A TIE!", startParty: "START PARTY", targetDepthIs: "TARGET IS",
    dailyTitle: "DAILY CHALLENGE",
    dailyDay: "DAY",
    dailyStreak: "STREAK",
    dailyDone: "PLAYED",
    dailyAgain: "PLAY AGAIN",
    dailyPlay: "PLAY DAILY",
    dailyShareBtn: "SHARE",
    dailyCopied: "Copied to clipboard",
    dailyDesc: "Same challenge for everyone. New every 24h.",
    howToTitle: "HOW TO PLAY",
    howToIntro: "Swipe up to scroll. The faster the swipe, the further it goes (inertia). The screen heats up: if it overflows, you jam.",
    howToShotTitle: "ONE SHOT",
    howToShotDesc: "Just one swipe. Make it count: maximum inertia, maximum distance.",
    howToSprintTitle: "15s SPRINT",
    howToSprintDesc: "15 seconds. Unlimited swipes. Manage the heat so you don't jam.",
    howToTargetTitle: "TARGET MATCH",
    howToTargetDesc: "3 swipes to stop exactly on the target cm. Closer = more accuracy.",
    ageRangeTitle: "AGE RANGE",
    ageRangeHint: "Punishments will adapt to this group.",
    ageKids: "KIDS",
    ageKidsDesc: "6-12 yrs",
    ageTeens: "TEENS",
    ageTeensDesc: "13-17 yrs",
    ageAdults: "ADULTS",
    ageAdultsDesc: "18+",
    ageMixed: "FAMILY",
    ageMixedDesc: "All ages",
  },
  es: {
    heroTitle: "SCROLL CHALLENGE",
    heroSub: "EL DEPORTE DE SCROLL DEFINITIVO",
    tfmDefenseBtn: "DEFENSA TFM",
    versusAi: "VERSUS IA FANTASMA",
    versusAiDesc: "Rival Biomecánico\nRetardo Gaussiano-Markov",
    pcgCorridor: "CARRERA PROCEDIMENTAL",
    pcgCorridorDesc: "PCG Determinista\nTurbulencias y Trampas",
    anticheatBlocked: "¡MULTITOQUE BLOQUEADO! UN SOLO DEDO",
    anticheatTimeout: "¡TIEMPO AGOTADO! SUELTA EL DEDO TRAS EL IMPULSO",
    anticheatScrub: "¡MOVIMIENTO OSCILATORIO CANCELADO!",
    loginBtn: "ACCEDER CON GOOGLE",
    rankingsBtn: "RANKINGS",
    singleFlick: "UN DISPARO",
    singleFlickDesc: "1 swipe brutal.\nInercia Máxima.",
    bestOdometer: "RÉCORD:",
    sprint15: "SPRINT 15s",
    sprint15Desc: "15 segundos.\nControla el calor.",
    targetHit: "OBJETIVO",
    targetHitDesc: "3 impulsos.\nFrena en la marca exacta.",
    systemHalted: "SISTEMA DETENIDO",
    targetModeTitle: "PARTIDA DE OBJETIVO",
    targetLabel: "OBJETIVO:",
    reachedLabel: "ALCANZADO:",
    accuracyLabel: "PRECISIÓN (PUNTUACIÓN FINAL)",
    finalDepthLabel: "DISTANCIA (cm)",
    shareResults: "COMPARTIR RESULTADO",
    shareAlert: "Copiado al portapapeles",
    shareTargetText: "¡He logrado una precisión del {perc}% en SCROLL CHALLENGE! Precisión de cirujano. ¿Y tú qué? #ScrollChallenge",
    shareDiveText: "¡He alcanzado {depth}cm en SCROLL CHALLENGE! Supera mi marca. #ScrollChallenge",
    rebootSystem: "REINICIAR SISTEMA",
    worldRankings: "RANKING GLOBAL",
    authRequired: "REQUIERE SESIÓN",
    closeBtn: "CERRAR",
    dive: "DISPARO",
    time: "SPRINT",
    target: "OBJETIVO",
    global: "GLOBAL",
    fetchingCloud: "OBTENIENDO DATOS...",
    noDataFound: "NO HAY DATOS PARA ESTA REGIÓN/MODO.",
    pilotId: "ID PILOTO:",
    regionLabel: "REGIÓN:",
    bullseye: "¡DIANA!",
    pilotConfig: "CONFIGURACIÓN",
    callsignLabel: "ALIAS (APODO)",
    placeholderNick: "Introduce tu apodo",
    cancelBtn: "CANCELAR",
    confirmBtn: "CONFIRMAR",
    syncingBtn: "GUARDANDO...",
    hudPulse: "Pulso del Sist.",
    hudAttempts: "INTENTOS",
    hudRemaining: "Restante",
    hudSystemJammed: "SISTEMA BLOQUEADO",
    hudCooling: "ENFRIANDO...",
    hudShadow: "FANTASMA (RIVAL)",
    hudUnknown: "DESCONOCIDO",
    hudDepth: "Distancia",
    hudBurnout: "MEDIDOR DE QUEMADURA",
    hudIfFull: "¡SI SE LLENA = BLOQUEO!",
    hudFriction: "RESISTENCIA AL SCROLL (Aumenta abajo)",
    milestoneUnlocked: "Logro Desbloqueado",
    flicksLeft: "INTENTOS | META:",
    flicksShort: "INTENTOS",
    goShort: "GO",
    m1_name: "Topo de Oficina",
    m1_desc: "Has empezado a cavar tu propia tumba digital.",
    m2_name: "Codo de Tenista",
    m2_desc: "La inercia empieza a pasarte factura.",
    m3_name: "Pulgar de Titanio",
    m3_desc: "Definitivamente necesitas un descanso.",
    m4_name: "El Fin del Internet",
    m4_desc: "Has visto cosas que nadie creería.",
    m5_name: "Abismo de Helm",
    m5_desc: "Incluso los enanos temen cavar tan hondo.",
    m6_name: "Núcleo Terrestre",
    m6_desc: "Estás fundiendo el cristal de tu pantalla.",
    m7_name: "Dios del Scroll",
    m7_desc: "Tu pulgar ahora tiene consciencia propia.",
    newRecordText: "¡NUEVO RÉCORD!",
    burnoutToggle: "MECÁNICA DE QUEMADURA",
    burnoutEnabled: "ACTIVADA",
    burnoutDisabled: "DESACTIVADA",
    soundToggle: "EFECTOS DE SONIDO",
    soundEnabled: "ACTIVADO",
    soundDisabled: "SILENCIADO",
    arcadeMode: "MODO ARCADE",
    arcadeLevel: "NIVEL",
    levelClear: "¡NIVEL COMPLETADO!",
    nextLevel: "SIGUIENTE NIVEL",
    retryLevel: "REINTENTAR",
    arcadeCompleted: "¡ARCADE COMPLETADO!",
    partyMode: "MODO FIESTA", players: "JUGADORES", passDevice: "PÁSALE EL MÓVIL A", player: "JUGADOR", ready: "LISTO", results: "RESULTADOS", accuracy: "PRECISIÓN", winner: "¡GANA!", tie: "¡EMPATE!", startParty: "EMPEZAR FIESTA", targetDepthIs: "EL OBJETIVO ES",
    dailyTitle: "RETO DEL DÍA",
    dailyDay: "DÍA",
    dailyStreak: "RACHA",
    dailyDone: "JUGADO",
    dailyAgain: "REINTENTAR",
    dailyPlay: "JUGAR DAILY",
    dailyShareBtn: "COMPARTIR",
    dailyCopied: "Copiado al portapapeles",
    dailyDesc: "Mismo reto para todos. Nuevo cada 24h.",
    howToTitle: "CÓMO JUGAR",
    howToIntro: "Desliza hacia arriba para hacer scroll. Cuanto más rápido el gesto, más lejos llega (inercia). La pantalla se calienta: si se desborda, se bloquea.",
    howToShotTitle: "UN DISPARO",
    howToShotDesc: "Un solo swipe. Hazlo contar: inercia máxima, distancia máxima.",
    howToSprintTitle: "SPRINT 15s",
    howToSprintDesc: "15 segundos. Swipes ilimitados. Controla el calor para no bloquearte.",
    howToTargetTitle: "PARTIDA DE OBJETIVO",
    howToTargetDesc: "3 swipes para frenar justo en los cm objetivo. Cuanto más cerca, más precisión.",
    ageRangeTitle: "RANGO DE EDAD",
    ageRangeHint: "Los castigos se adaptarán al grupo.",
    ageKids: "NIÑOS",
    ageKidsDesc: "6-12 años",
    ageTeens: "ADOLES.",
    ageTeensDesc: "13-17 años",
    ageAdults: "ADULTOS",
    ageAdultsDesc: "18+",
    ageMixed: "FAMILIA",
    ageMixedDesc: "Todas las edades",
  }
};

type Language = 'en' | 'es';
type AgeRange = 'kids' | 'teens' | 'adults' | 'mixed';
type Mode = 'menu' | 'dive' | 'time' | 'target' | 'gameover' | 'multi_transition' | 'multi_results';

interface GameState {
  velocity: number;
  depth: number;
  heat: number;
  isJammed: boolean;
  jamEndTime: number;
  mode: Mode;
  playedMode: 'dive' | 'time' | 'target';
  targetGolfMode: boolean;
  swipesLeft: number;
  timeLeft: number;
  targetDepth: number;
  highScoreDive: number;
  highScoreTime: number;
  highScoreTarget: number;
  lastMilestoneIdx: number;
  isDragging: boolean;
  lastY: number;
  lastTime: number;
  hapticAccumulator: number;
  lang: Language;
  isNewRecord: boolean;
  burnoutEnabled: boolean;
  hasStarted: boolean;
  multiplayer: {
    active: boolean;
    numPlayers: number;
    currentPlayer: number;
    playerNames: string[];
    scores: { player: number, name: string, depth: number, acc: number }[];
    ageRange: AgeRange;
  };
  isDaily: boolean;
  dailyConfig: DailyConfig | null;
  isVersusAi: boolean;
  isPcgCorridor: boolean;
  pcgFeatures: TerrainFeature[];
  activePcgFeature: TerrainFeature | null;
  roundStartTime: number;
}

const MAX_PLAYERS = 20;

// Daily Challenge: deterministic from local date. Same params for everyone, no server needed.
const DAILY_EPOCH = '2026-05-11'; // Day #1

function todayKey(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
}

function daysBetween(a: string, b: string): number {
    const da = new Date(a + 'T00:00:00').getTime();
    const db = new Date(b + 'T00:00:00').getTime();
    return Math.round((db - da) / 86400000);
}

function dailyDayNumber(): number {
    return daysBetween(DAILY_EPOCH, todayKey()) + 1;
}

function mulberry32(seed: number): () => number {
    return function () {
        seed |= 0;
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

interface DailyConfig {
    date: string;
    dayNumber: number;
    mode: 'dive' | 'time' | 'target';
    targetDepth: number;
    burnoutEnabled: boolean;
}

const DAILY_MAX_ATTEMPTS = 3;

function getDailyConfig(): DailyConfig {
    const key = todayKey();
    const seed = key.split('-').reduce((a, p) => a * 100 + parseInt(p, 10), 0);
    const r = mulberry32(seed);
    r(); // burn one for variety vs previous version
    const targetDepth = Math.floor(r() * 80) + 20;
    const burnoutEnabled = r() > 0.5;
    return { date: key, dayNumber: dailyDayNumber(), mode: 'target', targetDepth, burnoutEnabled };
}

interface DailyResult {
    date: string;
    mode: 'dive' | 'time' | 'target';
    score: number; // best accuracy % across attempts
    targetDepth?: number;
    attempts: number;
    bonusGranted?: boolean;
}

function loadDailyHistory(): Record<string, DailyResult> {
    try {
        const raw = localStorage.getItem('sc_daily_history');
        const parsed = raw ? JSON.parse(raw) : {};
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch {
        return {};
    }
}

// --- Feature Flags ---
interface FeatureFlags {
    latestVersionCode?: number;
    message?: string;
    disabledFeatures?: string[];
}
const DEFAULT_FLAGS: FeatureFlags = {};

async function fetchFeatureFlags(): Promise<FeatureFlags> {
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        const res = await fetch('https://diegocalleb.github.io/Scroll-Challenge/flags.json', {
            signal: controller.signal,
            cache: 'no-store',
        });
        clearTimeout(timeout);
        if (!res.ok) return DEFAULT_FLAGS;
        return await res.json() as FeatureFlags;
    } catch {
        return DEFAULT_FLAGS;
    }
}

// --- Error reporting ---
interface StoredError { message: string; stack?: string; timestamp: string; userAgent: string; }

function storeError(err: Error, context?: string): void {
    try {
        const errors: StoredError[] = JSON.parse(localStorage.getItem('sc_errors') || '[]');
        errors.unshift({
            message: `${context ? `[${context}] ` : ''}${err.message}`,
            stack: err.stack?.split('\n').slice(0, 5).join('\n'),
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
        });
        if (errors.length > 10) errors.length = 10;
        localStorage.setItem('sc_errors', JSON.stringify(errors));
    } catch { /* silently ignore */ }
}

function openErrorReport(): void {
    const errors: StoredError[] = JSON.parse(localStorage.getItem('sc_errors') || '[]');
    const body = errors.length > 0
        ? errors.map((e, i) => `#${i + 1} [${e.timestamp}]\n${e.message}\n${e.stack || ''}`).join('\n\n---\n\n')
        : 'No error details recorded.';
    const ua = errors[0]?.userAgent || navigator.userAgent;
    window.open(
        `mailto:diego.delacalleb@gmail.com?subject=Scroll%20Challenge%20v1.2.0%20Error%20Report&body=${encodeURIComponent(`Device: ${ua}\n\n---\n\n${body}`)}`,
        '_blank'
    );
}

// --- Error Boundary ---
export class ErrorBoundary extends (Component as any) {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError(): { hasError: boolean } {
        return { hasError: true };
    }
    componentDidCatch(error: Error, info: React.ErrorInfo): void {
        storeError(error, info.componentStack?.split('\n')[1]?.trim());
    }
    render() {
        if (this.state.hasError) {
            return (
                <div style={{ position: 'fixed', inset: 0, background: '#000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', padding: '32px', fontFamily: 'monospace', color: '#fff', textAlign: 'center' }}>
                    <div style={{ fontSize: '48px' }}>⚠️</div>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', letterSpacing: '0.2em' }}>SYSTEM ERROR</div>
                    <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px' }}>An unexpected error occurred.</div>
                    <button
                        onClick={() => this.setState({ hasError: false })}
                        style={{ marginTop: '12px', padding: '8px 24px', border: '1px solid rgba(34,211,238,0.5)', color: '#67e8f9', background: 'transparent', borderRadius: '8px', cursor: 'pointer', fontSize: '14px' }}
                    >
                        RETRY
                    </button>
                    <button
                        onClick={openErrorReport}
                        style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                        Report problem
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}

const PLAYSTORE_URL = 'https://play.google.com/store/apps/details?id=com.scrollchallenge.game&pcampaignid=web_share';
const TARGET_HIT_THRESHOLD = 95; // % mínimo para considerar acierto en modo target/golf

async function shareText(title: string, text: string, fallbackAlert: string): Promise<boolean> {
    try {
        const canNative = await Share.canShare().then(r => r.value).catch(() => false);
        if (canNative) {
            await Share.share({ title, text, dialogTitle: title });
            return true;
        }
    } catch (e) {
        if (e && typeof e === 'object' && 'message' in e && /cancel/i.test(String((e as any).message))) {
            return false;
        }
    }
    try {
        if (typeof navigator !== 'undefined' && (navigator as any).share) {
            await (navigator as any).share({ title, text });
            return true;
        }
        await navigator.clipboard.writeText(text);
        alert(fallbackAlert);
        return true;
    } catch (e) {
        return false;
    }
}

interface ShareCardData {
    mode: 'dive' | 'time' | 'target' | 'daily';
    score: number;
    targetDepth?: number;
    dayNumber?: number;
    isRecord?: boolean;
}

async function generateShareCard(data: ShareCardData): Promise<File | null> {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const grad = ctx.createLinearGradient(0, 0, 0, 1080);
        grad.addColorStop(0, '#0a0a1a');
        grad.addColorStop(1, '#1a1a3a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1080, 1080);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 52px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SCROLL CHALLENGE', 540, 130);

        const modeColors: Record<string, string> = { dive: '#f97316', time: '#22d3ee', target: '#a78bfa', daily: '#34d399' };
        const modeLabels: Record<string, string> = { dive: 'ONE SHOT', time: '15s SPRINT', target: 'TARGET', daily: 'DAILY GOLF' };
        ctx.fillStyle = modeColors[data.mode] || '#22d3ee';
        ctx.font = 'bold 36px monospace';
        ctx.fillText(modeLabels[data.mode] || data.mode.toUpperCase(), 540, 200);

        const isPercentage = data.mode === 'target' || data.mode === 'daily';
        const scoreText = isPercentage ? `${data.score.toFixed(0)}%` : `${data.score.toFixed(1)}cm`;
        ctx.fillStyle = isPercentage && data.score >= TARGET_HIT_THRESHOLD ? '#4ade80' : isPercentage && data.score > 0 ? '#facc15' : '#ffffff';
        ctx.font = 'bold 220px monospace';
        ctx.fillText(scoreText, 540, 580);

        if (data.targetDepth) {
            ctx.fillStyle = '#888888';
            ctx.font = '32px monospace';
            ctx.fillText(`Target: ${data.targetDepth}cm`, 540, 650);
        }

        if (data.mode === 'daily' && data.dayNumber) {
            ctx.fillStyle = '#aaaaaa';
            ctx.font = '36px monospace';
            ctx.fillText(`Daily #${data.dayNumber}`, 540, 710);
            const pct = data.score;
            const filled = Math.round(pct / 10);
            const barColor = pct >= TARGET_HIT_THRESHOLD ? '#4ade80' : pct >= 70 ? '#facc15' : pct >= 40 ? '#fb923c' : '#f87171';
            const blockW = 72, blockH = 36, gap = 8;
            const totalW = 10 * blockW + 9 * gap;
            const startX = (1080 - totalW) / 2;
            for (let i = 0; i < 10; i++) {
                ctx.fillStyle = i < filled ? barColor : '#333333';
                ctx.fillRect(startX + i * (blockW + gap), 740, blockW, blockH);
            }
        }

        if (data.isRecord) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 40px monospace';
            ctx.fillText('★ NUEVO RÉCORD', 540, 880);
        }

        ctx.fillStyle = '#555555';
        ctx.font = '22px monospace';
        ctx.fillText('play.google.com/store/apps/details?id=com.scrollchallenge.game', 540, 980);

        return new Promise(resolve => {
            canvas.toBlob(blob => {
                if (!blob) return resolve(null);
                resolve(new File([blob], 'scroll-result.png', { type: 'image/png' }));
            }, 'image/png');
        });
    } catch {
        return null;
    }
}

async function shareResult(title: string, text: string, cardData: ShareCardData, fallbackAlert: string): Promise<boolean> {
    try {
        const file = await generateShareCard(cardData);
        if (file) {
            // Blob → base64 (sin el prefijo data:...)
            const base64 = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve((reader.result as string).split(',')[1]);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });

            const fileName = `scroll_result_${Date.now()}.png`;
            await Filesystem.writeFile({ path: fileName, data: base64, directory: Directory.Cache });
            const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
            await Share.share({ title, text, files: [uri], dialogTitle: title });

            // limpieza del archivo temporal
            Filesystem.deleteFile({ path: fileName, directory: Directory.Cache }).catch(() => {});
            return true;
        }
    } catch (e) {
        if (e && typeof e === 'object' && 'message' in e && /cancel/i.test(String((e as any).message))) {
            return false;
        }
    }
    return shareText(title, text, fallbackAlert);
}

async function shareDailyResult(cfg: DailyConfig, result: DailyResult, lang: Language): Promise<boolean> {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const pct = result.score;
    const filled = Math.round(pct / 10);
    let fillEmoji = '🟥';
    if (pct >= TARGET_HIT_THRESHOLD) fillEmoji = '🟩';
    else if (pct >= 70) fillEmoji = '🟨';
    else if (pct >= 40) fillEmoji = '🟧';
    const bar = fillEmoji.repeat(filled) + '⬜'.repeat(Math.max(0, 10 - filled));
    const scoreLabel = `${pct.toFixed(0)}%`;
    const text = `⛳ Scroll Challenge · Daily #${cfg.dayNumber}\n${t('targetHit')} GOLF · ${cfg.targetDepth}cm\n${bar} ${scoreLabel}\n\n${PLAYSTORE_URL}`;
    return shareResult(t('heroTitle'), text, {
        mode: 'daily',
        score: result.score,
        targetDepth: cfg.targetDepth,
        dayNumber: cfg.dayNumber,
        isRecord: false,
    }, t('dailyCopied'));
}

function grantDailyBonus(date: string): void {
    try {
        const history = loadDailyHistory();
        const existing = history[date];
        if (existing && !existing.bonusGranted) {
            history[date] = { ...existing, bonusGranted: true };
            localStorage.setItem('sc_daily_history', JSON.stringify(history));
        }
    } catch (e) { /* ignore */ }
}

function computeDailyStreak(history: Record<string, DailyResult>): number {
    let streak = 0;
    const d = new Date();
    for (let i = 0; i < 365; i++) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const key = `${y}-${m}-${dd}`;
        if (history[key]) {
            streak++;
            d.setDate(d.getDate() - 1);
        } else {
            // Today not played yet is OK — streak counts back from yesterday
            if (i === 0) { d.setDate(d.getDate() - 1); continue; }
            break;
        }
    }
    return streak;
}

const MILESTONES = [
  { depth: 5, key: "m1", icon: Shovel },
  { depth: 20, key: "m2", icon: Bone },
  { depth: 50, key: "m3", icon: ThumbsUp },
  { depth: 100, key: "m4", icon: Eye },
  { depth: 200, key: "m5", icon: Shield },
  { depth: 500, key: "m6", icon: Flame },
  { depth: 1000, key: "m7", icon: Crown }
];

const getBgColor = (depth: number) => {
  if (depth < 300) {
    let t = Math.min(depth / 300, 1);
    let r = 20 - 15 * t; 
    let g = 20 - 5 * t; 
    let b = 25 + 35 * t; 
    return `rgb(${r},${g},${b})`;
  } else if (depth < 800) {
    let t = Math.min((depth - 300) / 500, 1);
    let r = 5 + 55 * t; 
    let g = 15 - 10 * t; 
    let b = 60 - 55 * t; 
    return `rgb(${r},${g},${b})`;
  } else {
    return `rgb(60,5,5)`;
  }
}

const getNeonColor = (depth: number) => {
  if (depth < 300) return '#94a3b8'; 
  if (depth < 800) return '#22d3ee'; 
  return '#ef4444'; 
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
      const saved = localStorage.getItem('sc_lang');
      if (saved === 'en' || saved === 'es') return saved;
      return navigator.language.startsWith('es') ? 'es' : 'en';
  });
  const [burnoutEnabledSetting, setBurnoutEnabledSetting] = useState<boolean>(() => {
      const saved = localStorage.getItem('sc_burnout_opt');
      return saved === null ? true : saved === 'true';
  });
  const [soundEnabledSetting, setSoundEnabledSetting] = useState<boolean>(() => {
      const saved = localStorage.getItem('sc_sound_opt');
      return saved === null ? true : saved === 'true';
  });
  const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;

  const [uiMode, setUiMode] = useState<Mode>('menu');
  const [flashMilestone, setFlashMilestone] = useState<{name: string, depth: number, desc: string, icon?: any} | null>(null);
  const [localNickname, setLocalNickname] = useState(() => localStorage.getItem('sc_nickname') || 'Unknown Pilot');
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [opponent, setOpponent] = useState<{nickname: string, depth: number} | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>(DEFAULT_FLAGS);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const [showTfmDefense, setShowTfmDefense] = useState(false);
  const [showViralShare, setShowViralShare] = useState(false);
  const [anticheatAlert, setAnticheatAlert] = useState<string | null>(null);

  const anticheatRef = useRef<AnticheatEngine>(new AnticheatEngine((violation) => {
    audio.playAnticheatAlarm();
    let msg = 'MULTITOUCH BLOCKED! 1 FINGER ONLY';
    if (violation.type === 'DRAG_TIMEOUT') msg = 'BALLISTIC TIMEOUT: LIFT FINGER!';
    else if (violation.type === 'DIRECTION_INVERSION') msg = 'SCRUBBING CANCELLED!';
    else if (violation.type === 'SUPERHUMAN_JERK') msg = 'ANOMALOUS JERK DETECTED!';
    setAnticheatAlert(msg);
    setTimeout(() => setAnticheatAlert(null), 2500);
  }));
  const ddaRef = useRef<DDAEngine>(new DDAEngine());
  const ghostRef = useRef<GhostEngine>(new GhostEngine(0.85));
  const pcgRef = useRef<PCGEngine>(new PCGEngine(42));
  const [ghostUiState, setGhostUiState] = useState<GhostState | null>(null);
  const [activeFeatureUi, setActiveFeatureUi] = useState<TerrainFeature | null>(null);

  useEffect(() => {
      const timer = setTimeout(() => {
          setShowSplash(false);
      }, 1500);
      return () => clearTimeout(timer);
  }, []);

  const gameState = useRef<GameState>({
    velocity: 0,
    depth: 0,
    heat: 0,
    isJammed: false,
    jamEndTime: 0,
    mode: 'menu',
    playedMode: 'dive',
    targetGolfMode: false,
    swipesLeft: 1,
    timeLeft: 60,
    targetDepth: 0,
    highScoreDive: parseFloat(localStorage.getItem('dd_high_dive') || '0'),
    highScoreTime: parseFloat(localStorage.getItem('dd_high_time') || '0'),
    highScoreTarget: parseFloat(localStorage.getItem('dd_high_target_pct') || '0'),
    lastMilestoneIdx: -1,
    isDragging: false,
    lastY: 0,
    lastTime: performance.now(),
    hapticAccumulator: 0,
    lang: lang,
    isNewRecord: false,
    burnoutEnabled: burnoutEnabledSetting,
    hasStarted: false,
    multiplayer: {
      active: false,
      numPlayers: 1,
      currentPlayer: 1,
      playerNames: [],
      scores: [],
      ageRange: 'adults' as AgeRange,
    },
    isDaily: false,
    dailyConfig: null,
    isVersusAi: false,
    isPcgCorridor: false,
    pcgFeatures: [],
    activePcgFeature: null,
    roundStartTime: performance.now(),
  });

  useEffect(() => {
      gameState.current.lang = lang;
      localStorage.setItem('sc_lang', lang);
  }, [lang]);

  useEffect(() => {
      gameState.current.burnoutEnabled = burnoutEnabledSetting;
      localStorage.setItem('sc_burnout_opt', String(burnoutEnabledSetting));
  }, [burnoutEnabledSetting]);

  useEffect(() => {
      audio.setEnabled(soundEnabledSetting);
      localStorage.setItem('sc_sound_opt', String(soundEnabledSetting));
  }, [soundEnabledSetting]);

  const bgContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const depthRef = useRef<HTMLDivElement>(null);
  const heatBarRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const timerLabelRef = useRef<HTMLDivElement>(null);
  const jamOverlayRef = useRef<HTMLDivElement>(null);
  const hypeTextRef = useRef<HTMLDivElement>(null);

  const setUiModeRef = useRef(setUiMode);
  const setFlashMilestoneRef = useRef(setFlashMilestone);
  const localNicknameRef = useRef(localNickname);
  const triggerReviewRef = useRef<(isRecord: boolean) => void>(() => {});

  useEffect(() => {
    setUiModeRef.current = setUiMode;
    setFlashMilestoneRef.current = setFlashMilestone;
    localNicknameRef.current = localNickname;
  }, [setUiMode, setFlashMilestone, localNickname]);

  // In-App Review: trigger after personal record, with 30-day cooldown and 3-request max
  useEffect(() => {
    triggerReviewRef.current = (isRecord: boolean) => {
        if (!isRecord) return;
        try {
            const lastReview = parseInt(localStorage.getItem('sc_review_last') || '0', 10);
            const reviewCount = parseInt(localStorage.getItem('sc_review_count') || '0', 10);
            const thirtyDays = 30 * 24 * 60 * 60 * 1000;
            if (reviewCount >= 3 || (lastReview > 0 && Date.now() - lastReview < thirtyDays)) return;
            setTimeout(async () => {
                try {
                    await InAppReview.requestReview();
                    localStorage.setItem('sc_review_last', String(Date.now()));
                    localStorage.setItem('sc_review_count', String(reviewCount + 1));
                } catch { /* silently ignore */ }
            }, 2000);
        } catch { /* silently ignore */ }
    };
  }, []);

  // Feature flags: fetch on mount, check for update
  useEffect(() => {
    fetchFeatureFlags().then(async (flags) => {
        setFeatureFlags(flags);
        if (flags.latestVersionCode) {
            try {
                const info = await CapacitorApp.getInfo();
                if (flags.latestVersionCode > parseInt(info.build, 10)) {
                    setShowUpdateBanner(true);
                }
            } catch { /* not a native context */ }
        }
    });
  }, []);

  useEffect(() => {
    // Mobile Back button handling
    let listener: any = null;
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
        if (uiMode !== 'menu') {
            setUiMode('menu');
        } else if (!canGoBack) {
            CapacitorApp.exitApp();
        }
    }).then(l => listener = l).catch(e => console.warn(e));
    
    return () => {
        if (listener) listener.remove();
    };
  }, [uiMode]);

  useEffect(() => {
      if (uiMode === 'dive') {
          let localScores: any[] = [];
          try {
              localScores = JSON.parse(localStorage.getItem('sc_scores_dive') || '[]');
              if (!Array.isArray(localScores)) localScores = [];
          } catch(e) {}
          
          if (localScores.length > 0) {
              const randomOpponentIndex = Math.floor(Math.random() * localScores.length);
              const data = localScores[randomOpponentIndex];
              setOpponent({ nickname: data.nickname || 'Unknown', depth: data.depth });
          } else {
              setOpponent(null);
          }
      } else {
          setOpponent(null);
      }
  }, [uiMode]);

  useEffect(() => {
    let animId = 0;
    
    // Virtual speed lines mapped to scrollVelocity (Dynamic Speed Lines Mechanic)
    const speedLines = Array.from({ length: 100 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        speedFactor: Math.random() * 0.8 + 0.2,
        length: Math.random() * 80 + 20,
        width: Math.random() * 3 + 1,
    }));
    let currentLineAlpha = 0;

    const sparks = Array.from({ length: 100 }, () => ({
        x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, size: 0, active: false
    }));

    const triggerGameOver = async () => {
        const s = gameState.current;
        const played = s.playedMode;

        let isNewLocalBest = false;
        
        let newScoreValue = parseFloat(s.depth.toFixed(1));
        if (played === 'target') {
            const rd = parseFloat(s.depth.toFixed(1));
            const rt = parseFloat(s.targetDepth.toFixed(1));
            newScoreValue = rd > rt
                ? 0
                : rd === rt
                    ? 100
                    : parseFloat(((s.depth / s.targetDepth) * 100).toFixed(1));
        }

        if (s.multiplayer.active) {
            const pIndex = s.multiplayer.currentPlayer - 1;
            const pName = s.multiplayer.playerNames[pIndex] || `${TRANSLATIONS[s.lang].player} ${s.multiplayer.currentPlayer}`;
            s.multiplayer.scores.push({
                player: s.multiplayer.currentPlayer,
                name: pName,
                depth: s.depth,
                acc: newScoreValue
            });

            // Guardar el score de este jugador en el ranking local
            try {
                let mpScores: any[] = JSON.parse(localStorage.getItem(`sc_scores_${played}`) || '[]');
                if (!Array.isArray(mpScores)) mpScores = [];
                mpScores.push({
                    id: Date.now().toString() + Math.random(),
                    nickname: pName,
                    depth: newScoreValue,
                    mode: played,
                    date: new Date().toISOString()
                });
                mpScores.sort((a: any, b: any) => b.depth - a.depth);
                if (mpScores.length > 50) mpScores.length = 50;
                localStorage.setItem(`sc_scores_${played}`, JSON.stringify(mpScores));
            } catch(e) {}

            if (s.multiplayer.currentPlayer < s.multiplayer.numPlayers) {
                s.mode = 'multi_transition';
                setUiModeRef.current('multi_transition');
                audio.playClick();
            } else {
                s.mode = 'multi_results';
                setUiModeRef.current('multi_results');
                audio.playSuccess();
            }
            return;
        }

        if (played === 'target') {
            if (newScoreValue > s.highScoreTarget) {
                s.highScoreTarget = newScoreValue;
                localStorage.setItem('dd_high_target_pct', newScoreValue.toString());
                isNewLocalBest = true;
            }
        } else if (played === 'time') {
            if (s.depth > s.highScoreTime) {
                s.highScoreTime = s.depth;
                localStorage.setItem('dd_high_time', s.highScoreTime.toString());
                isNewLocalBest = true;
            }
        } else {
            if (s.depth > s.highScoreDive) {
                s.highScoreDive = s.depth;
                localStorage.setItem('dd_high_dive', s.highScoreDive.toString());
                isNewLocalBest = true;
            }
        }

        s.isNewRecord = isNewLocalBest;
        s.mode = 'gameover';

        // TFM Academic evaluation & DDA tracking
        const roundDurationMs = performance.now() - s.roundStartTime;
        const targetWidthCm = s.targetGolfMode ? 3.0 : 5.0;
        academicTelemetry.recordFittsTrial(s.targetDepth || 50, targetWidthCm, s.depth, roundDurationMs);
        ddaRef.current.recordPerformance(newScoreValue, s.isJammed, s.depth > s.targetDepth);

        setUiModeRef.current('gameover');
        triggerReviewRef.current(isNewLocalBest);

        if (s.isDaily && s.dailyConfig) {
            try {
                const history = loadDailyHistory();
                const key = s.dailyConfig.date;
                const existing = history[key];
                const prevAttempts = existing?.attempts || 0;
                const newAttempts = prevAttempts + 1;
                const bestScore = existing ? Math.max(existing.score, newScoreValue) : newScoreValue;
                history[key] = {
                    date: key,
                    mode: s.dailyConfig.mode,
                    score: bestScore,
                    targetDepth: s.dailyConfig.mode === 'target' ? s.targetDepth : undefined,
                    attempts: newAttempts,
                    bonusGranted: existing?.bonusGranted || false,
                };
                localStorage.setItem('sc_daily_history', JSON.stringify(history));
            } catch (e) { /* ignore */ }
        }

        if (isNewLocalBest || (played === 'target' && newScoreValue >= 90)) {
            audio.playSuccess();
        } else {
            audio.playGameOver();
        }

        // --- ADDICTIVE JUICE: Add XP for progression ---
        let xpGained = Math.floor(played === 'target' ? newScoreValue * 5 : s.depth / 2);
        if (xpGained > 0) {
            const currentXp = parseInt(localStorage.getItem('sc_xp') || '0', 10);
            localStorage.setItem('sc_xp', (currentXp + xpGained).toString());
        }
        // -----------------------------------------------

        // Save local score
        let localScores: any[] = [];
        try {
            localScores = JSON.parse(localStorage.getItem(`sc_scores_${played}`) || '[]');
            if (!Array.isArray(localScores)) localScores = [];
        } catch(e) {
            localScores = [];
        }
        localScores.push({
            id: Date.now().toString() + Math.random(),
            nickname: localNicknameRef.current,
            depth: newScoreValue,
            mode: played,
            date: new Date().toISOString()
        });
        localScores.sort((a: any, b: any) => b.depth - a.depth);
        if(localScores.length > 50) localScores.length = 50;
        localStorage.setItem(`sc_scores_${played}`, JSON.stringify(localScores));
    };

    const triggerMilestone = async (name: string, depth: number, desc: string, icon?: any) => {
        try { await Haptics.vibrate(); } catch(e){}
        audio.playMilestone();
        setFlashMilestoneRef.current({ name, depth, desc, icon });
        setTimeout(() => {
            setFlashMilestoneRef.current(null);
        }, 4000);
    };

    const loop = () => {
        const state = gameState.current;
        const now = performance.now();
        const isStaticUI = state.mode === 'menu' || state.mode === 'gameover' || state.mode === 'multi_transition' || state.mode === 'multi_results';

        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                const cw = window.innerWidth;
                const ch = window.innerHeight;
                canvas.width = cw;
                canvas.height = ch;

                const bg = getBgColor(state.depth);
                
                const isGolfModeRender = state.targetGolfMode && state.playedMode === 'target';

                if (isGolfModeRender) {
                    ctx.fillStyle = '#0a2e15'; // Dark green grass
                    ctx.fillRect(0, 0, cw, ch);
                    
                    // Ball position
                    let ballY = 120; 

                    // Distance lines
                    const pixelsPerUnit = ch / 20; // same scale factor as hole
                    const spacingUnits = 10;
                    const minD = Math.floor((state.depth - ballY / pixelsPerUnit) / spacingUnits) * spacingUnits;
                    const maxD = Math.ceil((state.depth + (ch - ballY) / pixelsPerUnit) / spacingUnits) * spacingUnits;

                    ctx.lineWidth = 2;
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'middle';
                    ctx.font = 'bold 20px monospace';

                    for (let d = minD; d <= maxD; d += spacingUnits) {
                        if (d < 0) continue;
                        const lineY = ballY + (d - state.depth) * pixelsPerUnit;
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
                        ctx.beginPath();
                        ctx.moveTo(0, lineY);
                        ctx.lineTo(cw, lineY);
                        ctx.stroke();

                        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                        ctx.fillText(`${d}cm`, 20, lineY - 20);
                        ctx.fillText(`${d}cm`, cw - 80, lineY - 20);
                    }
                    
                    // If target is close
                    const distToTarget = state.targetDepth - state.depth;
                    if (distToTarget < 50 && distToTarget > -50) {
                        // Draw hole
                        const holeY = ballY + (distToTarget * (ch / 20)); // scale factor
                        
                        // Hole
                        ctx.fillStyle = 'rgba(0,0,0,0.8)';
                        ctx.beginPath();
                        ctx.arc(cw / 2, holeY, 20, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = '#0d381a';
                        ctx.lineWidth = 2;
                        ctx.stroke();
                        
                        // Flag stick
                        ctx.fillStyle = '#a1a1aa';
                        ctx.fillRect(cw/2 - 1, holeY - 70, 2, 70);
                        
                        // Flag
                        ctx.fillStyle = '#ef4444';
                        ctx.beginPath();
                        ctx.moveTo(cw/2, holeY - 70);
                        ctx.lineTo(cw/2 + 30, holeY - 60);
                        ctx.lineTo(cw/2, holeY - 50);
                        ctx.fill();
                    }
                    
                    // Ghost balls of previous players in multiplayer golf
                    if (state.multiplayer.active && state.multiplayer.scores.length > 0) {
                        const ghostColors = ['#fbbf24', '#f87171', '#a78bfa', '#34d399', '#60a5fa', '#fb7185', '#f97316', '#fde047', '#22d3ee', '#c084fc', '#ec4899', '#10b981', '#eab308', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f472b6', '#0ea5e9', '#a3e635'];
                        for (let i = 0; i < state.multiplayer.scores.length; i++) {
                            const prev = state.multiplayer.scores[i];
                            const rawY = ballY + (prev.depth - state.depth) * pixelsPerUnit;
                            const color = ghostColors[i % ghostColors.length];
                            const label = (prev.name || `P${prev.player}`).substring(0, 12);
                            const offsetDepth = prev.depth - state.depth;
                            const onScreen = rawY > -30 && rawY < ch + 30;
                            if (onScreen) {
                                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                                ctx.beginPath();
                                ctx.arc(cw / 2 + 5, rawY + 5, 10, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.globalAlpha = 0.6;
                                ctx.fillStyle = color;
                                ctx.beginPath();
                                ctx.arc(cw / 2, rawY, 10, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.strokeStyle = color;
                                ctx.lineWidth = 2;
                                ctx.beginPath();
                                ctx.arc(cw / 2, rawY, 12, 0, Math.PI * 2);
                                ctx.stroke();
                                ctx.globalAlpha = 1;
                                ctx.fillStyle = color;
                                ctx.font = 'bold 12px monospace';
                                ctx.textAlign = 'left';
                                ctx.textBaseline = 'middle';
                                ctx.fillText(label, cw / 2 + 22, rawY);
                            } else {
                                // Off-screen: pin to edge with arrow + depth gap
                                const isAhead = rawY > ch + 30;
                                const stackOffset = i * 28;
                                const edgeY = isAhead ? ch - 30 - stackOffset : 30 + stackOffset;
                                ctx.globalAlpha = 0.9;
                                ctx.fillStyle = color;
                                ctx.beginPath();
                                ctx.arc(cw / 2, edgeY, 8, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.globalAlpha = 1;
                                // arrow
                                ctx.strokeStyle = color;
                                ctx.lineWidth = 2;
                                ctx.beginPath();
                                const arrowDir = isAhead ? 1 : -1;
                                ctx.moveTo(cw / 2 - 5, edgeY + arrowDir * 14);
                                ctx.lineTo(cw / 2, edgeY + arrowDir * 22);
                                ctx.lineTo(cw / 2 + 5, edgeY + arrowDir * 14);
                                ctx.stroke();
                                // label
                                ctx.fillStyle = color;
                                ctx.font = 'bold 12px monospace';
                                ctx.textAlign = 'left';
                                ctx.textBaseline = 'middle';
                                const gapText = `${label} ${offsetDepth > 0 ? '+' : ''}${offsetDepth.toFixed(1)}cm`;
                                ctx.fillText(gapText, cw / 2 + 18, edgeY);
                            }
                        }
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'middle';
                    }

                    // Live Rival Ghost AI ball in Versus AI mode
                    if (state.isVersusAi) {
                        const gState = ghostRef.current.getState();
                        const ghostX = cw / 2 - 28;
                        const rawY = ballY + (gState.depth - state.depth) * pixelsPerUnit;
                        const ghostColor = '#c084fc';
                        const offsetDepth = gState.depth - state.depth;
                        const onScreen = rawY > -30 && rawY < ch + 30;
                        if (onScreen) {
                            ctx.fillStyle = 'rgba(168,85,247,0.25)';
                            ctx.beginPath();
                            ctx.arc(ghostX, rawY, 16, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillStyle = ghostColor;
                            ctx.beginPath();
                            ctx.arc(ghostX, rawY, 10, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.strokeStyle = '#ffffff';
                            ctx.lineWidth = 2;
                            ctx.stroke();
                            ctx.fillStyle = '#e9d5ff';
                            ctx.font = 'bold 11px monospace';
                            ctx.textAlign = 'right';
                            ctx.textBaseline = 'middle';
                            ctx.fillText(`👻 IA (${gState.depth.toFixed(1)}cm)`, ghostX - 16, rawY);
                        } else {
                            const isAhead = rawY > ch + 30;
                            const edgeY = isAhead ? ch - 40 : 40;
                            ctx.fillStyle = ghostColor;
                            ctx.beginPath();
                            ctx.arc(ghostX, edgeY, 8, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.strokeStyle = ghostColor;
                            ctx.lineWidth = 2;
                            ctx.beginPath();
                            const arrowDir = isAhead ? 1 : -1;
                            ctx.moveTo(ghostX - 5, edgeY + arrowDir * 14);
                            ctx.lineTo(ghostX, edgeY + arrowDir * 22);
                            ctx.lineTo(ghostX + 5, edgeY + arrowDir * 14);
                            ctx.stroke();
                            ctx.fillStyle = '#e9d5ff';
                            ctx.font = 'bold 11px monospace';
                            ctx.textAlign = 'right';
                            ctx.textBaseline = 'middle';
                            ctx.fillText(`👻 IA ${offsetDepth > 0 ? '+' : ''}${offsetDepth.toFixed(1)}cm`, ghostX - 14, edgeY);
                        }
                        ctx.textAlign = 'left';
                    }

                    // draw ball
                    ctx.fillStyle = 'white';
                    ctx.beginPath();
                    const rd = parseFloat(state.depth.toFixed(1));
                    const rt = parseFloat(state.targetDepth.toFixed(1));
                    const accuracyScore = rd > rt
                        ? 0
                        : rd === rt
                            ? 100
                            : parseFloat(((state.depth / state.targetDepth) * 100).toFixed(1));
                    const isPerfect = accuracyScore >= TARGET_HIT_THRESHOLD;
                    
                    if (state.mode === 'multi_results' || state.mode === 'menu') {
                         // Hide ball in menu or results
                    } else if (state.targetGolfMode && state.mode === 'gameover' && isStaticUI) {
                         // In golf mode, the GameOverOverlay draws the ball animation (both miss and perfect)
                    } else if (isStaticUI && isPerfect && state.mode === 'multi_transition') {
                         // hide ball so it doesn't conflict
                    } else {
                        // shadow
                        ctx.fillStyle = 'rgba(0,0,0,0.4)';
                        ctx.beginPath();
                        ctx.arc(cw / 2 + 6, ballY + 6, 12, 0, Math.PI * 2);
                        ctx.fill();
                        
                        ctx.fillStyle = 'white';
                        ctx.beginPath();
                        ctx.arc(cw / 2, ballY, 12, 0, Math.PI * 2);
                        ctx.fill();
                        // subtle dimple texturing
                        ctx.fillStyle = 'rgba(200,200,200,0.5)';
                        ctx.beginPath();
                        ctx.arc(cw / 2 - 3, ballY - 3, 3, 0, Math.PI * 2);
                        ctx.fill();
                    }

                } else {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
                    ctx.fillRect(0, 0, cw, ch);

                    const neon = getNeonColor(state.depth);
                    ctx.strokeStyle = neon;
                    
                    let displayV = state.velocity;
                    
                    // Graceful Decay of Alpha using Lerp
                    let targetAlpha = 0;
                    if (!isStaticUI) {
                        targetAlpha = Math.min(1, Math.abs(displayV) * 0.05);
                    } else {
                        displayV = 0.5;
                        targetAlpha = 0.1;
                    }
                    currentLineAlpha = currentLineAlpha + (targetAlpha - currentLineAlpha) * 0.1; // Lerp
                    
                    ctx.globalAlpha = currentLineAlpha;
                    
                    ctx.beginPath();
                    for (let p of speedLines) {
                        // Velocity sync
                        p.y -= displayV * p.speedFactor * 3; 
                        
                        const maxLen = p.length * Math.max(1, Math.abs(displayV) / 5);
                        if (p.y < -maxLen * 2) {
                            p.y = ch + maxLen;
                            p.x = Math.random() * cw;
                        } else if (p.y > ch + maxLen * 2) {
                            p.y = -maxLen;
                            p.x = Math.random() * cw;
                        }

                        ctx.lineWidth = p.width;
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p.x, p.y + (displayV >= 0 ? maxLen : -maxLen));
                    }
                    ctx.stroke();

                    // Spark logic
                    if (!isStaticUI && Math.abs(displayV) > 30) {
                        // Try to emit sparks
                        let sparksToEmit = Math.floor(Math.abs(displayV) / 30);
                        for (let s of sparks) {
                            if (!s.active && sparksToEmit > 0) {
                                s.active = true;
                                s.x = cw / 2 + (Math.random() - 0.5) * 50; 
                                s.y = ch; 
                                s.vx = (Math.random() - 0.5) * 30;
                                s.vy = -Math.random() * 40 - Math.abs(displayV) * 0.5;
                                s.life = 0;
                                s.maxLife = Math.random() * 20 + 10;
                                s.size = Math.random() * 4 + 2;
                                sparksToEmit--;
                            }
                        }
                    }

                    ctx.globalAlpha = 1.0;
                    for (let s of sparks) {
                        if (s.active) {
                            s.x += s.vx;
                            s.y += s.vy;
                            s.vy += 2; // gravity
                            s.life++;
                            if (s.life > s.maxLife || s.y > ch || s.x < 0 || s.x > cw) {
                                s.active = false;
                            } else {
                                ctx.beginPath();
                                ctx.fillStyle = `rgba(255, ${Math.random() * 150 + 100}, 0, ${1 - s.life/s.maxLife})`;
                                ctx.arc(s.x, s.y, s.size * (1 - s.life/s.maxLife), 0, Math.PI * 2);
                                ctx.fill();
                            }
                        }
                    }
                }
                
                if (bgContainerRef.current) {
                    // Immersive UI handles its background explicitly via atmosphere
                    // bgContainerRef.current.style.backgroundColor = bg;
                }
            }
        }

        if (state.mode === 'dive' || state.mode === 'time' || state.mode === 'target') {
            const ddaState = ddaRef.current.getState();
            let fMod = ddaState.frictionMultiplier;
            let hMod = 1 / ddaState.thermalDissipationMod;
            let timeLimit = false;

            // PCG Feature detection
            if (state.isPcgCorridor && state.pcgFeatures.length > 0) {
                const activeFeat = pcgRef.current.getActiveFeature(state.depth, state.pcgFeatures);
                if (activeFeat) {
                    fMod *= activeFeat.frictionFactor;
                    if (state.activePcgFeature?.id !== activeFeat.id) {
                        state.activePcgFeature = activeFeat;
                        setActiveFeatureUi(activeFeat);
                        if (activeFeat.type === 'BOOST_PAD') audio.playBoostPad();
                        else if (activeFeat.type === 'GRAVEL_PATCH') audio.playGravelDrag();
                    }
                } else if (state.activePcgFeature) {
                    state.activePcgFeature = null;
                    setActiveFeatureUi(null);
                }
            }

            // Ghost AI update
            if (state.isVersusAi && state.hasStarted) {
                const ghostState = ghostRef.current.update(1/60, now);
                setGhostUiState(ghostState);
            }

            // Telemetry continuous recording
            academicTelemetry.recordFrame(state.depth, state.velocity, now);

            if ((state.mode === 'time' || timeLimit) && state.hasStarted) {
                const prevSecond = Math.ceil(state.timeLeft);
                state.timeLeft -= 1/60;
                const nowSecond = Math.ceil(state.timeLeft);
                if (nowSecond < prevSecond && nowSecond <= 3 && nowSecond > 0) {
                    audio.playTick();
                }
                if (state.timeLeft <= 0) {
                    state.timeLeft = 0;
                    triggerGameOver();
                }
            }

            if (!state.isDragging) {
                let depthFriction = Math.min(0.02, state.depth * 0.00005) * fMod;
                let frictionBase = 1 - (0.015 * fMod);
                let friction = Math.max(0.85, frictionBase - depthFriction);
                state.velocity *= friction;
                if (Math.abs(state.velocity) < 0.05) state.velocity = 0;
            }

            if (state.burnoutEnabled) {
                if (state.isJammed) {
                    state.velocity = 0;
                    if (now > state.jamEndTime) {
                        state.isJammed = false;
                        state.heat = 0;
                    }
                } else {
                    let speed = Math.abs(state.velocity);
                    if (speed > 10) {
                        state.heat += ((speed - 10) * 0.08) * hMod;
                    } else {
                        state.heat -= 0.5 * hMod;
                    }
                    state.heat = Math.max(0, Math.min(100, state.heat));

                    if (state.heat >= 100) {
                        state.isJammed = true;
                        state.jamEndTime = now + 3000;
                        try { Haptics.vibrate(); } catch(e){}
                        audio.playJam();
                    }
                }
            } else {
                state.heat = 0;
                state.isJammed = false;
            }

            if (state.velocity > 0) {
                let delta = state.velocity * 0.05; 
                state.depth += delta;

                state.hapticAccumulator += delta;
                if (state.hapticAccumulator > 5) {
                    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
                    state.hapticAccumulator = 0;
                }
            } else if (state.velocity < 0) {
                 state.velocity = 0; 
            }

            const nextMil = MILESTONES[state.lastMilestoneIdx + 1];
            if (nextMil && state.depth >= nextMil.depth) {
                state.lastMilestoneIdx++;
                
                const unlockedRaw = localStorage.getItem('sc_unlocked_achievements');
                const unlocked = unlockedRaw ? JSON.parse(unlockedRaw) as string[] : [];
                
                if (!unlocked.includes(nextMil.key)) {
                    unlocked.push(nextMil.key);
                    localStorage.setItem('sc_unlocked_achievements', JSON.stringify(unlocked));
                    
                    const mName = TRANSLATIONS[state.lang][`${nextMil.key}_name` as keyof typeof TRANSLATIONS['en']];
                    const mDesc = TRANSLATIONS[state.lang][`${nextMil.key}_desc` as keyof typeof TRANSLATIONS['en']];
                    triggerMilestone(mName || '', nextMil.depth, mDesc || '', nextMil.icon);
                }
            }

            const overshotTarget = state.mode === 'target' && parseFloat(state.depth.toFixed(1)) > parseFloat(state.targetDepth.toFixed(1));
            if (overshotTarget) {
                state.swipesLeft = 0;
            }

            if ((state.mode === 'dive' || state.mode === 'target') && (state.swipesLeft <= 0 || overshotTarget) && state.velocity === 0 && !state.isDragging) {
                triggerGameOver();
            }

            if (depthRef.current) {
                depthRef.current.innerHTML = state.depth.toFixed(1) + '<span>cm</span>';
            }
            if (heatBarRef.current) heatBarRef.current.style.width = `${state.heat}%`;
            if (timeRef.current && timerLabelRef.current) {
                const tr = TRANSLATIONS[state.lang];
                const isTime = state.mode === 'time';
                const isTarget = state.mode === 'target';
                
                if (isTime) {
                    timerLabelRef.current.innerText = tr.hudPulse;
                    timeRef.current.innerHTML = state.timeLeft.toFixed(1) + '<span style="font-size: 0.5em; opacity: 0.6; margin-left: 2px;">s</span>';
                } else if (isTarget) {
                    timerLabelRef.current.innerText = tr.hudAttempts;
                    timeRef.current.innerHTML = `${state.swipesLeft}<div style="font-size: 14px; color: var(--accent-cyan); letter-spacing: 2px; margin-top: 4px; font-weight: 500;">${tr.targetLabel} ${state.targetDepth.toFixed(1)}cm</div>`;
                } else {
                    timerLabelRef.current.innerText = tr.hudRemaining;
                    timeRef.current.innerHTML = `${state.swipesLeft}`;
                }
            }
            
            if (jamOverlayRef.current) {
                if (state.isJammed) {
                    jamOverlayRef.current.style.opacity = '1';
                } else {
                    jamOverlayRef.current.style.opacity = '0';
                }
            }
            if (heatBarRef.current) {
                heatBarRef.current.style.backgroundColor = state.isJammed ? '#dc2626' : '#22d3ee';
            }

            // --- ADDICTIVE JUICE: Hype text & Screen Shake ---
            const speed = Math.abs(state.velocity);
            let shakeX = 0;
            let shakeY = 0;
            let hype = "";
            let scaleHype = 1;
            
            if (!isStaticUI && !state.isJammed && state.hasStarted) {
                if (speed > 50) {
                    hype = "GODLIKE!";
                    shakeX = (Math.random() - 0.5) * 15;
                    shakeY = (Math.random() - 0.5) * 15;
                    scaleHype = 1.2;
                } else if (speed > 40) {
                    hype = "INSANE!";
                    shakeX = (Math.random() - 0.5) * 10;
                    shakeY = (Math.random() - 0.5) * 10;
                    scaleHype = 1.1;
                } else if (speed > 30) {
                    hype = "UNSTOPPABLE!";
                    shakeX = (Math.random() - 0.5) * 6;
                    shakeY = (Math.random() - 0.5) * 6;
                } else if (speed > 20) {
                    hype = "FAST!";
                }
            }

            if (hypeTextRef.current) {
                if (hypeTextRef.current.innerText !== hype) {
                    hypeTextRef.current.innerText = hype;
                    if (hype) {
                        hypeTextRef.current.style.opacity = '1';
                        hypeTextRef.current.style.transform = `scale(${scaleHype}) rotate(-5deg)`;
                    } else {
                         hypeTextRef.current.style.opacity = '0';
                         hypeTextRef.current.style.transform = `scale(0.8) rotate(-5deg)`;
                    }
                }
            }
            
            if (bgContainerRef.current) {
                 if (shakeX !== 0 || shakeY !== 0) {
                      bgContainerRef.current.style.transform = `translate(${shakeX}px, ${shakeY}px)`;
                 } else if (bgContainerRef.current.style.transform !== 'none') {
                      bgContainerRef.current.style.transform = 'none';
                 }
            }
            // -------------------------------------------------

        }

        animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const [dailyVersion, setDailyVersion] = useState(0);

  const startDaily = () => {
    const cfg = getDailyConfig();
    const history = loadDailyHistory();
    const result = history[cfg.date];
    const used = result?.attempts || 0;
    const max = DAILY_MAX_ATTEMPTS + (result?.bonusGranted ? 1 : 0);
    if (used >= max) return;
    startGame(cfg.mode, 1, [], true, cfg.targetDepth, cfg);
  };

  const handleDailyShare = async () => {
    const cfg = getDailyConfig();
    const history = loadDailyHistory();
    const result = history[cfg.date];
    if (!result) return;
    const ok = await shareDailyResult(cfg, result, lang);
    if (ok) {
        grantDailyBonus(cfg.date);
        setDailyVersion(v => v + 1);
    }
  };

  const startGame = (
    targetMode: 'dive' | 'time' | 'target',
    multiPlayers: number = 1,
    playerNames: string[] = [],
    useGolfTheme: boolean = false,
    forcedTargetDepth?: number,
    daily?: DailyConfig | null,
    ageRange: AgeRange = 'adults',
    isVersusAi: boolean = false,
    isPcgCorridor: boolean = false
  ) => {
    audio.init();
    audio.playClick();
    const state = gameState.current;
    state.isDaily = !!daily;
    state.dailyConfig = daily || null;
    if (daily) {
      state.burnoutEnabled = daily.burnoutEnabled;
    }
    state.mode = targetMode;
    state.playedMode = targetMode;
    state.targetGolfMode = useGolfTheme;
    state.velocity = 0;
    state.depth = 0;
    state.heat = 0;
    state.isJammed = false;
    state.lastMilestoneIdx = -1;
    state.isNewRecord = false;
    state.hasStarted = false;
    state.roundStartTime = performance.now();
    state.isVersusAi = isVersusAi;
    state.isPcgCorridor = isPcgCorridor;
    state.activePcgFeature = null;

    anticheatRef.current.reset();
    academicTelemetry.resetSession();

    if (isPcgCorridor) {
        state.pcgFeatures = pcgRef.current.generateCorridor(600, Math.floor(Math.random() * 100000));
    } else {
        state.pcgFeatures = [];
    }

    if (multiPlayers > 1) {
        state.multiplayer = { active: true, numPlayers: multiPlayers, currentPlayer: 1, playerNames: playerNames, scores: [], ageRange };
    } else {
        state.multiplayer = { active: false, numPlayers: 1, currentPlayer: 1, playerNames: [], scores: [], ageRange };
    }

    state.swipesLeft = targetMode === 'target' ? 3 : 1;
    state.timeLeft = targetMode === 'time' ? 15 : 60;
    state.targetDepth = typeof forcedTargetDepth === 'number'
        ? forcedTargetDepth
        : Math.floor(Math.random() * 80) + 20;

    if (isVersusAi) {
        ghostRef.current.init(targetMode, state.targetDepth);
        setGhostUiState(ghostRef.current.getState());
    } else {
        setGhostUiState(null);
    }

    setUiMode(targetMode);
  };

  const retryGame = () => {
    const state = gameState.current;
    if (state.isDaily && state.dailyConfig) {
        const history = loadDailyHistory();
        const result = history[state.dailyConfig.date];
        const used = result?.attempts || 0;
        const max = DAILY_MAX_ATTEMPTS + (result?.bonusGranted ? 1 : 0);
        if (used >= max) { setUiMode('menu'); return; }
    }
    startGame(
        state.playedMode as 'dive' | 'time' | 'target',
        state.multiplayer.numPlayers,
        state.multiplayer.playerNames,
        state.targetGolfMode,
        state.playedMode === 'target' ? state.targetDepth : undefined,
        state.isDaily ? state.dailyConfig : null,
        state.multiplayer.ageRange,
        state.isVersusAi,
        state.isPcgCorridor
    );
  };

  const nextMultiplayerTurn = () => {
    const state = gameState.current;
    state.multiplayer.currentPlayer += 1;
    state.mode = state.playedMode;
    state.velocity = 0;
    state.depth = 0;
    state.heat = 0;
    state.isJammed = false;
    state.swipesLeft = state.playedMode === 'target' ? 3 : 1; 
    state.timeLeft = state.playedMode === 'time' ? 15 : 60;
    state.hasStarted = false;
    // Keep targetDepth the same
    setUiMode(state.playedMode);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    audio.init();
    const state = gameState.current;
    if (state.mode === 'menu' || state.mode === 'gameover' || state.mode === 'multi_transition' || state.mode === 'multi_results') return;
    if (state.isJammed) return;

    if ((state.mode === 'dive' || state.mode === 'target') && state.swipesLeft <= 0) return;

    // ANTICHEAT: Verify single finger vector
    const allowed = anticheatRef.current.handlePointerDown(e.pointerId, e.clientX, e.clientY);
    if (!allowed) return;

    state.isDragging = true;
    state.lastY = e.clientY;
    state.lastTime = performance.now();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const state = gameState.current;
    if (!state.isDragging) return;

    const now = performance.now();
    // ANTICHEAT: Check contact timeout, superhuman jerk & scrubbing inversion
    const acCheck = anticheatRef.current.handlePointerMove(e.pointerId, e.clientX, e.clientY, now);
    if (!acCheck.valid) {
        if (acCheck.forceRelease) {
            state.isDragging = false;
            state.velocity *= acCheck.dampedVelocityFactor;
            if (state.mode === 'dive' || state.mode === 'target') {
                state.swipesLeft--;
            }
        }
        return;
    }

    const dt = Math.max(now - state.lastTime, 1);
    const currentY = e.clientY;
    const dy = currentY - state.lastY; 
    
    const v = (-dy / dt) * 2; 

    if (Math.abs(dy) > 2) {
      state.hasStarted = true;
    }

    state.velocity = state.velocity * 0.7 + v * 0.3;

    state.lastY = currentY;
    state.lastTime = now;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const state = gameState.current;
    anticheatRef.current.handlePointerUp(e.pointerId);
    if (state.isDragging) {
        state.isDragging = false;
        state.hasStarted = true;
        if (Math.abs(state.velocity) > 5) {
            audio.playSwipe(state.velocity);
        }
        if (state.mode === 'dive' || state.mode === 'target') {
            state.swipesLeft--;
        }
    }
  };

  return (
    <div 
      ref={bgContainerRef}
      className="fixed inset-0 select-none overflow-hidden transition-colors duration-1000"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
      style={{ touchAction: 'none', backgroundColor: 'var(--bg)' }}
    >
      <AnimatePresence>
          {showSplash && (
              <motion.div 
                   key="splash"
                   initial={{ opacity: 1 }}
                   exit={{ opacity: 0 }}
                   transition={{ duration: 0.8 }}
                   className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-black"
              >
                   <motion.div
                       animate={{ scale: [1, 1.05, 1], filter: ['brightness(1)', 'brightness(1.3)', 'brightness(1)'] }}
                       transition={{ repeat: Infinity, duration: 1.5 }}
                       className="w-72 h-72 mb-6 relative"
                   >
                       <img src="/logo.png" alt="Scroll Challenge" className="w-full h-full object-contain drop-shadow-[0_0_30px_rgba(34,211,238,0.4)]" />
                   </motion.div>
                   <div className="text-cyan-400 font-mono text-sm tracking-[0.3em] animate-pulse">SYSTEM BOOTING...</div>
              </motion.div>
          )}
      </AnimatePresence>

      {!(gameState.current.targetGolfMode && gameState.current.playedMode === 'target' && uiMode !== 'menu') && (
        <>
            <div className="atmosphere"></div>
            <div className="drum-ring ring-1"></div>
            <div className="drum-ring ring-2"></div>
            <div className="shaft">
                <div className="grid-lines"></div>
            </div>
        </>
      )}

      <canvas ref={canvasRef} className="absolute inset-0 z-0 mix-blend-screen pointer-events-none" />

      <AnimatePresence>
          {(uiMode === 'dive' || uiMode === 'time' || uiMode === 'target') && (
              <motion.div 
                 initial={{ opacity: 0 }} 
                 animate={{ opacity: 1 }} 
                 exit={{ opacity: 0 }}
                 className="hud-overlay"
              >
                  <div className="hud-top">
                      <div className="flex flex-col gap-2">
                          {gameState.current.multiplayer.active && (
                            <div className="text-yellow-400 font-black italic text-sm drop-shadow-[0_0_5px_rgba(234,179,8,0.8)] uppercase tracking-widest truncate max-w-[150px] inline-block">
                               {gameState.current.multiplayer.playerNames[gameState.current.multiplayer.currentPlayer - 1] || `${t('player')} ${gameState.current.multiplayer.currentPlayer}`}
                            </div>
                          )}
                          {uiMode === 'target' && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-yellow-500/10 border border-yellow-500/40 font-mono text-[11px] tracking-[0.15em] uppercase">
                              <TargetIcon className="w-3 h-3 text-yellow-300" />
                              <span className="text-yellow-400/70">{t('targetLabel')}</span>
                              <span className="font-bold text-yellow-200">{gameState.current.targetDepth.toFixed(0)}cm</span>
                            </div>
                          )}
                          {/* Anticheat status badge */}
                          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-[10px] tracking-wider uppercase border transition-all ${
                              anticheatAlert 
                                ? 'bg-red-950/80 border-red-500 text-red-300 animate-bounce' 
                                : 'bg-cyan-950/40 border-cyan-500/30 text-cyan-400/80'
                          }`}>
                              <Shield className="w-3 h-3 text-cyan-400" />
                              <span>{anticheatAlert || 'SINGLE TOUCH LOCKED'}</span>
                          </div>
                      </div>

                      <div className="flex items-center gap-2">
                          <button
                              onClick={() => setShowTfmDefense(true)}
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-300 font-mono text-[10px] tracking-wider flex items-center gap-1 transition-colors"
                              title="TFM Academic Defense & Telemetry"
                          >
                              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                              <span className="hidden sm:inline">TFM DEFENSE</span>
                          </button>
                          <div className="timer-box">
                              <div ref={timerLabelRef} className="timer-label">{uiMode === 'time' ? t('hudPulse') : uiMode === 'target' ? t('hudAttempts') : t('hudRemaining')}</div>
                              <div ref={timeRef} className="timer-val">...</div>
                          </div>
                      </div>
                  </div>

                  {/* PCG Terrain Anomaly Banner */}
                  {activeFeatureUi && (
                      <div className="w-full flex justify-center mt-2 pointer-events-none">
                          <div 
                              className="px-4 py-1.5 rounded-full font-mono text-xs font-bold tracking-widest uppercase border backdrop-blur-md shadow-lg animate-pulse"
                              style={{ 
                                  backgroundColor: 'rgba(0,0,0,0.7)', 
                                  borderColor: activeFeatureUi.color,
                                  color: activeFeatureUi.color,
                                  boxShadow: `0 0 15px ${activeFeatureUi.color}40`
                              }}
                          >
                              {activeFeatureUi.label}
                          </div>
                      </div>
                  )}

                  {/* Rival Ghost HUD Bar in Versus AI */}
                  {gameState.current.isVersusAi && ghostUiState && (
                      <div className="w-full flex justify-center mt-2 pointer-events-none px-4">
                          <div className="px-4 py-2 rounded-xl bg-purple-950/80 border border-purple-500/60 font-mono text-xs text-purple-200 flex items-center gap-3 shadow-[0_0_20px_rgba(168,85,247,0.3)] backdrop-blur-md">
                              <Bot className="w-4 h-4 text-purple-400 animate-pulse" />
                              <div className="flex flex-col">
                                  <span className="text-[9px] text-purple-400 uppercase tracking-widest">
                                      {lang === 'es' ? `DUELO EN VIVO · META: ${gameState.current.targetDepth.toFixed(1)}cm` : `LIVE DUEL · TARGET: ${gameState.current.targetDepth.toFixed(1)}cm`}
                                  </span>
                                  <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-white font-bold">👻 IA: {ghostUiState.depth.toFixed(1)}cm ({ghostUiState.accuracy}%)</span>
                                      <span className="text-purple-400/60">·</span>
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-900/80 text-purple-200">
                                          {lang === 'es' ? `Tiros IA: ${ghostUiState.swipesLeft}` : `AI Shots: ${ghostUiState.swipesLeft}`}
                                      </span>
                                  </div>
                              </div>
                          </div>
                      </div>
                  )}

                  <div className="flex-1 flex items-center justify-center relative">
                       <div ref={jamOverlayRef} className="absolute flex flex-col items-center opacity-0 transition-opacity duration-300 z-20">
                            <span className="text-[var(--accent-red)] font-bold text-5xl tracking-widest drop-shadow-[0_0_15px_var(--accent-red)]">{t('hudSystemJammed')}</span>
                            <span className="text-[#ffb3c6] font-mono mt-2 animate-pulse">{t('hudCooling')}</span>
                       </div>

                       <div ref={hypeTextRef} className="absolute pointer-events-none text-transparent bg-clip-text bg-gradient-to-tr from-yellow-400 via-orange-500 to-red-500 font-black italic text-6xl md:text-8xl tracking-tighter drop-shadow-[0_0_30px_rgba(249,115,22,0.8)] opacity-0 duration-150 ease-out z-10" style={{ transform: 'scale(0.8) rotate(-5deg)' }}>
                       </div>

                       {opponent && uiMode === 'dive' && gameState.current.depth > opponent.depth && (
                         <div className="absolute top-1/4 right-8 flex flex-col items-end opacity-50 z-10 pointer-events-none">
                            <span className="text-white/30 font-mono text-xs mb-1">{t('hudShadow')}</span>
                            <span className="text-cyan-300 font-bold tracking-widest">{opponent.nickname || t('hudUnknown')}</span>
                            <span className="text-white font-mono text-xl">{opponent.depth.toFixed(1)}cm</span>
                         </div>
                       )}

                  </div>

                  <div className="hud-bottom">
                      <div className="stat-group">
                          <div className="label">{t('hudDepth')}</div>
                          <div ref={depthRef} className="odometer">0<span>M</span></div>
                      </div>

                      {burnoutEnabledSetting && (
                      <div className="stat-group">
                          <div className="heat-container">
                              <div className="label" style={{display: 'flex', justifyContent: 'space-between', paddingBottom: '4px'}}>
                                  <span style={{color: '#22d3ee'}}>{t('hudBurnout')}</span>
                                  <span style={{color: 'var(--accent-red)'}}>{t('hudIfFull')}</span>
                              </div>
                              <div className="heat-bar-outer">
                                  <div ref={heatBarRef} className="heat-bar-inner"></div>
                              </div>
                          </div>
                      </div>
                      )}
                  </div>
              </motion.div>
          )}
      </AnimatePresence>

      <AnimatePresence>
          {uiMode === 'menu' && !showLeaderboard && !showProfile && !showHowTo && (
              <MenuOverlay
                  key={`menu-${dailyVersion}`}
                  onStart={startGame}
                  onDaily={startDaily}
                  onDailyShare={handleDailyShare}
                  hsDive={gameState.current.highScoreDive}
                  hsTime={gameState.current.highScoreTime}
                  hsTarget={gameState.current.highScoreTarget}
                  onLeaderboard={() => setShowLeaderboard(true)}
                  onHowTo={() => setShowHowTo(true)}
                  onOpenTfmDefense={() => setShowTfmDefense(true)}
                  onOpenViralShare={() => setShowViralShare(true)}
                  lang={lang}
                  setLang={setLang}
                  showUpdateBanner={showUpdateBanner}
                  setShowUpdateBanner={setShowUpdateBanner}
              />
          )}
          {uiMode === 'menu' && showLeaderboard && (
              <LeaderboardOverlay onClose={() => setShowLeaderboard(false)} lang={lang} />
          )}
          {uiMode === 'menu' && showHowTo && (
              <HowToPlayOverlay onClose={() => setShowHowTo(false)} lang={lang} />
          )}
          {uiMode === 'menu' && showProfile && (
              <ProfileOverlay
                localNickname={localNickname}
                setLocalNickname={setLocalNickname}
                onClose={() => setShowProfile(false)}
                lang={lang}
                burnoutEnabled={burnoutEnabledSetting}
                setBurnoutEnabled={setBurnoutEnabledSetting}
                soundEnabled={soundEnabledSetting}
                setSoundEnabled={setSoundEnabledSetting}
              />
          )}
          {uiMode === 'multi_transition' && (
              <MultiTransitionOverlay 
                 state={gameState.current}
                 onNext={nextMultiplayerTurn}
                 lang={lang}
              />
          )}
          {uiMode === 'multi_results' && (
              <MultiResultsOverlay 
                 state={gameState.current}
                 onRestart={() => setUiMode('menu')}
                 lang={lang}
              />
          )}
          {uiMode === 'gameover' && (
              <GameOverOverlay mode={gameState.current.playedMode as any} depth={gameState.current.depth} targetDepth={gameState.current.targetDepth} onRestart={() => setUiMode('menu')} onRetry={retryGame} lang={lang} isNewRecord={gameState.current.isNewRecord} golfMode={gameState.current.targetGolfMode} dailyConfig={gameState.current.isDaily ? gameState.current.dailyConfig : null} ghostState={gameState.current.isVersusAi ? ghostRef.current.getState() : null} />
          )}
      </AnimatePresence>

      <AcademicDefenseModal
          isOpen={showTfmDefense}
          onClose={() => setShowTfmDefense(false)}
          ddaState={ddaRef.current.getState()}
          anticheatStatus={anticheatRef.current.getStatus()}
          onResetDDA={() => ddaRef.current.reset()}
      />

      {showViralShare && (
          <ViralShareModal
              score={gameState.current.mode === 'target' ? (gameState.current.depth >= gameState.current.targetDepth ? 100 : (gameState.current.depth / gameState.current.targetDepth) * 100) : gameState.current.depth}
              mode={gameState.current.playedMode}
              isNewRecord={gameState.current.isNewRecord}
              lang={lang}
              onClose={() => setShowViralShare(false)}
          />
      )}

      

    </div>
  );
}

interface MenuOverlayProps {
    onStart: (m: 'dive'|'time'|'target', multiPlayers?: number, playerNames?: string[], useGolfTheme?: boolean, forcedTargetDepth?: number, daily?: DailyConfig | null, ageRange?: AgeRange, isVersusAi?: boolean, isPcgCorridor?: boolean)=>void;
    onDaily: ()=>void;
    onDailyShare: ()=>void;
    hsDive: number; hsTime: number; hsTarget: number;
    onLeaderboard: ()=>void;
    onHowTo: ()=>void;
    onOpenTfmDefense?: ()=>void;
    onOpenViralShare?: ()=>void;
    lang: Language;
    setLang: React.Dispatch<React.SetStateAction<Language>>;
    showUpdateBanner: boolean;
    setShowUpdateBanner: React.Dispatch<React.SetStateAction<boolean>>;
}
const MenuOverlay: React.FC<MenuOverlayProps> = ({ onStart, onDaily, onDailyShare, hsDive, hsTime, hsTarget, onLeaderboard, onHowTo, onOpenTfmDefense, onOpenViralShare, lang, setLang, showUpdateBanner, setShowUpdateBanner }) => {
  const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
  const [showPartyConfig, setShowPartyConfig] = useState<'dive'|'time'|'target'|null>(null);
  const dailyCfg = getDailyConfig();
  const dailyHistory = loadDailyHistory();
  const dailyResult = dailyHistory[dailyCfg.date];
  const dailyAttemptsUsed = dailyResult?.attempts || 0;
  const dailyBonusGranted = !!dailyResult?.bonusGranted;
  const dailyMaxAttempts = DAILY_MAX_ATTEMPTS + (dailyBonusGranted ? 1 : 0);
  const dailyAttemptsLeft = Math.max(0, dailyMaxAttempts - dailyAttemptsUsed);
  const dailyExhausted = dailyAttemptsLeft === 0;
  const canEarnBonus = !dailyBonusGranted && dailyAttemptsUsed > 0;
  const dailyStreak = computeDailyStreak(dailyHistory);
  const [targetGolfMode, setTargetGolfMode] = useState(true);
  const [ageRange, setAgeRange] = useState<AgeRange>(() => {
    const saved = localStorage.getItem('sc_party_age');
    if (saved === 'kids' || saved === 'teens' || saved === 'adults' || saved === 'mixed') return saved;
    return 'adults';
  });
  const updateAgeRange = (a: AgeRange) => {
    setAgeRange(a);
    localStorage.setItem('sc_party_age', a);
  };
  const [numPlayers, setNumPlayers] = useState(() => {
    const saved = localStorage.getItem('sc_num_players');
    return saved ? parseInt(saved, 10) || 2 : 2;
  });
  const [playerNames, setPlayerNames] = useState<string[]>(() => {
    const saved = localStorage.getItem('sc_player_names');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length >= MAX_PLAYERS) return parsed;
            if (Array.isArray(parsed)) {
                const padded = Array(MAX_PLAYERS).fill('');
                for (let i = 0; i < parsed.length && i < MAX_PLAYERS; i++) padded[i] = parsed[i];
                return padded;
            }
        } catch(e) {}
    }
    return Array(MAX_PLAYERS).fill('');
  });
  const handleNameChange = (idx: number, name: string) => {
      const newNames = [...playerNames];
      newNames[idx] = name;
      setPlayerNames(newNames);
      localStorage.setItem('sc_player_names', JSON.stringify(newNames));
  };

  const updateNumPlayers = (n: number) => {
      setNumPlayers(n);
      localStorage.setItem('sc_num_players', n.toString());
  };

  const [xp, setXp] = useState(0);
  useEffect(() => {
     setXp(parseInt(localStorage.getItem('sc_xp') || '0', 10));
  }, []);

  const getLevelInfo = (totalXp: number) => {
      const level = Math.floor(Math.sqrt(totalXp / 100)) + 1;
      const prevLevelXp = Math.pow(level - 1, 2) * 100;
      const nextLevelXp = Math.pow(level, 2) * 100;
      const progress = ((totalXp - prevLevelXp) / (nextLevelXp - prevLevelXp)) * 100;
      return { level, progress, nextLevelXp, currentLevelXp: totalXp - prevLevelXp, neededForNext: nextLevelXp - prevLevelXp };
  };

  const levelInfo = getLevelInfo(xp);

  return (
    <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
        onPointerDown={e => e.stopPropagation()} 
    >
        {showPartyConfig && (
            <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
                <div className="flex flex-col items-center p-8 border border-yellow-500/30 bg-black rounded-3xl max-w-sm w-full shadow-[0_0_50px_rgba(234,179,8,0.2)]">
                    <TargetIcon className={`w-12 h-12 mb-4 ${showPartyConfig === 'time' ? 'text-red-400' : showPartyConfig === 'dive' ? 'text-cyan-400' : 'text-yellow-400'}`} />
                    <h2 className={`text-3xl font-black italic tracking-tighter text-transparent bg-clip-text mb-2 uppercase ${showPartyConfig === 'time' ? 'bg-gradient-to-tr from-red-400 to-orange-200' : showPartyConfig === 'dive' ? 'bg-gradient-to-tr from-cyan-400 to-blue-200' : 'bg-gradient-to-tr from-yellow-400 to-orange-200'}`}>
                        {showPartyConfig === 'time' ? t('sprint15') : showPartyConfig === 'dive' ? t('singleFlick') : t('targetModeTitle')}
                    </h2>
                    
                    <div className="flex items-center gap-6 my-8">
                        <button aria-label={lang === 'es' ? 'Quitar jugador' : 'Remove player'} onClick={()=>updateNumPlayers(Math.max(1, numPlayers-1))} className="w-12 h-12 rounded-full border border-yellow-500/50 text-white text-2xl flex items-center justify-center hover:bg-yellow-500/20 shadow-[0_0_15px_rgba(255,255,255,0.2)]">-</button>
                        <div className="text-5xl font-black italic text-white w-20 text-center tabular-nums drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">{numPlayers}</div>
                        <button aria-label={lang === 'es' ? 'Añadir jugador' : 'Add player'} onClick={()=>updateNumPlayers(Math.min(MAX_PLAYERS, numPlayers+1))} className="w-12 h-12 rounded-full border border-yellow-500/50 text-white text-2xl flex items-center justify-center hover:bg-yellow-500/20 shadow-[0_0_15px_rgba(255,255,255,0.2)]">+</button>
                    </div>
                    <div className="text-white font-mono tracking-widest text-sm mb-4 uppercase opacity-80">
                        {numPlayers} {numPlayers === 1 ? t('player') : t('players')}
                    </div>

                    {numPlayers > 1 && (
                        <div className="w-full flex flex-col gap-2 mb-6 max-h-[25vh] overflow-y-auto overscroll-contain no-scrollbar pr-2">
                            {Array.from({ length: numPlayers }).map((_, i) => (
                                <div key={i} className="flex flex-col">
                                    <label htmlFor={`player-name-${i}`} className="text-white/40 text-[10px] font-mono tracking-widest uppercase mb-1">{t('player')} {i + 1}</label>
                                    <input
                                        id={`player-name-${i}`}
                                        type="text"
                                        autoComplete="off"
                                        spellCheck={false}
                                        placeholder={`${t('player')} ${i + 1}…`}
                                        value={playerNames[i]}
                                        onChange={(e) => handleNameChange(i, e.target.value)}
                                        className="bg-white/5 border border-white/20 rounded p-2 text-white font-mono text-sm placeholder:text-white/20 focus:border-yellow-500/50"
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {showPartyConfig === 'target' && (
                        <div className="w-full flex items-center justify-between mb-6 bg-white/5 border border-white/10 rounded-xl p-4">
                            <div className="flex flex-col">
                                <span className="text-white font-black italic tracking-widest uppercase text-sm">GOLF THEME</span>
                                <span className="text-white/40 font-mono text-[10px] uppercase">{lang === 'es' ? 'HOYO EN UNO 100%' : '100% HOLE IN ONE'}</span>
                            </div>
                            <button
                                role="switch"
                                aria-checked={targetGolfMode}
                                aria-label="Golf theme"
                                onClick={() => setTargetGolfMode(!targetGolfMode)}
                                className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-1 ${targetGolfMode ? 'bg-green-500' : 'bg-white/20'}`}
                            >
                                <motion.div 
                                    className="w-4 h-4 bg-white rounded-full"
                                    animate={{ x: targetGolfMode ? 24 : 0 }}
                                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                                />
                            </button>
                        </div>
                    )}

                    {numPlayers > 1 && (
                        <div className="w-full mb-6">
                            <div className="text-white/60 text-[10px] font-mono tracking-widest uppercase mb-2 text-center">{t('ageRangeTitle')}</div>
                            <div className="grid grid-cols-4 gap-2">
                                {(['kids','teens','adults','mixed'] as AgeRange[]).map(a => {
                                    const label = a === 'kids' ? t('ageKids') : a === 'teens' ? t('ageTeens') : a === 'adults' ? t('ageAdults') : t('ageMixed');
                                    const desc = a === 'kids' ? t('ageKidsDesc') : a === 'teens' ? t('ageTeensDesc') : a === 'adults' ? t('ageAdultsDesc') : t('ageMixedDesc');
                                    const active = ageRange === a;
                                    return (
                                        <button
                                            key={a}
                                            onClick={() => updateAgeRange(a)}
                                            className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg border transition-all ${active ? 'bg-yellow-500/20 border-yellow-500/60 shadow-[0_0_10px_rgba(234,179,8,0.3)]' : 'bg-white/5 border-white/10 hover:border-white/30'}`}
                                        >
                                            <span className={`text-[10px] font-black italic tracking-wider uppercase ${active ? 'text-yellow-200' : 'text-white/80'}`}>{label}</span>
                                            <span className={`text-[10px] font-mono mt-0.5 ${active ? 'text-yellow-100/80' : 'text-white/55'}`}>{desc}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="text-white/50 text-[10px] font-mono text-center mt-2 uppercase tracking-wider">{t('ageRangeHint')}</div>
                        </div>
                    )}

                    <button onClick={() => {
                               const modeToStart = showPartyConfig;
                               setShowPartyConfig(null);
                               onStart(modeToStart, numPlayers, playerNames, targetGolfMode, undefined, null, ageRange);
                        }}
                        className={`w-full py-4 text-black font-black italic tracking-widest text-xl rounded transition-colors mb-4 uppercase ${showPartyConfig === 'time' ? 'bg-red-500 hover:bg-red-400 shadow-[0_0_20px_rgba(239,68,68,0.4)]' : showPartyConfig === 'dive' ? 'bg-cyan-500 hover:bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.4)]' : 'bg-yellow-500 hover:bg-yellow-400 shadow-[0_0_20px_rgba(234,179,8,0.4)]'}`}>
                        {numPlayers === 1 ? (showPartyConfig === 'time' ? t('sprint15') : showPartyConfig === 'dive' ? t('singleFlick') : t('targetModeTitle')) : t('startParty')}
                    </button>
                    <button onClick={() => setShowPartyConfig(null)} className="text-white/50 hover:text-white uppercase font-mono text-xs tracking-widest p-2">
                        {t('closeBtn')}
                    </button>
                </div>
            </div>
        )}


        <div className="max-w-4xl w-full p-6 md:p-8 flex flex-col items-center overflow-y-auto overscroll-contain max-h-screen no-scrollbar relative">
             <div className="w-full flex justify-between items-center mb-12 sm:absolute sm:top-6 sm:inset-x-0 sm:px-8 pointer-events-none">
                 <div className="pointer-events-auto">
                    <button 
                        onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
                        className="px-3 py-1.5 text-[10px] font-mono border border-white/20 bg-white/5 hover:bg-white/10 text-white rounded transition-colors"
                    >
                        {lang === 'en' ? 'ESPAÑOL' : 'ENGLISH'}
                    </button>
                 </div>
                 
                 <div className="flex items-center gap-2 sm:gap-4 pointer-events-auto">
                     <div className="flex flex-col items-end mr-2">
                         <div className="text-[10px] font-black italic text-yellow-400 tracking-wider">RANK {levelInfo.level}</div>
                         <div className="w-16 h-1 bg-white/10 rounded-full mt-1 overflow-hidden">
                             <div className="h-full bg-yellow-400" style={{ width: `${levelInfo.progress}%` }} />
                         </div>
                     </div>
                     <button
                        onClick={onOpenTfmDefense}
                        className="px-2.5 py-1.5 text-[10px] sm:text-xs font-mono font-bold border border-cyan-500/60 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 rounded-lg flex items-center gap-1.5 transition-all shadow-[0_0_12px_rgba(0,245,255,0.2)]"
                        title="TFM Academic Defense & Telemetry"
                     >
                        <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{t('tfmDefenseBtn')}</span>
                     </button>
                     <button onClick={onLeaderboard} className="px-3 py-1.5 text-[10px] sm:text-xs font-mono border border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 rounded transition-colors">
                         {t('rankingsBtn')}
                     </button>
                     <button
                        onClick={onHowTo}
                        aria-label={t('howToTitle')}
                        className="w-7 h-7 flex items-center justify-center text-[11px] font-mono border border-white/15 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-full transition-colors"
                     >
                        ?
                     </button>
                 </div>
             </div>

             <div className="text-center mb-6 mt-4 sm:mt-8">
                 <h1 className="text-5xl sm:text-6xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-tr from-cyan-600 via-cyan-300 to-white drop-shadow-[0_0_15px_rgba(34,211,238,0.8)]">{t('heroTitle')}</h1>
                 <p className="text-white/60 font-mono tracking-[0.4em] text-sm mt-4 uppercase">{t('heroSub')}</p>
             </div>

             <div className="w-full max-w-5xl px-4 flex flex-col gap-3">
                 {showUpdateBanner && (
                     <div className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-xs font-mono text-yellow-300">
                         <span>🔔</span>
                         <span className="flex-1">{lang === 'es' ? 'Nueva versión disponible' : 'New version available'}</span>
                         <a
                             href={PLAYSTORE_URL}
                             target="_blank"
                             rel="noopener noreferrer"
                             className="px-2 py-1 bg-yellow-500/20 hover:bg-yellow-500/30 rounded text-yellow-200 transition-colors"
                         >
                             {lang === 'es' ? 'Actualizar' : 'Update'}
                         </a>
                         <button
                             onClick={() => setShowUpdateBanner(false)}
                             aria-label={lang === 'es' ? 'Cerrar aviso' : 'Dismiss notice'}
                             className="text-yellow-400/50 hover:text-yellow-400 px-1 ml-1"
                         >
                             ✕
                         </button>
                     </div>
                 )}
                 <div className={`relative w-full mb-3 p-3 sm:p-4 bg-gradient-to-br from-fuchsia-900/40 via-black/60 to-purple-900/30 border rounded-2xl overflow-hidden ${dailyExhausted ? 'border-white/10' : 'border-fuchsia-500/30'}`}>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={onDaily}
                            disabled={dailyExhausted}
                            className={`flex items-center gap-3 flex-1 min-w-0 text-left transition-all ${dailyExhausted ? 'opacity-60 cursor-not-allowed' : 'hover:translate-y-[-1px]'}`}
                        >
                            <div className="p-2 rounded-lg bg-fuchsia-500/15 border border-fuchsia-400/30 shrink-0">
                                <TargetIcon className="w-5 h-5 text-fuchsia-300" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-baseline gap-2 min-w-0">
                                    <h2 className="text-base sm:text-lg font-black italic tracking-tighter uppercase leading-none text-fuchsia-200 truncate">{t('dailyTitle')}</h2>
                                    <span className="text-[10px] font-mono text-fuchsia-300/80 shrink-0">#{dailyCfg.dayNumber}</span>
                                </div>
                                <div className="mt-1.5 flex items-center gap-2 text-[11px] font-mono text-fuchsia-200/80">
                                    <span>⛳ {dailyCfg.targetDepth}cm</span>
                                    <span className="text-white/20">·</span>
                                    <span className={dailyExhausted ? 'text-red-300' : 'text-cyan-300'}>
                                        {dailyExhausted ? `0/${dailyMaxAttempts}` : `${dailyAttemptsLeft}/${dailyMaxAttempts}`}
                                    </span>
                                    {dailyStreak > 0 && (
                                        <>
                                            <span className="text-white/20">·</span>
                                            <span className="text-orange-300">🔥{dailyStreak}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </button>
                        {dailyResult && (
                            <button
                                onClick={onDailyShare}
                                className={`shrink-0 w-11 h-11 flex flex-col items-center justify-center rounded-lg border font-mono text-[9px] tracking-widest transition-colors ${!dailyBonusGranted ? 'bg-yellow-500/20 border-yellow-400/50 text-yellow-200 hover:bg-yellow-500/30 animate-pulse' : 'bg-white/5 border-white/15 text-white/60 hover:bg-white/10'}`}
                                aria-label="Share daily result"
                            >
                                <span className="text-base leading-none">📤</span>
                                {!dailyBonusGranted && <span className="mt-0.5 leading-none">+1</span>}
                            </button>
                        )}
                    </div>
                 </div>

                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
                      {/* Mode: SINGLE FLICK */}
                   <button 
                       onClick={() => setShowPartyConfig('dive')}
                       className="group relative flex flex-row items-center gap-4 p-4 bg-black/40 border border-cyan-500/20 hover:border-cyan-500/50 rounded-2xl transition-all hover:translate-y-[-2px] hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] overflow-hidden text-left"
                   >
                       <div className="absolute top-0 left-0 w-1 h-full bg-cyan-400 scale-y-0 group-hover:scale-y-100 transition-transform duration-500" />
                       <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 group-hover:bg-cyan-500/20 transition-colors shrink-0">
                           <Zap className="w-5 h-5 text-cyan-400" />
                       </div>
                       <div className="flex-1 min-w-0">
                           <h2 className="text-base font-black italic tracking-tighter group-hover:text-cyan-300 transition-colors uppercase leading-none mb-1">{t('singleFlick')}</h2>
                           <div className="flex items-center gap-2 text-[10px] text-cyan-400 font-mono">
                               <Trophy className="w-2.5 h-2.5 opacity-60" />
                               {hsDive.toFixed(1)}cm
                           </div>
                       </div>
                   </button>

                   {/* Mode: 15s SPRINT */}
                   <button 
                       onClick={() => setShowPartyConfig('time')}
                       className="group relative flex flex-row items-center gap-4 p-4 bg-black/40 border border-red-500/20 hover:border-red-500/50 rounded-2xl transition-all hover:translate-y-[-2px] hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] overflow-hidden text-left"
                   >
                       <div className="absolute top-0 left-0 w-1 h-full bg-red-400 scale-y-0 group-hover:scale-y-100 transition-transform duration-500" />
                       <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 group-hover:bg-red-500/20 transition-colors shrink-0">
                           <Timer className="w-5 h-5 text-red-400" />
                       </div>
                       <div className="flex-1 min-w-0">
                           <h2 className="text-base font-black italic tracking-tighter group-hover:text-red-300 transition-colors uppercase leading-none mb-1">{t('sprint15')}</h2>
                           <div className="flex items-center gap-2 text-[10px] text-red-400 font-mono">
                               <Trophy className="w-2.5 h-2.5 opacity-60" />
                               {hsTime.toFixed(1)}cm
                           </div>
                       </div>
                   </button>

                   {/* Mode: TARGET MATCH */}
                   <button 
                       onClick={() => setShowPartyConfig('target')}
                       className="group relative flex flex-row items-center gap-4 p-4 bg-black/40 border border-yellow-500/20 hover:border-yellow-500/50 rounded-2xl transition-all hover:translate-y-[-2px] hover:shadow-[0_0_20px_rgba(234,179,8,0.15)] overflow-hidden text-left"
                   >
                       <div className="absolute top-0 left-0 w-1 h-full bg-yellow-400 scale-y-0 group-hover:scale-y-100 transition-transform duration-500" />
                       <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20 group-hover:bg-yellow-500/20 transition-colors shrink-0">
                           <TargetIcon className="w-5 h-5 text-yellow-400" />
                       </div>
                       <div className="flex-1 min-w-0">
                           <h2 className="text-base font-black italic tracking-tighter group-hover:text-yellow-300 transition-colors uppercase leading-none mb-1">{t('targetHit')}</h2>
                           <div className="flex items-center gap-2 text-[10px] text-yellow-500 font-mono">
                               <Trophy className="w-2.5 h-2.5 opacity-60" />
                               {Math.floor(hsTarget)}%
                           </div>
                       </div>
                   </button>
                 </div>

                 {/* Invite a friend */}
                 <button
                     onClick={async () => {
                         await shareText(
                             t('heroTitle'),
                             lang === 'es'
                                 ? `¡Echa un vistazo a Scroll Challenge! El juego de scroll más adictivo. ¿Cuánto puedes llegar? ${PLAYSTORE_URL}`
                                 : `Check out Scroll Challenge! The most addictive scrolling game. How far can you go? ${PLAYSTORE_URL}`,
                             t('shareAlert')
                         );
                     }}
                     className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-mono text-white/40 hover:text-white/60 transition-colors border border-white/10 hover:border-white/20 rounded-xl"
                 >
                     <span>📤</span>
                     <span>{lang === 'es' ? 'INVITAR A UN AMIGO' : 'INVITE A FRIEND'}</span>
                 </button>

              </div>
        </div>
    </motion.div>
  );
};

function GameOverOverlay({ mode, depth, targetDepth, onRestart, onRetry, lang, isNewRecord, golfMode, dailyConfig, ghostState }: { mode: Mode, depth: number, targetDepth: number, onRestart: ()=>void, onRetry: ()=>void, lang: Language, isNewRecord: boolean, golfMode?: boolean, dailyConfig?: DailyConfig | null, ghostState?: GhostState | null }) {
  const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;

  const rd = parseFloat(depth.toFixed(1));
  const rt = parseFloat(targetDepth.toFixed(1));
  const accuracyScore = rd > rt
      ? 0
      : rd === rt
          ? 100
          : parseFloat(((depth / targetDepth) * 100).toFixed(1));

  const handleShare = async () => {
      let text = '';
      const scoreVal = mode === 'target'
          ? accuracyScore
          : parseFloat(depth.toFixed(1));

      if (dailyConfig) {
          const pct = mode === 'target' ? scoreVal : Math.min(100, scoreVal);
          const filled = Math.round(pct / 10);
          let fillEmoji = '🟥';
          if (pct >= TARGET_HIT_THRESHOLD) fillEmoji = '🟩';
          else if (pct >= 70) fillEmoji = '🟨';
          else if (pct >= 40) fillEmoji = '🟧';
          const bar = fillEmoji.repeat(filled) + '⬜'.repeat(Math.max(0, 10 - filled));
          const scoreLabel = mode === 'target' ? `${scoreVal}%` : `${scoreVal.toFixed(1)}cm`;
          text = `⛳ Scroll Challenge · Daily #${dailyConfig.dayNumber}\n${t('targetHit')} GOLF · ${dailyConfig.targetDepth}cm\n${bar} ${scoreLabel}\n\n${PLAYSTORE_URL}`;
      } else if (mode === 'target') {
          text = t('shareTargetText').replace('{perc}', String(scoreVal));
          text += `\n\n${PLAYSTORE_URL}`;
      } else {
          text = t('shareDiveText').replace('{depth}', scoreVal.toFixed(1));
          text += `\n\n${PLAYSTORE_URL}`;
      }

      const cardData: ShareCardData = {
          mode: dailyConfig ? 'daily' : mode === 'target' ? 'target' : mode === 'time' ? 'time' : 'dive',
          score: scoreVal,
          targetDepth: (mode === 'target' || dailyConfig) ? targetDepth : undefined,
          dayNumber: dailyConfig?.dayNumber,
          isRecord: isNewRecord,
      };
      const shareSucceeded = await shareResult(t('heroTitle'), text, cardData, t('shareAlert'));

      if (shareSucceeded && dailyConfig) {
          try {
              const history = loadDailyHistory();
              const key = dailyConfig.date;
              const existing = history[key];
              if (existing && !existing.bonusGranted) {
                  history[key] = { ...existing, bonusGranted: true };
                  localStorage.setItem('sc_daily_history', JSON.stringify(history));
              }
          } catch (e) { /* ignore */ }
      }
  };

  return (
    <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }} 
        exit={{ opacity: 0 }}
        className={`absolute inset-0 z-50 flex items-center justify-center ${golfMode ? 'bg-black/60 backdrop-blur-sm' : 'bg-black/80 backdrop-blur-md'}`}
        onPointerDown={e => e.stopPropagation()} 
    >
        <div className="flex flex-col items-center p-12 border border-white/10 bg-white/5 rounded-3xl max-w-sm w-full mx-4 text-center relative overflow-visible">
             
             {isNewRecord && (
                 <motion.div 
                     initial={{ scale: 0, rotate: -15, opacity: 0 }}
                     animate={{ scale: [1.2, 1], rotate: [-15, 0], opacity: 1 }}
                     transition={{ duration: 0.5, type: 'spring' }}
                     className="absolute top-4 -right-12 bg-red-600/90 text-white font-black px-12 py-1 rotate-[45deg] border-y border-white/50 drop-shadow-[0_0_15px_rgba(220,38,38,0.8)] tracking-widest text-xs z-10"
                 >
                     {t('newRecordText')}
                 </motion.div>
             )}

             <div className="text-xl tracking-[0.5em] text-white/50 mb-4 font-mono">{t('systemHalted')}</div>
             
             {mode === 'target' ? (
                 <div className="w-full flex flex-col items-center mt-2">
                     <div className="w-full bg-black/40 rounded p-4 mb-4 border border-white/10 flex flex-col gap-3">
                         <div className="flex justify-between items-center font-mono text-sm">
                             <span className="text-white/50 tracking-widest">{t('targetLabel')}</span>
                             <span className="text-yellow-400 font-bold">{targetDepth.toFixed(1)}cm</span>
                         </div>
                         <div className="flex justify-between items-center font-mono text-sm">
                             <span className="text-white/50 tracking-widest">{t('reachedLabel')}</span>
                             <span className="text-white font-bold">{depth.toFixed(1)}cm</span>
                         </div>
                         {ghostState && (
                             <div className="flex justify-between items-center font-mono text-sm pt-2 border-t border-purple-500/30">
                                 <span className="text-purple-300 tracking-widest">👻 RIVAL IA</span>
                                 <span className="text-purple-300 font-bold">{ghostState.depth.toFixed(1)}cm ({ghostState.accuracy}%)</span>
                             </div>
                         )}
                     </div>
                     {ghostState && (
                         <div className={`w-full py-2 px-3 mb-3 rounded-xl font-black italic tracking-widest text-sm border ${accuracyScore >= ghostState.accuracy ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'bg-purple-500/20 border-purple-500/50 text-purple-300'}`}>
                             {accuracyScore >= ghostState.accuracy
                                 ? (lang === 'es' ? '🏆 ¡HAS GANADO A LA IA FANTASMA!' : '🏆 YOU BEAT THE GHOST AI!')
                                 : (lang === 'es' ? '🤖 LA IA FANTASMA TE HA GANADO' : '🤖 GHOST AI WON THIS DUEL')}
                         </div>
                     )}
                     
                     <div className="text-yellow-400/80 tracking-widest font-mono text-sm mb-2 uppercase font-bold">{t('accuracyLabel')}</div>
                     <div className={`text-7xl sm:text-8xl font-black tracking-tighter ${golfMode && accuracyScore < TARGET_HIT_THRESHOLD ? 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)] border-red-500/30' : golfMode ? 'text-green-400 drop-shadow-[0_0_20px_rgba(74,222,128,0.8)] border-green-400/30' : 'text-yellow-400 drop-shadow-[0_0_20px_rgba(253,224,71,0.8)] border-yellow-400/30'} mb-2 bg-black/60 px-8 py-4 rounded-2xl border`}>
                         {accuracyScore}%
                     </div>
                     
                     {golfMode && (() => {
                        const isPerfect = accuracyScore >= TARGET_HIT_THRESHOLD;
                        return (
                        <div className="relative w-full h-24 my-4 overflow-hidden rounded-xl bg-gradient-to-b from-green-900/30 to-green-950/50 border border-green-800/40">
                            {/* Césped / fairway */}
                            <div className="absolute inset-x-0 bottom-0 h-8 bg-[repeating-linear-gradient(90deg,rgba(34,197,94,0.16)_0px,rgba(34,197,94,0.16)_14px,transparent_14px,transparent_28px)]" />
                            <div className="absolute bottom-8 inset-x-0 h-px bg-green-400/40" />

                            {/* Hoyo */}
                            <div className="absolute right-7 bottom-[22px] w-7 h-2 rounded-[50%] bg-black shadow-[inset_0_2px_3px_rgba(0,0,0,0.9)] border border-green-950" />
                            {/* Bandera (se agita al acertar) */}
                            <motion.div
                                className="absolute right-[38px] bottom-[26px] w-0.5 h-11 bg-gray-300 origin-bottom z-0"
                                animate={isPerfect ? { rotate: [0, -10, 7, -4, 0] } : {}}
                                transition={{ delay: 1.05, duration: 0.7 }}
                            >
                                <div className="absolute left-0.5 top-0 w-5 h-3.5 bg-red-500 drop-shadow-[0_0_4px_rgba(239,68,68,0.6)]" style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }} />
                            </motion.div>

                            {/* Estela del putt */}
                            <motion.div
                                className="absolute bottom-[26px] left-4 h-0.5 rounded-full bg-gradient-to-r from-transparent to-white/50 z-0"
                                initial={{ width: 0, opacity: 0 }}
                                animate={{ width: [0, 70, 0], opacity: [0, 0.6, 0] }}
                                transition={{ duration: 1.1, ease: 'easeOut' }}
                            />

                            {/* Bola que rueda */}
                            <motion.div
                                className="absolute bottom-[23px] left-4 w-4 h-4 rounded-full bg-gradient-to-br from-white to-gray-300 shadow-[0_2px_4px_rgba(0,0,0,0.5),inset_-1px_-1px_2px_rgba(0,0,0,0.25)] z-10"
                                initial={{ left: 16, rotate: 0, y: 0, scale: 1, opacity: 1 }}
                                animate={isPerfect
                                    ? { left: 'calc(100% - 50px)', rotate: 720, y: [0, -10, 0, 0, 7], scale: [1, 1, 1, 1, 0.35], opacity: [1, 1, 1, 1, 0] }
                                    : { left: 'calc(100% - 110px)', rotate: 540, y: [0, -10, 0, -3, 0] }
                                }
                                transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
                            />

                            {/* Destello de celebración al embocar */}
                            {isPerfect && (
                                <motion.div
                                    className="absolute right-8 bottom-[20px] w-6 h-6 rounded-full bg-green-400 z-0"
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: [0, 3.5], opacity: [0.7, 0] }}
                                    transition={{ delay: 1.1, duration: 0.6, ease: 'easeOut' }}
                                />
                            )}
                        </div>
                        );
                     })()}

                     {golfMode && (
                        <div className={`font-black italic tracking-widest text-4xl mb-6 ${accuracyScore >= TARGET_HIT_THRESHOLD ? 'text-green-400' : 'text-red-500'}`}>
                            {accuracyScore >= TARGET_HIT_THRESHOLD ? (lang === 'es' ? '¡HOYO EN UNO!' : 'HOLE IN ONE!') : (lang === 'es' ? '¡FALLO!' : 'MISS!')}
                        </div>
                     )}
                 </div>
             ) : (
                 <>
                     <div className="text-7xl sm:text-8xl font-black tracking-tighter text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.9)] mt-4 mb-2 bg-black/60 px-8 py-4 rounded-2xl border border-white/20">
                         {depth.toFixed(1)}
                     </div>
                     <div className="text-cyan-400 tracking-widest font-mono text-sm mb-8">{t('finalDepthLabel')}</div>
                 </>
             )}

             <div className="flex flex-col gap-3 w-full">
                 <button
                     onClick={handleShare}
                     className="w-full py-4 bg-white text-black font-bold font-mono tracking-widest rounded transition-all hover:bg-gray-200 shadow-[0_0_15px_rgba(255,255,255,0.4)]"
                 >
                     {t('shareResults')}
                 </button>
                 <button
                     onClick={onRetry}
                     className="w-full py-4 bg-cyan-500/20 border border-cyan-500/60 hover:bg-cyan-500/35 text-cyan-200 font-black font-mono tracking-widest rounded transition-colors"
                 >
                     {lang === 'es' ? '↺ REINTENTAR' : '↺ RETRY'}
                 </button>
                 <button
                     onClick={onRestart}
                     className="w-full py-3 border border-white/15 hover:bg-white/5 text-white/40 font-mono tracking-widest text-sm rounded transition-colors"
                 >
                     {t('rebootSystem')}
                 </button>
             </div>
        </div>
    </motion.div>
  );
}

function HowToPlayOverlay({ onClose, lang }: { onClose: ()=>void, lang: Language }) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const cards: { title: string; desc: string; color: string }[] = [
        { title: t('howToShotTitle'), desc: t('howToShotDesc'), color: 'cyan' },
        { title: t('howToSprintTitle'), desc: t('howToSprintDesc'), color: 'red' },
        { title: t('howToTargetTitle'), desc: t('howToTargetDesc'), color: 'yellow' },
    ];
    const ring: Record<string, string> = {
        cyan: 'border-cyan-500/40 text-cyan-300',
        red: 'border-red-500/40 text-red-300',
        yellow: 'border-yellow-500/40 text-yellow-300',
    };
    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
        >
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto no-scrollbar bg-black/60 border border-white/15 rounded-2xl p-5">
                <h2 className="text-2xl font-black italic tracking-tighter text-white mb-1">{t('howToTitle')}</h2>
                <p className="text-white/70 text-sm font-mono leading-relaxed mb-5">{t('howToIntro')}</p>
                <div className="flex flex-col gap-3 mb-5">
                    {cards.map(c => (
                        <div key={c.title} className={`border rounded-xl p-3 bg-white/5 ${ring[c.color]}`}>
                            <div className="text-xs font-black italic tracking-widest uppercase mb-1">{c.title}</div>
                            <div className="text-white/80 text-[13px] leading-snug">{c.desc}</div>
                        </div>
                    ))}
                </div>
                <button
                    onClick={onClose}
                    className="w-full py-2.5 text-xs font-mono tracking-widest border border-white/20 bg-white/5 hover:bg-white/10 text-white rounded uppercase"
                >
                    {t('closeBtn')}
                </button>
            </div>
        </motion.div>
    );
}

function LeaderboardOverlay({ onClose, lang }: { onClose: ()=>void, lang: Language }) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const [mode, setMode] = useState<'dive'|'time'|'target'>('dive');
    const [scores, setScores] = useState<any[]>([]);

    useEffect(() => {
        const fetchScores = () => {
            let localScores: any[] = [];
            try {
                localScores = JSON.parse(localStorage.getItem(`sc_scores_${mode}`) || '[]');
                if (!Array.isArray(localScores)) localScores = [];
            } catch(e) {
                localScores = [];
            }
            setScores(localScores.slice(0, 50));
        };
        fetchScores();
    }, [mode]);

    return (
        <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: 50 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-lg"
            onPointerDown={e => e.stopPropagation()} 
        >
            <div className="max-w-3xl w-full mx-3 p-4 sm:p-6 border border-cyan-500/30 bg-cyan-900/10 rounded-3xl backdrop-blur-xl max-h-[85vh] flex flex-col">
                <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-3">
                    <h2 className="text-xl sm:text-2xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-tr from-cyan-300 to-white drop-shadow-[0_0_10px_rgba(34,211,238,0.4)] uppercase">
                        {t('worldRankings')}
                    </h2>
                    <button onClick={onClose} className="text-white/50 hover:text-white font-mono text-xs tracking-widest">{t('closeBtn')}</button>
                </div>

                <div className="mb-4">
                    <div className="relative flex bg-black/40 rounded-lg border border-white/10 p-1">
                        {(['dive','time','target'] as const).map(m => (
                            <button
                                key={m}
                                onClick={() => setMode(m)}
                                className={`relative flex-1 py-2 font-mono text-xs tracking-widest transition-colors z-10 ${mode === m ? 'text-cyan-200' : 'text-white/50 hover:text-white/80'}`}
                            >
                                {mode === m && (
                                    <motion.div
                                        layoutId="ranking-tab"
                                        className="absolute inset-0 bg-cyan-500/20 border border-cyan-400/40 rounded-md -z-10"
                                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                                    />
                                )}
                                {t(m as any)}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 space-y-1.5">
                    {scores.length === 0 ? (
                        <div className="text-white/30 text-center font-mono py-10 text-xs">{t('noDataFound')}</div>
                    ) : (
                        scores.map((s, i) => {
                            let rankStyles = "text-cyan-500/50";
                            let borderCls = "border-white/5 hover:bg-white/5";

                            if (i === 0) {
                                rankStyles = "text-yellow-400 font-bold drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]";
                                borderCls = "border-yellow-500/40 hover:bg-yellow-500/5";
                            } else if (i === 1) {
                                rankStyles = "text-gray-300 font-bold drop-shadow-[0_0_6px_rgba(209,213,219,0.7)]";
                                borderCls = "border-gray-300/30 hover:bg-white/5";
                            } else if (i === 2) {
                                rankStyles = "text-amber-600 font-bold drop-shadow-[0_0_6px_rgba(217,119,6,0.7)]";
                                borderCls = "border-amber-600/30 hover:bg-white/5";
                            }

                            return (
                            <div key={s.id} className={`flex justify-between items-center p-2.5 sm:p-3 border bg-white/[0.02] rounded-lg transition-colors ${borderCls}`}>
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className={`font-mono w-6 sm:w-7 text-right text-sm sm:text-base shrink-0 ${rankStyles}`}>{i === 0 ? '👑' : `#${i+1}`}</span>

                                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center font-mono text-cyan-300/70 text-sm shrink-0">
                                        {(s.nickname?.[0] || 'U').toUpperCase()}
                                    </div>

                                    <div className="flex flex-col min-w-0">
                                        <span className="text-white font-bold text-sm sm:text-base tracking-tight truncate">{s.nickname || 'Unknown'}</span>
                                        <span className="text-cyan-300/60 text-[10px] font-mono">{new Date(s.date).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className="font-mono text-cyan-300 text-lg sm:text-xl font-bold shrink-0 ml-2">
                                    {mode === 'target' && s.depth >= TARGET_HIT_THRESHOLD ? t('bullseye') : s.depth.toFixed(1)}
                                    {!(mode === 'target' && s.depth >= TARGET_HIT_THRESHOLD) && <span className="text-[10px] text-white/40 ml-1">{mode === 'target' ? '%' : 'cm'}</span>}
                                </div>
                            </div>
                        )})
                    )}
                </div>
            </div>
        </motion.div>
    );
}

function ProfileOverlay({
    localNickname,
    setLocalNickname,
    onClose,
    lang,
    burnoutEnabled,
    setBurnoutEnabled,
    soundEnabled,
    setSoundEnabled
}: {
    localNickname: string,
    setLocalNickname: (v: string)=>void,
    onClose: ()=>void,
    lang: Language,
    burnoutEnabled: boolean,
    setBurnoutEnabled: (v: boolean)=>void,
    soundEnabled: boolean,
    setSoundEnabled: (v: boolean)=>void
}) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const [nickname, setNickname] = useState(localNickname);
    const [saving, setSaving] = useState(false);

    const handleSave = () => {
        setSaving(true);
        const newNick = nickname.trim().substring(0, 20) || 'Unknown Pilot';
        setLocalNickname(newNick);
        localStorage.setItem('sc_nickname', newNick);
        onClose();
        setSaving(false);
    };

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            exit={{ opacity: 0, scale: 1.05 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
            onPointerDown={e => e.stopPropagation()} 
        >
            <div className="flex flex-col items-center p-8 border border-cyan-500/30 bg-cyan-900/10 rounded-3xl max-w-sm w-full backdrop-blur-xl">
                 <div className="text-cyan-400 tracking-widest font-mono text-xs mb-8">{t('pilotConfig')}</div>
                 
                 <div className="w-24 h-24 rounded-full border-2 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)] mb-6 flex items-center justify-center font-mono text-cyan-400 text-3xl">{(localNickname[0] || 'U').toUpperCase()}</div>
                 
                 <div className="w-full mb-6">
                     <label className="block text-white/50 font-mono text-[10px] mb-2">{t('callsignLabel')}</label>
                     <input 
                         type="text" 
                         value={nickname}
                         onChange={e => setNickname(e.target.value)}
                         maxLength={20}
                         placeholder={t('placeholderNick')}
                         className="w-full bg-black/50 border border-white/20 rounded px-4 py-3 text-white font-mono focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(34,211,238,0.3)] transition-all"
                     />
                 </div>

                 <div className="w-full mb-3 flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl">
                     <div className="flex flex-col text-left">
                        <span className="text-white font-mono text-[10px] uppercase tracking-wider">{t('burnoutToggle')}</span>
                        <span className="text-cyan-400 font-bold text-[10px] mt-1">
                            {burnoutEnabled ? t('burnoutEnabled') : t('burnoutDisabled')}
                        </span>
                     </div>
                     <button
                        onClick={() => setBurnoutEnabled(!burnoutEnabled)}
                        className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${burnoutEnabled ? 'bg-cyan-500' : 'bg-white/20'}`}
                     >
                        <motion.div
                            animate={{ x: burnoutEnabled ? 20 : 0 }}
                            className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-lg"
                        />
                     </button>
                 </div>

                 <div className="w-full mb-10 flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl">
                     <div className="flex flex-col text-left">
                        <span className="text-white font-mono text-[10px] uppercase tracking-wider">{t('soundToggle')}</span>
                        <span className="text-cyan-400 font-bold text-[10px] mt-1">
                            {soundEnabled ? t('soundEnabled') : t('soundDisabled')}
                        </span>
                     </div>
                     <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${soundEnabled ? 'bg-cyan-500' : 'bg-white/20'}`}
                     >
                        <motion.div
                            animate={{ x: soundEnabled ? 20 : 0 }}
                            className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-lg"
                        />
                     </button>
                 </div>

                 <div className="flex gap-4 w-full">
                     <button 
                         onClick={onClose}
                         className="flex-1 py-3 border border-white/20 text-white/70 hover:text-white hover:bg-white/5 font-mono tracking-widest rounded transition-colors"
                     >
                         {t('cancelBtn')}
                     </button>
                     <button 
                         onClick={handleSave}
                         disabled={saving}
                         className="flex-1 py-3 border border-cyan-500/50 bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 font-mono tracking-widest rounded transition-colors disabled:opacity-50"
                     >
                         {saving ? t('syncingBtn') : t('confirmBtn')}
                     </button>
                 </div>
            </div>
        </motion.div>
    );
}

function MultiTransitionOverlay({ state, onNext, lang }: { state: GameState, onNext: ()=>void, lang: Language }) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const mp = state.multiplayer;
    const prevPlayer = mp.currentPlayer;
    const nextPlayer = mp.currentPlayer + 1;
    const lastScore = mp.scores[mp.scores.length - 1];
    
    const prevName = lastScore.name;
    const nextName = mp.playerNames[nextPlayer - 1] || `${t('player')} ${nextPlayer}`;
    
    const isTarget = state.playedMode === 'target';

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }} 
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md px-4"
        >
            <div className="flex flex-col items-center w-full max-w-sm">
                <div className="mb-12 flex flex-col items-center opacity-80">
                    <div className="text-white/50 font-mono text-sm tracking-widest uppercase mb-2">{prevName} {isTarget ? t('accuracyLabel') : t('finalDepthLabel')}</div>
                    <div className="text-5xl font-black text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">{isTarget ? lastScore.acc.toFixed(1) + '%' : lastScore.depth.toFixed(1) + 'cm'}</div>
                    {isTarget && <div className="text-white/40 text-xs font-mono mt-2 tracking-widest">{lastScore.depth.toFixed(1)}cm / {state.targetDepth.toFixed(1)}cm</div>}
                </div>

                <div className="w-full h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent mb-12"></div>

                <div className="text-cyan-300 font-mono tracking-widest mb-4 uppercase text-center text-sm">
                    {t('passDevice')}
                </div>
                <div className="text-6xl font-black text-center italic text-white drop-shadow-[0_0_20px_rgba(34,211,238,0.5)] mb-12 uppercase truncate w-full">
                    {nextName}
                </div>

                <button 
                    onClick={onNext}
                    className="w-full py-5 bg-cyan-600 hover:bg-cyan-500 text-white font-black italic tracking-widest text-2xl rounded-xl transition-all shadow-[0_0_30px_rgba(34,211,238,0.3)] shadow-cyan-500/20 uppercase"
                >
                    {t('ready')}
                </button>
            </div>
        </motion.div>
    );
}

function MultiResultsOverlay({ state, onRestart, lang }: { state: GameState, onRestart: ()=>void, lang: Language }) {
    const t = (k: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][k] || k;
    const mp = state.multiplayer;
    
    const isTarget = state.playedMode === 'target';
    const isGolf = isTarget && state.targetGolfMode;

    const sortedScores = [...mp.scores].sort((a, b) => b.acc - a.acc);
    let topScore = sortedScores[0].acc;
    let winners: typeof sortedScores = [];
    let losers: typeof sortedScores = [];

    if (isGolf) {
        winners = sortedScores.filter(s => s.acc >= TARGET_HIT_THRESHOLD);
        topScore = winners.length > 0 ? winners[0].acc : -1;
        // Castigo solo al/los más alejados del objetivo (por distancia absoluta).
        const nonWinners = sortedScores.filter(s => s.acc < TARGET_HIT_THRESHOLD);
        if (nonWinners.length > 0) {
            const distOf = (s: typeof sortedScores[number]) => Math.abs(parseFloat(s.depth.toFixed(1)) - parseFloat(state.targetDepth.toFixed(1)));
            const worstDist = Math.max(...nonWinners.map(distOf));
            losers = nonWinners.filter(s => distOf(s) === worstDist);
        } else {
            losers = [];
        }
    } else {
        winners = sortedScores.filter(s => s.acc === topScore);
        losers = sortedScores.filter(s => s.acc !== topScore);
    }

    const PUNISHMENTS: Record<AgeRange, { es: string[], en: string[] }> = {
        kids: {
            es: [
                "Imita a un pingüino caminando por la habitación y volviendo",
                "Haz tu mejor imitación de un anuncio de televisión durante 20 segundos",
                "Cuenta hasta 20 alternando voz normal y voz de robot",
                "Actúa como si el suelo fuera lava durante los próximos 30 segundos",
                "Haz 5 saltos con los brazos abiertos y grita '¡Soy un pájaro!'",
                "Describe lo que ves en la habitación usando solo sonidos de animales",
                "Canta el título de tu película favorita con voz operística",
                "Haz tu mejor cara de foto de pasaporte durante 10 segundos sin reírte",
                "Actúa como si fueras un robot con batería baja durante 30 segundos",
                "Inventa un baile de 15 segundos para una canción de monstruos",
                "Mueve los labios sin hacer sonido mientras otro lee esto en voz alta",
                "Haz que el jugador a tu izquierda adivine qué animal estás imitando",
                "Di 'supercalifragilísticoespialidoso' tan rápido como puedas 3 veces",
                "Imita a un dinosaurio intentando coger el teléfono con sus bracitos cortos",
                "Explica las reglas del juego como si fueras un presentador de televisión muy emocionado",
                "Actúa como si acabaras de ver algo increíble fuera de la ventana durante 20 segundos",
                "Haz el gesto de cámara lenta mientras finges que marcas un gol",
                "Haz que alguien del grupo te tome una foto con tu mejor pose de superhéroe",
                "Haz el reto del Six Seven: cuenta del 1 al 10 pero cuando llegues al 6 y al 7 tienes que hacer el gesto viral sin decirlos. El grupo decide si lo has superado",
            ],
            en: [
                "Waddle like a penguin across the room and back",
                "Do your best TV commercial impression for 20 seconds",
                "Count to 20 alternating normal voice and robot voice",
                "Act like the floor is lava for the next 30 seconds",
                "Do 5 jumping jacks and shout 'I'm a bird!'",
                "Describe what you see in the room using only animal sounds",
                "Sing your favorite movie title in an opera voice",
                "Hold your best passport photo face for 10 seconds without laughing",
                "Act like a robot running out of battery for 30 seconds",
                "Invent a 15-second monster dance and perform it",
                "Lip-sync silently while someone else reads this aloud",
                "Make the player to your left guess what animal you're imitating",
                "Say 'supercalifragilisticexpialidocious' as fast as possible 3 times",
                "Imitate a T-Rex trying to pick up a phone with its tiny arms",
                "Explain the game rules as an overly excited TV host",
                "Act like you just spotted something incredible outside the window for 20 seconds",
                "Do a slow-motion goal celebration",
                "Have someone take a photo of you in your best superhero pose",
                "Six Seven challenge: count from 1 to 10 but replace 6 and 7 with the viral gesture. The group decides if you pulled it off",
            ],
        },
        teens: {
            es: [
                "Da un discurso de 30 segundos como si acabaras de ganar un Oscar por perder este juego",
                "Haz una pose de foto de perfil durante 10 segundos y aguanta sin reírte",
                "Explica qué es TikTok a alguien mayor del grupo como si fuera arqueología",
                "Actúa como un NPC de videojuego que sigue repitiendo la misma frase durante 30 segundos",
                "Haz tu mejor lip sync de 15 segundos a una canción que elija el grupo",
                "Describe tu vida usando emojis pero en voz alta, diciendo el nombre de cada emoji",
                "Actúa como si el resto del grupo fueran tus fans y acabaras de salir al escenario",
                "Da las gracias por el castigo con un discurso de aceptación de 20 segundos",
                "Haz una crítica cinematográfica de la última vez que perdiste algo importante",
                "Actúa como influencer intentando vender el primer objeto que veas en la habitación",
                "Haz 3 preguntas filosóficas seguidas con cara muy seria",
                "Imita el modo en que cada jugador del grupo sujetaría un bolígrafo",
                "Cuenta un cotilleo inventado sobre un personaje de ficción con toda la seriedad del mundo",
                "Da una charla motivacional de 30 segundos sobre la importancia de perder",
                "Actúa como si fueras el protagonista de una serie justo antes del giro de guion final",
                "Haz tu propia versión del baile de un videojuego que elija el grupo",
                "Explica por qué has perdido usando términos científicos inventados",
                "Imita cómo reaccionaría tu yo de 5 años al ver que has perdido",
                "Haz el reto del Six Seven en modo difícil: el grupo te interrumpe aleatoriamente mientras cuentas y tienes que recuperar el ritmo sin perder el gesto viral",
            ],
            en: [
                "Give a 30-second Oscar speech for losing this game",
                "Hold your best profile photo pose for 10 seconds without laughing",
                "Explain what TikTok is to an older player as if it were ancient history",
                "Act like an NPC stuck repeating the same line for 30 seconds",
                "Lip-sync for 15 seconds to a song the group picks",
                "Describe your life using emojis — but say each emoji name out loud",
                "Walk in as if you're a celebrity at your own premiere",
                "Give a 20-second acceptance speech for this punishment",
                "Give a movie review of the last time you lost something important",
                "Try to sell the first object you see in the room as an influencer",
                "Ask 3 deep philosophical questions in a row with a very serious face",
                "Imitate how each player in the group holds a pen",
                "Gossip about a fictional character as if it's real breaking news",
                "Give a 30-second motivational talk about the importance of losing",
                "Act like the protagonist of a series right before the final plot twist",
                "Do your version of a video game victory dance the group picks",
                "Explain why you lost using entirely made-up scientific terms",
                "Imitate how your 5-year-old self would react to losing right now",
                "Six Seven hard mode: count 1 to 10 with the viral gesture for 6 and 7, while the group randomly interrupts you. You must recover the rhythm without losing the move",
            ],
        },
        adults: {
            es: [
                "Actúa como el dueño del local durante 2 minutos: tú decides dónde se sienta cada uno",
                "Haz una pedida de matrimonio al jugador a tu derecha usando solo lo que tengas en los bolsillos",
                "Cuenta una historia que empiece por 'solo fue una vez, lo juro' en 30 segundos",
                "Actúa como sommelier describiendo el agua que haya en la mesa con toda la seriedad",
                "Da un brindis de 30 segundos en honor al jugador que más te ganó esta noche",
                "Actúa como si acabaras de ver el menú del restaurante más caro del mundo",
                "Elige a alguien del grupo y dale el mejor consejo de vida que se te ocurra ahora mismo",
                "Haz un monólogo de 30 segundos sobre por qué perder este juego fue en realidad una victoria",
                "Baila con la silla durante 20 segundos como si fuera tu pareja de baile oficial",
                "Explica tu estrategia en el juego como si fueras un entrenador de fútbol en rueda de prensa",
                "Haz 10 flexiones... o negocia con el grupo cuántas de verdad vas a hacer",
                "Actúa como un detective de película describiendo misteriosamente por qué perdiste",
                "Presenta al jugador de tu izquierda como si fuera el protagonista de una película de acción",
                "Inventa un eslogan publicitario para el grupo de esta noche y véndelo en 20 segundos",
                "Haz tu mejor imitación de cómo crees que jugaría cada persona del grupo al fútbol",
                "Cuenta en 30 segundos la excusa más elaborada posible para explicar tu rendimiento",
                "Elige una canción y cántale el estribillo al jugador que más ha ganado esta noche",
                "Actúa como si fueras el juez de un talent show valorando el rendimiento del grupo",
                "Describe el local donde estáis como si fuera una atracción turística de cinco estrellas",
                "Haz una imitación del jugador que más ha ganado esta noche celebrando un gol",
            ],
            en: [
                "Act like you own the place for 2 minutes — tell everyone where to sit",
                "Propose to the player on your right using only what's in your pockets",
                "Tell a story that starts with 'it only happened once, I swear' — 30 seconds",
                "Act like a sommelier describing the water on the table, completely seriously",
                "Give a 30-second toast in honor of the player who beat you most tonight",
                "React like you just saw the most expensive restaurant menu in the world",
                "Give the best life advice you can think of right now to someone in the group",
                "Give a 30-second monologue on why losing this game was actually a win",
                "Dance with your chair for 20 seconds as if it's your official partner",
                "Explain your game strategy as a football manager at a post-match press conference",
                "Do 10 push-ups — or negotiate with the group how many you'll actually do",
                "Act like a movie detective explaining exactly why you lost",
                "Introduce the player to your left as the action-movie protagonist they deserve to be",
                "Invent a slogan for tonight's group and pitch it in 20 seconds",
                "Imitate how you think each person in the group plays football",
                "Spend 30 seconds giving the most elaborate excuse for your performance",
                "Pick a song and sing the chorus to the player who won the most tonight",
                "Act as the judge of a talent show scoring everyone's performance",
                "Describe the place you're in as a five-star tourist attraction",
                "Imitate the player who won the most tonight celebrating a goal",
            ],
        },
        mixed: {
            es: [
                "Mantén tu mejor pose de estatua durante 15 segundos sin moverte",
                "Di el nombre de 10 países en menos de 10 segundos",
                "Cuenta hasta 30 en otro idioma (el que mejor o peor sepas)",
                "Imita a un presentador del tiempo explicando el clima de la habitación",
                "Haz que alguien del grupo adivine qué canción estás tarareando",
                "Describe a cada jugador del grupo con una sola palabra en 20 segundos",
                "Actúa como un robot que acaba de aprender a saludar a humanos",
                "Haz una reverencia digna de premio de teatro y aguanta 5 segundos",
                "Imita al jugador que más risas ha dado esta partida",
                "Da las instrucciones para hervir agua como si fuera la receta más complicada del mundo",
                "Actúa como guía turístico describiendo la mesa de juego como si fuera un monumento histórico",
                "Inventa un superpoder directamente relacionado con perder y explícalo en serio",
                "Haz una mímica de la jugada que acabas de perder para que el grupo la adivine",
                "Describe tu estrategia perdedora como si fuera la táctica más avanzada del mundo",
                "Canta el jingle de cualquier anuncio y para justo cuando el grupo adivine cuál es",
                "Actúa como si acabaras de recibir un Oscar de consolación por tu rendimiento",
                "Explica en 20 segundos por qué en realidad eras el favorito para ganar",
                "Haz la mímica de un deporte que elija el grupo durante 15 segundos",
            ],
            en: [
                "Hold your best statue pose for 15 seconds without moving",
                "Name 10 countries in under 10 seconds",
                "Count to 30 in another language (best or worst you know)",
                "Imitate a weather presenter reporting on the climate in this room",
                "Make someone in the group guess what song you're humming",
                "Describe each player in the group with one word in 20 seconds",
                "Act like a robot that just learned how to greet humans",
                "Take a bow worthy of a theatre award and hold it for 5 seconds",
                "Imitate the player who made the most people laugh this round",
                "Give instructions for boiling water as if it were the most complex recipe ever",
                "Act as a tour guide describing the game table as a historical monument",
                "Invent a superpower directly related to losing and explain it seriously",
                "Mime your losing move so the group can guess what happened",
                "Describe your losing strategy as if it were the most advanced tactic ever invented",
                "Sing a jingle from any commercial and stop the moment someone guesses which one",
                "Act like you just received a consolation Oscar for your performance",
                "Explain in 20 seconds why you were actually the favorite to win",
                "Act out a sport the group picks for 15 seconds",
            ],
        },
    };
    const ageRange: AgeRange = state.multiplayer.ageRange || 'adults';
    const punList = PUNISHMENTS[ageRange][lang];

    const [punishments, setPunishments] = useState<{name: string, task: string}[] | null>(null);
    const [isSpinning, setIsSpinning] = useState(false);

    const spinRoulette = () => {
        if (isSpinning || losers.length === 0) return;
        setIsSpinning(true);
        let spins = 0;
        const interval = setInterval(() => {
            const randomPuns = losers.map(loser => ({
                name: loser.name,
                task: punList[Math.floor(Math.random() * punList.length)]
            }));
            
            setPunishments(randomPuns);
            spins++;
            if (spins > 20) {
                clearInterval(interval);
                setIsSpinning(false);
            }
        }, 100);
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md px-4 py-12 overflow-y-auto"
        >
            <div className="flex flex-col items-center w-full max-w-md bg-zinc-900/50 border border-white/10 rounded-3xl p-6 shadow-[0_0_50px_rgba(34,211,238,0.2)]">
                {state.playedMode === 'time' ? <Flame className="w-12 h-12 text-cyan-400 mb-4 opacity-50" /> : state.playedMode === 'dive' ? <Zap className="w-12 h-12 text-cyan-400 mb-4 opacity-50" /> : <TargetIcon className="w-12 h-12 text-cyan-400 mb-4 opacity-50" />}
                <div className="text-cyan-400 font-mono tracking-widest uppercase mb-2 text-sm">{isGolf ? (lang === 'es' ? 'HOYO EN UNO 100%' : '100% HOLE IN ONE') : t('results')}</div>
                <div className={`text-3xl sm:text-4xl font-black italic text-transparent bg-clip-text drop-shadow-md mb-8 uppercase text-center ${winners.length === 0 ? 'bg-gradient-to-tr from-red-500 to-white' : 'bg-gradient-to-tr from-cyan-400 to-white'}`}>
                    {winners.length === 0 
                        ? (lang === 'es' ? '¡NADIE ACERTÓ!' : 'NO WINNERS!')
                        : winners.length > 1 
                            ? t('tie') 
                            : `${winners[0].name} ${t('winner')}`
                    }
                </div>

                <div className="w-full flex flex-col gap-3 mb-8">
                    {sortedScores.map((score, i) => {
                        const isWinner = winners.some(w => w.player === score.player);
                        return (
                        <div key={score.player} className={`flex items-center justify-between p-4 rounded-xl border ${isWinner ? 'bg-cyan-500/20 border-cyan-500/50' : 'bg-black/50 border-white/10'}`}>
                            <div className="flex items-center gap-4">
                                <div className={`font-black text-2xl ${isWinner ? 'text-cyan-400' : 'text-white/50'}`}>#{i + 1}</div>
                                <div className={`font-bold uppercase ${isWinner ? 'text-white' : 'text-white/80'} max-w-[120px] truncate`}>{score.name}</div>
                            </div>
                            <div className="flex flex-col items-end">
                                <div className={`font-mono font-bold text-xl ${isWinner ? 'text-cyan-300' : 'text-white/60'}`}>{isTarget ? score.acc.toFixed(1) + '%' : score.depth.toFixed(1) + 'cm'}</div>
                                {isTarget && <div className="text-[10px] text-white/30 font-mono mt-1">{score.depth.toFixed(1)}cm / {state.targetDepth.toFixed(1)}cm</div>}
                            </div>
                        </div>
                    )})}
                </div>

                {losers.length > 0 && (
                    <div className="w-full flex flex-col items-center mb-8 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                        <div className="text-red-400 font-black italic text-xl mb-4 tracking-widest uppercase text-center">
                            {lang === 'es' ? '☠️ RULETA DE CASTIGOS ☠️' : '☠️ PUNISHMENT ROULETTE ☠️'}
                        </div>
                        
                        <div className="w-full flex flex-col gap-2 p-4 bg-black/60 rounded-lg min-h-[80px] mb-4 border border-white/5">
                            {punishments ? (
                                punishments.map((p, idx) => (
                                    <div key={idx} className="flex flex-col mb-2 last:mb-0">
                                        <span className="text-white/50 text-xs font-mono uppercase mb-1">{p.name}</span>
                                        <span className={`font-mono text-sm leading-tight ${isSpinning ? 'text-white/30' : 'text-red-400 font-bold drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`}>
                                            {p.task}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="flex w-full items-center justify-center">
                                    <span className="text-white/30 font-mono text-xs uppercase text-center">{lang === 'es' ? 'Haz girar la ruleta para los perdedores...' : 'Spin the wheel for the losers...'}</span>
                                </div>
                            )}
                        </div>

                        <button 
                            onClick={spinRoulette}
                            disabled={isSpinning}
                            className={`w-full py-3 bg-red-600 hover:bg-red-500 text-white font-black italic tracking-widest text-lg rounded-lg transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)] uppercase ${isSpinning ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {isSpinning ? (lang === 'es' ? 'GIRANDO...' : 'SPINNING...') : (lang === 'es' ? 'GIRAR RULETA' : 'SPIN ROULETTE')}
                        </button>
                    </div>
                )}

                <button
                    onClick={async () => {
                        const modeLabel = state.playedMode === 'dive'
                            ? (lang === 'es' ? 'ONE SHOT' : 'ONE SHOT')
                            : state.playedMode === 'time'
                            ? '15s SPRINT'
                            : (lang === 'es' ? 'TARGET GOLF' : 'TARGET GOLF');

                        const rows = sortedScores.map((s, i) => {
                            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
                            const val = isTarget ? `${s.acc.toFixed(1)}%` : `${s.depth.toFixed(1)}cm`;
                            return `${medal} ${s.name}: ${val}`;
                        }).join('\n');

                        const winnerLine = winners.length === 0
                            ? (lang === 'es' ? '¡Nadie acertó!' : 'No winners!')
                            : winners.length > 1
                            ? (lang === 'es' ? `¡Empate entre ${winners.map(w => w.name).join(' y ')}!` : `Tie between ${winners.map(w => w.name).join(' and ')}!`)
                            : (lang === 'es' ? `¡${winners[0].name} gana!` : `${winners[0].name} wins!`);

                        const punishmentLines = punishments && !isSpinning
                            ? '\n\n' + punishments.map(p =>
                                lang === 'es'
                                    ? `☠️ Castigo para ${p.name}:\n"${p.task}"`
                                    : `☠️ ${p.name}'s punishment:\n"${p.task}"`
                              ).join('\n')
                            : '';

                        const text = lang === 'es'
                            ? `🎮 Scroll Challenge · Modo Fiesta\n${modeLabel}\n\n${rows}\n\n${winnerLine}${punishmentLines}\n\n${PLAYSTORE_URL}`
                            : `🎮 Scroll Challenge · Party Mode\n${modeLabel}\n\n${rows}\n\n${winnerLine}${punishmentLines}\n\n${PLAYSTORE_URL}`;

                        const winner = sortedScores[0];
                        await shareResult(
                            'Scroll Challenge',
                            text,
                            {
                                mode: state.playedMode === 'target' ? 'target' : state.playedMode === 'time' ? 'time' : 'dive',
                                score: winner.acc,
                                targetDepth: isTarget ? state.targetDepth : undefined,
                            },
                            lang === 'es' ? 'Copiado al portapapeles' : 'Copied to clipboard'
                        );
                    }}
                    className="w-full py-4 mb-3 bg-white text-black font-bold font-mono tracking-widest rounded-xl transition-all hover:bg-gray-200 shadow-[0_0_15px_rgba(255,255,255,0.2)] uppercase"
                >
                    {t('shareResults')}
                </button>
                <button
                    onClick={onRestart}
                    className="w-full py-4 border border-white/20 hover:bg-white/10 text-white font-mono tracking-widest text-sm rounded-xl transition-all uppercase"
                >
                    {t('closeBtn')}
                </button>
            </div>
        </motion.div>
    );
}