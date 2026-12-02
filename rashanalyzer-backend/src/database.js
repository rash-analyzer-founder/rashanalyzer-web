const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

function openDatabase(filename = process.env.RASHANALYZER_DB_PATH) {
  const resolvedPath = filename || path.join(__dirname, '..', '.data', 'rashanalyzer.sqlite');
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      xp_total INTEGER NOT NULL DEFAULT 0 CHECK (xp_total >= 0),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS league_divisions (
      id TEXT PRIMARY KEY,
      week_start TEXT NOT NULL,
      tier_index INTEGER NOT NULL,
      participant_count INTEGER NOT NULL DEFAULT 0 CHECK (participant_count BETWEEN 0 AND 30),
      created_at TEXT NOT NULL,
      UNIQUE(week_start, id)
    );
    CREATE INDEX IF NOT EXISTS league_divisions_capacity_idx
      ON league_divisions(week_start, tier_index, participant_count);

    CREATE TABLE IF NOT EXISTS league_memberships (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      week_start TEXT NOT NULL,
      division_id TEXT NOT NULL REFERENCES league_divisions(id),
      tier_index INTEGER NOT NULL,
      weekly_xp INTEGER NOT NULL DEFAULT 0 CHECK (weekly_xp >= 0),
      joined_at TEXT NOT NULL,
      PRIMARY KEY(user_id, week_start)
    );
    CREATE INDEX IF NOT EXISTS league_standings_idx
      ON league_memberships(division_id, weekly_xp DESC, joined_at);

    CREATE TABLE IF NOT EXISTS lesson_scores (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id TEXT NOT NULL,
      base_xp INTEGER NOT NULL,
      best_accuracy REAL NOT NULL,
      xp_awarded INTEGER NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY(user_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS processed_events (
      event_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      xp_awarded INTEGER NOT NULL DEFAULT 0,
      processed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS received_events (
      event_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      received_at TEXT NOT NULL
    );
  `);
  return db;
}

module.exports = { openDatabase };
