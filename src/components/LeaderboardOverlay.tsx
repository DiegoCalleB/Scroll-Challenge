/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Global (PostgreSQL), Daily, and Local Hall of Fame Leaderboard Overlay
 */

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import { Trophy, Crown, X, Globe, Calendar, HardDrive, RefreshCw, LogIn } from 'lucide-react';
import { User } from 'firebase/auth';
import { audio } from '../audio';
import { CompetitiveMode, Language } from '../game/progression';
import {
  fetchDailyLeaderboard,
  fetchGlobalLeaderboard,
  GlobalLeaderboardResponse,
} from '../lib/api';

interface LeaderboardOverlayProps {
  onClose: () => void;
  lang: Language;
  todayKey: string;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
}

const MODE_TABS: { id: CompetitiveMode; en: string; es: string }[] = [
  { id: 'dive', en: 'One Shot', es: 'Un Disparo' },
  { id: 'time', en: '15s Sprint', es: 'Sprint 15s' },
  { id: 'target', en: 'Target', es: 'Objetivo' },
  { id: 'streak', en: 'Streak', es: 'Racha' },
  { id: 'pcg', en: 'Turbo', es: 'Turbo' },
];

function formatScoreValue(mode: string, val: number): { main: string; unit: string } {
  if (mode === 'target' || mode === 'daily') {
    return { main: val.toFixed(1), unit: '%' };
  }
  if (mode === 'streak') {
    return { main: String(Math.floor(val)), unit: '×' };
  }
  return { main: val.toFixed(1), unit: 'cm' };
}

