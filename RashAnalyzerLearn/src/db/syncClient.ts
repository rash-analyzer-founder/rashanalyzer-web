import { getDatabase, withDatabaseTransaction } from './schema';
import { getAccountToken, getBackendUrl } from '@/api/backendClient';

export type SyncEventType =
  | 'LESSON_COMPLETED'
  | 'CHESS_GAME_FINISHED'
  | 'CLONE_PROFILE_UPDATED'
  | 'STREAK_FREEZE_USED';

export interface OutboxEvent {
  event_id: string;
  event_type: SyncEventType;
  payload_json: string;
  created_at: string;
  attempts: number;
  status: 'pending' | 'in_flight' | 'acked';
}

export interface SyncResult {
  ok: boolean;
  pushed: number;
  pendingRemaining: number;
  error?: string;
}

let activeSync: Promise<SyncResult> | null = null;

function makeUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getChessGameId(payloadJson: string): string {
  let payload: unknown;
  try {
    payload = JSON.parse(payloadJson);
  } catch {
    throw new Error('Chess game sync event contains invalid JSON.');
  }
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('gameId' in payload) ||
    typeof payload.gameId !== 'string'
  ) {
    throw new Error('Chess game sync event is missing its game ID.');
  }
  return payload.gameId;
}

export async function enqueueSyncEvent(
  eventType: SyncEventType,
  payload: Record<string, unknown>
): Promise<string> {
  const db = await getDatabase();
  const eventId = makeUuid();
  await db.runAsync(
    `INSERT INTO sync_outbox (event_id, event_type, payload_json, created_at, attempts, status)
     VALUES (?, ?, ?, ?, 0, 'pending')`,
    [eventId, eventType, JSON.stringify(payload), new Date().toISOString()]
  );
  return eventId;
}

export async function getPendingOutboxCount(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM sync_outbox WHERE status IN ('pending', 'in_flight')`
  );
  return row?.count ?? 0;
}

/**
 * Push pending offline events when connected. Unacknowledged or failed events
 * return to the queue so they can be retried.
 */
export async function syncWithBackend(
  backendUrl = getBackendUrl()
): Promise<SyncResult> {
  if (activeSync) return activeSync;
  activeSync = runSync(backendUrl).finally(() => {
    activeSync = null;
  });
  return activeSync;
}

async function runSync(backendUrl: string): Promise<SyncResult> {
  const pendingRemaining = await getPendingOutboxCount();
  if (!backendUrl) {
    return {
      ok: false,
      pushed: 0,
      pendingRemaining,
      error: 'Sync backend is not configured.',
    };
  }
  const token = await getAccountToken();
  if (!token) {
    return {
      ok: false,
      pushed: 0,
      pendingRemaining,
      error: 'Sign in to a RashAnalyzer account before syncing.',
    };
  }

  const db = await getDatabase();
  let batch: OutboxEvent[] = [];
  await withDatabaseTransaction(db, async (transaction) => {
    await transaction.runAsync(
      `UPDATE sync_outbox SET status = 'pending' WHERE status = 'in_flight'`
    );
    const pendingEvents = await transaction.getAllAsync<OutboxEvent>(
      `SELECT * FROM sync_outbox WHERE status = 'pending' ORDER BY created_at ASC LIMIT 50`
    );
    for (const event of pendingEvents) {
      await transaction.runAsync(
        `UPDATE sync_outbox
         SET status = 'in_flight', attempts = attempts + 1
         WHERE event_id = ? AND status = 'pending'`,
        [event.event_id]
      );
    }
    batch = pendingEvents.map((event) => ({
      ...event,
      attempts: event.attempts + 1,
      status: 'in_flight',
    }));
  });

  if (batch.length === 0) {
    return { ok: true, pushed: 0, pendingRemaining: 0 };
  }

  try {
    const response = await fetch(`${backendUrl}/api/learn/sync/push`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ events: batch }),
    });
    if (!response.ok) {
      throw new Error(`Sync HTTP ${response.status}`);
    }
    const result: unknown = await response.json();
    if (
      typeof result !== 'object' ||
      result === null ||
      !('ackedIds' in result) ||
      !Array.isArray(result.ackedIds) ||
      !result.ackedIds.every((id) => typeof id === 'string')
    ) {
      throw new Error('Sync response has an invalid acknowledgement list.');
    }
    const sentIds = new Set(batch.map((event) => event.event_id));
    const ackedIds = new Set(result.ackedIds.filter((id) => sentIds.has(id)));
    await withDatabaseTransaction(db, async (transaction) => {
      for (const event of batch) {
        const acknowledged = ackedIds.has(event.event_id);
        await transaction.runAsync(
          `UPDATE sync_outbox
           SET status = ?, last_error = ?
           WHERE event_id = ? AND status = 'in_flight'`,
          [
            acknowledged ? 'acked' : 'pending',
            acknowledged ? '' : 'Not acknowledged by server.',
            event.event_id,
          ]
        );
        if (acknowledged && event.event_type === 'CHESS_GAME_FINISHED') {
          await transaction.runAsync(
            `UPDATE chess_games SET synced = 1 WHERE id = ?`,
            [getChessGameId(event.payload_json)]
          );
        }
      }
    });
    return {
      ok: true,
      pushed: ackedIds.size,
      pendingRemaining: await getPendingOutboxCount(),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network unavailable.';
    await withDatabaseTransaction(db, async (transaction) => {
      for (const item of batch) {
        await transaction.runAsync(
          `UPDATE sync_outbox
           SET status = 'pending', last_error = ?
           WHERE event_id = ? AND status = 'in_flight'`,
          [message, item.event_id]
        );
      }
    });
    return {
      ok: false,
      pushed: 0,
      pendingRemaining: await getPendingOutboxCount(),
      error: message,
    };
  }
}
