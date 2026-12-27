/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Progression, Unlocks, Achievements, Daily Missions, Viral Equivalences & Deep-Link Challenges
 */

export type Language = 'en' | 'es';
export type CompetitiveMode = 'dive' | 'time' | 'target' | 'streak' | 'pcg';

export interface TrackTheme {
  id: string;
  name: { en: string; es: string };
  unlockLevel: number;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  primary: string;
  primaryRgb: string;
  hot: string;
  hotRgb: string;
  accent: string;
  railTint: string;
}

export const TRACK_THEMES: TrackTheme[] = [
  {
    id: 'obsidian',
    name: { en: 'Obsidian Pro', es: 'Obsidiana Pro' },
    unlockLevel: 1,
    bgTop: '#04070e',
    bgMid: '#070d18',
    bgBottom: '#04070d',
    primary: '#22d3ee',
    primaryRgb: '34, 211, 238',
    hot: '#fbbf24',
    hotRgb: '251, 191, 36',
    accent: '#38bdf8',
    railTint: 'rgba(34, 211, 238, 0.04)',
  },
  {
    id: 'tokyo',
    name: { en: 'Tokyo Drift', es: 'Neón Tokio' },
    unlockLevel: 3,
    bgTop: '#070514',
    bgMid: '#100a24',
    bgBottom: '#060411',
    primary: '#f472b6',
    primaryRgb: '244, 114, 182',
    hot: '#38bdf8',
    hotRgb: '56, 189, 248',
    accent: '#c084fc',
    railTint: 'rgba(244, 114, 182, 0.05)',
  },
  {
    id: 'volcano',
    name: { en: 'Magma Core', es: 'Magma Volcánico' },
    unlockLevel: 6,
    bgTop: '#100605',
    bgMid: '#1c0b07',
    bgBottom: '#0b0403',
    primary: '#fb923c',
    primaryRgb: '251, 146, 60',
    hot: '#fde047',
    hotRgb: '253, 224, 71',
    accent: '#f97316',
    railTint: 'rgba(251, 146, 60, 0.05)',
  },
  {
    id: 'emerald',
    name: { en: 'Apex Circuit', es: 'Circuito Esmeralda' },
    unlockLevel: 8,
    bgTop: '#03100b',
    bgMid: '#061c13',
    bgBottom: '#020c08',
    primary: '#34d399',
    primaryRgb: '52, 211, 153',
    hot: '#a7f3d0',
    hotRgb: '167, 243, 208',
    accent: '#10b981',
    railTint: 'rgba(52, 211, 153, 0.05)',
  },
  {
    id: 'gold',
    name: { en: 'Champion Gold', es: 'Oro Campeón' },
    unlockLevel: 10,
    bgTop: '#0d0a04',
    bgMid: '#181206',
    bgBottom: '#090703',
    primary: '#fbbf24',
    primaryRgb: '251, 191, 36',
    hot: '#fef08a',
    hotRgb: '254, 240, 138',
    accent: '#f59e0b',
    railTint: 'rgba(251, 191, 36, 0.06)',
  },
];

export interface KineticTrail {
  id: string;
  name: { en: string; es: string };
  unlockLevel: number;
  colorStart: string;
  colorEnd: string;
  sparkRgb: string;
  rainbow?: boolean;
}

export const KINETIC_TRAILS: KineticTrail[] = [
  {
    id: 'cyan',
    name: { en: 'Cyan Plasma', es: 'Plasma Cian' },
    unlockLevel: 1,
    colorStart: 'rgba(34, 211, 238, 0)',
    colorEnd: 'rgba(34, 211, 238, 0.72)',
    sparkRgb: '56, 189, 248',
  },
  {
    id: 'solar',
    name: { en: 'Solar Comet', es: 'Cometa Solar' },
    unlockLevel: 2,
    colorStart: 'rgba(249, 115, 22, 0)',
    colorEnd: 'rgba(251, 191, 36, 0.85)',
    sparkRgb: '251, 191, 36',
  },
  {
    id: 'emerald',
    name: { en: 'Emerald Bolt', es: 'Rayo Esmeralda' },
    unlockLevel: 5,
    colorStart: 'rgba(16, 185, 129, 0)',
    colorEnd: 'rgba(52, 211, 153, 0.85)',
    sparkRgb: '52, 211, 153',
  },
  {
    id: 'prism',
    name: { en: 'Hyper Prism', es: 'Prisma Hipervelocidad' },
    unlockLevel: 8,
    colorStart: 'rgba(244, 114, 182, 0)',
    colorEnd: 'rgba(34, 211, 238, 0.9)',
    sparkRgb: '244, 114, 182',
    rainbow: true,
  },
];

