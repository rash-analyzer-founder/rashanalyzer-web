# 04 — AI Systems: Bundled Neural Voice, Coach Brain, Game Review & Clone Bots

All AI runtime code lives inside `src/ai/` and loads bundled offline assets from `assets/ai/`.

---

## 1. Bundled Offline Neural Voice (`src/ai/tts/`)

### Target Milestone: `v1.1` (Tier 1 clips) → `v1.4` (Bundled Neural TTS)

1. **Tier 1 — Pre-Rendered Reaction & SFX Clips (`assets/ai/tts/clips/`, ~3–5 MB)**
   - Compressed `.m4a` / `.opus` audio for lesson pops, combo streaks, check, capture, and celebrations.
   - Plays with zero latency via `clipPlayer.ts` (`expo-audio`) in Expo Go, Dev Build, and Web.

2. **Tier 2 — Bundled Neural Voice (`assets/ai/tts/piper-coach.onnx`, ~20–45 MB)**
   - Shipped inside the APK/IPA via `plugins/withBundledAiAssets.js` and executed by `sherpa-onnx` in the Dev Build—**100% offline from first install**, avoiding robotic `SpeechSynthesis`.
   - **Block `voice` Flag Integration**:
     - Every `coach` block carries `voice: boolean` (and optional `autoSpeak?: boolean`).
     - When `voice: false`, the Coach renders its text + avatar silently without hijacking audio (ideal on interactive slider/graph exploration pages!).
     - Even when `voice: false`, an explicit `Volume2` button lets the user play that line on demand.
   - **Disk Cache & Queue Interruption (`voiceEngine.ts`)**:
     - Caches synthesized `.wav` files by `(sha1(text + speed))` in `FileSystem.cacheDirectory/tts/`.
     - Advancing a page, tapping a move, or tapping `Mute` immediately cancels active speech.

---

## 2. Natural Coach Brain (`src/ai/coach/coachBrain.ts`)

- **Short Speakable Lines**: Spoken text stays concise (**8–18 words**) so neural speech sounds natural and crisp.
- **Anti-Repetition Window**: Tracks the last 5 phrasing templates so consecutive feedback never repeats identically.
- **Template `{{var}}` Support**: Coach blocks on interactive pages interpolate live page variables (e.g., `"With slope {{m}}, every 1 step right changes y by {{m}}."`).
- **Motif & Error Tag Mapping**:
  - Chess (`motifDetector.ts`): `fork`, `pin`, `skewer`, `hanging_piece`, `missed_mate`, `brilliant_sac`, `back_rank`.
  - Subjects (`subject-hints.json`): `sign_error`, `order_of_ops`, `off_by_one`, `unit_mismatch`.

---

## 3. Chess.com-Style Game Review (`src/ai/chess/`, `v1.4`)

### Pipeline
1. **Engine Scan (`stockfishBridge.ts`)**: Uses the bundled Stockfish.js 19 Lite single-threaded WASM engine through a Web Worker on web and a hidden WebView worker on Android/iOS. It analyzes each position with `MultiPV = 2` at depth 12 by default (user-adjustable from 8 to 16), streams progress, and cancels work when the review screen closes.
2. **Centipawns → Win Probability (`Win%`)**:
   $$\text{Win\%}(cp) = 50 + 50 \cdot \left(\frac{2}{1 + e^{-0.00368208 \cdot cp}} - 1\right)$$
   *(Mates clamp to `100%` / `0%`. Compute `ΔWin% = max(0, moverWinBefore - moverWinAfter)`.)*
3. **Move Classification (`analysisConfig.ts`)**:
   - **Book**: Matches `assets/ai/chess/eco-openings.json`.
   - **Brilliant (`!!`)**: `ΔWin% ≤ 2.0`, sound material sacrifice, position wasn't already `≥ 88%` winning.
   - **Great (`!`)**: #1 engine move AND beats #2 MultiPV by `≥ 12%` Win% ("only move").
   - **Best (`★`)**: `#1` engine move or `ΔWin% ≤ 0.5`.
   - **Excellent / Good / Inaccuracy (`?!`) / Mistake (`?`) / Blunder (`??`)**: Configurable `ΔWin%` cutoffs in `analysisConfig.ts`.
   - **Miss**: Opponent's prior move lost `≥ 12%` Win% and player missed the punishment (`ΔWin% ≥ 8%`).
4. **Accuracy %**:
   $$\text{MoveAcc} = \text{clamp}\left(103.1668 \cdot e^{-0.04354 \cdot \Delta\text{Win\%}} - 3.1669,\ 0,\ 100\right)$$
5. **Retry My Mistakes (`mistakeToPuzzle.ts`, planned)**:
   - Future work: turn Mistakes, Misses, and Blunders into `chess_move` Block Lessons queued inside `mistake_bank`.

### Review Navigation & Responsive Layout

- On wide web screens, the board/evaluation area sits beside a vertically scrollable move list so both are visible together.
- On phones, the move list follows the board in the page's vertical scroll flow.
- Previous/Next buttons remain visible on every screen size. Web users can also step through moves with the left/right arrow keys; these shortcuts are ignored while editing text fields.

The bundled Stockfish.js engine is GPL-3.0. Its complete license and corresponding source link are included in `assets/ai/chess/`.

---

## 4. Personal "Clone Bot" Neural System (`v1.5`)

1. **Prebuilt Base Human Policy Network (`assets/ai/chess/human-policy.onnx`, ~5–15 MB)**:
   - Bundled Maia-style human move prediction model generating realistic human candidate moves instead of robotic engine lines.
2. **Personal Clone Adapter (`cloneBuilder.ts` → `clone_profiles`, ~10–50 KB per member)**:
   - Built offline from a player's PGNs + Game Reviews:
     - **Opening Repertoire Trie** (moves 1–16 weighted by frequency).
     - **Style Vector** (`aggression`, `tradeAffinity`, `tacticalSharpness`, phase accuracies).
     - **Lightweight Preference Weights** (fast local candidate re-ranker over `human-policy.onnx` outputs).
3. **Prebuilt + Synced**:
   - Pre-bake starter clones from laptop PGNs into `assets/ai/bots/prebuilt-clones/`.
   - Live "My Clone Bot" updates locally after every game and syncs via `sync_outbox` so teammates can challenge your clone offline.
