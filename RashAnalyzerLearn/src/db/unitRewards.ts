import { getDatabase, withDatabaseTransaction } from './schema';

export interface ClaimedUnitRewards {
  chestClaims: string[];
  trophyClaims: string[];
}

export async function getClaimedUnitRewards(): Promise<ClaimedUnitRewards> {
  const db = await getDatabase();
  const [chests, trophies] = await Promise.all([
    db.getAllAsync<{ unit_id: string; milestone: number }>(
      `SELECT unit_id, milestone FROM unit_chest_claims`
    ),
    db.getAllAsync<{ unit_id: string }>(`SELECT unit_id FROM unit_trophy_claims`),
  ]);
  return {
    chestClaims: chests.map(({ unit_id, milestone }) => `${unit_id}:${milestone}`),
    trophyClaims: trophies.map(({ unit_id }) => unit_id),
  };
}

export async function claimUnitChest(
  unitId: string,
  milestone: number,
  requiredLessonIds: string[]
): Promise<boolean> {
  if (!Number.isInteger(milestone) || milestone < 1 || requiredLessonIds.length === 0) {
    throw new Error('This unit chest has invalid unlock requirements.');
  }
  const db = await getDatabase();
  let claimed = false;
  await withDatabaseTransaction(db, async (transaction) => {
    const placeholders = requiredLessonIds.map(() => '?').join(', ');
    const completed = await transaction.getFirstAsync<{ count: number }>(
      `SELECT COUNT(DISTINCT lesson_id) as count FROM lesson_mastery
       WHERE completions > 0 AND lesson_id IN (${placeholders})`,
      requiredLessonIds
    );
    if ((completed?.count ?? 0) < requiredLessonIds.length) {
      throw new Error('Complete the lessons before this chest to unlock it.');
    }
    const result = await transaction.runAsync(
      `INSERT OR IGNORE INTO unit_chest_claims (unit_id, milestone, claimed_at, gems_awarded)
       VALUES (?, ?, ?, 5)`,
      [unitId, milestone, new Date().toISOString()]
    );
    if (result.changes === 0) return;
    await transaction.runAsync(`UPDATE user_profile SET gems = gems + 5`);
    claimed = true;
  });
  return claimed;
}

export async function claimUnitTrophy(unitId: string, reviewLessonId: string): Promise<boolean> {
  const db = await getDatabase();
  let claimed = false;
  await withDatabaseTransaction(db, async (transaction) => {
    const completed = await transaction.getFirstAsync<{ completions: number }>(
      `SELECT completions FROM lesson_mastery WHERE lesson_id = ?`,
      [reviewLessonId]
    );
    if (!completed || completed.completions < 1) {
      throw new Error('Complete the unit review before collecting its trophy.');
    }
    const result = await transaction.runAsync(
      `INSERT OR IGNORE INTO unit_trophy_claims (unit_id, claimed_at, gems_awarded)
       VALUES (?, ?, 10)`,
      [unitId, new Date().toISOString()]
    );
    if (result.changes === 0) return;
    await transaction.runAsync(`UPDATE user_profile SET gems = gems + 10`);
    claimed = true;
  });
  return claimed;
}
