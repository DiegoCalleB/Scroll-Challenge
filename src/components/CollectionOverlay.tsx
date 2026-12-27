/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Unlockable Collection Drawer: Track Themes, Kinetic Trails & Achievements / Titles
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Award, Check, Lock, Palette, Sparkles, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  KINETIC_TRAILS,
  Language,
  TRACK_THEMES,
} from '../game/progression';
import { audio } from '../audio';

interface CollectionOverlayProps {
  lang: Language;
  level: number;
  xp: number;
  unlockedAchievements: string[];
  equippedTheme: string;
  equippedTrail: string;
  equippedTitle: string;
  onSelectTheme: (id: string) => void;
  onSelectTrail: (id: string) => void;
  onSelectTitle: (title: string) => void;
  onClose: () => void;
}

export const CollectionOverlay: React.FC<CollectionOverlayProps> = ({
  lang,
  level,
  xp,
  unlockedAchievements,
  equippedTheme,
  equippedTrail,
  equippedTitle,
  onSelectTheme,
  onSelectTrail,
  onSelectTitle,
  onClose,
}) => {
  const [tab, setTab] = useState<'themes' | 'trails' | 'achievements'>('themes');
  const unlockedSet = new Set(unlockedAchievements);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#04070e]/90 backdrop-blur-lg p-3 sm:p-5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-2xl w-full p-5 sm:p-6 border border-white/10 bg-[#090f1d] rounded-3xl max-h-[88vh] flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">
              {lang === 'es' ? 'Colección y Recompensas' : 'Collection & Unlocks'}
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-0.5">
              {lang === 'es' ? `Nivel ${level}` : `Level ${level}`} · {xp} XP ·{' '}
              {unlockedAchievements.length}/{ACHIEVEMENTS.length}{' '}
              {lang === 'es' ? 'logros' : 'achievements'}
            </p>
          </div>
          <button
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
            className="w-11 h-11 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950/80 rounded-xl border border-white/8 mb-4">
          <button
            onClick={() => {
              audio.playClick();
              setTab('themes');
            }}
            className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'themes'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{lang === 'es' ? 'Pistas' : 'Tracks'}</span>
          </button>
          <button
            onClick={() => {
              audio.playClick();
              setTab('trails');
            }}
            className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'trails'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'es' ? 'Estelas' : 'Trails'}</span>
          </button>
          <button
            onClick={() => {
              audio.playClick();
              setTab('achievements');
            }}
            className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'achievements'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>{lang === 'es' ? 'Logros' : 'Titles'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pr-1">
          {tab === 'themes' &&
            TRACK_THEMES.map((theme) => {
              const unlocked = level >= theme.unlockLevel;
              const active = equippedTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  disabled={!unlocked}
                  onClick={() => {
                    audio.playClick();
                    onSelectTheme(theme.id);
                  }}
                  className={`w-full flex items-center justify-between gap-4 p-4 rounded-2xl border text-left transition-all ${
                    active
                      ? 'bg-white/[0.06] border-cyan-400/60'
                      : unlocked
                        ? 'bg-white/[0.02] border-white/8 hover:border-white/20'
                        : 'bg-white/[0.015] border-white/6 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-12 h-12 rounded-xl border border-white/15 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${theme.bgTop} 15%, ${theme.primary} 85%, ${theme.hot} 100%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {theme.name[lang]}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        {unlocked
                          ? active
                            ? lang === 'es'
                              ? 'Equipada'
                              : 'Equipped'
                            : lang === 'es'
                              ? 'Desbloqueada · Toca para equipar'
                              : 'Unlocked · Tap to equip'
                          : lang === 'es'
                            ? `Desbloquea en Nivel ${theme.unlockLevel}`
                            : `Unlocks at Level ${theme.unlockLevel}`}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {active ? (
                      <div className="w-9 h-9 rounded-xl bg-cyan-400/20 border border-cyan-400/50 text-cyan-300 flex items-center justify-center">
                        <Check className="w-4 h-4" />
                      </div>
                    ) : !unlocked ? (
                      <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 text-slate-500 flex items-center justify-center">
                        <Lock className="w-4 h-4" />
                      </div>
                    ) : null}
                  </div>
                </button>
              );
            })}

          {tab === 'trails' &&
            KINETIC_TRAILS.map((trail) => {
              const unlocked = level >= trail.unlockLevel;
              const active = equippedTrail === trail.id;
              return (
                <button
                  key={trail.id}
                  disabled={!unlocked}
                  onClick={() => {
                    audio.playClick();
                    onSelectTrail(trail.id);
                  }}
                  className={`w-full flex items-center justify-between gap-4 p-4 rounded-2xl border text-left transition-all ${
                    active
                      ? 'bg-white/[0.06] border-cyan-400/60'
                      : unlocked
                        ? 'bg-white/[0.02] border-white/8 hover:border-white/20'
                        : 'bg-white/[0.015] border-white/6 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-12 h-12 rounded-xl border border-white/15 shrink-0"
                      style={{
                        background: trail.rainbow
                          ? 'linear-gradient(135deg, #22d3ee, #a78bfa, #f472b6, #fbbf24)'
                          : `linear-gradient(135deg, #090f1d 10%, ${trail.colorEnd} 100%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {trail.name[lang]}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        {unlocked
                          ? active
                            ? lang === 'es'
                              ? 'Equipada'
                              : 'Equipped'
                            : lang === 'es'
                              ? 'Desbloqueada · Toca para equipar'
                              : 'Unlocked · Tap to equip'
                          : lang === 'es'
                            ? `Desbloquea en Nivel ${trail.unlockLevel}`
                            : `Unlocks at Level ${trail.unlockLevel}`}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {active ? (
                      <div className="w-9 h-9 rounded-xl bg-cyan-400/20 border border-cyan-400/50 text-cyan-300 flex items-center justify-center">
                        <Check className="w-4 h-4" />
                      </div>
                    ) : !unlocked ? (
                      <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 text-slate-500 flex items-center justify-center">
                        <Lock className="w-4 h-4" />
                      </div>
                    ) : null}
                  </div>
                </button>
              );
            })}

          {tab === 'achievements' &&
            ACHIEVEMENTS.map((ach) => {
              const unlocked = unlockedSet.has(ach.id);
              const titleText = ach.playerTitle[lang];
              const equipped = unlocked && equippedTitle === titleText;
              return (
                <button
                  key={ach.id}
                  disabled={!unlocked}
                  onClick={() => {
                    audio.playClick();
                    onSelectTitle(equipped ? '' : titleText);
                  }}
                  className={`w-full flex items-center justify-between gap-4 p-4 rounded-2xl border text-left transition-all ${
                    equipped
                      ? 'bg-amber-400/10 border-amber-400/50'
                      : unlocked
                        ? 'bg-white/[0.03] border-white/10 hover:border-white/20'
                        : 'bg-white/[0.015] border-white/6 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white truncate">
                        {ach.title[lang]}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-300 shrink-0">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{ach.desc[lang]}</div>
                    <div className="text-[11px] font-mono text-amber-300/90 mt-1">
                      {lang === 'es' ? 'Título:' : 'Title:'} {titleText}
                    </div>
                  </div>
                  <div className="shrink-0 text-xs font-mono">
                    {equipped ? (
                      <span className="text-amber-300 font-bold">
                        {lang === 'es' ? 'Activo' : 'Active'}
                      </span>
                    ) : unlocked ? (
                      <span className="text-cyan-300">
                        {lang === 'es' ? 'Equipar' : 'Equip'}
                      </span>
                    ) : (
                      <Lock className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                </button>
              );
            })}
        </div>
      </motion.div>
    </motion.div>
  );
};
