# 05 — Block + Shared `vars` Curriculum Engine & Execution Checklist

## 1. Why a Block + Shared `vars` Architecture?

RashAnalyzer's curriculum spans **12 departments + Chess** and will grow continuously. Creating custom screens, bespoke React components, or heavy PNG diagrams per lesson does not scale. The current renderer is a starter implementation, not the full catalog described by the long-term curriculum vision.

Instead:
- Every **Lesson** contains **Pages (`LessonPage[]`)**.
- Every **Page** declares:
  1. `vars`: Initial key-value state for that page (`Record<string, number | string | boolean>`).
  2. `blocks`: An ordered stack of **reusable premade Blocks** that read and update `vars`.
- **Zero static images required** for supported lesson blocks—equations, the current line graph, code traces, and chessboards can render from lesson data.

---

## 2. Core Premade Block Catalog (`src/curriculum/blocks.ts`)

| Block `type` | Interactive / Reads `vars` | Mutates `vars` | Description & Key Props |
|---|---|---|---|
| `coach` | Yes (`{{var}}` text) | No | Mascot/Coach card with `mood`, `text`, **`voice: boolean`**, `autoSpeak?: boolean`. Silent when `voice: false`, with an explicit `Volume2` button if user wants to hear it. |
| `text` | Yes (`{{var}}`) | No | Rich explanation/callout (`tone: 'neutral' \| 'tip' \| 'warning'`). |
| `equation` | Yes (`{{var}}`) | No | Clean highlighted formula/math card (`expr`, `caption?`). |
| `graph` | Yes (current renderer reads `vars.m` and `vars.b`) | No | Current implementation draws a static SVG line for `y = m * x + b` and an optional static target marker. It does not evaluate arbitrary `fn` expressions or support draggable points yet. |
| `sliders` | Yes | **Yes** | Current controls are plus/minus steppers (`controls: [{ var, label, min, max, step }]`), not draggable sliders or boolean toggles. |
| `chess_board` | Yes (`fens` + optional `stepVar`) | No | Demo mode displays a selected FEN; puzzle mode accepts moves and checks `acceptedMovesUci`. |
| `code_trace` | Yes (`stepVar`) | No | Displays code lines with an optional active-line highlight. |
| `mcq` | Yes (`{{var}}`) | No | Multiple choice question block. |
| `var_assertion` | Yes (validates `vars`) | No | Check button compares configured shared-var values (for example, `m: 2` and `b: 2`). |
| `custom` | No | No | Placeholder block; custom component dispatch is not implemented. |

The renderer currently supports these ten block types: `coach`, `text`, `equation`, `graph`, `sliders`, `chess_board`, `code_trace`, `var_assertion`, `mcq`, and `custom`. `geometry_canvas`, `match`, `fill_blank`, and `order_builder` are curriculum ideas only; they are not current `LessonBlock` types.

### Block Customization Backlog

- Extend graph configuration to support draggable data points bound to shared page `vars`; define bounds, snapping/step behavior, and accessible non-drag controls as part of implementation.
- Keep graph visuals, equations, coach text, and assertions in sync when a point changes.
- Add a general expression/series model only when its input and evaluation rules are specified; the current renderer ignores the graph block's `fn` field and draws the linear slope demo from `m` and `b`.

---

## 3. Concrete Lesson Page Examples (Zero Custom Code or Images!)

### Example A — *Hyper-Math*: Interactive Slope Explorer (Shared `vars` + Silent Coach)
```json
{
  "id": "hm_slope_p1",
  "vars": { "m": 1, "b": 0 },
  "blocks": [
    {
      "id": "b1",
      "type": "coach",
      "mood": "thinking",
      "voice": false,
      "text": "Slide m to tilt the line. Currently every 1 step right moves y by {{m}}."
    },
    { "id": "b2", "type": "equation", "expr": "y = {{m}}x + {{b}}" },
    { "id": "b3", "type": "graph", "fn": "m * x + b", "xRange": [-6, 6], "yRange": [-6, 6], "targetPoint": [2, 6] },
    {
      "id": "b4",
      "type": "sliders",
      "controls": [
        { "var": "m", "label": "Slope (m)", "min": -3, "max": 4, "step": 1 },
        { "var": "b", "label": "Intercept (b)", "min": -4, "max": 4, "step": 1 }
      ]
    },
    {
      "id": "b5",
      "type": "var_assertion",
      "prompt": "Adjust m and b so the line passes through (2, 6) with slope 2.",
      "rule": { "equals": { "m": 2, "b": 2 } },
      "explanation": "When m = 2 and b = 2, y = 2(2) + 2 = 6!"
    }
  ]
}
```

### Example B — *Chess*: Double Bishop Checkmate (1 Page = Interactive Demo + Voice Coach!)
```json
{
  "id": "ch_double_bishop_p1",
  "vars": { "step": 0 },
  "blocks": [
    {
      "id": "c1",
      "type": "coach",
      "mood": "happy",
      "voice": true,
      "text": "Two bishops slice diagonal corridors together to drive the lone king to the corner!"
    },
    {
      "id": "c2",
      "type": "chess_board",
      "mode": "demo",
      "stepVar": "step",
      "fens": [
        "7k/8/5K2/8/3BB3/8/8/8 w - - 0 1",
        "7k/8/5K2/4B3/4B3/8/8/8 b - - 1 1"
      ],
      "arrows": [{ "from": "d4", "to": "e5" }]
    },
    {
      "id": "c3",
      "type": "sliders",
      "controls": [{ "var": "step", "label": "Move Step", "min": 0, "max": 1, "step": 1 }]
    }
  ]
}
```

