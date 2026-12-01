import type { ChessMoveExercise } from '@/curriculum/types';

export interface MistakePuzzleSeed {
  gameId: string;
  ply: number;
  fen: string;
  playerColor: 'white' | 'black';
  playedMoveUci: string;
  bestMoveUci: string;
  motif?: string;
}

export function createPuzzleFromGameMistake(seed: MistakePuzzleSeed): ChessMoveExercise {
  return {
    id: `review_puzzle_${seed.gameId}_${seed.ply}`,
    type: 'chess_move',
    prompt: 'Retry your game mistake — find the best move!',
    simplePrompt: 'Your earlier move lost ground. Find the strongest move here.',
    hint: `Look closely at ${seed.bestMoveUci.slice(0, 2)} -> ${seed.bestMoveUci.slice(2, 4)}.`,
    explanation: `Best was ${seed.bestMoveUci} instead of ${seed.playedMoveUci}.`,
    difficulty: 2,
    fen: seed.fen,
    orientation: seed.playerColor,
    acceptedMovesUci: [seed.bestMoveUci],
    hintArrow: {
      from: seed.bestMoveUci.slice(0, 2),
      to: seed.bestMoveUci.slice(2, 4),
    },
  };
}
