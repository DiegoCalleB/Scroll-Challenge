/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SCROLL CHALLENGE — Main Kinetic Engine & Game Orchestrator
 * dt-normalized 60Hz–240Hz physics, 6 playable modes, Party Mode 2.0,
 * Procedural Turbo Track, Ghost AI Rival, Unlockable Themes/Trails,
 * Deep-Link Ghost Challenges & Real Global PostgreSQL Leaderboard.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Bot, Flame, Pause, Play, RotateCcw, ShieldAlert, Home } from 'lucide-react';
import { audio } from './audio';
import { GhostDifficulty, GhostEngine } from './ai/ghostEngine';
import { PCGEngine, TerrainFeature } from './ai/pcgEngine';
import { AnticheatEngine } from './physics/anticheatEngine';
import { AgeRange, DEFAULT_AGE_RANGE } from './game/punishments';
import {
  targetDeltaCm as computeTargetDeltaCm,
  isPerfectTargetHit,
  isPerfectTargetHit2D,
  targetAccuracy2D,
  attemptFeedbackText,
  attemptFeedbackText2D,
  computeHoleLateralCm,
  BALL_LATERAL_LIMIT_CM,
  holeSinkProgress,
  HOLE_SINK_DURATION_MS,
} from './game/targetScoring';
import {
  CompetitiveMode,
  DailyMission,
  evaluateRunAchievements,
  getDailyMissions,
  getLevelInfo,
  getThemeById,
  getTrailById,
  getViralEquivalence,
  IncomingChallenge,
  Language,
  loadUnlockedAchievements,
  parseChallengeFromUrl,
  updateDailyMissions,
} from './game/progression';
import {
  fetchMyProfile,
  ScoreSubmissionResult,
  submitGlobalScore,
  syncLocalScoresToCloud,
  updateRemoteProfile,
  useAuthPlayer,
} from './lib/api';
import { MenuOverlay } from './components/MenuOverlay';
import { FirstRunOverlay } from './components/FirstRunOverlay';
import { hasSeenIntro, markIntroSeen } from './game/firstRun';
import { trimToCap, MAX_PARTICLES, MAX_CONFETTI } from './game/particleCap';
import { LeaderboardOverlay } from './components/LeaderboardOverlay';
import { CollectionOverlay } from './components/CollectionOverlay';
import { PartyResultsOverlay, PartyRoundScore, PartyStateSnapshot } from './components/PartyResultsOverlay';
import { ViralShareModal } from './components/ViralShareModal';
import { GameOverOverlay, RunSummaryData } from './components/GameOverOverlay';
import {
  HowToPlayOverlay,
  PartyConfigModal,
  ProfileOverlay,
  TargetConfigModal,
  VersusAiModal,
} from './components/MenuModals';

/* -------------------------------------------------------------------------- */
/* ERROR BOUNDARY (exported for main.tsx)                                     */
/* -------------------------------------------------------------------------- */

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare readonly props: Readonly<ErrorBoundaryProps>;
  public state: ErrorBoundaryState = { hasError: false, error: null };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#05080f] text-white flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-2xl font-black text-rose-400 mb-2">SCROLL CHALLENGE</h1>
          <p className="text-sm text-slate-300 mb-5 max-w-sm">
            Something interrupted the track engine. Reload to jump back in.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="h-11 px-6 rounded-xl bg-cyan-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider"
          >
            Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/* HELPERS & STORAGE                                                          */
/* -------------------------------------------------------------------------- */

const TARGET_HIT_THRESHOLD = 95;
const TARGET_PERFECT_TOLERANCE_CM = 0.2; // ±2 mm counts as 100% bullseye / holed
const PIXELS_PER_CM = 18;

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDailyChallengeInfo(dateKey: string): {
  dayNumber: number;
  targetDepth: number;
  holeLateralCm: number;
} {
  const epoch = Date.UTC(2025, 0, 1);
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const current = Date.UTC(y, (m || 1) - 1, d || 1);
  const dayNumber = Math.max(1, Math.floor((current - epoch) / 86400000) + 1);
  const hash = Math.abs(Math.sin(dayNumber * 12.9898) * 43758.5453) % 1;
  const targetDepth = parseFloat((35 + hash * 80).toFixed(1));
  // Same hole for everyone today: a second, independent hash drives the
  // lateral offset so the daily challenge is identical for all players.
  const latHash = Math.abs(Math.sin(dayNumber * 39.478) * 28001.8384) % 1;
  const holeLateralCm = computeHoleLateralCm(targetDepth, latHash * 2 - 1);
  return { dayNumber, targetDepth, holeLateralCm };
}

function loadLocalBest(mode: CompetitiveMode): number {
  try {
    const raw = JSON.parse(localStorage.getItem(`sc_scores_${mode}`) || '[]');
    if (Array.isArray(raw) && raw.length > 0) {
      return Math.max(...raw.map((r: any) => Number(r.depth) || 0));
    }
  } catch {
    // ignore
  }
  return 0;
}

