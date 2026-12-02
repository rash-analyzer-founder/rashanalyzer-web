# 02 — System Architecture, Lesson Sync & Account Recovery

## 1. Runtime & Build Strategy

- **Client**: Expo SDK 57 (`expo-router`, `expo-dev-client`, React 19, React Native 0.86, TypeScript `strict: true`).
- **Backend**: **Separate dedicated backend** (`rashanalyzer-backend/`, detailed in [06-BACKEND-AND-FOOTBALL.md](./06-BACKEND-AND-FOOTBALL.md)) — decoupled from `sigma-backend` so Learn, Lesson Packs, Chess Review/Clones, Google Auth Backup, and Football Live Streaming can scale independently.
- **Prototype vs. Native Phases**:
  - `v1.1`–`v1.3`: Pure JS/TS + SQLite + `chess.js` + SVG blocks run in Expo Go, Dev Build, and Web.
  - `v1.4`–`v2.0`: Expo Dev Build (`eas build`) unlocks native Stockfish JSI, bundled `sherpa-onnx` Piper neural TTS, `human-policy.onnx`, and WebRTC/HLS live match video.
- **Web rendering**: `web.output` is `single` because `expo-sqlite` starts a browser Worker and requires client-side execution. Production static hosts must rewrite app routes to `index.html` so dynamic lesson and game routes can load.

### Implemented Backend Slice

The sibling `rashanalyzer-backend/` is a runnable Node.js/Express/Socket.IO service using SQLite (`better-sqlite3`). Its current implementation provides username/password registration and login, hashed opaque sessions, authenticated profile and current-league endpoints, idempotent lesson-progress ingestion, bounded accuracy-weighted XP, and live league refresh events. The app stores the session in native SecureStore or browser local storage and queues progress in its SQLite outbox until acknowledged. Users may separately choose to remember a username on the device; passwords are never persisted. This is a local/self-hosted prototype, not a deployed service; it does not yet provide account recovery, Google linking, pack distribution, or server-side answer verification.

The client serializes first-time SQLite initialization through a shared promise so simultaneous screen loads do not open the same browser database repeatedly. Transaction helpers use `withTransactionAsync` on web (exclusive transactions are unsupported there) and retain `withExclusiveTransactionAsync` on native.

---

## 2. Project Directory Architecture

```text
RashAnalyzerLearn/
├── .github/copilot-instructions.md   # Shared rules for Copilot & Antigravity
├── app.json / eas.json / metro.config.js
├── plugins/withBundledAiAssets.js    # Bundles assets/ai/ natively (v1.4+)
├── docs/                             # Engineering specs (00–06)
├── assets/
│   ├── brand/                        # Green-polygon RashAnalyzer logo & icons
│   ├── figma/                        # Custom Figma backup/ref exports
│   └── ai/                           # Bundled offline TTS, Stockfish NNUE, human-policy, motifs
└── src/
    ├── app/                          # Expo Router screens & tabs
    │   ├── _layout.tsx               # Font loader (Lexend Deca, Inter, Space Grotesk, JetBrains Mono)
    │   ├── onboarding.tsx            # Local-first Name + optional profile setup (no forced Google)
    │   ├── (tabs)/
    │   │   ├── _layout.tsx           # Learn | Practice | Chess | Football (v1.7) | Leagues | Profile
    │   │   ├── index.tsx             # Learn Path + Pack Sync indicator
    │   │   ├── practice.tsx          # Mixed challenge practice + weak-spot review
    │   │   ├── arena.tsx             # Chess Arena & Game Review
    │   │   ├── football.tsx          # Football Tournaments & Live Watch (v1.7/v2.0)
    │   │   ├── leagues.tsx           # Quests & RashAnalyzer Leaderboard
    │   │   └── profile.tsx           # Profile, Account/Google Backup, Offline Pack Manager, Lab Hub
    │   ├── lesson/[lessonId].tsx     # Block + Shared Vars Lesson Player (with auto-resume draft)
    │   ├── chess/play/[gameId].tsx   # Live Chess Match
    │   ├── chess/review/[gameId].tsx # Responsive Game Review + move navigation
    │   └── settings/audio.tsx        # Explicit Audio, Voice, Speed & Accessibility Sheet
    ├── components/
    │   ├── ui/                       # AppText, TactileButton, FigmaAsset, AudioControlSheet
    │   ├── blocks/                   # Reusable Lesson Blocks + PageVarsProvider
    │   └── chess/                    # Interactive ChessBoard, EvalBar, EvalGraph
    ├── curriculum/
    │   ├── blocks.ts                 # Block union types + Vars interpolation/evaluator
    │   ├── types.ts                  # Course, Unit, Lesson, LessonPage, PackManifest
    │   ├── packManager.ts            # Bundled + SQLite OTA Lesson Pack loader
    │   ├── courses.ts                # Bundled starter packs (12 departments + Chess)
    │   └── practiceChallenges.ts     # Authored cross-subject challenge set
    ├── ai/                           # VoiceEngine, CoachBrain, Stockfish, GameReview, CloneBots
    ├── db/                           # SQLite schema, migrations, syncClient, backupExport
    ├── state/                        # AppStateContext + preferences + active session
    └── theme/                        # Tokens, FontFamilies, ThemeProvider
```