export interface AchievementDef {
  id: string;
  title: { en: string; es: string };
  desc: { en: string; es: string };
  playerTitle: { en: string; es: string };
  xpReward: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'm1_mole',
    title: { en: 'Office Mole', es: 'Topo de Oficina' },
    desc: { en: 'Reach 15 cm in a single run.', es: 'Alcanza 15 cm en una partida.' },
    playerTitle: { en: 'Office Mole', es: 'Topo de Oficina' },
    xpReward: 40,
  },
  {
    id: 'm2_elbow',
    title: { en: 'Tennis Elbow', es: 'Codo de Tenista' },
    desc: { en: 'Reach 50 cm in a single run.', es: 'Alcanza 50 cm en una partida.' },
    playerTitle: { en: 'Kinetic Rookie', es: 'Novato Cinético' },
    xpReward: 60,
  },
  {
    id: 'm3_titanium',
    title: { en: 'Titanium Thumb', es: 'Pulgar de Titanio' },
    desc: { en: 'Reach 120 cm in a single run.', es: 'Alcanza 120 cm en una partida.' },
    playerTitle: { en: 'Titanium Thumb', es: 'Pulgar de Titanio' },
    xpReward: 100,
  },
  {
    id: 'm4_internet',
    title: { en: 'End of the Internet', es: 'El Fin del Internet' },
    desc: { en: 'Reach 300 cm in Sprint 15s or Turbo.', es: 'Alcanza 300 cm en Sprint 15s o Turbo.' },
    playerTitle: { en: 'Feed Breaker', es: 'Rompe-Feeds' },
    xpReward: 140,
  },
  {
    id: 'm5_core',
    title: { en: "Earth's Core", es: 'Núcleo Terrestre' },
    desc: { en: 'Reach 600 cm in a single run.', es: 'Alcanza 600 cm en una partida.' },
    playerTitle: { en: 'Core Melter', es: 'Funde-Pantallas' },
    xpReward: 200,
  },
  {
    id: 'm6_scrollgod',
    title: { en: 'Scroll God', es: 'Dios del Scroll' },
    desc: { en: 'Reach 1000 cm in a single run.', es: 'Alcanza 1000 cm en una partida.' },
    playerTitle: { en: 'Scroll God', es: 'Dios del Scroll' },
    xpReward: 350,
  },
  {
    id: 'skill_surgeon',
    title: { en: 'Laser Surgeon', es: 'Cirujano Láser' },
    desc: { en: 'Score 99% or higher in Target Match.', es: 'Consigue 99% o más en Objetivo.' },
    playerTitle: { en: 'Laser Surgeon', es: 'Cirujano Láser' },
    xpReward: 150,
  },
  {
    id: 'skill_streak3',
    title: { en: 'Hot Hand', es: 'Mano Caliente' },
    desc: { en: 'Chain 3 bullseyes in Endless Streak.', es: 'Encadena 3 dianas en Racha Infinita.' },
    playerTitle: { en: 'Streak Hunter', es: 'Cazador de Rachas' },
    xpReward: 140,
  },
  {
    id: 'skill_streak7',
    title: { en: 'Untouchable', es: 'Intocable' },
    desc: { en: 'Chain 7 bullseyes in Endless Streak.', es: 'Encadena 7 dianas en Racha Infinita.' },
    playerTitle: { en: 'Untouchable', es: 'Intocable' },
    xpReward: 300,
  },
  {
    id: 'skill_ai',
    title: { en: 'Ghost Slayer', es: 'Cazafantasmas' },
    desc: { en: 'Beat Ghost AI on Pro or Legend.', es: 'Vence a la IA Fantasma en Pro o Leyenda.' },
    playerTitle: { en: 'Ghost Slayer', es: 'Cazafantasmas' },
    xpReward: 180,
  },
];

export function getLevelInfo(totalXp: number): {
  level: number;
  progress: number;
  currentXp: number;
  nextLevelXp: number;
} {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = Math.floor(Math.sqrt(safeXp / 100)) + 1;
  const prevLevelXp = Math.pow(level - 1, 2) * 100;
  const nextLevelXp = Math.pow(level, 2) * 100;
  const progress = Math.min(
    100,
    Math.max(0, ((safeXp - prevLevelXp) / Math.max(1, nextLevelXp - prevLevelXp)) * 100)
  );
  return { level, progress, currentXp: safeXp, nextLevelXp };
}

