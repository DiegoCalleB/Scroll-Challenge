/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Original MenuOverlay Architecture Restored & Enhanced:
 * - Exact original header (Level badge + progress bar, Rankings, Collection, Sound, Help, ES/EN)
 * - Exact original metallic gradient Hero Title ("SCROLL CHALLENGE" / "EL DEPORTE DE SCROLL DEFINITIVO")
 * - Exact original Daily Challenge card with live UTC countdown, attempts/streak, & +1 share bonus
 * - Exact original SOLO · 1 JUGADOR / FIESTA · 2–20 switcher with inline bottom-sheet Party drawer
 * - Exact original 3 primary cards (UN DISPARO, SPRINT 15s, OBJETIVO with inline Pista: Golf Verde / Carbono Pro toggle)
 * - Seamless secondary Pro Labs strip for Racha Infinita, Pista Turbo & Duelo IA Fantasma
 * - Exact original footer with PARTIDAS · XP · RACHA + Invitar a un amigo button
 */

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  Calendar,
  ChevronRight,
  Flame,
  Gauge,
  HelpCircle,
  Palette,
  Share2,
  Target,
  Timer,
  Trophy,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { audio } from '../audio';
import { AgeRange, DEFAULT_AGE_RANGE } from '../game/punishments';
import {
  CompetitiveMode,
  DailyMission,
  getLevelInfo,
  IncomingChallenge,
  Language,
} from '../game/progression';
import { IncomingChallengeBanner } from './IncomingChallengeBanner';

const MAX_PARTY_PLAYERS = 20;

function getTimeUntilUtcMidnight(): string {
  const now = new Date();
  const tomorrow = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
  );
  const diffSec = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

function getTotalRunsCount(): number {
  let total = 0;
  const modes: CompetitiveMode[] = ['dive', 'time', 'target', 'streak', 'pcg'];
  for (const m of modes) {
    try {
      const list = JSON.parse(localStorage.getItem(`sc_scores_${m}`) || '[]');
      if (Array.isArray(list)) total += list.length;
    } catch {
      // ignore
    }
  }
  return total;
}

interface MenuOverlayProps {
  lang: Language;
  nickname: string;
  xp: number;
  equippedTitle: string;
  user: User | null;
  soundEnabled: boolean;
  records: Record<CompetitiveMode, number>;
  dailyTarget: number;
  dailyDayNumber: number;
  dailyBestAcc: number;
  dailyAttempts: number;
  dailyStreakDays: number;
  dailyMissions: DailyMission[];
  targetGolfMode: boolean;
  onToggleTargetGolfMode: () => void;
  incomingChallenge: IncomingChallenge | null;
  onAcceptChallenge: () => void;
  onDismissChallenge: () => void;
  onStartSoloMode: (mode: CompetitiveMode, golfMode?: boolean) => void;
  onStartDaily: () => void;
  onShareDaily: () => void;
  onStartParty: (config: {
    mode: 'dive' | 'time' | 'target';
    numPlayers: number;
    playerNames: string[];
    totalRounds: number;
    ageRange: AgeRange;
    golfMode: boolean;
  }) => void;
  onOpenVersusAi: () => void;
  onOpenLeaderboard: () => void;
  onOpenCollection: () => void;
  onOpenProfile: () => void;
  onOpenHowToPlay: () => void;
  onToggleSound: () => void;
  onToggleLang: () => void;
}

