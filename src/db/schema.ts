import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const players = pgTable('players', {
  uid: text('uid').primaryKey(),
  email: text('email').notNull(),
  nickname: text('nickname').notNull(),
  country: text('country').notNull().default('GLOBAL'),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  equippedTitle: text('equipped_title').notNull().default(''),
  equippedTheme: text('equipped_theme').notNull().default('obsidian'),
  equippedTrail: text('equipped_trail').notNull().default('cyan'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const leaderboardScores = pgTable(
  'leaderboard_scores',
  {
    id: serial('id').primaryKey(),
    playerUid: text('player_uid')
      .references(() => players.uid, { onDelete: 'cascade' })
      .notNull(),
    mode: text('mode').notNull(), // 'dive' | 'time' | 'target' | 'streak' | 'pcg'
    bestScore: doublePrecision('best_score').notNull(),
    peakSpeed: doublePrecision('peak_speed').notNull().default(0),
    biometricTrust: integer('biometric_trust').notNull().default(100),
    achievedAt: timestamp('achieved_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('leaderboard_player_mode_idx').on(table.playerUid, table.mode),
    index('leaderboard_mode_score_idx').on(table.mode, table.bestScore),
  ]
);

export const dailyScores = pgTable(
  'daily_scores',
  {
    id: serial('id').primaryKey(),
    playerUid: text('player_uid')
      .references(() => players.uid, { onDelete: 'cascade' })
      .notNull(),
    challengeDate: text('challenge_date').notNull(), // YYYY-MM-DD
    bestScore: doublePrecision('best_score').notNull(),
    attempts: integer('attempts').notNull().default(1),
    achievedAt: timestamp('achieved_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('daily_player_date_idx').on(table.playerUid, table.challengeDate),
    index('daily_date_score_idx').on(table.challengeDate, table.bestScore),
  ]
);

export const playersRelations = relations(players, ({ many }) => ({
  scores: many(leaderboardScores),
  dailyScores: many(dailyScores),
}));

export const leaderboardScoresRelations = relations(leaderboardScores, ({ one }) => ({
  player: one(players, {
    fields: [leaderboardScores.playerUid],
    references: [players.uid],
  }),
}));

export const dailyScoresRelations = relations(dailyScores, ({ one }) => ({
  player: one(players, {
    fields: [dailyScores.playerUid],
    references: [players.uid],
  }),
}));
