/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * High-Resolution Visual Share Card Generator (9:16 Stories/TikTok & 1:1 Square)
 */

import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { CompetitiveMode, Language } from './progression';

export interface ShareCardPayload {
  mode: CompetitiveMode | 'daily' | 'party';
  score: number;
  lang: Language;
  aspect?: '9:16' | '1:1';
  playerName?: string;
  targetDepth?: number;
  dayNumber?: number;
  isRecord?: boolean;
  equivalence?: string;
  worldRank?: number | null;
  percentile?: number | null;
  partyRows?: { name: string; scoreLabel: string }[];
  partyWinner?: string;
  partyPunishment?: string;
}

const MODE_LABELS: Record<string, { en: string; es: string; color: string }> = {
  dive: { en: 'ONE SHOT', es: 'UN DISPARO', color: '#22d3ee' },
  time: { en: '15s SPRINT', es: 'SPRINT 15s', color: '#fb7185' },
  target: { en: 'TARGET MATCH', es: 'OBJETIVO', color: '#fbbf24' },
  streak: { en: 'ENDLESS STREAK', es: 'RACHA INFINITA', color: '#a78bfa' },
  pcg: { en: 'TURBO TRACK', es: 'PISTA TURBO', color: '#34d399' },
  daily: { en: 'DAILY CHALLENGE', es: 'RETO DIARIO', color: '#34d399' },
  party: { en: 'PARTY TOURNAMENT', es: 'TORNEO FIESTA', color: '#f59e0b' },
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function generateViralCardFile(data: ShareCardPayload): Promise<File | null> {
  try {
    const isStory = (data.aspect || '9:16') === '9:16';
    const W = 1080;
    const H = isStory ? 1920 : 1080;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const modeMeta = MODE_LABELS[data.mode] || MODE_LABELS.dive;
    const accent = modeMeta.color;

    // 1. Deep Obsidian Gradient Background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#04070e');
    bg.addColorStop(0.5, '#091122');
    bg.addColorStop(1, '#03060c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Ambient Kinetic Glow
    const glow = ctx.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, 560);
    glow.addColorStop(0, `${accent}33`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 3. Calibrated Precision Side Rails
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 120);
    ctx.lineTo(86, H - 120);
    ctx.moveTo(W - 86, 120);
    ctx.lineTo(W - 86, H - 120);
    ctx.stroke();

    for (let y = 160; y < H - 160; y += 44) {
      const major = (y - 160) % 220 === 0;
      ctx.strokeStyle = major ? `${accent}88` : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(86, y);
      ctx.lineTo(86 + (major ? 26 : 12), y);
      ctx.moveTo(W - 86, y);
      ctx.lineTo(W - 86 - (major ? 26 : 12), y);
      ctx.stroke();
    }

    // 4. Header Wordmark & Mode Label
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 54px "Outfit", system-ui, sans-serif';
    ctx.fillText('SCROLL CHALLENGE', W / 2, isStory ? 230 : 128);

    ctx.fillStyle = accent;
    ctx.font = '700 32px "JetBrains Mono", monospace';
    const modeTitle =
      data.mode === 'daily' && data.dayNumber
        ? `${modeMeta[data.lang]} #${data.dayNumber}`
        : modeMeta[data.lang];
    ctx.fillText(modeTitle, W / 2, isStory ? 295 : 182);

    if (data.mode === 'party' && data.partyRows) {
      // Party Mode Podium & Punishment Card
      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 56px "Outfit", system-ui, sans-serif';
      ctx.fillText(data.partyWinner || 'CHAMPION', W / 2, isStory ? 440 : 285);

      let rowY = isStory ? 570 : 370;
      data.partyRows.slice(0, 6).forEach((row, i) => {
        ctx.fillStyle = i === 0 ? 'rgba(34,211,238,0.16)' : 'rgba(255,255,255,0.05)';
        ctx.fillRect(140, rowY - 42, W - 280, 74);
        ctx.textAlign = 'left';
        ctx.fillStyle = i === 0 ? '#22d3ee' : '#e2e8f0';
        ctx.font = '700 32px "JetBrains Mono", monospace';
        ctx.fillText(`#${i + 1}  ${row.name.slice(0, 16)}`, 175, rowY + 6);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(row.scoreLabel, W - 175, rowY + 6);
        rowY += 94;
      });

      if (data.partyPunishment) {
        ctx.textAlign = 'center';
        const boxY = Math.max(rowY + 40, isStory ? 1200 : 790);
        ctx.fillStyle = 'rgba(244,63,94,0.16)';
        ctx.fillRect(140, boxY, W - 280, isStory ? 340 : 185);
        ctx.strokeStyle = 'rgba(244,63,94,0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(140, boxY, W - 280, isStory ? 340 : 185);

        ctx.fillStyle = '#fda4af';
        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.fillText(
          data.lang === 'es' ? 'RULETA DE CASTIGOS' : 'PUNISHMENT DARE',
          W / 2,
          boxY + 52
        );

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 30px "Outfit", system-ui, sans-serif';
        const lines = wrapLines(ctx, data.partyPunishment, W - 360).slice(0, isStory ? 5 : 2);
        lines.forEach((l, idx) => {
          ctx.fillText(l, W / 2, boxY + 114 + idx * 44);
        });
      }
    } else {
      // Solo / Daily / Streak / Turbo Score Hero
      const isPct = data.mode === 'target' || data.mode === 'daily';
      const isStreak = data.mode === 'streak';
      const scoreText = isPct
        ? `${data.score.toFixed(1)}%`
        : isStreak
          ? `${Math.floor(data.score)}×`
          : `${data.score.toFixed(1)} cm`;

      const scoreY = isStory ? 760 : 475;
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${scoreText.length > 7 ? 150 : 196}px "Outfit", system-ui, sans-serif`;
      ctx.fillText(scoreText, W / 2, scoreY);

      if (data.isRecord) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = '800 40px "JetBrains Mono", monospace';
        ctx.fillText(
          data.lang === 'es' ? '★ NUEVO RÉCORD PERSONAL ★' : '★ NEW PERSONAL RECORD ★',
          W / 2,
          scoreY + 95
        );
      }

      // Target depth or Daily emoji bar
      if (data.targetDepth && (data.mode === 'target' || data.mode === 'daily')) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 32px "JetBrains Mono", monospace';
        const tgtLabel = data.lang === 'es' ? 'META' : 'TARGET';
        ctx.fillText(`${tgtLabel}: ${data.targetDepth.toFixed(1)} cm`, W / 2, scoreY + 165);
      }

      if (data.mode === 'daily') {
        const filled = Math.round(Math.min(100, data.score) / 10);
        const barColor =
          data.score >= 95 ? '#34d399' : data.score >= 70 ? '#fbbf24' : '#fb7185';
        const bw = 64;
        const bh = 36;
        const gap = 10;
        const totalW = 10 * bw + 9 * gap;
        const startX = (W - totalW) / 2;
        const barY = scoreY + 210;
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = i < filled ? barColor : 'rgba(255,255,255,0.12)';
          ctx.fillRect(startX + i * (bw + gap), barY, bw, bh);
        }
      }

      // Viral Equivalence Callout
      if (data.equivalence) {
        const eqY = isStory ? 1160 : 695;
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(140, eqY - 56, W - 280, 112);
        ctx.strokeStyle = `${accent}55`;
        ctx.lineWidth = 2;
        ctx.strokeRect(140, eqY - 56, W - 280, 112);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 32px "Outfit", system-ui, sans-serif';
        const eqLines = wrapLines(ctx, data.equivalence, W - 340).slice(0, 2);
        eqLines.forEach((l, i) => {
          ctx.fillText(l, W / 2, eqY + (eqLines.length === 1 ? 10 : i === 0 ? -8 : 32));
        });
      }

      // Global Rank & Player Name
      if (data.worldRank || data.playerName) {
        const metaY = isStory ? 1370 : 835;
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 34px "JetBrains Mono", monospace';
        const parts: string[] = [];
        if (data.playerName) parts.push(data.playerName.toUpperCase());
        if (data.worldRank) {
          parts.push(
            data.lang === 'es'
              ? `#${data.worldRank} MUNDIAL${data.percentile ? ` · TOP ${data.percentile}%` : ''}`
              : `#${data.worldRank} WORLD${data.percentile ? ` · TOP ${data.percentile}%` : ''}`
          );
        }
        ctx.fillText(parts.join('  ·  '), W / 2, metaY);
      }
    }

    // 5. Fair Play Seal + Challenge Call to Action Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#34d399';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(
      data.lang === 'es'
        ? '✓ 100% JUEGO LIMPIO VERIFICADO · 1 SOLO DEDO'
        : '✓ 100% FAIR PLAY VERIFIED · SINGLE FINGER ONLY',
      W / 2,
      H - (isStory ? 245 : 120)
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 26px "Outfit", system-ui, sans-serif';
    ctx.fillText(
      data.lang === 'es'
        ? '¿Puedes superar esta marca? · Scroll Challenge'
        : 'Think your thumb can beat this? · Scroll Challenge',
      W / 2,
      H - (isStory ? 180 : 68)
    );

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) return resolve(null);
        resolve(new File([blob], `scroll-challenge-${data.mode}.png`, { type: 'image/png' }));
      }, 'image/png');
    });
  } catch {
    return null;
  }
}

