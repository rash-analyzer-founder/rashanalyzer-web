import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (dbPromise) return dbPromise;
  dbPromise = initializeDatabase().catch((error: unknown) => {
    dbPromise = null;
    throw error;
  });
  return dbPromise;
}

async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('rashanalyzer_learn.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      display_name TEXT NOT NULL,
      lab_tier TEXT NOT NULL DEFAULT 'main',
      xp_total INTEGER NOT NULL DEFAULT 0,
      gems INTEGER NOT NULL DEFAULT 50,
      hearts INTEGER NOT NULL DEFAULT 5,
      hearts_updated_at TEXT NOT NULL,
      active_course_id TEXT NOT NULL DEFAULT 'hyper_math',
      elo_rating INTEGER NOT NULL DEFAULT 800,
      sync_cursor TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS course_progress (
      course_id TEXT PRIMARY KEY,
      current_unit_id TEXT NOT NULL,
      xp_in_course INTEGER NOT NULL DEFAULT 0,
      unlocked_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lesson_mastery (
      lesson_id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      completions INTEGER NOT NULL DEFAULT 0,
      best_accuracy REAL NOT NULL DEFAULT 0,
      crown_level INTEGER NOT NULL DEFAULT 0,
      next_review_at TEXT,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      last_practiced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS lesson_drafts (
      lesson_id TEXT PRIMARY KEY,
      page_index INTEGER NOT NULL,
      vars_json TEXT NOT NULL,
      combo INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS unit_chest_claims (
      unit_id TEXT NOT NULL,
      milestone INTEGER NOT NULL,
      claimed_at TEXT NOT NULL,
      gems_awarded INTEGER NOT NULL DEFAULT 5,
      PRIMARY KEY (unit_id, milestone)
    );

    CREATE TABLE IF NOT EXISTS unit_trophy_claims (
      unit_id TEXT PRIMARY KEY,
      claimed_at TEXT NOT NULL,
      gems_awarded INTEGER NOT NULL DEFAULT 10
    );

    CREATE TABLE IF NOT EXISTS mistake_bank (
      id TEXT PRIMARY KEY,
      source_type TEXT NOT NULL,
      course_id TEXT NOT NULL,
      exercise_json TEXT NOT NULL,
      wrong_count INTEGER NOT NULL DEFAULT 1,
      resolved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_activity (
      local_date TEXT PRIMARY KEY,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      lessons_completed INTEGER NOT NULL DEFAULT 0,
      games_played INTEGER NOT NULL DEFAULT 0,
      freeze_used INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      voice_enabled INTEGER NOT NULL DEFAULT 1,
      sfx_enabled INTEGER NOT NULL DEFAULT 1,
      haptics_enabled INTEGER NOT NULL DEFAULT 1,
      coach_mode TEXT NOT NULL DEFAULT 'voice_and_text',
      voice_speed REAL NOT NULL DEFAULT 1.0,
      simplified_english INTEGER NOT NULL DEFAULT 0,
      theme_mode TEXT NOT NULL DEFAULT 'system'
    );

    CREATE TABLE IF NOT EXISTS chess_games (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL,
      opponent_id TEXT NOT NULL,
      player_color TEXT NOT NULL,
      pgn TEXT NOT NULL,
      result TEXT NOT NULL,
      termination TEXT NOT NULL,
      played_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS game_analyses (
      game_id TEXT PRIMARY KEY,
      engine_depth INTEGER NOT NULL,
      white_accuracy REAL NOT NULL,
      black_accuracy REAL NOT NULL,
      moves_analysis_json TEXT NOT NULL,
      eval_series_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clone_profiles (
      owner_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      is_prebuilt INTEGER NOT NULL DEFAULT 0,
      games_analyzed INTEGER NOT NULL DEFAULT 0,
      opening_trie_json TEXT NOT NULL,
      style_vector_json TEXT NOT NULL,
      preference_weights_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_outbox (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending'
    );
  `);

  await seedDefaults(db);
  dbInstance = db;
  return db;
}

export async function withDatabaseTransaction(
  db: SQLite.SQLiteDatabase,
  task: (transaction: SQLite.SQLiteDatabase) => Promise<void>
): Promise<void> {
  if (Platform.OS === 'web') {
    await db.withTransactionAsync(async () => task(db));
    return;
  }
  await db.withExclusiveTransactionAsync(task);
}

async function seedDefaults(db: SQLite.SQLiteDatabase): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT OR IGNORE INTO user_profile
      (id, username, display_name, lab_tier, xp_total, gems, hearts, hearts_updated_at, active_course_id, elo_rating)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['local_member', 'local_learner', 'Local learner', 'main', 0, 50, 5, now, 'hyper_math', 800]
  );
  await db.runAsync(
    `UPDATE user_profile SET username = 'local_learner', display_name = 'Local learner'
     WHERE id = 'local_member' AND username = 'rashdan' AND display_name = 'Rashdan (Local)'`
  );

  await db.runAsync(
    `INSERT OR IGNORE INTO user_preferences
      (id, voice_enabled, sfx_enabled, haptics_enabled, coach_mode, voice_speed, simplified_english, theme_mode)
     VALUES (1, 1, 1, 1, 'voice_and_text', 1.0, 0, 'system')`
  );
}
