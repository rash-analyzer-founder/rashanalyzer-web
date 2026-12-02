const { randomUUID } = require('node:crypto');

const LEAGUE_TIERS = Object.freeze([
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Emerald',
  'Diamond',
  'Master',
  'Legend',
]);
const MAX_DIVISION_SIZE = 30;
const MOVEMENT_PERCENT = 0.2;
const MIN_MOVEMENT_SIZE = 5;

function getWeekStart(date = new Date()) {
  const monday = new Date(date);
  monday.setUTCHours(0, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

function getWeekEnd(weekStart) {
  const end = new Date(`${weekStart}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 7);
  return end.toISOString();
}

function calculateAccuracyXp(baseXp, accuracy) {
  const boundedBase = Math.max(1, Math.min(50, Math.round(baseXp)));
  const boundedAccuracy = Math.max(0, Math.min(1, accuracy));
  return Math.round(boundedBase * (0.75 + boundedAccuracy * 0.25));
}

function createLeagueService(db, now = () => new Date()) {
  function getOrCreateMembership(userId) {
    const weekStart = getWeekStart(now());
    const current = db
      .prepare('SELECT * FROM league_memberships WHERE user_id = ? AND week_start = ?')
      .get(userId, weekStart);
    if (current) return current;

    const previous = db
      .prepare(
        `SELECT * FROM league_memberships
         WHERE user_id = ? AND week_start < ?
         ORDER BY week_start DESC LIMIT 1`
      )
      .get(userId, weekStart);
    let tierIndex = previous?.tier_index ?? 0;

    if (previous) {
      const previousStandings = db
        .prepare(
          `SELECT user_id FROM league_memberships
           WHERE division_id = ?
           ORDER BY weekly_xp DESC, joined_at ASC, user_id ASC`
        )
        .all(previous.division_id);
      if (previousStandings.length >= MIN_MOVEMENT_SIZE) {
        const rank = previousStandings.findIndex((entry) => entry.user_id === userId) + 1;
        const movementSlots = Math.ceil(previousStandings.length * MOVEMENT_PERCENT);
        if (rank > 0 && rank <= movementSlots) {
          tierIndex = Math.min(LEAGUE_TIERS.length - 1, tierIndex + 1);
        } else if (rank > previousStandings.length - movementSlots) {
          tierIndex = Math.max(0, tierIndex - 1);
        }
      }
    }

    const transaction = db.transaction(() => {
      const division = db
        .prepare(
          `SELECT id FROM league_divisions
           WHERE week_start = ? AND tier_index = ? AND participant_count < ?
           ORDER BY created_at ASC, id ASC LIMIT 1`
        )
        .get(weekStart, tierIndex, MAX_DIVISION_SIZE);
      const divisionId = division?.id ?? randomUUID();
      if (!division) {
        db.prepare(
          `INSERT INTO league_divisions (id, week_start, tier_index, participant_count, created_at)
           VALUES (?, ?, ?, 0, ?)`
        ).run(divisionId, weekStart, tierIndex, now().toISOString());
      }
      const inserted = db
        .prepare(
          `INSERT OR IGNORE INTO league_memberships
           (user_id, week_start, division_id, tier_index, weekly_xp, joined_at)
           VALUES (?, ?, ?, ?, 0, ?)`
        )
        .run(userId, weekStart, divisionId, tierIndex, now().toISOString());
      if (inserted.changes > 0) {
        db.prepare('UPDATE league_divisions SET participant_count = participant_count + 1 WHERE id = ?')
          .run(divisionId);
      }
      return db
        .prepare('SELECT * FROM league_memberships WHERE user_id = ? AND week_start = ?')
        .get(userId, weekStart);
    });
    return transaction();
  }

  function getStandings(divisionId) {
    return db
      .prepare(
        `SELECT u.id, u.username, u.display_name AS displayName, u.xp_total AS xpTotal,
                m.weekly_xp AS weeklyXp, m.tier_index AS tierIndex, m.joined_at AS joinedAt
         FROM league_memberships m
         JOIN users u ON u.id = m.user_id
         WHERE m.division_id = ?
         ORDER BY m.weekly_xp DESC, m.joined_at ASC, u.id ASC`
      )
      .all(divisionId)
      .map((member, index) => ({ ...member, rank: index + 1 }));
  }

  function getCurrentLeague(userId) {
    const membership = getOrCreateMembership(userId);
    const standings = getStandings(membership.division_id);
    const current = standings.find((member) => member.id === userId);
    const movementSlots = standings.length >= MIN_MOVEMENT_SIZE
      ? Math.ceil(standings.length * MOVEMENT_PERCENT)
      : 0;
    return {
      tier: LEAGUE_TIERS[membership.tier_index],
      tierIndex: membership.tier_index,
      weeklyXp: membership.weekly_xp,
      rank: current?.rank ?? null,
      divisionSize: standings.length,
      weekStartsAt: membership.week_start,
      weekEndsAt: getWeekEnd(membership.week_start),
      promotionSlots: movementSlots,
      demotionSlots: movementSlots,
      standings: standings.map(({ id, username, displayName, weeklyXp, rank }) => ({
        id,
        username,
        displayName,
        weeklyXp,
        rank,
      })),
      divisionId: membership.division_id,
    };
  }

  function awardLessonXp(userId, event) {
    const timestamp = now().toISOString();
    const membership = getOrCreateMembership(userId);
    const existing = db
      .prepare('SELECT * FROM lesson_scores WHERE user_id = ? AND lesson_id = ?')
      .get(userId, event.lessonId);
    const baseXp = existing?.base_xp ?? Math.max(1, Math.min(50, Math.round(event.baseXp)));
    const bestAccuracy = Math.max(existing?.best_accuracy ?? 0, event.accuracy);
    const targetXp = calculateAccuracyXp(baseXp, bestAccuracy);
    const awardedXp = Math.max(0, targetXp - (existing?.xp_awarded ?? 0));

    db.prepare(
      `INSERT INTO lesson_scores (user_id, lesson_id, base_xp, best_accuracy, xp_awarded, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, lesson_id) DO UPDATE SET
         best_accuracy = excluded.best_accuracy,
         xp_awarded = excluded.xp_awarded,
         updated_at = excluded.updated_at`
    ).run(userId, event.lessonId, baseXp, bestAccuracy, targetXp, timestamp);

    if (awardedXp > 0) {
      db.prepare('UPDATE users SET xp_total = xp_total + ? WHERE id = ?').run(awardedXp, userId);
      db.prepare(
        `UPDATE league_memberships SET weekly_xp = weekly_xp + ?
         WHERE user_id = ? AND week_start = ?`
      ).run(awardedXp, userId, membership.week_start);
    }

    return { awardedXp, divisionId: membership.division_id };
  }

  function processLessonEvent(userId, event) {
    const existingEvent = db
      .prepare('SELECT xp_awarded FROM processed_events WHERE event_id = ? AND user_id = ?')
      .get(event.event_id, userId);
    if (existingEvent) return { eventId: event.event_id, xpAwarded: existingEvent.xp_awarded };

    const transaction = db.transaction(() => {
      const { awardedXp, divisionId } = awardLessonXp(userId, event);
      db.prepare(
        `INSERT INTO processed_events (event_id, user_id, event_type, xp_awarded, processed_at)
         VALUES (?, ?, 'LESSON_COMPLETED', ?, ?)`
      ).run(event.event_id, userId, awardedXp, now().toISOString());
      return { eventId: event.event_id, xpAwarded: awardedXp, divisionId };
    });
    return transaction();
  }

  return { getOrCreateMembership, getCurrentLeague, getStandings, processLessonEvent };
}

module.exports = {
  LEAGUE_TIERS,
  MAX_DIVISION_SIZE,
  calculateAccuracyXp,
  createLeagueService,
  getWeekEnd,
  getWeekStart,
};