---

## 4. 12-Department + Chess Syllabus

1. **Math (*Hyper-Math*)** *(Flagship)* — Signs/PEMDAS, Linear Equations & Graphs, Geometry/Trig, Exponents & Calculus.
2. **Computer Science (CSD)** *(Flagship)* — Binary & Logic, Loops & Trace Tables, Functions & Arrays, Algorithms.
3. **Physics** *(Flagship)* — Kinematics, Forces & Energy, Waves & Optics (*Laslink* prep), Circuits (*Robosa* prep).
4. **Chess** *(Flagship)* — Piece Rules, Mates (Back Rank, Double Bishop, Rook+King), Tactics, Openings & Endgames.
5–13. **Data**, **Chemistry**, **Biochemistry**, **Biology & Neuroscience**, **Linguistics & Grammar**, **Art**, **Media**, **History**, **Geography & Geology** — Registered in Pack Manifest and expandable via OTA JSON packs without app updates.

---

## 5. Master Build Checklist (`v1.1` → `v2.0`)

### Current Core Foundation
- [ ] Local-first onboarding screen (`src/app/onboarding.tsx` is not present in the current app); the seeded local learner can use the app without an account.
- [x] Lesson Player renders `LessonPage[]` through `BlockPageRenderer` with per-page shared `vars`; supported block types are listed above.
- [x] Auto-resume mid-lesson via SQLite `lesson_drafts`; the renderer has a page-value Reset control.
- [x] Practice has an authored set of eight harder cross-subject challenges and a local weak-spot retry queue backed by `mistake_bank`; mixed sessions include up to three weak spots.
- [ ] Full authored practice coverage, SM-2 scheduling, and chess-review mistake-to-puzzle generation remain future work. Generated unit review activities reuse existing lesson content and are not a complete authored curriculum.
- [x] Course-section headers, structured unit activity paths, local chest/trophy claims, accuracy-weighted XP, amber answer feedback, and explicit gear/settings controls are implemented.
- [ ] Special fonts (`Space Grotesk` + `JetBrains Mono`) added cleanly to `_layout.tsx` & `tokens.ts` alongside `Lexend Deca` & `Inter`.

### Learn Structure & Reward Follow-up

- [x] Separate course-section headers from units; units remain the lesson/reward groups.
- [x] Show unit activity paths with chest and trophy claim states and explicit completion gating.
- [x] Use an S-shaped Learn path and distinct icons for challenge mix, weak-spot review, practical, lightning-round, and review activities.
- [x] Award modest accuracy-weighted XP; repeat completions only award a best-accuracy improvement.
- [x] Describe pending SQLite outbox events as waiting to sync rather than asserting the device is offline.
- [ ] Distinguish device connectivity from backend availability and pending-event state in a future dedicated status UI.

### `v1.2` — Separate Backend, Auto Lesson Sync & Backup
- [x] Scaffold `rashanalyzer-backend/` with username/password accounts, session auth, idempotent lesson progress ingest, XP and weekly leagues.
- [ ] Implement `packManager.ts` ("Sync to Get Lessons") downloading changed JSON packs into `lesson_packs`.
- [ ] Add optional Google linking/recovery, account merge and local `.rashbackup` export/import. Current password accounts do not yet provide cloud restore.
- [ ] Deploy the backend with HTTPS, persistent backups and server-verifiable completion rules before treating leagues as public/cheat-resistant.

### `v1.3` — Chess Course, Arena & Online Play
- [ ] Upgrade `ChessBoard.tsx` (drag-and-drop, promotion picker, Figma SVG pieces, coordinates).
- [ ] Save finished games in `chess_games`; enable online turn-based/live matches + RashAnalyzer Elo.

### `v1.4` — Stockfish Game Review & Bundled Neural Voice
- [x] Bundled Stockfish.js Lite WASM bridge (Web Worker/WebView), move-by-move review, eval graph, classifications, and adjustable depth.
- [ ] Native C++/JSI engine integration, battery-aware background analysis, and cloud depth-18+ review.
- [ ] "Retry My Mistakes" pipeline (`mistakeToPuzzle.ts` → `mistake_bank`).
- [ ] Bundle `piper-coach.onnx` + `espeak-ng-data/` (`sherpa-onnx`) + `withBundledAiAssets.js`.

### `v1.5` — Clone Bots & Role Admission Exams
- [ ] Bundle `human-policy.onnx` + prebuilt member clones + live `cloneBuilder.ts` sync.
- [ ] Timed Role Admission Exams + Special-Font Certificates.

### `v1.7` — Football Tab (Tournaments & Match Tracker)
- [ ] Port & upgrade tournament/scoreboard data model from `react-nuke-testing-area/`.
- [ ] Sync existing tournaments, create new Round-Robin/Knockout/Multi-Stage events, log live match events.

### `v2.0` — Live Football Streaming & Full Lab Hub
- [ ] Online **Live Match Video Streaming & Watch Room** (HLS/WebRTC + live scoreboard overlay + chat).
- [ ] Full **Lab Hub** (Robosa/Laslink tracker, Scientific Calculator, all 12 department packs).
