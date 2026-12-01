import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Chess, type Square } from 'chess.js';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/ThemeProvider';

export interface ChessBoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  interactive?: boolean;
  boardSize?: number;
  highlightSquares?: { from?: string; to?: string };
  onMoveUci?: (uci: string, san: string) => void;
}

const PIECE_GLYPHS: Record<string, string> = {
  wp: '♙',
  wn: '♘',
  wb: '♗',
  wr: '♖',
  wq: '♕',
  wk: '♔',
  bp: '♟',
  bn: '♞',
  bb: '♝',
  br: '♜',
  bq: '♛',
  bk: '♚',
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export function ChessBoard({
  fen,
  orientation = 'white',
  interactive = true,
  boardSize = 320,
  highlightSquares,
  onMoveUci,
}: ChessBoardProps) {
  const { colors } = useAppTheme();
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);

  const board = useMemo(() => new Chess(fen), [fen]);
  const grid = board.board();

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return new Set<string>();
    const moves = board.moves({ square: selectedSquare, verbose: true });
    return new Set(moves.map((m) => m.to));
  }, [board, selectedSquare]);

  const squareSize = Math.floor(boardSize / 8);
  const filesOrder = orientation === 'white' ? FILES : [...FILES].reverse();
  const ranksOrder = orientation === 'white' ? RANKS : [...RANKS].reverse();

  const handleSquarePress = (square: Square) => {
    if (!interactive) return;
    if (selectedSquare && legalTargets.has(square)) {
      const attempt = new Chess(fen);
      const moved = attempt.move({ from: selectedSquare, to: square, promotion: 'q' });
      setSelectedSquare(null);
      if (moved) {
        onMoveUci?.(`${moved.from}${moved.to}${moved.promotion ?? ''}`, moved.san);
      }
      return;
    }

    const piece = board.get(square);
    if (piece && piece.color === board.turn()) {
      setSelectedSquare(square === selectedSquare ? null : square);
    } else {
      setSelectedSquare(null);
    }
  };

  return (
    <View
      style={[
        styles.board,
        {
          width: squareSize * 8 + 4,
          height: squareSize * 8 + 4,
          borderColor: colors.borderSubtle,
        },
      ]}
    >
      {ranksOrder.map((rank) => (
        <View key={rank} style={styles.row}>
          {filesOrder.map((file) => {
            const square = `${file}${rank}` as Square;
            const fileIdx = FILES.indexOf(file);
            const rankIdx = RANKS.indexOf(rank);
            const isLight = (fileIdx + rankIdx) % 2 === 0;
            const piece = grid[rankIdx]?.[fileIdx];
            const isSelected = selectedSquare === square;
            const isTarget = legalTargets.has(square);
            const isHighlighted =
              highlightSquares?.from === square || highlightSquares?.to === square;

            let bg = isLight ? '#EEF6EC' : '#4E9A51';
            if (isHighlighted) bg = isLight ? '#FEF08A' : '#CA8A04';
            if (isSelected) bg = '#22C55E';

            const glyph = piece ? PIECE_GLYPHS[`${piece.color}${piece.type}`] : '';

            return (
              <Pressable
                key={square}
                onPress={() => handleSquarePress(square)}
                style={[
                  styles.square,
                  { width: squareSize, height: squareSize, backgroundColor: bg },
                ]}
              >
                {glyph ? (
                  <AppText
                    style={{
                      fontSize: squareSize * 0.66,
                      lineHeight: squareSize * 0.78,
                      color: piece?.color === 'w' ? '#FFFFFF' : '#0F172A',
                      textShadowColor: piece?.color === 'w' ? 'rgba(15,23,42,0.75)' : 'transparent',
                      textShadowOffset: { width: 0, height: 1 },
                      textShadowRadius: 2,
                    }}
                  >
                    {glyph}
                  </AppText>
                ) : null}
                {isTarget && !piece ? <View style={styles.dot} /> : null}
                {isTarget && piece ? <View style={styles.captureRing} /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    borderWidth: 2,
    borderRadius: 12,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  square: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
  },
  captureRing: {
    position: 'absolute',
    width: '82%',
    height: '82%',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: 'rgba(15, 23, 42, 0.35)',
  },
});