export const MenuOverlay: React.FC<MenuOverlayProps> = ({
  lang,
  xp,
  equippedTitle,
  user,
  soundEnabled,
  records,
  dailyTarget,
  dailyDayNumber,
  dailyBestAcc,
  dailyAttempts,
  dailyStreakDays,
  targetGolfMode,
  onToggleTargetGolfMode,
  incomingChallenge,
  onAcceptChallenge,
  onDismissChallenge,
  onStartSoloMode,
  onStartDaily,
  onShareDaily,
  onStartParty,
  onOpenVersusAi,
  onOpenLeaderboard,
  onOpenCollection,
  onOpenProfile,
  onOpenHowToPlay,
  onToggleSound,
  onToggleLang,
}) => {
  const [playScope, setPlayScope] = useState<'solo' | 'party'>(() =>
    localStorage.getItem('sc_play_scope') === 'party' ? 'party' : 'solo'
  );
  const [partyModalMode, setPartyModalMode] = useState<'dive' | 'time' | 'target' | null>(null);
  const [countdown, setCountdown] = useState<string>(getTimeUntilUtcMidnight);
  const [inviteCopied, setInviteCopied] = useState(false);

  // Inline Party Configuration State (persisted in localStorage just like original)
  const [numPlayers, setNumPlayers] = useState<number>(() => {
    const raw = localStorage.getItem('sc_num_players');
    const parsed = raw ? parseInt(raw, 10) : 2;
    return Math.max(2, Math.min(MAX_PARTY_PLAYERS, parsed || 2));
  });
  const [totalRounds, setTotalRounds] = useState<number>(1);
  const [partyAge, setPartyAge] = useState<AgeRange>(() => {
    const saved = localStorage.getItem('sc_party_age');
    return saved === 'kids' || saved === 'teens' || saved === 'adults' || saved === 'mixed'
      ? saved
      : DEFAULT_AGE_RANGE;
  });
  const [playerNames, setPlayerNames] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sc_player_names');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const arr = Array(MAX_PARTY_PLAYERS).fill('');
          for (let i = 0; i < parsed.length && i < MAX_PARTY_PLAYERS; i++) {
            arr[i] = parsed[i];
          }
          return arr;
        }
      }
    } catch {
      // ignore
    }
    return Array(MAX_PARTY_PLAYERS).fill('');
  });

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getTimeUntilUtcMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const lvl = getLevelInfo(xp);
  const totalRuns = getTotalRunsCount();

  const handleScopeSwitch = (scope: 'solo' | 'party') => {
    audio.init();
    audio.playClick();
    setPlayScope(scope);
    localStorage.setItem('sc_play_scope', scope);
  };

  const handlePrimaryCardClick = (mode: 'dive' | 'time' | 'target') => {
    audio.init();
    if (playScope === 'solo') {
      audio.playCountdownGo();
      onStartSoloMode(mode, mode === 'target' ? targetGolfMode : false);
    } else {
      audio.playClick();
      setPartyModalMode(mode);
    }
  };

  const updatePlayerCount = (next: number) => {
    audio.init();
    audio.playClick();
    const clamped = Math.max(2, Math.min(MAX_PARTY_PLAYERS, next));
    setNumPlayers(clamped);
    localStorage.setItem('sc_num_players', String(clamped));
  };

  const updatePlayerName = (idx: number, val: string) => {
    const copy = [...playerNames];
    copy[idx] = val;
    setPlayerNames(copy);
    localStorage.setItem('sc_player_names', JSON.stringify(copy));
  };

  const updatePartyAge = (age: AgeRange) => {
    audio.init();
    audio.playClick();
    setPartyAge(age);
    localStorage.setItem('sc_party_age', age);
  };

  const handleInviteFriend = async () => {
    audio.init();
    audio.playClick();
    const url =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : 'https://play.google.com/store/apps/details?id=com.scrollchallenge.game';
    const text =
      lang === 'es'
        ? `¿Cuánto puedes llegar en Scroll Challenge? Pruébalo gratis: ${url}`
        : `How far can you go in Scroll Challenge? Try it free: ${url}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'SCROLL CHALLENGE', text });
        return;
      }
    } catch {
      // fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(text);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-50 flex flex-col bg-[#05080f]/86 backdrop-blur-md overflow-hidden"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Gentle GPU-Composited Ambient Aurora Behind Menu */}
      <div className="aurora-stage" aria-hidden="true">
        <div className="aurora-orb aurora-orb-1" />
        <div className="aurora-orb aurora-orb-2" />
        <div className="aurora-orb aurora-orb-3" />
      </div>

      {/* INLINE PARTY MODE BOTTOM-SHEET / MODAL (Exact original layout) */}
      <AnimatePresence>
        {partyModalMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/78 backdrop-blur-md p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] glass-modal rounded-t-3xl sm:rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto no-scrollbar"
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mb-5 sm:hidden" />

              <div className="w-full flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                      partyModalMode === 'time'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                        : partyModalMode === 'dive'
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                    }`}
                  >
                    {partyModalMode === 'time' ? (
                      <Timer className="w-5 h-5" />
                    ) : partyModalMode === 'dive' ? (
                      <Zap className="w-5 h-5" />
                    ) : (
                      <Target className="w-5 h-5" />
                    )}
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-slate-400">
                      {lang === 'es' ? 'MODO FIESTA' : 'PARTY MODE'}
                    </div>
                    <h2 className="text-xl font-extrabold tracking-tight text-white uppercase leading-tight">
                      {partyModalMode === 'time'
                        ? 'SPRINT 15s'
                        : partyModalMode === 'dive'
                          ? lang === 'es'
                            ? 'UN DISPARO'
                            : 'ONE SHOT'
                          : lang === 'es'
                            ? 'PARTIDA DE OBJETIVO'
                            : 'TARGET MATCH'}
                    </h2>
                  </div>
                </div>
                <button
                  onClick={() => setPartyModalMode(null)}
                  aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Players Counter */}
              <div className="w-full flex items-center justify-between p-4 rounded-2xl glass-inset mb-4">
                <div>
                  <div className="text-xs font-semibold text-white">
                    {lang === 'es' ? 'JUGADORES' : 'PLAYERS'}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {lang === 'es' ? 'Pasa el móvil por turnos' : 'Pass & play turns'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    aria-label={lang === 'es' ? 'Quitar jugador' : 'Remove player'}
                    onClick={() => updatePlayerCount(numPlayers - 1)}
                    className="w-10 h-10 rounded-xl glass-chip hover:bg-white/[0.12] text-white text-xl font-bold flex items-center justify-center transition-colors"
                  >
                    −
                  </button>
                  <div className="text-3xl font-black text-white w-10 text-center tabular-nums">
                    {numPlayers}
                  </div>
                  <button
                    aria-label={lang === 'es' ? 'Añadir jugador' : 'Add player'}
                    onClick={() => updatePlayerCount(numPlayers + 1)}
                    className="w-10 h-10 rounded-xl glass-chip hover:bg-white/[0.12] text-white text-xl font-bold flex items-center justify-center transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Tournament Rounds Selector (1, 3, 5) */}
              <div className="w-full flex items-center justify-between p-3.5 rounded-2xl glass-inset mb-4">
                <span className="text-xs font-semibold text-slate-200">
                  {lang === 'es' ? 'RONDAS DEL TORNEO' : 'TOURNAMENT ROUNDS'}
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 3, 5].map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        audio.playClick();
                        setTotalRounds(r);
                      }}
                      className={`h-9 px-3 rounded-lg font-mono text-xs font-bold border transition-colors ${
                        totalRounds === r
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {r === 1 ? (lang === 'es' ? '1 Ronda' : '1 Round') : `${r}R`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Player Names Inputs */}
              <div className="w-full flex flex-col gap-2 mb-4 max-h-[22vh] overflow-y-auto overscroll-contain no-scrollbar">
                {Array.from({ length: numPlayers }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    <span className="text-slate-500 text-xs font-mono w-6 text-right shrink-0">
                      #{idx + 1}
                    </span>
                    <input
                      id={`player-name-${idx}`}
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={`${lang === 'es' ? 'JUGADOR' : 'PLAYER'} ${idx + 1}`}
                      value={playerNames[idx] || ''}
                      onChange={(e) => updatePlayerName(idx, e.target.value)}
                      className="flex-1 bg-slate-950/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/70 transition-colors"
                    />
                  </div>
                ))}
              </div>

              {/* Golf Switch when Target mode */}
              {partyModalMode === 'target' && (
                <div className="w-full flex items-center justify-between mb-4 bg-white/[0.03] border border-white/8 rounded-2xl p-4">
                  <div className="flex flex-col text-left">
                    <span className="text-white font-bold text-sm">
                      {lang === 'es' ? 'Pista de Golf' : 'Golf Fairway'}
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {lang === 'es' ? 'Hoyo en uno al ≥95%' : 'Hole-in-one at ≥95%'}
                    </span>
                  </div>
                  <button
                    role="switch"
                    aria-checked={targetGolfMode}
                    aria-label="Golf theme"
                    onClick={onToggleTargetGolfMode}
                    className={`w-12 h-7 rounded-full transition-colors relative flex items-center px-1 ${
                      targetGolfMode ? 'bg-emerald-500' : 'bg-white/15'
                    }`}
                  >
                    <motion.div
                      className="w-5 h-5 bg-white rounded-full shadow"
                      animate={{ x: targetGolfMode ? 20 : 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                    />
                  </button>
                </div>
              )}

              {/* Age Range Selector */}
              <div className="w-full mb-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-300 text-xs font-semibold">
                    {lang === 'es' ? 'RANGO DE EDAD' : 'AGE RANGE'}
                  </span>
                  <span className="text-slate-500 text-[10px] font-mono">
                    {lang === 'es'
                      ? 'Los castigos se adaptan al grupo'
                      : 'Punishments adapt to this group'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'kids', es: 'NIÑOS', en: 'KIDS', subEs: '6-12 a', subEn: '6-12 yrs' },
                      { id: 'teens', es: 'JÓVENES', en: 'TEENS', subEs: '13-17 a', subEn: '13-17 yrs' },
                      { id: 'adults', es: 'ADULTOS', en: 'ADULTS', subEs: '18+', subEn: '18+' },
                      { id: 'mixed', es: 'FAMILIA', en: 'FAMILY', subEs: 'Todos', subEn: 'All ages' },
                    ] as const
                  ).map((item) => {
                    const active = partyAge === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => updatePartyAge(item.id)}
                        className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border transition-all min-h-[52px] ${
                          active
                            ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                            : 'bg-white/[0.03] border-white/8 text-slate-400 hover:border-white/20 hover:text-white'
                        }`}
                      >
                        <span className="text-[11px] font-bold tracking-wide uppercase leading-none">
                          {lang === 'es' ? item.es : item.en}
                        </span>
                        <span className="text-[10px] font-mono opacity-75 mt-1">
                          {lang === 'es' ? item.subEs : item.subEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const chosenMode = partyModalMode;
                  if (!chosenMode) return;
                  audio.init();
                  audio.playCountdownGo();
                  setPartyModalMode(null);
                  const cleanNames = Array.from({ length: numPlayers }, (_, i) => {
                    const raw = (playerNames[i] || '').trim();
                    return raw || `${lang === 'es' ? 'Jugador' : 'Player'} ${i + 1}`;
                  });
                  onStartParty({
                    mode: chosenMode,
                    numPlayers,
                    playerNames: cleanNames,
                    totalRounds,
                    ageRange: partyAge,
                    golfMode: chosenMode === 'target' ? targetGolfMode : false,
                  });
                }}
                className={`w-full h-14 py-3.5 shrink-0 text-slate-950 font-extrabold tracking-wide text-base rounded-2xl transition-all active:scale-[0.99] uppercase shadow-lg cursor-pointer flex items-center justify-center ${
                  partyModalMode === 'time'
                    ? 'bg-rose-400 hover:bg-rose-300 shadow-rose-500/20'
                    : partyModalMode === 'dive'
                      ? 'bg-cyan-400 hover:bg-cyan-300 shadow-cyan-500/20'
                      : 'bg-amber-400 hover:bg-amber-300 shadow-amber-500/20'
                }`}
              >
                {lang === 'es' ? 'EMPEZAR FIESTA' : 'START PARTY'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN SCROLLABLE MENU CONTAINER */}
      <div className="relative z-10 flex-1 w-full overflow-y-auto overscroll-contain no-scrollbar">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-8 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col min-h-full">
          {/* ORIGINAL HEADER */}
          <header className="w-full flex items-center justify-between gap-3 py-1 mb-3 sm:mb-8">
            <button
              onClick={() => {
                audio.init();
                audio.playClick();
                onOpenProfile();
              }}
              className="flex items-center gap-3 min-h-[44px] pr-3 rounded-xl hover:bg-white/[0.04] transition-colors text-left min-w-0"
            >
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/35 border-t-cyan-200/45 flex items-center justify-center font-mono font-bold text-sm text-cyan-300 shrink-0 shadow-[0_4px_14px_rgba(34,211,238,0.16)]">
                {lvl.level}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-mono font-semibold tracking-[0.14em] text-slate-200 uppercase leading-none truncate max-w-[34vw] sm:max-w-none">
                  {lang === 'es' ? `NIVEL ${lvl.level}` : `RANK ${lvl.level}`}
                  {user ? ' · GLOBAL' : ''}
                  {equippedTitle ? ` · ${equippedTitle}` : ''}
                </span>
                <div className="w-20 sm:w-24 h-1.5 bg-white/10 rounded-full mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 rounded-full transition-all duration-500"
                    style={{ width: `${lvl.progress}%` }}
                  />
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={() => {
                  audio.init();
                  audio.playClick();
                  onOpenLeaderboard();
                }}
                aria-label={lang === 'es' ? 'Salón de la Fama' : 'Hall of Fame'}
                className="h-10 px-3 rounded-xl glass-chip hover:bg-white/[0.11] text-slate-200 flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="hidden sm:inline">RANKINGS</span>
              </button>

              <button
                onClick={() => {
                  audio.init();
                  audio.playClick();
                  onOpenCollection();
                }}
                aria-label={lang === 'es' ? 'Colección' : 'Collection'}
                className="w-10 h-10 flex items-center justify-center glass-chip hover:bg-white/[0.11] text-slate-200 rounded-xl transition-colors"
              >
                <Palette className="w-4 h-4 text-cyan-300" />
              </button>

              <button
                onClick={() => {
                  audio.init();
                  onToggleSound();
                }}
                aria-label={lang === 'es' ? 'Efectos de sonido' : 'Sound effects'}
                className="w-10 h-10 flex items-center justify-center glass-chip hover:bg-white/[0.11] text-slate-200 rounded-xl transition-colors"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-cyan-300" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                )}
              </button>

              <button
                onClick={() => {
                  audio.init();
                  audio.playClick();
                  onOpenHowToPlay();
                }}
                aria-label={lang === 'es' ? 'Cómo jugar' : 'How to play'}
                className="w-10 h-10 flex items-center justify-center glass-chip hover:bg-white/[0.11] text-slate-200 rounded-xl transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  audio.init();
                  audio.playClick();
                  onToggleLang();
                }}
                className="h-10 px-2.5 text-[11px] font-mono font-bold glass-chip hover:bg-white/[0.11] text-slate-200 rounded-xl transition-colors"
              >
                {lang === 'en' ? 'ES' : 'EN'}
              </button>
            </div>
          </header>

          {/* INCOMING DEEP-LINK GHOST CHALLENGE BANNER */}
          {incomingChallenge && (
            <IncomingChallengeBanner
              challenge={incomingChallenge}
              lang={lang}
              onAccept={onAcceptChallenge}
              onDismiss={onDismissChallenge}
            />
          )}

          {/* ORIGINAL HERO WORDMARK */}
          <div className="text-center mb-3 sm:mb-8">
            <h1 className="text-[32px] sm:text-6xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-cyan-200 uppercase leading-none drop-shadow-[0_0_28px_rgba(34,211,238,0.22)]">
              SCROLL CHALLENGE
            </h1>
            <p className="text-slate-400 font-mono tracking-[0.26em] text-[11px] sm:text-xs mt-2 uppercase">
              {lang === 'es'
                ? 'EL DEPORTE DE SCROLL DEFINITIVO'
                : 'THE ULTIMATE SCROLLING SPORT'}
            </p>
          </div>

          {/* ORIGINAL DAILY CHALLENGE HERO CARD */}
          <section className="relative w-full mb-3 rounded-2xl overflow-hidden transition-all glass-card-hero">
            <div className="p-3 sm:p-5 flex items-center justify-between gap-4">
              <button
                onClick={() => {
                  audio.init();
                  audio.playCountdownGo();
                  onStartDaily();
                }}
                className="flex items-center gap-4 flex-1 min-w-0 text-left group"
              >
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 border bg-cyan-400/15 border-cyan-400/35 text-cyan-300 group-hover:bg-cyan-400/25 transition-colors">
                  <Calendar className="w-6 h-6" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-300/80 uppercase tracking-[0.14em] mb-1">
                    <span>
                      {lang === 'es' ? 'RETO DIARIO' : 'DAILY CHALLENGE'} #{dailyDayNumber}
                    </span>
                    <span className="text-white/25" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400 tabular-nums">{countdown}</span>
                  </div>

                  <div className="text-lg sm:text-xl font-extrabold text-white tracking-tight truncate">
                    {lang === 'es'
                      ? `Meta de hoy: ${dailyTarget.toFixed(1)} cm`
                      : `Today's target: ${dailyTarget.toFixed(1)} cm`}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-400">
                    <span className="text-emerald-300">
                      {lang === 'es' ? 'Ranking Mundial Hoy' : 'Global Daily Board'}
                    </span>
                    {dailyStreakDays > 0 && (
                      <>
                        <span className="text-white/20" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-amber-300">
                          {lang === 'es' ? `Racha ${dailyStreakDays}d` : `${dailyStreakDays}d streak`}
                        </span>
                      </>
                    )}
                    {dailyBestAcc > 0 && (
                      <>
                        <span className="text-white/20" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-200 tabular-nums">
                          {lang === 'es'
                            ? `Mejor ${dailyBestAcc.toFixed(0)}%`
                            : `Best ${dailyBestAcc.toFixed(0)}%`}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shrink-0 group-hover:bg-cyan-300 transition-colors">
                  <span>{lang === 'es' ? 'Jugar' : 'Play'}</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>

              {dailyAttempts > 0 && (
                <button
                  onClick={() => {
                    audio.init();
                    audio.playClick();
                    onShareDaily();
                  }}
                  className="shrink-0 h-12 px-3.5 flex items-center justify-center gap-1.5 rounded-xl border font-mono text-xs font-bold transition-colors bg-amber-400/15 border-amber-400/50 text-amber-200 hover:bg-amber-400/25"
                  aria-label="Share daily result"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>

          {/* ORIGINAL SOLO vs PARTY SWITCHER */}
          <div className="w-full flex items-center justify-between gap-3 mb-3">
            <div className="w-full sm:w-auto grid grid-cols-2 p-1 glass-surface rounded-xl">
              <button
                onClick={() => handleScopeSwitch('solo')}
                className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all min-h-[38px] whitespace-nowrap ${
                  playScope === 'solo'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'SOLO · 1 JUGADOR' : 'SOLO · 1 PLAYER'}</span>
              </button>
              <button
                onClick={() => handleScopeSwitch('party')}
                className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all min-h-[38px] whitespace-nowrap ${
                  playScope === 'party'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'FIESTA · 2–20' : 'PARTY · 2–20'}</span>
              </button>
            </div>

            <span className="hidden md:inline font-mono text-[11px] text-slate-500">
              {playScope === 'solo'
                ? lang === 'es'
                  ? 'Toca cualquier modo para empezar al instante'
                  : 'Tap any mode for instant launch'
                : lang === 'es'
                  ? 'Pasa el móvil por turnos con Ruleta de Castigos'
                  : 'Pass-and-play turns with Punishment Roulette'}
            </span>
          </div>

          {/* ORIGINAL 3 PRIMARY CARDS GRID (UN DISPARO, SPRINT 15s, OBJETIVO) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 w-full mb-3">
            {/* Card 1: UN DISPARO / ONE SHOT */}
            <button
              onClick={() => handlePrimaryCardClick('dive')}
              className="group relative flex md:flex-col items-center md:items-start justify-between gap-4 p-3.5 glass-card-interactive hover:border-cyan-400/50 rounded-2xl hover:-translate-y-0.5 active:scale-[0.99] text-left"
            >
              <div className="flex items-center md:w-full md:justify-between gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/12 border border-cyan-400/30 border-t-cyan-200/40 text-cyan-300 flex items-center justify-center shrink-0 group-hover:bg-cyan-500/20 shadow-[0_4px_14px_rgba(34,211,238,0.14)] transition-colors">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="md:hidden">
                  <h2 className="text-base font-extrabold tracking-tight text-white uppercase leading-tight">
                    {lang === 'es' ? 'UN DISPARO' : 'ONE SHOT'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {lang === 'es' ? '1 impulso · Máxima inercia' : '1 swipe · Max inertia'}
                  </p>
                </div>
                <ChevronRight className="hidden md:block w-5 h-5 text-slate-600 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all" />
              </div>

              <div className="hidden md:block">
                <h2 className="text-xl font-extrabold tracking-tight text-white uppercase leading-tight">
                  {lang === 'es' ? 'UN DISPARO' : 'ONE SHOT'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {lang === 'es'
                    ? 'Un solo deslizamiento brutal. Máxima inercia.'
                    : 'One explosive swipe. Pure maximum inertia.'}
                </p>
              </div>

              <div className="flex flex-col md:flex-row md:w-full md:items-center md:justify-between items-end shrink-0 md:pt-3 md:border-t md:border-white/6">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                  {lang === 'es' ? 'Récord' : 'Best'}
                </span>
                <span className="font-mono text-sm sm:text-lg font-bold text-cyan-300 tabular-nums">
                  {records.dive.toFixed(1)}
                  <span className="text-xs opacity-65 ml-0.5">cm</span>
                </span>
              </div>
            </button>

            {/* Card 2: SPRINT 15s */}
            <button
              onClick={() => handlePrimaryCardClick('time')}
              className="group relative flex md:flex-col items-center md:items-start justify-between gap-4 p-3.5 glass-card-interactive hover:border-rose-400/50 rounded-2xl hover:-translate-y-0.5 active:scale-[0.99] text-left"
            >
              <div className="flex items-center md:w-full md:justify-between gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/12 border border-rose-400/30 border-t-rose-200/40 text-rose-400 flex items-center justify-center shrink-0 group-hover:bg-rose-500/20 shadow-[0_4px_14px_rgba(244,63,94,0.14)] transition-colors">
                  <Timer className="w-5 h-5" />
                </div>
                <div className="md:hidden">
                  <h2 className="text-base font-extrabold tracking-tight text-white uppercase leading-tight">
                    {lang === 'es' ? 'SPRINT 15s' : '15s SPRINT'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {lang === 'es' ? '15 seg · Máxima velocidad' : '15 sec · Maximum velocity'}
                  </p>
                </div>
                <ChevronRight className="hidden md:block w-5 h-5 text-slate-600 group-hover:text-rose-300 group-hover:translate-x-0.5 transition-all" />
              </div>

              <div className="hidden md:block">
                <h2 className="text-xl font-extrabold tracking-tight text-white uppercase leading-tight">
                  {lang === 'es' ? 'SPRINT 15s' : '15s SPRINT'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {lang === 'es'
                    ? '15 segundos a máxima velocidad sin límites.'
                    : '15 seconds all-out at maximum top speed.'}
                </p>
              </div>

              <div className="flex flex-col md:flex-row md:w-full md:items-center md:justify-between items-end shrink-0 md:pt-3 md:border-t md:border-white/6">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                  {lang === 'es' ? 'Récord' : 'Best'}
                </span>
                <span className="font-mono text-sm sm:text-lg font-bold text-rose-300 tabular-nums">
                  {records.time.toFixed(1)}
                  <span className="text-xs opacity-65 ml-0.5">cm</span>
                </span>
              </div>
            </button>

            {/* Card 3: OBJETIVO / TARGET HIT (with inline Pista: Golf Verde / Carbono Pro toggle) */}
            <div className="group relative flex flex-col justify-between p-3.5 glass-card-interactive hover:border-amber-400/50 rounded-2xl hover:-translate-y-0.5">
              <button
                onClick={() => handlePrimaryCardClick('target')}
                className="flex md:flex-col items-center md:items-start justify-between gap-4 w-full text-left flex-1"
              >
                <div className="flex items-center md:w-full md:justify-between gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-400/30 border-t-amber-200/40 text-amber-300 flex items-center justify-center shrink-0 group-hover:bg-amber-500/20 shadow-[0_4px_14px_rgba(251,191,36,0.14)] transition-colors">
                    <Target className="w-5 h-5" />
                  </div>
                  <div className="md:hidden">
                    <h2 className="text-base font-extrabold tracking-tight text-white uppercase leading-tight">
                      {lang === 'es' ? 'OBJETIVO' : 'TARGET HIT'}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {lang === 'es' ? '3 tiros · No te pases' : '3 shots · Don’t overshoot'}
                    </p>
                  </div>
                  <ChevronRight className="hidden md:block w-5 h-5 text-slate-600 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all" />
                </div>

                <div className="hidden md:block">
                  <h2 className="text-xl font-extrabold tracking-tight text-white uppercase leading-tight">
                    {lang === 'es' ? 'OBJETIVO' : 'TARGET HIT'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {lang === 'es'
                      ? '3 impulsos para clavar la meta sin pasarte.'
                      : '3 swipes to stop right on target without overshooting.'}
                  </p>
                </div>

                <div className="flex flex-col md:flex-row md:w-full md:items-center md:justify-between items-end shrink-0 md:pt-3 md:border-t md:border-white/6">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                    {lang === 'es' ? 'Precisión' : 'Best'}
                  </span>
                  <span className="font-mono text-sm sm:text-lg font-bold text-amber-300 tabular-nums">
                    {Math.floor(records.target)}
                    <span className="text-xs opacity-65 ml-0.5">%</span>
                  </span>
                </div>
              </button>

              <div className="mt-2 pt-1.5 border-t border-white/6 flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-500">{lang === 'es' ? 'Pista:' : 'Track:'}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTargetGolfMode();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 text-slate-200 transition-colors"
                >
                  {targetGolfMode
                    ? lang === 'es'
                      ? 'Golf Verde'
                      : 'Golf Green'
                    : lang === 'es'
                      ? 'Carbono Pro'
                      : 'Pro Carbon'}
                </button>
              </div>
            </div>
          </div>

          {/* COMPACT PRO MODES BAR (Racha Infinita · Pista Turbo · Duelo IA Fantasma) */}
          {playScope === 'solo' && (
            <div className="grid grid-cols-3 gap-2.5 w-full mb-3">
              <button
                onClick={() => {
                  audio.init();
                  audio.playCountdownGo();
                  onStartSoloMode('streak');
                }}
                className="group relative p-2.5 rounded-xl glass-card-interactive hover:border-orange-400/45 text-left"
              >
                <div className="flex flex-col items-start gap-1.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-orange-500/12 border border-orange-400/30 border-t-orange-200/35 text-orange-300 flex items-center justify-center shrink-0">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white uppercase leading-tight">
                      {lang === 'es' ? 'Racha' : 'Streak'}
                    </div>
                    <div className="text-[10px] font-mono text-orange-300 tabular-nums">
                      {Math.floor(records.streak)}×
                    </div>
                  </div>
                </div>
                <ChevronRight className="absolute right-2 top-2 w-3.5 h-3.5 text-slate-600 group-hover:text-orange-300 shrink-0 hidden sm:block" />
              </button>

              <button
                onClick={() => {
                  audio.init();
                  audio.playCountdownGo();
                  onStartSoloMode('pcg');
                }}
                className="group relative p-2.5 rounded-xl glass-card-interactive hover:border-emerald-400/45 text-left"
              >
                <div className="flex flex-col items-start gap-1.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/12 border border-emerald-400/30 border-t-emerald-200/35 text-emerald-300 flex items-center justify-center shrink-0">
                    <Gauge className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white uppercase leading-tight">
                      {lang === 'es' ? 'Pista Turbo' : 'Turbo Track'}
                    </div>
                    <div className="text-[10px] font-mono text-emerald-300 tabular-nums">
                      {records.pcg.toFixed(1)}cm
                    </div>
                  </div>
                </div>
                <ChevronRight className="absolute right-2 top-2 w-3.5 h-3.5 text-slate-600 group-hover:text-emerald-300 shrink-0 hidden sm:block" />
              </button>

              <button
                onClick={() => {
                  audio.init();
                  audio.playClick();
                  onOpenVersusAi();
                }}
                className="group relative p-2.5 rounded-xl glass-card-interactive hover:border-violet-400/45 text-left"
              >
                <div className="flex flex-col items-start gap-1.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-violet-500/12 border border-violet-400/30 border-t-violet-200/35 text-violet-300 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white uppercase leading-tight">
                      {lang === 'es' ? 'Vs IA' : 'Vs Ghost AI'}
                    </div>
                    <div className="text-[10px] font-mono text-violet-300 leading-tight">
                      {lang === 'es' ? 'Duelo en vivo' : 'Live rival'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="absolute right-2 top-2 w-3.5 h-3.5 text-slate-600 group-hover:text-violet-300 shrink-0 hidden sm:block" />
              </button>
            </div>
          )}

          {/* ORIGINAL FOOTER (PARTIDAS · XP · RACHA + Invitar a un amigo) */}
          <div className="mt-auto pt-2.5 border-t border-white/8 flex flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-6 text-[11px] sm:text-xs font-mono text-slate-400 min-w-0 flex-wrap">
              <div>
                <span className="text-slate-500 mr-1.5">
                  {lang === 'es' ? 'PARTIDAS' : 'RUNS'}
                </span>
                <span className="text-slate-100 font-bold tabular-nums">{totalRuns}</span>
              </div>
              <span className="text-white/15" aria-hidden="true">
                ·
              </span>
              <div>
                <span className="text-slate-500 mr-1.5">XP</span>
                <span className="text-cyan-300 font-bold tabular-nums">{xp}</span>
              </div>
              <span className="text-white/15" aria-hidden="true">
                ·
              </span>
              <div>
                <span className="text-slate-500 mr-1.5">
                  {lang === 'es' ? 'RACHA' : 'STREAK'}
                </span>
                <span className="text-amber-300 font-bold tabular-nums">{dailyStreakDays}d</span>
              </div>
            </div>

            <button
              onClick={handleInviteFriend}
              className="w-auto h-9 px-3 flex items-center justify-center gap-2 text-xs font-semibold shrink-0 text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-xl transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-cyan-300" />
              <span className="whitespace-nowrap">
                {inviteCopied
                  ? lang === 'es'
                    ? '¡Enlace copiado!'
                    : 'Link copied!'
                  : lang === 'es'
                    ? 'Invitar a un amigo'
                    : 'Invite a friend'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
