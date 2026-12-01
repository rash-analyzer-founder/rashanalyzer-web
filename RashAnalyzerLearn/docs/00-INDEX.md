# RashAnalyzer Learn — Master Planning Index

> **Status**: Planning & Blueprint Phase (no app code generated yet)  
> **Target Folder**: `RashAnalyzerLearn/` (sibling to `MyFirstMobileApp/` and `sigma-backend/`)  
> **Stack**: Expo React Native (TypeScript, Expo Router, Expo Dev Build), `lucide-react-native`, `expo-sqlite`, Reanimated + Gesture Handler, `chess.js`, Stockfish, Bundled Neural TTS (`sherpa-onnx` / Piper), Bundled Human Chess Policy ONNX

---

## Why This Project Exists

RashAnalyzer (founded in 2023 by Rashdan Ahmed) spans **12 scientific and creative departments**, ongoing hardware/software projects (such as **Robosa** and **Laslink**), and upcoming **role admission exams**—all supported by a close-knit team of Main Lab and Junior Lab members who frequently study and play **offline**.

**RashAnalyzer Learn** turns that entire curriculum and lab culture into a **Duolingo-style, offline-first mobile app** with:
1. **Gamified Learning Paths** across all 12 departments (launching first with *Hyper-Math*, Computer Science, Physics, and Chess).
2. **Duolingo-Grade Tactile UI** powered by `lucide-react-native` icons, explicit accessible controls, and a dedicated Figma asset backup/reference pipeline.
3. **Interactive Chess Lessons, Offline/Online Play, & Chess.com-Style Game Review** with automatic mistake-to-puzzle practice.
4. **Natural Offline Coach & Bundled Neural Voice** (real on-device neural speech + instant reaction clips—no robotic system `SpeechSynthesis`).
5. **Prebuilt + Live "Clone Bots"** trained from game histories so members can play against preset lab bots or AI clones of themselves and teammates offline.

---

## Planning Documents Map

| File | Purpose | Key Topics Covered |
|---|---|---|
| [01-PRODUCT-OVERVIEW.md](./01-PRODUCT-OVERVIEW.md) | Vision, users, & roadmap | 12 departments, lab personas, language-friendly UX, 4-phase rollout |
| [02-ARCHITECTURE-AND-SYNC.md](./02-ARCHITECTURE-AND-SYNC.md) | Tech stack & offline sync | Folder tree (`src/ai/`, `assets/ai/`), SQLite tables, `sync_outbox`, backend contract |
| [03-UI-DESIGN-SYSTEM-AND-FIGMA.md](./03-UI-DESIGN-SYSTEM-AND-FIGMA.md) | UI, Lucide, & Figma pipeline | Green-polygon palette, 3D buttons, explicit audio/coach UI, Lucide map, Figma asset rules |
| [04-AI-CHESS-AND-VOICE.md](./04-AI-CHESS-AND-VOICE.md) | AI, neural TTS, & chess review | Bundled Piper/Kokoro TTS, Coach Brain, Stockfish Win%/Accuracy, Clone Bot architecture |
| [05-CURRICULUM-AND-EXECUTION-CHECKLIST.md](./05-CURRICULUM-AND-EXECUTION-CHECKLIST.md) | Content schema & build plan | 5 exercise types, 12-department syllabus, *Hyper-Math* starter units, milestone checklist |

---

## Core Non-Negotiable Principles

1. **100% Usable Offline From First Launch**: Lessons, neural voice packs, Stockfish game review, Clone Bots, and progress persistence must all work with zero internet.
2. **No Hidden or Ambiguous UI**: Every control (mute voice, mute SFX, switch coach mode, flip chess board, sync status) has an explicit, labeled, icon-backed UI button or switch—never "tap the banner/chat box to turn off sound."
3. **Consistent Iconography + Figma Readiness**: Standard UI uses `lucide-react-native`; custom brand/mascot/chess/badge visuals follow a strict Figma export folder and naming spec so placeholder assets can be swapped cleanly at any time.
4. **Phased Delivery**: Build a rock-solid, joyful Phase 1 learning loop first, then layer in Sync/Leagues, Chess Arena + Review + Clone Bots, Role Admission Exams, and the Lab Hub cleanly without rewrites.
