import { Chess } from 'chess.js';
import type { PlayerCloneProfile } from './cloneBuilder';
import { LAB_BOT_PRESETS, pickLabBotMove } from './botEngine';

function sampleWeightedMove(counts: Record<string, number>): string | null {
  const entries = Object.entries(counts);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (total <= 0) return null;
  let roll = Math.random() * total;
  for (const [san, count] of entries) {
    roll -= count;
    if (roll <= 0) return san;
  }
  return entries[0]?.[0] ?? null;
}

/**
 * Plays a move mimicking a specific RashAnalyzer member's Clone Profile:
 * 1) Checks personal Opening Repertoire Trie first.
 * 2) Falls back to bundled human-policy.onnx + style re-ranking (Milestone 5).
 */
export function pickCloneBotMove(fen: string, clone: PlayerCloneProfile): string | null {
  const board = new Chess(fen);
  const fenKey = board.fen().split(' ').slice(0, 4).join(' ');
  const bookMoves = clone.openingTrie[fenKey];
  if (bookMoves) {
    const picked = sampleWeightedMove(bookMoves);
    if (picked && board.moves().includes(picked)) {
      return picked;
    }
  }

  // TODO(Milestone 5): Combine assets/ai/chess/human-policy.onnx top candidates
  // with clone.styleVector & clone.preferenceWeights re-ranking.
  const fallbackPreset = LAB_BOT_PRESETS[1];
  return pickLabBotMove(fen, fallbackPreset);
}
