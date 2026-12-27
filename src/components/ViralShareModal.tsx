/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Viral Share & Deep-Link Ghost Challenge Modal
 * Generates playable challenge URLs (?ch=1...) and 9:16 Stories/TikTok or 1:1 PNG share cards.
 */

import React, { useState } from 'react';
import { Share2, Copy, Check, ShieldCheck, X, RefreshCw, Flame, Link2, Download } from 'lucide-react';
import { buildChallengeUrl, CompetitiveMode, Language } from '../game/progression';
import { shareOrDownloadCard } from '../game/shareCards';
import { audio } from '../audio';

interface ViralShareModalProps {
  score: number;
  mode: CompetitiveMode | 'daily';
  isNewRecord: boolean;
  lang: Language;
  playerName: string;
  targetDepth?: number;
  seed?: number;
  dayNumber?: number;
  equivalence?: string;
  worldRank?: number | null;
  percentile?: number | null;
  onClose: () => void;
}

const TAUNTS_EN = [
  '100% Fair Play verified. Can your single thumb beat my ghost line?',
  'No two-finger tricks — pure kinetic inertia. Tap the link and beat me!',
  'My thumb just broke the speed barrier. Your turn to chase my ghost!',
  'New mark locked in Scroll Challenge. Come take the crown!',
];

const TAUNTS_ES = [
  '100% Juego Limpio verificado. ¿Superas mi línea fantasma con un solo dedo?',
  'Sin trucos de dos dedos: pura inercia cinética. ¡Abre el enlace e intenta ganarme!',
  'Mi pulgar acaba de romper la barrera de velocidad. ¡Te toca perseguir mi marca!',
  'Nueva marca clavada en Scroll Challenge. ¡Ven y quítame la corona!',
];

const MODE_LABELS: Record<string, { es: string; en: string }> = {
  dive: { es: 'UN DISPARO', en: 'ONE SHOT' },
  time: { es: 'SPRINT 15s', en: '15s SPRINT' },
  target: { es: 'OBJETIVO', en: 'TARGET MATCH' },
  streak: { es: 'RACHA INFINITA', en: 'ENDLESS STREAK' },
  pcg: { es: 'PISTA TURBO', en: 'TURBO TRACK' },
  daily: { es: 'RETO DIARIO', en: 'DAILY CHALLENGE' },
};

