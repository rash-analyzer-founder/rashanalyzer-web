# 02 — System Architecture, AI Directory & Offline-First Sync

## 1. Runtime & Build Strategy

Because the app includes **on-device Stockfish**, **bundled neural TTS (`sherpa-onnx` / ONNX Runtime)**, and **bundled human-chess-policy ONNX weights**, it targets an **Expo Dev Build (`expo-dev-client`)**:
- **Rapid UI Iteration**: Core React Native screens, `chess.js` rules, SQLite, and bundled `.opus` reaction clips run cleanly during UI prototyping.
- **Full Native Capabilities (Dev Build / Release APK)**: Enables native C++ JSI Stockfish, native ONNX neural TTS, and hardware-accelerated animations via EAS Build or local `npx expo prebuild`.

### Core Packages
- **Framework**: `expo`, `expo-router`, `react-native`, `typescript`
- **Icons & Graphics**: `lucide-react-native`, `react-native-svg`
- **Animation & Gestures**: `react-native-reanimated`, `react-native-gesture-handler`
- **Persistence & Filesystem**: `expo-sqlite`, `expo-file-system`, `expo-secure-store`
- **Audio & Haptics**: `expo-audio` (or `expo-av`), `expo-haptics`
- **Chess Rules**: `chess.js`
- **Sync / Realtime**: `fetch` batch sync + optional `socket.io-client` (matching `sigma-backend`)
- **Native AI Bridges (Dev Build)**: `sherpa-onnx` / `onnxruntime-react-native`, native Stockfish module (with `react-native-webview` WASM fallback for Web/Expo Go)

---

## 2. Project Directory Architecture

```text
RashAnalyzerLearn/
├── app.json
├── metro.config.js                   # Configured for custom assets if needed
├── plugins/
│   └── withBundledAiAssets.js        # Expo config plugin copying assets/ai/ models into native bundle
├── docs/                             # Planning & architecture markdown files
├── assets/
│   ├── brand/                        # Green-polygon RashAnalyzer logo, app icon, splash
│   ├── figma/                        # Exported Figma artwork (illustrations, badges, chests, pieces)
│   └── ai/                           # Bundled offline AI models & static knowledge packs
│       ├── tts/
│       │   ├── piper-coach.onnx      # Bundled neural voice weights (~20-45 MB)
│       │   ├── piper-coach.onnx.json # Phoneme/config metadata
│       │   ├── espeak-ng-data/       # Phonemizer dictionary data
│       │   └── clips/                # Pre-rendered .opus/.m4a reaction & SFX stingers (~3 MB)
│       ├── chess/
│       │   ├── eco-openings.json     # Offline opening book for Book move classification
│       │   ├── human-policy.onnx     # Prebuilt Maia-style human move prediction network
│       │   └── nnue/                 # Stockfish NNUE evaluation file
│       ├── bots/
│       │   ├── lab-presets.json      # Tiered preset lab bots
│       │   └── prebuilt-clones/      # Pre-baked member clone profiles shipped in APK
│       └── coach/
│           ├── chess-motifs.json     # Natural phrasing pools per chess motif
│           └── subject-hints.json    # Spoken & written coaching hints for departments
└── src/
    ├── app/                          # Expo Router routes & tabs
    │   ├── _layout.tsx
    │   ├── (tabs)/
    │   │   ├── index.tsx             # Learn (Winding Path)
    │   │   ├── practice.tsx          # Practice & Mistake Bank
    │   │   ├── arena.tsx             # Chess Arena & Game Review
    │   │   ├── leagues.tsx           # Quests & Leaderboard
    │   │   └── profile.tsx           # Profile, Sync, Lab Hub & Settings
    │   ├── lesson/[lessonId].tsx     # Full-screen distraction-free Lesson Player
    │   ├── chess/play/[gameId].tsx   # Live Chess Match screen
    │   ├── chess/review/[gameId].tsx # Chess.com-style Game Review screen
    │   └── settings/audio.tsx        # Dedicated Voice, SFX, Coach & Haptics settings
    ├── components/
    │   ├── ui/                       # Tactile 3D buttons, HUD pills, cards, modals, sheets
    │   ├── path/                     # S-curve SVG skill tree, unit banners, chests
    │   ├── exercises/                # 5 polymorphic question renderers
    │   └── chess/                    # Interactive board, eval bar, move list, coach card
    ├── ai/                           # Decoupled AI & Neural Engine layer
    │   ├── index.ts                  # RashAI coordinator & lazy background warm-up
    │   ├── tts/
    │   │   ├── voiceEngine.ts
    │   │   ├── nativeNeuralTts.ts
    │   │   └── clipPlayer.ts
    │   ├── chess/
    │   │   ├── stockfishBridge.ts
    │   │   ├── botEngine.ts
    │   │   ├── gameReview.ts
    │   │   ├── analysisConfig.ts
    │   │   ├── motifDetector.ts
    │   │   ├── cloneBuilder.ts
    │   │   └── cloneBotEngine.ts
    │   ├── coach/
    │   │   ├── coachBrain.ts
    │   │   └── mistakeToPuzzle.ts
    │   └── adaptive/
    │       └── spacedRepetition.ts
    ├── curriculum/                   # Versioned offline lesson packs for 12 departments + Chess
    ├── db/                           # SQLite schema, migrations, queries, sync_outbox worker
    ├── state/                        # Reactive client stores (HUD, audio prefs, active session)
    └── theme/                        # Design tokens, colors, typography, spacing
```

