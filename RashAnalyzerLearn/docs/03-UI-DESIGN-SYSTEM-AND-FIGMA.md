# 03 — UI Design System, Typography, Lucide Icons & Figma Pipeline

## 1. Visual Identity: Green-Polygon RashAnalyzer × Duolingo Tactile UI

The app pairs **Duolingo's tactile 3D-pressable interface** with RashAnalyzer's **new green-polygon emblem**.

### Color Tokens (`src/theme/tokens.ts`)
| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `brandPrimary` | `#22C55E` | `#22C55E` | Primary CTA, active path nodes, green polygon accent |
| `brandPrimaryShadow` | `#15803D` | `#166534` | 3D bottom lip on primary buttons & path nodes |
| `brandSecondary` | `#0EA5E9` | `#38BDF8` | CS / Tech accent, info badges, secondary buttons |
| `brandSecondaryShadow` | `#0369A1` | `#0284C7` | 3D bottom lip for secondary controls |
| `xpGold` | `#F59E0B` | `#FBBF24` | XP badges, chests, mastery crowns, Legendary nodes |
| `streakAmber` | `#F97316` | `#FB923C` | Daily streak flame |
| `heartCoral` | `#EF4444` | `#F87171` | Hearts, chess Blunder badge |
| `gemCyan` | `#06B6D4` | `#22D3EE` | Gems currency & shop |
| `pitchEmerald` | `#10B981` | `#059669` | Football tab pitch highlights & live match indicator |
| `bgCanvas` | `#FFFFFF` | `#0F172A` | Main screen background |
| `bgSurface` | `#F8FAFC` | `#1E293B` | Cards, blocks, option tiles, bottom sheets |
| `borderSubtle` | `#E2E8F0` | `#334155` | Card & tile borders (2px border, 4–5px bottom shadow) |
| `textPrimary` | `#0F172A` | `#F8FAFC` | Headings, question prompts |
| `textMuted` | `#64748B` | `#94A3B8` | Subtitles, hints, secondary metadata |

### Chess Classification Badge Palette
- **Brilliant (`!!`)**: `#06B6D4` | **Great (`!`)**: `#3B82F6` | **Best (`★`)**: `#22C55E`
- **Excellent**: `#4ADE80` | **Good**: `#84CC16` | **Book**: `#A16207`
- **Inaccuracy (`?!`)**: `#EAB308` | **Mistake (`?`)**: `#F97316` | **Miss**: `#FB7185` | **Blunder (`??`)**: `#EF4444`

---

## 2. Three-Tier Typography System

The font mix is intentional—clean and readable across long lessons while giving special screens personality:

1. **Primary (~75–80%) — `Lexend Deca`** (`@expo-google-fonts/lexend-deca`)
   - Default for **almost everything**: section headings, lesson prompts, unit banners, tactile buttons, Coach messages, answer tiles, onboarding, and tabs.
2. **Secondary Sprinkles (~15%) — `Inter`** (`@expo-google-fonts/inter`)
   - Used selectively (`accent="inter"` or `variant="meta"` on `AppText`) for high-density numeric/tabular data: HUD counters (`tabular-nums`), PGN move lists, accuracy percentages, match clocks, and sync timestamps.
3. **Stylish Accents (~5–10%, Special Pages Only)**:
   - **Display Accent (`Space Grotesk` or `Outfit`)** (`accent="displaySpecial"`): Reserved ONLY for special hero moments—**Lesson Complete Trophy banners, Role Admission Exam Certificates, Football Matchday Live Scoreboard titles, and Course Intro Hero cards**.
   - **Technical Mono (`JetBrains Mono`)** (`accent="mono"`): Reserved ONLY for **CS code blocks, raw equations/matrices, FEN strings, and trace tables**.

---

## 3. Explicit, Unambiguous UI Rules (No Hidden Controls)

> **Core Rule**: Never hide actions behind cryptic gestures (e.g., *"tap the chat box to turn off sound"*). Every control must be an **explicit, labeled button or switch with a `lucide-react-native` icon** and `>= 44×44dp` hit target.

### Audio & Coach Control Surface
- **Header Quick Controls** (Learn, Lesson Player, Chess Play, Game Review):
  - Dedicated `Volume2` / `VolumeX` toggle button for instant mute.
  - Dedicated `SlidersHorizontal` button opening **`AudioControlSheet`**.
