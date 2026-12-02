# RashAnalyzer Backend

Persistent account, progress-ingest, and weekly league API for RashAnalyzer Learn.

## Local development

```powershell
cd rashanalyzer-backend
npm install
npm run dev
```

The API listens on port `4100` and stores its SQLite database in `.data/rashanalyzer.sqlite`. Set `PORT` or `RASHANALYZER_DB_PATH` to override those defaults. The Expo web client uses `http://localhost:4100` by default. For a physical device, set `EXPO_PUBLIC_BACKEND_URL` to the backend host's reachable LAN address.

## Accounts and privacy

- Accounts use unique usernames, a display name, and a password of at least 10 characters.
- Passwords are stored as salted scrypt hashes. Opaque 30-day session tokens are stored as hashes.
- Registration is rate-limited per IP. Configure `RASHANALYZER_ALLOWED_ORIGINS` before running with `NODE_ENV=production`.
- Local progress remains available without an account. Signing in stores the session token in SecureStore on native and browser local storage on web.
- Password reset, email verification, account deletion, and cloud deployment are not implemented yet.

## Weekly leagues

Tiers, in order: **Bronze → Silver → Gold → Platinum → Emerald → Diamond → Master → Legend**.

Each league week starts Monday at 00:00 UTC. A tier may have multiple hidden divisions; each division holds at most 30 actual accounts. When a division has at least five participants, its top 20% promote and bottom 20% demote at the next week boundary. Movement is clamped at Bronze and Legend. Ties are resolved by earlier division join time, then stable account ID. Empty/undersized divisions are not filled with bots.

League standings update through Socket.IO when accepted lesson progress changes a member's score. The app also refreshes periodically as a reconnect fallback.

## XP and progress ingestion

Accuracy awards 75%–100% of a lesson's configured base XP. Repeating a lesson adds only the difference when the learner improves their best accuracy; this prevents unlimited XP from replaying one item. Events are idempotent by event ID. The service currently accepts the app-reported lesson accuracy and bounded base reward; public competitive deployment still needs server-verifiable lesson completions and anti-cheat checks.

The API currently stores non-lesson sync event payloads for later processing; it does not yet implement cloud chess-game review, Google sign-in, or account recovery.

## Production note

This is a self-hostable development backend, not a deployed public service. Public “live” accounts require hosting with HTTPS, persistent backups, a stable `EXPO_PUBLIC_BACKEND_URL`, and a production database/operations plan. SQLite is suitable for the single-instance prototype; use PostgreSQL and shared Socket.IO infrastructure before multi-instance scaling.