export const ViralShareModal: React.FC<ViralShareModalProps> = ({
  score,
  mode,
  isNewRecord,
  lang,
  playerName,
  targetDepth,
  seed,
  dayNumber,
  equivalence,
  worldRank,
  percentile,
  onClose,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [cardStatus, setCardStatus] = useState<'idle' | 'working' | 'done'>('idle');
  const [aspect, setAspect] = useState<'9:16' | '1:1'>('9:16');
  const [tauntIdx, setTauntIdx] = useState(0);

  const taunts = lang === 'es' ? TAUNTS_ES : TAUNTS_EN;
  const currentTaunt = taunts[tauntIdx];

  const isPct = mode === 'target' || mode === 'daily';
  const isStreak = mode === 'streak';
  const scoreUnit = isPct ? '%' : isStreak ? '×' : ' cm';
  const formattedScore = isStreak ? String(Math.floor(score)) : score.toFixed(1);
  const modeLabel = MODE_LABELS[mode]?.[lang] || mode.toUpperCase();

  const challengeUrl = buildChallengeUrl({
    mode: mode === 'daily' ? 'target' : mode,
    score,
    challengerName: playerName || (lang === 'es' ? 'Jugador' : 'Player'),
    targetDepth: mode === 'target' || mode === 'daily' ? targetDepth : undefined,
    seed: mode === 'pcg' ? seed : undefined,
  });

  const shareMessage = `${currentTaunt}\n${modeLabel}: ${formattedScore}${scoreUnit}${equivalence ? ` (${equivalence})` : ''}\n${lang === 'es' ? 'Reta mi marca en vivo:' : 'Beat my live ghost:'} ${challengeUrl}`;

  const handleShareCard = async () => {
    audio.playClick();
    setCardStatus('working');
    const result = await shareOrDownloadCard('Scroll Challenge', shareMessage, {
      mode,
      score,
      lang,
      aspect,
      playerName,
      targetDepth,
      dayNumber,
      isRecord: isNewRecord,
      equivalence,
      worldRank,
      percentile,
    });
    setCardStatus(result === 'cancelled' ? 'idle' : 'done');
    if (result !== 'cancelled') {
      setTimeout(() => setCardStatus('idle'), 2400);
    }
  };

  const handleCopyChallengeLink = async () => {
    audio.playClick();
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const cycleTaunt = () => {
    audio.playClick();
    setTauntIdx((prev) => (prev + 1) % taunts.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070e]/88 backdrop-blur-md p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="relative w-full max-w-md bg-[#090f1d] border border-white/10 rounded-3xl p-6 shadow-2xl text-white overflow-hidden max-h-[92vh] overflow-y-auto no-scrollbar">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight text-white">
                {lang === 'es' ? 'Retar con Fantasma en Vivo' : 'Live Ghost Challenge'}
              </h3>
              <p className="text-xs text-slate-400">
                {lang === 'es'
                  ? 'Tu amigo verá tu línea exacta en su pista'
                  : 'Friends race your exact ghost line on track'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Score Card Preview */}
        <div className="bg-[#0d1527] border border-white/10 rounded-2xl p-5 mb-4 text-center">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3">
            <span>{modeLabel}</span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Juego Limpio' : 'Fair Play'}</span>
            </span>
          </div>

          <div className="font-mono text-5xl font-bold tracking-tight tabular-nums text-white leading-none py-1">
            {formattedScore}
            <span className="text-xl text-amber-400 ml-0.5">{scoreUnit}</span>
          </div>

          {equivalence && (
            <div className="mt-2.5 text-xs text-slate-300 font-medium">{equivalence}</div>
          )}

          <div className="mt-2 flex items-center justify-center gap-2 text-[11px] font-mono text-amber-300">
            {isNewRecord && (
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                {lang === 'es' ? 'Nuevo récord' : 'New record'}
              </span>
            )}
            {isNewRecord && worldRank && <span className="text-white/25">·</span>}
            {worldRank && (
              <span>
                #{worldRank} {lang === 'es' ? 'Mundial' : 'World'}
                {percentile ? ` · Top ${percentile}%` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Card Aspect Ratio Switcher */}
        <div className="mb-4">
          <div className="text-[11px] font-mono text-slate-400 mb-2">
            {lang === 'es' ? 'Formato de tarjeta visual' : 'Visual card format'}
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950/80 border border-white/10 rounded-xl">
            <button
              onClick={() => {
                audio.playClick();
                setAspect('9:16');
              }}
              className={`h-10 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                aspect === '9:16'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              9:16 Stories / TikTok
            </button>
            <button
              onClick={() => {
                audio.playClick();
                setAspect('1:1');
              }}
              className={`h-10 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                aspect === '1:1'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              1:1 WhatsApp / Feed
            </button>
          </div>
        </div>

        {/* Challenge Phrase Selector */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-mono text-slate-400">
              {lang === 'es' ? 'Mensaje del reto' : 'Challenge note'}
            </span>
            <button
              onClick={cycleTaunt}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors py-1 px-2 rounded-lg hover:bg-cyan-500/10"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{lang === 'es' ? 'Otra frase' : 'Swap'}</span>
            </button>
          </div>
          <div className="p-3 bg-white/[0.03] border border-white/8 rounded-xl text-xs leading-relaxed text-slate-200">
            “{currentTaunt}”
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={handleShareCard}
            disabled={cardStatus === 'working'}
            className="w-full h-12 flex items-center justify-center gap-2 px-4 bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 font-extrabold tracking-wide text-sm rounded-xl transition-all disabled:opacity-60"
          >
            {cardStatus === 'done' ? (
              <Check className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>
              {cardStatus === 'working'
                ? lang === 'es'
                  ? 'Generando tarjeta...'
                  : 'Rendering card...'
                : cardStatus === 'done'
                  ? lang === 'es'
                    ? '¡Tarjeta lista y enlace copiado!'
                    : 'Card ready & link copied!'
                  : lang === 'es'
                    ? `Compartir tarjeta ${aspect} + reto`
                    : `Share ${aspect} card + challenge`}
            </span>
          </button>

          <button
            onClick={handleCopyChallengeLink}
            className="w-full h-11 flex items-center justify-center gap-2 px-4 bg-white/[0.06] hover:bg-white/[0.10] active:scale-[0.99] border border-white/10 text-slate-100 font-semibold text-xs rounded-xl transition-all"
          >
            {copiedLink ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Link2 className="w-4 h-4 text-cyan-300" />
            )}
            <span>
              {copiedLink
                ? lang === 'es'
                  ? '¡Enlace de reto copiado!'
                  : 'Challenge link copied!'
                : lang === 'es'
                  ? 'Copiar enlace directo con fantasma'
                  : 'Copy live ghost challenge link'}
            </span>
            {!copiedLink && <Copy className="w-3.5 h-3.5 text-slate-400 ml-0.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
