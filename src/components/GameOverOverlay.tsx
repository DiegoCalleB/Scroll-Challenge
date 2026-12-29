/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * High-Retention Post-Run Results Overlay:
 * Score count-up, Viral Equivalences, Live Global Rank feedback, Achievement/Mission unlocks,
 * Ghost AI & Deep-Link Challenge outcomes, and instant Replay / Share CTAs.
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Bot,
  CheckCircle2,
  Flame,
  Globe,
  Home,
  LogIn,
  RotateCcw,
  Share2,
  Trophy,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { audio } from '../audio';
import {
  AchievementDef,
  CompetitiveMode,
  DailyMission,
  getViralEquivalence,
  IncomingChallenge,
  Language,
} from '../game/progression';
import { ScoreSubmissionResult } from '../lib/api';

export interface RunSummaryData {
  mode: CompetitiveMode;
  isDaily: boolean;
  dailyDayNumber?: number;
  score: number;
  depth: number;
  targetDepth: number;
  peakSpeed: number;
  streakCount: number;
  isNewRecord: boolean;
  xpEarned: number;
  newlyUnlockedAchievements: AchievementDef[];
  newlyCompletedMissions: DailyMission[];
  versusAiResult: {
    difficulty: string;
    aiScore: number;
    playerWon: boolean;
    tie: boolean;
  } | null;
  challengeResult: {
    challenge: IncomingChallenge;
    playerWon: boolean;
  } | null;
  pcgSeed?: number;
  previousBest?: number;
  maxCombo?: number;
}

interface GameOverOverlayProps {
  summary: RunSummaryData;
  lang: Language;
  user: User | null;
  authBusy: boolean;
  submission: ScoreSubmissionResult | null;
  submitting: boolean;
  onReplay: () => void;
  onOpenShare: () => void;
  onOpenLeaderboard: () => void;
  onSignInAndPublish: () => Promise<void>;
  onMainMenu: () => void;
}

const MODE_TITLES: Record<string, { en: string; es: string }> = {
  dive: { en: 'One Shot', es: 'Un Disparo' },
  time: { en: '15s Sprint', es: 'Sprint 15s' },
  target: { en: 'Target Match', es: 'Objetivo' },
  streak: { en: 'Endless Streak', es: 'Racha Infinita' },
  pcg: { en: 'Turbo Track', es: 'Pista Turbo' },
  daily: { en: 'Daily Challenge', es: 'Reto Diario' },
};

