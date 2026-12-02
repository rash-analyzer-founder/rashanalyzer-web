# 01 — Product Overview, Accounts, QoL & Version Roadmap (`v1.1` → `v2.0`)

## 1. Mission & Organization Context

**RashAnalyzer** (founded by Rashdan Ahmed in 2023) spans **12 departments** (Computer Science/CSD, Data, Math/*Hyper-Math*, Physics, Chemistry, Biochemistry, Biology & Neuroscience, Linguistics & Grammar, Art, Media, History, Geography & Geology), hands-on robotics/comms projects (**Robosa**, **Laslink**, **Scamba**), **Role Admission Exams**, **Chess**, and **Football Tournaments** (already prototyped in `react-nuke-testing-area/`).

Because RashAnalyzer's curriculum is large and members frequently collaborate offline or face English barriers (e.g., Tafeef and Taslim), the app prioritizes:
- **Interactive Block + `vars` Lessons** instead of heavy static images or custom-coded screens per topic.
- **Automatic OTA Lesson Pack Sync** so new courses/lessons appear smoothly without rebuilding APKs.
- **Offline-First Persistence + Zero-Friction Local Accounts** (with optional Google backup linking).
- **Thoughtful Quality-of-Life (QoL)** polish across every workflow.

## Current Implementation Snapshot

- **Available:** local SQLite progress, resumable lesson drafts, composable lesson blocks, starter Hyper-Math/Chess demos, structured S-shaped unit paths, mixed challenge/weak-spot practice, accuracy-weighted XP, one-time local chest/trophy gem claims, and optional username/password accounts. Users can choose to remember their username; passwords are never stored.
- **Available with the separately started backend:** authenticated progress sync, persistent account profiles, weekly XP leagues with divisions capped at 30 members, and live standings updates.
- **Still planned:** deployed cloud accounts, Google linking/recovery, OTA lesson packs, server-verified completions, full authored curriculum/practice coverage, and online chess/football features. See [06-BACKEND-AND-FOOTBALL.md](./06-BACKEND-AND-FOOTBALL.md) for backend limits.

The current UI is a functional prototype; defer a broad visual redesign until Figma work is provided.

---

## 2. Account & Identity Model (Zero Forced Login)

### Step 1 — Instant Local Profile (Required, 100% Offline)
On first launch, **do NOT show a blocking "Sign in with Google" wall**. Show a friendly 30-second **Lab Onboarding** card:
1. **Your Name / Callsign** *(required, e.g., "Tafeef")*
2. **Optional Info**: Lab Tier (`Main Lab` | `Junior Lab`), Focus Department (*Hyper-Math*, CS, Physics, Chess), Language Comfort (`Standard English` | `Simplified English Hints`), Avatar Color / Icon.
3. Tap **"Start Learning"** → creates a local UUID profile in SQLite (`user_profile`) and drops straight into the **Learn** path.

### Step 2 — Optional Cloud Account & Google Link (Backup & Sync)
Inside **Profile / Lab Hub → Account Backup**, users can optionally:
- **Create / Sign in to a RashAnalyzer Cloud Account** (username + password on the separate backend), **OR**
- **Link a Google Account** (`expo-auth-session` / OAuth ID token verified by our separate backend).
- **What linking does**:
  - Uploads the local SQLite ledger + `sync_outbox` + Clone Bot profile + Chess PGNs to the cloud profile (merging without overwriting offline XP!).
  - Lets you restore your entire profile on a new phone if your current phone breaks or gets wiped.
  - Unlocks online features (Leaderboards, Online Chess, Football Live Stream rooms).

---

## 3. Quality-of-Life (QoL) Standards

| QoL Feature | Concrete Behavior |
|---|---|
| **Mid-Lesson Auto-Resume** | Current `lessonId`, `pageIndex`, and page `vars` save to SQLite `lesson_drafts` so closing the app or losing battery never resets a long lesson. |
| **Reset / Undo on Interactive Blocks** | Any page with `sliders`, `chess_board`, or `order_builder` shows a clear `RotateCcw` **Reset Block** icon button to snap back to initial `vars`. |
| **Offline Storage & Pack Manager** | Profile shows downloaded Lesson Packs, size in KB/MB, last sync timestamp, and a **"Check for New Lessons"** button (`RefreshCw`). |
| **Local `.rashbackup` Export/Import** | Even without Google or backend access, users can export/import a single encrypted/signed JSON backup file over WhatsApp/USB/Nearby Share. |
| **Battery & Thermal Guard** | Stockfish Game Review automatically lowers depth (e.g., depth 12 → 9) or pauses background scan if battery is low or user backgrounds the screen. |
| **Colorblind + Audio Parity** | Correct/wrong states never rely on color alone—always pair with Lucide icons (`CheckCircle2`, `AlertCircle`), explicit labels, and optional haptics. |
| **Quick Explicit Controls** | Dedicated `Volume2`/`VolumeX` and `SlidersHorizontal` buttons in every active screen header—never hidden tap gestures. |
| **Mixed Practice** | A session combines authored challenge questions with a small number of saved weak spots. A separate review session clears weak spots after a correct retry. |
| **Remembered Username** | With the user's choice, save only the username for the next sign-in. Persist the session token separately; never persist the password. |
| **Chess Move Review** | Wide screens show the board beside a vertically scrollable move list; phones keep the list in the page flow. Prev/Next buttons and web left/right keys move through the game. |

---

## 4. Progressive Release Roadmap (`v1.1` → `v2.0`)

### `v1.1` — Core Foundation (Offline Block App)
- Local-first Profile onboarding (Name + optional info, no forced login).
- **Block + Shared `vars` Lesson Engine** (core text, coach with `voice: true/false`, equation, SVG graph, sliders, MCQ, match, fill-blank, order builder, var-assertion).
- Starter bundled JSON packs for **Hyper-Math**, **CS (CSD)**, **Physics**, and **Chess** + syllabus slots for all 12 departments.
- Gamification loop: XP, Daily Streaks, Hearts (refillable offline), Gems, Unit Chests, Daily Quests.
- **Lexend Deca** primary + **Inter** sprinkles + special-page accent fonts, `lucide-react-native` icons, explicit Audio/Coach Settings sheet, and `.m4a`/`.opus` SFX stingers.

### `v1.2` — Separate Backend, Auto Lesson Sync & Accounts
- Launch **separate RashAnalyzer Backend** (`rashanalyzer-backend/`).
- **OTA Lesson Pack Sync**: Auto-fetch new/updated JSON courses & lessons into SQLite on Wi-Fi/data.
- Optional **RashAnalyzer Cloud Account + Google Account Link** (phone-explosion backup + merge).
- Practice Hub with authored challenge mixes and saved weak-spot retries, Weekly Leagues, Streak Freezes, Gem Shop. SM-2 spaced repetition remains planned.

### `v1.3` — Chess Course, Arena & Online Matches
- Full `chess_board` interactive & scripted-demo block (e.g., *Double Bishop Checkmate* lesson built purely with blocks + `vars`!).
- **Chess Arena**: Pass-and-Play (offline 2P), Lab Preset Bots, persistent `chess_games` history.
- Online/LAN turn-based & live member matches via Socket.io + RashAnalyzer Elo rating.

### `v1.4` — Chess.com-Style Game Review & Bundled Neural Voice
- Native **Stockfish** bridge (offline depth 10–12 + optional cloud depth 18 boost).
- Full **Game Review**: `Win%`, `ΔWin%`, Accuracy %, Evaluation Graph, Move Badges (`Book`, `Best`, `Great`, `Brilliant`, `Miss`, `Inaccuracy`, `Mistake`, `Blunder`), and **"Retry My Mistakes"** auto-puzzles.
- Bundled **`sherpa-onnx` Piper Neural Voice** (`assets/ai/tts/`) + anti-repetition **Coach Brain** (`voice: true/false` per Coach block).

### `v1.5` — Member Clone Bots & Role Admission Exams
- Bundled **`human-policy.onnx`** + **Clone Builder**: pre-shipped member clone profiles (`assets/ai/bots/prebuilt-clones/`) + live auto-updating "My Clone Bot" synced across devices (`~10–50 KB`).
- **Role Admission Exam Mode**: Timed, no-hints department exams for Commander, Worker, Regular Member, Admin, and Demonstrator roles + special-font Exam Certificates.

### `v1.7` — Football Tab (Tournaments & Match Tracking)
- Dedicated **Football** tab porting & upgrading the tournament/scoreboard model from `react-nuke-testing-area/`:
  - Plan new **Round-Robin, Knockout, or Multi-Stage Group** tournaments.
  - Browse **already-existing synced tournaments**, squads/positions, fixtures, standings, and penalty shootouts.
  - Live match event logging (goals, own goals, saves, yellow/red cards, corners, free kicks, penalties) with offline buffering + backend broadcast.

### `v2.0` — Live Football Streaming, Lab Hub & Full Ecosystem
- **Live Match Video Streaming & Watch Room (Online)** inside the Football tab: stream real lab matches from a camera phone with live scoreboard overlay, minute clock, and member chat/reactions.
- Full **Lab Hub**: Robosa/Laslink/Scamba project milestones, Scientific Calculator utility, and complete 12-department curriculum coverage.