---

## 3. Local SQLite Schema (Offline Source of Truth)

All reads and writes hit `expo-sqlite` (WAL mode) first:

### Identity, Preferences & Sync
- `user_profile`: `id`, `local_uuid`, `cloud_user_id`, `google_sub`, `username`, `display_name`, `lab_tier` (`main` | `junior`), `avatar_color`, `xp_total`, `gems`, `hearts`, `hearts_updated_at`, `active_course_id`, `elo_rating`, `onboarding_done`, `sync_cursor`
- `user_preferences`: `id`, `voice_enabled`, `sfx_enabled`, `haptics_enabled`, `coach_mode`, `voice_speed`, `simplified_english`, `theme_mode`, `font_scale`
- `sync_outbox`: `event_id` (UUID), `event_type`, `payload_json`, `created_at`, `attempts`, `last_error`, `status` (`pending` | `in_flight` | `acked`)
- `unit_chest_claims` and `unit_trophy_claims`: locally recorded, idempotent chest/trophy gem claims
- Account session token: stored outside SQLite (SecureStore on native, browser local storage on web); never included in the SQLite backup/sync outbox
- Remembered username: saved only after explicit user choice (SecureStore on native, browser local storage on web). Passwords are never stored.

### OTA Lesson Packs & Learning Progress
- `lesson_packs`: `pack_id` (e.g. `hyper_math_core`), `course_id`, `version`, `checksum`, `size_bytes`, `payload_json`, `source` (`bundled` | `ota`), `updated_at`
- `course_progress`: `course_id`, `current_unit_id`, `xp_in_course`, `unlocked_at`
- `lesson_mastery`: `lesson_id`, `course_id`, `completions`, `best_accuracy`, `crown_level`, `next_review_at`, `ease_factor`, `last_practiced_at`
- `lesson_drafts`: `lesson_id` (PK), `page_index`, `vars_json`, `combo`, `updated_at` *(auto-resume mid-lesson!)*
- `mistake_bank`: `id`, `source_type` (`lesson` | `chess_review`), `course_id`, `exercise_json`, `wrong_count`, `resolved`, `created_at`
- `daily_activity`: `local_date` (`YYYY-MM-DD`), `xp_earned`, `lessons_completed`, `games_played`, `freeze_used`

### Chess, Game Review, Clones & Football Cache
- `chess_games`, `game_analyses`, `clone_profiles` (see [04-AI-CHESS-AND-VOICE.md](./04-AI-CHESS-AND-VOICE.md))
- `football_tournaments_cache`: `tournament_id`, `payload_json`, `updated_at` *(v1.7 offline viewing + local match drafts)*

---

## 4. "Sync to Get Lessons" (OTA Content Pack Sync)

Instead of shipping huge app updates every time new chapters of *Hyper-Math* or *Chemistry* are written:
1. **Bundled Baseline**: The APK ships starter JSON packs inside `src/curriculum/` so first launch offline has immediate content.
2. **Manifest Check (Silent on App Open / Foreground / Pull-to-Refresh)**:
   - Client calls `GET /api/learn/packs/manifest` → receives `[{ packId, courseId, version, checksum, sizeBytes }]`.
   - Compares against local `lesson_packs` table; **only downloads changed or new packs** (`GET /api/learn/packs/:packId`).
   - Validates JSON schema before committing into SQLite `lesson_packs`. If a download drops mid-way offline, the previous version remains intact!
3. **Storage Efficiency**: A 10-lesson interactive unit using Blocks + `vars` is typically **15–40 KB** of JSON—hundreds of lessons download in under 1 second on slow mobile data.

### Current Sync UI Status

The Learn banner reports the SQLite outbox count and says progress is waiting to sync. It does not claim that the device is offline: pending events may simply be awaiting a successful backend acknowledgement. Device connectivity and backend availability are not independently measured there.

---

## 5. Account Linking & Cloud Recovery Flow (Planned)

The current backend supports username/password account registration, login, session lookup/logout, and profile retrieval. It does not implement Google linking, local-to-cloud account merge, or cloud restore. The following recovery flow remains a product specification, not implemented behavior:

1. **Pure Local Start**: User has `local_uuid` + `onboarding_done = 1` with `cloud_user_id = NULL`, `google_sub = NULL`.
2. **Optional Link Later**:
   - User taps **"Link Google Account for Backup"** (or creates a username/password).
   - Client sends `{ localUuid, idToken, profileSnapshot, pendingEvents }` to `POST /api/auth/link-google`.
   - **Case A (New Cloud User)**: Creates cloud account, links `google_sub`, stores full snapshot.
   - **Case B (Existing Cloud User — Phone Recovery!)**: Merges cloud + local state safely (`MAX(xp)` or deduplicated `event_id` union, union of `lesson_mastery`, union of `daily_activity`, union of `chess_games`), then writes back the unified ledger to SQLite!
3. **Offline `.rashbackup` Fallback**: Users can also export/import a signed JSON snapshot manually in Profile without touching any server.
