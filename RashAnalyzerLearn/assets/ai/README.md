# Bundled Offline AI Models & Knowledge Packs

Files placed here are bundled natively via `plugins/withBundledAiAssets.js` so the app stays 100% offline from first install:

- `tts/piper-coach.onnx` + `tts/piper-coach.onnx.json` + `tts/espeak-ng-data/` — Bundled neural TTS model for natural offline coaching speech.
- `tts/clips/` — Ultra-fast pre-rendered `.opus`/`.m4a` reaction stingers.
- `chess/eco-openings.json` — Offline opening book for Book Move classification.
- `chess/stockfish-19-lite-single.txt` + `chess/stockfish-19-lite-single.wasm` — Bundled Stockfish.js Lite engine used by the Game Review Web Worker/WebView.
- `chess/STOCKFISH-NOTICE.txt` + `chess/STOCKFISH-COPYING.txt` — Stockfish.js attribution, source link, and GPL-3.0 license.
- `chess/human-policy.onnx` — Bundled human-move policy network powering Clone Bots.
- `bots/lab-presets.json` & `bots/prebuilt-clones/` — Tiered lab bots and pre-baked member clone profiles.
- `coach/chess-motifs.json` & `coach/subject-hints.json` — Conversational coaching phrase banks.
