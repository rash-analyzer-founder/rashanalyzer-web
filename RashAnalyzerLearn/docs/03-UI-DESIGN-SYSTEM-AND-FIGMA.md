# 03 — UI Design System, Lucide Icons & Figma Asset Pipeline

## 1. Visual Identity: Green-Polygon RashAnalyzer × Duolingo Tactile UI

The app blends **Duolingo's tactile, friendly, 3D-pressable interface** with RashAnalyzer's **new green-polygon emblem** and scientific lab personality.

### Color Tokens (`src/theme/tokens.ts`)
| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `brandPrimary` | `#22C55E` | `#22C55E` | Primary CTA, active path nodes, green polygon accent |
| `brandPrimaryShadow` | `#15803D` | `#166534` | 4px 3D bottom lip on primary buttons & path nodes |
| `brandSecondary` | `#0EA5E9` | `#38BDF8` | CS / Tech accent, info badges, secondary buttons |
| `brandSecondaryShadow` | `#0369A1` | `#0284C7` | 3D bottom lip for secondary controls |
| `xpGold` | `#F59E0B` | `#FBBF24` | XP badges, chests, mastery crowns, Legendary nodes |
| `streakAmber` | `#F97316` | `#FB923C` | Daily streak flame |
| `heartCoral` | `#EF4444` | `#F87171` | Hearts, wrong answer feedback, Blunder badge |
| `gemCyan` | `#06B6D4` | `#22D3EE` | Gems currency & shop |
| `bgCanvas` | `#FFFFFF` | `#0F172A` | Main screen background |
| `bgSurface` | `#F8FAFC` | `#1E293B` | Cards, option tiles, bottom sheets |
| `borderSubtle` | `#E2E8F0` | `#334155` | Card & tile borders (2px default, 4px bottom shadow) |
| `textPrimary` | `#0F172A` | `#F8FAFC` | Headings, question prompts |
| `textMuted` | `#64748B` | `#94A3B8` | Subtitles, hints, secondary metadata |

### Chess Classification Badge Palette
- **Brilliant (`!!`)**: `#06B6D4` (Teal/Cyan)
- **Great (`!`)**: `#3B82F6` (Blue)
- **Best (`★`)**: `#22C55E` (Polygon Green)
- **Excellent**: `#4ADE80` (Light Green)
- **Good**: `#84CC16` (Lime)
- **Book**: `#A16207` (Warm Amber/Brown)
- **Inaccuracy (`?!`)**: `#EAB308` (Yellow)
- **Mistake (`?`)**: `#F97316` (Orange)
- **Miss**: `#FB7185` (Rose)
- **Blunder (`??`)**: `#EF4444` (Red)

### Typography System (`Lexend Deca` + `Inter` Sprinkles)
- **Primary Typeface — `Lexend Deca`** (`@expo-google-fonts/lexend-deca`):
  - Used for all headings, navigation titles, buttons, question prompts, answer tiles, unit banners, and Coach messages (`Regular`, `Medium`, `SemiBold`, `Bold`, `ExtraBold`).
- **Secondary Typeface — `Inter`** (`@expo-google-fonts/inter`):
  - Sprinkled selectively for high-density metadata, timestamps, PGN chess move notation, accuracy percentage tables, and compact tabular HUD badges (`tabular-nums`).

---

## 2. Explicit, Unambiguous UI Rules (No Hidden Controls)

> **Core Rule**: Never hide controls behind mysterious gestures (e.g., *"tap the chat box to turn off sound"* or *"long-press the mascot to change speed"*). Every setting and action must be an **explicit, clearly labeled UI control with a Lucide icon**.

### Dedicated Audio & Coach Control Surface
Every screen that speaks or plays sound exposes clean, obvious controls:
1. **Top Header Quick Controls (Lesson Player, Chess Play, Game Review)**:
   - Explicit **`Volume2` / `VolumeX` icon button** (min `44×44dp` hit target) labeled or tooltip-badged for Sound/Voice mute.
   - Explicit **`SlidersHorizontal` icon button** opening the **Audio & Coach Control Sheet** right in place without leaving the lesson or game!
