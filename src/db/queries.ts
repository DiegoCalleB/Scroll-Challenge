import { and, count, desc, eq, gt, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { dailyScores, leaderboardScores, players } from './schema.ts';

export type GlobalScoreMode = 'dive' | 'time' | 'target' | 'streak' | 'pcg';

export interface GlobalLeaderboardRow {
  rank: number;
  uid: string;
  nickname: string;
  country: string;
  level: number;
  equippedTitle: string;
  bestScore: number;
  peakSpeed: number;
  achievedAt: string;
  isMe?: boolean;
}

export interface GlobalLeaderboardResponse {
  mode: string;
  entries: GlobalLeaderboardRow[];
  totalPlayers: number;
  myEntry: GlobalLeaderboardRow | null;
}

export async function upsertPlayer(
  uid: string,
  email: string,
  defaults?: {
    nickname?: string;
    country?: string;
    xp?: number;
    level?: number;
    equippedTitle?: string;
    equippedTheme?: string;
    equippedTrail?: string;
  }
) {
  try {
    const cleanNick = (defaults?.nickname || email.split('@')[0] || 'Player').trim().slice(0, 20) || 'Player';
    const cleanCountry = (defaults?.country || 'GLOBAL').trim().toUpperCase().slice(0, 6) || 'GLOBAL';
    const safeXp = Math.max(0, Math.floor(defaults?.xp || 0));
    const safeLevel = Math.max(1, Math.floor(defaults?.level || 1));

    const result = await db
      .insert(players)
      .values({
        uid,
        email,
        nickname: cleanNick,
        country: cleanCountry,
        xp: safeXp,
        level: safeLevel,
        equippedTitle: (defaults?.equippedTitle || '').slice(0, 32),
        equippedTheme: (defaults?.equippedTheme || 'obsidian').slice(0, 24),
        equippedTrail: (defaults?.equippedTrail || 'cyan').slice(0, 24),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: players.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database error in upsertPlayer:', error);
    throw new Error('Could not synchronize player account.', { cause: error });
  }
}

export async function getPlayerProfile(uid: string) {
  try {
    const [player] = await db.select().from(players).where(eq(players.uid, uid)).limit(1);
    if (!player) return null;

    const myScores = await db
      .select()
      .from(leaderboardScores)
      .where(eq(leaderboardScores.playerUid, uid));

    const bestByMode: Record<string, number> = {};
    for (const row of myScores) {
      bestByMode[row.mode] = row.bestScore;
    }

    return {
      ...player,
      bestByMode,
    };
  } catch (error) {
    console.error('Database error in getPlayerProfile:', error);
    throw new Error('Could not load player profile.', { cause: error });
  }
}

export async function updatePlayerProfile(
  uid: string,
  updates: {
    nickname?: string;
    country?: string;
    xp?: number;
    level?: number;
    equippedTitle?: string;
    equippedTheme?: string;
    equippedTrail?: string;
  }
) {
  try {
    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof updates.nickname === 'string' && updates.nickname.trim()) {
      patch.nickname = updates.nickname.trim().slice(0, 20);
    }
    if (typeof updates.country === 'string' && updates.country.trim()) {
      patch.country = updates.country.trim().toUpperCase().slice(0, 6);
    }
    if (typeof updates.xp === 'number' && Number.isFinite(updates.xp) && updates.xp >= 0) {
      patch.xp = sql`GREATEST(${players.xp}, ${Math.floor(updates.xp)})`;
    }
    if (typeof updates.level === 'number' && Number.isFinite(updates.level) && updates.level >= 1) {
      patch.level = sql`GREATEST(${players.level}, ${Math.floor(updates.level)})`;
    }
    if (typeof updates.equippedTitle === 'string') {
      patch.equippedTitle = updates.equippedTitle.trim().slice(0, 32);
    }
    if (typeof updates.equippedTheme === 'string' && updates.equippedTheme.trim()) {
      patch.equippedTheme = updates.equippedTheme.trim().slice(0, 24);
    }
    if (typeof updates.equippedTrail === 'string' && updates.equippedTrail.trim()) {
      patch.equippedTrail = updates.equippedTrail.trim().slice(0, 24);
    }

    const [updated] = await db
      .update(players)
      .set(patch)
      .where(eq(players.uid, uid))
      .returning();

    return updated || null;
  } catch (error) {
    console.error('Database error in updatePlayerProfile:', error);
    throw new Error('Could not update player profile.', { cause: error });
  }
}

export async function submitLeaderboardScore(
  uid: string,
  mode: GlobalScoreMode,
  score: number,
  peakSpeed: number,
  biometricTrust: number
) {
  try {
    const existing = await db
      .select()
      .from(leaderboardScores)
      .where(and(eq(leaderboardScores.playerUid, uid), eq(leaderboardScores.mode, mode)))
      .limit(1);

    const prevBest = existing[0]?.bestScore ?? -1;
    const isPersonalBest = score > prevBest;

    if (existing.length === 0) {
      await db.insert(leaderboardScores).values({
        playerUid: uid,
        mode,
        bestScore: score,
        peakSpeed,
        biometricTrust,
        achievedAt: new Date(),
      });
    } else if (isPersonalBest) {
      await db
        .update(leaderboardScores)
        .set({
          bestScore: score,
          peakSpeed: Math.max(existing[0].peakSpeed, peakSpeed),
          biometricTrust,
          achievedAt: new Date(),
        })
        .where(and(eq(leaderboardScores.playerUid, uid), eq(leaderboardScores.mode, mode)));
    }

    const effectiveBest = Math.max(prevBest, score);

    const [{ total }] = await db
      .select({ total: count() })
      .from(leaderboardScores)
      .where(eq(leaderboardScores.mode, mode));

    const [{ higher }] = await db
      .select({ higher: count() })
      .from(leaderboardScores)
      .where(
        and(
          eq(leaderboardScores.mode, mode),
          gt(leaderboardScores.bestScore, effectiveBest)
        )
      );

    const rank = Number(higher) + 1;
    const totalPlayers = Math.max(1, Number(total));
    const percentile = Math.max(1, Math.min(100, Math.round((rank / totalPlayers) * 100)));

    return {
      isPersonalBest,
      bestScore: effectiveBest,
      rank,
      totalPlayers,
      percentile,
    };
  } catch (error) {
    console.error('Database error in submitLeaderboardScore:', error);
    throw new Error('Could not save global score.', { cause: error });
  }
}

export async function submitDailyScore(
  uid: string,
  challengeDate: string,
  score: number,
  attempts: number
) {
  try {
    const existing = await db
      .select()
      .from(dailyScores)
      .where(and(eq(dailyScores.playerUid, uid), eq(dailyScores.challengeDate, challengeDate)))
      .limit(1);

    const prevBest = existing[0]?.bestScore ?? -1;
    const isPersonalBest = score > prevBest;

    if (existing.length === 0) {
      await db.insert(dailyScores).values({
        playerUid: uid,
        challengeDate,
        bestScore: score,
        attempts: Math.max(1, attempts),
        achievedAt: new Date(),
      });
    } else {
      await db
        .update(dailyScores)
        .set({
          bestScore: Math.max(prevBest, score),
          attempts: Math.max(existing[0].attempts, attempts),
          achievedAt: isPersonalBest ? new Date() : existing[0].achievedAt,
        })
        .where(and(eq(dailyScores.playerUid, uid), eq(dailyScores.challengeDate, challengeDate)));
    }

    const effectiveBest = Math.max(prevBest, score);

    const [{ total }] = await db
      .select({ total: count() })
      .from(dailyScores)
      .where(eq(dailyScores.challengeDate, challengeDate));

    const [{ higher }] = await db
      .select({ higher: count() })
      .from(dailyScores)
      .where(
        and(
          eq(dailyScores.challengeDate, challengeDate),
          gt(dailyScores.bestScore, effectiveBest)
        )
      );

    const rank = Number(higher) + 1;
    const totalPlayers = Math.max(1, Number(total));
    const percentile = Math.max(1, Math.min(100, Math.round((rank / totalPlayers) * 100)));

    return {
      isPersonalBest,
      bestScore: effectiveBest,
      rank,
      totalPlayers,
      percentile,
    };
  } catch (error) {
    console.error('Database error in submitDailyScore:', error);
    throw new Error('Could not save daily challenge score.', { cause: error });
  }
}

export async function getGlobalLeaderboard(
  mode: GlobalScoreMode,
  limit: number = 100,
  currentUid?: string
): Promise<GlobalLeaderboardResponse> {
  try {
    const safeLimit = Math.min(100, Math.max(1, limit));

    const rows = await db
      .select({
        uid: players.uid,
        nickname: players.nickname,
        country: players.country,
        level: players.level,
        equippedTitle: players.equippedTitle,
        bestScore: leaderboardScores.bestScore,
        peakSpeed: leaderboardScores.peakSpeed,
        achievedAt: leaderboardScores.achievedAt,
      })
      .from(leaderboardScores)
      .innerJoin(players, eq(leaderboardScores.playerUid, players.uid))
      .where(eq(leaderboardScores.mode, mode))
      .orderBy(desc(leaderboardScores.bestScore), leaderboardScores.achievedAt)
      .limit(safeLimit);

    const [{ total }] = await db
      .select({ total: count() })
      .from(leaderboardScores)
      .where(eq(leaderboardScores.mode, mode));

    const entries: GlobalLeaderboardRow[] = rows.map((r, i) => ({
      rank: i + 1,
      uid: r.uid,
      nickname: r.nickname,
      country: r.country,
      level: r.level,
      equippedTitle: r.equippedTitle,
      bestScore: r.bestScore,
      peakSpeed: r.peakSpeed,
      achievedAt: r.achievedAt.toISOString(),
      isMe: currentUid ? r.uid === currentUid : false,
    }));

    let myEntry: GlobalLeaderboardRow | null =
      entries.find((e) => currentUid && e.uid === currentUid) || null;

    if (currentUid && !myEntry) {
      const [mine] = await db
        .select({
          uid: players.uid,
          nickname: players.nickname,
          country: players.country,
          level: players.level,
          equippedTitle: players.equippedTitle,
          bestScore: leaderboardScores.bestScore,
          peakSpeed: leaderboardScores.peakSpeed,
          achievedAt: leaderboardScores.achievedAt,
        })
        .from(leaderboardScores)
        .innerJoin(players, eq(leaderboardScores.playerUid, players.uid))
        .where(and(eq(leaderboardScores.mode, mode), eq(leaderboardScores.playerUid, currentUid)))
        .limit(1);

      if (mine) {
        const [{ higher }] = await db
          .select({ higher: count() })
          .from(leaderboardScores)
          .where(
            and(
              eq(leaderboardScores.mode, mode),
              gt(leaderboardScores.bestScore, mine.bestScore)
            )
          );
        myEntry = {
          rank: Number(higher) + 1,
          uid: mine.uid,
          nickname: mine.nickname,
          country: mine.country,
          level: mine.level,
          equippedTitle: mine.equippedTitle,
          bestScore: mine.bestScore,
          peakSpeed: mine.peakSpeed,
          achievedAt: mine.achievedAt.toISOString(),
          isMe: true,
        };
      }
    }

    return {
      mode,
      entries,
      totalPlayers: Number(total),
      myEntry,
    };
  } catch (error) {
    console.error('Database error in getGlobalLeaderboard:', error);
    throw new Error('Could not load global rankings.', { cause: error });
  }
}

export async function getDailyLeaderboard(
  challengeDate: string,
  limit: number = 100,
  currentUid?: string
): Promise<GlobalLeaderboardResponse> {
  try {
    const safeLimit = Math.min(100, Math.max(1, limit));

    const rows = await db
      .select({
        uid: players.uid,
        nickname: players.nickname,
        country: players.country,
        level: players.level,
        equippedTitle: players.equippedTitle,
        bestScore: dailyScores.bestScore,
        achievedAt: dailyScores.achievedAt,
      })
      .from(dailyScores)
      .innerJoin(players, eq(dailyScores.playerUid, players.uid))
      .where(eq(dailyScores.challengeDate, challengeDate))
      .orderBy(desc(dailyScores.bestScore), dailyScores.achievedAt)
      .limit(safeLimit);

    const [{ total }] = await db
      .select({ total: count() })
      .from(dailyScores)
      .where(eq(dailyScores.challengeDate, challengeDate));

    const entries: GlobalLeaderboardRow[] = rows.map((r, i) => ({
      rank: i + 1,
      uid: r.uid,
      nickname: r.nickname,
      country: r.country,
      level: r.level,
      equippedTitle: r.equippedTitle,
      bestScore: r.bestScore,
      peakSpeed: 0,
      achievedAt: r.achievedAt.toISOString(),
      isMe: currentUid ? r.uid === currentUid : false,
    }));

    let myEntry: GlobalLeaderboardRow | null =
      entries.find((e) => currentUid && e.uid === currentUid) || null;

    if (currentUid && !myEntry) {
      const [mine] = await db
        .select({
          uid: players.uid,
          nickname: players.nickname,
          country: players.country,
          level: players.level,
          equippedTitle: players.equippedTitle,
          bestScore: dailyScores.bestScore,
          achievedAt: dailyScores.achievedAt,
        })
        .from(dailyScores)
        .innerJoin(players, eq(dailyScores.playerUid, players.uid))
        .where(
          and(
            eq(dailyScores.challengeDate, challengeDate),
            eq(dailyScores.playerUid, currentUid)
          )
        )
        .limit(1);

      if (mine) {
        const [{ higher }] = await db
          .select({ higher: count() })
          .from(dailyScores)
          .where(
            and(
              eq(dailyScores.challengeDate, challengeDate),
              gt(dailyScores.bestScore, mine.bestScore)
            )
          );
        myEntry = {
          rank: Number(higher) + 1,
          uid: mine.uid,
          nickname: mine.nickname,
          country: mine.country,
          level: mine.level,
          equippedTitle: mine.equippedTitle,
          bestScore: mine.bestScore,
          peakSpeed: 0,
          achievedAt: mine.achievedAt.toISOString(),
          isMe: true,
        };
      }
    }

    return {
      mode: 'daily',
      entries,
      totalPlayers: Number(total),
      myEntry,
    };
  } catch (error) {
    console.error('Database error in getDailyLeaderboard:', error);
    throw new Error('Could not load daily rankings.', { cause: error });
  }
}