- **`AudioControlSheet` Contents**:
  - **Offline Neural Coach Voice** (`Switch` + `Mic`/`MicOff`)
  - **Sound Effects & Stingers** (`Switch` + `Volume2`/`VolumeX`)
  - **Haptic Feedback** (`Switch` + `Smartphone`)
  - **Simplified English Hints** (`Switch` + `BookOpen`)
  - **Coach Feedback Mode**: `Voice + Text` | `Text Only` | `Off`
  - **Voice Speed**: `0.85×` | `1.0×` | `1.15×`
  - **Replay Last Coach Line** (`RotateCcw` button)
- **Block-Level Coach Control (`coach` block)**:
  - Even when a page's `coach` block has `voice: false` (silent explanation while user drags sliders), it still renders an explicit small **`Volume2` "Read aloud"** icon button if the user *chooses* to hear it—never tapping the whole text box blindly!

---

## 4. Standard Iconography (`lucide-react-native`)

| Area | UI Element | Lucide Icon |
|---|---|---|
| **Bottom Tabs** | Learn / Practice / Chess / Football (v1.7) / Leagues / Lab Hub | `Compass`, `Target`, `Swords`, `Goal` (or `Shield`), `Trophy`, `User` |
| **Top HUD** | Course Pill / Streak / Gems / Hearts / Sync | `ChevronDown`, `Flame`, `Gem`, `Heart`, `CloudCheck` / `CloudUpload` / `WifiOff` |
| **Audio & QoL** | Mute / Settings / Reset Block / Hint / Backup | `Volume2`/`VolumeX`, `Settings`, `RotateCcw`, `Lightbulb`, `Download` |
| **Lesson & Blocks** | Sliders / Graph / Code / Check / Wrong | `Sliders`, `TrendingUp`, `Code2`, `CheckCircle2`, `AlertCircle` |
| **Chess & Review** | Flip / Step Nav / Eval Bar / Clone Bot | `ArrowUpDown`, `ChevronLeft`/`ChevronRight`, `BarChart3`, `Bot`, `Sparkles` |
| **Football (v1.7–2.0)** | Live Stream / Whistle / Card / Standings | `Radio`, `Timer`, `Square` (colored), `ListOrdered`, `PlayCircle` |

---

## 5. Figma Assets Backup & Reference Pipeline

Keep bespoke artwork in `assets/figma/` and render via `src/components/ui/FigmaAsset.tsx` (`ASSET_REGISTRY`):
- **`brand/`**: `logo_green_polygon.svg`, `app_icon_1024.png`
- **`mascot/`**: `coach_neutral.svg`, `coach_happy.svg`, `coach_thinking.svg`, `coach_warning.svg` (`240×240` viewBox)
- **`path/`**: `chest_closed.png`, `chest_open.png`, `trophy_unit.svg`
- **`chess/pieces_default/`**: `wP.svg`..`bK.svg` (`120×120` viewBox)
- **`chess/badges/`**: `brilliant.svg`..`blunder.svg` (`48×48` viewBox)
- **`departments/`**: Optional department badges (not required—procedural blocks handle lesson visuals!)

**Zero-Breakage Rule**: Every `FigmaAsset` slot renders a clean Lucide/SVG fallback until you drop the exported Figma file into `assets/figma/` and map it in `FigmaAsset.tsx`.

## 6. Next UI Pass — Awaiting Figma Work

The current screens are a working prototype; do not treat their layout as the final design. Defer a broad visual redesign until Figma work is provided. Carry these product requirements into that pass:

- Use course-section headers; do not present each unit as a section header. Each unit should end with its chest and trophy/reward state.
- Continue refining the accuracy-weighted XP presentation; local and server awards now use modest accuracy scaling, with only best-accuracy improvements earning additional XP.
- Lesson-answer feedback now uses the XP-gold accent and supportive copy/icons instead of a red wrong-answer panel.
- The Learn banner currently describes queued sync events, not device connectivity or backend availability. Keep these states distinct in a later UI pass.
- The Learn path uses a repeating S-shaped alignment and distinct Lucide icons for challenge mix, weak-spot review, practical, lightning-round, and review activities. Keep the icons and category meanings consistent when replacing the prototype layout.
- Practice should feel like a varied challenge set, not just a mistake retry list. Keep saved weak spots available as a separate review action and never present a wrong answer as a harsh failure.
- The account form has an explicit “Remember username” switch; it must never save a password. Leagues should show standings or a concise profile sign-in prompt, not lesson recommendations or implementation explanations.
- On wide web layouts, Chess Game Review keeps the move list visible beside the board. On phones, the move list stays in the vertical page flow; visible Prev/Next controls remain available, with left/right keyboard shortcuts on web.
- Make lesson graph blocks more configurable, including directly draggable graph points with explicit, accessible controls.

Keep the existing typography, accessibility, and explicit-control rules as implementation constraints unless the Figma direction explicitly revises them.