2. **Audio & Coach Control Sheet (`src/app/settings/audio.tsx` + reusable modal)**:
   - **Coach Voice Toggle** (`Switch` + `Mic` / `MicOff` icon): On / Off.
   - **Sound Effects Toggle** (`Switch` + `Music` / `VolumeX` icon): Chimes, button pops, chess captures.
   - **Haptic Feedback Toggle** (`Switch` + `Vibrate` icon): Tactile vibrations on tap/error/check.
   - **Coach Mode Selector** (Segmented control): `Voice + Text` | `Text Only` | `Off`.
   - **Voice Speed Slider / Pills**: `0.85×` (Clear/Slow) | `1.0×` (Normal) | `1.15×` (Fast).
   - **Simple English Hints Toggle**: Shows extra plain-language definitions on technical terms.
   - **Replay Last Line Button** (`RotateCcw` + `Volume2`): Lets the learner re-hear the coach clearly.

### Tactile 3D Button & Tile Standard
- Every interactive button and answer tile uses a `TactileButton` component:
  - `borderWidth: 2`, `borderBottomWidth: 5` (compresses to `borderBottomWidth: 2` + `translateY(3)` on press using Reanimated).
  - Minimum touch target `48×48dp` everywhere.
  - Clear disabled state (desaturated background + muted text, never ambiguous).

---

## 3. Standard Iconography (`lucide-react-native`)

All standard UI icons use **`lucide-react-native`** (rendering crisp vectors via `react-native-svg`) for total visual consistency across tabs, HUD bars, modals, and buttons.

### Icon Inventory Map

| Area | UI Element | Lucide Icon |
|---|---|---|
| **Bottom Tabs** | Learn | `Compass` or `GraduationCap` |
| | Practice / Review | `Target` or `Dumbbell` |
| | Chess Arena | `Swords` (or custom Figma knight for Arena tab) |
| | Quests & Leagues | `Trophy` |
| | Profile & Lab Hub | `User` / `FlaskConical` |
| **Top HUD Bar** | Course Switcher | `ChevronDown` + department icon |
| | Daily Streak | `Flame` |
| | Gems | `Gem` |
| | Hearts | `Heart` |
| | Sync Status | `CloudCheck` (synced) / `CloudUpload` (pending) / `WifiOff` (offline) |
| **Audio & Coach** | Sound On / Muted | `Volume2` / `VolumeX` |
| | Coach Voice On / Off | `Mic` / `MicOff` |
| | Coach Text Bubble | `MessageSquareText` |
| | Audio Settings | `SlidersHorizontal` |
| | Replay Speech | `RotateCcw` |
| | Haptics | `Smartphone` / `Vibrate` |
| **Lesson Player** | Exit Lesson | `X` |
| | Hint | `Lightbulb` |
| | Correct / Wrong | `CheckCircle2` / `AlertCircle` |
| | Combo Bonus | `Zap` |
| | Continue / Next | `ArrowRight` |
| **Chess & Review** | Flip Board | `ArrowUpDown` |
| | Step First / Prev / Next / Last | `ChevronsLeft` / `ChevronLeft` / `ChevronRight` / `ChevronsRight` |
| | Eval Bar Toggle | `BarChart3` |
| | Resign / Offer Draw | `Flag` / `Handshake` |
| | Clone Bot | `Bot` / `Sparkles` |
| | Brilliant / Best / Blunder | Custom Figma badges OR Lucide `Sparkles`, `Star`, `AlertTriangle`, `OctagonX`, `BookOpen` |
| **Lab Hub / Exams** | Role Exam | `ShieldCheck` |
| | Calculator Tool | `Calculator` |
| | Robosa / Hardware | `Cpu` |
| | Settings | `Settings` |

---

## 4. Screen-by-Screen Layout Blueprint

1. **`(tabs)/index.tsx` — Learn Path**
   - Sticky Top HUD: `[Course Pill ▼]` `[🔥 Streak]` `[💎 Gems]` `[❤️ Hearts]` `[☁️ Sync Badge]`
   - Section/Unit Banner card (department color, unit title, guidebook `BookOpen` button).
   - Winding S-curve node list: `Lesson Node` (progress ring + icon), `Unit Chest` (animated reward box), `Unit Trophy` (review/legendary gate).
   - Floating bottom-right quick button only if mistakes > 0: `Practice Mistakes` pill (explicit label, not mysterious).
