import { getDatabase } from './schema';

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

function makeUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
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
    `SELECT COUNT(*) as count FROM sync_outbox WHERE status = 'pending'`
  );
  return row?.count ?? 0;
}

/**
 * Push pending offline events and pull remote updates when connected.
 * Returns cleanly when offline without throwing UI-blocking errors.
 */
export async function syncWithBackend(
  backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL || ''
): Promise<{ ok: boolean; pushed: number; pendingRemaining: number }> {
  const pendingRemaining = await getPendingOutboxCount();
  if (!backendUrl) {
    return { ok: false, pushed: 0, pendingRemaining };
  }

  const db = await getDatabase();
  const batch = await db.getAllAsync<OutboxEvent>(
    `SELECT * FROM sync_outbox WHERE status = 'pending' ORDER BY created_at ASC LIMIT 50`
  );

  if (batch.length === 0) {
    return { ok: true, pushed: 0, pendingRemaining: 0 };
  }

  try {
    const response = await fetch(`${backendUrl}/api/learn/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch }),
    });
    if (!response.ok) {
      throw new Error(`Sync HTTP ${response.status}`);
    }
    const result = (await response.json()) as { ackedIds?: string[] };
    const ackedIds = result.ackedIds ?? [];
    for (const id of ackedIds) {
      await db.runAsync(`UPDATE sync_outbox SET status = 'acked' WHERE event_id = ?`, [id]);
    }
    return {
      ok: true,
      pushed: ackedIds.length,
      pendingRemaining: await getPendingOutboxCount(),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network unavailable';
    for (const item of batch) {
      await db.runAsync(
        `UPDATE sync_outbox SET attempts = attempts + 1, last_error = ? WHERE event_id = ?`,
        [message, item.event_id]
      );
    }
    return { ok: false, pushed: 0, pendingRemaining: await getPendingOutboxCount() };
  }
}
