import { Chess } from 'chess.js';

export type TacticalMotif = 'fork' | 'pin' | 'hanging_piece' | 'missed_mate' | 'brilliant_sac';

export function detectMoveMotif(params: {
  fenBefore: string;
  fenAfter: string;
  isCheck: boolean;
  hadForcedMate: boolean;
  playedSacrifice: boolean;
}): TacticalMotif | undefined {
  if (params.playedSacrifice) return 'brilliant_sac';
  if (params.hadForcedMate) return 'missed_mate';

  const board = new Chess(params.fenAfter);
  if (board.isCheck()) {
    return 'fork';
  }
  return undefined;
}