function saveLocalScoreEntry(mode: CompetitiveMode, scoreVal: number, nickname: string): boolean {
  try {
    const key = `sc_scores_${mode}`;
    const prev = JSON.parse(localStorage.getItem(key) || '[]');
    const list: any[] = Array.isArray(prev) ? prev : [];
    const prevBest = list.length > 0 ? Math.max(...list.map((x) => Number(x.depth) || 0)) : 0;
    const isRecord = scoreVal > prevBest && scoreVal > 0;
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      nickname,
      depth: parseFloat(scoreVal.toFixed(1)),
      date: new Date().toISOString(),
    };
    const next = [...list, entry].sort((a, b) => (b.depth || 0) - (a.depth || 0)).slice(0, 50);
    localStorage.setItem(key, JSON.stringify(next));
    return isRecord;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* INTERNAL ENGINE TYPES                                                      */
/* -------------------------------------------------------------------------- */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  alpha: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface SpeedLine {
  x: number;
  y: number;
  len: number;
  speedMul: number;
  alpha: number;
}

interface PartyRuntime {
  active: boolean;
  mode: 'dive' | 'time' | 'target';
  golfMode: boolean;
  numPlayers: number;
  playerNames: string[];
  currentPlayerIdx: number;
  currentRound: number;
  totalRounds: number;
  ageRange: AgeRange;
  targetDepth: number;
  holeLateralCm: number;
  scores: PartyRoundScore[];
  cumulativePoints: Record<number, number>;
}

interface GameEngineState {
  mode: CompetitiveMode;
  isPlaying: boolean;
  isPaused: boolean;
  isDaily: boolean;
  golfMode: boolean;
  isVersusAi: boolean;
  aiDifficulty: GhostDifficulty;
  hasStarted: boolean;
  depth: number;
  velocity: number;
  holeLateralCm: number;
  ballLateralCm: number;
  lateralVel: number;
  peakSpeed: number;
  timeLeft: number;
  swipesLeft: number;
  targetDepth: number;
  streakCount: number;
  streakThreshold: number;
  heat: number;
  jammed: boolean;
  jamTimer: number;
  startTimestamp: number;
  hitStopUntil: number;
  flashAlpha: number;
  flashColor: string;
  screenShake: number;
  hapticAccum: number;
  passedPersonalBest: boolean;
  passedChallengerLine: boolean;
  personalBestMark: number;
  pcgSeed: number;
  pcgFeatures: TerrainFeature[];
  lastFeatureId: string | null;
  activeFeatureBanner: { text: string; color: string; until: number } | null;
  streakBanner: { text: string; sub: string; until: number } | null;
  anticheatBanner: { text: string; until: number } | null;
  pointerActive: boolean;
  pointerStartX: number;
  pointerStartY: number;
  pointerX: number;
  pointerY: number;
  lastPointerX: number;
  lastPointerY: number;
  lastPointerTime: number;
  recentSwipeVel: number;
  trailPoints: { x: number; y: number; alpha: number }[];
  particles: Particle[];
  confetti: ConfettiPiece[];
  shockwaves: ShockwaveRing[];
  speedLines: SpeedLine[];
  lastCountdownSec: number;
  nextMilestoneCm: number;
  highestSpeedTier: number;
  sprintCombo: number;
  maxSprintCombo: number;
  lastSprintFlickTime: number;
  overshootNotified: boolean;
  lastTensionPulseTime: number;
  pendingFinishAt: number;
  holeSinkAt: number;
  wasMoving: boolean;
  prevSwipesLeft: number;
  cameraZoom: number;
  biomeIndex: number;
  odometerPulseUntil: number;
}

const PARTY_BALL_COLORS = [
  '#facc15',
  '#38bdf8',
  '#f472b6',
  '#a78bfa',
  '#fb923c',
  '#4ade80',
  '#f87171',
  '#2dd4bf',
];

function computeDailyStreakDays(): number {
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    const att = parseInt(localStorage.getItem(`sc_daily_attempts_${key}`) || '0', 10);
    if (att > 0) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

/* -------------------------------------------------------------------------- */
/* MAIN APPLICATION COMPONENT                                                 */
/* -------------------------------------------------------------------------- */

export default function App() {
  const todayKey = getTodayUtcKey();
  const dailyInfo = getDailyChallengeInfo(todayKey);

  // Auth hook (Firebase Google Sign-In)
  const { user, authBusy, authError, signInWithGoogle, signOutUser } = useAuthPlayer();

  // Persistent Player Preferences & Progression
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('sc_lang');
    if (saved === 'en' || saved === 'es') return saved;
    return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';
  });
  const [nickname, setNickname] = useState<string>(
    () => localStorage.getItem('sc_nickname') || 'Player'
  );
  const [country, setCountry] = useState<string>(
    () => localStorage.getItem('sc_country') || 'GLOBAL'
  );
  const [xp, setXp] = useState<number>(() => parseInt(localStorage.getItem('sc_xp') || '0', 10) || 0);
  const [equippedTheme, setEquippedTheme] = useState<string>(
    () => localStorage.getItem('sc_theme') || 'obsidian'
  );
  const [equippedTrail, setEquippedTrail] = useState<string>(
    () => localStorage.getItem('sc_trail') || 'cyan'
  );
  const [equippedTitle, setEquippedTitle] = useState<string>(
    () => localStorage.getItem('sc_title') || ''
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() =>
    loadUnlockedAchievements()
  );
  const [burnoutEnabled, setBurnoutEnabled] = useState<boolean>(
    () => localStorage.getItem('sc_burnout') !== 'false'
  );
  const [targetGolfMode, setTargetGolfMode] = useState<boolean>(
    () => localStorage.getItem('sc_target_golf') !== 'false'
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const enabled = localStorage.getItem('sc_sound') !== 'false';
    audio.setEnabled(enabled);
    return enabled;
  });

  // Records & Daily State
  const [records, setRecords] = useState<Record<CompetitiveMode, number>>(() => ({
    dive: loadLocalBest('dive'),
    time: loadLocalBest('time'),
    target: loadLocalBest('target'),
    streak: loadLocalBest('streak'),
    pcg: loadLocalBest('pcg'),
  }));
  const [dailyBestAcc, setDailyBestAcc] = useState<number>(() => {
    const saved = localStorage.getItem(`sc_daily_best_${todayKey}`);
    return saved ? parseFloat(saved) || 0 : 0;
  });
  const [dailyAttempts, setDailyAttempts] = useState<number>(() => {
    const saved = localStorage.getItem(`sc_daily_attempts_${todayKey}`);
    return saved ? parseInt(saved, 10) || 0 : 0;
  });
  const [dailyStreakDays, setDailyStreakDays] = useState<number>(() => computeDailyStreakDays());
  const [dailyMissions, setDailyMissions] = useState<DailyMission[]>(() =>
    getDailyMissions(todayKey)
  );

  // Incoming Deep-Link Ghost Challenge (?ch=1&m=...&s=...&by=...)
  const [incomingChallenge, setIncomingChallenge] = useState<IncomingChallenge | null>(() =>
    parseChallengeFromUrl()
  );
  const [activeChallenge, setActiveChallenge] = useState<IncomingChallenge | null>(null);

  // Navigation & Modal States
  const [screen, setScreen] = useState<'menu' | 'playing' | 'party_handoff' | 'gameover' | 'party_results'>('menu');
  const [isPaused, setIsPaused] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showCollection, setShowCollection] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showFirstRun, setShowFirstRun] = useState<boolean>(() =>
    typeof window !== 'undefined' ? !hasSeenIntro(window.localStorage) : false
  );
  const dismissFirstRun = useCallback(() => {
    markIntroSeen(window.localStorage);
    setShowFirstRun(false);
  }, []);
  const [showVersusAiModal, setShowVersusAiModal] = useState(false);
  const [showTargetConfigModal, setShowTargetConfigModal] = useState(false);
  const [showPartyConfigModal, setShowPartyConfigModal] = useState(false);
  const [partyInitialMode, setPartyInitialMode] = useState<'dive' | 'time' | 'target'>('target');
  const [showShareModal, setShowShareModal] = useState(false);

  // Run Results & Global Submission
  const [runSummary, setRunSummary] = useState<RunSummaryData | null>(null);
  const [lastSubmission, setLastSubmission] = useState<ScoreSubmissionResult | null>(null);
  const [submittingScore, setSubmittingScore] = useState(false);
  const [partySnapshot, setPartySnapshot] = useState<PartyStateSnapshot | null>(null);
  const [partyHandoffInfo, setPartyHandoffInfo] = useState<{
    playerName: string;
    playerNum: number;
    numPlayers: number;
    round: number;
    totalRounds: number;
    targetDepth?: number;
  } | null>(null);

  // Live HUD State (synced smoothly at ~20Hz or on meaningful changes)
  const [hud, setHud] = useState({
    mode: 'dive' as CompetitiveMode,
    isDaily: false,
    golfMode: false,
    depth: 0,
    speedCmS: 0,
    velocityRaw: 0,
    timeLeft: 15,
    swipesLeft: 1,
    targetDepth: 50,
    holeLateralCm: 0,
    streakCount: 0,
    streakThreshold: 90,
    heat: 0,
    jammed: false,
    hasStarted: false,
    isVersusAi: false,
    aiDepth: 0,
    aiDifficulty: 'pro' as GhostDifficulty,
    partyPlayerName: '',
    partyRoundLabel: '',
    anticheatWarning: '',
  });

  // Refs for High-FPS Canvas Engine
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ghostRef = useRef<GhostEngine>(new GhostEngine('pro'));
  const pcgRef = useRef<PCGEngine>(new PCGEngine(42));
  const anticheatRef = useRef<AnticheatEngine | null>(null);
  const activeChallengeRef = useRef<IncomingChallenge | null>(null);
  const lastRunPayloadRef = useRef<{
    mode: CompetitiveMode;
    score: number;
    peakSpeed: number;
    durationMs: number;
    biometricTrust: number;
    isDaily: boolean;
    dailyAttempts: number;
  } | null>(null);

  const partyRef = useRef<PartyRuntime>({
    active: false,
    mode: 'target',
    golfMode: true,
    numPlayers: 2,
    playerNames: ['Player 1', 'Player 2'],
    currentPlayerIdx: 0,
    currentRound: 1,
    totalRounds: 1,
    ageRange: DEFAULT_AGE_RANGE,
    targetDepth: 60,
    holeLateralCm: 0,
    scores: [],
    cumulativePoints: {},
  });

  const themeRef = useRef(getThemeById(equippedTheme));
  const trailRef = useRef(getTrailById(equippedTrail));
  const burnoutRef = useRef(burnoutEnabled);
  const langRef = useRef(lang);

  useEffect(() => {
    themeRef.current = getThemeById(equippedTheme);
    localStorage.setItem('sc_theme', equippedTheme);
  }, [equippedTheme]);

  useEffect(() => {
    trailRef.current = getTrailById(equippedTrail);
    localStorage.setItem('sc_trail', equippedTrail);
  }, [equippedTrail]);

  useEffect(() => {
    burnoutRef.current = burnoutEnabled;
    localStorage.setItem('sc_burnout', String(burnoutEnabled));
  }, [burnoutEnabled]);

  useEffect(() => {
    langRef.current = lang;
    localStorage.setItem('sc_lang', lang);
  }, [lang]);

  useEffect(() => {
    activeChallengeRef.current = activeChallenge;
  }, [activeChallenge]);

  const stateRef = useRef<GameEngineState>({
    mode: 'dive',
    isPlaying: false,
    isPaused: false,
    isDaily: false,
    golfMode: false,
    isVersusAi: false,
    aiDifficulty: 'pro',
    hasStarted: false,
    depth: 0,
    velocity: 0,
    holeLateralCm: 0,
    ballLateralCm: 0,
    lateralVel: 0,
    peakSpeed: 0,
    timeLeft: 15,
    swipesLeft: 1,
    targetDepth: 50,
    streakCount: 0,
    streakThreshold: 90,
    heat: 0,
    jammed: false,
    jamTimer: 0,
    startTimestamp: 0,
    hitStopUntil: 0,
    flashAlpha: 0,
    flashColor: '#22d3ee',
    screenShake: 0,
    hapticAccum: 0,
    passedPersonalBest: false,
    passedChallengerLine: false,
    personalBestMark: 0,
    pcgSeed: 101,
    pcgFeatures: [],
    lastFeatureId: null,
    activeFeatureBanner: null,
    streakBanner: null,
    anticheatBanner: null,
    pointerActive: false,
    pointerStartX: 0,
    pointerStartY: 0,
    pointerX: 0,
    pointerY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastPointerTime: 0,
    recentSwipeVel: 0,
    trailPoints: [],
    particles: [],
    confetti: [],
    shockwaves: [],
    speedLines: [],
    lastCountdownSec: 4,
    nextMilestoneCm: 50,
    highestSpeedTier: 0,
    sprintCombo: 0,
    maxSprintCombo: 0,
    lastSprintFlickTime: 0,
    overshootNotified: false,
    lastTensionPulseTime: 0,
    pendingFinishAt: 0,
    holeSinkAt: 0,
    wasMoving: false,
    prevSwipesLeft: 1,
    cameraZoom: 1,
    biomeIndex: 0,
    odometerPulseUntil: 0,
  });

  // Initialize Anticheat Engine
  useEffect(() => {
    anticheatRef.current = new AnticheatEngine((violation) => {
      audio.playAnticheatAlarm();
      try {
        Haptics.impact({ style: ImpactStyle.Heavy });
      } catch {}
      const label =
        violation.type === 'MULTITOUCH_DETECTED'
          ? langRef.current === 'es'
            ? '¡Solo 1 dedo permitido!'
            : 'Single finger only!'
          : violation.type === 'DRAG_TIMEOUT'
            ? langRef.current === 'es'
              ? '¡Suelta el dedo! Sin arrastrar'
              : 'Lift finger! No slow dragging'
            : langRef.current === 'es'
              ? '¡No retrocedas sin soltar!'
              : 'No reversing without lifting!';
      stateRef.current.anticheatBanner = { text: label, until: performance.now() + 1400 };
    });
  }, []);

  // Cloud Sync on Sign-In
  const syncAfterSignIn = useCallback(async () => {
    const lvl = getLevelInfo(xp);
    await syncLocalScoresToCloud({
      records: {
        dive: loadLocalBest('dive'),
        time: loadLocalBest('time'),
        target: loadLocalBest('target'),
        streak: loadLocalBest('streak'),
        pcg: loadLocalBest('pcg'),
      },
      nickname,
      country,
      xp,
      level: lvl.level,
      equippedTitle,
    });

    const remote = await fetchMyProfile();
    if (remote) {
      if (remote.xp && remote.xp > xp) {
        setXp(remote.xp);
        localStorage.setItem('sc_xp', String(remote.xp));
      }
      if (remote.nickname && nickname === 'Player') {
        setNickname(remote.nickname);
        localStorage.setItem('sc_nickname', remote.nickname);
      }
      if (remote.country && country === 'GLOBAL') {
        setCountry(remote.country);
        localStorage.setItem('sc_country', remote.country);
      }
    }
  }, [xp, nickname, country, equippedTitle]);

  useEffect(() => {
    if (user) {
      syncAfterSignIn();
    }
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGoogleSignIn = useCallback(async () => {
    const signedIn = await signInWithGoogle();
    if (signedIn) {
      await syncAfterSignIn();
    }
  }, [signInWithGoogle, syncAfterSignIn]);

  const handleSaveProfile = useCallback(
    (newNick: string, newCountry: string) => {
      setNickname(newNick);
      setCountry(newCountry);
      localStorage.setItem('sc_nickname', newNick);
      localStorage.setItem('sc_country', newCountry);
      if (user) {
        const lvl = getLevelInfo(xp);
        updateRemoteProfile({
          nickname: newNick,
          country: newCountry,
          xp,
          level: lvl.level,
          equippedTitle,
          equippedTheme,
          equippedTrail,
        });
      }
    },
    [user, xp, equippedTitle, equippedTheme, equippedTrail]
  );

  const handleSelectTheme = useCallback(
    (id: string) => {
      setEquippedTheme(id);
      if (user) updateRemoteProfile({ equippedTheme: id });
    },
    [user]
  );

  const handleSelectTrail = useCallback(
    (id: string) => {
      setEquippedTrail(id);
      if (user) updateRemoteProfile({ equippedTrail: id });
    },
    [user]
  );

  const handleSelectTitle = useCallback(
    (title: string) => {
      setEquippedTitle(title);
      localStorage.setItem('sc_title', title);
      if (user) updateRemoteProfile({ equippedTitle: title });
    },
    [user]
  );

  /* ------------------------------------------------------------------------ */
  /* PARTICLE, CONFETTI & SHOCKWAVE SPAWNERS                                  */
  /* ------------------------------------------------------------------------ */

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number = 22) => {
    const st = stateRef.current;
    // Refined fewer-but-brighter commercial particles for crisp additive glow & 60fps mobile budget
    const refinedCount = Math.max(7, Math.round(count * 0.7));
    for (let i = 0; i < refinedCount; i++) {
      const ang = (i / refinedCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = 2.4 + Math.random() * 8.6;
      st.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.6,
        life: 1,
        maxLife: 0.42 + Math.random() * 0.38,
        size: 1.8 + Math.random() * 3.0,
        color,
      });
    }
  }, []);

  const spawnShockwave = useCallback(
    (x: number, y: number, color: string = '#22d3ee', maxRadius: number = 240, lineWidth: number = 3) => {
      stateRef.current.shockwaves.push({
        x,
        y,
        radius: 14,
        maxRadius,
        alpha: 0.9,
        color,
        lineWidth,
      });
    },
    []
  );

  const spawnConfetti = useCallback(() => {
    const colors = ['#22d3ee', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#38bdf8'];
    const W = window.innerWidth;
    const H = window.innerHeight;
    stateRef.current.confetti = Array.from({ length: 70 }, () => ({
      x: W * 0.5 + (Math.random() - 0.5) * W * 0.6,
      y: H * 0.35 + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.3,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
    }));
  }, []);

  /* ------------------------------------------------------------------------ */
  /* LAUNCH & RESET MATCH                                                     */
  /* ------------------------------------------------------------------------ */

  const startMatch = useCallback(
    (opts: {
      mode: CompetitiveMode;
      isDaily?: boolean;
      golfMode?: boolean;
      targetDepth?: number;
      holeLateralCm?: number;
      isVersusAi?: boolean;
      aiDifficulty?: GhostDifficulty;
      pcgSeed?: number;
      keepParty?: boolean;
      challenge?: IncomingChallenge | null;
    }) => {
      audio.init();
      anticheatRef.current?.reset();

      if (!opts.keepParty) {
        partyRef.current.active = false;
      }

      const mode = opts.mode;
      const isDaily = Boolean(opts.isDaily);
      const targetDepth =
        opts.targetDepth ??
        (isDaily
          ? dailyInfo.targetDepth
          : mode === 'streak'
            ? 35
            : Math.floor(30 + Math.random() * 85));

      const pcgSeed = opts.pcgSeed ?? Math.floor(1000 + Math.random() * 900000);
      const pcgFeatures =
        mode === 'pcg' ? pcgRef.current.generateCorridor(950, pcgSeed) : [];

      // Golf aiming: the hole may sit off the centre line in the golf
      // target modes (Objetivo and the daily). Deep-link challenges were
      // created under the classic straight-ahead rules, so they keep a
      // centred hole.
      const isGolfTarget = Boolean(opts.golfMode) && (mode === 'target' || isDaily);
      const holeLateralCm = !isGolfTarget
        ? 0
        : opts.challenge
          ? 0
          : (opts.holeLateralCm ??
            (isDaily
              ? dailyInfo.holeLateralCm
              : computeHoleLateralCm(targetDepth, Math.random() * 2 - 1)));

      const isVersusAi = Boolean(opts.isVersusAi);
      const aiDiff = opts.aiDifficulty || 'pro';
      if (isVersusAi) {
        ghostRef.current.init(
          mode === 'streak' ? 'target' : mode,
          targetDepth,
          aiDiff,
          isGolfTarget ? holeLateralCm : undefined
        );
      }

      if (opts.challenge !== undefined) {
        setActiveChallenge(opts.challenge);
        activeChallengeRef.current = opts.challenge;
      }

      const st = stateRef.current;
      st.mode = mode;
      st.isPlaying = true;
      st.isPaused = false;
      st.isDaily = isDaily;
      st.golfMode = Boolean(opts.golfMode);
      st.isVersusAi = isVersusAi;
      st.aiDifficulty = aiDiff;
      st.hasStarted = false;
      st.depth = 0;
      st.velocity = 0;
      st.holeLateralCm = holeLateralCm;
      st.ballLateralCm = 0;
      st.lateralVel = 0;
      st.peakSpeed = 0;
      st.timeLeft = 15;
      st.swipesLeft =
        mode === 'dive'
          ? 1
          : mode === 'time'
            ? 999
            : 3; // target, daily, streak, pcg -> 3 flicks
      st.targetDepth = targetDepth;
      st.streakCount = 0;
      st.streakThreshold = 90;
      st.heat = 0;
      st.jammed = false;
      st.jamTimer = 0;
      st.startTimestamp = performance.now();
      st.hitStopUntil = 0;
      st.flashAlpha = 0;
      st.screenShake = 0;
      st.hapticAccum = 0;
      st.passedPersonalBest = false;
      st.passedChallengerLine = false;
      st.personalBestMark = loadLocalBest(mode);
      st.pcgSeed = pcgSeed;
      st.pcgFeatures = pcgFeatures;
      st.lastFeatureId = null;
      st.activeFeatureBanner = null;
      st.streakBanner = null;
      st.anticheatBanner = null;
      st.pointerActive = false;
      st.trailPoints = [];
      st.particles = [];
      st.confetti = [];
      st.shockwaves = [];
      st.lastCountdownSec = 4;
      st.nextMilestoneCm = 50;
      st.highestSpeedTier = 0;
      st.sprintCombo = 0;
      st.maxSprintCombo = 0;
      st.lastSprintFlickTime = 0;
      st.overshootNotified = false;
      st.lastTensionPulseTime = 0;
      st.pendingFinishAt = 0;
      st.holeSinkAt = 0;
      st.wasMoving = false;
      st.prevSwipesLeft = st.swipesLeft;
      st.cameraZoom = 1;
      st.biomeIndex = 0;
      st.odometerPulseUntil = 0;

      setIsPaused(false);
      setRunSummary(null);
      setLastSubmission(null);
      setShowShareModal(false);
      setScreen('playing');

      const pr = partyRef.current;
      setHud({
        mode,
        isDaily,
        golfMode: st.golfMode,
        depth: 0,
        speedCmS: 0,
        velocityRaw: 0,
        timeLeft: 15,
        swipesLeft: st.swipesLeft,
        targetDepth,
        holeLateralCm: st.holeLateralCm,
        streakCount: 0,
        streakThreshold: 90,
        heat: 0,
        jammed: false,
        hasStarted: false,
        isVersusAi,
        aiDepth: 0,
        aiDifficulty: aiDiff,
        partyPlayerName: pr.active ? pr.playerNames[pr.currentPlayerIdx] || '' : '',
        partyRoundLabel: pr.active ? `R${pr.currentRound}/${pr.totalRounds}` : '',
        anticheatWarning: '',
      });
    },
    [dailyInfo.targetDepth]
  );

  /* ------------------------------------------------------------------------ */
  /* FINISH RUN & PUBLISH TO CLOUD SQL GLOBAL LEADERBOARD                     */
  /* ------------------------------------------------------------------------ */

  const finishRun = useCallback(() => {
    const st = stateRef.current;
    if (!st.isPlaying) return;
    st.isPlaying = false;
    st.velocity = 0;
    st.pointerActive = false;

    const rd = parseFloat(st.depth.toFixed(1));
    const rt = parseFloat(st.targetDepth.toFixed(1));
    const targetDiff = parseFloat((rd - rt).toFixed(1));
    const targetAcc =
      st.targetDepth > 0
        ? st.golfMode && (st.mode === 'target' || st.isDaily)
          ? targetAccuracy2D(st.depth, st.targetDepth, st.ballLateralCm, st.holeLateralCm)
          : Math.abs(targetDiff) <= TARGET_PERFECT_TOLERANCE_CM
            ? 100
            : targetDiff > TARGET_PERFECT_TOLERANCE_CM
              ? 0
              : parseFloat(((st.depth / st.targetDepth) * 100).toFixed(1))
        : 0;

    // 1. PARTY MODE 2.0 TURN COMPLETION
    if (partyRef.current.active) {
      const pr = partyRef.current;
      const pNum = pr.currentPlayerIdx + 1;
      const pName = pr.playerNames[pr.currentPlayerIdx] || `Player ${pNum}`;
      const scoreMetric = pr.mode === 'target' ? targetAcc : rd;

      if (pr.mode === 'target' && targetAcc >= TARGET_HIT_THRESHOLD) {
        audio.playSuccess();
        spawnConfetti();
      } else {
        audio.playGameOver();
      }

      pr.scores.push({
        player: pNum,
        name: pName,
        depth: rd,
        acc: scoreMetric,
        ballLateralCm: parseFloat(st.ballLateralCm.toFixed(1)),
      });

      if (pr.currentPlayerIdx + 1 < pr.numPlayers) {
        pr.currentPlayerIdx += 1;
        setPartyHandoffInfo({
          playerName: pr.playerNames[pr.currentPlayerIdx],
          playerNum: pr.currentPlayerIdx + 1,
          numPlayers: pr.numPlayers,
          round: pr.currentRound,
          totalRounds: pr.totalRounds,
          targetDepth: pr.mode === 'target' ? pr.targetDepth : undefined,
        });
        setScreen('party_handoff');
      } else {
        // Award tournament points for this round
        const sorted = [...pr.scores].sort((a, b) => b.acc - a.acc);
        sorted.forEach((entry, idx) => {
          let rankIdx = idx;
          while (rankIdx > 0 && sorted[rankIdx - 1].acc === entry.acc) {
            rankIdx--;
          }
          const ptsEarned = Math.max(1, pr.numPlayers - rankIdx);
          pr.cumulativePoints[entry.player] = (pr.cumulativePoints[entry.player] || 0) + ptsEarned;
        });

        setPartySnapshot({
          playedMode: pr.mode,
          targetGolfMode: pr.golfMode,
          targetDepth: pr.targetDepth,
          currentRound: pr.currentRound,
          totalRounds: pr.totalRounds,
          ageRange: pr.ageRange,
          scores: [...pr.scores],
          cumulativePoints: { ...pr.cumulativePoints },
          playerNames: [...pr.playerNames],
          numPlayers: pr.numPlayers,
        });
        setScreen('party_results');
      }
      return;
    }

    // 2. SOLO / DAILY / VERSUS AI / CHALLENGE COMPLETION
    const score =
      st.mode === 'target' || st.isDaily
        ? targetAcc
        : st.mode === 'streak'
          ? st.streakCount
          : rd;

    const isNewRecord = saveLocalScoreEntry(st.mode, score, nickname);
    if (isNewRecord) {
      setRecords((prev) => ({ ...prev, [st.mode]: Math.max(prev[st.mode], score) }));
    }

    let nextDailyAttempts = dailyAttempts;
    if (st.isDaily) {
      nextDailyAttempts = dailyAttempts + 1;
      setDailyAttempts(nextDailyAttempts);
      localStorage.setItem(`sc_daily_attempts_${todayKey}`, String(nextDailyAttempts));
      setDailyStreakDays(computeDailyStreakDays());
      if (score > dailyBestAcc) {
        setDailyBestAcc(score);
        localStorage.setItem(`sc_daily_best_${todayKey}`, score.toFixed(1));
      }
    }

    // Versus Ghost AI outcome
    let versusAiResult: RunSummaryData['versusAiResult'] = null;
    let beatAiProOrLegend = false;
    if (st.isVersusAi) {
      const g = ghostRef.current.getState();
      const aiScore = st.mode === 'target' ? g.accuracy : g.depth;
      const playerWon = score > aiScore;
      const tie = Math.abs(score - aiScore) < 0.05;
      versusAiResult = {
        difficulty: st.aiDifficulty,
        aiScore,
        playerWon,
        tie,
      };
      if (playerWon && (st.aiDifficulty === 'pro' || st.aiDifficulty === 'legend')) {
        beatAiProOrLegend = true;
      }
    }

    // Deep-Link Challenge outcome
    let challengeResult: RunSummaryData['challengeResult'] = null;
    if (activeChallengeRef.current && activeChallengeRef.current.mode === st.mode) {
      challengeResult = {
        challenge: activeChallengeRef.current,
        playerWon: score > activeChallengeRef.current.score,
      };
    }

    // Achievements & Daily Missions
    const achRes = evaluateRunAchievements({
      mode: st.mode,
      depth: rd,
      accuracy: targetAcc,
      streakCount: st.streakCount,
      beatAiProOrLegend,
    });
    if (achRes.newlyUnlocked.length > 0) {
      setUnlockedAchievements(loadUnlockedAchievements());
    }

    const missionRes = updateDailyMissions(todayKey, {
      mode: st.mode,
      depth: rd,
      accuracy: targetAcc,
      streakCount: st.streakCount,
      peakSpeed: st.peakSpeed,
    });
    setDailyMissions(missionRes.missions);

    // XP Calculation
    const baseXp = Math.max(
      15,
      Math.min(
        180,
        st.mode === 'streak'
          ? 25 + st.streakCount * 35
          : st.mode === 'target' || st.isDaily
            ? Math.round(20 + targetAcc * 0.9)
            : Math.round(15 + rd * 0.35)
      )
    );
    const xpEarned = baseXp + achRes.bonusXp + missionRes.bonusXp + (isNewRecord ? 35 : 0);
    const nextXp = xp + xpEarned;
    setXp(nextXp);
    localStorage.setItem('sc_xp', String(nextXp));

    // Audio & Confetti Celebration
    if (
      isNewRecord ||
      achRes.newlyUnlocked.length > 0 ||
      missionRes.newlyCompleted.length > 0 ||
      ((st.mode === 'target' || st.isDaily) && targetAcc >= TARGET_HIT_THRESHOLD) ||
      versusAiResult?.playerWon ||
      challengeResult?.playerWon
    ) {
      audio.playSuccess();
      spawnConfetti();
      if (missionRes.newlyCompleted.length > 0) {
        setTimeout(() => audio.playMissionComplete(), 220);
      }
    } else {
      audio.playGameOver();
    }

    const durationMs = Math.max(250, Math.round(performance.now() - st.startTimestamp));
    const biometricTrust = anticheatRef.current?.getStatus().biometricTrustScore ?? 100;

    lastRunPayloadRef.current = {
      mode: st.mode,
      score,
      peakSpeed: st.peakSpeed,
      durationMs,
      biometricTrust,
      isDaily: st.isDaily,
      dailyAttempts: nextDailyAttempts,
    };

    setRunSummary({
      mode: st.mode,
      isDaily: st.isDaily,
      dailyDayNumber: st.isDaily ? dailyInfo.dayNumber : undefined,
      score,
      depth: rd,
      targetDepth: rt,
      peakSpeed: st.peakSpeed,
      streakCount: st.streakCount,
      isNewRecord,
      xpEarned,
      newlyUnlockedAchievements: achRes.newlyUnlocked,
      newlyCompletedMissions: missionRes.newlyCompleted,
      versusAiResult,
      challengeResult,
      pcgSeed: st.mode === 'pcg' ? st.pcgSeed : undefined,
      previousBest: st.personalBestMark,
      maxCombo: st.maxSprintCombo,
    });
    setScreen('gameover');

    // Auto-submit verified score to Cloud SQL Global Leaderboard when signed in
    if (user && score > 0) {
      setSubmittingScore(true);
      const lvl = getLevelInfo(nextXp);
      submitGlobalScore({
        mode: st.mode,
        score,
        peakSpeed: st.peakSpeed,
        durationMs,
        biometricTrust,
        isDaily: st.isDaily,
        dailyDate: st.isDaily ? todayKey : undefined,
        dailyAttempts: st.isDaily ? nextDailyAttempts : undefined,
        nickname,
        country,
        xp: nextXp,
        level: lvl.level,
        equippedTitle,
      })
        .then((res) => {
          setLastSubmission(res);
        })
        .finally(() => setSubmittingScore(false));
    }
  }, [
    nickname,
    dailyAttempts,
    dailyBestAcc,
    todayKey,
    xp,
    dailyInfo.dayNumber,
    user,
    country,
    equippedTitle,
    spawnConfetti,
  ]);

  const handleSignInAndPublish = useCallback(async () => {
    const signedIn = await signInWithGoogle();
    if (!signedIn) return;
    await syncAfterSignIn();
    const pending = lastRunPayloadRef.current;
    if (pending && pending.score > 0) {
      setSubmittingScore(true);
      const lvl = getLevelInfo(xp);
      submitGlobalScore({
        mode: pending.mode,
        score: pending.score,
        peakSpeed: pending.peakSpeed,
        durationMs: pending.durationMs,
        biometricTrust: pending.biometricTrust,
        isDaily: pending.isDaily,
        dailyDate: pending.isDaily ? todayKey : undefined,
        dailyAttempts: pending.isDaily ? pending.dailyAttempts : undefined,
        nickname,
        country,
        xp,
        level: lvl.level,
        equippedTitle,
      })
        .then((res) => setLastSubmission(res))
        .finally(() => setSubmittingScore(false));
    }
  }, [signInWithGoogle, syncAfterSignIn, xp, todayKey, nickname, country, equippedTitle]);

  /* ------------------------------------------------------------------------ */
  /* POINTER & WHEEL HANDLERS ON CANVAS (EXACT CALIBRATED ORIGINAL FEEL)      */
  /* ------------------------------------------------------------------------ */

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.isPlaying || st.isPaused || st.jammed) return;
    if (st.mode !== 'time' && st.swipesLeft <= 0) return;
    audio.init();
    const ok = anticheatRef.current?.handlePointerDown(e.pointerId, e.clientX, e.clientY);
    if (!ok) return;

    st.pointerActive = true;
    st.pointerStartX = e.clientX;
    st.pointerStartY = e.clientY;
    st.pointerX = e.clientX;
    st.pointerY = e.clientY;
    st.lastPointerX = e.clientX;
    st.lastPointerY = e.clientY;
    st.lastPointerTime = performance.now();
    st.recentSwipeVel = 0;
    st.trailPoints = [{ x: e.clientX, y: e.clientY, alpha: 1 }];
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.isPlaying || st.isPaused || !st.pointerActive) return;

    const now = performance.now();
    const check = anticheatRef.current?.handlePointerMove(e.pointerId, e.clientX, e.clientY, now);
    if (!check) return;

    if (!check.valid) {
      if (check.forceRelease) {
        st.pointerActive = false;
        st.velocity *= check.dampedVelocityFactor;
        if (st.mode !== 'time' && st.hasStarted) {
          st.swipesLeft = Math.max(0, st.swipesLeft - 1);
        }
        anticheatRef.current?.handlePointerUp(e.pointerId);
      }
      return;
    }

    const dt = Math.max(now - st.lastPointerTime, 1);
    const dy = e.clientY - st.lastPointerY; // negative when scrolling/flicking upward
    const dx = e.clientX - st.lastPointerX;
    if (dy < 0) {
      const instantVel = (-dy / dt) * 2;
      // Golf aiming: in the golf target modes the flick's horizontal
      // component steers the ball with the same smoothing as the power,
      // so a diagonal flick launches the ball diagonally.
      if (st.golfMode && (st.mode === 'target' || st.isDaily)) {
        const instantVelX = (dx / dt) * 2;
        st.lateralVel = st.lateralVel * 0.7 + instantVelX * 0.3;
      }
      if (-dy > 2) {
        if (!st.hasStarted) {
          st.hasStarted = true;
          st.startTimestamp = now;
        }
      }
      if (st.mode === 'time') {
        // 15s Sprint Flywheel Momentum: rapid chained swipes stack velocity instead of resetting down
        const strokeImpulse = (-dy) * 0.085;
        const targetFlywheelVel = Math.max(st.velocity + strokeImpulse, instantVel * 1.45);
        st.velocity = Math.min(
          120,
          Math.max(st.velocity, st.velocity * 0.72 + targetFlywheelVel * 0.28)
        );
      } else {
        // Exact calibrated original formula for One Shot / Target / Daily / Streak / PCG
        st.velocity = st.velocity * 0.7 + instantVel * 0.3;
      }
    }

    st.pointerX = e.clientX;
    st.pointerY = e.clientY;
    st.lastPointerX = e.clientX;
    st.lastPointerY = e.clientY;
    st.lastPointerTime = now;
    st.trailPoints.push({ x: e.clientX, y: e.clientY, alpha: 1 });
    if (st.trailPoints.length > 22) st.trailPoints.shift();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    const maxUpwardTravel = anticheatRef.current?.getMaxUpwardTravel() || 0;
    anticheatRef.current?.handlePointerUp(e.pointerId);

    if (!st.pointerActive) return;
    st.pointerActive = false;

    // Ignore accidental micro-taps without burning a swipe
    if (!(maxUpwardTravel >= 10 || st.velocity >= 1)) return;

    if (!st.hasStarted) {
      st.hasStarted = true;
      st.startTimestamp = performance.now();
    }

    // Cap the launch angle in golf: at most ~39° off the centre line, so
    // a sideways drag can never become a purely horizontal launch.
    if (st.golfMode && (st.mode === 'target' || st.isDaily)) {
      const maxLat = Math.abs(st.velocity) * 0.8;
      st.lateralVel = Math.max(-maxLat, Math.min(maxLat, st.lateralVel));
    }

    if (Math.abs(st.velocity) > 5) {
      audio.playSwipe(st.velocity);
      try {
        Haptics.impact({ style: st.velocity > 22 ? ImpactStyle.Medium : ImpactStyle.Light });
      } catch {}
      const trail = trailRef.current;
      const sparkCol = trail.rainbow
        ? `hsl(${(performance.now() * 0.25) % 360}, 95%, 65%)`
        : `rgb(${trail.sparkRgb})`;
      spawnBurst(
        e.clientX,
        e.clientY,
        sparkCol,
        Math.min(30, Math.round(7 + st.velocity * 0.45))
      );
      if (st.velocity > 15) {
        spawnShockwave(window.innerWidth / 2, window.innerHeight * 0.44, sparkCol, 230, 2.8);
      }
    }

    if (st.mode === 'time') {
      const flickNow = performance.now();
      if (flickNow - st.lastSprintFlickTime <= 620) {
        st.sprintCombo += 1;
      } else {
        st.sprintCombo = 1;
      }
      st.lastSprintFlickTime = flickNow;
      if (st.sprintCombo > st.maxSprintCombo) {
        st.maxSprintCombo = st.sprintCombo;
      }
      if (st.sprintCombo >= 5 && st.sprintCombo % 5 === 0) {
        st.velocity = Math.min(120, st.velocity + 7.5);
        st.screenShake = Math.max(st.screenShake, 4.5);
        st.flashAlpha = Math.max(st.flashAlpha, 0.18);
        st.flashColor = '#e879f9';
        audio.playComboSurge(st.sprintCombo);
        spawnShockwave(window.innerWidth / 2, window.innerHeight * 0.44, '#e879f9', 300, 4.2);
        spawnBurst(window.innerWidth / 2, window.innerHeight * 0.44, '#f0abfc', 24);
        st.activeFeatureBanner = {
          text:
            langRef.current === 'es'
              ? `⚡ IMPULSO COMBO ×${st.sprintCombo}`
              : `⚡ FLOW SURGE ×${st.sprintCombo}`,
          color: '#f0abfc',
          until: flickNow + 950,
        };
      }
    } else {
      st.swipesLeft = Math.max(0, st.swipesLeft - 1);
    }
  };

  // Desktop Mouse Wheel / Trackpad gentle flick support (matched to touch scale)
  const wheelCooldownRef = useRef(0);
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      const st = stateRef.current;
      if (!st.isPlaying || st.isPaused || st.jammed) return;
      if (st.mode !== 'time' && st.swipesLeft <= 0) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelCooldownRef.current < (st.mode === 'time' ? 95 : 160)) return;
      const mag = Math.abs(e.deltaY);
      if (mag < 12) return;
      wheelCooldownRef.current = now;
      audio.init();
      if (!st.hasStarted) {
        st.hasStarted = true;
        st.startTimestamp = now;
      }
      const wheelVel = Math.min(28, mag * 0.036);
      if (st.mode === 'time') {
        st.velocity = Math.min(115, st.velocity * 0.88 + wheelVel * 0.72);
      } else {
        st.velocity = Math.min(48, st.velocity + wheelVel);
        st.swipesLeft = Math.max(0, st.swipesLeft - 1);
      }
      if (st.velocity > 5) {
        audio.playSwipe(st.velocity);
      }
    },
    []
  );

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  /* ------------------------------------------------------------------------ */
  /* MAIN DT-NORMALIZED 60Hz–240Hz ANIMATION & AAA NEXT-GEN RENDER LOOP       */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastFrameTime = performance.now();
    let lastHudSync = 0;

    // Pre-generate Offscreen Procedural Micro-Textures (3K Carbon Weave & Organic Turf Grain)
    const createCarbonPattern = (): CanvasPattern | null => {
      const off = document.createElement('canvas');
      off.width = 16;
      off.height = 16;
      const octx = off.getContext('2d');
      if (!octx) return null;
      octx.fillStyle = 'rgba(7, 11, 20, 0.35)';
      octx.fillRect(0, 0, 16, 16);
      // Diagonal 3K carbon fiber twill facets
      octx.fillStyle = 'rgba(255, 255, 255, 0.028)';
      octx.fillRect(0, 0, 8, 4);
      octx.fillRect(4, 4, 8, 4);
      octx.fillRect(8, 8, 8, 4);
      octx.fillRect(12, 12, 4, 4);
      octx.fillRect(0, 12, 4, 4);
      octx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      octx.fillRect(8, 0, 8, 4);
      octx.fillRect(12, 4, 4, 4);
      octx.fillRect(0, 4, 4, 4);
      octx.fillRect(0, 8, 8, 4);
      octx.fillRect(4, 12, 8, 4);
      return ctx.createPattern(off, 'repeat');
    };

    const createTurfPattern = (): CanvasPattern | null => {
      const off = document.createElement('canvas');
      off.width = 128;
      off.height = 128;
      const octx = off.getContext('2d');
      if (!octx) return null;
      octx.clearRect(0, 0, 128, 128);
      // Velvety organic bentgrass micro-grain, directional blades & subtle sunlit dew specks
      for (let i = 0; i < 520; i++) {
        const gx = (Math.sin(i * 78.233) * 0.5 + 0.5) * 128;
        const gy = (Math.cos(i * 45.164) * 0.5 + 0.5) * 128;
        const mod = i % 5;
        if (mod === 0) {
          octx.strokeStyle = 'rgba(134, 239, 172, 0.068)';
        } else if (mod === 1 || mod === 2) {
          octx.strokeStyle = 'rgba(2, 20, 10, 0.145)';
        } else {
          octx.strokeStyle = 'rgba(16, 185, 129, 0.045)';
        }
        octx.lineWidth = mod === 0 ? 0.9 : 1.05;
        octx.beginPath();
        octx.moveTo(gx, gy);
        octx.lineTo(gx + ((i % 3) - 1) * 1.35, gy - (2.4 + (i % 3) * 0.7));
        octx.stroke();
      }
      // Subtle sunlit morning dew glints
      octx.fillStyle = 'rgba(236, 253, 245, 0.08)';
      for (let i = 0; i < 34; i++) {
        const dx = (Math.sin(i * 113.7) * 0.5 + 0.5) * 128;
        const dy = (Math.cos(i * 67.9) * 0.5 + 0.5) * 128;
        octx.fillRect(dx, dy, 1.1, 1.1);
      }
      return ctx.createPattern(off, 'repeat');
    };

    const carbonPattern = createCarbonPattern();
    const turfPattern = createTurfPattern();

    // Cached Offscreen 64x64 Radial Glow Sprites (replaces expensive per-frame gradients & shadowBlur)
    const glowSpriteCache = new Map<string, HTMLCanvasElement>();
    const getGlowSprite = (colorKey: string): HTMLCanvasElement => {
      const cached = glowSpriteCache.get(colorKey);
      if (cached) return cached;
      if (glowSpriteCache.size >= 24) {
        const firstKey = glowSpriteCache.keys().next().value;
        if (firstKey !== undefined) glowSpriteCache.delete(firstKey);
      }
      const off = document.createElement('canvas');
      off.width = 64;
      off.height = 64;
      const octx = off.getContext('2d');
      if (octx) {
        const isRgbTriplet = colorKey.includes(',') && !colorKey.startsWith('#') && !colorKey.startsWith('rgb');
        const g = octx.createRadialGradient(32, 32, 0, 32, 32, 32);
        if (isRgbTriplet) {
          g.addColorStop(0, `rgba(${colorKey}, 0.92)`);
          g.addColorStop(0.28, `rgba(${colorKey}, 0.42)`);
          g.addColorStop(0.62, `rgba(${colorKey}, 0.11)`);
          g.addColorStop(1, `rgba(${colorKey}, 0)`);
        } else {
          g.addColorStop(0, colorKey);
          g.addColorStop(0.32, colorKey);
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        octx.fillStyle = g;
        octx.fillRect(0, 0, 64, 64);
      }
      glowSpriteCache.set(colorKey, off);
      return off;
    };

    // Deep-Layer Parallax Horizon Monoliths / Atmospheric Light Columns
    const parallaxPillars = Array.from({ length: 10 }, (_, i) => ({
      side: i % 2 === 0 ? -1 : 1,
      offsetFrac: 0.12 + ((i * 19) % 36) / 100,
      yOffset: i * 145,
      w: 18 + (i % 4) * 14,
      h: 95 + (i % 3) * 65,
      parallax: 0.08 + (i % 3) * 0.04,
      alpha: 0.032 + (i % 3) * 0.016,
    }));

    // Parallax Atmospheric Bokeh Orbs (fewer, larger, deeper-layered via cached drawImage sprites)
    const bokehOrbs = Array.from({ length: 18 }, (_, i) => ({
      xFrac: (Math.sin(i * 19.13) * 0.5 + 0.5),
      yOffset: i * 94,
      radius: 26 + (i % 5) * 20,
      parallax: 0.14 + (i % 5) * 0.12,
      alpha: 0.06 + (i % 4) * 0.028,
      hueShift: i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2,
    }));

    // Storm Biome High-Speed Rain Streaks (100–250 cm)
    const rainStreaks = Array.from({ length: 48 }, (_, i) => ({
      xFrac: (Math.sin(i * 41.7) * 0.5 + 0.5),
      yOffset: i * 29,
      speed: 1.1 + (i % 5) * 0.28,
      len: 18 + (i % 4) * 10,
      alpha: 0.14 + (i % 3) * 0.08,
    }));

    // Orbital Reentry Rising Plasma Embers (250–400 cm)
    const orbitalEmbers = Array.from({ length: 34 }, (_, i) => ({
      xFrac: (Math.cos(i * 27.3) * 0.5 + 0.5),
      yOffset: i * 37,
      size: 1.6 + (i % 4) * 0.9,
      speed: 0.8 + (i % 5) * 0.25,
      drift: ((i % 5) - 2) * 0.6,
    }));

    // Hyperspace Warp Starfield Vectors (400+ cm)
    const warpStars = Array.from({ length: 64 }, (_, i) => ({
      angle: (i / 64) * Math.PI * 2 + (i % 7) * 0.09,
      phase: (i * 0.173) % 1,
      speed: 0.55 + (i % 5) * 0.22,
      hue: i % 3 === 0 ? '34, 211, 238' : i % 3 === 1 ? '192, 132, 252' : '255, 255, 255',
    }));

    // Golf Golden-Hour Sun Pollen Motes
    const golfPollen = Array.from({ length: 26 }, (_, i) => ({
      xFrac: (Math.sin(i * 33.1) * 0.5 + 0.5),
      yFrac: (Math.cos(i * 19.7) * 0.5 + 0.5),
      radius: 1.1 + (i % 3) * 0.7,
      phase: i * 1.3,
      speed: 0.0005 + (i % 4) * 0.00025,
    }));

    // Seed ambient speed lines
    const initSpeedLines = (w: number, h: number) => {
      stateRef.current.speedLines = Array.from({ length: 36 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 36 + Math.random() * 110,
        speedMul: 0.75 + Math.random() * 1.2,
        alpha: 0.16 + Math.random() * 0.32,
      }));
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (stateRef.current.speedLines.length === 0) {
        initSpeedLines(window.innerWidth, window.innerHeight);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      const frameScale = dtSec * 60;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const st = stateRef.current;
      const theme = themeRef.current;
      const trail = trailRef.current;

      // 1. PHYSICS UPDATE (dt-normalized, fair on 60Hz, 90Hz, 120Hz, 240Hz)
      if (st.isPlaying && !st.isPaused) {
        // Delayed cinematic celebration beat before opening Game Over card
        if (st.pendingFinishAt > 0) {
          if (now >= st.pendingFinishAt) {
            st.pendingFinishAt = 0;
            finishRun();
          }
        } else {
          const inHitStop = now < st.hitStopUntil;

          if (!inHitStop) {
            // Sprint timer & combo decay
            if (st.mode === 'time' && st.hasStarted) {
              st.timeLeft = Math.max(0, st.timeLeft - dtSec);
              const secCeil = Math.ceil(st.timeLeft);
              if (secCeil <= 3 && secCeil > 0 && secCeil < st.lastCountdownSec) {
                st.lastCountdownSec = secCeil;
                audio.playTick();
              }
              if (st.sprintCombo > 0 && now - st.lastSprintFlickTime > 720) {
                st.sprintCombo = 0;
              }
              if (st.timeLeft <= 0) {
                finishRun();
              }
            }

            // Active PCG terrain modifier
            let pcgFactor = 1.0;
            if (st.mode === 'pcg' && st.velocity > 0.05) {
              const feat = pcgRef.current.getActiveFeature(st.depth, st.pcgFeatures);
              if (feat) {
                pcgFactor = feat.frictionFactor;
                if (feat.id !== st.lastFeatureId) {
                  st.lastFeatureId = feat.id;
                  if (feat.type === 'BOOST_PAD') {
                    st.velocity = Math.min(68, st.velocity + 6.0);
                    audio.playBoostPad();
                    spawnBurst(W / 2, H * 0.44, '#22d3ee', 26);
                    spawnShockwave(W / 2, H * 0.44, '#22d3ee', 270, 3.8);
                    st.activeFeatureBanner = {
                      text: 'TURBO BOOST +35%',
                      color: '#22d3ee',
                      until: now + 950,
                    };
                  } else if (feat.type === 'GRAVEL_PATCH') {
                    audio.playGravelDrag();
                    st.screenShake = Math.max(st.screenShake, 3.5);
                    st.activeFeatureBanner = {
                      text: langRef.current === 'es' ? 'ZONA DE GRAVA' : 'GRAVEL DRAG',
                      color: '#f59e0b',
                      until: now + 950,
                    };
                  } else if (feat.type === 'PRECISION_GATE') {
                    st.velocity = Math.min(68, st.velocity + 2.5);
                    audio.playFlowChime();
                    spawnShockwave(W / 2, H * 0.44, '#34d399', 200, 2.8);
                    st.activeFeatureBanner = {
                      text: langRef.current === 'es' ? 'PUERTA VELOZ' : 'SPEED GATE',
                      color: '#34d399',
                      until: now + 900,
                    };
                  }
                }
              }
            }

            // Coasting friction (only when finger is lifted — dt-normalized)
            if (!st.pointerActive) {
              const speedMag = Math.abs(st.velocity);
              if (st.mode === 'time') {
                // Low-drag ceramic flywheel coasting in 15s Sprint so rapid swipes retain high top speed
                const sprintLowDamp = speedMag < 5 ? (1 - speedMag / 5) * 0.01 : 0;
                const sprintFriction = Math.max(0.92, 0.991 - sprintLowDamp);
                st.velocity *= Math.pow(sprintFriction, frameScale);
              } else {
                // Exact calibrated precision coasting for One Shot / Target / Daily / Streak / PCG
                const depthDrag = Math.min(0.02, st.depth * 0.00005);
                const lowSpeedDampening = speedMag < 8 ? (1 - speedMag / 8) * 0.014 : 0;
                const baseFriction = Math.max(0.85, 0.985 - depthDrag - lowSpeedDampening);
                const baseLoss = 1 - baseFriction;
                const effectiveFriction = Math.max(0.82, Math.min(0.994, 1 - baseLoss * pcgFactor));
                st.velocity *= Math.pow(effectiveFriction, frameScale);
                // Golf aiming: the lateral velocity coasts with the exact
                // same friction, so the ball keeps its launch direction
                // until it stops.
                if (st.golfMode && (st.mode === 'target' || st.isDaily) && st.lateralVel !== 0) {
                  st.lateralVel *= Math.pow(effectiveFriction, frameScale);
                  if (Math.abs(st.lateralVel) < 0.05) st.lateralVel = 0;
                }
              }
              if (Math.abs(st.velocity) < 0.05) st.velocity = 0;
              if (st.velocity === 0) st.lateralVel = 0;
            }

            // Thermal overheating disabled — unrestricted high-speed flywheel in Sprint 15s
            st.heat = 0;
            st.jammed = false;

            // Displacement, micro-haptic ticks & live crossing celebrations
            if (
              st.golfMode &&
              (st.mode === 'target' || st.isDaily) &&
              st.lateralVel !== 0
            ) {
              st.ballLateralCm = Math.max(
                -BALL_LATERAL_LIMIT_CM,
                Math.min(
                  BALL_LATERAL_LIMIT_CM,
                  st.ballLateralCm + st.lateralVel * 0.05 * frameScale
                )
              );
            }
            if (st.velocity > 0) {
              const deltaCm = st.velocity * 0.05 * frameScale;
              st.depth += deltaCm;
              st.hapticAccum += deltaCm;
              if (st.hapticAccum >= 6) {
                st.hapticAccum = 0;
                try {
                  Haptics.impact({ style: ImpactStyle.Light });
                } catch {}
              }

              // Ambient high-speed rail sparks OR golf turf grass kickup
              if (st.golfMode && (st.mode === 'target' || st.isDaily)) {
                if (st.velocity > 8 && Math.random() < 0.35 * frameScale) {
                  const latPxPerCm =
                    (Math.min(460, W - 36) / 2 - 28) / BALL_LATERAL_LIMIT_CM;
                  st.particles.push({
                    x: W / 2 + st.ballLateralCm * latPxPerCm + (Math.random() - 0.5) * 16,
                    y: H * 0.44 + 12,
                    vx: (Math.random() - 0.5) * 2.2,
                    vy: 1.5 + st.velocity * 0.14,
                    life: 1,
                    maxLife: 0.25 + Math.random() * 0.2,
                    size: 1.6 + Math.random() * 1.8,
                    color: Math.random() < 0.5 ? '#34d399' : '#a7f3d0',
                  });
                }
              } else if (st.velocity > 16 && Math.random() < 0.45 * frameScale) {
                const trackWidth = Math.min(460, W - 36);
                const sideX =
                  Math.random() < 0.5
                    ? (W - trackWidth) / 2 + 4
                    : (W + trackWidth) / 2 - 4;
                st.particles.push({
                  x: sideX,
                  y: H * 0.44 + (Math.random() - 0.5) * 48,
                  vx: (Math.random() - 0.5) * 3.4,
                  vy: 3.5 + st.velocity * 0.22,
                  life: 1,
                  maxLife: 0.28 + Math.random() * 0.22,
                  size: 1.8 + Math.random() * 2.5,
                  color: st.velocity > 42 ? '#f43f5e' : st.velocity > 26 ? '#fbbf24' : '#22d3ee',
                });
              }

              const speedCmS = st.velocity * 3.0;
              if (speedCmS > st.peakSpeed) st.peakSpeed = speedCmS;

              // Sonic Boom Speed Tier Barriers (100 / 180 / 250 / 320 cm/s)
              const speedThresholds = [100, 180, 250, 320];
              if (
                st.highestSpeedTier < speedThresholds.length &&
                speedCmS >= speedThresholds[st.highestSpeedTier] &&
                !st.golfMode
              ) {
                const tier = st.highestSpeedTier + 1;
                st.highestSpeedTier = tier;
                const boomColors = ['#22d3ee', '#fbbf24', '#f43f5e', '#e879f9'];
                const boomLabelsEs = [
                  '⚡ MACH 1 · 100 CM/S',
                  '🔥 MACH 2 · 180 CM/S',
                  '💥 HIPERVELOCIDAD · 250+',
                  '👑 VELOCIDAD DIOS · 320+',
                ];
                const boomLabelsEn = [
                  '⚡ MACH 1 · 100 CM/S',
                  '🔥 MACH 2 · 180 CM/S',
                  '💥 HYPERDRIVE · 250+',
                  '👑 GODSPEED · 320+',
                ];
                const col = boomColors[tier - 1];
                audio.playSonicBoom(tier);
                st.screenShake = Math.max(st.screenShake, 2.8 + tier * 1.1);
                st.flashAlpha = Math.max(st.flashAlpha, 0.14);
                st.flashColor = col;
                spawnShockwave(W / 2, H * 0.44, col, 260 + tier * 40, 3.6);
                spawnBurst(W / 2, H * 0.44, col, 18 + tier * 6);
                st.activeFeatureBanner = {
                  text: langRef.current === 'es' ? boomLabelsEs[tier - 1] : boomLabelsEn[tier - 1],
                  color: col,
                  until: now + 1000,
                };
              }

              // 50 cm Milestone Laser Gates in Distance Modes
              if (
                (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg') &&
                st.depth >= st.nextMilestoneCm
              ) {
                const crossed = st.nextMilestoneCm;
                st.nextMilestoneCm += 50;
                st.odometerPulseUntil = now + 380;
                audio.playMilestoneGate(crossed);
                spawnShockwave(W / 2, H * 0.44, '#38bdf8', 240, 2.8);
                spawnBurst(W / 2, H * 0.44, '#7dd3fc', 16);
                if (!st.activeFeatureBanner || now >= st.activeFeatureBanner.until) {
                  st.activeFeatureBanner = {
                    text: `★ ${crossed} CM!`,
                    color: '#7dd3fc',
                    until: now + 780,
                  };
                }
              }

              // Live Dynamic Biome Transitions (100 cm Storm → 250 cm Orbital → 400 cm Hyperspace)
              if (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg') {
                const nextBiome =
                  st.depth >= 400 ? 3 : st.depth >= 250 ? 2 : st.depth >= 100 ? 1 : 0;
                if (nextBiome > st.biomeIndex) {
                  st.biomeIndex = nextBiome;
                  st.odometerPulseUntil = now + 520;
                  const bCols = ['#22d3ee', '#38bdf8', '#fb923c', '#c084fc'];
                  const bNamesEs = [
                    '',
                    '⛈️ ZONA TORMENTA · 100 CM',
                    '🔥 REENTRADA ORBITAL · 250 CM',
                    '🌌 HIPERESPACIO WARP · 400 CM',
                  ];
                  const bNamesEn = [
                    '',
                    '⛈️ STORM HIGHWAY · 100 CM',
                    '🔥 ORBITAL REENTRY · 250 CM',
                    '🌌 HYPERSPACE WARP · 400 CM',
                  ];
                  const bCol = bCols[nextBiome];
                  st.flashAlpha = Math.max(st.flashAlpha, 0.22);
                  st.flashColor = bCol;
                  spawnShockwave(W / 2, H * 0.44, bCol, 340, 4.2);
                  st.activeFeatureBanner = {
                    text: langRef.current === 'es' ? bNamesEs[nextBiome] : bNamesEn[nextBiome],
                    color: bCol,
                    until: now + 1300,
                  };
                }
              }

              // Live Personal Best crossing celebration (distance modes)
              if (
                !st.passedPersonalBest &&
                st.personalBestMark > 10 &&
                (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg') &&
                st.depth > st.personalBestMark
              ) {
                st.passedPersonalBest = true;
                st.flashAlpha = 0.28;
                st.flashColor = '#fbbf24';
                audio.playRecordBreak();
                spawnBurst(W / 2, H * 0.44, '#fbbf24', 34);
                spawnShockwave(W / 2, H * 0.44, '#fbbf24', 290, 3.8);
                st.activeFeatureBanner = {
                  text: langRef.current === 'es' ? '👑 ¡NUEVO RÉCORD!' : '👑 NEW PERSONAL BEST!',
                  color: '#fbbf24',
                  until: now + 1250,
                };
              }

              // Live Deep-Link Challenger Ghost crossing celebration
              const ch = activeChallengeRef.current;
              if (
                ch &&
                !st.passedChallengerLine &&
                ch.mode === st.mode &&
                (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg') &&
                st.depth > ch.score
              ) {
                st.passedChallengerLine = true;
                st.flashAlpha = 0.32;
                st.flashColor = '#f43f5e';
                audio.playRecordBreak();
                spawnBurst(W / 2, H * 0.44, '#fb7185', 38);
                spawnShockwave(W / 2, H * 0.44, '#fb7185', 310, 4.2);
              }
            } else if (st.velocity < 0) {
              st.velocity = 0;
            }

            // Update Ghost AI Rival
            if (st.isVersusAi && st.hasStarted) {
              ghostRef.current.update(dtSec, now);
            }

            // Check Mode-Specific End / Progression Rules (±0.2 cm / ±2 mm bullseye tolerance)
            const isTargetLike = st.mode === 'target' || st.isDaily || st.mode === 'streak';
            const targetDeltaCm = isTargetLike
              ? computeTargetDeltaCm(st.depth, st.targetDepth)
              : 0;
            const inPerfectZone =
              isTargetLike &&
              (st.golfMode && (st.mode === 'target' || st.isDaily)
                ? isPerfectTargetHit2D(
                    st.depth,
                    st.targetDepth,
                    st.ballLateralCm,
                    st.holeLateralCm
                  )
                : isPerfectTargetHit(st.depth, st.targetDepth));
            const overshot =
              isTargetLike && targetDeltaCm > TARGET_PERFECT_TOLERANCE_CM;

            // Cinematic Proximity Tension Zoom & Heartbeat when gliding close to target
            let desiredZoom = 1;
            if (isTargetLike && st.hasStarted && !overshot) {
              const distToTarget = st.targetDepth - st.depth;
              if (distToTarget > -0.25 && distToTarget < 6.5 && st.velocity < 14) {
                const closeness = Math.max(0, Math.min(1, 1 - Math.abs(distToTarget) / 6.5));
                desiredZoom = 1 + closeness * 0.11;
                if (st.velocity > 0.08 && !st.pointerActive) {
                  const pulseInterval = 370 - closeness * 235;
                  if (now - st.lastTensionPulseTime >= pulseInterval) {
                    st.lastTensionPulseTime = now;
                    audio.playTensionPulse(closeness);
                  }
                }
              }
            }
            st.cameraZoom += (desiredZoom - st.cameraZoom) * Math.min(1, 0.12 * frameScale);

            if (overshot) {
              if (!st.overshootNotified) {
                st.overshootNotified = true;
                audio.playOvershootBuzz();
                st.screenShake = Math.max(st.screenShake, 5.5);
                st.flashAlpha = 0.24;
                st.flashColor = '#f43f5e';
                st.activeFeatureBanner = {
                  text: langRef.current === 'es' ? '✕ ¡TE PASASTE!' : '✕ OVERSHOT!',
                  color: '#fb7185',
                  until: now + 900,
                };
              }
              st.swipesLeft = 0;
              if (st.pointerActive) {
                st.pointerActive = false;
                anticheatRef.current?.reset();
              }
              if (st.velocity > 0) {
                st.velocity *= Math.pow(0.88, frameScale);
                if (st.velocity < 0.2) st.velocity = 0;
              }
            }

            // Per-attempt feedback (target/daily): when the ball comes to
            // rest and attempts remain, say how many cm are left instead of
            // leaving the player to guess from the totals.
            if (
              (st.mode === 'target' || st.isDaily) &&
              st.hasStarted &&
              !st.pointerActive
            ) {
              // An attempt counts as launched when a swipe is spent, even
              // if the flick was too gentle to pass the velocity threshold.
              if (st.swipesLeft < st.prevSwipesLeft) st.wasMoving = true;
              st.prevSwipesLeft = st.swipesLeft;
              if (st.velocity > 0.5) {
                st.wasMoving = true;
              } else if (
                st.wasMoving &&
                st.velocity === 0 &&
                st.swipesLeft > 0 &&
                !inPerfectZone &&
                !overshot
              ) {
                st.wasMoving = false;
                const fb =
                  st.golfMode && (st.mode === 'target' || st.isDaily)
                    ? attemptFeedbackText2D(
                        st.depth,
                        st.targetDepth,
                        st.ballLateralCm,
                        st.holeLateralCm,
                        langRef.current === 'en' ? 'en' : 'es'
                      )
                    : attemptFeedbackText(
                        st.depth,
                        st.targetDepth,
                        langRef.current === 'en' ? 'en' : 'es'
                      );
                if (fb) {
                  st.activeFeatureBanner = {
                    text: fb,
                    color: '#7dd3fc',
                    until: now + 1500,
                  };
                }
              }
            }

            if (st.mode === 'target' || st.isDaily) {
              if (
                (st.swipesLeft <= 0 || overshot || inPerfectZone) &&
                st.velocity === 0 &&
                !st.pointerActive &&
                st.hasStarted
              ) {
                if (inPerfectZone) {
                  if (st.golfMode) {
                    // Hole-sink celebration: the render loop zooms into the
                    // cup and drops the ball in while this window runs.
                    if (!st.holeSinkAt) st.holeSinkAt = now;
                    audio.playCupDrop();
                  } else {
                    audio.playBullseye();
                  }
                  try {
                    Haptics.impact({ style: ImpactStyle.Heavy });
                  } catch {}
                  st.hitStopUntil = now + 70;
                  st.flashAlpha = 0.34;
                  st.flashColor = '#fbbf24';
                  st.screenShake = Math.max(st.screenShake, 4.5);
                  spawnBurst(W / 2, H * 0.44, '#fbbf24', 44);
                  spawnShockwave(W / 2, H * 0.44, '#fbbf24', 320, 4.5);
                  spawnConfetti();
                  st.streakBanner = {
                    text: st.golfMode
                      ? langRef.current === 'es'
                        ? '⛳ ¡EN EL HOYO! 100%'
                        : '⛳ IN THE CUP! 100%'
                      : langRef.current === 'es'
                        ? '🎯 ¡CLAVADO! 100%'
                        : '🎯 DEAD-ON! 100%',
                    sub: `${st.depth.toFixed(1)} cm / ${st.targetDepth.toFixed(1)} cm`,
                    until: now + 900,
                  };
                  st.pendingFinishAt =
                    st.golfMode && st.holeSinkAt
                      ? st.holeSinkAt + HOLE_SINK_DURATION_MS
                      : now + 540;
                } else {
                  finishRun();
                }
              }
            } else if (st.mode === 'streak') {
              if (overshot && st.velocity === 0 && !st.pointerActive) {
                finishRun();
              } else if (
                !overshot &&
                st.hasStarted &&
                (st.swipesLeft <= 0 || inPerfectZone) &&
                st.velocity === 0 &&
                !st.pointerActive
              ) {
                const acc = inPerfectZone ? 100 : (st.depth / Math.max(1, st.targetDepth)) * 100;
                if (acc >= st.streakThreshold) {
                  st.streakCount += 1;
                  if (inPerfectZone) {
                    audio.playBullseye();
                  } else {
                    audio.playStreakCombo(st.streakCount);
                  }
                  try {
                    Haptics.impact({ style: ImpactStyle.Medium });
                  } catch {}
                  st.hitStopUntil = now + 75;
                  st.flashAlpha = 0.35;
                  st.flashColor = '#fbbf24';
                  spawnBurst(W / 2, H * 0.44, '#fbbf24', 38);
                  spawnShockwave(W / 2, H * 0.44, '#fbbf24', 280, 3.8);
                  st.streakBanner = {
                    text:
                      langRef.current === 'es'
                        ? `¡DIANA! RACHA ×${st.streakCount}`
                        : `BULLSEYE! STREAK ×${st.streakCount}`,
                    sub: `${acc.toFixed(1)}% · ${
                      langRef.current === 'es' ? 'Siguiente meta más exigente' : 'Tighter margin ahead'
                    }`,
                    until: now + 1350,
                  };
                  st.depth = 0;
                  st.velocity = 0;
                  st.swipesLeft = 3;
                  st.hasStarted = false;
                  st.overshootNotified = false;
                  st.cameraZoom = 1;
                  st.targetDepth = parseFloat((30 + Math.random() * 85).toFixed(1));
                  st.streakThreshold = Math.min(97, parseFloat((90 + st.streakCount * 1.5).toFixed(1)));
                } else {
                  finishRun();
                }
              }
            } else if (st.mode === 'dive' || st.mode === 'pcg') {
              if (st.hasStarted && st.swipesLeft <= 0 && st.velocity === 0 && !st.pointerActive) {
                finishRun();
              }
            }
          }
        }
      }

      // Decay flashes, shake, trail, particles, shockwaves & 3D confetti
      if (st.flashAlpha > 0) st.flashAlpha = Math.max(0, st.flashAlpha - 1.2 * dtSec);
      if (st.screenShake > 0) st.screenShake = Math.max(0, st.screenShake - 28 * dtSec);

      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx * frameScale;
        p.y += p.vy * frameScale;
        p.vy += 0.14 * frameScale;
        p.life -= dtSec / p.maxLife;
        if (p.life <= 0) st.particles.splice(i, 1);
      }
      trimToCap(st.particles, MAX_PARTICLES);

      for (let i = st.shockwaves.length - 1; i >= 0; i--) {
        const sw = st.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * 0.16 * frameScale;
        sw.alpha -= 1.85 * dtSec;
        if (sw.alpha <= 0.02) st.shockwaves.splice(i, 1);
      }

      for (let i = st.confetti.length - 1; i >= 0; i--) {
        const c = st.confetti[i];
        c.x += c.vx * frameScale;
        c.y += c.vy * frameScale;
        c.vy += 0.25 * frameScale;
        c.vx *= Math.pow(0.985, frameScale);
        c.rot += c.vrot * frameScale;
        c.alpha -= 0.008 * frameScale;
        if (c.alpha <= 0 || c.y > H + 40) st.confetti.splice(i, 1);
      }
      trimToCap(st.confetti, MAX_CONFETTI);

      for (let i = st.trailPoints.length - 1; i >= 0; i--) {
        st.trailPoints[i].alpha -= 3.6 * dtSec;
        if (st.trailPoints[i].alpha <= 0) st.trailPoints.splice(i, 1);
      }

      // 2. AAA ULTRA-HD CANVAS RENDERING ENGINE
      ctx.save();

      const isIdleMenu = !st.isPlaying;
      const effectiveDepth = isIdleMenu ? now * 0.0016 : st.depth;
      const effectiveVel = isIdleMenu ? 2.2 : st.velocity;
      const speedNorm = Math.min(1, effectiveVel / 55);

      const highSpeedJitter = st.isPlaying && st.velocity > 28 ? (st.velocity - 28) * 0.045 : 0;
      const totalShake = st.screenShake + highSpeedJitter;
      if (totalShake > 0.15) {
        ctx.translate(
          (Math.random() - 0.5) * totalShake,
          (Math.random() - 0.5) * totalShake
        );
      }

      // Hole-sink celebration camera: push into the cup while the ball drops
      if (st.holeSinkAt > 0) {
        const sinkP = holeSinkProgress(st.holeSinkAt, now);
        const eased = 1 - Math.pow(1 - sinkP, 3);
        st.cameraZoom = 1 + 0.45 * eased;
      }

      if (st.isPlaying && st.velocity > 10) {
        const fovScale = 1 + Math.min(0.042, (st.velocity - 10) * 0.00075);
        ctx.translate(W / 2, H * 0.44);
        ctx.scale(fovScale, fovScale);
        ctx.translate(-W / 2, -H * 0.44);
      } else if (!isIdleMenu && st.cameraZoom > 1.002) {
        // Dramatic PGA-broadcast proximity zoom when gliding close to the target/hole
        ctx.translate(W / 2, H * 0.44);
        ctx.scale(st.cameraZoom, st.cameraZoom);
        ctx.translate(-W / 2, -H * 0.44);
      }

      const reticleY = H * 0.44;
      const trackWidth = Math.min(460, W - 36);
      const trackLeft = (W - trackWidth) / 2;
      const trackRight = trackLeft + trackWidth;
      // Lateral cm-to-px scale for golf aiming: the ball's full lateral
      // range maps onto the fairway, stopping short of the collar.
      const latPxPerCm = (trackWidth / 2 - 28) / BALL_LATERAL_LIMIT_CM;
      const holeX = W / 2 + st.holeLateralCm * latPxPerCm;
      const ballLatX = W / 2 + st.ballLateralCm * latPxPerCm;

      if (!isIdleMenu && st.golfMode && (st.mode === 'target' || st.isDaily)) {
        /* ================================================================== */
        /* AAA PGA-TOUR BROADCAST HYPER-TURF GOLF PUTTING GREEN               */
        /* ================================================================== */
        const stripePx = 64;
        const scrollPx = (effectiveDepth * PIXELS_PER_CM) % (stripePx * 2);

        // 1. Deep Rough Outer Perimeter Base with subtle depth gradient
        const roughGrad = ctx.createLinearGradient(0, 0, W, 0);
        roughGrad.addColorStop(0, '#021107');
        roughGrad.addColorStop(0.5, '#051f0e');
        roughGrad.addColorStop(1, '#021107');
        ctx.fillStyle = roughGrad;
        ctx.fillRect(0, 0, W, H);

        // 2. Scrolling Golden Sand Bunkers with recessed turf lip in Outer Rough
        const bunkerPeriod = 520;
        const bunkerScroll = (effectiveDepth * PIXELS_PER_CM) % bunkerPeriod;
        for (let by = -bunkerPeriod + bunkerScroll; by < H + bunkerPeriod; by += bunkerPeriod) {
          // Left rough sand bunker
          if (trackLeft > 42) {
            ctx.save();
            ctx.fillStyle = '#020d06';
            ctx.beginPath();
            ctx.ellipse(trackLeft * 0.35, by + 129, Math.min(47, trackLeft * 0.46), 77, 0.18, 0, Math.PI * 2);
            ctx.fill();
            const sandGrad = ctx.createRadialGradient(
              trackLeft * 0.38,
              by + 136,
              5,
              trackLeft * 0.35,
              by + 131,
              74
            );
            sandGrad.addColorStop(0, '#fef3c7');
            sandGrad.addColorStop(0.58, '#e5a95c');
            sandGrad.addColorStop(0.88, '#a16207');
            sandGrad.addColorStop(1, '#451a03');
            ctx.fillStyle = sandGrad;
            ctx.beginPath();
            ctx.ellipse(trackLeft * 0.35, by + 134, Math.min(40, trackLeft * 0.39), 68, 0.18, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          // Right rough sand bunker
          if (W - trackRight > 42) {
            const rx = trackRight + (W - trackRight) * 0.65;
            ctx.save();
            ctx.fillStyle = '#020d06';
            ctx.beginPath();
            ctx.ellipse(rx, by + 359, Math.min(47, (W - trackRight) * 0.46), 83, -0.15, 0, Math.PI * 2);
            ctx.fill();
            const sandGrad2 = ctx.createRadialGradient(rx - 4, by + 366, 5, rx, by + 361, 78);
            sandGrad2.addColorStop(0, '#fef3c7');
            sandGrad2.addColorStop(0.58, '#e5a95c');
            sandGrad2.addColorStop(0.88, '#a16207');
            sandGrad2.addColorStop(1, '#451a03');
            ctx.fillStyle = sandGrad2;
            ctx.beginPath();
            ctx.ellipse(rx, by + 364, Math.min(40, (W - trackRight) * 0.39), 74, -0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // 3. Manicured Intermediate Apron Fringe Collar (16px border with recessed rough drop shadow)
        const collarW = 16;
        ctx.fillStyle = '#062612';
        ctx.fillRect(trackLeft - collarW, 0, trackWidth + collarW * 2, H);

        // 4. Alternating Mowed Lush Championship Bentgrass Fairway Stripes (hoisted zero-alloc sheen gradients)
        const sheenEven = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
        sheenEven.addColorStop(0, 'rgba(2, 24, 12, 0.28)');
        sheenEven.addColorStop(0.18, 'rgba(16, 185, 129, 0.03)');
        sheenEven.addColorStop(0.45, 'rgba(134, 239, 172, 0.075)');
        sheenEven.addColorStop(0.82, 'rgba(16, 185, 129, 0.025)');
        sheenEven.addColorStop(1, 'rgba(2, 24, 12, 0.28)');

        const sheenOdd = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
        sheenOdd.addColorStop(0, 'rgba(2, 24, 12, 0.24)');
        sheenOdd.addColorStop(0.22, 'rgba(255, 255, 255, 0.02)');
        sheenOdd.addColorStop(0.55, 'rgba(187, 247, 208, 0.095)');
        sheenOdd.addColorStop(0.84, 'rgba(52, 211, 153, 0.03)');
        sheenOdd.addColorStop(1, 'rgba(2, 24, 12, 0.24)');

        for (let y = -stripePx * 2 + scrollPx; y < H + stripePx * 2; y += stripePx) {
          const stripeIndex = Math.round((y - scrollPx) / stripePx);
          const isEven = Math.abs(stripeIndex) % 2 === 0;
          ctx.fillStyle = isEven ? '#0a361a' : '#114d26';
          ctx.fillRect(trackLeft, y, trackWidth, stripePx);

          // Anisotropic rolled-turf directional sheen
          ctx.fillStyle = isEven ? sheenEven : sheenOdd;
          ctx.fillRect(trackLeft, y, trackWidth, stripePx);

          // Crisp subtle mowing-roller seam line between bands
          ctx.fillStyle = isEven ? 'rgba(167, 243, 208, 0.045)' : 'rgba(2, 16, 8, 0.14)';
          ctx.fillRect(trackLeft, y, trackWidth, 1.5);
        }

        // 5. Procedural Micro-Blade Organic Turf Texture Overlay (scrolled with depth)
        if (turfPattern) {
          ctx.save();
          const turfShift = (effectiveDepth * PIXELS_PER_CM) % 128;
          ctx.translate(0, turfShift);
          ctx.fillStyle = turfPattern;
          ctx.fillRect(trackLeft - collarW, -turfShift - 128, trackWidth + collarW * 2, H + 256);
          ctx.restore();
        }

        // Soft inner edge drop-depth along left & right fairway boundaries
        const leftEdgeShadow = ctx.createLinearGradient(trackLeft - collarW, 0, trackLeft + 18, 0);
        leftEdgeShadow.addColorStop(0, 'rgba(2, 12, 6, 0.42)');
        leftEdgeShadow.addColorStop(0.55, 'rgba(2, 12, 6, 0.16)');
        leftEdgeShadow.addColorStop(1, 'rgba(2, 12, 6, 0)');
        ctx.fillStyle = leftEdgeShadow;
        ctx.fillRect(trackLeft - collarW, 0, collarW + 18, H);

        const rightEdgeShadow = ctx.createLinearGradient(trackRight + collarW, 0, trackRight - 18, 0);
        rightEdgeShadow.addColorStop(0, 'rgba(2, 12, 6, 0.42)');
        rightEdgeShadow.addColorStop(0.55, 'rgba(2, 12, 6, 0.16)');
        rightEdgeShadow.addColorStop(1, 'rgba(2, 12, 6, 0)');
        ctx.fillStyle = rightEdgeShadow;
        ctx.fillRect(trackRight - 18, 0, collarW + 18, H);

        // 6. Golden-Hour Stadium Sun-Ray Key Light & Rich Edge Vignette
        const sunGlow = ctx.createRadialGradient(
          W * 0.44,
          reticleY - 120,
          18,
          W * 0.5,
          reticleY,
          Math.max(W, H) * 0.72
        );
        sunGlow.addColorStop(0, 'rgba(254, 243, 199, 0.105)');
        sunGlow.addColorStop(0.38, 'rgba(52, 211, 153, 0.035)');
        sunGlow.addColorStop(0.75, 'rgba(2, 12, 6, 0.24)');
        sunGlow.addColorStop(1, 'rgba(1, 8, 4, 0.62)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, W, H);

        // 7. Broadcast PGA-Tour Putting Corridor Guide & Elevation Isolines
        const holeY = reticleY - (st.targetDepth - effectiveDepth) * PIXELS_PER_CM;
        if (holeY < reticleY) {
          const aimTop = Math.max(0, holeY);
          const aimGrad = ctx.createLinearGradient(0, aimTop, 0, reticleY);
          aimGrad.addColorStop(0, 'rgba(110, 231, 183, 0.18)');
          aimGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.075)');
          aimGrad.addColorStop(1, 'rgba(52, 211, 153, 0.015)');
          ctx.fillStyle = aimGrad;
          // The corridor leans from the tee (centre) toward the hole's
          // lateral position, so the aim line is visible before the cup
          // scrolls into view.
          ctx.beginPath();
          ctx.moveTo(W / 2 - 18, reticleY);
          ctx.lineTo(holeX - 18, aimTop);
          ctx.lineTo(holeX + 18, aimTop);
          ctx.lineTo(W / 2 + 18, reticleY);
          ctx.closePath();
          ctx.fill();

          // Subtle animated chevron arrows inside the putting aim line
          const chevShift = (now * 0.04) % 28;
          ctx.strokeStyle = 'rgba(167, 243, 208, 0.28)';
          ctx.lineWidth = 1.5;
          ctx.lineCap = 'round';
          for (let cy = reticleY - 24 - chevShift; cy > aimTop + 26; cy -= 28) {
            const t = (reticleY - cy) / Math.max(1, reticleY - aimTop);
            const cx = W / 2 + (holeX - W / 2) * t;
            ctx.beginPath();
            ctx.moveTo(cx - 7, cy + 4);
            ctx.lineTo(cx, cy - 3);
            ctx.lineTo(cx + 7, cy + 4);
            ctx.stroke();
          }
        }

        // Off-screen hole indicator: while the cup is still above the
        // viewport, pin its remaining distance at the top of the green so
        // the player always knows how far the hole is.
        if (holeY < -40) {
          const remainingCm = Math.max(0, st.targetDepth - effectiveDepth);
          const latAbs = Math.abs(st.holeLateralCm);
          const latSuffix =
            latAbs >= 2
              ? ` · ${latAbs.toFixed(0)} CM ${st.holeLateralCm > 0 ? '→' : '←'}`
              : '';
          const label =
            langRef.current === 'es'
              ? `⛳ HOYO A ${remainingCm.toFixed(0)} CM${latSuffix}`
              : `⛳ HOLE ${remainingCm.toFixed(0)} CM AWAY${latSuffix}`;
          ctx.save();
          ctx.font = '800 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const labelW = ctx.measureText(label).width + 22;
          ctx.fillStyle = 'rgba(4, 32, 20, 0.78)';
          ctx.beginPath();
          ctx.roundRect(W / 2 - labelW / 2, 104, labelW, 24, 12);
          ctx.fill();
          ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#a7f3d0';
          ctx.fillText(label, W / 2, 117);
          ctx.restore();
        }

        // Crisp Chalk Fairway & Collar Borders with subtle light catch
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.30)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(trackLeft, 0);
        ctx.lineTo(trackLeft, H);
        ctx.moveTo(trackRight, 0);
        ctx.lineTo(trackRight, H);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(trackLeft - collarW, 0);
        ctx.lineTo(trackLeft - collarW, H);
        ctx.moveTo(trackRight + collarW, 0);
        ctx.lineTo(trackRight + collarW, H);
        ctx.stroke();

        // 8. Yardage Distance Markers every 5cm & 10cm
        const minCm5 = Math.max(5, Math.floor((effectiveDepth - (H - reticleY) / PIXELS_PER_CM) / 5) * 5);
        const maxCm5 = Math.ceil((effectiveDepth + reticleY / PIXELS_PER_CM) / 5) * 5;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        for (let cm = minCm5; cm <= maxCm5; cm += 5) {
          const y = reticleY - (cm - effectiveDepth) * PIXELS_PER_CM;
          if (y < -20 || y > H + 20) continue;
          const isMajor10 = cm % 10 === 0;
          ctx.strokeStyle = isMajor10 ? 'rgba(236, 253, 245, 0.19)' : 'rgba(236, 253, 245, 0.065)';
          ctx.lineWidth = isMajor10 ? 1.2 : 1;
          ctx.beginPath();
          ctx.moveTo(trackLeft + (isMajor10 ? 12 : 28), y);
          ctx.lineTo(trackRight - (isMajor10 ? 12 : 28), y);
          ctx.stroke();
          if (isMajor10) {
            ctx.fillStyle = 'rgba(209, 250, 229, 0.64)';
            ctx.fillText(`${cm} cm`, trackRight - 18, y - 10);
          }
        }

        // 9. Photoreal 3D Golf Cup (Inner Shadow + Sunlit Rim Light), Slope Rings & Shaded Cloth Flagstick
        const tolRadiusPx = st.targetDepth * ((100 - TARGET_HIT_THRESHOLD) / 100) * PIXELS_PER_CM;

        if (holeY > -240 && holeY < H + 240) {
          // Topological Broadcast Green Contour Rings around the hole
          for (const mult of [1.45, 1.95]) {
            ctx.strokeStyle = 'rgba(110, 231, 183, 0.085)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(
              holeX,
              holeY,
              Math.max(48, tolRadiusPx * mult),
              Math.max(36, tolRadiusPx * mult * 0.78),
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }

          // Radial Emerald Tolerance Halo
          const halo = ctx.createRadialGradient(
            holeX,
            holeY,
            8,
            holeX,
            holeY,
            Math.max(40, tolRadiusPx)
          );
          halo.addColorStop(0, 'rgba(16, 185, 129, 0.44)');
          halo.addColorStop(0.68, 'rgba(16, 185, 129, 0.14)');
          halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(holeX, holeY, Math.max(40, tolRadiusPx), 0, Math.PI * 2);
          ctx.fill();

          // Tolerance Ring Dashed Perimeter
          ctx.save();
          ctx.strokeStyle = 'rgba(110, 231, 183, 0.62)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(holeX, holeY, Math.max(26, tolRadiusPx), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Soft Recessed Turf Depression Shadow around Cup Perimeter
          const lipHalo = ctx.createRadialGradient(holeX, holeY, 19, holeX, holeY, 31);
          lipHalo.addColorStop(0, 'rgba(1, 10, 4, 0.72)');
          lipHalo.addColorStop(0.55, 'rgba(2, 16, 8, 0.34)');
          lipHalo.addColorStop(1, 'rgba(2, 16, 8, 0)');
          ctx.fillStyle = lipHalo;
          ctx.beginPath();
          ctx.arc(holeX, holeY, 31, 0, Math.PI * 2);
          ctx.fill();

          // Sharp Cut-Turf Rim Bevel (darker top-left cut wall, sunlit bottom-right catch edge)
          const cutRim = ctx.createLinearGradient(holeX - 22, holeY - 22, holeX + 22, holeY + 22);
          cutRim.addColorStop(0, '#020c05');
          cutRim.addColorStop(0.5, '#072411');
          cutRim.addColorStop(1, '#34d399');
          ctx.fillStyle = cutRim;
          ctx.beginPath();
          ctx.arc(holeX, holeY, 24.4, 0, Math.PI * 2);
          ctx.fill();

          // Recessed White PVC Cup Liner with directional cylindrical lighting
          const pvcLiner = ctx.createLinearGradient(holeX - 20, holeY - 20, holeX + 20, holeY + 20);
          pvcLiner.addColorStop(0, '#64748b');
          pvcLiner.addColorStop(0.42, '#cbd5e1');
          pvcLiner.addColorStop(0.82, '#f8fafc');
          pvcLiner.addColorStop(1, '#ffffff');
          ctx.fillStyle = pvcLiner;
          ctx.beginPath();
          ctx.arc(holeX, holeY, 21.8, 0, Math.PI * 2);
          ctx.fill();

          // Deep 3D Conical Cup Interior Shadow Gradient (offset down-right for top-left key light)
          const cupInterior = ctx.createRadialGradient(holeX - 3, holeY - 2, 2, holeX + 2, holeY + 2, 21);
          cupInterior.addColorStop(0, '#010302');
          cupInterior.addColorStop(0.62, '#020804');
          cupInterior.addColorStop(0.86, '#0f172a');
          cupInterior.addColorStop(1, '#334155');
          ctx.fillStyle = cupInterior;
          ctx.beginPath();
          ctx.arc(holeX, holeY + 1.4, 19.6, 0, Math.PI * 2);
          ctx.fill();

          // Crisp Sunlit Rim-Light Arc on Bottom-Right Cup Lip
          ctx.save();
          ctx.strokeStyle = 'rgba(236, 253, 245, 0.58)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(holeX, holeY, 23.2, -0.15, Math.PI * 0.65);
          ctx.stroke();
          // Subtle Dark Inner Top-Left Rim Occlusion
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.68)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(holeX, holeY + 0.6, 20.1, Math.PI * 0.88, Math.PI * 1.75);
          ctx.stroke();
          ctx.restore();

          // Polished Metallic Pin Ferrule Socket at Center of Cup
          const ferruleGrad = ctx.createRadialGradient(holeX - 1, holeY + 1, 0.5, holeX, holeY + 2, 4.4);
          ferruleGrad.addColorStop(0, '#f8fafc');
          ferruleGrad.addColorStop(0.55, '#94a3b8');
          ferruleGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = ferruleGrad;
          ctx.beginPath();
          ctx.arc(holeX, holeY + 2, 4.2, 0, Math.PI * 2);
          ctx.fill();

          // Soft Ground Shadow of Flagstick & Waving Flag
          const wave1 = Math.sin(now * 0.0065) * 4.2;
          const wave2 = Math.cos(now * 0.009) * 3.0;
          ctx.save();
          const shadowPoleGrad = ctx.createLinearGradient(holeX, holeY + 2, holeX + 54, holeY - 28);
          shadowPoleGrad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
          shadowPoleGrad.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
          ctx.strokeStyle = shadowPoleGrad;
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(holeX, holeY + 2);
          ctx.lineTo(holeX + 48, holeY - 26);
          ctx.stroke();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.beginPath();
          ctx.moveTo(holeX + 48, holeY - 26);
          ctx.lineTo(holeX + 76, holeY - 18 + wave1 * 0.4);
          ctx.lineTo(holeX + 38, holeY - 19);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Tournament Cylindrical Shaded Fiberglass Flagstick
          const poleGrad = ctx.createLinearGradient(holeX - 2.2, holeY, holeX + 2.2, holeY);
          poleGrad.addColorStop(0, '#94a3b8');
          poleGrad.addColorStop(0.38, '#ffffff');
          poleGrad.addColorStop(0.75, '#cbd5e1');
          poleGrad.addColorStop(1, '#475569');
          ctx.strokeStyle = poleGrad;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(holeX, holeY + 2);
          ctx.lineTo(holeX, holeY - 94);
          ctx.stroke();

          // Multi-Fold Cloth-Simulated Pennant Flag with Dynamic Sunlit Ridge & Fold Shading
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(holeX, holeY - 93);
          ctx.bezierCurveTo(
            holeX + 16,
            holeY - 94 + wave1,
            holeX + 30,
            holeY - 80 - wave2,
            holeX + 47,
            holeY - 79 + wave1
          );
          ctx.quadraticCurveTo(holeX + 24, holeY - 68 - wave2, holeX, holeY - 65);
          ctx.closePath();

          // Base crimson-to-ruby fabric gradient
          const foldShift = 0.32 + 0.14 * Math.sin(now * 0.0065);
          const flagGrad = ctx.createLinearGradient(holeX, holeY - 93, holeX + 47, holeY - 74);
          flagGrad.addColorStop(0, '#b91c1c');
          flagGrad.addColorStop(Math.max(0.12, foldShift - 0.14), '#ef4444');
          flagGrad.addColorStop(foldShift, '#fda4af');
          flagGrad.addColorStop(Math.min(0.86, foldShift + 0.18), '#dc2626');
          flagGrad.addColorStop(1, '#7f1d1d');
          ctx.fillStyle = flagGrad;
          ctx.fill();

          // Clipped internal cloth fold trough shadow & sunlit crest highlight
          ctx.clip();
          const foldShadowGrad = ctx.createLinearGradient(holeX, holeY - 94, holeX, holeY - 65);
          foldShadowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
          foldShadowGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0)');
          foldShadowGrad.addColorStop(0.78, 'rgba(69, 10, 10, 0.28)');
          foldShadowGrad.addColorStop(1, 'rgba(69, 10, 10, 0.52)');
          ctx.fillStyle = foldShadowGrad;
          ctx.fillRect(holeX, holeY - 98, 52, 38);

          // Soft specular fold wave band moving across fabric
          const waveCrestX = holeX + 18 + wave1 * 1.6;
          const crestGrad = ctx.createLinearGradient(waveCrestX - 9, 0, waveCrestX + 9, 0);
          crestGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          crestGrad.addColorStop(0.5, 'rgba(255, 241, 242, 0.26)');
          crestGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = crestGrad;
          ctx.fillRect(waveCrestX - 9, holeY - 98, 18, 38);
          ctx.restore();

          // Subtle sunlit stitched top edge highlight on pennant
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 228, 230, 0.52)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(holeX + 1, holeY - 92.5);
          ctx.bezierCurveTo(
            holeX + 16,
            holeY - 93.5 + wave1,
            holeX + 30,
            holeY - 79.5 - wave2,
            holeX + 46,
            holeY - 78.5 + wave1
          );
          ctx.stroke();
          ctx.restore();

          // Specular Gold Finial Ball on Top of Flagstick
          const finialGrad = ctx.createRadialGradient(holeX - 1, holeY - 96, 0.5, holeX, holeY - 95, 3.6);
          finialGrad.addColorStop(0, '#fef9c3');
          finialGrad.addColorStop(0.55, '#fbbf24');
          finialGrad.addColorStop(1, '#92400e');
          ctx.fillStyle = finialGrad;
          ctx.beginPath();
          ctx.arc(holeX, holeY - 95, 3.5, 0, Math.PI * 2);
          ctx.fill();

          // Target Distance Readout
          ctx.fillStyle = '#a7f3d0';
          ctx.font = '800 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            `${langRef.current === 'es' ? 'HOYO' : 'HOLE'}: ${st.targetDepth.toFixed(1)} cm`,
            holeX,
            holeY + 39
          );
        }

        // 10. PARTY MODE PREVIOUS PLAYERS' GHOST GOLF BALLS ON THE GREEN
        const pr = partyRef.current;
        if (pr.active && pr.scores.length > 0) {
          pr.scores.forEach((sc, idx) => {
            const bCol = PARTY_BALL_COLORS[(sc.player - 1) % PARTY_BALL_COLORS.length];
            const laneOffset = ((idx % 5) - 2) * 34 + (idx % 2 === 0 ? 18 : -18);
            const bx =
              sc.ballLateralCm !== undefined
                ? W / 2 + sc.ballLateralCm * latPxPerCm
                : W / 2 + laneOffset;
            const by = reticleY - (sc.depth - effectiveDepth) * PIXELS_PER_CM;

            if (by >= -30 && by <= H + 30) {
              const pShad = ctx.createRadialGradient(bx + 3, by + 5, 1, bx + 3, by + 5, 11);
              pShad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
              pShad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = pShad;
              ctx.beginPath();
              ctx.ellipse(bx + 3, by + 5, 11, 6.5, 0, 0, Math.PI * 2);
              ctx.fill();

              const bg = ctx.createRadialGradient(bx - 3, by - 3, 1.5, bx, by, 10);
              bg.addColorStop(0, '#ffffff');
              bg.addColorStop(0.35, bCol);
              bg.addColorStop(1, '#0f172a');
              ctx.fillStyle = bg;
              ctx.beginPath();
              ctx.arc(bx, by, 9.5, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
              ctx.lineWidth = 1.3;
              ctx.stroke();

              ctx.font = '700 10px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.fillStyle = bCol;
              const shortName = sc.name.length > 9 ? `${sc.name.slice(0, 8)}…` : sc.name;
              ctx.fillText(`${shortName} (${sc.depth.toFixed(1)})`, bx, by - 15);
            } else {
              const isAbove = by < -30;
              const edgeY = isAbove ? 86 : H - 108;
              const delta = sc.depth - effectiveDepth;
              ctx.fillStyle = bCol;
              ctx.globalAlpha = 0.88;
              ctx.font = '700 10px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              const shortName = sc.name.length > 7 ? `${sc.name.slice(0, 6)}…` : sc.name;
              ctx.fillText(
                `${isAbove ? '▲' : '▼'} ${shortName} ${delta > 0 ? '+' : ''}${delta.toFixed(1)}cm`,
                bx,
                edgeY
              );
              ctx.globalAlpha = 1;
            }
          });
        }

        // 11. GHOST AI RIVAL GOLF BALL (fast cached additive glow instead of shadowBlur)
        if (st.isVersusAi) {
          const g = ghostRef.current.getState();
          const gx = W / 2 + g.lateralCm * latPxPerCm;
          const gy = reticleY - (g.depth - effectiveDepth) * PIXELS_PER_CM;
          if (gy >= -30 && gy <= H + 30) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const ghostGlow = getGlowSprite('168, 85, 247');
            ctx.globalAlpha = 0.55;
            ctx.drawImage(ghostGlow, gx - 24, gy - 24, 48, 48);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;

            const ghostBallGrad = ctx.createRadialGradient(gx - 3.5, gy - 3.5, 1.5, gx, gy, 10.5);
            ghostBallGrad.addColorStop(0, '#f5f3ff');
            ghostBallGrad.addColorStop(0.45, '#a855f7');
            ghostBallGrad.addColorStop(1, '#4c1d95');
            ctx.fillStyle = ghostBallGrad;
            ctx.beginPath();
            ctx.arc(gx, gy, 10.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f3e8ff';
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#e9d5ff';
            ctx.fillText(`👻 IA (${g.depth.toFixed(1)})`, gx, gy - 16);
            ctx.restore();
          }
        }

        // 12. ACTIVE PLAYER PHOTOREAL 3D TOUR GOLF BALL AT RETICLE (with Cup Lip-Out "Corbata" Physics)
        const golfDeltaCm = effectiveDepth - st.targetDepth;
        const golfLatDeltaCm = st.ballLateralCm - st.holeLateralCm;
        const isBallHoled =
          st.hasStarted &&
          st.velocity < 0.8 &&
          Math.hypot(golfDeltaCm, golfLatDeltaCm) <= TARGET_PERFECT_TOLERANCE_CM;
        const isLipOut =
          st.hasStarted &&
          golfDeltaCm > TARGET_PERFECT_TOLERANCE_CM &&
          golfDeltaCm <= 0.95 &&
          Math.abs(golfLatDeltaCm) <= 0.95;

        // Smooth curved rim deflection around cup edge when lipping out by 3–9 mm
        let lipOutX = 0;
        if (isLipOut) {
          const lipProgress = Math.min(1, (golfDeltaCm - TARGET_PERFECT_TOLERANCE_CM) / 0.75);
          lipOutX = Math.sin(lipProgress * Math.PI * 0.85) * 18.5;
        }

        // Hole-sink celebration: the ball rolls to the cup centre, shrinks
        // and drops in (progress driven by st.holeSinkAt, set on a perfect)
        const sinkP = st.holeSinkAt > 0 ? holeSinkProgress(st.holeSinkAt, now) : 0;
        const ballX =
          ballLatX * (1 - sinkP) + holeX * sinkP + lipOutX * (1 - sinkP);
        const ballY =
          sinkP > 0
            ? reticleY + (holeY + 3 - reticleY) * sinkP + sinkP * sinkP * 7
            : reticleY;
        const ballR = sinkP > 0 ? 12.5 - 6 * sinkP : isBallHoled ? 12.5 : 16.5;
        const shadowOffset =
          (isBallHoled ? 1.5 : Math.min(11, 4 + st.velocity * 0.15)) * (1 - sinkP * 0.8);

        // Cup Rim Glint during dramatic Lip-Out (fast 2-pass additive bloom)
        if (isLipOut && holeY > -40 && holeY < H + 40) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(holeX, holeY, 21.5, -Math.PI * 0.35, Math.PI * 0.25);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(holeX, holeY, 21.5, -Math.PI * 0.35, Math.PI * 0.25);
          ctx.stroke();
          ctx.restore();
        }

        // Elegant Fading Rolling Motion Wake Behind the Golf Ball
        if (!isBallHoled && effectiveVel > 0.45) {
          const wakeNorm = Math.min(1, effectiveVel / 34);
          const wakeLen = 24 + wakeNorm * 118;
          ctx.save();
          const wakeGrad = ctx.createLinearGradient(ballX, ballY + 4, ballX, ballY + wakeLen);
          wakeGrad.addColorStop(0, `rgba(236, 253, 245, ${0.26 + wakeNorm * 0.24})`);
          wakeGrad.addColorStop(0.35, `rgba(110, 231, 183, ${0.14 + wakeNorm * 0.12})`);
          wakeGrad.addColorStop(1, 'rgba(110, 231, 183, 0)');
          ctx.fillStyle = wakeGrad;
          ctx.beginPath();
          ctx.moveTo(ballX - ballR * 0.68, ballY + 3);
          ctx.quadraticCurveTo(ballX - ballR * 0.32, ballY + wakeLen * 0.55, ballX, ballY + wakeLen);
          ctx.quadraticCurveTo(ballX + ballR * 0.32, ballY + wakeLen * 0.55, ballX + ballR * 0.68, ballY + 3);
          ctx.closePath();
          ctx.fill();

          // Delicate crisp sunlit inner wake core
          const coreWakeGrad = ctx.createLinearGradient(ballX, ballY + 5, ballX, ballY + wakeLen * 0.62);
          coreWakeGrad.addColorStop(0, `rgba(255, 255, 255, ${0.28 * wakeNorm})`);
          coreWakeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = coreWakeGrad;
          ctx.beginPath();
          ctx.moveTo(ballX - ballR * 0.24, ballY + 5);
          ctx.lineTo(ballX, ballY + wakeLen * 0.62);
          ctx.lineTo(ballX + ballR * 0.24, ballY + 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Dual-Layer Soft Shadow under the Ball (Diffused Directional Cast + Tight Contact AO)
        ctx.save();
        if (sinkP > 0.7) ctx.globalAlpha = 1 - ((sinkP - 0.7) / 0.3) * 0.9;
        const castX = ballX + 4.5;
        const castY = ballY + shadowOffset + 1;
        const castGrad = ctx.createRadialGradient(castX, castY, 2, castX, castY, ballR * 1.42);
        castGrad.addColorStop(0, 'rgba(1, 12, 5, 0.48)');
        castGrad.addColorStop(0.55, 'rgba(1, 12, 5, 0.22)');
        castGrad.addColorStop(1, 'rgba(1, 12, 5, 0)');
        ctx.fillStyle = castGrad;
        ctx.beginPath();
        ctx.ellipse(castX, castY, ballR * 1.42, ballR * 0.92, 0.08, 0, Math.PI * 2);
        ctx.fill();

        const aoGrad = ctx.createRadialGradient(ballX + 1.5, ballY + 3.5, 1, ballX + 1.5, ballY + 3.5, ballR * 0.92);
        aoGrad.addColorStop(0, 'rgba(0, 0, 0, 0.54)');
        aoGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.18)');
        aoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aoGrad;
        ctx.beginPath();
        ctx.ellipse(ballX + 1.5, ballY + 3.5, ballR * 0.92, ballR * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3D Glossy Spherical Urethane Cover Shading
        const ballGrad = ctx.createRadialGradient(
          ballX - ballR * 0.34,
          ballY - ballR * 0.36,
          ballR * 0.08,
          ballX,
          ballY,
          ballR
        );
        ballGrad.addColorStop(0, '#ffffff');
        ballGrad.addColorStop(0.42, '#f8fafc');
        ballGrad.addColorStop(0.76, '#cbd5e1');
        ballGrad.addColorStop(0.93, '#64748b');
        ballGrad.addColorStop(1, '#475569');
        ctx.fillStyle = ballGrad;
        ctx.beginPath();
        ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
        ctx.fill();

        // 3D Spherical-Projected Rotating Dimple Matrix
        const rollPhase = effectiveDepth * 0.55;
        for (let row = -3; row <= 3; row++) {
          for (let col = -3; col <= 3; col++) {
            const u = col * 0.28 + (row % 2) * 0.14;
            const rawV = ((row * 0.28 + rollPhase) % 1.68 + 1.68) % 1.68 - 0.84;
            const r2 = u * u + rawV * rawV;
            if (r2 < 0.72) {
              const zScale = Math.sqrt(Math.max(0.1, 1 - r2));
              const dx = u * ballR;
              const dy = rawV * ballR;
              ctx.fillStyle = `rgba(100, 116, 139, ${0.22 * zScale})`;
              ctx.beginPath();
              ctx.ellipse(ballX + dx, ballY + dy, 1.75 * zScale, 1.45 * zScale, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Subtle Emerald Turf Bounce-Light Rim along Lower-Right Underside
        ctx.save();
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ballX, ballY, ballR - 1.1, Math.PI * 0.12, Math.PI * 0.62);
        ctx.stroke();

        // Glossy Clear-Coat Dual Specular Highlights (primary crescent + pinpoint catchlight)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.beginPath();
        ctx.ellipse(ballX - ballR * 0.34, ballY - ballR * 0.36, ballR * 0.27, ballR * 0.15, -0.52, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.arc(ballX - ballR * 0.1, ballY - ballR * 0.52, ballR * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.restore();

        // 13. Drifting Soft Cloud Canopy Shadows across the Putting Green
        ctx.save();
        for (let ci = 0; ci < 3; ci++) {
          const cx = ((now * (0.012 + ci * 0.004) + ci * 340) % (W + 420)) - 210;
          const cy = H * (0.2 + ci * 0.32) + Math.sin(now * 0.0004 + ci) * 28;
          const cRx = 150 + ci * 45;
          const cRy = 72 + ci * 22;
          const cloudGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, cRx);
          cloudGrad.addColorStop(0, 'rgba(2, 16, 8, 0.20)');
          cloudGrad.addColorStop(0.65, 'rgba(2, 16, 8, 0.08)');
          cloudGrad.addColorStop(1, 'rgba(2, 16, 8, 0)');
          ctx.fillStyle = cloudGrad;
          ctx.beginPath();
          ctx.ellipse(cx, cy, cRx, cRy, -0.18, 0, Math.PI * 2);
          ctx.fill();
        }

        // 14. Floating Golden-Hour Sun Pollen Motes in the Breeze
        for (const mote of golfPollen) {
          const mx =
            ((mote.xFrac * W + now * (0.018 + mote.speed * 18) + Math.sin(now * 0.0012 + mote.phase) * 24) %
              W +
              W) %
            W;
          const my =
            ((mote.yFrac * H + Math.cos(now * 0.0009 + mote.phase) * 18) % H + H) % H;
          const shimmer = 0.24 + 0.30 * (0.5 + 0.5 * Math.sin(now * 0.004 + mote.phase));
          ctx.fillStyle = `rgba(254, 240, 138, ${shimmer})`;
          ctx.beginPath();
          ctx.arc(mx, my, mote.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        /* ================================================================== */
        /* AAA GTA 6 VICE-NEON, DYNAMIC BIOMES & 3D TUNNEL TURBINE RENDERER   */
        /* ================================================================== */
        const activeBiome =
          !isIdleMenu && (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg')
            ? effectiveDepth >= 400
              ? 3 // Hyperspace Warp
              : effectiveDepth >= 250
                ? 2 // Orbital Reentry
                : effectiveDepth >= 100
                  ? 1 // Storm Highway
                  : 0 // Vice-Neon Night
            : 0;

        const biomePrimaryRgb =
          activeBiome === 1
            ? '56, 189, 248'
            : activeBiome === 2
              ? '251, 146, 60'
              : activeBiome === 3
                ? '192, 132, 252'
                : theme.primaryRgb;
        const biomeHotRgb =
          activeBiome === 1
            ? '125, 211, 252'
            : activeBiome === 2
              ? '244, 63, 94'
              : activeBiome === 3
                ? '34, 211, 238'
                : theme.hotRgb;

        // 1. Multi-stop Dynamic Biome Sky & Asphalt Gradient
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        if (activeBiome === 1) {
          bgGrad.addColorStop(0, '#041024');
          bgGrad.addColorStop(0.45, '#081b38');
          bgGrad.addColorStop(1, '#030816');
        } else if (activeBiome === 2) {
          bgGrad.addColorStop(0, '#2a090d');
          bgGrad.addColorStop(0.45, '#1c0b16');
          bgGrad.addColorStop(1, '#08050d');
        } else if (activeBiome === 3) {
          bgGrad.addColorStop(0, '#12052b');
          bgGrad.addColorStop(0.45, '#09041c');
          bgGrad.addColorStop(1, '#03020d');
        } else {
          bgGrad.addColorStop(0, theme.bgTop);
          bgGrad.addColorStop(0.45, theme.bgMid);
          bgGrad.addColorStop(1, theme.bgBottom);
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // 1.2. Subtle Breathing Ambient Aurora Horizon Band (harmonizes gameplay with menu aurora)
        const auroraShiftX = W * (0.5 + Math.sin(now * 0.00035) * 0.16);
        const auroraGrad = ctx.createRadialGradient(
          auroraShiftX,
          H * 0.12,
          12,
          auroraShiftX,
          H * 0.18,
          Math.max(W, H) * 0.62
        );
        auroraGrad.addColorStop(0, `rgba(${biomePrimaryRgb}, 0.13)`);
        auroraGrad.addColorStop(0.45, `rgba(${biomeHotRgb}, 0.055)`);
        auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = auroraGrad;
        ctx.fillRect(0, 0, W, H * 0.72);

        // 1.5. Biome-Specific Atmospheric Layers (Storm Lightning, Orbital Horizon, Hyperspace Stars)
        if (activeBiome === 1) {
          // Subtle periodic distant lightning shimmer in upper storm sky
          const stormPulse = Math.pow(Math.max(0, Math.sin(now * 0.0042) * Math.sin(now * 0.019)), 6);
          if (stormPulse > 0.08) {
            ctx.fillStyle = `rgba(186, 230, 253, ${stormPulse * 0.16})`;
            ctx.fillRect(0, 0, W, H * 0.55);
          }
        } else if (activeBiome === 2) {
          // Incandescent Orbital Reentry Plasma Glow from Top Horizon
          const entryGrad = ctx.createRadialGradient(W / 2, -20, 20, W / 2, 0, Math.max(W, H) * 0.72);
          entryGrad.addColorStop(0, `rgba(251, 146, 60, ${0.34 + speedNorm * 0.18})`);
          entryGrad.addColorStop(0.45, 'rgba(244, 63, 94, 0.16)');
          entryGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = entryGrad;
          ctx.fillRect(0, 0, W, H);
        } else if (activeBiome === 3) {
          // Hyperspace Warp Radial Starfield Streaming Outward from Horizon
          const vpX = W / 2;
          const vpY = reticleY * 0.55;
          const maxDist = Math.hypot(W, H) * 0.72;
          ctx.save();
          ctx.lineCap = 'round';
          for (const star of warpStars) {
            const t = (star.phase + now * 0.00055 * star.speed * (1 + speedNorm * 2.4)) % 1;
            const r1 = t * t * maxDist;
            const r2 = Math.min(maxDist, r1 + 14 + t * (44 + speedNorm * 70));
            const sx1 = vpX + Math.cos(star.angle) * r1;
            const sy1 = vpY + Math.sin(star.angle) * r1;
            const sx2 = vpX + Math.cos(star.angle) * r2;
            const sy2 = vpY + Math.sin(star.angle) * r2;
            ctx.strokeStyle = `rgba(${star.hue}, ${Math.min(0.9, t * 1.15)})`;
            ctx.lineWidth = 0.8 + t * 2.1;
            ctx.beginPath();
            ctx.moveTo(sx1, sy1);
            ctx.lineTo(sx2, sy2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 1.8. Far-Parallax Depth Silhouettes & Soft Atmospheric Light Columns (0.08x-0.16x depth)
        ctx.save();
        for (const col of parallaxPillars) {
          const px =
            col.side < 0
              ? Math.max(4, trackLeft * (1 - col.offsetFrac) - col.w)
              : Math.min(W - col.w - 4, trackRight + (W - trackRight) * col.offsetFrac);
          const py = ((col.yOffset + effectiveDepth * PIXELS_PER_CM * col.parallax) % (H + col.h * 2)) - col.h;
          ctx.fillStyle = `rgba(${biomePrimaryRgb}, ${col.alpha * (1 + speedNorm * 0.7)})`;
          ctx.fillRect(px, py, col.w, col.h);
          // Crisp vertical rim light edge facing track center
          ctx.fillStyle = `rgba(${biomeHotRgb}, ${col.alpha * 1.8})`;
          ctx.fillRect(col.side < 0 ? px + col.w - 1.5 : px, py, 1.5, col.h);
        }
        ctx.restore();

        // 2. Parallax Atmospheric Bokeh Light Field (Cached offscreen glow sprites in additive mode — zero per-orb gradient allocs)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const orb of bokehOrbs) {
          const ox = orb.xFrac * W;
          const oy =
            ((orb.yOffset + effectiveDepth * PIXELS_PER_CM * orb.parallax) % (H + 180)) - 90;
          const orbRgb =
            orb.hueShift === 0
              ? biomePrimaryRgb
              : orb.hueShift === 1
                ? biomeHotRgb
                : '168, 85, 247';
          const sprite = getGlowSprite(orbRgb);
          const r = orb.radius;
          ctx.globalAlpha = Math.min(0.45, orb.alpha * (1 + speedNorm * 0.9));
          ctx.drawImage(sprite, ox - r, oy - r, r * 2, r * 2);
        }
        ctx.restore();

        // 3. Vice-Neon / Biome Horizon Bloom at Reticle
        const horizonBloom = ctx.createRadialGradient(
          W / 2,
          reticleY,
          10,
          W / 2,
          reticleY,
          Math.max(W, H) * 0.56
        );
        horizonBloom.addColorStop(
          0,
          `rgba(${speedNorm > 0.58 ? biomeHotRgb : biomePrimaryRgb}, ${0.20 + speedNorm * 0.24})`
        );
        horizonBloom.addColorStop(
          0.42,
          `rgba(${biomePrimaryRgb}, ${0.06 + speedNorm * 0.1})`
        );
        horizonBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = horizonBloom;
        ctx.fillRect(0, 0, W, H);

        // 4. 3D Perspective Vanishing-Point Grid Outside & Inside Corridor
        const gridSpacing = 44;
        const gridScroll = (effectiveDepth * PIXELS_PER_CM) % gridSpacing;
        ctx.strokeStyle = `rgba(${biomePrimaryRgb}, ${0.055 + speedNorm * 0.06})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let y = -gridSpacing + gridScroll; y < H + gridSpacing; y += gridSpacing) {
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
        }
        // Perspective radial depth lines converging toward center horizon
        for (const xFrac of [-0.9, -0.6, -0.35, 0.35, 0.6, 0.9]) {
          ctx.moveTo(W / 2 + xFrac * trackWidth * 0.5, 0);
          ctx.lineTo(W / 2 + xFrac * W * 0.85, H);
        }
        ctx.stroke();

        // 5. 3K Carbon-Fiber Weave Corridor Deck & Wet-Asphalt Reflective Floor Streaks
        ctx.fillStyle = theme.railTint;
        ctx.fillRect(trackLeft, 0, trackWidth, H);

        if (carbonPattern) {
          ctx.save();
          const carbonShift = (effectiveDepth * PIXELS_PER_CM) % 16;
          ctx.translate(trackLeft, carbonShift);
          ctx.fillStyle = carbonPattern;
          ctx.fillRect(0, -carbonShift - 16, trackWidth, H + 32);
          ctx.restore();
        }

        // Anisotropic Wet-Asphalt Specular Floor Reflection & Dual Neon Rail Mirror Streaks
        const activeTrackRgb = speedNorm > 0.62 ? biomeHotRgb : biomePrimaryRgb;
        const asphaltSheen = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
        asphaltSheen.addColorStop(0, `rgba(${activeTrackRgb}, ${0.18 + speedNorm * 0.12})`);
        asphaltSheen.addColorStop(0.08, `rgba(${biomePrimaryRgb}, 0.05)`);
        asphaltSheen.addColorStop(0.22, 'rgba(255, 255, 255, 0.012)');
        asphaltSheen.addColorStop(
          0.5,
          `rgba(${activeTrackRgb}, ${0.075 + speedNorm * 0.14})`
        );
        asphaltSheen.addColorStop(0.78, 'rgba(255, 255, 255, 0.012)');
        asphaltSheen.addColorStop(0.92, `rgba(${biomePrimaryRgb}, 0.05)`);
        asphaltSheen.addColorStop(1, `rgba(${activeTrackRgb}, ${0.18 + speedNorm * 0.12})`);
        ctx.fillStyle = asphaltSheen;
        ctx.fillRect(trackLeft, 0, trackWidth, H);


        // Scrolling Wet-Floor Specular Reflection Streaks (mirroring rails & overhead lighting)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const streakPeriod = 156;
        const floorStreakScroll = (effectiveDepth * PIXELS_PER_CM * 1.15) % streakPeriod;
        const streakAlpha = 0.07 + speedNorm * 0.11;
        const streakLen = 58 + speedNorm * 72;
        const laneOffsets = [
          trackLeft + 14,
          trackLeft + trackWidth * 0.24,
          trackRight - trackWidth * 0.24,
          trackRight - 14,
        ];
        for (let li = 0; li < laneOffsets.length; li++) {
          const lx = laneOffsets[li];
          const isEdge = li === 0 || li === 3;
          const phaseOff = li * 43;
          for (let sy = -streakPeriod + ((floorStreakScroll + phaseOff) % streakPeriod); sy < H + streakPeriod; sy += streakPeriod) {
            const sg = ctx.createLinearGradient(0, sy, 0, sy + streakLen);
            sg.addColorStop(0, 'rgba(0, 0, 0, 0)');
            sg.addColorStop(0.45, `rgba(${isEdge ? activeTrackRgb : biomePrimaryRgb}, ${isEdge ? streakAlpha * 1.35 : streakAlpha * 0.85})`);
            sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sg;
            ctx.fillRect(lx - (isEdge ? 4 : 2), sy, isEdge ? 8 : 4, streakLen);
          }
        }
        ctx.restore();

        // 6. High-Speed Illuminated Racing Kerbs / Chevron Rumble Strips along Outer Edges
        const kerbBlockH = 36;
        const kerbScroll = (effectiveDepth * PIXELS_PER_CM) % (kerbBlockH * 2);
        const kerbW = 7;
        for (let ky = -kerbBlockH * 2 + kerbScroll; ky < H + kerbBlockH * 2; ky += kerbBlockH) {
          const kIdx = Math.round((ky - kerbScroll) / kerbBlockH);
          const isLit = kIdx % 2 === 0;
          ctx.fillStyle = isLit
            ? `rgba(${speedNorm > 0.62 ? theme.hotRgb : theme.primaryRgb}, ${0.34 + speedNorm * 0.44})`
            : 'rgba(15, 23, 42, 0.68)';
          ctx.fillRect(trackLeft - kerbW - 1, ky, kerbW, kerbBlockH - 2);
          ctx.fillRect(trackRight + 1, ky, kerbW, kerbBlockH - 2);
        }

        // Dual Neon Laser Guide Rails (3-pass fast additive optical bloom — zero shadowBlur cost)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const railRgb = speedNorm > 0.62 ? theme.hotRgb : theme.primaryRgb;
        // Pass 1: Wide soft outer bloom
        ctx.strokeStyle = `rgba(${railRgb}, ${0.14 + speedNorm * 0.16})`;
        ctx.lineWidth = 11 + speedNorm * 6;
        ctx.beginPath();
        ctx.moveTo(trackLeft, 0);
        ctx.lineTo(trackLeft, H);
        ctx.moveTo(trackRight, 0);
        ctx.lineTo(trackRight, H);
        ctx.stroke();
        // Pass 2: Medium vibrant neon tube
        ctx.strokeStyle = `rgba(${railRgb}, ${0.55 + speedNorm * 0.35})`;
        ctx.lineWidth = 3.0;
        ctx.stroke();
        // Pass 3: Crisp white-hot core filament
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 + speedNorm * 0.38})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();

        // 7. 4-RING 3D PRECISION TURBINE GYROSCOPE REACTOR DIAL
        const dialR = Math.min(trackWidth * 0.31, H * 0.2, 148);
        const dialRot = effectiveDepth * 0.09;
        ctx.save();
        ctx.translate(W / 2, reticleY);

        // Ring 1: Outer Segmented Telemetry Bezel & Degree Callouts
        ctx.beginPath();
        ctx.arc(0, 0, dialR + 22, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${theme.primaryRgb}, ${0.14 + speedNorm * 0.28})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Cardinal Bezel Notches & Live Mach Telemetry
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(${theme.primaryRgb}, ${0.42 + speedNorm * 0.35})`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const machVal = (effectiveVel * 0.088).toFixed(2);
        ctx.fillText(`MACH ${machVal}`, 0, -dialR - 31);
        ctx.fillText(`${Math.round(effectiveVel * 3)} CM/S`, 0, dialR + 31);

        // Ring 2: Main Brushed Titanium Turbine Housing
        ctx.beginPath();
        ctx.arc(0, 0, dialR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${theme.primaryRgb}, ${0.26 + speedNorm * 0.42})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Dual Volumetric Plasma Speed Gauge Arcs (fast 3-pass additive bloom — zero shadowBlur cost)
        if (speedNorm > 0.01) {
          const arcSpan = Math.PI * 0.76 * speedNorm;
          const arcRgb = speedNorm > 0.62 ? theme.hotRgb : theme.primaryRgb;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          // Outer soft halo
          ctx.strokeStyle = `rgba(${arcRgb}, 0.24)`;
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(0, 0, dialR + 10, Math.PI - arcSpan / 2, Math.PI + arcSpan / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, dialR + 10, -arcSpan / 2, arcSpan / 2);
          ctx.stroke();

          // Vibrant plasma core
          ctx.strokeStyle = `rgba(${arcRgb}, 0.92)`;
          ctx.lineWidth = 4.8;
          ctx.beginPath();
          ctx.arc(0, 0, dialR + 10, Math.PI - arcSpan / 2, Math.PI + arcSpan / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, dialR + 10, -arcSpan / 2, arcSpan / 2);
          ctx.stroke();

          // White-hot inner filament inside plasma arcs
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, dialR + 10, Math.PI - arcSpan / 2, Math.PI + arcSpan / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, dialR + 10, -arcSpan / 2, arcSpan / 2);
          ctx.stroke();
          ctx.restore();
        }

        // Ring 3: Rotating 36 Precision Turbine Rotor Ticks
        ctx.save();
        ctx.rotate(dialRot);
        for (let i = 0; i < 36; i++) {
          const ang = (i * Math.PI * 2) / 36;
          const isMajorTick = i % 3 === 0;
          const innerR = dialR - (isMajorTick ? 16 : 8);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * innerR, Math.sin(ang) * innerR);
          ctx.lineTo(Math.cos(ang) * (dialR - 2), Math.sin(ang) * (dialR - 2));
          ctx.strokeStyle = isMajorTick
            ? `rgba(${speedNorm > 0.62 ? theme.hotRgb : theme.primaryRgb}, ${0.58 + speedNorm * 0.42})`
            : 'rgba(148, 163, 184, 0.26)';
          ctx.lineWidth = isMajorTick ? 2.4 : 1.1;
          ctx.stroke();
        }
        ctx.restore();

        // Ring 4: Counter-Rotating Inner Gyroscope & Sub-Rotor
        ctx.save();
        ctx.rotate(-dialRot * 0.7);
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, dialR * 0.6, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${theme.primaryRgb}, ${0.22 + speedNorm * 0.3})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(dialRot * 1.35);
        ctx.setLineDash([4, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, dialR * 0.32, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${speedNorm > 0.62 ? theme.hotRgb : theme.primaryRgb}, ${0.24 + speedNorm * 0.38})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();

        ctx.restore();

        // 8. PCG TURBO TRACK ZONES (Boost Pads, Gravel, Wind Shear, Precision Gates)
        if (!isIdleMenu && st.mode === 'pcg') {
          for (const feat of st.pcgFeatures) {
            const yStart = reticleY - (feat.startDepth - effectiveDepth) * PIXELS_PER_CM;
            const yEnd = reticleY - (feat.endDepth - effectiveDepth) * PIXELS_PER_CM;
            if (yStart < -40 || yEnd > H + 40) continue;

            const topY = Math.min(yStart, yEnd);
            const bandH = Math.max(8, Math.abs(yStart - yEnd));
            ctx.fillStyle =
              feat.type === 'BOOST_PAD'
                ? 'rgba(34, 211, 238, 0.22)'
                : feat.type === 'GRAVEL_PATCH'
                  ? 'rgba(245, 158, 11, 0.24)'
                  : feat.type === 'WIND_SHEAR'
                    ? 'rgba(129, 140, 248, 0.20)'
                    : 'rgba(16, 185, 129, 0.22)';
            ctx.fillRect(trackLeft + 2, topY, trackWidth - 4, bandH);

            ctx.strokeStyle = feat.color;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(trackLeft + 2, topY, trackWidth - 4, bandH);

            if (feat.type === 'BOOST_PAD') {
              ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
              ctx.lineWidth = 2.4;
              for (let cy = topY + 24; cy < topY + bandH - 12; cy += 34) {
                ctx.beginPath();
                ctx.moveTo(W / 2 - 28, cy + 9);
                ctx.lineTo(W / 2, cy - 8);
                ctx.lineTo(W / 2 + 28, cy + 9);
                ctx.stroke();
              }
            } else if (feat.type === 'GRAVEL_PATCH') {
              ctx.fillStyle = 'rgba(251, 191, 36, 0.42)';
              for (let gx = trackLeft + 18; gx < trackRight - 18; gx += 26) {
                for (let gy = topY + 14; gy < topY + bandH - 10; gy += 20) {
                  ctx.fillRect(gx, gy, 4, 4);
                }
              }
            }

            ctx.fillStyle = feat.color;
            ctx.font = '800 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'left';
            const shortLabel =
              feat.type === 'BOOST_PAD'
                ? '⚡ BOOST +35%'
                : feat.type === 'GRAVEL_PATCH'
                  ? '⚠️ GRAVEL DRAG'
                  : feat.type === 'WIND_SHEAR'
                    ? '🌪️ TURBULENCE'
                    : '🎯 SPEED GATE';
            ctx.fillText(shortLabel, trackLeft + 14, topY + 18);
          }
        }

        // 9. Precision Ruler Tick Marks every 1 cm, major labeled every 10 cm
        const minCm = Math.max(0, Math.floor(effectiveDepth - (H - reticleY) / PIXELS_PER_CM) - 2);
        const maxCm = Math.ceil(effectiveDepth + reticleY / PIXELS_PER_CM) + 2;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        for (let cm = minCm; cm <= maxCm; cm++) {
          const y = reticleY - (cm - effectiveDepth) * PIXELS_PER_CM;
          const isMajor = cm % 10 === 0;
          const isMid = cm % 5 === 0 && !isMajor;
          const tickLen = isMajor ? 24 : isMid ? 13 : 6;

          ctx.strokeStyle = isMajor
            ? `rgba(${theme.primaryRgb}, 0.72)`
            : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = isMajor ? 1.8 : 1;
          ctx.beginPath();
          ctx.moveTo(trackLeft, y);
          ctx.lineTo(trackLeft + tickLen, y);
          ctx.moveTo(trackRight, y);
          ctx.lineTo(trackRight - tickLen, y);
          ctx.stroke();

          if (isMajor && cm > 0) {
            ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
            ctx.textAlign = 'left';
            ctx.fillText(`${cm} cm`, trackLeft + 30, y + 4);
          }
        }

        // 10. Target Line & Tolerance Band (Target / Daily / Endless Streak on Carbon Track)
        if (!isIdleMenu && (st.mode === 'target' || st.isDaily || st.mode === 'streak')) {
          const targetY = reticleY - (st.targetDepth - effectiveDepth) * PIXELS_PER_CM;
          if (targetY > -120 && targetY < H + 120) {
            const threshPct = st.mode === 'streak' ? st.streakThreshold : TARGET_HIT_THRESHOLD;
            const zoneDepth = st.targetDepth * ((100 - threshPct) / 100);
            const zoneH = Math.max(4, zoneDepth * PIXELS_PER_CM);
            const perfectHalfPx = TARGET_PERFECT_TOLERANCE_CM * PIXELS_PER_CM;

            const zoneGrad = ctx.createLinearGradient(0, targetY, 0, targetY + zoneH);
            zoneGrad.addColorStop(0, 'rgba(52, 211, 153, 0.34)');
            zoneGrad.addColorStop(1, 'rgba(52, 211, 153, 0.08)');
            ctx.fillStyle = zoneGrad;
            ctx.fillRect(trackLeft, targetY, trackWidth, zoneH);

            // ±2 mm (±0.2 cm) 100% bullseye sweet-spot band
            ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
            ctx.fillRect(trackLeft, targetY - perfectHalfPx, trackWidth, perfectHalfPx * 2);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
            ctx.lineWidth = 11;
            ctx.beginPath();
            ctx.moveTo(trackLeft, targetY);
            ctx.lineTo(trackRight, targetY);
            ctx.stroke();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = '#fbbf24';
            ctx.font = '800 12px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(
              `${langRef.current === 'es' ? 'META' : 'TARGET'} ${st.targetDepth.toFixed(1)} cm (±2mm = 100%)`,
              trackRight - 14,
              targetY - 9
            );
          }
        }

        // 11. PARTY MODE PREVIOUS PLAYERS' GHOST MARKERS ON CARBON TRACK
        const pr = partyRef.current;
        if (!isIdleMenu && pr.active && pr.scores.length > 0) {
          pr.scores.forEach((sc) => {
            const bCol = PARTY_BALL_COLORS[(sc.player - 1) % PARTY_BALL_COLORS.length];
            const py = reticleY - (sc.depth - effectiveDepth) * PIXELS_PER_CM;
            if (py >= -20 && py <= H + 20) {
              ctx.save();
              ctx.setLineDash([5, 5]);
              ctx.strokeStyle = bCol;
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(trackLeft + 12, py);
              ctx.lineTo(trackRight - 12, py);
              ctx.stroke();
              ctx.restore();

              ctx.fillStyle = bCol;
              ctx.font = '700 11px "JetBrains Mono", monospace';
              ctx.textAlign = 'right';
              ctx.fillText(`${sc.name} · ${sc.depth.toFixed(1)} cm`, trackRight - 16, py - 6);
            }
          });
        }

        // 11.5. Glowing 50 cm Milestone Laser Gates + Wet-Asphalt Specular Reflection (Distance modes)
        if (!isIdleMenu && (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg')) {
          const firstGate = Math.max(50, Math.floor((effectiveDepth - 20) / 50) * 50);
          for (let gCm = firstGate; gCm <= effectiveDepth + 75; gCm += 50) {
            if (gCm <= 0) continue;
            const gy = reticleY - (gCm - effectiveDepth) * PIXELS_PER_CM;
            if (gy > -30 && gy < H + 30) {
              // Wet-asphalt vertical specular reflection strip below the laser gate
              const gateRef = ctx.createLinearGradient(0, gy, 0, gy + 54);
              gateRef.addColorStop(0, `rgba(${biomePrimaryRgb}, 0.24)`);
              gateRef.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = gateRef;
              ctx.fillRect(trackLeft + 6, gy, trackWidth - 12, 54);

              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.setLineDash([12, 8]);
              ctx.strokeStyle = `rgba(${biomePrimaryRgb}, 0.24)`;
              ctx.lineWidth = 8;
              ctx.setLineDash([12, 8]);
              ctx.beginPath();
              ctx.moveTo(trackLeft + 10, gy);
              ctx.lineTo(trackRight - 10, gy);
              ctx.stroke();
              ctx.strokeStyle = `rgba(${biomePrimaryRgb}, 0.78)`;
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.restore();

              ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
              ctx.font = '800 10px "JetBrains Mono", monospace';
              ctx.textAlign = 'left';
              ctx.fillText(`GATE ${gCm} CM`, trackLeft + 16, gy - 6);
            }
          }
        }

        // 12. Personal Best Laser Line (Distance modes)
        if (
          !isIdleMenu &&
          st.personalBestMark > 5 &&
          (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg')
        ) {
          const pbY = reticleY - (st.personalBestMark - effectiveDepth) * PIXELS_PER_CM;
          if (pbY > -40 && pbY < H + 40) {
            ctx.save();
            ctx.setLineDash([8, 6]);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(trackLeft, pbY);
            ctx.lineTo(trackRight, pbY);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = '#fbbf24';
            ctx.font = '800 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`★ PB ${st.personalBestMark.toFixed(1)} cm`, trackRight - 14, pbY - 6);
          }
        }

        // 13. Deep-Link Challenger Ghost Line on Track
        const ch = activeChallengeRef.current;
        if (
          !isIdleMenu &&
          ch &&
          ch.mode === st.mode &&
          (st.mode === 'dive' || st.mode === 'time' || st.mode === 'pcg')
        ) {
          const chY = reticleY - (ch.score - effectiveDepth) * PIXELS_PER_CM;
          if (chY > -40 && chY < H + 40) {
            ctx.save();
            ctx.setLineDash([10, 5]);
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(trackLeft, chY);
            ctx.lineTo(trackRight, chY);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = '#fda4af';
            ctx.font = '800 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'left';
            ctx.fillText(
              `⚔️ RIVAL · ${ch.challengerName.toUpperCase()} (${ch.score.toFixed(1)} cm)`,
              trackLeft + 14,
              chY - 7
            );
          }
        }

        // 14. Live Ghost AI Rival Line on Carbon Track
        if (!isIdleMenu && st.isVersusAi) {
          const g = ghostRef.current.getState();
          const ghostY = reticleY - (g.depth - effectiveDepth) * PIXELS_PER_CM;
          if (ghostY > -40 && ghostY < H + 40) {
            ctx.save();
            ctx.setLineDash([6, 4]);
            ctx.strokeStyle = '#a78bfa';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(trackLeft, ghostY);
            ctx.lineTo(trackRight, ghostY);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = '#c4b5fd';
            ctx.font = '800 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'left';
            ctx.fillText(
              `👻 GHOST AI (${st.aiDifficulty.toUpperCase()}) · ${g.depth.toFixed(1)} cm`,
              trackLeft + 14,
              ghostY - 7
            );
          }
        }

        // 15. Clean Razor-Tapered Velocity Warp Speed Lines (outer-biased for pristine track clarity)
        if (effectiveVel > 2) {
          const slVelNorm = Math.min(1, effectiveVel / 22);
          const slRgb = speedNorm > 0.62 ? biomeHotRgb : biomePrimaryRgb;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let si = 0; si < st.speedLines.length; si++) {
            const sl = st.speedLines[si];
            sl.y += (4.5 + effectiveVel * 0.82) * sl.speedMul * frameScale;
            if (sl.y > H + sl.len * 2) {
              sl.y = -sl.len * 1.5;
              // Keep center corridor clean while filling peripheral edges cleanly
              const edgeBias = Math.random();
              if (edgeBias < 0.72 && trackLeft > 14) {
                sl.x =
                  Math.random() < 0.5
                    ? Math.random() * (trackLeft + 26)
                    : trackRight - 26 + Math.random() * (W - trackRight + 26);
              } else {
                sl.x = Math.random() * W;
              }
            }
            const streakLen = sl.len * Math.min(2.6, 0.55 + effectiveVel / 22);
            const alpha = sl.alpha * slVelNorm * 0.88;
            const halfW = 0.75 + speedNorm * 0.85;
            // Tapered needle streak: soft transparent tail -> crisp bright head
            ctx.fillStyle = `rgba(${slRgb}, ${alpha * 0.65})`;
            ctx.beginPath();
            ctx.moveTo(sl.x, sl.y);
            ctx.lineTo(sl.x + halfW, sl.y + streakLen * 0.88);
            ctx.lineTo(sl.x, sl.y + streakLen);
            ctx.lineTo(sl.x - halfW, sl.y + streakLen * 0.88);
            ctx.closePath();
            ctx.fill();

            // Subtle white glint at leading tip at higher speeds
            if (speedNorm > 0.35 && si % 2 === 0) {
              ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.75})`;
              ctx.fillRect(sl.x - 0.6, sl.y + streakLen * 0.78, 1.2, streakLen * 0.22);
            }
          }
          ctx.restore();
        }

        // 15.5. 3D Overhead Perspective Tunnel Arches (Wipeout / GTA Velocity Gantries)
        const archCount = 5;
        const archCycle = (effectiveDepth * 0.085) % 1;
        const vpYArch = reticleY * 0.22;
        ctx.save();
        for (let ai = 0; ai < archCount; ai++) {
          const rawZ = (ai / archCount + archCycle) % 1; // 0 = far horizon, 1 = flying overhead
          const z = Math.pow(rawZ, 2.2); // perspective depth acceleration
          if (z < 0.02) continue;

          const archAlpha = Math.sin(rawZ * Math.PI) * (0.14 + speedNorm * 0.34);
          const halfSpan = trackWidth * 0.36 + z * (W * 0.44);
          const archY = vpYArch + z * (H * 0.96 - vpYArch);
          const archRise = 26 + z * 115;
          const archRgb = speedNorm > 0.62 ? biomeHotRgb : biomePrimaryRgb;

          // Wet-asphalt specular reflection strip cast by overhead gantry
          const gRef = ctx.createLinearGradient(0, archY, 0, archY + 34 * z);
          gRef.addColorStop(0, `rgba(${archRgb}, ${archAlpha * 0.38})`);
          gRef.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = gRef;
          ctx.fillRect(trackLeft + 4, archY, trackWidth - 8, 34 * z);

          // 3D Trapezoidal Overhead Neon Gantry Frame (additive glow feel)
          ctx.strokeStyle = `rgba(${archRgb}, ${archAlpha * 0.38})`;
          ctx.lineWidth = 4.2 + z * 5.2;
          ctx.beginPath();
          ctx.moveTo(W / 2 - halfSpan, archY + 20 * z);
          ctx.lineTo(W / 2 - halfSpan * 0.78, archY - archRise);
          ctx.lineTo(W / 2 + halfSpan * 0.78, archY - archRise);
          ctx.lineTo(W / 2 + halfSpan, archY + 20 * z);
          ctx.stroke();

          ctx.strokeStyle = `rgba(${archRgb}, ${archAlpha})`;
          ctx.lineWidth = 1.2 + z * 2.8;
          ctx.stroke();

          // Bright white-hot top ceiling LED tube
          ctx.strokeStyle = `rgba(255, 255, 255, ${archAlpha * 0.78})`;
          ctx.lineWidth = 0.8 + z * 1.4;
          ctx.beginPath();
          ctx.moveTo(W / 2 - halfSpan * 0.42, archY - archRise);
          ctx.lineTo(W / 2 + halfSpan * 0.42, archY - archRise);
          ctx.stroke();
        }
        ctx.restore();

        // 15.8. Biome Foreground Weather Particles (Storm Rain Streaks / Orbital Rising Embers)
        if (activeBiome === 1) {
          ctx.save();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
          ctx.lineWidth = 1.2;
          for (const drop of rainStreaks) {
            const rx = (drop.xFrac * W + now * 0.16) % W;
            const ry = ((drop.yOffset + now * (0.85 + speedNorm * 1.2) * drop.speed) % (H + 60)) - 30;
            ctx.globalAlpha = drop.alpha * (0.7 + speedNorm * 0.6);
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 4, ry + drop.len * (1 + speedNorm * 0.9));
            ctx.stroke();
          }
          ctx.restore();
        } else if (activeBiome === 2) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const emberSprite = getGlowSprite('251, 146, 60');
          for (const emb of orbitalEmbers) {
            const ex =
              ((emb.xFrac * W + Math.sin(now * 0.003 + emb.yOffset) * 26 + emb.drift * 14) % W + W) % W;
            const ey =
              H - (((emb.yOffset + now * (0.28 + speedNorm * 0.5) * emb.speed) % (H + 40)) - 20);
            const haloR = emb.size * 4.2;
            ctx.globalAlpha = 0.48;
            ctx.drawImage(emberSprite, ex - haloR, ey - haloR, haloR * 2, haloR * 2);
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = emb.size > 2.8 ? '#fef08a' : '#fdba74';
            ctx.beginPath();
            ctx.arc(ex, ey, emb.size * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 16. Center Player Laser Horizon, Reactive Plasma Afterburner, Anamorphic Flare & Glossy Prism Core
        ctx.save();
        const activeLaserRgb = speedNorm > 0.62 ? biomeHotRgb : biomePrimaryRgb;

        // Reactive Hypercar Plasma Afterburner Plume trailing behind the central core
        if (effectiveVel > 2.5) {
          const jetNorm = Math.min(1, effectiveVel / 70);
          const jetLen = 36 + jetNorm * 145 + Math.sin(now * 0.09) * (6 + jetNorm * 14);
          const jetHalfW = 7 + jetNorm * 15;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          // Outer Volumetric Exhaust Cone
          const jetGrad = ctx.createLinearGradient(W / 2, reticleY + 6, W / 2, reticleY + 6 + jetLen);
          jetGrad.addColorStop(0, `rgba(255, 255, 255, ${0.78 + jetNorm * 0.18})`);
          jetGrad.addColorStop(0.22, `rgba(${activeLaserRgb}, ${0.58 + jetNorm * 0.30})`);
          jetGrad.addColorStop(0.65, `rgba(${biomeHotRgb}, ${0.22 + jetNorm * 0.18})`);
          jetGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = jetGrad;
          ctx.beginPath();
          ctx.moveTo(W / 2 - jetHalfW, reticleY + 6);
          ctx.quadraticCurveTo(W / 2 - jetHalfW * 0.55, reticleY + 6 + jetLen * 0.6, W / 2, reticleY + 6 + jetLen);
          ctx.quadraticCurveTo(W / 2 + jetHalfW * 0.55, reticleY + 6 + jetLen * 0.6, W / 2 + jetHalfW, reticleY + 6);
          ctx.closePath();
          ctx.fill();

          // White-Hot Supersonic Mach Shock Diamonds inside Exhaust Plume
          const shockCount = Math.min(4, 1 + Math.floor(jetNorm * 3.8));
          for (let si = 0; si < shockCount; si++) {
            const sy = reticleY + 18 + si * (20 + jetNorm * 12) + ((now * 0.14) % 10);
            const sr = Math.max(2, (5.5 - si * 1.1) * (0.7 + jetNorm * 0.5));
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.18, 0.72 - si * 0.16)})`;
            ctx.beginPath();
            ctx.moveTo(W / 2, sy - sr * 1.4);
            ctx.lineTo(W / 2 + sr, sy);
            ctx.lineTo(W / 2, sy + sr * 1.4);
            ctx.lineTo(W / 2 - sr, sy);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Anamorphic Horizontal Lens Flare & Fast 3-Pass Additive Laser Horizon (zero shadowBlur cost)
        ctx.globalCompositeOperation = 'lighter';
        const flareW = Math.min(W * 0.92, trackWidth * (0.78 + speedNorm * 0.55));
        const flareGrad = ctx.createLinearGradient(W / 2 - flareW / 2, reticleY, W / 2 + flareW / 2, reticleY);
        flareGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        flareGrad.addColorStop(0.32, `rgba(${activeLaserRgb}, ${0.14 + speedNorm * 0.24})`);
        flareGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.52 + speedNorm * 0.42})`);
        flareGrad.addColorStop(0.68, `rgba(${activeLaserRgb}, ${0.14 + speedNorm * 0.24})`);
        flareGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = flareGrad;
        ctx.fillRect(W / 2 - flareW / 2, reticleY - (2.2 + speedNorm * 3.2), flareW, 4.4 + speedNorm * 6.4);

        // Laser Horizon Bloom Pass + Crisp Core Pass
        ctx.strokeStyle = `rgba(${activeLaserRgb}, ${0.24 + speedNorm * 0.22})`;
        ctx.lineWidth = 9 + speedNorm * 6;
        ctx.beginPath();
        ctx.moveTo(trackLeft + 10, reticleY);
        ctx.lineTo(trackRight - 10, reticleY);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${activeLaserRgb}, 0.88)`;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Cached Radial Core Halo Aura
        const coreSprite = getGlowSprite(activeLaserRgb);
        const coreAuraR = 30 + speedNorm * 20;
        ctx.globalAlpha = 0.52 + speedNorm * 0.28;
        ctx.drawImage(coreSprite, W / 2 - coreAuraR, reticleY - coreAuraR, coreAuraR * 2, coreAuraR * 2);

        // Glossy Faceted Diamond Energy Core
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        const coreR = 9.5 + speedNorm * 1.4;
        const coreGrad = ctx.createLinearGradient(W / 2 - coreR, reticleY - coreR, W / 2 + coreR, reticleY + coreR);
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.55, '#e0f2fe');
        coreGrad.addColorStop(1, `rgb(${activeLaserRgb})`);
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.moveTo(W / 2, reticleY - coreR);
        ctx.lineTo(W / 2 + coreR, reticleY);
        ctx.lineTo(W / 2, reticleY + coreR);
        ctx.lineTo(W / 2 - coreR, reticleY);
        ctx.closePath();
        ctx.fill();

        // Specular Top-Left Prism Facet Highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.moveTo(W / 2, reticleY - coreR + 1.2);
        ctx.lineTo(W / 2 + coreR * 0.42, reticleY - 1.2);
        ctx.lineTo(W / 2, reticleY - 1.2);
        ctx.lineTo(W / 2 - coreR * 0.72, reticleY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. SHOCKWAVE DISTORTION RINGS (fast 2-pass additive bloom — zero shadowBlur cost)
      if (st.shockwaves.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const sw of st.shockwaves) {
          const a = Math.max(0, sw.alpha);
          // Outer soft halo ring
          ctx.globalAlpha = a * 0.34;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth * 3.4;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp luminous shock ring
          ctx.globalAlpha = a * 0.92;
          ctx.lineWidth = sw.lineWidth;
          ctx.stroke();

          // Subtle white inner leading crest
          ctx.globalAlpha = a * 0.52;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1, sw.lineWidth * 0.4);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. KINETIC TOUCH TRAIL (Silky 2-pass additive fading ribbon — zero shadowBlur loop bottleneck)
      if (st.trailPoints.length > 1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const len = st.trailPoints.length;
        for (let i = 1; i < len; i++) {
          const p0 = st.trailPoints[i - 1];
          const p1 = st.trailPoints[i];
          const ratio = i / len;
          const easeRatio = ratio * ratio;
          const baseAlpha = Math.max(0, p1.alpha) * easeRatio;
          if (baseAlpha <= 0.01) continue;

          const col = trail.rainbow
            ? `hsl(${(now * 0.35 + i * 24) % 360}, 95%, 65%)`
            : trail.colorEnd;

          // Pass 1: Wide soft outer plasma bloom
          ctx.strokeStyle = col;
          ctx.globalAlpha = baseAlpha * 0.32;
          ctx.lineWidth = 4 + ratio * 18;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Pass 2: Vibrant tapered mid body
          ctx.globalAlpha = baseAlpha * 0.78;
          ctx.lineWidth = 1.8 + ratio * 7.5;
          ctx.stroke();

          // Pass 3: Silky white-hot specular inner filament
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = baseAlpha * 0.65;
          ctx.lineWidth = Math.max(0.8, ratio * 2.8);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. REFINED ADDITIVE GLOW IMPACT PARTICLES (Fewer, cleaner, luminous halo + crisp spark core)
      if (st.particles.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (const p of st.particles) {
          const lifeEase = Math.max(0, p.life);
          const alpha = lifeEase * lifeEase;
          if (alpha <= 0.01) continue;

          // Cached soft additive glow halo behind each spark
          const haloSprite = getGlowSprite(p.color);
          const haloR = (p.size * 3.8 + 4) * (0.5 + 0.5 * lifeEase);
          ctx.globalAlpha = alpha * 0.55;
          ctx.drawImage(haloSprite, p.x - haloR, p.y - haloR, haloR * 2, haloR * 2);

          // Sleek tapered kinetic streak
          ctx.globalAlpha = alpha * 0.92;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.1, p.size * lifeEase * 0.85);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 1.9, p.y - p.vy * 1.9);
          ctx.stroke();

          // Bright white-hot specular core pinpoint
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.9, p.size * lifeEase * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. 3D TUMBLING CELEBRATION CONFETTI RIBBONS
      if (st.confetti.length > 0) {
        for (const c of st.confetti) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, c.alpha);
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.color;
          const scaleX = Math.cos(c.rot * 2);
          ctx.fillRect((-c.w / 2) * scaleX, -c.h / 2, c.w * scaleX, c.h);
          ctx.restore();
        }
      }

      // 7. HIGH-SPEED ANIMATED CHROMATIC ABERRATION (> 65 cm/s) & IMPACT FLASH
      const liveSpeedCmS = Math.abs(st.velocity) * 3.0;
      if (liveSpeedCmS > 65) {
        const caNorm = Math.min(1, (liveSpeedCmS - 65) / 145);
        const caPulse = 0.82 + 0.18 * Math.sin(now * 0.026);
        const caAlpha = (0.14 + caNorm * 0.34) * caPulse;
        const shiftPx = (3.5 + caNorm * 15) * caPulse;
        const jitterX = Math.sin(now * 0.052) * (1.2 + caNorm * 3.2);
        const jitterY = Math.cos(now * 0.041) * (1.0 + caNorm * 2.4);
        const edgeBand = Math.max(48, W * (0.11 + caNorm * 0.07));

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Left & Right Red/Magenta Channel Dispersion
        const redLeftGrad = ctx.createLinearGradient(0, 0, edgeBand + shiftPx, 0);
        redLeftGrad.addColorStop(0, `rgba(255, 24, 78, ${caAlpha * 0.95})`);
        redLeftGrad.addColorStop(0.45, `rgba(255, 24, 78, ${caAlpha * 0.42})`);
        redLeftGrad.addColorStop(1, 'rgba(255, 24, 78, 0)');
        ctx.fillStyle = redLeftGrad;
        ctx.fillRect(0, 0, edgeBand + shiftPx, H);

        const redRightGrad = ctx.createLinearGradient(W, 0, W - (edgeBand - shiftPx * 0.5), 0);
        redRightGrad.addColorStop(0, `rgba(255, 24, 78, ${caAlpha * 0.55})`);
        redRightGrad.addColorStop(1, 'rgba(255, 24, 78, 0)');
        ctx.fillStyle = redRightGrad;
        ctx.fillRect(W - (edgeBand - shiftPx * 0.5), 0, edgeBand, H);

        // Right & Left Cyan Channel Dispersion (Opposing Lateral Shift)
        const cyanRightGrad = ctx.createLinearGradient(W, 0, W - (edgeBand + shiftPx), 0);
        cyanRightGrad.addColorStop(0, `rgba(0, 238, 255, ${caAlpha * 0.95})`);
        cyanRightGrad.addColorStop(0.45, `rgba(0, 238, 255, ${caAlpha * 0.42})`);
        cyanRightGrad.addColorStop(1, 'rgba(0, 238, 255, 0)');
        ctx.fillStyle = cyanRightGrad;
        ctx.fillRect(W - (edgeBand + shiftPx), 0, edgeBand + shiftPx, H);

        const cyanLeftGrad = ctx.createLinearGradient(0, 0, edgeBand - shiftPx * 0.5, 0);
        cyanLeftGrad.addColorStop(0, `rgba(0, 238, 255, ${caAlpha * 0.55})`);
        cyanLeftGrad.addColorStop(1, 'rgba(0, 238, 255, 0)');
        ctx.fillStyle = cyanLeftGrad;
        ctx.fillRect(0, 0, edgeBand, H);

        // Offset Radial Lens Fringe (Red shifted (-shiftPx, -jitterY), Cyan shifted (+shiftPx, +jitterY))
        const outerR = Math.hypot(W * 0.5, H * 0.5);
        const innerR = outerR * (0.64 - caNorm * 0.1);

        const redRadial = ctx.createRadialGradient(
          W * 0.5 - shiftPx - jitterX,
          H * 0.5 - jitterY,
          innerR,
          W * 0.5 - shiftPx - jitterX,
          H * 0.5 - jitterY,
          outerR
        );
        redRadial.addColorStop(0, 'rgba(255, 20, 70, 0)');
        redRadial.addColorStop(0.72, `rgba(255, 20, 70, ${caAlpha * 0.25})`);
        redRadial.addColorStop(1, `rgba(255, 20, 70, ${caAlpha * 0.78})`);
        ctx.fillStyle = redRadial;
        ctx.fillRect(0, 0, W, H);

        const cyanRadial = ctx.createRadialGradient(
          W * 0.5 + shiftPx + jitterX,
          H * 0.5 + jitterY,
          innerR,
          W * 0.5 + shiftPx + jitterX,
          H * 0.5 + jitterY,
          outerR
        );
        cyanRadial.addColorStop(0, 'rgba(0, 240, 255, 0)');
        cyanRadial.addColorStop(0.72, `rgba(0, 240, 255, ${caAlpha * 0.25})`);
        cyanRadial.addColorStop(1, `rgba(0, 240, 255, ${caAlpha * 0.78})`);
        ctx.fillStyle = cyanRadial;
        ctx.fillRect(0, 0, W, H);

        // Animated RGB-Split Edge Warp Streaks
        const streakCount = 8;
        const streakTravel = (now * (0.65 + caNorm * 1.1)) % H;
        ctx.lineCap = 'round';
        for (let i = 0; i < streakCount; i++) {
          const isLeft = i % 2 === 0;
          const seed = (i * 137.5) % 1;
          const baseX = isLeft
            ? 8 + (i * 11) % Math.max(18, edgeBand * 0.65)
            : W - 8 - ((i * 11) % Math.max(18, edgeBand * 0.65));
          const yPos = ((i * (H / streakCount)) + streakTravel) % (H + 140) - 70;
          const len = 45 + caNorm * 95 + (seed * 35);

          // Red channel streak
          ctx.strokeStyle = `rgba(255, 28, 82, ${caAlpha * 0.85})`;
          ctx.lineWidth = 1.6 + caNorm * 1.4;
          ctx.beginPath();
          ctx.moveTo(baseX - shiftPx * 0.45, yPos);
          ctx.lineTo(baseX - shiftPx * 0.45, yPos + len);
          ctx.stroke();

          // Cyan channel streak (split horizontally & vertically)
          ctx.strokeStyle = `rgba(0, 242, 255, ${caAlpha * 0.85})`;
          ctx.beginPath();
          ctx.moveTo(baseX + shiftPx * 0.45, yPos + 4);
          ctx.lineTo(baseX + shiftPx * 0.45, yPos + len + 4);
          ctx.stroke();
        }

        ctx.restore();
      }

      if (st.flashAlpha > 0.01) {
        ctx.fillStyle = st.flashColor;
        ctx.globalAlpha = st.flashAlpha;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      // 8. ON-CANVAS DIEGETIC TELEMETRY, COMBO & FLOATING CALLOUTS
      if (!isIdleMenu && st.isPlaying) {
        // Diegetic Target Proximity Delta Tag right beside reticle/ball
        if ((st.mode === 'target' || st.isDaily || st.mode === 'streak') && st.hasStarted) {
          const delta = parseFloat((st.depth - st.targetDepth).toFixed(1));
          if (Math.abs(delta) <= 12) {
            const isDeadOn = Math.abs(delta) <= TARGET_PERFECT_TOLERANCE_CM;
            const isOver = delta > TARGET_PERFECT_TOLERANCE_CM;
            ctx.save();
            ctx.font = '800 13px "JetBrains Mono", monospace';
            ctx.textAlign = 'left';
            ctx.fillStyle = isOver ? '#fb7185' : isDeadOn ? '#fbbf24' : '#34d399';
            const tagText = isDeadOn
              ? langRef.current === 'es'
                ? '★ ¡CLAVADO!'
                : '★ DEAD-ON!'
              : `${delta > 0 ? '+' : ''}${delta.toFixed(1)} cm`;
            ctx.fillText(tagText, W / 2 + 28, reticleY + 5);
            ctx.restore();
          }
        }

        // Sprint 15s Live Rhythm Flow Combo Badge & Final 3-2-1 Dramatic Watermark
        if (st.mode === 'time' && st.hasStarted) {
          if (st.sprintCombo >= 3) {
            const comboPulse = 1 + Math.sin(now * 0.025) * 0.08;
            ctx.save();
            ctx.translate(W / 2, reticleY + 82);
            ctx.scale(comboPulse, comboPulse);
            ctx.textAlign = 'center';
            ctx.font = '900 16px "JetBrains Mono", monospace';
            ctx.fillStyle = st.sprintCombo >= 10 ? '#f0abfc' : '#22d3ee';
            ctx.shadowColor = st.sprintCombo >= 10 ? '#e879f9' : '#22d3ee';
            ctx.shadowBlur = 14;
            ctx.fillText(`⚡ FLOW ×${st.sprintCombo}`, 0, 0);
            ctx.restore();
          }
          if (st.timeLeft > 0 && st.timeLeft <= 3.0) {
            const countNum = Math.ceil(st.timeLeft);
            const frac = st.timeLeft - Math.floor(st.timeLeft);
            const wmScale = 1 + frac * 0.35;
            ctx.save();
            ctx.translate(W / 2, reticleY);
            ctx.scale(wmScale, wmScale);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '900 130px "Outfit", system-ui, sans-serif';
            ctx.fillStyle = `rgba(244, 63, 94, ${0.12 + frac * 0.16})`;
            ctx.fillText(String(countNum), 0, 0);
            ctx.restore();
          }
        }
      }

      if (st.activeFeatureBanner && now < st.activeFeatureBanner.until) {
        ctx.textAlign = 'center';
        ctx.fillStyle = st.activeFeatureBanner.color;
        // Shrink to fit: long feedback lines (e.g. depth + aim correction)
        // must never spill past the screen edges.
        let bannerFontPx = 18;
        ctx.font = `800 ${bannerFontPx}px "JetBrains Mono", monospace`;
        const bannerW = ctx.measureText(st.activeFeatureBanner.text).width;
        if (bannerW > W - 20) {
          bannerFontPx = Math.max(11, Math.floor((bannerFontPx * (W - 20)) / bannerW));
          ctx.font = `800 ${bannerFontPx}px "JetBrains Mono", monospace`;
        }
        ctx.fillText(st.activeFeatureBanner.text, W / 2, reticleY - 52);
      }

      if (st.streakBanner && now < st.streakBanner.until) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fbbf24';
        ctx.font = '900 28px "Outfit", system-ui, sans-serif';
        ctx.fillText(st.streakBanner.text, W / 2, reticleY - 68);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 13px "JetBrains Mono", monospace';
        ctx.fillText(st.streakBanner.sub, W / 2, reticleY - 40);
      }

      ctx.restore();

      // 9. SYNC REACT HUD AT ~20Hz
      if (st.isPlaying && now - lastHudSync > 48) {
        lastHudSync = now;
        const g = st.isVersusAi ? ghostRef.current.getState() : null;
        const pr = partyRef.current;
        setHud({
          mode: st.mode,
          isDaily: st.isDaily,
          golfMode: st.golfMode,
          depth: st.depth,
          speedCmS: st.velocity * 3.0,
          velocityRaw: st.velocity,
          timeLeft: st.timeLeft,
          swipesLeft: st.swipesLeft,
          targetDepth: st.targetDepth,
          holeLateralCm: st.holeLateralCm,
          streakCount: st.streakCount,
          streakThreshold: st.streakThreshold,
          heat: st.heat,
          jammed: st.jammed,
          hasStarted: st.hasStarted,
          isVersusAi: st.isVersusAi,
          aiDepth: g ? g.depth : 0,
          aiDifficulty: st.aiDifficulty,
          partyPlayerName: pr.active ? pr.playerNames[pr.currentPlayerIdx] || '' : '',
          partyRoundLabel: pr.active ? `R${pr.currentRound}/${pr.totalRounds}` : '',
          anticheatWarning:
            st.anticheatBanner && now < st.anticheatBanner.until ? st.anticheatBanner.text : '',
        });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [finishRun, spawnBurst, spawnShockwave]);

  /* ------------------------------------------------------------------------ */
  /* PARTY MODE 2.0 HANDLERS                                                  */
  /* ------------------------------------------------------------------------ */

  const startPartyTournament = (cfg: {
    mode: 'dive' | 'time' | 'target';
    numPlayers: number;
    playerNames: string[];
    totalRounds: number;
    ageRange: AgeRange;
    golfMode: boolean;
  }) => {
    const targetDepth = parseFloat((35 + Math.random() * 80).toFixed(1));
    const holeLateralCm =
      cfg.golfMode && cfg.mode === 'target'
        ? computeHoleLateralCm(targetDepth, Math.random() * 2 - 1)
        : 0;
    partyRef.current = {
      active: true,
      mode: cfg.mode,
      golfMode: cfg.golfMode,
      numPlayers: cfg.numPlayers,
      playerNames: cfg.playerNames,
      currentPlayerIdx: 0,
      currentRound: 1,
      totalRounds: cfg.totalRounds,
      ageRange: cfg.ageRange,
      targetDepth,
      holeLateralCm,
      scores: [],
      cumulativePoints: {},
    };
    setShowPartyConfigModal(false);
    // Start Player 1 immediately on the track (exact original Party behavior)
    startMatch({
      mode: cfg.mode,
      golfMode: cfg.golfMode,
      targetDepth,
      holeLateralCm,
      keepParty: true,
      challenge: null,
    });
  };

  const launchCurrentPartyTurn = () => {
    const pr = partyRef.current;
    startMatch({
      mode: pr.mode,
      golfMode: pr.golfMode,
      targetDepth: pr.targetDepth,
      holeLateralCm: pr.holeLateralCm,
      keepParty: true,
      challenge: null,
    });
  };

  const handlePartyNextRound = () => {
    const pr = partyRef.current;
    pr.currentRound += 1;
    pr.currentPlayerIdx = 0;
    pr.scores = [];
    pr.targetDepth = parseFloat((35 + Math.random() * 80).toFixed(1));
    pr.holeLateralCm =
      pr.golfMode && pr.mode === 'target'
        ? computeHoleLateralCm(pr.targetDepth, Math.random() * 2 - 1)
        : 0;
    startMatch({
      mode: pr.mode,
      golfMode: pr.golfMode,
      targetDepth: pr.targetDepth,
      holeLateralCm: pr.holeLateralCm,
      keepParty: true,
      challenge: null,
    });
  };

  const handlePartyRematch = () => {
    const pr = partyRef.current;
    pr.currentRound = 1;
    pr.currentPlayerIdx = 0;
    pr.scores = [];
    pr.cumulativePoints = {};
    pr.targetDepth = parseFloat((35 + Math.random() * 80).toFixed(1));
    pr.holeLateralCm =
      pr.golfMode && pr.mode === 'target'
        ? computeHoleLateralCm(pr.targetDepth, Math.random() * 2 - 1)
        : 0;
    startMatch({
      mode: pr.mode,
      golfMode: pr.golfMode,
      targetDepth: pr.targetDepth,
      holeLateralCm: pr.holeLateralCm,
      keepParty: true,
      challenge: null,
    });
  };

  /* ------------------------------------------------------------------------ */
  /* REPLAY & CHALLENGE ACCEPTANCE                                            */
  /* ------------------------------------------------------------------------ */

  const handleReplay = useCallback(() => {
    const st = stateRef.current;
    startMatch({
      mode: st.mode,
      isDaily: st.isDaily,
      golfMode: st.golfMode,
      targetDepth: st.isDaily
        ? dailyInfo.targetDepth
        : activeChallenge?.targetDepth ?? (st.mode === 'target' ? st.targetDepth : undefined),
      holeLateralCm: st.mode === 'target' || st.isDaily ? st.holeLateralCm : undefined,
      isVersusAi: st.isVersusAi,
      aiDifficulty: st.aiDifficulty,
      pcgSeed: activeChallenge?.seed,
      challenge: activeChallenge,
    });
  }, [startMatch, dailyInfo.targetDepth, activeChallenge]);

  // Zero-friction keyboard instant rematch (R during solo run or Space/R on Game Over)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (partyRef.current.active) return;
      if (screen === 'gameover' && (e.code === 'Space' || e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        audio.playClick();
        handleReplay();
      } else if (screen === 'playing' && !isPaused && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        audio.playClick();
        handleReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, isPaused, handleReplay]);

  const handleAcceptChallenge = () => {
    if (!incomingChallenge) return;
    const ch = incomingChallenge;
    setIncomingChallenge(null);
    try {
      window.history.replaceState({}, '', window.location.pathname);
    } catch {}
    startMatch({
      mode: ch.mode,
      targetDepth: ch.targetDepth,
      pcgSeed: ch.seed,
      challenge: ch,
    });
  };

  const handleShareDailyResult = useCallback(async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    const text =
      lang === 'es'
        ? `🎯 Reto Diario #${dailyInfo.dayNumber} de Scroll Challenge\nMeta de hoy: ${dailyInfo.targetDepth.toFixed(1)} cm · Mi precisión: ${dailyBestAcc.toFixed(1)}%\n¿Puedes superarme? ${shareUrl}`
        : `🎯 Scroll Challenge Daily #${dailyInfo.dayNumber}\nToday's target: ${dailyInfo.targetDepth.toFixed(1)} cm · My accuracy: ${dailyBestAcc.toFixed(1)}%\nCan you beat me? ${shareUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Scroll Challenge', text, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // user cancelled share
    }
  }, [lang, dailyInfo.dayNumber, dailyInfo.targetDepth, dailyBestAcc]);

  const returnToMenu = () => {
    stateRef.current.isPlaying = false;
    stateRef.current.isPaused = false;
    partyRef.current.active = false;
    setIsPaused(false);
    setScreen('menu');
  };

  /* ------------------------------------------------------------------------ */
  /* RENDER                                                                   */
  /* ------------------------------------------------------------------------ */

  const lvl = getLevelInfo(xp);
  const shareEquivalence = runSummary
    ? getViralEquivalence(runSummary.mode, runSummary.score, runSummary.peakSpeed, lang).headline
    : undefined;
  const shareRank = runSummary?.isDaily
    ? lastSubmission?.daily || lastSubmission?.global
    : lastSubmission?.global;

  // Dynamic Kinetic Callout Badge ("FAST!", "UNSTOPPABLE!", "INSANE!", "GODLIKE!")
  const speedTierCallout =
    hud.velocityRaw > 45
      ? { text: lang === 'es' ? '¡MODO DIOS!' : 'GODLIKE!', cls: 'text-fuchsia-400 drop-shadow-[0_0_16px_rgba(232,121,249,0.9)]' }
      : hud.velocityRaw > 30
        ? { text: lang === 'es' ? '¡DEMENCIAL!' : 'INSANE!', cls: 'text-rose-400 drop-shadow-[0_0_14px_rgba(251,113,133,0.85)]' }
        : hud.velocityRaw > 18
          ? { text: lang === 'es' ? '¡IMPARABLE!' : 'UNSTOPPABLE!', cls: 'text-amber-300 drop-shadow-[0_0_12px_rgba(252,211,77,0.8)]' }
          : hud.velocityRaw > 9
            ? { text: lang === 'es' ? '¡RÁPIDO!' : 'FAST!', cls: 'text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.75)]' }
            : null;

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#05080f]">
      {/* Ultra-Lightweight GPU-Composited Ambient Aurora Behind Canvas & Overlays */}
      <div className="aurora-stage" aria-hidden="true">
        <div className="aurora-orb aurora-orb-1" />
        <div className="aurora-orb aurora-orb-2" />
        <div className="aurora-orb aurora-orb-3" />
      </div>

      {/* Full-Viewport Kinetic Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="absolute inset-0 w-full h-full touch-none cursor-ns-resize"
      />

      {/* IN-GAME HUD */}
      {screen === 'playing' && (
        <div className="hud-overlay">
          {/* Top Bar */}
          <div className="hud-top">
            <div className="flex items-start gap-2.5 pointer-events-auto">
              <button
                onClick={() => {
                  audio.playClick();
                  const next = !isPaused;
                  stateRef.current.isPaused = next;
                  setIsPaused(next);
                }}
                aria-label={lang === 'es' ? 'Pausar' : 'Pause'}
                className="w-11 h-11 rounded-xl glass-chip hover:bg-white/[0.12] text-white flex items-center justify-center backdrop-blur-md transition-colors"
              >
                <Pause className="w-4 h-4" />
              </button>

              {!hud.partyPlayerName && (
                <button
                  onClick={() => {
                    audio.playClick();
                    handleReplay();
                  }}
                  aria-label={lang === 'es' ? 'Reinicio rápido' : 'Quick restart'}
                  title={lang === 'es' ? 'Reinicio rápido (R)' : 'Quick restart (R)'}
                  className="w-11 h-11 rounded-xl glass-chip hover:bg-white/[0.12] text-cyan-300 flex items-center justify-center backdrop-blur-md active:scale-95 transition-all"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <div className="pt-0.5 pointer-events-none">
                <div className="text-[11px] font-mono text-cyan-300 uppercase tracking-[0.14em]">
                  {hud.partyPlayerName
                    ? `${hud.partyPlayerName} · ${hud.partyRoundLabel}`
                    : hud.isDaily
                      ? lang === 'es'
                        ? `Reto Diario #${dailyInfo.dayNumber}`
                        : `Daily #${dailyInfo.dayNumber}`
                      : hud.mode === 'dive'
                        ? lang === 'es'
                          ? 'Un Disparo'
                          : 'One Shot'
                        : hud.mode === 'time'
                          ? 'Sprint 15s'
                          : hud.mode === 'streak'
                            ? lang === 'es'
                              ? 'Racha Infinita'
                              : 'Endless Streak'
                            : hud.mode === 'pcg'
                              ? lang === 'es'
                                ? 'Pista Turbo'
                                : 'Turbo Track'
                              : lang === 'es'
                                ? 'Objetivo'
                                : 'Target Match'}
                </div>

                {/* Live Ghost AI Delta */}
                {hud.isVersusAi && (
                  <div className="flex items-center gap-1.5 text-xs font-mono text-violet-300 mt-0.5 tabular-nums">
                    <Bot className="w-3.5 h-3.5" />
                    <span>
                      AI: {hud.aiDepth.toFixed(1)} cm ({hud.depth - hud.aiDepth >= 0 ? '+' : ''}
                      {(hud.depth - hud.aiDepth).toFixed(1)})
                    </span>
                  </div>
                )}

                {/* Active Deep-Link Challenger Reminder */}
                {activeChallenge && activeChallenge.mode === hud.mode && (
                  <div className="text-[11px] font-mono text-rose-300 mt-0.5">
                    {lang === 'es' ? 'Reto:' : 'Vs'} {activeChallenge.challengerName} ·{' '}
                    {activeChallenge.score}
                    {hud.mode === 'target' ? '%' : hud.mode === 'streak' ? '×' : ' cm'}
                  </div>
                )}
              </div>
            </div>

            {/* Top-Right Primary Counter (Timer / Swipes / Streak) */}
            <div className="timer-box">
              {hud.mode === 'time' ? (
                <>
                  <div className="timer-label">{lang === 'es' ? 'Tiempo' : 'Time'}</div>
                  <div
                    className={`timer-val ${
                      hud.timeLeft <= 3 ? 'text-rose-400' : 'text-white'
                    }`}
                  >
                    {hud.timeLeft.toFixed(1)}
                  </div>
                </>
              ) : hud.mode === 'streak' ? (
                <>
                  <div className="timer-label">
                    {lang === 'es' ? `Racha · Meta ≥${hud.streakThreshold}%` : `Streak · ≥${hud.streakThreshold}%`}
                  </div>
                  <div className="timer-val text-amber-300 flex items-center justify-end gap-1">
                    <Flame className="w-7 h-7 text-orange-400" />
                    <span>{hud.streakCount}</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 mt-0.5">
                    {hud.swipesLeft} {lang === 'es' ? 'impulsos' : 'flicks'}
                  </div>
                </>
              ) : (
                <>
                  <div className="timer-label">
                    {hud.mode === 'target' || hud.isDaily
                      ? lang === 'es'
                        ? `Meta ${hud.targetDepth.toFixed(1)} cm`
                        : `Target ${hud.targetDepth.toFixed(1)} cm`
                      : lang === 'es'
                        ? 'Impulsos'
                        : 'Flicks'}
                  </div>
                  <div className="timer-val text-cyan-300">{hud.swipesLeft}</div>
                </>
              )}
            </div>
          </div>

          {/* Center Launch Prompt, Speed Callout OR Anticheat Alert */}
          <div className="flex flex-col items-center justify-center pointer-events-none">
            {hud.anticheatWarning && (
              <div className="mb-3 px-4 py-2 rounded-xl bg-rose-500/25 border border-rose-400/60 text-rose-100 text-xs font-mono font-bold flex items-center gap-2 backdrop-blur-md">
                <ShieldAlert className="w-4 h-4 text-rose-300" />
                <span>{hud.anticheatWarning}</span>
              </div>
            )}

            {speedTierCallout && (
              <div
                className={`text-2xl sm:text-3xl font-black italic tracking-wider uppercase transition-transform duration-75 ${speedTierCallout.cls}`}
              >
                {speedTierCallout.text}
              </div>
            )}

            {!hud.hasStarted && (
              <div className="launch-cue-anim flex flex-col items-center text-center px-5 py-3 rounded-2xl bg-slate-950/60 border border-white/10 backdrop-blur-sm">
                <span className="text-xs font-mono text-cyan-300 uppercase tracking-[0.18em] font-bold">
                  {lang === 'es' ? '↑ Desliza hacia arriba con 1 dedo' : '↑ Flick upward with 1 finger'}
                </span>
                {(hud.mode === 'target' || hud.isDaily || hud.mode === 'streak') && (
                  <span className="text-[11px] font-mono text-amber-300 mt-1 tabular-nums">
                    {lang === 'es'
                      ? `Detente justo antes de ${hud.targetDepth.toFixed(1)} cm`
                      : `Stop right before ${hud.targetDepth.toFixed(1)} cm`}
                    {hud.golfMode &&
                      (hud.mode === 'target' || hud.isDaily) &&
                      Math.abs(hud.holeLateralCm) >= 2 &&
                      (lang === 'es'
                        ? ` · hoyo ${Math.abs(hud.holeLateralCm).toFixed(0)} cm a la ${hud.holeLateralCm > 0 ? 'derecha' : 'izquierda'}: inclina el flick`
                        : ` · hole ${Math.abs(hud.holeLateralCm).toFixed(0)} cm to the ${hud.holeLateralCm > 0 ? 'right' : 'left'}: angle your flick`)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Bottom Hypercar Kinetic Telemetry Console */}
          <div className="hud-bottom">
            <div className="stat-group">
              <div className="label flex items-center gap-2">
                <span>{lang === 'es' ? 'Distancia' : 'Distance'}</span>
                {(hud.mode === 'dive' || hud.mode === 'time' || hud.mode === 'pcg') &&
                  hud.depth >= 100 && (
                    <span
                      className={`font-bold ${
                        hud.depth >= 400
                          ? 'text-purple-300'
                          : hud.depth >= 250
                            ? 'text-orange-300'
                            : 'text-sky-300'
                      }`}
                    >
                      ·{' '}
                      {hud.depth >= 400
                        ? lang === 'es'
                          ? 'HIPERESPACIO'
                          : 'WARP'
                        : hud.depth >= 250
                          ? lang === 'es'
                            ? 'ORBITAL'
                            : 'ORBITAL'
                          : lang === 'es'
                            ? 'TORMENTA'
                            : 'STORM'}
                    </span>
                  )}
              </div>
              <div
                className="odometer"
                style={{
                  transform:
                    hud.speedCmS > 170
                      ? 'scale(1.04)'
                      : 'scale(1)',
                  textShadow:
                    hud.depth >= 400
                      ? '0 0 22px rgba(192, 132, 252, 0.55)'
                      : hud.depth >= 250
                        ? '0 0 20px rgba(251, 146, 60, 0.5)'
                        : hud.speedCmS > 120
                          ? '0 0 18px rgba(34, 211, 238, 0.45)'
                          : 'none',
                }}
              >
                {hud.depth.toFixed(1)}
                <span>cm</span>
              </div>
            </div>

            <div className="hidden md:block">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                <span>
                  {hud.mode === 'target' || hud.isDaily || hud.mode === 'streak'
                    ? lang === 'es'
                      ? 'Precisión actual'
                      : 'Live accuracy'
                    : lang === 'es'
                      ? 'Velocidad cinética'
                      : 'Kinetic speed'}
                </span>
                <span className="tabular-nums text-cyan-300 font-bold">
                  {hud.mode === 'target' || hud.isDaily || hud.mode === 'streak'
                    ? `${Math.min(100, (hud.depth / Math.max(1, hud.targetDepth)) * 100).toFixed(0)}%`
                    : `MACH ${(hud.velocityRaw * 0.088).toFixed(2)}`}
                </span>
              </div>
              <div className="speed-bar-outer">
                <div
                  className="speed-bar-inner"
                  style={{
                    width: `${
                      hud.mode === 'target' || hud.isDaily || hud.mode === 'streak'
                        ? Math.min(100, (hud.depth / Math.max(1, hud.targetDepth)) * 100)
                        : Math.min(100, (hud.speedCmS / (hud.mode === 'time' ? 320 : 180)) * 100)
                    }%`,
                  }}
                />
              </div>
            </div>

            <div className="stat-group text-right">
              <div className="label">{lang === 'es' ? 'Velocidad' : 'Speed'}</div>
              <div
                className={`font-mono text-2xl sm:text-3xl font-black tabular-nums leading-none transition-colors duration-100 ${
                  hud.speedCmS >= 250
                    ? 'text-fuchsia-300 drop-shadow-[0_0_14px_rgba(232,121,249,0.75)]'
                    : hud.speedCmS >= 160
                      ? 'text-rose-300 drop-shadow-[0_0_12px_rgba(251,113,133,0.65)]'
                      : hud.speedCmS >= 90
                        ? 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]'
                        : 'text-cyan-300'
                }`}
              >
                {Math.round(hud.speedCmS)}
                <span className="text-xs text-slate-400 ml-1">cm/s</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      <AnimatePresence>
        {screen === 'playing' && isPaused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#04070e]/82 backdrop-blur-md p-4"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-xs glass-modal rounded-3xl p-6 text-center">
              <h2 className="text-2xl font-black text-white mb-5">
                {lang === 'es' ? 'Pausa' : 'Paused'}
              </h2>
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={() => {
                    audio.playClick();
                    stateRef.current.isPaused = false;
                    setIsPaused(false);
                  }}
                  className="w-full h-12 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(34,211,238,0.28)] transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{lang === 'es' ? 'Continuar' : 'Resume'}</span>
                </button>
                <button
                  onClick={() => {
                    audio.playClick();
                    handleReplay();
                  }}
                  className="w-full h-11 rounded-xl glass-chip hover:bg-white/[0.12] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Reiniciar pista' : 'Restart run'}</span>
                </button>
                <button
                  onClick={() => {
                    audio.playClick();
                    returnToMenu();
                  }}
                  className="w-full h-11 rounded-xl border border-white/10 hover:bg-white/[0.06] text-slate-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Home className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Menú principal' : 'Main menu'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PARTY PASS-THE-PHONE HANDOFF */}
      <AnimatePresence>
        {screen === 'party_handoff' && partyHandoffInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#04070e]/86 backdrop-blur-lg p-5"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-sm glass-modal rounded-3xl p-7 text-center">
              {partyRef.current.scores.length > 0 && (() => {
                const lastSc = partyRef.current.scores[partyRef.current.scores.length - 1];
                const isTarget = partyRef.current.mode === 'target';
                return (
                  <div className="w-full p-4 rounded-2xl glass-inset mb-6">
                    <div className="text-slate-400 font-mono text-[11px] tracking-[0.16em] uppercase mb-1">
                      {lastSc.name}
                    </div>
                    <div className="text-4xl font-black text-cyan-300 tabular-nums">
                      {isTarget ? `${lastSc.acc.toFixed(1)}%` : `${lastSc.depth.toFixed(1)} cm`}
                    </div>
                    {isTarget && (
                      <div className="text-slate-500 text-xs font-mono mt-1 tabular-nums">
                        {lastSc.depth.toFixed(1)} cm / {partyRef.current.targetDepth.toFixed(1)} cm
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="text-slate-400 font-mono tracking-[0.2em] mb-2 uppercase text-xs">
                {lang === 'es' ? 'PÁSALE EL MÓVIL A' : 'PASS THE DEVICE TO'}
              </div>
              <h2 className="text-4xl sm:text-5xl font-black text-white mb-7 uppercase truncate w-full tracking-tight">
                {partyHandoffInfo.playerName}
              </h2>
              <button
                type="button"
                onClick={() => {
                  audio.init();
                  audio.playCountdownGo();
                  launchCurrentPartyTurn();
                }}
                className="w-full h-14 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold tracking-widest text-base rounded-2xl transition-all active:scale-[0.99] uppercase shadow-[0_8px_24px_rgba(34,211,238,0.28)] flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{lang === 'es' ? 'LISTO' : 'READY'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RESTORED ORIGINAL MAIN MENU LOBBY */}
      <AnimatePresence>
        {screen === 'menu' && (
          <MenuOverlay
            lang={lang}
            nickname={nickname}
            xp={xp}
            equippedTitle={equippedTitle}
            user={user}
            soundEnabled={soundEnabled}
            records={records}
            dailyTarget={dailyInfo.targetDepth}
            dailyDayNumber={dailyInfo.dayNumber}
            dailyBestAcc={dailyBestAcc}
            dailyAttempts={dailyAttempts}
            dailyStreakDays={dailyStreakDays}
            dailyMissions={dailyMissions}
            targetGolfMode={targetGolfMode}
            onToggleTargetGolfMode={() => {
              setTargetGolfMode((prev) => {
                const next = !prev;
                localStorage.setItem('sc_target_golf', String(next));
                return next;
              });
            }}
            incomingChallenge={incomingChallenge}
            onAcceptChallenge={handleAcceptChallenge}
            onDismissChallenge={() => {
              setIncomingChallenge(null);
              try {
                window.history.replaceState({}, '', window.location.pathname);
              } catch {}
            }}
            onStartSoloMode={(m, golf) => {
              startMatch({
                mode: m,
                golfMode: m === 'target' ? (golf ?? targetGolfMode) : false,
                challenge: null,
              });
            }}
            onStartDaily={() => {
              startMatch({
                mode: 'target',
                isDaily: true,
                golfMode: targetGolfMode,
                targetDepth: dailyInfo.targetDepth,
                challenge: null,
              });
            }}
            onShareDaily={handleShareDailyResult}
            onStartParty={startPartyTournament}
            onOpenVersusAi={() => setShowVersusAiModal(true)}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onOpenCollection={() => setShowCollection(true)}
            onOpenProfile={() => setShowProfile(true)}
            onOpenHowToPlay={() => setShowHowToPlay(true)}
            onToggleSound={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              audio.setEnabled(next);
              localStorage.setItem('sc_sound', String(next));
              if (next) audio.playClick();
            }}
            onToggleLang={() => setLang((prev) => (prev === 'es' ? 'en' : 'es'))}
          />
        )}
      </AnimatePresence>

      {/* POST-RUN RESULTS OVERLAY */}
      <AnimatePresence>
        {screen === 'gameover' && runSummary && (
          <GameOverOverlay
            summary={runSummary}
            lang={lang}
            user={user}
            authBusy={authBusy}
            submission={lastSubmission}
            submitting={submittingScore}
            onReplay={handleReplay}
            onOpenShare={() => setShowShareModal(true)}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onSignInAndPublish={handleSignInAndPublish}
            onMainMenu={returnToMenu}
          />
        )}
      </AnimatePresence>

      {/* PARTY MODE 2.0 RESULTS & PUNISHMENT ROULETTE */}
      <AnimatePresence>
        {screen === 'party_results' && partySnapshot && (
          <PartyResultsOverlay
            snapshot={partySnapshot}
            targetHitThreshold={TARGET_HIT_THRESHOLD}
            onRestart={returnToMenu}
            onRematch={handlePartyRematch}
            onNextRound={handlePartyNextRound}
            lang={lang}
          />
        )}
      </AnimatePresence>

      {/* MODALS & DRAWERS */}
      <AnimatePresence>
        {showLeaderboard && (
          <LeaderboardOverlay
            onClose={() => setShowLeaderboard(false)}
            lang={lang}
            todayKey={todayKey}
            user={user}
            authBusy={authBusy}
            onSignIn={handleGoogleSignIn}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCollection && (
          <CollectionOverlay
            lang={lang}
            level={lvl.level}
            xp={xp}
            unlockedAchievements={unlockedAchievements}
            equippedTheme={equippedTheme}
            equippedTrail={equippedTrail}
            equippedTitle={equippedTitle}
            onSelectTheme={handleSelectTheme}
            onSelectTrail={handleSelectTrail}
            onSelectTitle={handleSelectTitle}
            onClose={() => setShowCollection(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showProfile && (
          <ProfileOverlay
            lang={lang}
            xp={xp}
            nickname={nickname}
            country={country}
            equippedTitle={equippedTitle}
            burnoutEnabled={burnoutEnabled}
            soundEnabled={soundEnabled}
            user={user}
            authBusy={authBusy}
            authError={authError}
            onSaveProfile={handleSaveProfile}
            onToggleBurnout={() => setBurnoutEnabled((b) => !b)}
            onToggleSound={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              audio.setEnabled(next);
              localStorage.setItem('sc_sound', String(next));
            }}
            onSignIn={handleGoogleSignIn}
            onSignOut={signOutUser}
            onOpenCollection={() => setShowCollection(true)}
            onClose={() => setShowProfile(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showHowToPlay && (
          <HowToPlayOverlay lang={lang} onClose={() => setShowHowToPlay(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFirstRun && screen === 'menu' && (
          <FirstRunOverlay
            lang={lang}
            onClose={dismissFirstRun}
            onHowTo={() => {
              dismissFirstRun();
              setShowHowToPlay(true);
            }}
            onPlay={() => {
              dismissFirstRun();
              startMatch({ mode: 'dive', golfMode: false, challenge: null });
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showVersusAiModal && (
          <VersusAiModal
            lang={lang}
            onStart={(mode, diff) => {
              setShowVersusAiModal(false);
              startMatch({
                mode,
                isVersusAi: true,
                aiDifficulty: diff,
                golfMode: mode === 'target' ? targetGolfMode : false,
                challenge: null,
              });
            }}
            onClose={() => setShowVersusAiModal(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTargetConfigModal && (
          <TargetConfigModal
            lang={lang}
            defaultGolf={targetGolfMode}
            onStart={(targetDepth, golfMode) => {
              setShowTargetConfigModal(false);
              startMatch({
                mode: 'target',
                targetDepth,
                golfMode,
                challenge: null,
              });
            }}
            onClose={() => setShowTargetConfigModal(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPartyConfigModal && (
          <PartyConfigModal
            lang={lang}
            initialMode={partyInitialMode}
            onStart={startPartyTournament}
            onClose={() => setShowPartyConfigModal(false)}
          />
        )}
      </AnimatePresence>

      {showShareModal && runSummary && (
        <ViralShareModal
          score={runSummary.score}
          mode={runSummary.isDaily ? 'daily' : runSummary.mode}
          isNewRecord={runSummary.isNewRecord}
          lang={lang}
          playerName={nickname}
          targetDepth={runSummary.targetDepth}
          seed={runSummary.pcgSeed}
          dayNumber={runSummary.dailyDayNumber}
          equivalence={shareEquivalence}
          worldRank={shareRank?.rank ?? null}
          percentile={shareRank?.percentile ?? null}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
}