export async function shareOrDownloadCard(
  title: string,
  text: string,
  payload: ShareCardPayload
): Promise<'shared' | 'downloaded' | 'copied' | 'cancelled'> {
  const file = await generateViralCardFile(payload);

  // 1. Native Android/Capacitor Share Sheet with PNG attachment
  if (file) {
    try {
      const canNative = await Share.canShare()
        .then((r) => r.value)
        .catch(() => false);
      if (canNative) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const fileName = `scroll_card_${Date.now()}.png`;
        await Filesystem.writeFile({ path: fileName, data: base64, directory: Directory.Cache });
        const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
        await Share.share({ title, text, files: [uri], dialogTitle: title });
        Filesystem.deleteFile({ path: fileName, directory: Directory.Cache }).catch(() => {});
        return 'shared';
      }
    } catch (e: any) {
      if (e && /cancel/i.test(String(e.message || ''))) return 'cancelled';
    }

    // 2. Web Share API with file support (Mobile Safari/Chrome)
    try {
      const nav = navigator as any;
      if (nav?.canShare && nav.canShare({ files: [file] }) && nav.share) {
        await nav.share({ title, text, files: [file] });
        return 'shared';
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'cancelled';
    }

    // 3. Desktop fallback: trigger PNG download + copy challenge text
    try {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
      navigator.clipboard?.writeText(text).catch(() => {});
      return 'downloaded';
    } catch {
      // fall through to copy
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'cancelled';
  }
}
