/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Incoming Deep-Link Ghost Challenge Acceptance Banner
 */

import React from 'react';
import { motion } from 'motion/react';
import { Flame, Play, X } from 'lucide-react';
import { IncomingChallenge, Language } from '../game/progression';
import { audio } from '../audio';

interface IncomingChallengeBannerProps {
  challenge: IncomingChallenge;
  lang: Language;
  onAccept: () => void;
  onDismiss: () => void;
}

const MODE_NAMES: Record<string, { en: string; es: string }> = {
  dive: { en: 'One Shot', es: 'Un Disparo' },
  time: { en: '15s Sprint', es: 'Sprint 15s' },
  target: { en: 'Target Match', es: 'Objetivo' },
  streak: { en: 'Endless Streak', es: 'Racha Infinita' },
  pcg: { en: 'Turbo Track', es: 'Pista Turbo' },
};

export const IncomingChallengeBanner: React.FC<IncomingChallengeBannerProps> = ({
  challenge,
  lang,
  onAccept,
  onDismiss,
}) => {
  const unit =
    challenge.mode === 'target' ? '%' : challenge.mode === 'streak' ? '×' : ' cm';
  const scoreDisplay =
    challenge.mode === 'streak'
      ? `${Math.floor(challenge.score)}${unit}`
      : `${challenge.score.toFixed(1)}${unit}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="w-full mb-5 p-4 sm:p-5 rounded-2xl bg-amber-500/12 border border-amber-400/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
          <Flame className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-amber-300 uppercase tracking-[0.14em]">
            {lang === 'es' ? 'Desafío directo recibido' : 'Live Ghost Challenge'}
          </div>
          <div className="text-base sm:text-lg font-extrabold text-white leading-snug">
            {lang === 'es'
              ? `${challenge.challengerName} te reta a superar ${scoreDisplay}`
              : `${challenge.challengerName} dares you to beat ${scoreDisplay}`}
          </div>
          <div className="text-xs font-mono text-slate-300 mt-0.5">
            {MODE_NAMES[challenge.mode]?.[lang] || challenge.mode}
            {challenge.targetDepth ? ` · Meta ${challenge.targetDepth.toFixed(1)} cm` : ''}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
        <button
          onClick={() => {
            audio.init();
            audio.playCountdownGo();
            onAccept();
          }}
          className="flex-1 sm:flex-none h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{lang === 'es' ? 'Aceptar reto' : 'Accept dare'}</span>
        </button>
        <button
          onClick={() => {
            audio.playClick();
            onDismiss();
          }}
          aria-label={lang === 'es' ? 'Descartar reto' : 'Dismiss challenge'}
          className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};