export function loadUnlockedAchievements(): string[] {
  try {
    const raw = localStorage.getItem('sc_achievements');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUnlockedAchievements(ids: string[]): void {
  try {
    localStorage.setItem('sc_achievements', JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage errors
  }
}

export function evaluateRunAchievements(params: {
  mode: CompetitiveMode;
  depth: number;
  accuracy: number;
  streakCount: number;
  beatAiProOrLegend: boolean;
}): { newlyUnlocked: AchievementDef[]; bonusXp: number } {
  const unlocked = new Set(loadUnlockedAchievements());
  const candidates: string[] = [];

  if (params.depth >= 15) candidates.push('m1_mole');
  if (params.depth >= 50) candidates.push('m2_elbow');
  if (params.depth >= 120) candidates.push('m3_titanium');
  if ((params.mode === 'time' || params.mode === 'pcg') && params.depth >= 300) {
    candidates.push('m4_internet');
  }
  if (params.depth >= 600) candidates.push('m5_core');
  if (params.depth >= 1000) candidates.push('m6_scrollgod');
  if (params.mode === 'target' && params.accuracy >= 99) candidates.push('skill_surgeon');
  if (params.mode === 'streak' && params.streakCount >= 3) candidates.push('skill_streak3');
  if (params.mode === 'streak' && params.streakCount >= 7) candidates.push('skill_streak7');
  if (params.beatAiProOrLegend) candidates.push('skill_ai');

  const newlyUnlocked: AchievementDef[] = [];
  let bonusXp = 0;

  for (const id of candidates) {
    if (!unlocked.has(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        unlocked.add(id);
        newlyUnlocked.push(def);
        bonusXp += def.xpReward;
      }
    }
  }

  if (newlyUnlocked.length > 0) {
    saveUnlockedAchievements(Array.from(unlocked));
  }

  return { newlyUnlocked, bonusXp };
}

// --- DAILY MISSIONS (3 deterministic missions per day) ---

export interface DailyMission {
  id: string;
  label: { en: string; es: string };
  target: number;
  progress: number;
  completed: boolean;
  xpReward: number;
  kind: 'sprint_cm' | 'dive_cm' | 'target_acc' | 'streak_hits' | 'peak_speed' | 'play_runs';
}

function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MISSION_POOL: Omit<DailyMission, 'progress' | 'completed'>[] = [
  {
    id: 'dm_sprint_150',
    kind: 'sprint_cm',
    target: 150,
    xpReward: 120,
    label: { en: 'Reach 150 cm in 15s Sprint', es: 'Supera 150 cm en Sprint 15s' },
  },
  {
    id: 'dm_dive_65',
    kind: 'dive_cm',
    target: 65,
    xpReward: 110,
    label: { en: 'Hit 65 cm in One Shot', es: 'Llega a 65 cm en Un Disparo' },
  },
  {
    id: 'dm_target_95',
    kind: 'target_acc',
    target: 95,
    xpReward: 130,
    label: { en: 'Score ≥95% in Target Match', es: 'Logra ≥95% en Objetivo' },
  },
  {
    id: 'dm_streak_2',
    kind: 'streak_hits',
    target: 2,
    xpReward: 140,
    label: { en: 'Chain 2 hits in Endless Streak', es: 'Encadena 2 dianas en Racha Infinita' },
  },
  {
    id: 'dm_speed_110',
    kind: 'peak_speed',
    target: 110,
    xpReward: 100,
    label: { en: 'Hit 110 cm/s peak velocity', es: 'Alcanza 110 cm/s de velocidad pico' },
  },
  {
    id: 'dm_runs_3',
    kind: 'play_runs',
    target: 3,
    xpReward: 90,
    label: { en: 'Complete 3 runs today', es: 'Completa 3 partidas hoy' },
  },
];

export function getDailyMissions(dateKey: string): DailyMission[] {
  const storageKey = `sc_daily_missions_${dateKey}`;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === 3) {
        return parsed as DailyMission[];
      }
    }
  } catch {
    // regenerate below
  }

  const seed = dateKey.split('-').reduce((a, p) => a * 131 + parseInt(p, 10), 17);
  const rng = mulberry32(seed);
  const shuffled = [...MISSION_POOL].sort(() => rng() - 0.5);
  const picked: DailyMission[] = shuffled.slice(0, 3).map((m) => ({
    ...m,
    progress: 0,
    completed: false,
  }));

  try {
    localStorage.setItem(storageKey, JSON.stringify(picked));
  } catch {
    // ignore
  }
  return picked;
}

