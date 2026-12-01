import { Chess } from 'chess.js';
import labPresets from '@/assets/ai/bots/lab-presets.json';

export interface LabBotPreset {
  id: string;
  name: string;
  roleTitle: string;
  approxElo: number;
  depth: number;
  blunderRate: number;
  description: string;
}

export const LAB_BOT_PRESETS: LabBotPreset[] = labPresets;

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

function evaluateMaterial(board: Chess): number {
  let score = 0;
  for (const row of board.board()) {
    for (const cell of row) {
      if (!cell) continue;
      const val = PIECE_VALUES[cell.type] ?? 0;
      score += cell.color === 'w' ? val : -val;
    }
  }
  return score;
}

/**
 * Fast offline fallback move picker for Lab Bots before Stockfish / ONNX tuning.
 * Respects chess.js legal moves 100% offline.
 */
export function pickLabBotMove(fen: string, bot: LabBotPreset): string | null {
  const board = new Chess(fen);
  const legal = board.moves({ verbose: true });
  if (legal.length === 0) return null;

  if (Math.random() < bot.blunderRate) {
    const randomMove = legal[Math.floor(Math.random() * legal.length)];
    return randomMove.san;
  }

  const turn = board.turn();
  let bestSan = legal[0].san;
  let bestScore = turn === 'w' ? -Infinity : Infinity;

  for (const candidate of legal) {
    board.move(candidate);
    let score = evaluateMaterial(board);
    if (board.isCheckmate()) {
      score = turn === 'w' ? 99999 : -99999;
    } else if (board.isCheck()) {
      score += turn === 'w' ? 35 : -35;
    }
    board.undo();

    if ((turn === 'w' && score > bestScore) || (turn === 'b' && score < bestScore)) {
      bestScore = score;
      bestSan = candidate.san;
    }
  }

  return bestSan;
}
