# 01 — Product Overview & Phased Roadmap

## 1. Mission & Organization Context

**RashAnalyzer** is a scientific research and education organization founded by Rashdan Ahmed in 2023. Its existing web content (`index.htm` / `My-React-Website`) defines:
- **12 Core Departments**: Computer Science (CSD), Data, Math (*Hyper-Math*), Physics, Chemistry, Biochemistry, Biology & Neuroscience, Linguistics & Grammar, Art, Media, History, and Geography & Geology.
- **Role Admission Exams**: Structured assessments to assign lab roles (**Commander**, **Worker**, **Regular Member**, **Administrator**, **Demonstrator**, **Security Guard**) once core study books are complete.
- **Lab Structure**: Main Lab members and Junior Lab members, many of whom collaborate both remotely and in person—often without reliable internet connectivity.
- **Practical Accessibility Need**: Some members (such as Tafeef and Taslim) find dense English phrasing challenging, so lessons and coaching must stay **clear, visual, concise, and friendly**, with optional simplified/bilingual hint support.

---

## 2. Core Product Pillars

### Pillar A — Duolingo-Style Learning Engine
- **Winding Skill Path**: Courses broken into **Sections → Units → Lesson Nodes → Unit Chests → Unit Review Trophies**.
- **Motivation Loop**:
  - **XP & Combo Streaks**: Bonus XP for consecutive correct answers inside a lesson.
  - **Daily Streaks & Streak Freeze**: Tracked cleanly by local calendar day so offline study always counts.
  - **Hearts / Energy**: Configurable tolerance (e.g., 5 hearts per run, refillable anytime via **Practice / Mistake Review** so learners are never permanently paywalled or stuck offline).
  - **Gems & Unit Chests**: Earned from milestones and daily quests, spendable on Streak Freezes, cosmetic board/avatar themes, or bonus challenges.

### Pillar B — Chess Track, Playable Arena & Game Review
- **Interactive Chess Course**: Teaches piece rules, tactics (forks, pins, skewers, discovered attacks), openings, and endgames using the exact same lesson engine and XP loop.
- **Playable Chess Modes**:
  - **Pass-and-Play (Offline)**: Local two-player board with flip/clock options for in-person lab sessions.
  - **Vs. Lab Bots & Member Clone Bots (Offline)**: Tiered bots plus AI clones built from pre-shipped PGNs or your own played games.
  - **Member Matches (Online / LAN Sync)**: Turn-based or live matches with internal RashAnalyzer Elo.
- **Chess.com-Style Game Review**:
  - Evaluates every move offline with Stockfish, plots an interactive Evaluation Graph, computes **Accuracy %**, assigns move badges (**Book, Best, Excellent, Good, Inaccuracy, Mistake, Blunder, Great, Brilliant, Miss**), explains *why* with natural Coach feedback, and converts your real blunders into Duolingo Practice puzzles.

### Pillar C — Natural Offline Coach & Bundled Neural Voice
- **Bundled Neural TTS**: Shipped right inside the app (`assets/ai/tts/`) using an on-device neural voice model + pre-rendered reaction stingers—natural human-like cadence offline with zero robotic OS `SpeechSynthesis`.
- **Context-Aware Coach Brain**: Speaks short, conversational 1–2 sentence insights tailored to the exact chess motif or math/CS mistake, with explicit UI controls to adjust voice, speed, text-only mode, or mute.

### Pillar D — Role Admission Exams & RashAnalyzer Lab Hub
- **Exam Mode**: Timed, no-hints department exams mapped to RashAnalyzer roles, showing readiness scores per department.
- **Lab Hub**: Project progress cards (Robosa 1B/1A/1C/2B/3, Laslink, Scamba), built-in Scientific Calculator, formula reference sheet, and member/role directory.

---

## 3. Target User Personas

| Persona | Needs & Behavior | How the App Serves Them |
|---|---|---|
| **Main Lab Builder / Lead (e.g., Rashdan)** | Authors *Hyper-Math* & science content, tracks team readiness, plays/analyzes chess | Modular JSON/TS lesson packs, Exam readiness tracking, Clone Bots, detailed Game Review |
| **Developing Lab Member (e.g., Tafeef, Taslim)** | Studies offline, may struggle with dense English jargon | Visual 5-type interactive lessons, natural spoken Coach, simplified-English / native-hint toggle, offline-first SQLite |
| **Junior Lab Member (e.g., Rashmi/Raudza)** | Needs approachable foundations, fun rewards, confidence building | Bite-sized starter units, gentle heart-refill practice, chests, badges, beginner bots |

---

## 4. Four-Phase Roadmap

### Phase 1 — Core Duolingo App & Lesson Engine *(Build First)*
- Expo React Native project setup (`RashAnalyzerLearn/`) with `lucide-react-native` UI system and green-polygon branding.
- SQLite offline database + full Core Loop (XP, Daily Streaks, Hearts, Gems, Chests, Daily Quests).
- Winding skill-tree UI across all **12 departments** (deep starter content for **Hyper-Math**, **Computer Science**, and **Physics**; structured starter skeletons for the remaining 9).
- 4 core question types: **Multiple Choice**, **Tap-to-Match**, **Fill-in-the-Blank / Token Bank**, **Formula / Code Builder**.
- Bundled reaction SFX + Coach Brain foundation + explicit Audio/Settings modal.

### Phase 2 — Offline Sync, Leagues & Chess Core
- Append-only `sync_outbox` + backend sync endpoints (extending `sigma-backend` or standalone sync service).
- Member accounts, Weekly Leagues / Leaderboards, Streak Freezes, Gem Shop, and simplified-hint toggle.
- **Chess Learning Track** (`chess_move` 5th exercise type) + **Chess Arena** (Pass-and-Play + Offline Tiered Bots).
- **Bundled Neural Voice (`assets/ai/tts/`)** via `sherpa-onnx` in Expo Dev Build.

### Phase 3 — Chess Game Review & Member Clone Bots
- Offline **Stockfish** bridge (`stockfishBridge.ts`), `Win%` / `ΔWin%` / `Accuracy %` pipeline, Evaluation Graph, Move Classification badges, and "Retry My Mistakes" puzzle generator.
- **Clone Bot System**: Bundled human-policy neural net + personal style fingerprint + opening trie (pre-shipped lab member clones + auto-updating "My Clone Bot").
- Online/LAN member vs. member Chess matches & RashAnalyzer Elo.

### Phase 4 — Role Admission Exams & RashAnalyzer Lab Hub
- Timed Role Admission Exam engine with per-department mastery gates and role certificates.
- Lab Hub tab: Robosa & Laslink project tracker, Scientific Calculator utility, Lab HQ directory, and optional bridge to `MyFirstMobileApp` / Sigma tasks.
