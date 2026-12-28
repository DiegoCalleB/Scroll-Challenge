/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Configuration & Utility Modals: Profile (Google Sign-In + Country), How To Play,
 * Versus Ghost AI Config, Party Mode 2.0 Config (1/3/5 rounds), and Target Match Config.
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bot,
  Check,
  Flame,
  Flag,
  HelpCircle,
  LogIn,
  LogOut,
  Palette,
  Play,
  ShieldCheck,
  Target,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { audio } from '../audio';
import { GhostDifficulty } from '../ai/ghostEngine';
import { AgeRange, DEFAULT_AGE_RANGE } from '../game/punishments';
import { getLevelInfo, Language } from '../game/progression';

const COUNTRIES: { code: string; label: string }[] = [
  { code: 'GLOBAL', label: 'Global' },
  { code: 'ES', label: 'España (ES)' },
  { code: 'MX', label: 'México (MX)' },
  { code: 'AR', label: 'Argentina (AR)' },
  { code: 'CO', label: 'Colombia (CO)' },
  { code: 'CL', label: 'Chile (CL)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'FR', label: 'France (FR)' },
  { code: 'DE', label: 'Deutschland (DE)' },
  { code: 'IT', label: 'Italia (IT)' },
  { code: 'PT', label: 'Portugal (PT)' },
  { code: 'BR', label: 'Brasil (BR)' },
  { code: 'JP', label: 'Japan (JP)' },
  { code: 'KR', label: 'Korea (KR)' },
];

/* -------------------------------------------------------------------------- */
/* PROFILE OVERLAY (GOOGLE SIGN-IN + NICKNAME + COUNTRY + PREFERENCES)        */
/* -------------------------------------------------------------------------- */

interface ProfileOverlayProps {
  lang: Language;
  xp: number;
  nickname: string;
  country: string;
  equippedTitle: string;
  burnoutEnabled: boolean;
  soundEnabled: boolean;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  onSaveProfile: (nickname: string, country: string) => void;
  onToggleBurnout: () => void;
  onToggleSound: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenCollection: () => void;
  onClose: () => void;
}

export const ProfileOverlay: React.FC<ProfileOverlayProps> = ({
  lang,
  xp,
  nickname,
  country,
  equippedTitle,
  burnoutEnabled,
  soundEnabled,
  user,
  authBusy,
  authError,
  onSaveProfile,
  onToggleBurnout,
  onToggleSound,
  onSignIn,
  onSignOut,
  onOpenCollection,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(nickname);
  const [countryInput, setCountryInput] = useState(country || 'GLOBAL');
  const [savedNotice, setSavedNotice] = useState(false);

  const lvl = getLevelInfo(xp);

  const handleSave = () => {
    audio.playClick();
    const clean = nameInput.trim().slice(0, 20) || 'Player';
    setNameInput(clean);
    onSaveProfile(clean, countryInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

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
        className="max-w-md w-full p-5 sm:p-6 border border-white/10 bg-[#090f1d] rounded-3xl max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">
              {lang === 'es' ? 'Perfil y Cuenta' : 'Profile & Account'}
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-0.5">
              {lang === 'es' ? `Nivel ${lvl.level}` : `Level ${lvl.level}`} · {lvl.currentXp} /{' '}
              {lvl.nextLevelXp} XP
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

        {/* XP Progress */}
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/8 mb-4">
          <div className="flex items-center justify-between text-xs font-mono mb-2">
            <span className="text-white font-bold">
              {nickname}
              {equippedTitle ? ` · ${equippedTitle}` : ''}
            </span>
            <span className="text-cyan-300 tabular-nums">{Math.round(lvl.progress)}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all duration-300"
              style={{ width: `${lvl.progress}%` }}
            />
          </div>
          <button
            onClick={() => {
              audio.playClick();
              onClose();
              onOpenCollection();
            }}
            className="mt-3 w-full h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-cyan-200 flex items-center justify-center gap-2"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>
              {lang === 'es'
                ? 'Abrir Colección (Pistas, Estelas y Títulos)'
                : 'Open Collection (Tracks, Trails & Titles)'}
            </span>
          </button>
        </div>

        {/* Google Account Connection */}
        <div className="p-4 rounded-2xl bg-cyan-500/[0.07] border border-cyan-400/25 mb-4">
          {user ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-emerald-300 uppercase tracking-wider">
                  {lang === 'es' ? 'Conectado al Ranking Mundial' : 'Connected to World Rankings'}
                </div>
                <div className="text-sm font-bold text-white truncate mt-0.5">
                  {user.displayName || user.email || nickname}
                </div>
                {user.email && (
                  <div className="text-[11px] font-mono text-slate-400 truncate">{user.email}</div>
                )}
              </div>
              <button
                onClick={() => {
                  audio.playClick();
                  onSignOut();
                }}
                disabled={authBusy}
                className="h-10 px-3.5 rounded-xl bg-white/[0.07] hover:bg-rose-500/20 border border-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Salir' : 'Sign out'}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="text-xs text-slate-200 leading-relaxed">
                {lang === 'es'
                  ? 'Conecta tu cuenta de Google para sincronizar tus récords locales y aparecer en el Top 100 Mundial.'
                  : 'Connect Google to sync your local records and compete on the Global Top 100.'}
              </div>
              {authError && <div className="text-xs text-rose-300 font-mono">{authError}</div>}
              <button
                onClick={() => {
                  audio.playClick();
                  onSignIn();
                }}
                disabled={authBusy}
                className="w-full h-11 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {authBusy
                    ? lang === 'es'
                      ? 'Conectando...'
                      : 'Connecting...'
                    : lang === 'es'
                      ? 'Entrar con Google'
                      : 'Sign in with Google'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Nickname & Country */}
        <div className="space-y-3 mb-5">
          <div>
            <label className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
              {lang === 'es' ? 'Nombre público' : 'Display name'}
            </label>
            <input
              type="text"
              maxLength={20}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-950/90 border border-white/12 text-sm text-white font-semibold focus:border-cyan-400 focus:outline-none"
              placeholder={lang === 'es' ? 'Tu apodo' : 'Your nickname'}
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
              {lang === 'es' ? 'País / Región' : 'Country / Region'}
            </label>
            <select
              value={countryInput}
              onChange={(e) => setCountryInput(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-950/90 border border-white/12 text-sm text-white font-semibold focus:border-cyan-400 focus:outline-none"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-slate-950 text-white">
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleSave}
            className="w-full h-11 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            {savedNotice && <Check className="w-4 h-4 text-emerald-600" />}
            <span>
              {savedNotice
                ? lang === 'es'
                  ? '¡Cambios guardados!'
                  : 'Profile saved!'
                : lang === 'es'
                  ? 'Guardar perfil'
                  : 'Save profile'}
            </span>
          </button>
        </div>

        {/* Gameplay Preferences */}
        <div className="space-y-2 border-t border-white/8 pt-4">
          <button
            onClick={() => {
              audio.playClick();
              onToggleSound();
            }}
            className="w-full flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/8"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-cyan-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              <span>{lang === 'es' ? 'Efectos de sonido' : 'Sound effects'}</span>
            </div>
            <span
              className={`text-xs font-mono font-bold ${
                soundEnabled ? 'text-emerald-300' : 'text-slate-500'
              }`}
            >
              {soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* HOW TO PLAY OVERLAY                                                        */
/* -------------------------------------------------------------------------- */

export const HowToPlayOverlay: React.FC<{ lang: Language; onClose: () => void }> = ({
  lang,
  onClose,
}) => {
  const items =
    lang === 'es'
      ? [
          {
            title: '1 solo dedo · Impulso balístico',
            desc: 'Desliza hacia arriba con un flick limpio y suelta. No se permite arrastrar lento ni usar dos dedos.',
          },
          {
            title: 'Un Disparo y Sprint 15s',
            desc: 'Llega lo más lejos posible con 1 impulso explosivo o encadena velocidad máxima durante 15 segundos.',
          },
          {
            title: 'Objetivo y Racha Infinita',
            desc: 'Clava la distancia exacta sin pasarte (si te pasas pierdes). En Racha Infinita cada diana encoge el margen.',
          },
          {
            title: 'Pista Turbo y Duelo IA',
            desc: 'Aprovecha los paneles Boost y esquiva la Grava en Pista Turbo, o vence a la IA Fantasma en Novato, Pro o Leyenda.',
          },
        ]
      : [
          {
            title: 'Single finger · Ballistic flick',
            desc: 'Flick upward cleanly and release. Continuous dragging, reversing downward, or multitouch is blocked.',
          },
          {
            title: 'One Shot & 15s Sprint',
            desc: 'Blast maximum distance in 1 flick, or chain maximum flywheel velocity across a 15-second speed sprint.',
          },
          {
            title: 'Target Match & Endless Streak',
            desc: 'Stop right on the target without overshooting. Endless Streak tightens tolerance after every hit.',
          },
          {
            title: 'Turbo Track & Ghost AI',
            desc: 'Ride Boost Pads and avoid Gravel drag in Turbo Track, or race Novice, Pro, and Legend Ghost AI live.',
          },
        ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#04070e]/90 backdrop-blur-lg p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="max-w-md w-full p-6 border border-white/10 bg-[#090f1d] rounded-3xl shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-extrabold text-white">
              {lang === 'es' ? 'Cómo se juega' : 'How to play'}
            </h2>
          </div>
          <button
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
            className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 mb-5">
          {items.map((it, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/8">
              <div className="text-sm font-bold text-white mb-0.5">{it.title}</div>
              <div className="text-xs text-slate-400 leading-relaxed">{it.desc}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-emerald-300 mb-4">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'es'
              ? 'Física justa normalizada 60Hz–240Hz para el Ranking Mundial.'
              : 'Fair 60Hz–240Hz normalized physics for the Global Leaderboard.'}
          </span>
        </div>

        <button
          onClick={() => {
            audio.playClick();
            onClose();
          }}
          className="w-full h-11 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs uppercase tracking-wider"
        >
          {lang === 'es' ? 'Entendido' : 'Got it'}
        </button>
      </motion.div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* VERSUS GHOST AI CONFIG MODAL                                               */
/* -------------------------------------------------------------------------- */

interface VersusAiModalProps {
  lang: Language;
  onStart: (mode: 'dive' | 'time' | 'target', difficulty: GhostDifficulty) => void;
  onClose: () => void;
}

export const VersusAiModal: React.FC<VersusAiModalProps> = ({ lang, onStart, onClose }) => {
  const [difficulty, setDifficulty] = useState<GhostDifficulty>('pro');
  const [mode, setMode] = useState<'dive' | 'time' | 'target'>('target');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#04070e]/90 backdrop-blur-lg p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="max-w-md w-full p-6 border border-white/10 bg-[#090f1d] rounded-3xl shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/35 text-violet-300 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {lang === 'es' ? 'Duelo IA Fantasma' : 'Versus Ghost AI'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'es'
                  ? 'Compite en vivo contra un rival biomecánico'
                  : 'Race a live biomechanical rival on track'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
            className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Difficulty */}
        <div className="mb-4">
          <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-2">
            {lang === 'es' ? 'Nivel de la IA' : 'AI Difficulty'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'novice', en: 'Novice', es: 'Novato', sub: '65%' },
                { id: 'pro', en: 'Pro', es: 'Pro', sub: '85%' },
                { id: 'legend', en: 'Legend', es: 'Leyenda', sub: '96%' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  audio.playClick();
                  setDifficulty(d.id);
                }}
                className={`p-3 rounded-xl border text-center transition-colors ${
                  difficulty === d.id
                    ? 'bg-violet-500/20 border-violet-400 text-white'
                    : 'bg-white/[0.03] border-white/8 text-slate-400 hover:text-white'
                }`}
              >
                <div className="text-xs font-extrabold">{d[lang]}</div>
                <div className="text-[10px] font-mono text-violet-300 mt-0.5">{d.sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Mode */}
        <div className="mb-6">
          <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-2">
            {lang === 'es' ? 'Disciplina' : 'Discipline'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'target', en: 'Target', es: 'Objetivo', icon: Target },
                { id: 'dive', en: 'One Shot', es: '1 Disparo', icon: Zap },
                { id: 'time', en: '15s Sprint', es: 'Sprint 15s', icon: Timer },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    audio.playClick();
                    setMode(m.id);
                  }}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-colors ${
                    mode === m.id
                      ? 'bg-cyan-400/15 border-cyan-400 text-white'
                      : 'bg-white/[0.03] border-white/8 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 text-cyan-300" />
                  <span className="text-xs font-bold">{m[lang]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={() => {
            audio.init();
            audio.playCountdownGo();
            onStart(mode, difficulty);
          }}
          className="w-full h-12 rounded-xl bg-violet-400 hover:bg-violet-300 text-slate-950 font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{lang === 'es' ? 'Iniciar duelo' : 'Start duel'}</span>
        </button>
      </motion.div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* TARGET MATCH CONFIG MODAL                                                  */
/* -------------------------------------------------------------------------- */

interface TargetConfigModalProps {
  lang: Language;
  defaultGolf: boolean;
  onStart: (targetDepth: number, golfMode: boolean) => void;
  onClose: () => void;
}

export const TargetConfigModal: React.FC<TargetConfigModalProps> = ({
  lang,
  defaultGolf,
  onStart,
  onClose,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<'random' | number>('random');
  const [golfMode, setGolfMode] = useState(defaultGolf);

  const presets: { label: string; value: 'random' | number }[] = [
    { label: lang === 'es' ? 'Aleatorio' : 'Random', value: 'random' },
    { label: '30 cm', value: 30 },
    { label: '50 cm', value: 50 },
    { label: '75 cm', value: 75 },
    { label: '100 cm', value: 100 },
    { label: '140 cm', value: 140 },
  ];

  const handleLaunch = () => {
    audio.init();
    audio.playCountdownGo();
    const depth =
      selectedPreset === 'random'
        ? Math.floor(25 + Math.random() * 95)
        : selectedPreset;
    onStart(depth, golfMode);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#04070e]/90 backdrop-blur-lg p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="max-w-md w-full p-6 border border-white/10 bg-[#090f1d] rounded-3xl shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {lang === 'es' ? 'Objetivo de Precisión' : 'Target Match'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'es' ? '3 impulsos · Si te pasas pierdes' : '3 flicks · Overshoot = 0%'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
            className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-4">
          <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-2">
            {lang === 'es' ? 'Distancia objetivo' : 'Target distance'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {presets.map((p) => (
              <button
                key={String(p.value)}
                onClick={() => {
                  audio.playClick();
                  setSelectedPreset(p.value);
                }}
                className={`h-11 rounded-xl border text-xs font-bold transition-colors ${
                  selectedPreset === p.value
                    ? 'bg-amber-400/20 border-amber-400 text-white'
                    : 'bg-white/[0.03] border-white/8 text-slate-300 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            audio.playClick();
            setGolfMode((g) => !g);
          }}
          className={`w-full p-3.5 rounded-2xl border mb-5 flex items-center justify-between transition-colors ${
            golfMode
              ? 'bg-emerald-500/15 border-emerald-400/50 text-white'
              : 'bg-white/[0.03] border-white/8 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2.5 text-left">
            <Flag className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-sm font-bold">
                {lang === 'es' ? 'Pista Golf Putting' : 'Golf Putting Green'}
              </div>
              <div className="text-[11px] text-slate-400">
                {lang === 'es' ? 'Emboca en el hoyo con ≥95%' : 'Sink the putt at ≥95% accuracy'}
              </div>
            </div>
          </div>
          <span
            className={`text-xs font-mono font-bold ${
              golfMode ? 'text-emerald-300' : 'text-slate-500'
            }`}
          >
            {golfMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          onClick={handleLaunch}
          className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{lang === 'es' ? 'Lanzar pista' : 'Start match'}</span>
        </button>
      </motion.div>
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* PARTY MODE 2.0 CONFIG MODAL (1 / 3 / 5 ROUNDS TOURNAMENT)                  */
/* -------------------------------------------------------------------------- */

interface PartyConfigModalProps {
  lang: Language;
  initialMode: 'dive' | 'time' | 'target';
  onStart: (config: {
    mode: 'dive' | 'time' | 'target';
    numPlayers: number;
    playerNames: string[];
    totalRounds: number;
    ageRange: AgeRange;
    golfMode: boolean;
  }) => void;
  onClose: () => void;
}

export const PartyConfigModal: React.FC<PartyConfigModalProps> = ({
  lang,
  initialMode,
  onStart,
  onClose,
}) => {
  const [mode, setMode] = useState<'dive' | 'time' | 'target'>(initialMode);
  const [numPlayers, setNumPlayers] = useState(3);
  const [totalRounds, setTotalRounds] = useState(3);
  const [ageRange, setAgeRange] = useState<AgeRange>(DEFAULT_AGE_RANGE);
  const [golfMode, setGolfMode] = useState(true);
  const [names, setNames] = useState<string[]>(() =>
    Array.from({ length: 12 }, (_, i) => (lang === 'es' ? `Jugador ${i + 1}` : `Player ${i + 1}`))
  );

  const handleNameChange = (idx: number, val: string) => {
    setNames((prev) => prev.map((n, i) => (i === idx ? val : n)));
  };

  const handleStart = () => {
    audio.init();
    audio.playCountdownGo();
    const cleanNames = Array.from({ length: numPlayers }, (_, i) => {
      const raw = (names[i] || '').trim();
      return raw || (lang === 'es' ? `Jugador ${i + 1}` : `Player ${i + 1}`);
    });
    onStart({
      mode,
      numPlayers,
      playerNames: cleanNames,
      totalRounds,
      ageRange,
      golfMode: mode === 'target' ? golfMode : false,
    });
  };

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
        className="max-w-lg w-full p-5 sm:p-6 border border-white/10 bg-[#090f1d] rounded-3xl max-h-[90vh] flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {lang === 'es' ? 'Torneo Modo Fiesta' : 'Party Tournament'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'es'
                  ? 'Pasa el móvil · Puntos por ronda + Ruleta de Castigos'
                  : 'Pass & Play · Round points + Punishment Roulette'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
            className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pr-1 mb-4">
          {/* Discipline */}
          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
              {lang === 'es' ? 'Modo de juego' : 'Game mode'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'target', en: 'Target', es: 'Objetivo' },
                  { id: 'dive', en: 'One Shot', es: '1 Disparo' },
                  { id: 'time', en: '15s Sprint', es: 'Sprint 15s' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    audio.playClick();
                    setMode(m.id);
                  }}
                  className={`h-10 rounded-xl border text-xs font-bold ${
                    mode === m.id
                      ? 'bg-cyan-400/15 border-cyan-400 text-white'
                      : 'bg-white/[0.03] border-white/8 text-slate-400'
                  }`}
                >
                  {m[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* Rounds & Players */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                {lang === 'es' ? 'Rondas del torneo' : 'Tournament rounds'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 3, 5].map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      audio.playClick();
                      setTotalRounds(r);
                    }}
                    className={`h-10 rounded-xl border font-mono text-xs font-bold ${
                      totalRounds === r
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-white/[0.03] border-white/8 text-slate-400'
                    }`}
                  >
                    {r}R
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                {lang === 'es' ? 'Jugadores' : 'Players'} ({numPlayers})
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    audio.playClick();
                    setNumPlayers((p) => Math.max(2, p - 1));
                  }}
                  className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/10 text-white font-bold text-base"
                >
                  −
                </button>
                <div className="flex-1 h-10 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-center font-mono text-sm font-bold text-cyan-300 tabular-nums">
                  {numPlayers}
                </div>
                <button
                  onClick={() => {
                    audio.playClick();
                    setNumPlayers((p) => Math.min(12, p + 1));
                  }}
                  className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/10 text-white font-bold text-base"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Golf toggle for Target Party */}
          {mode === 'target' && (
            <button
              onClick={() => {
                audio.playClick();
                setGolfMode((g) => !g);
              }}
              className={`w-full p-3 rounded-xl border flex items-center justify-between text-xs font-bold ${
                golfMode
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-white'
                  : 'bg-white/[0.03] border-white/8 text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-emerald-400" />
                {lang === 'es' ? 'Visualización Golf Putting' : 'Golf Putting Visuals'}
              </span>
              <span className="font-mono text-emerald-300">{golfMode ? 'ON' : 'OFF'}</span>
            </button>
          )}

          {/* Punishment Age Range */}
          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
              {lang === 'es' ? 'Tipo de castigos (Ruleta)' : 'Punishment vibe'}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'kids', en: 'Kids', es: 'Niños' },
                  { id: 'teens', en: 'Teens', es: 'Jóvenes' },
                  { id: 'adults', en: 'Adults', es: 'Adultos' },
                  { id: 'mixed', en: 'Family', es: 'Familia' },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  onClick={() => {
                    audio.playClick();
                    setAgeRange(a.id);
                  }}
                  className={`h-9 rounded-xl border text-[11px] font-bold ${
                    ageRange === a.id
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                      : 'bg-white/[0.03] border-white/8 text-slate-400'
                  }`}
                >
                  {a[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* Player Names */}
          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
              {lang === 'es' ? 'Nombres de jugadores' : 'Player names'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: numPlayers }, (_, idx) => (
                <input
                  key={idx}
                  type="text"
                  maxLength={16}
                  value={names[idx] || ''}
                  onChange={(e) => handleNameChange(idx, e.target.value)}
                  className="h-10 px-3 rounded-xl bg-slate-950/90 border border-white/10 text-xs text-white font-semibold focus:border-cyan-400 focus:outline-none"
                  placeholder={`${lang === 'es' ? 'Jugador' : 'Player'} ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={handleStart}
          className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>
            {lang === 'es'
              ? `Empezar torneo (${totalRounds} ${totalRounds === 1 ? 'ronda' : 'rondas'})`
              : `Start tournament (${totalRounds} ${totalRounds === 1 ? 'round' : 'rounds'})`}
          </span>
        </button>
      </motion.div>
    </motion.div>
  );
};
