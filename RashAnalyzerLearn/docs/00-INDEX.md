# RashAnalyzer Learn — Master Engineering Index

> **Purpose**: Build-ready specification for **RashAnalyzer Learn** so both **Antigravity** and **GitHub Copilot** can implement features consistently without guessing architecture, data models, or UI rules.  
> **App Folder**: `RashAnalyzerLearn/` (sibling to `MyFirstMobileApp/`, `react-nuke-testing-area/`, and future `rashanalyzer-backend/`)  
> **Stack**: Expo SDK 57 (React Native 0.86, React 19, TypeScript `strict: true`, Expo Router, `expo-dev-client`), `expo-sqlite`, `lucide-react-native`, `react-native-svg`, Reanimated + Gesture Handler, `chess.js`, Stockfish, Bundled Neural TTS (`sherpa-onnx` / Piper), Bundled Human Chess Policy ONNX

---

## Core Architectural Breakthroughs

1. **Composable Block + Shared `vars` Lesson Engine (Starter Implementation)**
   - Lessons can use **Pages (`LessonPage[]`)** composed from the block types currently implemented in `src/curriculum/blocks.ts`: `coach`, `text`, `equation`, `graph`, `sliders`, `chess_board`, `code_trace`, `var_assertion`, `mcq`, and `custom`.
   - Blocks on a page read shared reactive `vars`; the current slope example uses stepper controls to update an equation and a line graph. Directly draggable graph points, a general graph-expression evaluator, and additional exercise blocks remain future work.

2. **Offline-First Progress with Optional Account Sync**
   - Lessons and progress remain usable locally. The separate `rashanalyzer-backend/` currently supports registered accounts, idempotent progress ingestion, XP, and weekly league standings. OTA lesson-pack distribution and account recovery are future work.

3. **Local Progress + Optional Backend Account**
   - The app keeps local progress available without sign-in. Users can optionally register or sign in with a username and password to sync lesson XP and participate in leagues. Google recovery and full-device backup are not implemented.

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

1. **Offline-First Direction**: Local lesson progress and the sync outbox are stored in SQLite. Cloud sync requires a configured and reachable backend. The Learn banner reports pending events, not device connectivity. See [02-ARCHITECTURE-AND-SYNC.md](./02-ARCHITECTURE-AND-SYNC.md).
2. **Explicit UI Controls Only**: Never hide mute/voice/settings behind weird gestures (like tapping a chat bubble to turn off sound). Every toggle uses an explicit labeled button/switch with a `lucide-react-native` icon and `>= 44×44dp` touch target.
3. **Typography Discipline**: **Mostly `Lexend Deca`**, selective **`Inter`** sprinkles for dense numbers/PGN/metadata, and **stylish display/mono accents** (`Space Grotesk` / `JetBrains Mono`) reserved strictly for special pages (trophies, certificates, matchday headers, code blocks).
4. **Blocks Over Bespoke Screens**: Before building a one-off screen or image for a lesson topic, check if it can be expressed as reusable **Blocks + shared `vars`** in JSON.

## Current Prototype Notes

- The Learn path separates course-section headers from structured unit activities and winds through a repeating S-shaped layout. Activity icons distinguish lessons, challenges, weak-spot review, practicals, lightning rounds, and reviews; chest/trophy gem claims are locally persisted and idempotent.
- Practice combines eight authored harder questions across Hyper-Math, Computer Science, Physics, and Chess with up to three saved weak spots per mixed session. A separate review clears saved weak spots after a correct retry; full spaced-repetition scheduling and broad curriculum coverage remain future work.
- Profiles can remember a username when requested. The session remains persisted, but passwords are never saved. League standings refresh when the tab is revisited.
- Chess review places the board and move list side-by-side on wide screens, keeps the move list in the phone's vertical page flow, and supports visible Prev/Next controls plus left/right keyboard navigation on web.
- Lesson XP is accuracy-weighted locally; authenticated progress sync updates backend XP and league standings. Server awards are bounded and replay improvements only add the difference. Completion verification remains client-reported, so this is not cheat-resistant.
- Backend accounts and leagues are self-hosted development features, not a deployed public service. See [06-BACKEND-AND-FOOTBALL.md](./06-BACKEND-AND-FOOTBALL.md).
- Directly draggable graph points, OTA lesson packs, Google backup, broader authored practice content and the final visual redesign remain future work. Defer the redesign until Figma is supplied; see [03-UI-DESIGN-SYSTEM-AND-FIGMA.md](./03-UI-DESIGN-SYSTEM-AND-FIGMA.md).