export function updateDailyMissions(
  dateKey: string,
  run: {
    mode: CompetitiveMode;
    depth: number;
    accuracy: number;
    streakCount: number;
    peakSpeed: number;
  }
): { missions: DailyMission[]; newlyCompleted: DailyMission[]; bonusXp: number } {
  const missions = getDailyMissions(dateKey);
  const newlyCompleted: DailyMission[] = [];
  let bonusXp = 0;

  const updated = missions.map((m) => {
    if (m.completed) return m;
    let nextProgress = m.progress;

    if (m.kind === 'sprint_cm' && run.mode === 'time') {
      nextProgress = Math.max(nextProgress, Math.round(run.depth));
    } else if (m.kind === 'dive_cm' && run.mode === 'dive') {
      nextProgress = Math.max(nextProgress, Math.round(run.depth));
    } else if (m.kind === 'target_acc' && run.mode === 'target') {
      nextProgress = Math.max(nextProgress, Math.round(run.accuracy));
    } else if (m.kind === 'streak_hits' && run.mode === 'streak') {
      nextProgress = Math.max(nextProgress, run.streakCount);
    } else if (m.kind === 'peak_speed') {
      nextProgress = Math.max(nextProgress, Math.round(run.peakSpeed));
    } else if (m.kind === 'play_runs') {
      nextProgress = nextProgress + 1;
    }

    const done = nextProgress >= m.target;
    const nextMission: DailyMission = {
      ...m,
      progress: Math.min(m.target, nextProgress),
      completed: done,
    };
    if (done && !m.completed) {
      newlyCompleted.push(nextMission);
      bonusXp += m.xpReward;
    }
    return nextMission;
  });

  try {
    localStorage.setItem(`sc_daily_missions_${dateKey}`, JSON.stringify(updated));
  } catch {
    // ignore
  }

  return { missions: updated, newlyCompleted, bonusXp };
}

// --- VIRAL EQUIVALENCES ---

export interface ViralEquivalence {
  headline: string;
  detail: string;
}

export function getViralEquivalence(
  mode: CompetitiveMode,
  score: number,
  peakSpeedCmS: number,
  lang: Language
): ViralEquivalence {
  if (mode === 'streak') {
    const hits = Math.floor(score);
    if (hits >= 7) {
      return lang === 'es'
        ? { headline: `${hits} dianas seguidas · Pulso de francotirador`, detail: 'Menos del 1% encadena una racha así.' }
        : { headline: `${hits} bullseyes in a row · Sniper pulse`, detail: 'Fewer than 1% hold a streak this long.' };
    }
    if (hits >= 3) {
      return lang === 'es'
        ? { headline: `${hits} aciertos consecutivos · Modo máquina`, detail: 'Tu memoria muscular ya está calibrada.' }
        : { headline: `${hits} straight hits · Machine mode`, detail: 'Your muscle memory is locked in.' };
    }
    return lang === 'es'
      ? { headline: `Racha de ${hits} · Calentando motores`, detail: 'Un ajuste más suave y rompes tu marca.' }
      : { headline: `Streak of ${hits} · Warming up`, detail: 'One smoother flick and you break through.' };
  }

  if (mode === 'target') {
    if (score >= 99) {
      return lang === 'es'
        ? { headline: 'Precisión quirúrgica · Nivel relojero suizo', detail: 'Frenado al milímetro sin pasarte.' }
        : { headline: 'Surgical precision · Swiss-watch thumb', detail: 'Stopped on a dime without overshooting.' };
    }
    if (score >= 95) {
      return lang === 'es'
        ? { headline: '¡Diana limpia! · Pulso de acero', detail: 'Dominio total de la inercia.' }
        : { headline: 'Clean Bullseye! · Nerves of steel', detail: 'Full command of scroll inertia.' };
    }
    if (score === 0) {
      return lang === 'es'
        ? { headline: 'Demasiada potencia · Te pasaste de frenada', detail: 'Frena antes: el siguiente entra seguro.' }
        : { headline: 'Too much throttle · Overshot the mark', detail: 'Feather the final swipe to nail it.' };
    }
    return lang === 'es'
      ? { headline: `A ${(100 - score).toFixed(1)}% de la perfección`, detail: 'Un suspiro más de impulso y es diana.' }
      : { headline: `${(100 - score).toFixed(1)}% away from perfection`, detail: 'A hair more momentum and it drops in.' };
  }

  // Distance modes: dive, time, pcg
  const tiktoks = Math.max(1, Math.round(score / 12)); // ~12cm screen swipe per short video
  const floors = (score / 300).toFixed(1);

  if (score >= 600) {
    return lang === 'es'
      ? {
          headline: `≈ ${tiktoks} vídeos de TikTok de golpe`,
          detail: `Equivale a ${floors} pisos de edificio · Pico ${Math.round(peakSpeedCmS)} cm/s`,
        }
      : {
          headline: `≈ ${tiktoks} TikTok feeds in one blast`,
          detail: `Equivalent to ${floors} building floors · Peak ${Math.round(peakSpeedCmS)} cm/s`,
        };
  }

  if (score >= 150) {
    const giraffes = (score / 500).toFixed(1);
    return lang === 'es'
      ? {
          headline: `≈ ${tiktoks} Reels seguidos sin parpadear`,
          detail: `${score >= 250 ? `${giraffes} jirafas de altura` : `${(score / 100).toFixed(2)} metros de pista`} · Pico ${Math.round(peakSpeedCmS)} cm/s`,
        }
      : {
          headline: `≈ ${tiktoks} Reels scrolled without blinking`,
          detail: `${score >= 250 ? `${giraffes} giraffes tall` : `${(score / 100).toFixed(2)} meters of track`} · Peak ${Math.round(peakSpeedCmS)} cm/s`,
        };
  }

  if (score >= 45) {
    const bananas = Math.max(2, Math.round(score / 18));
    return lang === 'es'
      ? {
          headline: `≈ ${bananas} plátanos en fila (${tiktoks} TikToks)`,
          detail: `Velocidad pico: ${Math.round(peakSpeedCmS)} cm/s`,
        }
      : {
          headline: `≈ ${bananas} bananas end-to-end (${tiktoks} TikToks)`,
          detail: `Peak velocity: ${Math.round(peakSpeedCmS)} cm/s`,
        };
  }

  return lang === 'es'
    ? {
        headline: `≈ ${tiktoks} vídeos de feed · Desliza más rápido`,
        detail: `Velocidad pico: ${Math.round(peakSpeedCmS)} cm/s`,
      }
    : {
        headline: `≈ ${tiktoks} feed swipes · Snap faster`,
        detail: `Peak velocity: ${Math.round(peakSpeedCmS)} cm/s`,
      };
}