export const GameOverOverlay: React.FC<GameOverOverlayProps> = ({
  summary,
  lang,
  user,
  authBusy,
  submission,
  submitting,
  onReplay,
  onOpenShare,
  onOpenLeaderboard,
  onSignInAndPublish,
  onMainMenu,
}) => {
  const [displayScore, setDisplayScore] = useState(0);

  const isPct = summary.mode === 'target' || summary.isDaily;
  const isStreak = summary.mode === 'streak';
  const unit = isPct ? '%' : isStreak ? '×' : ' cm';

  useEffect(() => {
    const start = performance.now();
    const duration = 520;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(summary.score * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [summary.score]);

  const eq = getViralEquivalence(summary.mode, summary.score, summary.peakSpeed, lang);
  const rankInfo = summary.isDaily ? submission?.daily || submission?.global : submission?.global;

  const modeTitle = summary.isDaily
    ? `${MODE_TITLES.daily[lang]}${summary.dailyDayNumber ? ` #${summary.dailyDayNumber}` : ''}`
    : MODE_TITLES[summary.mode]?.[lang] || summary.mode;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#04070e]/85 backdrop-blur-lg p-3 sm:p-5 overflow-y-auto"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ y: 20, scale: 0.97, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md glass-modal rounded-3xl p-5 sm:p-6 my-auto"
      >
        {/* Top Mode & Status Line */}
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 uppercase tracking-[0.14em] mb-2">
          <span>{modeTitle}</span>
          <span className="text-emerald-300">+{summary.xpEarned} XP</span>
        </div>

        {/* Hero Score */}
        <div className="text-center py-2">
          {summary.isNewRecord && (
            <div className="inline-flex items-center gap-1.5 text-amber-300 font-mono text-xs font-bold uppercase tracking-wider mb-1">
              <Flame className="w-4 h-4" />
              <span>{lang === 'es' ? 'Nuevo récord personal' : 'New personal record'}</span>
            </div>
          )}

          <div className="font-mono text-6xl sm:text-7xl font-black tracking-tight tabular-nums text-white leading-none">
            {isStreak ? Math.round(displayScore) : displayScore.toFixed(1)}
            <span className="text-2xl text-cyan-300 ml-1">{unit}</span>
          </div>

          {(summary.mode === 'target' || summary.isDaily) && (
            <div className="mt-1.5 flex flex-col items-center gap-1">
              <div className="text-xs font-mono text-slate-400 tabular-nums">
                {summary.depth.toFixed(1)} cm / {summary.targetDepth.toFixed(1)} cm
              </div>
              {summary.score === 100 && (
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
                  {lang === 'es' ? '¡CLAVADO! (±2 mm)' : 'DEAD-ON! (±2 mm)'}
                </div>
              )}
              {summary.score >= 96 && summary.score < 100 && (
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                  {lang === 'es'
                    ? `🔥 ¡A solo ${Math.round((summary.targetDepth - summary.depth) * 10)} mm del 100%!`
                    : `🔥 Only ${Math.round((summary.targetDepth - summary.depth) * 10)} mm from 100%!`}
                </div>
              )}
              {summary.score === 0 && summary.depth > summary.targetDepth + 0.2 && (
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-400">
                  {summary.depth - summary.targetDepth <= 1.2
                    ? lang === 'es'
                      ? `😱 ¡Te pasaste por solo ${Math.round((summary.depth - summary.targetDepth) * 10)} mm!`
                      : `😱 Overshot by just ${Math.round((summary.depth - summary.targetDepth) * 10)} mm!`
                    : lang === 'es'
                      ? `Te pasaste +${(summary.depth - summary.targetDepth).toFixed(1)} cm`
                      : `Overshot +${(summary.depth - summary.targetDepth).toFixed(1)} cm`}
                </div>
              )}
            </div>
          )}

          {/* Near-Miss Record Psychology Banner for Distance Modes */}
          {!isPct &&
            !isStreak &&
            !summary.isNewRecord &&
            typeof summary.previousBest === 'number' &&
            summary.previousBest > 10 &&
            summary.previousBest - summary.score > 0 &&
            summary.previousBest - summary.score <= 8 && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
                <span>
                  {lang === 'es'
                    ? `🔥 ¡A solo ${(summary.previousBest - summary.score).toFixed(1)} cm de tu récord!`
                    : `🔥 Only ${(summary.previousBest - summary.score).toFixed(1)} cm from your record!`}
                </span>
              </div>
            )}

          {/* Sprint 15s Max Rhythm Flow Combo */}
          {summary.mode === 'time' && typeof summary.maxCombo === 'number' && summary.maxCombo >= 5 && (
            <div className="mt-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-fuchsia-300">
              {lang === 'es'
                ? `⚡ COMBO DE RITMO MÁX ×${summary.maxCombo}`
                : `⚡ MAX RHYTHM COMBO ×${summary.maxCombo}`}
            </div>
          )}
        </div>

        {/* Viral Equivalence Callout */}
        <div className="mt-3 p-3.5 rounded-2xl glass-inset text-center">
          <div className="text-sm font-bold text-slate-100">{eq.headline}</div>
          <div className="text-[11px] font-mono text-slate-400 mt-0.5">{eq.detail}</div>
        </div>

        {/* Versus AI Result */}
        {summary.versusAiResult && (
          <div
            className={`mt-3 p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
              summary.versusAiResult.playerWon
                ? 'bg-emerald-500/12 border-emerald-400/40'
                : 'bg-violet-500/12 border-violet-400/35'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Bot className="w-5 h-5 text-violet-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white">
                  {summary.versusAiResult.tie
                    ? lang === 'es'
                      ? 'Empate contra la IA'
                      : 'Tied with Ghost AI'
                    : summary.versusAiResult.playerWon
                      ? lang === 'es'
                        ? '¡Venciste a la IA Fantasma!'
                        : 'You beat Ghost AI!'
                      : lang === 'es'
                        ? 'La IA Fantasma ganó esta ronda'
                        : 'Ghost AI took this round'}
                </div>
                <div className="text-[11px] font-mono text-slate-300">
                  IA ({summary.versusAiResult.difficulty}):{' '}
                  {summary.versusAiResult.aiScore.toFixed(1)}
                  {isPct ? '%' : ' cm'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Incoming Deep-Link Challenge Result */}
        {summary.challengeResult && (
          <div
            className={`mt-3 p-3.5 rounded-2xl border ${
              summary.challengeResult.playerWon
                ? 'bg-amber-400/15 border-amber-400/45'
                : 'bg-rose-500/12 border-rose-400/35'
            }`}
          >
            <div className="text-xs font-extrabold text-white">
              {summary.challengeResult.playerWon
                ? lang === 'es'
                  ? `¡Superaste el reto de ${summary.challengeResult.challenge.challengerName}!`
                  : `You crushed ${summary.challengeResult.challenge.challengerName}'s ghost!`
                : lang === 'es'
                  ? `${summary.challengeResult.challenge.challengerName} sigue arriba (${summary.challengeResult.challenge.score}${unit})`
                  : `${summary.challengeResult.challenge.challengerName} still leads (${summary.challengeResult.challenge.score}${unit})`}
            </div>
          </div>
        )}

        {/* World Leaderboard Rank Strip / Guest Sign-In CTA */}
        <div className="mt-3">
          {user ? (
            <button
              onClick={() => {
                audio.playClick();
                onOpenLeaderboard();
              }}
              className="w-full p-3.5 rounded-2xl bg-cyan-400/10 hover:bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-2.5 text-left min-w-0">
                <Globe className="w-4 h-4 text-cyan-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {submitting
                      ? lang === 'es'
                        ? 'Publicando marca en Ranking Mundial...'
                        : 'Publishing to World Leaderboard...'
                      : rankInfo
                        ? lang === 'es'
                          ? `#${rankInfo.rank} Mundial · Top ${rankInfo.percentile}%`
                          : `#${rankInfo.rank} World · Top ${rankInfo.percentile}%`
                        : lang === 'es'
                          ? 'Ver Ranking Mundial'
                          : 'View World Leaderboard'}
                  </div>
                  {rankInfo && (
                    <div className="text-[11px] font-mono text-slate-400">
                      {rankInfo.totalPlayers}{' '}
                      {lang === 'es' ? 'jugadores en este modo' : 'ranked players'}
                    </div>
                  )}
                </div>
              </div>
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
            </button>
          ) : (
            <div className="p-3.5 rounded-2xl bg-cyan-500/[0.08] border border-cyan-400/25 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-200 leading-snug">
                {lang === 'es'
                  ? 'Entra con Google para subir esta marca al Ranking Mundial'
                  : 'Sign in with Google to post this score to World Rankings'}
              </div>
              <button
                onClick={() => {
                  audio.playClick();
                  onSignInAndPublish();
                }}
                disabled={authBusy}
                className="h-9 px-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-[11px] flex items-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Google</span>
              </button>
            </div>
          )}
        </div>

        {/* Unlocked Achievements & Completed Missions */}
        {(summary.newlyUnlockedAchievements.length > 0 ||
          summary.newlyCompletedMissions.length > 0) && (
          <div className="mt-3 space-y-1.5">
            {summary.newlyUnlockedAchievements.map((ach) => (
              <div
                key={ach.id}
                className="px-3.5 py-2.5 rounded-xl bg-amber-400/12 border border-amber-400/35 flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex items-center gap-2 font-bold text-amber-200 truncate">
                  <Award className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {lang === 'es' ? 'Logro:' : 'Unlocked:'} {ach.title[lang]}
                  </span>
                </span>
                <span className="font-mono text-emerald-300 shrink-0">+{ach.xpReward} XP</span>
              </div>
            ))}
            {summary.newlyCompletedMissions.map((m) => (
              <div
                key={m.id}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-400/12 border border-emerald-400/35 flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex items-center gap-2 font-bold text-emerald-200 truncate">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">{m.label[lang]}</span>
                </span>
                <span className="font-mono text-emerald-300 shrink-0">+{m.xpReward} XP</span>
              </div>
            ))}
          </div>
        )}

        {/* Primary & Secondary Action Buttons */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            onClick={() => {
              audio.init();
              audio.playCountdownGo();
              onReplay();
            }}
            className="w-full h-12 rounded-2xl bg-cyan-400 hover:bg-cyan-300 active:scale-[0.99] text-slate-950 font-extrabold tracking-wider text-sm uppercase flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(34,211,238,0.28)] transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{lang === 'es' ? 'Jugar de nuevo' : 'Play again'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                audio.playClick();
                onOpenShare();
              }}
              className="h-11 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 border-t-amber-200/45 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Retar / Tarjeta' : 'Challenge / Card'}</span>
            </button>
            <button
              onClick={() => {
                audio.playClick();
                onMainMenu();
              }}
              className="h-11 rounded-xl glass-chip hover:bg-white/[0.11] text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Menú' : 'Menu'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
