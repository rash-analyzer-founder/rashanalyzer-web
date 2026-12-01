# RashAnalyzer Learn — Master Engineering Index

> **Purpose**: Build-ready specification for **RashAnalyzer Learn** so both **Antigravity** and **GitHub Copilot** can implement features consistently without guessing architecture, data models, or UI rules.  
> **App Folder**: `RashAnalyzerLearn/` (sibling to `MyFirstMobileApp/`, `react-nuke-testing-area/`, and future `rashanalyzer-backend/`)  
> **Stack**: Expo SDK 57 (React Native 0.86, React 19, TypeScript `strict: true`, Expo Router, `expo-dev-client`), `expo-sqlite`, `lucide-react-native`, `react-native-svg`, Reanimated + Gesture Handler, `chess.js`, Stockfish, Bundled Neural TTS (`sherpa-onnx` / Piper), Bundled Human Chess Policy ONNX

---

## Core Architectural Breakthroughs

1. **Composable Block + Shared `vars` Lesson Engine (Ultra-Low Cost Curriculum)**
   - Instead of coding custom components or creating heavy images for every topic (e.g., *Double Bishop Checkmate*, *Quadratic Vertex*, *Ohm's Law*), every lesson is a sequence of **Pages (`LessonPage[]`)** composed from ~14 **reusable premade Blocks** (`coach`, `equation`, `graph`, `geometry_canvas`, `sliders`, `chess_board`, `code_trace`, `mcq`, `match`, `fill_blank`, `order_builder`, `var_assertion`, etc.).
   - All blocks on a page share a **reactive `vars` store** (`{ m: 2, b: 1, moveIndex: 0 }`)—so moving a slider updates the equation, redraws the SVG graph, changes the coach text (`voice: true | false`), and validates the user's answer with **zero custom code or PNGs per lesson**.

2. **Auto-Syncing JSON Lesson Packs ("Sync to Get Lessons")**
   - Because blocks are tiny JSON payloads (~1–5 KB per lesson), new courses and lessons roll out via a **separate backend** (`/api/learn/packs/manifest`) and download automatically in the background into SQLite—no app store updates or heavy downloads needed.

3. **Zero-Friction Local Accounts + Optional Google Recovery Link**
   - Anyone can open the app offline, type their **Name + optional Lab info**, and start immediately—**never forced onto Google Sign-In**.
   - Linking a Google account (or backend password) is an **optional cloud backup** so progress, XP, Chess games, and Clone Bots aren't lost if a phone breaks or gets wiped.

4. **Versioned Rollout (`v1.1` → `v2.0`)**
   - Clean progressive delivery from Core Duolingo + Block Engine (`v1.1`) → Sync & Packs (`v1.2`) → Chess Arena (`v1.3`) → Stockfish Game Review & Neural Voice (`v1.4`) → Clone Bots & Role Exams (`v1.5`) → **Football Tournament & Match Tab (`v1.7`)** → **Live Match Video Streaming & Full Lab Hub (`v2.0`)**.

---

## Planning Documents Map

| File | Scope | Reliance Level for Implementation |
|---|---|---|
| [01-PRODUCT-OVERVIEW.md](./01-PRODUCT-OVERVIEW.md) | Vision, personas, `v1.1`–`v2.0` release roadmap, accounts, QoL features | Product scope & release gates |
| [02-ARCHITECTURE-AND-SYNC.md](./02-ARCHITECTURE-AND-SYNC.md) | App tree, SQLite schema, OTA Lesson Pack sync, local-to-Google account merge | Client storage & sync contract |
| [03-UI-DESIGN-SYSTEM-AND-FIGMA.md](./03-UI-DESIGN-SYSTEM-AND-FIGMA.md) | Palette, **Lexend Deca + Inter + Special Fonts**, Lucide icons, explicit UI rules, Figma pipeline | UI components & typography |
| [04-AI-CHESS-AND-VOICE.md](./04-AI-CHESS-AND-VOICE.md) | Bundled Piper neural TTS, Coach Brain (`voice: true/false`), Stockfish Game Review, Clone Bots | AI runtime & chess analytics |
| [05-CURRICULUM-AND-EXECUTION-CHECKLIST.md](./05-CURRICULUM-AND-EXECUTION-CHECKLIST.md) | **Block + `vars` Engine Spec**, 12-department syllabus, JSON schema, milestone checklist | Lesson engine & build tasks |
| [06-BACKEND-AND-FOOTBALL.md](./06-BACKEND-AND-FOOTBALL.md) | **Separate Backend API/DB**, Football Tab (Tournaments, Scoreboard, **Live Streaming** in `v2.0`) | Backend & Football specs |

---

## Non-Negotiable Engineering Rules

1. **100% Usable Offline**: Studying, lesson packs already synced, voice clips, neural TTS, local accounts, chess bots, and game review work with zero network.
2. **Explicit UI Controls Only**: Never hide mute/voice/settings behind weird gestures (like tapping a chat bubble to turn off sound). Every toggle uses an explicit labeled button/switch with a `lucide-react-native` icon and `>= 44×44dp` touch target.
3. **Typography Discipline**: **Mostly `Lexend Deca`**, selective **`Inter`** sprinkles for dense numbers/PGN/metadata, and **stylish display/mono accents** (`Space Grotesk` / `JetBrains Mono`) reserved strictly for special pages (trophies, certificates, matchday headers, code blocks).
4. **Blocks Over Bespoke Screens**: Before building a one-off screen or image for a lesson topic, check if it can be expressed as reusable **Blocks + shared `vars`** in JSON.
