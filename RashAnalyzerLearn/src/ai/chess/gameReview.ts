import { Chess } from 'chess.js';
import ecoOpenings from '@/assets/ai/chess/eco-openings.json';
import { ANALYSIS_CONFIG, type MoveClassification } from './analysisConfig';
import { stockfishBridge } from './stockfishBridge';
import { getChessMotifCoachLine } from '../coach/coachBrain';

export interface AnalyzedMove {
  ply: number;
  san: string;
  bestMoveSan: string;
  uci: string;
  color: 'w' | 'b';
  fenBefore: string;
  fenAfter: string;
  evalCpWhite: number;
  winPctWhite: number;
  winPctLoss: number;
  accuracy: number;
  classification: MoveClassification;
  bestMoveUci: string;
  coachLine: string;
}

export interface GameReviewReport {
  depth: number;
  whiteAccuracy: number;
  blackAccuracy: number;
  moves: AnalyzedMove[];
  evalSeries: number[];
}

export interface GameAnalysisProgress {
  completedPlies: number;
  totalPlies: number;
}

export function cpToWhiteWinPct(cp?: number, mate?: number): number {
  if (mate !== undefined) {
    return mate > 0 ? 100 : 0;
  }
  const clamped = Math.max(-1500, Math.min(1500, cp ?? 0));
  const raw =
    50 +
    50 * (2 / (1 + Math.exp(-ANALYSIS_CONFIG.winProbSlope * clamped)) - 1);
  return Math.max(0, Math.min(100, raw));
}

export function winLossToMoveAccuracy(winLoss: number): number {
  const acc =
    ANALYSIS_CONFIG.accuracyScale *
      Math.exp(-ANALYSIS_CONFIG.accuracyDecay * Math.max(0, winLoss)) -
    ANALYSIS_CONFIG.accuracyOffset;
  return Math.max(0, Math.min(100, Number(acc.toFixed(1))));
}

export function classifyWinLoss(params: {
  fenAfter: string;
  uci: string;
  bestMoveUci: string;
  winLoss: number;
  secondBestGap: number;
  prevOpponentWinLoss: number;
  preWinPctMover: number;
  isSacrifice?: boolean;
}): MoveClassification {
  const fenKey = params.fenAfter.split(' ').slice(0, 3).join(' ');
  if (fenKey in ecoOpenings) {
    return 'book';
  }

  const t = ANALYSIS_CONFIG.thresholds;
  if (
    params.isSacrifice &&
    params.winLoss <= t.brilliantMaxWinLoss &&
    params.preWinPctMover < t.brilliantMaxPreWinProb
  ) {
    return 'brilliant';
  }
  if (
    params.uci === params.bestMoveUci &&
    params.winLoss <= t.bestMaxWinLoss &&
    params.secondBestGap >= t.greatMinSecondBestGap
  ) {
    return 'great';
  }
  if (params.uci === params.bestMoveUci || params.winLoss <= t.bestMaxWinLoss) {
    return 'best';
  }
  if (
    params.prevOpponentWinLoss >= t.missPrevOpponentWinLoss &&
    params.winLoss >= t.missPlayerWinLoss
  ) {
    return 'miss';
  }
  if (params.winLoss <= t.excellentMaxWinLoss) return 'excellent';
  if (params.winLoss <= t.goodMaxWinLoss) return 'good';
  if (params.winLoss <= t.inaccuracyMaxWinLoss) return 'inaccuracy';
  if (params.winLoss <= t.mistakeMaxWinLoss) return 'mistake';
  return 'blunder';
}

