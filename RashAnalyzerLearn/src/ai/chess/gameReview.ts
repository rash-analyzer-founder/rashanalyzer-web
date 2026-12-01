import { Chess } from 'chess.js';
import ecoOpenings from '@/assets/ai/chess/eco-openings.json';
import { ANALYSIS_CONFIG, type MoveClassification } from './analysisConfig';
import { stockfishBridge } from './stockfishBridge';
import { getChessMotifCoachLine } from '../coach/coachBrain';

export interface AnalyzedMove {
  ply: number;
  san: string;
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
  whiteAccuracy: number;
  blackAccuracy: number;
  moves: AnalyzedMove[];
  evalSeries: number[];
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
  depth = ANALYSIS_CONFIG.defaultOfflineDepth
): Promise<GameReviewReport> {
  const parser = new Chess();
  parser.loadPgn(pgn);
  const history = parser.history({ verbose: true });

  const board = new Chess();
  const analyzed: AnalyzedMove[] = [];
  const evalSeries: number[] = [50];
  let prevWinLoss = 0;

  for (let i = 0; i < history.length; i += 1) {
    const move = history[i];
    const fenBefore = board.fen();
    const evalBefore = await stockfishBridge.evaluatePosition(
      fenBefore,
      depth,
      ANALYSIS_CONFIG.multiPvCount
    );
    const bestLine = evalBefore.lines[0];
    const secondLine = evalBefore.lines[1];

    const whiteBefore = cpToWhiteWinPct(bestLine?.cp, bestLine?.mate);
    const moverBefore = move.color === 'w' ? whiteBefore : 100 - whiteBefore;

    board.move(move);
    const fenAfter = board.fen();
    const evalAfter = await stockfishBridge.evaluatePosition(fenAfter, depth, 1);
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
      `${move.san} is classified as ${classification}.`
    );

    analyzed.push({
      ply: i + 1,
      san: move.san,
      uci,
      color: move.color,
      fenBefore,
      fenAfter,
      evalCpWhite: afterLine?.cp ?? 0,
      winPctWhite: Number(whiteAfter.toFixed(1)),
      winPctLoss: Number(winLoss.toFixed(1)),
      accuracy,
      classification,
      bestMoveUci,
      coachLine,
    });
    evalSeries.push(Number(whiteAfter.toFixed(1)));
    prevWinLoss = winLoss;
  }

  const whiteMoves = analyzed.filter((m) => m.color === 'w');
  const blackMoves = analyzed.filter((m) => m.color === 'b');
  const avg = (arr: AnalyzedMove[]) =>
    arr.length === 0
      ? 100
      : Number((arr.reduce((sum, m) => sum + m.accuracy, 0) / arr.length).toFixed(1));

  return {
    whiteAccuracy: avg(whiteMoves),
    blackAccuracy: avg(blackMoves),
    moves: analyzed,
    evalSeries,
  };
}
