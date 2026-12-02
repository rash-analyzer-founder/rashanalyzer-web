import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { getDatabase, withDatabaseTransaction } from '@/db/schema';
import { enqueueSyncEvent, getPendingOutboxCount, syncWithBackend } from '@/db/syncClient';
import { getAccountToken } from '@/api/backendClient';
import { calculateAccuracyXp } from '@/curriculum/rewards';

export type CoachMode = 'voice_and_text' | 'text_only' | 'off';
export type VoiceSpeed = 0.85 | 1.0 | 1.15;

export interface UserPreferences {
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  coachMode: CoachMode;
  voiceSpeed: VoiceSpeed;
  simplifiedEnglish: boolean;
}

export interface HudStats {
  xpTotal: number;
  streakDays: number;
  gems: number;
  hearts: number;
  eloRating: number;
  activeCourseId: string;
  pendingSyncCount: number;
  completedLessonIds: string[];
  mistakeCount: number;
}

interface AppStateContextValue {
  ready: boolean;
  stats: HudStats;
  preferences: UserPreferences;
  setActiveCourse: (courseId: string) => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  recordLessonCompletion: (params: {
    lessonId: string;
    courseId: string;
    baseXp: number;
    accuracy: number;
  }) => Promise<number>;
  loseHeart: () => Promise<void>;
  refillHearts: (amount?: number) => Promise<void>;
  refreshState: () => Promise<void>;
}

const DEFAULT_PREFS: UserPreferences = {
  voiceEnabled: true,
  sfxEnabled: true,
  hapticsEnabled: true,
  coachMode: 'voice_and_text',
  voiceSpeed: 1.0,
  simplifiedEnglish: false,
};