// --- DEEP-LINK GHOST CHALLENGES ---

export interface IncomingChallenge {
  mode: CompetitiveMode;
  score: number;
  challengerName: string;
  targetDepth?: number;
  seed?: number;
}

export function parseChallengeFromUrl(): IncomingChallenge | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('ch') !== '1') return null;
    const rawMode = params.get('m') as CompetitiveMode;
    const allowed: CompetitiveMode[] = ['dive', 'time', 'target', 'streak', 'pcg'];
    if (!allowed.includes(rawMode)) return null;
    const score = parseFloat(params.get('s') || '0');
    if (!Number.isFinite(score) || score <= 0) return null;
    const by = (params.get('by') || 'Rival').trim().slice(0, 20) || 'Rival';
    const rawTarget = params.get('t');
    const rawSeed = params.get('seed');
    return {
      mode: rawMode,
      score: parseFloat(score.toFixed(1)),
      challengerName: by,
      targetDepth: rawTarget ? Math.max(15, Math.min(200, parseFloat(rawTarget))) : undefined,
      seed: rawSeed ? parseInt(rawSeed, 10) : undefined,
    };
  } catch {
    return null;
  }
}

export function buildChallengeUrl(challenge: IncomingChallenge): string {
  const base =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://play.google.com/store/apps/details?id=com.scrollchallenge.game';

  const params = new URLSearchParams();
  params.set('ch', '1');
  params.set('m', challenge.mode);
  params.set('s', challenge.score.toFixed(challenge.mode === 'streak' ? 0 : 1));
  params.set('by', challenge.challengerName.slice(0, 20));
  if (typeof challenge.targetDepth === 'number' && challenge.targetDepth > 0) {
    params.set('t', challenge.targetDepth.toFixed(1));
  }
  if (typeof challenge.seed === 'number' && challenge.seed > 0) {
    params.set('seed', String(challenge.seed));
  }
  return `${base}?${params.toString()}`;
}

export function getThemeById(id: string): TrackTheme {
  return TRACK_THEMES.find((t) => t.id === id) || TRACK_THEMES[0];
}

export function getTrailById(id: string): KineticTrail {
  return KINETIC_TRAILS.find((t) => t.id === id) || KINETIC_TRAILS[0];
}
