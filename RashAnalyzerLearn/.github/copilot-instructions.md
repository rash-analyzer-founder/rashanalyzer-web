# GitHub Copilot Instructions — RashAnalyzer Learn

Read `docs/00-INDEX.md` and the numbered planning docs in `docs/` before generating new modules.

## Project Stack & Versions
- **Expo SDK 57** (`expo-router`, `expo-dev-client`, React 19, React Native 0.86, TypeScript `strict: true`)
- **UI Icons**: `lucide-react-native` + `react-native-svg` for all standard UI icons.
- **Custom Artwork**: Drop Figma SVG/PNG exports in `assets/figma/` and render them via `src/components/ui/FigmaAsset.tsx` (`ASSET_REGISTRY`) so missing exports gracefully show a clean placeholder.
- **Offline Persistence**: `expo-sqlite` is the local source of truth (`src/db/`). All completions/games write locally first and enqueue immutable events into `sync_outbox`.
- **Chess Logic**: `chess.js` for rules/FEN/PGN validation.
- **AI / Neural / Voice**: Decoupled inside `src/ai/` with bundled model weights/data in `assets/ai/`.

## Typography Rules (Strict)
- **Primary Font (`Lexend Deca`)**: Use `LexendDeca_400Regular`, `LexendDeca_500Medium`, `LexendDeca_600SemiBold`, `LexendDeca_700Bold`, `LexendDeca_800ExtraBold` (via `AppText` default) for headings, buttons, navigation, question prompts, answer tiles, and coach messages.
- **Secondary Font (`Inter`)**: Use `Inter_*` sparingly (`accent="inter"` on `AppText` or `FontFamilies.inter*`) ONLY for dense metadata, timestamps, PGN move notation, accuracy percentages/tables, and small numeric counters.

## UI & UX Non-Negotiables
1. **Explicit, Unambiguous Controls**: Never hide settings or actions behind weird gestures (e.g., NEVER "tap the chat box to turn off sound"). Always render explicit, labeled buttons/switches with `lucide-react-native` icons (`Volume2`/`VolumeX`, `Mic`/`MicOff`, `SlidersHorizontal`, etc.) and >= 44×44dp hit targets.
2. **Duolingo Tactile 3D Feel**: Use `TactileButton` (2px border + 5px bottom lip compressing on press + `expo-haptics`) for primary CTAs and interactive tiles.
3. **Offline-First Always**: Never block lessons, practice, chess review, voice playback, or clone bots behind network checks.
4. **No Robotic `SpeechSynthesis`**: Never add `expo-speech` / Web `SpeechSynthesis` as the primary voice. Route spoken coaching through `src/ai/tts/voiceEngine.ts` (pre-rendered clips + bundled `sherpa-onnx` neural TTS).

## Path Aliases
- `@/*` -> `./src/*`
- `@/assets/*` -> `./assets/*`
