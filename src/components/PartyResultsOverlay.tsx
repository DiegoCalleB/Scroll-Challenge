/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Party Mode 2.0 Results Overlay: Multi-Round Tournament Standings + Punishment Roulette + Share Card
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Crown, Flame, RotateCcw, Share2, Timer, ChevronRight } from 'lucide-react';
import { audio } from '../audio';
import { AgeRange, PUNISHMENTS, DEFAULT_AGE_RANGE } from '../game/punishments';
import { Language } from '../game/progression';
import { shareOrDownloadCard } from '../game/shareCards';

export interface PartyRoundScore {
  player: number;
  name: string;
  depth: number;
  acc: number;
  ballLateralCm?: number;
}

export interface PartyStateSnapshot {
  playedMode: 'dive' | 'time' | 'target';
  targetGolfMode: boolean;
  targetDepth: number;
  currentRound: number;
  totalRounds: number;
  ageRange: AgeRange;
  scores: PartyRoundScore[];
  cumulativePoints: Record<number, number>;
  playerNames: string[];
  numPlayers: number;
}

interface PartyResultsOverlayProps {
  snapshot: PartyStateSnapshot;
  targetHitThreshold: number;
  onRestart: () => void;
  onRematch: () => void;
  onNextRound: () => void;
  lang: Language;
}