export async function analyzePgnGame(
  pgn: string,
  depth: number = ANALYSIS_CONFIG.defaultOfflineDepth,
  onProgress?: (progress: GameAnalysisProgress) => void,
  signal?: AbortSignal
): Promise<GameReviewReport> {
  const parser = new Chess();
  parser.loadPgn(pgn);
  const history = parser.history({ verbose: true });

  const board = new Chess();
  const analyzed: AnalyzedMove[] = [];
  if (signal?.aborted) throw createAbortError();
  const initialEval = await stockfishBridge.evaluatePosition(
    board.fen(),
    depth,
    ANALYSIS_CONFIG.multiPvCount,
    signal
  );
  const initialLine = initialEval.lines[0];
  const initialWinPct = cpToWhiteWinPct(initialLine?.cp, initialLine?.mate);
  const evalSeries: number[] = [Number(initialWinPct.toFixed(1))];
  let evalBefore = initialEval;
  let prevWinLoss = 0;
  onProgress?.({ completedPlies: 0, totalPlies: history.length });

  for (let i = 0; i < history.length; i += 1) {
    if (signal?.aborted) throw createAbortError();
    const move = history[i];
    const fenBefore = board.fen();
    const bestLine = evalBefore.lines[0];
    const secondLine = evalBefore.lines[1];

    const whiteBefore = cpToWhiteWinPct(bestLine?.cp, bestLine?.mate);
    const moverBefore = move.color === 'w' ? whiteBefore : 100 - whiteBefore;

    board.move(move);
    const fenAfter = board.fen();
    const evalAfter = await stockfishBridge.evaluatePosition(
      fenAfter,
      depth,
      ANALYSIS_CONFIG.multiPvCount,
      signal
    );
    const afterLine = evalAfter.lines[0];

    const whiteAfter = cpToWhiteWinPct(afterLine?.cp, afterLine?.mate);
    const moverAfter = move.color === 'w' ? whiteAfter : 100 - whiteAfter;
    const winLoss = Math.max(0, moverBefore - moverAfter);

    const secondWhite = secondLine
      ? cpToWhiteWinPct(secondLine.cp, secondLine.mate)
      : whiteBefore;
    const secondMover = move.color === 'w' ? secondWhite : 100 - secondWhite;
    const secondBestGap = Math.max(0, moverBefore - secondMover);

    const uci = `${move.from}${move.to}${move.promotion ?? ''}`;
    const bestMoveUci = bestLine?.pvUci[0] ?? uci;
    const bestMove = new Chess(fenBefore).move({
      from: bestMoveUci.slice(0, 2),
      to: bestMoveUci.slice(2, 4),
      promotion: bestMoveUci.length > 4 ? bestMoveUci[4] : undefined,
    });
    const bestMoveSan = bestMove?.san ?? bestMoveUci;

    const classification = classifyWinLoss({
      fenAfter,
      uci,
      bestMoveUci,
      winLoss,
      secondBestGap,
      prevOpponentWinLoss: prevWinLoss,
      preWinPctMover: moverBefore,
    });

    const accuracy = winLossToMoveAccuracy(winLoss);
    const coachLine = getChessMotifCoachLine(
      undefined,
      classification === 'best' || classification === 'great' || classification === 'brilliant'
        ? `${move.san} is ${classification}. Stockfish evaluated it at ${whiteAfter.toFixed(1)}% White win chance.`
        : `${move.san} is ${classification}. Stockfish preferred ${bestMoveSan}; the move lost ${winLoss.toFixed(1)}% win chance.`
    );

    analyzed.push({
      ply: i + 1,
      san: move.san,
      bestMoveSan,
      uci,
      color: move.color,
      fenBefore,
      fenAfter,
      evalCpWhite: afterLine?.cp ?? (afterLine?.mate ? Math.sign(afterLine.mate) * 1000 : 0),
      winPctWhite: Number(whiteAfter.toFixed(1)),
      winPctLoss: Number(winLoss.toFixed(1)),
      accuracy,
      classification,
      bestMoveUci,
      coachLine,
    });
    evalSeries.push(Number(whiteAfter.toFixed(1)));
    prevWinLoss = winLoss;
    evalBefore = evalAfter;
    onProgress?.({ completedPlies: i + 1, totalPlies: history.length });
  }

  const whiteMoves = analyzed.filter((m) => m.color === 'w');
  const blackMoves = analyzed.filter((m) => m.color === 'b');
  const avg = (arr: AnalyzedMove[]) =>
    arr.length === 0
      ? 100
      : Number((arr.reduce((sum, m) => sum + m.accuracy, 0) / arr.length).toFixed(1));

  return {
    depth,
    whiteAccuracy: avg(whiteMoves),
    blackAccuracy: avg(blackMoves),
    moves: analyzed,
    evalSeries,
  };
}

function createAbortError(): Error {
  const error = new Error('Game review was cancelled.');
  error.name = 'AbortError';
  return error;
}
