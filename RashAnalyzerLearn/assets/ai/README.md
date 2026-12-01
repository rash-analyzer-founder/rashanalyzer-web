# Bundled Offline AI Models & Knowledge Packs

Files placed here are bundled natively via `plugins/withBundledAiAssets.js` so the app stays 100% offline from first install:

- `tts/piper-coach.onnx` + `tts/piper-coach.onnx.json` + `tts/espeak-ng-data/` — Bundled neural TTS model for natural offline coaching speech.
- `tts/clips/` — Ultra-fast pre-rendered `.opus`/`.m4a` reaction stingers.
- `chess/eco-openings.json` — Offline opening book for Book Move classification.
- `chess/human-policy.onnx` — Bundled human-move policy network powering Clone Bots.
- `chess/nnue/` — Stockfish NNUE evaluation weights.
- `bots/lab-presets.json` & `bots/prebuilt-clones/` — Tiered lab bots and pre-baked member clone profiles.
- `coach/chess-motifs.json` & `coach/subject-hints.json` — Conversational coaching phrase banks.