export const LeaderboardOverlay: React.FC<LeaderboardOverlayProps> = ({
  onClose,
  lang,
  todayKey,
  user,
  authBusy,
  onSignIn,
}) => {
  const [scope, setScope] = useState<'global' | 'daily' | 'local'>('global');
  const [mode, setMode] = useState<CompetitiveMode>('dive');
  const [remoteData, setRemoteData] = useState<GlobalLeaderboardResponse | null>(null);
  const [localScores, setLocalScores] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    // The header subtitle falls back to the local count in every scope, so
    // keep it fresh even when the remote board is the visible one.
    try {
      const parsed = JSON.parse(localStorage.getItem(`sc_scores_${mode}`) || '[]');
      setLocalScores(Array.isArray(parsed) ? parsed.slice(0, 50) : []);
    } catch {
      setLocalScores([]);
    }
    if (scope === 'local') {
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res =
        scope === 'daily'
          ? await fetchDailyLeaderboard(todayKey, 100)
          : await fetchGlobalLeaderboard(mode, 100);
      setRemoteData(res);
    } catch (err: any) {
      setError(
        lang === 'es'
          ? 'No pudimos conectar con el ranking mundial. Reintenta en unos segundos.'
          : 'Could not reach the global leaderboard. Please retry.'
      );
      setRemoteData(null);
    } finally {
      setLoading(false);
    }
  }, [scope, mode, todayKey, lang]);

  useEffect(() => {
    loadData();
  }, [loadData, user?.uid]);

  const activeModeKey = scope === 'daily' ? 'daily' : mode;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#04070e]/85 backdrop-blur-lg p-3 sm:p-5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-2xl w-full p-5 sm:p-6 glass-modal rounded-3xl max-h-[88vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex justify-between items-center gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400/12 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-none truncate">
                {lang === 'es' ? 'Ranking Mundial' : 'World Rankings'}
              </h2>
              <p className="text-[11px] sm:text-xs font-mono text-slate-400 mt-1 truncate">
                {scope === 'global' && remoteData
                  ? `${remoteData.totalPlayers} ${lang === 'es' ? 'jugadores clasificados' : 'ranked players'}`
                  : scope === 'daily' && remoteData
                    ? `${todayKey} · ${remoteData.totalPlayers} ${lang === 'es' ? 'hoy' : 'today'}`
                    : lang === 'es'
                      ? `${localScores.length} ${localScores.length === 1 ? 'partida guardada' : 'partidas guardadas'}`
                      : `${localScores.length} saved local ${localScores.length === 1 ? 'run' : 'runs'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {scope !== 'local' && (
              <button
                onClick={() => {
                  audio.playClick();
                  loadData();
                }}
                aria-label={lang === 'es' ? 'Actualizar' : 'Refresh'}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              onClick={() => {
                audio.playClick();
                onClose();
              }}
              aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scope Selector */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950/80 rounded-xl border border-white/8 mb-3">
          <button
            onClick={() => {
              audio.playClick();
              setScope('global');
            }}
            className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              scope === 'global'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === 'es' ? 'Mundial' : 'World'}</span>
          </button>
          <button
            onClick={() => {
              audio.playClick();
              setScope('daily');
            }}
            className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              scope === 'daily'
                ? 'bg-emerald-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{lang === 'es' ? 'Reto Hoy' : 'Daily'}</span>
          </button>
          <button
            onClick={() => {
              audio.playClick();
              setScope('local');
            }}
            className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              scope === 'local'
                ? 'bg-white text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>{lang === 'es' ? 'Local' : 'Local'}</span>
          </button>
        </div>

        {/* Mode Filter Tabs (hidden in Daily scope) */}
        {scope !== 'daily' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 mb-3">
            {MODE_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  audio.playClick();
                  setMode(tab.id);
                }}
                className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  mode === tab.id
                    ? 'bg-white/12 border-cyan-400/50 text-white'
                    : 'bg-white/[0.03] border-white/8 text-slate-400 hover:text-white'
                }`}
              >
                {tab[lang]}
              </button>
            ))}
          </div>
        )}

        {/* Guest Sign-In Prompt OR My Global Rank Strip */}
        {scope !== 'local' && !user && (
          <div className="mb-3 p-3.5 rounded-2xl bg-cyan-500/[0.08] border border-cyan-400/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-200 leading-relaxed">
              {lang === 'es'
                ? 'Inicia sesión con Google para publicar tus marcas verificadas en el Ranking Mundial.'
                : 'Sign in with Google to publish your verified scores to the World Leaderboard.'}
            </div>
            <button
              onClick={() => {
                audio.playClick();
                onSignIn();
              }}
              disabled={authBusy}
              className="h-10 px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Entrar con Google' : 'Sign in with Google'}</span>
            </button>
          </div>
        )}

        {scope !== 'local' && user && remoteData?.myEntry && (
          <div className="mb-3 px-4 py-3 rounded-2xl bg-cyan-400/10 border border-cyan-400/35 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono text-sm font-bold text-cyan-300 tabular-nums">
                #{remoteData.myEntry.rank}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {remoteData.myEntry.nickname}{' '}
                  <span className="text-xs font-mono text-cyan-300">
                    ({lang === 'es' ? 'Tú' : 'You'})
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {remoteData.myEntry.country} · Lv {remoteData.myEntry.level}
                  {remoteData.myEntry.equippedTitle ? ` · ${remoteData.myEntry.equippedTitle}` : ''}
                </div>
              </div>
            </div>
            <div className="font-mono text-lg font-bold text-cyan-300 tabular-nums shrink-0">
              {formatScoreValue(activeModeKey, remoteData.myEntry.bestScore).main}
              <span className="text-xs text-slate-300 ml-0.5">
                {formatScoreValue(activeModeKey, remoteData.myEntry.bestScore).unit}
              </span>
            </div>
          </div>
        )}

        {/* List Area */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2 no-scrollbar min-h-[220px]">
          {scope !== 'local' ? (
            loading ? (
              <div className="space-y-2 py-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 rounded-2xl bg-white/[0.03] border border-white/6 animate-pulse"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="py-12 text-center flex flex-col items-center gap-3">
                <p className="text-xs text-rose-300 max-w-xs">{error}</p>
                <button
                  onClick={loadData}
                  className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                >
                  {lang === 'es' ? 'Reintentar' : 'Retry'}
                </button>
              </div>
            ) : !remoteData || remoteData.entries.length === 0 ? (
              <div className="py-14 text-center text-xs font-mono text-slate-400">
                {lang === 'es'
                  ? 'Todavía no hay marcas aquí. ¡Sé el primero en coronarte #1 Mundial!'
                  : 'No scores posted yet. Be the first to claim #1 in the world!'}
              </div>
            ) : (
              remoteData.entries.map((row) => {
                const fmt = formatScoreValue(activeModeKey, row.bestScore);
                const rankColor =
                  row.rank === 1
                    ? 'text-amber-300 bg-amber-400/15 border-amber-400/35'
                    : row.rank === 2
                      ? 'text-slate-200 bg-slate-300/15 border-slate-300/30'
                      : row.rank === 3
                        ? 'text-orange-300 bg-orange-400/15 border-orange-400/30'
                        : 'text-slate-400 bg-white/[0.03] border-white/8';

                return (
                  <div
                    key={`${row.uid}-${row.rank}`}
                    className={`flex justify-between items-center p-3 border rounded-2xl ${
                      row.isMe
                        ? 'bg-cyan-400/10 border-cyan-400/40'
                        : row.rank <= 3
                          ? 'bg-white/[0.04] border-white/12'
                          : 'bg-white/[0.02] border-white/6'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center font-mono text-xs font-bold shrink-0 tabular-nums ${rankColor}`}
                      >
                        {row.rank === 1 ? <Crown className="w-4 h-4" /> : `#${row.rank}`}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {row.nickname}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 truncate">
                          {row.country} · Lv {row.level}
                          {row.equippedTitle ? ` · ${row.equippedTitle}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-cyan-300 text-lg font-bold shrink-0 ml-2 tabular-nums">
                      {fmt.main}
                      <span className="text-[11px] text-slate-400 ml-0.5">{fmt.unit}</span>
                    </div>
                  </div>
                );
              })
            )
          ) : localScores.length === 0 ? (
            <div className="text-slate-400 text-center font-mono py-14 text-xs">
              {lang === 'es'
                ? '¡Juega tu primera partida en este modo para registrar un récord!'
                : 'Play your first run in this mode to set a record!'}
            </div>
          ) : (
            localScores.map((s, i) => {
              const fmt = formatScoreValue(mode, Number(s.depth) || 0);
              return (
                <div
                  key={s.id || i}
                  className="flex justify-between items-center p-3 border rounded-2xl bg-white/[0.02] border-white/8"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-center font-mono text-xs font-bold text-slate-400 shrink-0">
                      {i === 0 ? <Crown className="w-4 h-4 text-amber-300" /> : `#${i + 1}`}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {s.nickname || 'Player'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {s.date ? new Date(s.date).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US') : ''}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-cyan-300 text-lg font-bold shrink-0 ml-2 tabular-nums">
                    {fmt.main}
                    <span className="text-[11px] text-slate-400 ml-0.5">{fmt.unit}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
