import express from 'express';
import compression from 'compression';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { AuthRequest, optionalAuth, requireAuth } from './src/middleware/auth.ts';
import {
  getDailyLeaderboard,
  getGlobalLeaderboard,
  getPlayerProfile,
  GlobalScoreMode,
  submitDailyScore,
  submitLeaderboardScore,
  updatePlayerProfile,
  upsertPlayer,
} from './src/db/queries.ts';

const VALID_MODES = new Set<GlobalScoreMode>(['dive', 'time', 'target', 'streak', 'pcg']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// In-memory rate limiter per player UID for score submissions (max 30 / minute)
const rateLimitMap = new Map<string, { count: number; windowStart: number }>();

function checkRateLimit(uid: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(uid);
  if (!entry || now - entry.windowStart > 60_000) {
    rateLimitMap.set(uid, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= 30) return false;
  entry.count += 1;
  return true;
}

function validateScorePlausibility(
  mode: GlobalScoreMode,
  score: number,
  durationMs: number,
  peakSpeed: number,
  biometricTrust: number
): { ok: boolean; reason?: string } {
  if (!Number.isFinite(score) || score < 0) {
    return { ok: false, reason: 'Invalid score value.' };
  }
  if (!Number.isFinite(biometricTrust) || biometricTrust < 65) {
    return { ok: false, reason: 'Score rejected by biometric fair-play verification.' };
  }
  if (!Number.isFinite(peakSpeed) || peakSpeed < 0 || peakSpeed > 1200) {
    return { ok: false, reason: 'Peak speed outside physical bounds.' };
  }

  if (mode === 'target') {
    if (score > 100) return { ok: false, reason: 'Accuracy cannot exceed 100%.' };
    if (durationMs < 200) return { ok: false, reason: 'Run duration too short.' };
  } else if (mode === 'dive') {
    if (score > 1500) return { ok: false, reason: 'Distance outside physical bounds.' };
    if (durationMs < 150) return { ok: false, reason: 'Run duration too short.' };
  } else if (mode === 'time') {
    if (score > 6500) return { ok: false, reason: 'Sprint distance outside physical bounds.' };
    if (durationMs < 13_500) return { ok: false, reason: 'Sprint duration incomplete.' };
  } else if (mode === 'streak') {
    if (!Number.isInteger(score) || score > 200) {
      return { ok: false, reason: 'Streak value outside bounds.' };
    }
  } else if (mode === 'pcg') {
    if (score > 3000) return { ok: false, reason: 'Turbo track distance outside physical bounds.' };
    if (durationMs < 150) return { ok: false, reason: 'Run duration too short.' };
  }

  return { ok: true };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  // Public global leaderboard by mode (optional auth to include player's own rank)
  app.get('/api/leaderboard', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rawMode = String(req.query.mode || 'dive') as GlobalScoreMode;
      const mode: GlobalScoreMode = VALID_MODES.has(rawMode) ? rawMode : 'dive';
      const limit = Math.min(100, Math.max(10, parseInt(String(req.query.limit || '100'), 10) || 100));
      const data = await getGlobalLeaderboard(mode, limit, req.user?.uid);
      res.json(data);
    } catch (error: any) {
      console.error('GET /api/leaderboard failed:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch leaderboard' });
    }
  });

  // Public daily challenge leaderboard by YYYY-MM-DD date
  app.get('/api/leaderboard/daily', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rawDate = String(req.query.date || '');
      const today = new Date().toISOString().slice(0, 10);
      const date = DATE_REGEX.test(rawDate) ? rawDate : today;
      const limit = Math.min(100, Math.max(10, parseInt(String(req.query.limit || '100'), 10) || 100));
      const data = await getDailyLeaderboard(date, limit, req.user?.uid);
      res.json(data);
    } catch (error: any) {
      console.error('GET /api/leaderboard/daily failed:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch daily leaderboard' });
    }
  });

  // Authenticated player profile fetch / bootstrap
  app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@players.scrollchallenge`;
      const defaultNick = (req.user!.name || email.split('@')[0] || 'Player').slice(0, 20);
      await upsertPlayer(uid, email, { nickname: defaultNick });
      const profile = await getPlayerProfile(uid);
      res.json(profile);
    } catch (error: any) {
      console.error('GET /api/profile failed:', error);
      res.status(500).json({ error: error.message || 'Failed to load profile' });
    }
  });

  // Authenticated player profile update
  app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@players.scrollchallenge`;
      const { nickname, country, xp, level, equippedTitle, equippedTheme, equippedTrail } = req.body || {};

      await upsertPlayer(uid, email, {
        nickname: typeof nickname === 'string' ? nickname : req.user!.name,
        country: typeof country === 'string' ? country : 'GLOBAL',
        xp: typeof xp === 'number' ? xp : 0,
        level: typeof level === 'number' ? level : 1,
        equippedTitle: typeof equippedTitle === 'string' ? equippedTitle : '',
        equippedTheme: typeof equippedTheme === 'string' ? equippedTheme : 'obsidian',
        equippedTrail: typeof equippedTrail === 'string' ? equippedTrail : 'cyan',
      });

      const updated = await updatePlayerProfile(uid, {
        nickname,
        country,
        xp,
        level,
        equippedTitle,
        equippedTheme,
        equippedTrail,
      });

      res.json(updated);
    } catch (error: any) {
      console.error('PUT /api/profile failed:', error);
      res.status(500).json({ error: error.message || 'Failed to update profile' });
    }
  });

  // Submit verified score after a run
  app.post('/api/scores', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      if (!checkRateLimit(uid)) {
        return res.status(429).json({ error: 'Too many submissions. Please wait a moment.' });
      }

      const email = req.user!.email || `${uid}@players.scrollchallenge`;
      const {
        mode,
        score,
        peakSpeed = 0,
        durationMs = 1000,
        biometricTrust = 100,
        isDaily = false,
        dailyDate,
        dailyAttempts = 1,
        nickname,
        country,
        xp,
        level,
        equippedTitle,
      } = req.body || {};

      const scoreMode = String(mode) as GlobalScoreMode;
      if (!VALID_MODES.has(scoreMode)) {
        return res.status(400).json({ error: 'Unsupported game mode.' });
      }

      const numericScore = Number(score);
      const numericPeak = Number(peakSpeed) || 0;
      const numericDuration = Number(durationMs) || 0;
      const numericTrust = Math.round(Number(biometricTrust) || 0);

      const check = validateScorePlausibility(
        scoreMode,
        numericScore,
        numericDuration,
        numericPeak,
        numericTrust
      );
      if (!check.ok) {
        return res.status(400).json({ error: check.reason, accepted: false });
      }

      await upsertPlayer(uid, email, {
        nickname: typeof nickname === 'string' ? nickname : req.user!.name,
        country: typeof country === 'string' ? country : 'GLOBAL',
        xp: typeof xp === 'number' ? xp : 0,
        level: typeof level === 'number' ? level : 1,
        equippedTitle: typeof equippedTitle === 'string' ? equippedTitle : '',
      });

      await updatePlayerProfile(uid, {
        nickname: typeof nickname === 'string' ? nickname : undefined,
        country: typeof country === 'string' ? country : undefined,
        xp: typeof xp === 'number' ? xp : undefined,
        level: typeof level === 'number' ? level : undefined,
        equippedTitle: typeof equippedTitle === 'string' ? equippedTitle : undefined,
      });

      const roundedScore =
        scoreMode === 'streak'
          ? Math.floor(numericScore)
          : parseFloat(numericScore.toFixed(1));

      const globalResult = await submitLeaderboardScore(
        uid,
        scoreMode,
        roundedScore,
        parseFloat(numericPeak.toFixed(1)),
        numericTrust
      );

      let dailyResult = null;
      if (isDaily && typeof dailyDate === 'string' && DATE_REGEX.test(dailyDate)) {
        dailyResult = await submitDailyScore(
          uid,
          dailyDate,
          roundedScore,
          Math.max(1, Math.min(10, Math.floor(Number(dailyAttempts) || 1)))
        );
      }

      res.json({
        accepted: true,
        global: globalResult,
        daily: dailyResult,
      });
    } catch (error: any) {
      console.error('POST /api/scores failed:', error);
      res.status(500).json({ error: error.message || 'Failed to submit score' });
    }
  });

  // Sync existing local records on first Google sign-in
  app.post('/api/scores/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@players.scrollchallenge`;
      const { records = {}, nickname, country, xp, level, equippedTitle } = req.body || {};

      await upsertPlayer(uid, email, {
        nickname: typeof nickname === 'string' ? nickname : req.user!.name,
        country: typeof country === 'string' ? country : 'GLOBAL',
        xp: typeof xp === 'number' ? xp : 0,
        level: typeof level === 'number' ? level : 1,
        equippedTitle: typeof equippedTitle === 'string' ? equippedTitle : '',
      });

      await updatePlayerProfile(uid, { xp, level, equippedTitle });

      const synced: Record<string, number> = {};
      for (const mode of VALID_MODES) {
        const val = Number(records[mode]);
        if (!Number.isFinite(val) || val <= 0) continue;
        const maxAllowed =
          mode === 'target' ? 100 : mode === 'streak' ? 100 : mode === 'time' ? 5000 : 1200;
        if (val <= maxAllowed) {
          const cleanVal = mode === 'streak' ? Math.floor(val) : parseFloat(val.toFixed(1));
          const r = await submitLeaderboardScore(uid, mode, cleanVal, 0, 95);
          synced[mode] = r.bestScore;
        }
      }

      res.json({ synced });
    } catch (error: any) {
      console.error('POST /api/scores/sync failed:', error);
      res.status(500).json({ error: error.message || 'Failed to sync scores' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(compression());
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          // Vite fingerprints everything under /assets: it can be cached
          // forever. The HTML shell and the rest stay revalidatable so a
          // new deploy is picked up immediately.
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