---

## 3. Bundling Large AI Models Safely in Expo

Metro bundler should **not** inline 30–60 MB `.onnx` files into JavaScript bundles. Instead:
1. Keep `.onnx`, `espeak-ng-data/`, and `.nnue` weights inside `assets/ai/`.
2. Use a small **Expo Config Plugin (`plugins/withBundledAiAssets.js`)** during prebuild/EAS build to copy `assets/ai/` directly into:
   - **Android**: `android/app/src/main/assets/ai/`
   - **iOS**: Xcode Bundle Resources (`ai/`)
3. On first app boot, a background initializer copies only the files required as raw filesystem paths by C++ (`piper-coach.onnx`, `espeak-ng-data/`) into `FileSystem.documentDirectory/ai/` once (recording a `model_version` flag in SQLite so subsequent boots are instant).
4. **Lazy Initialization**: The home tab renders immediately; `RashAI.warmUp()` loads ONNX/Stockfish asynchronously so startup never stutters.

---

## 4. Local SQLite Schema (Offline Source of Truth)

All gameplay, learning, chess games, and voice/UI preferences read and write locally via `expo-sqlite` (WAL mode enabled):

### Learning & Gamification Tables
- `user_profile`: `id`, `username`, `display_name`, `lab_tier` (`main` | `junior`), `xp_total`, `gems`, `hearts`, `hearts_updated_at`, `active_course_id`, `elo_rating`, `sync_cursor`
- `course_progress`: `course_id`, `current_unit_id`, `xp_in_course`, `unlocked_at`
- `lesson_mastery`: `lesson_id`, `course_id`, `completions`, `best_accuracy`, `crown_level`, `next_review_at`, `ease_factor`, `last_practiced_at`
- `mistake_bank`: `id`, `source_type` (`lesson` | `chess_review`), `course_id`, `exercise_json`, `wrong_count`, `resolved`, `created_at`
- `daily_activity`: `local_date` (`YYYY-MM-DD`), `xp_earned`, `lessons_completed`, `games_played`, `freeze_used`
- `user_preferences`: `voice_enabled`, `sfx_enabled`, `haptics_enabled`, `coach_mode` (`voice_and_text` | `text_only` | `off`), `voice_speed`, `simplified_english`, `theme_mode`

### Chess, Game Review & Clone Bot Tables
- `chess_games`: `id`, `mode` (`bot` | `clone` | `pass_play` | `online`), `opponent_id`, `player_color`, `pgn`, `result`, `termination`, `played_at`, `synced`
- `game_analyses`: `game_id`, `engine_depth`, `white_accuracy`, `black_accuracy`, `moves_analysis_json`, `eval_series_json`, `created_at`
- `clone_profiles`: `owner_id`, `display_name`, `is_prebuilt`, `games_analyzed`, `opening_trie_json`, `style_vector_json`, `preference_weights_json`, `updated_at`

### Offline Sync Queue
- `sync_outbox`: `event_id` (UUID v4), `event_type`, `payload_json`, `created_at`, `attempts`, `last_error`, `status` (`pending` | `in_flight` | `acked`)

---

## 5. Offline-First Sync Protocol (With `sigma-backend` Compatibility)

### Write Path (Zero Network Dependency)
1. User finishes a lesson, solves a chess puzzle, or completes a game.
2. App commits changes atomically inside a single SQLite transaction:
   - Updates `lesson_mastery`, `daily_activity`, `user_profile`, `mistake_bank`, or `chess_games`.
   - Inserts one immutable event row into `sync_outbox` with a unique `event_id`.
3. UI updates instantaneously.

### Sync Path (Automatic on Reconnect + Manual "Sync Now" Button)
1. `POST /api/learn/sync/push` sends up to 50 `pending` events in chronological order.
2. Server deduplicates by `event_id` (idempotent retries never double-award XP or gems), applies state updates, and returns `{ ackedIds, serverSnapshot }`.
3. `GET /api/learn/sync/pull?since=<sync_cursor>` pulls updated RashAnalyzer leaderboard rankings, shared member `clone_profiles` (`~10-50 KB` each), any new curriculum pack versions, and online chess turn updates.

### Conflict Resolution Rules
- **Lesson Completions & XP**: Additive & idempotent by `event_id`—offline XP is never overwritten by older server state.
- **Streaks**: Derived on both client and server from merged `daily_activity` date sets (`YYYY-MM-DD`), preventing timezone or offline-gap bugs.
- **Clone Profiles**: Versioned by `games_analyzed` count + `updated_at` timestamp (latest merged profile wins).
- **Preferences**: Local device settings (`voice_enabled`, `sfx_enabled`, etc.) stay local-first unless user enables profile sync.

### Relationship to `sigma-backend`
We can either add a clean `/api/learn/*` route module directly inside `sigma-backend` (reusing its existing Express + SQLite + Socket.io auth/users infrastructure) or run a lightweight companion service sharing the same user IDs. Keeping the client sync layer behind `src/db/syncClient.ts` makes either option seamless.
