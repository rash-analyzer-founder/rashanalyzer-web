# 05 — Block + Shared `vars` Curriculum Engine & Execution Checklist

## 1. Why a Block + Shared `vars` Architecture?

RashAnalyzer's curriculum spans **12 departments + Chess** and will grow continuously. Creating custom screens, bespoke React components, or heavy PNG diagrams per lesson does not scale.

Instead:
- Every **Lesson** contains **Pages (`LessonPage[]`)**.
- Every **Page** declares:
  1. `vars`: Initial key-value state for that page (`Record<string, number | string | boolean>`).
  2. `blocks`: An ordered stack of **reusable premade Blocks** that read and update `vars`.
- **Zero static images required** for most math, physics, CS, and chess lessons—graphs, triangles, equations, step traces, and chessboards render procedurally from JSON!

---

## 2. Core Premade Block Catalog (`src/curriculum/blocks.ts`)

| Block `type` | Interactive / Reads `vars` | Mutates `vars` | Description & Key Props |
|---|---|---|---|
| `coach` | Yes (`{{var}}` text) | No | Mascot/Coach card with `mood`, `text`, **`voice: boolean`**, `autoSpeak?: boolean`. Silent when `voice: false`, with an explicit `Volume2` button if user wants to hear it. |
| `text` | Yes (`{{var}}`) | No | Rich explanation/callout (`tone: 'neutral' \| 'tip' \| 'warning'`). |
| `equation` | Yes (`{{var}}`) | No | Clean highlighted formula/math card (`expr`, `caption?`). |
| `graph` | Yes (`fn` uses `vars`) | Optional tap | Procedural SVG 2D coordinate plane plotting functions (`m * x + b`, `a * x^2 + b * x + c`), points, or vectors live as sliders move. |
| `geometry_canvas` | Yes | No | Procedural SVG diagrams (triangles, angles, ray optics, basic circuit loops) driven by `vars`. |
| `sliders` | Yes | **Yes** | Bound sliders, steppers, or boolean toggles (`controls: [{ var, label, min, max, step }]`). |
| `chess_board` | Yes (`fen` or `pgn` + `stepVar`) | **Yes** | Interactive OR step-controlled 8×8 board (`mode: 'demo' \| 'puzzle'`, `stepVar`, `highlights`, `arrows`, `acceptedMovesUci`). |
| `code_trace` | Yes (`stepVar`) | **Yes** | Displays code (`JetBrains Mono`) with active line highlight + live variable table. |
| `mcq` | Yes (`{{var}}`) | Optional | Multiple choice question block. |
| `match` | No | No | Two-column tap-to-match pairs. |
| `fill_blank` | No | No | Sentence segments + tappable word bank. |
| `order_builder` | No | No | Tap/reorder algebraic steps or code lines. |
| `var_assertion` | Yes (validates `vars`) | No | Check button validating live `vars` against a condition (e.g., `"Set slider m so the line passes through (2, 7)"`, expression `m * 2 + b === 7`!). |
| `custom` | Optional | Optional | Escape hatch (`componentKey`, `props`) for rare specialized labs. |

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

### `v1.1` — Core Foundation
- [ ] Local-first onboarding screen (`src/app/onboarding.tsx`: Name + optional tier/course/English toggle).
- [ ] Upgrade Lesson Player to `BlockPageRenderer` + `PageVarsContext` (`coach` with `voice: true/false`, `equation`, `graph`, `sliders`, `var_assertion`, `mcq`, `match`, `fill_blank`, `order_builder`, `chess_board`).
- [ ] Auto-resume mid-lesson via SQLite `lesson_drafts` + Reset Block button.
- [ ] Winding S-curve path connectors + unlockable Unit Chests + Practice Hub wired to `mistake_bank`.
- [ ] Special fonts (`Space Grotesk` + `JetBrains Mono`) added cleanly to `_layout.tsx` & `tokens.ts` alongside `Lexend Deca` & `Inter`.

### `v1.2` — Separate Backend, Auto Lesson Sync & Backup
- [ ] Scaffold `rashanalyzer-backend/` (auth, sync push/pull, lesson pack manifest, leaderboards).
- [ ] Implement `packManager.ts` ("Sync to Get Lessons") downloading changed JSON packs into `lesson_packs`.
- [ ] Add optional **Cloud Account + Google Link** & local `.rashbackup` export/import.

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