const DEFAULT_STATS: HudStats = {
  xpTotal: 0,
  streakDays: 0,
  gems: 50,
  hearts: 5,
  eloRating: 800,
  activeCourseId: 'hyper_math',
  pendingSyncCount: 0,
  completedLessonIds: [],
  mistakeCount: 0,
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [stats, setStats] = useState<HudStats>(DEFAULT_STATS);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFS);

  const refreshState = useCallback(async () => {
    const db = await getDatabase();
    const profile = await db.getFirstAsync<{
      xp_total: number;
      gems: number;
      hearts: number;
      elo_rating: number;
      active_course_id: string;
    }>(`SELECT xp_total, gems, hearts, elo_rating, active_course_id FROM user_profile LIMIT 1`);

    const prefs = await db.getFirstAsync<{
      voice_enabled: number;
      sfx_enabled: number;
      haptics_enabled: number;
      coach_mode: CoachMode;
      voice_speed: VoiceSpeed;
      simplified_english: number;
    }>(`SELECT * FROM user_preferences WHERE id = 1`);

    const masteryRows = await db.getAllAsync<{ lesson_id: string }>(
      `SELECT lesson_id FROM lesson_mastery WHERE completions > 0`
    );
    const mistakeRow = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count
       FROM mistake_bank
       WHERE resolved = 0 AND source_type = 'lesson'`
    );
    const activityRows = await db.getAllAsync<{ local_date: string }>(
      `SELECT local_date FROM daily_activity WHERE xp_earned > 0 ORDER BY local_date DESC`
    );
    const pendingSyncCount = await getPendingOutboxCount();

    const dateSet = new Set(activityRows.map((r) => r.local_date));
    let streakDays = 0;
    const cursor = new Date();
    if (!dateSet.has(localDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (dateSet.has(localDateKey(cursor))) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    if (profile) {
      setStats({
        xpTotal: profile.xp_total,
        streakDays,
        gems: profile.gems,
        hearts: profile.hearts,
        eloRating: profile.elo_rating,
        activeCourseId: profile.active_course_id,
        pendingSyncCount,
        completedLessonIds: masteryRows.map((r) => r.lesson_id),
        mistakeCount: mistakeRow?.count ?? 0,
      });
    }

    if (prefs) {
      setPreferences({
        voiceEnabled: prefs.voice_enabled === 1,
        sfxEnabled: prefs.sfx_enabled === 1,
        hapticsEnabled: prefs.haptics_enabled === 1,
        coachMode: prefs.coach_mode,
        voiceSpeed: prefs.voice_speed,
        simplifiedEnglish: prefs.simplified_english === 1,
      });
    }

    setReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (!cancelled) await refreshState();
    });
    return () => {
      cancelled = true;
    };
  }, [refreshState]);

  const setActiveCourse = useCallback(
    async (courseId: string) => {
      const db = await getDatabase();
      await db.runAsync(`UPDATE user_profile SET active_course_id = ?`, [courseId]);
      await refreshState();
    },
    [refreshState]
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next = { ...preferences, ...patch };
      setPreferences(next);
      const db = await getDatabase();
      await db.runAsync(
        `UPDATE user_preferences SET
          voice_enabled = ?,
          sfx_enabled = ?,
          haptics_enabled = ?,
          coach_mode = ?,
          voice_speed = ?,
          simplified_english = ?
         WHERE id = 1`,
        [
          next.voiceEnabled ? 1 : 0,
          next.sfxEnabled ? 1 : 0,
          next.hapticsEnabled ? 1 : 0,
          next.coachMode,
          next.voiceSpeed,
          next.simplifiedEnglish ? 1 : 0,
        ]
      );
    },
    [preferences]
  );

  const recordLessonCompletion = useCallback(
    async ({
      lessonId,
      courseId,
      baseXp,
      accuracy,
    }: {
      lessonId: string;
      courseId: string;
      baseXp: number;
      accuracy: number;
    }) => {
      const db = await getDatabase();
      const now = new Date().toISOString();
      const today = localDateKey();
      const targetXp = calculateAccuracyXp(baseXp, accuracy);
      let xpEarned = 0;
      let gemsEarned = 0;
      await withDatabaseTransaction(db, async (transaction) => {
        const mastery = await transaction.getFirstAsync<{
          completions: number;
          best_accuracy: number;
        }>(
          `SELECT completions, best_accuracy FROM lesson_mastery WHERE lesson_id = ?`,
          [lessonId]
        );
        const previousBestAccuracy = mastery?.best_accuracy ?? 0;
        const previousBestXp = mastery
          ? calculateAccuracyXp(baseXp, previousBestAccuracy)
          : 0;
        xpEarned = Math.max(0, targetXp - previousBestXp);
        gemsEarned = mastery?.completions ? 0 : 5;

        await transaction.runAsync(
          `UPDATE user_profile SET xp_total = xp_total + ?, gems = gems + ?`,
          [xpEarned, gemsEarned]
        );
        await transaction.runAsync(
          `INSERT INTO lesson_mastery (lesson_id, course_id, completions, best_accuracy, crown_level, last_practiced_at)
           VALUES (?, ?, 1, ?, 1, ?)
           ON CONFLICT(lesson_id) DO UPDATE SET
             completions = completions + 1,
             best_accuracy = MAX(best_accuracy, excluded.best_accuracy),
             crown_level = MIN(5, crown_level + 1),
             last_practiced_at = excluded.last_practiced_at`,
          [lessonId, courseId, accuracy, now]
        );
        await transaction.runAsync(
          `INSERT INTO daily_activity (local_date, xp_earned, lessons_completed)
           VALUES (?, ?, 1)
           ON CONFLICT(local_date) DO UPDATE SET
             xp_earned = xp_earned + excluded.xp_earned,
             lessons_completed = lessons_completed + 1`,
          [today, xpEarned]
        );
      });
      await enqueueSyncEvent('LESSON_COMPLETED', {
        lessonId,
        courseId,
        baseXp,
        accuracy,
        gemsEarned,
        clientTimestamp: now,
      });

      await refreshState();
      const token = await getAccountToken();
      if (token) {
        void syncWithBackend()
          .then(() => refreshState())
          .catch((error: unknown) => {
            console.error('Background progress sync failed:', error);
          });
      }
      return xpEarned;
    },
    [refreshState]
  );

  const loseHeart = useCallback(async () => {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE user_profile SET hearts = MAX(0, hearts - 1), hearts_updated_at = ?`,
      [new Date().toISOString()]
    );
    await refreshState();
  }, [refreshState]);

  const refillHearts = useCallback(
    async (amount = 5) => {
      const db = await getDatabase();
      await db.runAsync(
        `UPDATE user_profile SET hearts = MIN(5, hearts + ?), hearts_updated_at = ?`,
        [amount, new Date().toISOString()]
      );
      await refreshState();
    },
    [refreshState]
  );

  return (
    <AppStateContext.Provider
      value={{
        ready,
        stats,
        preferences,
        setActiveCourse,
        updatePreferences,
        recordLessonCompletion,
        loseHeart,
        refillHearts,
        refreshState,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
