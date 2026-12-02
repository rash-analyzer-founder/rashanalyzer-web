const { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const http = require('node:http');
const express = require('express');
const { Server } = require('socket.io');
const { openDatabase } = require('./database');
const { createLeagueService } = require('./leagueService');

const scryptAsync = promisify(scrypt);
const SESSION_DAYS = 30;
const AUTH_WINDOW_MS = 60_000;
const AUTH_LIMIT = 12;
const SUPPORTED_SYNC_EVENTS = new Set([
  'LESSON_COMPLETED',
  'CHESS_GAME_FINISHED',
  'CLONE_PROFILE_UPDATED',
  'STREAK_FREEZE_USED',
]);

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `${salt.toString('hex')}:${derived.toString('hex')}`;
}

async function verifyPassword(password, encoded) {
  const [saltHex, hashHex] = encoded.split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function createServer({ db = openDatabase(), now = () => new Date() } = {}) {
  const app = express();
  const server = http.createServer(app);
  const allowedOrigins = (process.env.RASHANALYZER_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const corsOptions = {
    origin: (origin, callback) => {
      if (!origin || process.env.NODE_ENV !== 'production' || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origin is not allowed.'));
      }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
  const io = new Server(server, { cors: corsOptions });
  const leagues = createLeagueService(db, now);
  const authAttempts = new Map();

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (!origin || process.env.NODE_ENV !== 'production' || allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  function limitAuthAttempts(req, res, next) {
    const key = req.ip || 'unknown';
    const currentTime = Date.now();
    const attempt = authAttempts.get(key);
    if (!attempt || currentTime - attempt.startedAt >= AUTH_WINDOW_MS) {
      authAttempts.set(key, { startedAt: currentTime, count: 1 });
    } else if (attempt.count >= AUTH_LIMIT) {
      return res.status(429).json({ error: 'Too many account attempts. Wait a minute and try again.' });
    } else {
      attempt.count += 1;
    }
    next();
  }

  function getAuthenticatedUser(req, res, next) {
    const header = req.get('authorization') || '';
    const match = /^Bearer ([a-f0-9]{64})$/i.exec(header);
    if (!match) return res.status(401).json({ error: 'Sign in to continue.' });
    const session = db
      .prepare(
        `SELECT u.id, u.username, u.display_name AS displayName, u.xp_total AS xpTotal
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`
      )
      .get(hashToken(match[1]), now().toISOString());
    if (!session) return res.status(401).json({ error: 'Your session expired. Sign in again.' });
    req.user = session;
    req.authTokenHash = hashToken(match[1]);
    next();
  }

  function issueSession(userId) {
    const token = randomBytes(32).toString('hex');
    const createdAt = now();
    const expiresAt = new Date(createdAt.getTime() + SESSION_DAYS * 86_400_000);
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(createdAt.toISOString());
    db.prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).run(hashToken(token), userId, expiresAt.toISOString(), createdAt.toISOString());
    return token;
  }

  app.get('/health', (req, res) => res.json({ ok: true, service: 'rashanalyzer-backend' }));

  app.post('/api/auth/register', limitAuthAttempts, async (req, res, next) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
      const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        return res.status(400).json({ error: 'Username must be 3–24 letters, numbers, or underscores.' });
      }
      if (displayName.length < 1 || displayName.length > 50 || /[\u0000-\u001f\u007f]/.test(displayName)) {
        return res.status(400).json({ error: 'Display name must be 1–50 characters.' });
      }
      if (password.length < 10 || password.length > 128) {
        return res.status(400).json({ error: 'Password must be 10–128 characters.' });
      }

      const userId = randomUUID();
      const createdAt = now().toISOString();
      const passwordHash = await hashPassword(password);
      const transaction = db.transaction(() => {
        db.prepare(
          `INSERT INTO users (id, username, display_name, password_hash, created_at)
           VALUES (?, ?, ?, ?, ?)`
        ).run(userId, username, displayName, passwordHash, createdAt);
        leagues.getOrCreateMembership(userId);
      });
      transaction();
      const token = issueSession(userId);
      const user = db
        .prepare('SELECT id, username, display_name AS displayName, xp_total AS xpTotal FROM users WHERE id = ?')
        .get(userId);
      return res.status(201).json({ token, user });
    } catch (error) {
      if (error && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'That username is already taken.' });
      }
      next(error);
    }
  });

  app.post('/api/auth/login', limitAuthAttempts, async (req, res, next) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const user = db
        .prepare('SELECT id, username, display_name AS displayName, password_hash, xp_total AS xpTotal FROM users WHERE username = ? COLLATE NOCASE')
        .get(username);
      if (!user || !(await verifyPassword(password, user.password_hash))) {
        return res.status(401).json({ error: 'Username or password is incorrect.' });
      }
      const token = issueSession(user.id);
      delete user.password_hash;
      return res.json({ token, user });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/auth/me', getAuthenticatedUser, (req, res) => res.json({ user: req.user }));

  app.post('/api/auth/logout', getAuthenticatedUser, (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.authTokenHash);
    res.sendStatus(204);
  });

  app.get('/api/league/current', getAuthenticatedUser, (req, res) => {
    const league = leagues.getCurrentLeague(req.user.id);
    const { divisionId, ...publicLeague } = league;
    res.json(publicLeague);
  });

  app.post('/api/learn/sync/push', getAuthenticatedUser, (req, res, next) => {
    try {
      const events = req.body?.events;
      if (!Array.isArray(events) || events.length > 50) {
        return res.status(400).json({ error: 'Send between 1 and 50 sync events.' });
      }
      const ackedIds = [];
      const updates = [];
      for (const event of events) {
        if (
          !event ||
          typeof event.event_type !== 'string' ||
          !SUPPORTED_SYNC_EVENTS.has(event.event_type) ||
          typeof event.event_id !== 'string' ||
          !/^[a-z0-9-]{8,64}$/i.test(event.event_id) ||
          typeof event.payload_json !== 'string' ||
          event.payload_json.length > 8192
        ) {
          continue;
        }
        let payload;
        try {
          payload = JSON.parse(event.payload_json);
        } catch {
          return res.status(400).json({ error: 'A lesson event contains invalid JSON.' });
        }
        if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
          return res.status(400).json({ error: 'A sync event payload must be a JSON object.' });
        }
        const existingOwner = db
          .prepare(
            `SELECT user_id FROM processed_events WHERE event_id = ?
             UNION ALL
             SELECT user_id FROM received_events WHERE event_id = ?
             LIMIT 1`
          )
          .get(event.event_id, event.event_id);
        if (existingOwner && existingOwner.user_id !== req.user.id) {
          return res.status(409).json({ error: 'This event ID belongs to another account.' });
        }
        if (event.event_type === 'LESSON_COMPLETED') {
          const baseXp = Number(payload.baseXp ?? payload.xpEarned);
          const accuracy = Number(payload.accuracy);
          if (
            typeof payload.lessonId !== 'string' ||
            payload.lessonId.length < 1 ||
            payload.lessonId.length > 100 ||
            !Number.isFinite(baseXp) ||
            baseXp < 1 ||
            baseXp > 50 ||
            !Number.isFinite(accuracy) ||
            accuracy < 0 ||
            accuracy > 1
          ) {
            return res.status(400).json({ error: 'A lesson event has invalid XP or accuracy.' });
          }
          const result = leagues.processLessonEvent(req.user.id, {
            event_id: event.event_id,
            lessonId: payload.lessonId,
            baseXp,
            accuracy,
          });
          updates.push(result);
        } else {
          db.prepare(
            `INSERT OR IGNORE INTO received_events
             (event_id, user_id, event_type, payload_json, received_at)
             VALUES (?, ?, ?, ?, ?)`
          ).run(
            event.event_id,
            req.user.id,
            event.event_type,
            event.payload_json,
            now().toISOString()
          );
        }
        ackedIds.push(event.event_id);
      }

      for (const update of updates) {
        if (update.xpAwarded > 0 && update.divisionId) {
          io.to(`division:${update.divisionId}`).emit('league:standings-updated');
        }
      }
      res.json({ ackedIds, xpAwards: updates.map(({ eventId, xpAwarded }) => ({ eventId, xpAwarded })) });
    } catch (error) {
      next(error);
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
      return next(new Error('Sign in to join live league updates.'));
    }
    const user = db
      .prepare(
        `SELECT u.id FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`
      )
      .get(hashToken(token), now().toISOString());
    if (!user) return next(new Error('Your session expired.'));
    socket.data.userId = user.id;
    next();
  });
  io.on('connection', (socket) => {
    const membership = leagues.getCurrentLeague(socket.data.userId);
    socket.join(`division:${membership.divisionId}`);
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('RashAnalyzer API request failed:', error);
    res.status(500).json({ error: 'The server could not complete that request.' });
  });

  return { app, server, io, db };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4100);
  const { server } = createServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`RashAnalyzer backend listening on http://0.0.0.0:${port}`);
  });
}

module.exports = { createServer };
