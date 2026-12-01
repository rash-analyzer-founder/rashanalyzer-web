# 04 — AI Systems: Bundled Neural Voice, Coach Brain, Game Review & Clone Bots

All AI systems live behind clean interfaces in `src/ai/` and load their bundled offline data from `assets/ai/`.

---

## 1. Bundled Offline Neural Voice (`src/ai/tts/`)

### Goal
Natural, warm, expressive human-like voice **100% offline from first install**—avoiding robotic system `SpeechSynthesis` (`expo-speech`).

### Two-Tier Bundled Audio Architecture
1. **Tier 1 — Pre-Rendered Neural / Recorded Reaction Clips (`assets/ai/tts/clips/`, ~3–5 MB)**
   - Compressed `.opus` / `.m4a` clips played via `clipPlayer.ts` with near-zero latency:
     - Lesson reactions (*"Nice!"*, *"Five in a row!"*, *"Watch closely!"*, *"Lesson complete!"*)
     - Chess cues (*"Check!"*, *"Checkmate!"*, *"Brilliant move!"*, *"Careful, blunder!"*)
   - Works identically on Dev Build, Expo Go, and Web.

2. **Tier 2 — Bundled On-Device Neural TTS (`assets/ai/tts/piper-coach.onnx`, ~20–45 MB)**
   - Runs **Piper (VITS)** (or quantized **Kokoro-82M** if targeting higher-end devices) via **`sherpa-onnx`** inside the Expo Dev Build.
   - Synthesizes **any dynamic Coach sentence** completely offline (e.g., *"Knight to c7 forks their king and rook!"* or *"Remember to flip the inequality sign when dividing by a negative."*).
   - **Audio Cache (`FileSystem.cacheDirectory/tts/<sha1>.wav`)**: Synthesized lines are cached on disk so revisiting moves in Game Review plays back instantaneously.
   - **Playback Queue & Interruption (`voiceEngine.ts`)**: Tapping "Next Move" or "Mute" immediately cancels in-flight playback/synthesis so audio never piles up behind user taps.

---

## 2. Natural Coach Brain (`src/ai/coach/coachBrain.ts`)

Why coaches feel robotic isn't only the voice—it's repetitive, math-heavy phrasing.

### Design Principles
- **Speakable Length**: Every spoken coaching line is kept to **1–2 short sentences (8–18 words)**; deeper variations or full engine lines live visually in the expandable detail card.
- **Anti-Repetition Window**: `coachBrain` tracks the last 5 phrasing templates used in a session so consecutive moves never repeat *"Great move!"* three times in a row.
- **Motif-First Explanations**:
  - **Chess (`motifDetector.ts`)**: Inspects `chess.js` board state + Stockfish PV to identify concrete reasons:
    - *Hanging piece* (`"Your bishop on e5 is undefended—moving it saves material."`)
    - *Fork / Pin / Skewer* (`"Playing Nd5 attacks both the queen and the c7 square."`)
    - *Missed mate* (`"Look closer—you had checkmate in two starting with Qh7+."`)
    - *King safety / Castling* (`"Getting your king castled early keeps you safe from center attacks."`)
  - **Hyper-Math / CS / Physics (`subject-hints.json`)**: Maps specific wrong answer IDs or error tags (e.g., `sign_error`, `off_by_one`, `unit_mismatch`) to targeted, encouraging spoken explanations.

---

## 3. Chess.com-Style Game Review (`src/ai/chess/gameReview.ts`)

### Step-by-Step Analysis Pipeline

#### Step 1: Engine Scan (`stockfishBridge.ts`)
- Walks through all plies in the PGN using `chess.js`.
- Runs local **Stockfish** (native JSI in Dev Build; WASM WebView fallback on Web) with **`MultiPV = 2` (or `3`)** at configurable offline depth (default: **depth 12**, ~1.5–4s per full game; deeper pass optional when online).
- Captures per ply: `evalBefore` (centipawns or mate-in-N), `evalAfter`, `bestMoveUci`, `secondBestMoveEval`, and PV line.