2. **`lesson/[lessonId].tsx` — Distraction-Free Lesson Player**
   - Top bar: `[X Close]` `[Animated Progress Bar]` `[❤️ Hearts]` `[🔊 Mute Toggle]` `[⚙️ Audio Sheet]`
   - Middle stage: Polymorphic Exercise renderer (`MultipleChoice`, `TapToMatch`, `FillBlank`, `FormulaCodeBuilder`, `ChessBoardExercise`).
   - Bottom docked **Feedback Sheet** (slides up smoothly on Check): Green (correct) or Coral (wrong + exact correction + `Lightbulb` why-explanation + optional `Volume2` replay button) + full-width 3D `CONTINUE` button.
3. **`(tabs)/arena.tsx` — Chess Hub**
   - Mode cards with clear icons & difficulty tags: **Play Lab Bots**, **Play Member Clone Bots** (including *My Clone Bot*), **Pass & Play (Offline 2P)**, **Online Member Match**, and **Recent Games → Review**.
4. **`chess/review/[gameId].tsx` — Chess.com-Style Game Review**
   - Top header: Players, Result, `[Flip]` `[Audio/Coach Settings]` `[Sync]`.
   - Left/Main: **Vertical Eval Bar** + **Interactive 8×8 Board** (with best-move green arrow & played-move classification badge overlay on destination square).
   - **Coach Strip** directly under board: Mascot badge + 1–2 sentence natural explanation + explicit `[🔊 Speak]` / `[🔇 Mute]` buttons (never tap-bubble-to-mute!).
   - **Interactive SVG Eval Graph** + **Move Strip / PGN List** + Accuracy Summary card (`White %` vs `Black %`, move counts by badge) + **`Retry My Mistakes`** CTA button.

---

## 5. Figma Assets Backup & Reference Pipeline

You plan to create custom Figma assets as backup and visual reference. To make dropping them into the app effortless without breaking code:

### Folder & Naming Spec (`assets/figma/`)
```text
assets/figma/
├── README.md                  # Export checklist & scale guide
├── brand/
│   ├── logo_green_polygon.svg # Primary RashAnalyzer green-polygon logo
│   └── app_icon_1024.png      # 1024×1024 app icon master
├── mascot/
│   ├── coach_neutral.svg      # Default RashAnalyzer Coach / Flask-Polygon mascot
│   ├── coach_happy.svg        # Correct answer / win state
│   ├── coach_thinking.svg     # Hint / Chess analysis state
│   └── coach_warning.svg      # Mistake / Blunder alert state
├── path/
│   ├── chest_closed.png       # @2x/@3x PNG or SVG
│   ├── chest_open.png
│   └── trophy_unit.svg
├── chess/
│   ├── pieces_default/        # wP, wN, wB, wR, wQ, wK, bP, bN, bB, bR, bQ, bK (.svg)
│   └── badges/                # brilliant, great, best, excellent, good, book, inaccuracy, mistake, miss, blunder (.svg)
└── departments/               # Optional custom emblems for the 12 departments (.svg)
```

### Export Rules for Figma
1. **Prefer SVG for flat/vector art** (logo, chess pieces, review badges, mascot poses, department emblems) — scales crisply on every screen density and stays tiny in APK size.
2. **Use `@1x / @2x / @3x` PNGs** only for richly shaded/textured illustrations (e.g., glowing 3D chests or complex banners), naming them `asset.png`, `asset@2x.png`, `asset@3x.png` so React Native picks the right density automatically.
3. **Consistent Artboard Sizes**:
   - Chess pieces: `120×120` viewBox centered with `10%` padding.
   - Move classification badges: `48×48` circle viewBox.
   - Mascot poses: `240×240` viewBox, transparent background, consistent baseline so swapping poses never causes layout jumps.
4. **Zero-Breakage Fallback Wrapper (`src/components/ui/FigmaAsset.tsx`)**:
   - Every custom Figma slot goes through a typed registry (`ASSET_MAP`). Before you export a given Figma file (or if an asset isn't exported yet), it renders a clean vector/Lucide placeholder—once you drop the Figma file in `assets/figma/...`, the real artwork appears automatically with zero screen rewrites.