export const PartyResultsOverlay: React.FC<PartyResultsOverlayProps> = ({
  snapshot,
  targetHitThreshold,
  onRestart,
  onRematch,
  onNextRound,
  lang,
}) => {
  const isTarget = snapshot.playedMode === 'target';
  const isGolf = isTarget && snapshot.targetGolfMode;
  const isTournament = snapshot.totalRounds > 1;
  const isFinalRound = snapshot.currentRound >= snapshot.totalRounds;

  const sortedRound = [...snapshot.scores].sort((a, b) => b.acc - a.acc);

  // Build standings: for final tournament screen use cumulative points, otherwise round scores
  const standings = isTournament && isFinalRound
    ? Array.from({ length: snapshot.numPlayers }, (_, idx) => {
        const pNum = idx + 1;
        const roundEntry = snapshot.scores.find((s) => s.player === pNum);
        return {
          player: pNum,
          name: snapshot.playerNames[idx] || roundEntry?.name || `${lang === 'es' ? 'Jugador' : 'Player'} ${pNum}`,
          points: snapshot.cumulativePoints[pNum] || 0,
          depth: roundEntry?.depth || 0,
          acc: roundEntry?.acc || 0,
        };
      }).sort((a, b) => b.points - a.points || b.acc - a.acc)
    : sortedRound.map((s) => ({
        ...s,
        points: snapshot.cumulativePoints[s.player] || 0,
      }));

  let winners: typeof standings = [];
  let losers: typeof standings = [];

  if (isTournament && isFinalRound) {
    const topPts = standings[0]?.points ?? 0;
    const minPts = standings[standings.length - 1]?.points ?? 0;
    winners = standings.filter((s) => s.points === topPts);
    losers = topPts === minPts ? [] : standings.filter((s) => s.points === minPts);
  } else if (isGolf) {
    winners = standings.filter((s) => s.acc >= targetHitThreshold);
    const nonWinners = standings.filter((s) => s.acc < targetHitThreshold);
    if (nonWinners.length > 0) {
      const distOf = (s: (typeof standings)[number]) =>
        Math.abs(parseFloat(s.depth.toFixed(1)) - parseFloat(snapshot.targetDepth.toFixed(1)));
      const worstDist = Math.max(...nonWinners.map(distOf));
      losers = nonWinners.filter((s) => distOf(s) === worstDist);
    }
  } else {
    const topScore = standings[0]?.acc ?? 0;
    winners = standings.filter((s) => s.acc === topScore);
    losers = standings.filter((s) => s.acc !== topScore);
  }

  const ageRange: AgeRange = snapshot.ageRange || DEFAULT_AGE_RANGE;
  const punList = PUNISHMENTS[ageRange][lang];
  const winnerDisplayName = winners[0]?.name || standings[0]?.name || 'Champ';

  const formatPunishment = (template: string, loserName: string) => {
    const others = standings.filter((s) => s.name !== loserName);
    const leftName = others[0]?.name || winnerDisplayName;
    const rightName = others[others.length - 1]?.name || winnerDisplayName;
    return template
      .replace(/\{WINNER\}/g, winnerDisplayName)
      .replace(/\{LEFT\}/g, leftName)
      .replace(/\{RIGHT\}/g, rightName);
  };

  const parseTimerSeconds = (taskText: string): number | null => {
    const match = taskText.match(/\[⏱\s*(\d+)s\]/);
    return match ? parseInt(match[1], 10) : null;
  };
  const stripTimerTag = (taskText: string): string => taskText.replace(/^\[⏱\s*\d+s\]\s*/, '');

  const [punishments, setPunishments] = useState<
    { name: string; task: string; duration: number | null }[] | null
  >(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [activeTimer, setActiveTimer] = useState<{
    idx: number;
    secondsLeft: number;
    total: number;
  } | null>(null);
  const [shareDone, setShareDone] = useState(false);

  const usedIndicesRef = useRef<Set<number>>(new Set());
  const rouletteIntervalRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rouletteIntervalRef.current) window.clearInterval(rouletteIntervalRef.current);
      if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
    };
  }, []);

  const pickUniquePunishment = (loserName: string, excludeIndices?: Set<number>) => {
    if (usedIndicesRef.current.size >= punList.length - losers.length) {
      usedIndicesRef.current.clear();
    }
    const candidates: number[] = [];
    for (let i = 0; i < punList.length; i++) {
      if (!usedIndicesRef.current.has(i) && !(excludeIndices && excludeIndices.has(i))) {
        candidates.push(i);
      }
    }
    const pool = candidates.length > 0 ? candidates : punList.map((_, i) => i);
    const chosenIdx = pool[Math.floor(Math.random() * pool.length)];
    const raw = formatPunishment(punList[chosenIdx], loserName);
    return {
      chosenIdx,
      name: loserName,
      task: stripTimerTag(raw),
      duration: parseTimerSeconds(raw),
    };
  };

  const startDareCountdown = (idx: number, seconds: number) => {
    audio.playClick();
    if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
    setActiveTimer({ idx, secondsLeft: seconds, total: seconds });
    countdownIntervalRef.current = window.setInterval(() => {
      setActiveTimer((prev) => {
        if (!prev || prev.idx !== idx) return prev;
        if (prev.secondsLeft <= 1) {
          if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
          audio.playSuccess();
          try {
            Haptics.impact({ style: ImpactStyle.Heavy });
          } catch {}
          return { ...prev, secondsLeft: 0 };
        }
        audio.playTick();
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
  };

  const rerollSingleLoser = (targetIdx: number) => {
    if (isSpinning || !punishments) return;
    audio.playClick();
    if (activeTimer?.idx === targetIdx) {
      if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
      setActiveTimer(null);
    }
    const loserName = punishments[targetIdx].name;
    const picked = pickUniquePunishment(loserName);
    usedIndicesRef.current.add(picked.chosenIdx);
    setPunishments((prev) =>
      prev
        ? prev.map((item, i) =>
            i === targetIdx
              ? { name: picked.name, task: picked.task, duration: picked.duration }
              : item
          )
        : prev
    );
  };

  const spinRoulette = () => {
    if (isSpinning || losers.length === 0) return;
    audio.init();
    if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
    setActiveTimer(null);
    setIsSpinning(true);
    let spins = 0;
    rouletteIntervalRef.current = window.setInterval(() => {
      audio.playRouletteTick();
      const batchUsed = new Set<number>();
      const randomPuns = losers.map((loser) => {
        const picked = pickUniquePunishment(loser.name, batchUsed);
        batchUsed.add(picked.chosenIdx);
        return picked;
      });
      setPunishments(randomPuns.map((p) => ({ name: p.name, task: p.task, duration: p.duration })));
      spins++;
      if (spins > 18) {
        if (rouletteIntervalRef.current) window.clearInterval(rouletteIntervalRef.current);
        rouletteIntervalRef.current = null;
        randomPuns.forEach((p) => usedIndicesRef.current.add(p.chosenIdx));
        setIsSpinning(false);
        audio.playRecordBreak();
        try {
          Haptics.impact({ style: ImpactStyle.Medium });
        } catch {}
      }
    }, 85);
  };

  const handleSharePartyCard = async () => {
    audio.playClick();
    const partyRows = standings.map((s) => ({
      name: s.name,
      scoreLabel:
        isTournament && isFinalRound
          ? `${s.points} pts`
          : isTarget
            ? `${s.acc.toFixed(1)}%`
            : `${s.depth.toFixed(1)} cm`,
    }));

    const winnerHeader =
      winners.length === 0
        ? lang === 'es'
          ? '¡Nadie acertó!'
          : 'No winners!'
        : winners.length > 1
          ? lang === 'es'
            ? '¡Empate en cabeza!'
            : "It's a tie!"
          : `${winners[0].name} ${lang === 'es' ? 'GANA' : 'WINS'}!`;

    const primaryDare =
      punishments && !isSpinning && punishments[0]
        ? `${punishments[0].name}: ${punishments[0].task}`
        : undefined;

    const textRows = partyRows
      .map((r, i) => `${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`} ${r.name}: ${r.scoreLabel}`)
      .join('\n');
    const text = `Scroll Challenge · ${lang === 'es' ? 'Modo Fiesta' : 'Party Mode'}\n${winnerHeader}\n\n${textRows}${primaryDare ? `\n\n${lang === 'es' ? 'Castigo:' : 'Dare:'} ${primaryDare}` : ''}`;

    const res = await shareOrDownloadCard('Scroll Challenge · Party', text, {
      mode: 'party',
      score: standings[0]?.acc || 0,
      lang,
      aspect: '9:16',
      partyRows,
      partyWinner: winnerHeader,
      partyPunishment: primaryDare,
    });
    if (res !== 'cancelled') {
      setShareDone(true);
      setTimeout(() => setShareDone(false), 2200);
    }
  };

  const ageLabel =
    ageRange === 'kids'
      ? lang === 'es'
        ? 'Niños'
        : 'Kids'
      : ageRange === 'teens'
        ? lang === 'es'
          ? 'Adolescentes'
          : 'Teens'
        : ageRange === 'mixed'
          ? lang === 'es'
            ? 'Familia'
            : 'Family'
          : lang === 'es'
            ? 'Adultos'
            : 'Adults';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#04070e]/86 backdrop-blur-md px-4 py-6 overflow-y-auto"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex flex-col items-center w-full max-w-md glass-modal rounded-3xl p-6 my-auto">
        <div className="w-12 h-12 rounded-2xl bg-amber-400/12 border border-amber-400/35 border-t-amber-200/45 flex items-center justify-center text-amber-300 mb-3 shadow-[0_6px_18px_rgba(251,191,36,0.16)]">
          <Crown className="w-6 h-6" />
        </div>

        <div className="text-slate-400 font-mono tracking-[0.18em] uppercase mb-1 text-[11px]">
          {isTournament
            ? isFinalRound
              ? lang === 'es'
                ? `Final del Torneo · ${snapshot.totalRounds} rondas`
                : `Tournament Final · ${snapshot.totalRounds} rounds`
              : lang === 'es'
                ? `Ronda ${snapshot.currentRound} de ${snapshot.totalRounds}`
                : `Round ${snapshot.currentRound} of ${snapshot.totalRounds}`
            : isGolf
              ? lang === 'es'
                ? 'Hoyo en uno ≥95%'
                : 'Hole in one ≥95%'
              : lang === 'es'
                ? 'Resultados Fiesta'
                : 'Party Results'}
        </div>

        <div
          className={`text-2xl sm:text-3xl font-black mb-5 text-center tracking-tight ${
            winners.length === 0 ? 'text-rose-400' : 'text-white'
          }`}
        >
          {winners.length === 0
            ? lang === 'es'
              ? '¡Nadie acertó!'
              : 'No winners!'
            : winners.length > 1
              ? lang === 'es'
                ? '¡Empate!'
                : "It's a tie!"
              : `${winners[0].name} ${lang === 'es' ? 'gana' : 'wins'}!`}
        </div>

        {/* Standings List */}
        <div className="w-full flex flex-col gap-2 mb-5 max-h-[25vh] overflow-y-auto no-scrollbar">
          {standings.map((score, i) => {
            const isWinner = winners.some((w) => w.player === score.player);
            return (
              <div
                key={score.player}
                className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                  isWinner
                    ? 'bg-cyan-400/12 border-cyan-400/40'
                    : 'bg-white/[0.02] border-white/8'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`font-mono font-bold text-sm w-7 ${
                      isWinner ? 'text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    #{i + 1}
                  </div>
                  <div className="min-w-0 text-left">
                    <div
                      className={`font-bold text-sm truncate max-w-[150px] ${
                        isWinner ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {score.name}
                    </div>
                    {isTournament && (
                      <div className="text-[10px] font-mono text-slate-400">
                        {lang === 'es' ? 'Total torneo:' : 'Total:'} {score.points} pts
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end shrink-0">
                  <div
                    className={`font-mono font-bold text-base tabular-nums ${
                      isWinner ? 'text-cyan-300' : 'text-slate-300'
                    }`}
                  >
                    {isTournament && isFinalRound
                      ? `${score.points} pts`
                      : isTarget
                        ? `${score.acc.toFixed(1)}%`
                        : `${score.depth.toFixed(1)} cm`}
                  </div>
                  {isTarget && !(isTournament && isFinalRound) && (
                    <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                      {score.depth.toFixed(1)} / {snapshot.targetDepth.toFixed(1)} cm
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Punishment Roulette (Final round or single-round party) */}
        {isFinalRound && losers.length > 0 && (
          <div className="w-full flex flex-col items-center mb-5 bg-rose-500/[0.08] border border-rose-500/30 rounded-2xl p-4">
            <div className="w-full flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-400" />
                <span className="text-rose-200 font-extrabold text-xs tracking-wider uppercase">
                  {lang === 'es' ? 'Ruleta de Castigos' : 'Punishment Roulette'}
                </span>
              </div>
              <span className="text-rose-300 font-mono text-[11px]">{ageLabel}</span>
            </div>

            <div className="w-full flex flex-col gap-2.5 p-3.5 bg-slate-950/85 rounded-xl min-h-[92px] mb-3.5 border border-white/8">
              {punishments ? (
                punishments.map((p, idx) => {
                  const timerForThis = activeTimer?.idx === idx ? activeTimer : null;
                  return (
                    <div
                      key={idx}
                      className="flex flex-col pb-2.5 last:pb-0 border-b border-white/6 last:border-b-0 text-left"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-rose-400 text-[11px] font-mono font-bold uppercase truncate">
                          {lang === 'es' ? `Castigo · ${p.name}` : `${p.name}'s Dare`}
                        </span>
                        {!isSpinning && (
                          <button
                            onClick={() => rerollSingleLoser(idx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white text-[11px] font-mono shrink-0"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{lang === 'es' ? 'Otro' : 'Swap'}</span>
                          </button>
                        )}
                      </div>
                      <span
                        className={`text-sm leading-relaxed ${
                          isSpinning ? 'text-slate-500' : 'text-white font-semibold'
                        }`}
                      >
                        {p.task}
                      </span>
                      {!isSpinning && p.duration && (
                        <div className="mt-2.5">
                          {timerForThis ? (
                            <div className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-amber-400/15 border border-amber-400/35">
                              <div className="flex items-center gap-1.5 text-amber-300 font-mono text-xs font-bold tabular-nums">
                                <Timer className="w-3.5 h-3.5" />
                                <span>
                                  {timerForThis.secondsLeft > 0
                                    ? `${timerForThis.secondsLeft}s`
                                    : lang === 'es'
                                      ? '¡Tiempo cumplido!'
                                      : 'Time up!'}
                                </span>
                              </div>
                              <button
                                onClick={() => startDareCountdown(idx, p.duration!)}
                                className="text-[11px] font-mono font-bold text-amber-200 underline"
                              >
                                {lang === 'es' ? 'Reiniciar' : 'Restart'}
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => startDareCountdown(idx, p.duration!)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400/12 hover:bg-cyan-400/20 border border-cyan-400/30 text-cyan-300 font-mono text-xs font-bold"
                            >
                              <Timer className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'es'
                                  ? `Iniciar cronómetro (${p.duration}s)`
                                  : `Start timer (${p.duration}s)`}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col w-full items-center justify-center py-3 text-center gap-1">
                  <span className="text-slate-200 font-semibold text-xs">
                    {lang === 'es'
                      ? `¡${losers.map((l) => l.name).join(', ')} a la ruleta!`
                      : `${losers.map((l) => l.name).join(', ')} on the hot seat!`}
                  </span>
                  <span className="text-slate-500 font-mono text-[11px]">
                    {lang === 'es' ? 'Pulsa girar para revelar el castigo' : 'Tap spin to reveal the dare'}
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={spinRoulette}
              disabled={isSpinning}
              className="w-full h-11 bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 font-extrabold tracking-wider text-xs rounded-xl uppercase disabled:opacity-50"
            >
              {isSpinning
                ? lang === 'es'
                  ? 'Girando ruleta...'
                  : 'Spinning...'
                : punishments
                  ? lang === 'es'
                    ? 'Girar otra vez'
                    : 'Spin again'
                  : lang === 'es'
                    ? 'Girar Ruleta de Castigos'
                    : 'Spin Punishment Roulette'}
            </button>
          </div>
        )}

        {/* Action Stack */}
        <div className="flex flex-col gap-2.5 w-full">
          {!isFinalRound ? (
            <button
              onClick={() => {
                audio.playCountdownGo();
                onNextRound();
              }}
              className="w-full h-13 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold tracking-wider text-sm rounded-2xl uppercase flex items-center justify-center gap-2"
            >
              <span>
                {lang === 'es'
                  ? `Siguiente ronda (${snapshot.currentRound + 1}/${snapshot.totalRounds})`
                  : `Next round (${snapshot.currentRound + 1}/${snapshot.totalRounds})`}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                audio.playClick();
                onRematch();
              }}
              className="w-full h-13 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold tracking-wider text-sm rounded-2xl uppercase flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'es' ? 'Revancha' : 'Rematch'}</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleSharePartyCard}
              className="h-11 bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {shareDone
                  ? lang === 'es'
                    ? '¡Listo!'
                    : 'Ready!'
                  : lang === 'es'
                    ? 'Tarjeta Podio'
                    : 'Podium Card'}
              </span>
            </button>
            <button
              onClick={() => {
                audio.playClick();
                onRestart();
              }}
              className="h-11 border border-white/12 hover:bg-white/5 text-slate-300 hover:text-white font-bold text-xs rounded-xl"
            >
              {lang === 'es' ? 'Menú principal' : 'Main menu'}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
