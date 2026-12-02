const assert = require('node:assert/strict');
const { test } = require('node:test');
const { openDatabase } = require('../src/database');
const {
  calculateAccuracyXp,
  createLeagueService,
  getWeekStart,
} = require('../src/leagueService');

function addUser(db, id, joinedAt = '2026-11-30T12:00:00.000Z') {
  db.prepare(
    `INSERT INTO users (id, username, display_name, password_hash, created_at)
     VALUES (?, ?, ?, 'test-hash', ?)`
  ).run(id, `user_${id}`, `User ${id}`, joinedAt);
}

test('accuracy XP is bounded and gives only a modest accuracy bonus', () => {
  assert.equal(calculateAccuracyXp(20, 0), 15);
  assert.equal(calculateAccuracyXp(20, 0.5), 18);
  assert.equal(calculateAccuracyXp(20, 1), 20);
  assert.equal(calculateAccuracyXp(200, 1), 50);
});

test('league weeks begin on Monday in UTC', () => {
  assert.equal(getWeekStart(new Date('2026-12-02T18:00:00.000Z')), '2026-11-30');
  assert.equal(getWeekStart(new Date('2026-12-06T22:00:00.000Z')), '2026-11-30');
});

test('divisions stop at 30 and additional accounts enter another division in the same tier', () => {
  const db = openDatabase(':memory:');
  const service = createLeagueService(db, () => new Date('2026-12-02T12:00:00.000Z'));
  for (let index = 0; index < 31; index += 1) {
    const id = `member-${index}`;
    addUser(db, id);
    service.getOrCreateMembership(id);
  }

  const divisions = db.prepare(
    'SELECT tier_index, participant_count FROM league_divisions ORDER BY participant_count DESC'
  ).all();
  assert.deepEqual(divisions.map(({ tier_index, participant_count }) => [tier_index, participant_count]), [
    [0, 30],
    [0, 1],
  ]);
  db.close();
});

test('weekly promotion and demotion use the previous division standings', () => {
  const db = openDatabase(':memory:');
  let date = new Date('2026-12-02T12:00:00.000Z');
  const service = createLeagueService(db, () => date);
  for (let index = 0; index < 10; index += 1) {
    const id = `member-${index}`;
    addUser(db, id);
    service.getOrCreateMembership(id);
  }
  db.prepare(
    `UPDATE league_memberships SET weekly_xp =
       CASE user_id WHEN 'member-0' THEN 100 WHEN 'member-9' THEN 0 ELSE 50 END`
  ).run();
  date = new Date('2026-12-07T12:00:00.000Z');
  assert.equal(service.getOrCreateMembership('member-0').tier_index, 1);

  db.prepare('UPDATE league_divisions SET tier_index = 1').run();
  db.prepare('UPDATE league_memberships SET tier_index = 1').run();
  db.prepare(
    `UPDATE league_memberships SET weekly_xp =
       CASE user_id WHEN 'member-0' THEN 100 WHEN 'member-9' THEN 0 ELSE 50 END
     WHERE week_start = '2026-11-30'`
  ).run();
  date = new Date('2026-12-14T12:00:00.000Z');
  assert.equal(service.getOrCreateMembership('member-9').tier_index, 0);
  db.close();
});

test('lesson events award accuracy XP once and only add XP for improved accuracy', () => {
  const db = openDatabase(':memory:');
  const service = createLeagueService(db, () => new Date('2026-12-02T12:00:00.000Z'));
  addUser(db, 'learner');
  const event = { event_id: 'event-0001', lessonId: 'math-lesson', baseXp: 20, accuracy: 0.5 };

  assert.equal(service.processLessonEvent('learner', event).xpAwarded, 18);
  assert.equal(service.processLessonEvent('learner', event).xpAwarded, 18);
  assert.equal(service.processLessonEvent('learner', {
    ...event,
    event_id: 'event-0002',
    accuracy: 0.75,
  }).xpAwarded, 1);
  assert.equal(
    db.prepare('SELECT xp_total FROM users WHERE id = ?').get('learner').xp_total,
    19
  );
  assert.equal(
    db.prepare('SELECT weekly_xp FROM league_memberships WHERE user_id = ?').get('learner').weekly_xp,
    19
  );
  db.close();
});
