# 05 — Curriculum Schema, 12-Department Map & Execution Checklist

## 1. Polymorphic Lesson & Exercise Schema

Every department—whether *Hyper-Math*, Computer Science, Physics, Linguistics, or Chess—compiles into one unified TypeScript/JSON schema (`src/curriculum/types.ts`):

```ts
export type ExerciseType =
  | 'multiple_choice'
  | 'tap_to_match'
  | 'fill_blank'
  | 'formula_code_builder'
  | 'chess_move';

export interface BaseExercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  simplePrompt?: string;       // Optional simplified-English phrasing
  hint?: string;
  explanation: string;         // Shown + spoken by Coach on Check
  errorTagMap?: Record<string, string>; // Maps specific wrong picks to Coach tags
  difficulty: 1 | 2 | 3;
}
```

### The 5 Exercise Renderers

1. **`multiple_choice`**
   - `options`: `{ id, label, sublabel?, isCode?, isMath? }[]`
   - `correctOptionId`: `string`
2. **`tap_to_match`**
   - `pairs`: `{ id, left, right }[]` (e.g., formula ↔ name, Python operator ↔ output, chess piece ↔ value)
   - Shuffles both columns; tapping matching pairs flashes Polygon Green and disables them.
3. **`fill_blank`**
   - `segments`: Array of static text + `{ blankId }` placeholders
   - `wordBank`: Distractor + correct token chips tapped into blanks in order.
4. **`formula_code_builder`**
   - `tokens`: Ordered solution tokens (`string[]`) + optional distractors
   - Used for rearranging algebraic steps, Python/JS code lines, or physics equations.
5. **`chess_move`**
   - `fen`: Starting board FEN
   - `orientation`: `'white' | 'black'`
   - `acceptedLines`: `string[][]` (UCI/SAN move sequences, supporting multi-move puzzles!)
   - `hintArrow?`: `{ from, to }` shown if user taps the explicit `Lightbulb` Hint button.

---

## 2. Course & 12-Department Curriculum Map

All 12 RashAnalyzer departments (plus Chess) are registered from Day 1 in `src/curriculum/courses.ts`:

### Launch-Ready Flagship Tracks (Phase 1–2)
1. **Math (*Hyper-Math*)**
   - Unit 1: Number Systems, Signs & Order of Operations
   - Unit 2: Fractions, Ratios & Percentages
   - Unit 3: Algebra Foundations & Linear Equations
   - Unit 4: Geometry, Angles & Right-Triangle Trig
   - Unit 5: Exponents, Logarithms & Intro Calculus
2. **Computer Science (CSD)**
   - Unit 1: Binary, Logic Gates & Bits
   - Unit 2: Variables, Loops & Conditionals
   - Unit 3: Functions, Arrays & Debugging
   - Unit 4: Algorithms, Complexity & Data Structures
3. **Physics**
   - Unit 1: SI Units, Vectors & Kinematics
   - Unit 2: Newton's Laws, Forces & Energy
   - Unit 3: Waves, Sound & Optics *(connects to Laslink concepts)*
   - Unit 4: Electricity, Circuits & Magnetism *(connects to Robosa 1B)*
4. **Chess** *(Integrated with Arena & Game Review)*
   - Unit 1: Piece Movement, Captures & Special Rules (Castling, *En Passant*, Promotion)
   - Unit 2: Checkmate Patterns & Mate-in-1
   - Unit 3: Core Tactics (Forks, Pins, Skewers, Discovered Attacks)
   - Unit 4: Opening Principles & Endgame Essentials

### Starter Skeleton Tracks (Expandable via JSON/TS Packs)
5. **Data** — Mean/median/mode, distributions, reading charts, data cleaning.
6. **Chemistry** — Atoms, periodic table, chemical bonds, balancing equations.
7. **Biochemistry** — Biomolecules, enzymes, ATP & metabolism.
8. **Biology & Neuroscience** — Cell organelles, DNA/genetics, neurons & synapses.
9. **Linguistics & Grammar** — Parts of speech, tense agreement, scientific English clarity.
10. **Art** — Color theory, perspective, composition, proportion.
11. **Media** — Storytelling, audio/video basics, visual communication.
12. **History** — Scientific revolutions, computing milestones, world history timelines.
13. **Geography & Geology** — Earth layers, plate tectonics, climate & coordinate mapping.