#### Step 2: Centipawn → Win Probability (`Win%`)
Because raw centipawns distort advantage at extreme scores, convert `cp` (from White's perspective) into `Win% ∈ [0, 100]` using the open-source logistic model (Lichess standard):

$$\text{Win\%}(cp) = 50 + 50 \cdot \left(\frac{2}{1 + e^{-0.00368208 \cdot cp}} - 1\right)$$

- Forced mates (`#M`) map to `100%` (winning) or `0%` (losing).
- Flip to the **mover's perspective** (`moverWinBefore`, `moverWinAfter`), and compute:
  $$\Delta\text{Win\%} = \max(0,\ \text{moverWinBefore} - \text{moverWinAfter})$$

#### Step 3: Move Classification (`analysisConfig.ts`)
All thresholds sit in one central config file (`src/ai/chess/analysisConfig.ts`) so you can plug in your exact researched thresholds cleanly:

| Classification | Detection Rule (Starter Defaults — Tunable in `analysisConfig.ts`) |
|---|---|
| **Book** | Resulting FEN/move sequence exists in `assets/ai/chess/eco-openings.json` |
| **Brilliant (`!!`)** | Best/near-best (`ΔWin% ≤ 2.0`), involves a **sound material sacrifice** (piece left en prise or down material for ≥ 2 plies without losing advantage), and position wasn't already completely trivial (`moverWinBefore < 88%`) |
| **Great (`!`)** | Best move (`ΔWin% ≤ 1.5`) **and** significantly better than #2 MultiPV choice (`winBest - winSecondBest ≥ 12%`) — an "only move" that saves or wins the game |
| **Best (`★`)** | Played move equals #1 engine move (or `ΔWin% ≤ 0.5`) |
| **Excellent** | `0.5 < ΔWin% ≤ 2.5` |
| **Good** | `2.5 < ΔWin% ≤ 5.5` |
| **Inaccuracy (`?!`)** | `5.5 < ΔWin% ≤ 10.5` |
| **Mistake (`?`)** | `10.5 < ΔWin% ≤ 20.0` |
| **Miss** | Opponent's previous move was a Mistake/Blunder (`prevΔWin% ≥ 12%`) and player failed to find the winning punishment (`ΔWin% ≥ 8%`) |
| **Blunder (`??`)** | `ΔWin% > 20.0` (or throws away forced mate / flips clearly winning game to losing) |

#### Step 4: Accuracy % Calculation
- Convert each move's `ΔWin%` into a per-move accuracy `∈ [0, 100]` using an open-source exponential decay curve:
  $$\text{MoveAcc} = 103.1668 \cdot e^{-0.04354 \cdot \Delta\text{Win\%}} - 3.1669$$
  *(clamped to `[0, 100]`)*
- Aggregate per side using a blend of **volatility-weighted mean + harmonic mean** so single blunders impact accuracy realistically without dragging whole games to zero.

#### Step 5: "Retry My Mistakes" Loop (`mistakeToPuzzle.ts`)
- Every **Mistake**, **Miss**, and **Blunder** automatically generates a `chess_move` puzzle entry in `mistake_bank` (storing pre-mistake `FEN`, user's wrong move, engine `bestMove`, and `motif`).
- Solving it in **Practice** awards XP and marks that mistake resolved!

---

## 4. Personal "Clone Bot" Neural System (`cloneBuilder.ts` + `cloneBotEngine.ts`)

### Why Hybrid Base Net + Personal Adapter Works Offline
Training a raw deep neural network from zero on 20–200 games on a phone produces illegal or random moves. Instead, we pair a **bundled pretrained human-move policy network** with a **fast, lightweight personal style adapter**:

1. **Bundled Base Human Policy Net (`assets/ai/chess/human-policy.onnx`, ~5–15 MB)**
   - Prebuilt Maia-style human chess policy ONNX model that outputs realistic human move probabilities for any board position.
2. **Personal Clone Profile (`clone_profiles` table & `assets/ai/bots/prebuilt-clones/`)**
   - Built in < 100ms offline by scanning a player's saved PGNs + Game Reviews:
     - **Opening Repertoire Trie**: Exact move counts & win rates from move 1–12 (weighted by recency).
     - **Style Vector** (normalized `0–1` scores):
       - `aggression` (checks, sacrifices, king-side pawn pushes)
       - `tradeAffinity` (queen/minor-piece exchanges vs. tension)
       - `tacticalSharpness` (preference for tactical vs. quiet positions)
       - `phaseAccuracy` (`opening`, `middlegame`, `endgame` average `ΔWin%`)
     - **Lightweight Preference Weights**: Feature-based move re-ranker trained via quick local logistic/SGD updates over `(candidate_move_features, user_actually_played)` pairs from the user's games.
3. **Runtime Move Selection (`cloneBotEngine.ts`)**
   - **In Book**: Samples from the player's **Opening Repertoire Trie** (with slight variety so it doesn't play identically every game).
   - **Out of Book**:
     1. Gets top `K` human candidate moves from `human-policy.onnx` (+ Stockfish sanity bounds matched to the player's `phaseAccuracy`).
     2. Re-ranks candidates using the player's **Style Vector + Preference Weights**.
     3. Injects realistic human inaccuracy probability matching their actual `ΔWin%` curve at that game phase.
4. **Prebuilt + Synced Clones**:
   - **Prebuilt**: Ship starter RashAnalyzer member clone JSONs in `assets/ai/bots/prebuilt-clones/` generated from your laptop PGNs before building the APK.
   - **Live + Shareable**: Your personal "My Clone Bot" updates automatically after every game you play, and its tiny `~10–50 KB` JSON syncs via `sync_outbox` so teammates can challenge your clone offline!

---

## 5. Offline Adaptive Learning (`src/ai/adaptive/spacedRepetition.ts`)

- Tracks per-lesson mastery (`ease_factor`, `completions`, `best_accuracy`, `next_review_at`) and per-concept mistakes (`mistake_bank`).
- Schedules decayed skills and unresolved Game Review blunders into the **Practice** tab automatically—100% offline.
