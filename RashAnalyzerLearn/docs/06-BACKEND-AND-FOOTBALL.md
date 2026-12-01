# 06 — Separate Backend Architecture & Football Tab (`v1.2` → `v2.0`)

## 1. Why a Separate Backend (`rashanalyzer-backend/`)?

`sigma-backend/` serves the existing private workspace (`MyFirstMobileApp`). **RashAnalyzer Learn** needs a clean, dedicated backend service (`rashanalyzer-backend/`) built specifically for:
- **OTA Lesson Pack Distribution** (versioned JSON manifests & checksums).
- **Idempotent Offline-First Progress Sync** (`sync_outbox` push/pull).
- **Local-to-Cloud & Optional Google Account Backup/Recovery**.
- **Online Chess Matches, RashAnalyzer Elo & Shared Clone Profiles**.
- **Football Tournaments, Live Match Scoreboards & Live Video Streaming (`v1.7`–`v2.0`)**.

### Recommended Backend Stack
- **Runtime**: Node.js + TypeScript + Express (or Fastify) + Socket.io.
- **Database**: PostgreSQL (or SQLite WAL for lightweight self-hosted lab deployment, migrating cleanly to Postgres when public).
- **Auth**: JWT + Refresh Tokens + optional Google OAuth ID-token verification (`google-auth-library`).
- **Live Video Streaming (`v2.0`)**: LiveKit (WebRTC SFU for low-latency room broadcast) or MediaMTX/HLS ingest + Socket.io scoreboard overlay sync.

---

## 2. Core API Contract

### Auth & Account Recovery (`v1.2`)
- `POST /api/auth/register-local-upgrade` — Promotes a `local_uuid` profile to a password-protected cloud account.
- `POST /api/auth/link-google` — Verifies Google ID token, creates or recovers cloud account, and **merges** local SQLite snapshot + `sync_outbox` without losing offline XP.
- `POST /api/auth/login` — Standard username/password or Google restore on a new phone.

### OTA Lesson Packs ("Sync to Get Lessons", `v1.2`)
- `GET /api/learn/packs/manifest` — Returns `{ packs: [{ packId, courseId, title, version, checksum, sizeBytes, minAppVersion }] }`.
- `GET /api/learn/packs/:packId` — Returns the full Block + `vars` JSON pack (`ETag` cached).

### Progress Sync, Leaderboards & Clones (`v1.2`–`v1.5`)
- `POST /api/learn/sync/push` — Idempotent batch ingest of `sync_outbox` events deduplicated by `event_id`.
- `GET /api/learn/sync/pull?since=<cursor>` — Returns updated League standings, friend `clone_profiles`, and online chess invites/moves.
- `POST /api/chess/review-deep` — Optional online Stockfish depth 18+ re-analysis when user taps "Deep Cloud Review".

---

## 3. Football Tab Specification (`v1.7` → `v2.0`)

Prototyped earlier in `react-nuke-testing-area/src/App.tsx`, the **Football Tab** brings RashAnalyzer's tournament and match tools natively into the mobile app—plus live match streaming in `v2.0`.

### `v1.7` — Tournaments, Squads & Live Match Center
1. **Tournament Directory (Existing + New)**:
   - Displays **already-existing synced tournaments** (standings table, fixtures, brackets, top scorers) cached in SQLite `football_tournaments_cache` for offline viewing.
   - **Tournament Planner Wizard**: Create Round-Robin, Knockout, or Multi-Stage Group tournaments (`groupCount`, `qualifiersPerGroup`, auto-generated fixtures & byes).
2. **Squads & Positional Lineups**:
   - Supports shirt numbers and position groups (`striker`, `winger`, `midfielder`, `centerBack`, `fullback`, `goalkeeper`).
3. **Live Match Scoreboard & Event Logger**:
   - Match clock + phases (`first-half`, `half-time`, `second-half`, `extra-first-half`, `extra-half-time`, `extra-second-half`, `shootout`, `finished`).
   - Quick-tap events: `goal` (including own goal / disallowed correction), `save`, `foul`, `yellow`, `red`, `corner`, `goalKick`, `penalty` (`scored` | `saved` | `missed`), `freeKick` (`direct` | `indirect` + outcome), plus **Penalty Shootout** tracker.
   - Real-time score & event updates broadcast over Socket.io (`football:match_event`).

### `v2.0` — Live Match Streaming & Watch Room (Online)
- **Broadcaster Mode** (Pitchside Phone):
  - Captures camera stream (720p adaptive bitrate) and publishes to the backend stream room while showing a quick-tap scoreboard controller.
- **Viewer / Watch Mode** (In-App):
  - Any RashAnalyzer member taps a **LIVE** match badge in the Football tab to **actually watch the video stream** with a synchronized scoreboard pill (`Team A 2 - 1 Team B | 64'`), live event ticker, and match reactions/chat!
  - Graceful fallback: On poor connections, viewers can toggle **"Scoreboard & Play-by-Play Only"** to save mobile data.
