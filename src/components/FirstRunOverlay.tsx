/**
 * First-run welcome overlay: one screen, shown exactly once, that teaches
 * the only gesture the game needs (fast flick + release) and points the new
 * player at One Shot. Dismissing it in any way marks the intro as seen.
 */
import React from 'react';
import { motion } from 'motion/react';
import { Hand, HelpCircle, Play, Target, X, Zap } from 'lucide-react';
import type { Language } from '../game/progression';

interface FirstRunOverlayProps {
  lang: Language;
  onPlay: () => void;
  onHowTo: () => void;
  onClose: () => void;
}

export const FirstRunOverlay: React.FC<FirstRunOverlayProps> = ({
  lang,
  onPlay,
  onHowTo,
  onClose,
}) => {
  const es = lang === 'es';
  const rules = es
    ? [
        {
          icon: Zap,
          title: 'Desliza rápido y suelta',
          desc: 'Un flick hacia arriba, limpio y corto. La inercia hace el resto del viaje.',
        },
        {
          icon: Hand,
          title: 'Un solo dedo',
          desc: 'Nada de arrastrar despacio ni bajar sin soltar: el gesto es balístico.',
        },
        {
          icon: Target,
          title: 'En Objetivo, precisión',
          desc: 'Tienes 3 tiros para clavar la meta. Pasarte también cuenta como fallo.',
        },
      ]
    : [
        {
          icon: Zap,
          title: 'Flick fast and release',
          desc: 'One clean, short upward flick. Inertia does the rest of the trip.',
        },
        {
          icon: Hand,
          title: 'Single finger only',
          desc: 'No slow dragging and no reversing without lifting: the gesture is ballistic.',
        },
        {
          icon: Target,
          title: 'On Target, precision wins',
          desc: 'You get 3 shots to nail the mark. Overshooting is a miss too.',
        },
      ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        className="relative w-full max-w-md bg-[#090f1d] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label={es ? 'Saltar' : 'Skip'}
          className="absolute right-4 top-4 w-9 h-9 flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-[11px] font-mono font-semibold tracking-[0.2em] text-cyan-300 uppercase mb-1.5">
          {es ? 'Primera vez aquí' : 'First time here'}
        </div>
        <h2 className="text-2xl font-black tracking-tight text-white uppercase leading-tight pr-10">
          {es ? 'Así se juega' : 'How it works'}
        </h2>

        {/* Animated flick gesture */}
        <div className="relative h-28 mt-4 mb-2 rounded-2xl bg-white/[0.03] border border-white/8 overflow-hidden flex items-start justify-center">
          <motion.div
            animate={{ y: [64, 10, 64], opacity: [0, 1, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            className="w-11 h-11 rounded-full bg-cyan-400/25 border-2 border-cyan-300 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.45)]"
          >
            <Hand className="w-5 h-5 text-cyan-200" />
          </motion.div>
          <motion.div
            animate={{ opacity: [0, 0.9, 0], y: [86, 30, 86] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            className="absolute left-1/2 -translate-x-1/2 w-1 h-14 rounded-full bg-gradient-to-t from-transparent via-cyan-300/60 to-cyan-300"
          />
          <span className="absolute bottom-2 text-[10px] font-mono tracking-[0.18em] text-slate-400 uppercase">
            {es ? 'Desliza ↑ y suelta' : 'Flick ↑ and release'}
          </span>
        </div>

        <div className="flex flex-col gap-3 mt-3">
          {rules.map((r) => (
            <div key={r.title} className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/12 border border-cyan-400/25 text-cyan-300 flex items-center justify-center shrink-0">
                <r.icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white leading-tight">{r.title}</div>
                <div className="text-xs text-slate-400 leading-snug mt-0.5">{r.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={onPlay}
          className="mt-5 w-full h-12 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
        >
          <Play className="w-4 h-4" />
          {es ? 'Empezar con Un Disparo' : 'Start with One Shot'}
        </button>

        <button
          onClick={onHowTo}
          className="mt-2.5 w-full h-11 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
          {es ? 'Ver cómo jugar completo' : 'See the full how to play'}
        </button>
      </motion.div>
    </motion.div>
  );
};
