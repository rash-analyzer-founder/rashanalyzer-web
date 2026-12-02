import { getDatabase, withDatabaseTransaction } from './schema';

export interface CompletedChessGame {
  id: string;
  mode: string;
  opponentId: string;
  playerColor: 'white' | 'black';
  pgn: string;
  result: '1-0' | '0-1' | '1/2-1/2';
  termination: string;
  playedAt: string;
}

export interface SavedChessGame extends CompletedChessGame {
  synced: boolean;
}

export async function saveCompletedChessGame(game: CompletedChessGame): Promise<void> {
  const db = await getDatabase();
  const eventId = `chess_game_finished:${game.id}`;
  const payload = JSON.stringify({
    gameId: game.id,
    mode: game.mode,
    opponentId: game.opponentId,
    playerColor: game.playerColor,
    pgn: game.pgn,
    result: game.result,
    termination: game.termination,
    playedAt: game.playedAt,
  });

  await withDatabaseTransaction(db, async (transaction) => {
    await transaction.runAsync(
      `INSERT OR IGNORE INTO chess_games
        (id, mode, opponent_id, player_color, pgn, result, termination, played_at, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        game.id,
        game.mode,
        game.opponentId,
        game.playerColor,
        game.pgn,
        game.result,
        game.termination,
        game.playedAt,
      ]
    );
    await transaction.runAsync(
      `INSERT OR IGNORE INTO sync_outbox
        (event_id, event_type, payload_json, created_at, attempts, last_error, status)
       VALUES (?, 'CHESS_GAME_FINISHED', ?, ?, 0, '', 'pending')`,
      [eventId, payload, game.playedAt]
    );
  });
}

export async function getChessGame(id: string): Promise<SavedChessGame | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: string;
    mode: string;
    opponent_id: string;
    player_color: string;
    pgn: string;
    result: string;
    termination: string;
    played_at: string;
    synced: number;
  }>(`SELECT * FROM chess_games WHERE id = ?`, [id]);

  if (!row) return null;
  if (row.player_color !== 'white' && row.player_color !== 'black') {
    throw new Error(`Saved chess game ${id} has an invalid player color.`);
  }
  if (row.result !== '1-0' && row.result !== '0-1' && row.result !== '1/2-1/2') {
    throw new Error(`Saved chess game ${id} has an invalid result.`);
  }

  return {
    id: row.id,
    mode: row.mode,
    opponentId: row.opponent_id,
    playerColor: row.player_color,
    pgn: row.pgn,
    result: row.result,
    termination: row.termination,
    playedAt: row.played_at,
    synced: row.synced === 1,
  };
}
