/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Global Ranking & Player Profile API Client + Firebase Google Auth
 */

import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth, googleAuthProvider } from './firebase';
import { CompetitiveMode } from '../game/progression';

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

export interface ScoreSubmissionResult {
  accepted: boolean;
  global?: {
    isPersonalBest: boolean;
    bestScore: number;
    rank: number;
    totalPlayers: number;
    percentile: number;
  };
  daily?: {
    isPersonalBest: boolean;
    bestScore: number;
    rank: number;
    totalPlayers: number;
    percentile: number;
  } | null;
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const user = auth.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // ignore token refresh failure
    }
  }
  return headers;
}

export async function fetchGlobalLeaderboard(
  mode: CompetitiveMode,
  limit: number = 100
): Promise<GlobalLeaderboardResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch(`/api/leaderboard?mode=${encodeURIComponent(mode)}&limit=${limit}`, {
    headers,
  });
  if (!res.ok) {
    throw new Error('Could not load global rankings.');
  }
  return (await res.json()) as GlobalLeaderboardResponse;
}

export async function fetchDailyLeaderboard(
  dateKey: string,
  limit: number = 100
): Promise<GlobalLeaderboardResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch(
    `/api/leaderboard/daily?date=${encodeURIComponent(dateKey)}&limit=${limit}`,
    { headers }
  );
  if (!res.ok) {
    throw new Error('Could not load daily rankings.');
  }
  return (await res.json()) as GlobalLeaderboardResponse;
}

export async function fetchMyProfile(): Promise<any | null> {
  if (!auth.currentUser) return null;
  const headers = await getBearerHeaders();
  const res = await fetch('/api/profile', { headers });
  if (!res.ok) return null;
  return res.json();
}

export async function updateRemoteProfile(payload: {
  nickname?: string;
  country?: string;
  xp?: number;
  level?: number;
  equippedTitle?: string;
  equippedTheme?: string;
  equippedTrail?: string;
}): Promise<any | null> {
  if (!auth.currentUser) return null;
  const headers = await getBearerHeaders();
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function submitGlobalScore(payload: {
  mode: CompetitiveMode;
  score: number;
  peakSpeed: number;
  durationMs: number;
  biometricTrust: number;
  isDaily?: boolean;
  dailyDate?: string;
  dailyAttempts?: number;
  nickname: string;
  country: string;
  xp: number;
  level: number;
  equippedTitle: string;
}): Promise<ScoreSubmissionResult | null> {
  if (!auth.currentUser) return null;
  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return (await res.json()) as ScoreSubmissionResult;
  } catch {
    return null;
  }
}

export async function syncLocalScoresToCloud(payload: {
  records: Partial<Record<CompetitiveMode, number>>;
  nickname: string;
  country: string;
  xp: number;
  level: number;
  equippedTitle: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const headers = await getBearerHeaders();
    await fetch('/api/scores/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
  } catch {
    // non-fatal sync
  }
}

export function useAuthPlayer() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      return result.user;
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(err?.message || 'Sign-in failed');
      }
      return null;
    } finally {
      setAuthBusy(false);
    }
  };

  const signOutUser = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  };

  return {
    user,
    authReady,
    authBusy,
    authError,
    signInWithGoogle,
    signOutUser,
  };
}
