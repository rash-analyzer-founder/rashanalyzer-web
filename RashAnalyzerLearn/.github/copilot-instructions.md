# GitHub Copilot Instructions — RashAnalyzer Learn

Read `docs/00-INDEX.md` and `docs/01`–`06` before implementing new features.

## Project Stack & Versions
- **Expo SDK 57** (`expo-router`, `expo-dev-client`, React 19, React Native 0.86, TypeScript `strict: true`)
- **UI Icons**: `lucide-react-native` + `react-native-svg` for all standard UI icons.
- **Custom Artwork**: Drop Figma exports in `assets/figma/` and render via `src/components/ui/FigmaAsset.tsx`.
- **Offline-First SQLite**: `expo-sqlite` is the local source of truth (`src/db/`). Never require login or Google Sign-In to start using the app—use local profile onboarding (Name + optional info) and optional Google backup linking later.
- **Separate Backend**: Targets `rashanalyzer-backend/` (`v1.2+`) for OTA Lesson Pack sync (`/api/learn/packs/*`), idempotent `sync_outbox`, Google account backup/merge, online Chess, and Football (`v1.7`–`v2.0`).

## Lesson Architecture: Composable Blocks + Shared `vars`
- **Never write bespoke screens or require static images for individual lesson topics.**
- Lessons consist of `LessonPage[]` defined in `src/curriculum/blocks.ts`. Each page holds a shared `vars` dictionary (`Record<string, number | string | boolean>`) and an array of reusable blocks (`coach` with `voice: boolean`, `text`, `equation`, `graph`, `geometry_canvas`, `sliders`, `chess_board`, `code_trace`, `mcq`, `match`, `fill_blank`, `order_builder`, `var_assertion`, `custom`).
- Blocks read `vars` via `{{varName}}` interpolation and mutate `vars` via `setVar(key, value)` inside `BlockPageRenderer.tsx`.

## Three-Tier Typography Rules
1. **Primary (~75–80%): `Lexend Deca`** (`AppText` default) — headings, buttons, tabs, prompts, coach copy, answer tiles.
2. **Sprinkles (~15%): `Inter`** (`accent="inter"` or `variant="meta"`) — dense tabular HUD numbers, timestamps, PGN moves, accuracy %, match clocks.
3. **Special Accents (~5–10%, Special Pages Only)**:
   - `accent="displaySpecial"` (`Space Grotesk` / geometric display) ONLY for trophy banners, Role Exam certificates, Football matchday titles, and intro hero headers.
   - `accent="mono"` (`JetBrains Mono`) ONLY for code blocks, raw formulas, FEN strings, and trace tables.

## UI & Voice Non-Negotiables
1. **Explicit Controls Only**: Never hide mute/settings behind weird gestures (NEVER "tap the chat box to turn off sound"). Always render explicit labeled buttons/switches with `lucide-react-native` icons (`>= 44×44dp`).
2. **Duolingo Tactile 3D Feel**: Use `TactileButton` (2px border, 5px bottom lip, `expo-haptics`).
3. **No Robotic `SpeechSynthesis`**: Route spoken coaching through `src/ai/tts/voiceEngine.ts` (bundled clips + `sherpa-onnx` Piper neural TTS). Respect `voice: false` on silent Coach blocks while still offering an explicit `Volume2` "Read aloud" button.

## Release Roadmap Gates
- `v1.1` Core Block + `vars` App & Local Onboarding
- `v1.2` Separate Backend, OTA Lesson Pack Sync & Optional Google Backup
- `v1.3` Chess Track, Arena & Online Matches
- `v1.4` Offline Stockfish Game Review & Bundled Neural Voice
- `v1.5` Member Clone Bots & Role Admission Exams
- `v1.7` Football Tab (Tournaments, Squads & Live Match Scoreboard)
- `v2.0` Football Live Video Streaming & Full Lab Hub
