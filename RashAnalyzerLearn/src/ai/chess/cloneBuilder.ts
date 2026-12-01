import { Chess } from 'chess.js';

export interface PlayerStyleVector {
  aggression: number;
  tradeAffinity: number;
  tacticalSharpness: number;
  openingAccuracy: number;
  middlegameAccuracy: number;
  endgameAccuracy: number;
}

export interface PlayerCloneProfile {
  ownerId: string;
  displayName: string;
  isPrebuilt: boolean;
  gamesAnalyzed: number;
  openingTrie: Record<string, Record<string, number>>;
  styleVector: PlayerStyleVector;
  preferenceWeights: Record<string, number>;
  updatedAt: string;
}

/**
 * Builds or updates a personal Clone Profile offline from saved PGNs.
 * Stores opening frequencies + style heuristics in <50 KB JSON.
 */
export function buildCloneProfileFromPgns(params: {
  ownerId: string;
  displayName: string;
  playerColorFilter?: 'w' | 'b';
  pgns: string[];
}): PlayerCloneProfile {
  const openingTrie: Record<string, Record<string, number>> = {};
  let checks = 0;
  let captures = 0;
  let totalMoves = 0;

  for (const pgn of params.pgns) {
    const parser = new Chess();
    try {
      parser.loadPgn(pgn);
    } catch {
      continue;
    }
    const moves = parser.history({ verbose: true });
    const replay = new Chess();

    for (let i = 0; i < moves.length; i += 1) {
      const m = moves[i];
      const fenKey = replay.fen().split(' ').slice(0, 4).join(' ');
      if (i < 16) {
        openingTrie[fenKey] ??= {};
        openingTrie[fenKey][m.san] = (openingTrie[fenKey][m.san] ?? 0) + 1;
      }
      if (!params.playerColorFilter || m.color === params.playerColorFilter) {
        totalMoves += 1;
        if (m.captured) captures += 1;
        if (m.san.includes('+')) checks += 1;
      }
      replay.move(m);
    }
  }

  const denom = Math.max(1, totalMoves);
  return {
    ownerId: params.ownerId,
    displayName: params.displayName,
    isPrebuilt: false,
    gamesAnalyzed: params.pgns.length,
    openingTrie,
    styleVector: {
      aggression: Number(Math.min(1, (checks / denom) * 4).toFixed(2)),
      tradeAffinity: Number(Math.min(1, (captures / denom) * 2.5).toFixed(2)),
      tacticalSharpness: 0.5,
      openingAccuracy: 0.75,
      middlegameAccuracy: 0.7,
      endgameAccuracy: 0.7,
    },
    preferenceWeights: {
      checkBias: Number(((checks / denom) * 2).toFixed(3)),
      captureBias: Number(((captures / denom) * 1.5).toFixed(3)),
    },
    updatedAt: new Date().toISOString(),
  };
}