---

## 3. Step-by-Step Build Checklist

### Milestone 1 — Project Scaffold & Design System
- [ ] Initialize `RashAnalyzerLearn/` with Expo (TypeScript, Expo Router, `expo-dev-client`).
- [ ] Install `lucide-react-native`, `react-native-svg`, `react-native-reanimated`, `react-native-gesture-handler`, `expo-sqlite`, `expo-haptics`, `expo-audio`, `chess.js`.
- [ ] Create `src/theme/tokens.ts` (green-polygon palette, light/dark modes, Chess badge colors).
- [ ] Build core UI kit in `src/components/ui/`: `TactileButton`, `HudPill`, `ProgressBar`, `BottomSheet`, `FigmaAsset` (placeholder-safe wrapper), and explicit `AudioControlSheet` (no hidden gesture muting!).

### Milestone 2 — Offline Database & Core Duolingo Loop
- [ ] Create `src/db/schema.ts` & migrations for SQLite (`user_profile`, `lesson_mastery`, `mistake_bank`, `daily_activity`, `user_preferences`, `sync_outbox`).
- [ ] Implement `src/curriculum/` schema + starter Units 1–2 for *Hyper-Math*, CS, and Physics + skeleton registrations for all 12 departments.
- [ ] Build `(tabs)/index.tsx` winding S-curve path, unit banners, chests, and course switcher.
- [ ] Build `lesson/[lessonId].tsx` + 4 non-chess exercise renderers + XP/Combo/Hearts/Streak celebration flow.
- [ ] Build `(tabs)/practice.tsx` powered by `spacedRepetition.ts` and `mistake_bank`.

### Milestone 3 — Offline Voice Clips, Sync & Leagues
- [ ] Bundle Tier 1 `.opus`/`.m4a` reaction clips + `clipPlayer.ts` + `coachBrain.ts`.
- [ ] Wire `sync_outbox` push/pull in `src/db/syncClient.ts` (and matching `/api/learn/*` routes if extending `sigma-backend`).
- [ ] Build `(tabs)/leagues.tsx` (Daily Quests, RashAnalyzer Member Leaderboard, Streak Freezes, Gem Shop).
- [ ] Add `simplified_english` hint toggle across lessons.

### Milestone 4 — Chess Track, Arena & Game Review
- [ ] Build interactive `ChessBoard` component (`react-native-gesture-handler` + `reanimated` + `chess.js` + Figma piece slot fallback).
- [ ] Add `chess_move` exercise renderer + Chess Units 1–4.
- [ ] Build `(tabs)/arena.tsx` + `chess/play/[gameId].tsx` (Pass-and-Play + Offline Tiered Bots).
- [ ] Integrate `stockfishBridge.ts` + `analysisConfig.ts` + `gameReview.ts` (`Win%`, `ΔWin%`, Accuracy %, Move Badges, SVG Eval Graph, Motif Detector, "Retry My Mistakes" bridge).
- [ ] Add Expo Config Plugin (`plugins/withBundledAiAssets.js`) + `nativeNeuralTts.ts` (`sherpa-onnx` Piper bundled voice) + disk audio cache.

### Milestone 5 — Member Clone Bots & Online Matches
- [ ] Bundle `human-policy.onnx` + `assets/ai/bots/prebuilt-clones/`.
- [ ] Implement `cloneBuilder.ts` (Opening Trie + Style Vector + Preference Weights) & `cloneBotEngine.ts`.
- [ ] Sync tiny Clone Profiles (`~10–50 KB`) via `sync_outbox` so members can play each other's clones offline.
- [ ] Add live/turn-based member matches + internal RashAnalyzer Elo.

### Milestone 6 — Role Admission Exams & RashAnalyzer Lab Hub
- [ ] Build timed, no-hints **Role Admission Exam Mode** mapped to Commander, Worker, Regular Member, Admin, and Demonstrator roles.
- [ ] Build **Lab Hub** inside `(tabs)/profile.tsx` (or dedicated drawer): Robosa & Laslink project tracker, Scientific Calculator tool, HQ member/role directory, and Figma asset swap verification.
