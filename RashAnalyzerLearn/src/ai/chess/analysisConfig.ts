export type MoveClassification =
  | 'book'
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

/**
 * Central tunable parameters for Chess Game Review.
 * Plug researched Win% / Accuracy constants here without touching gameReview.ts logic.
 */
export const ANALYSIS_CONFIG = {
  defaultOfflineDepth: 12,
  multiPvCount: 2,
  winProbSlope: 0.00368208,
  accuracyScale: 103.1668,
  accuracyDecay: 0.04354,
  accuracyOffset: 3.1669,

  thresholds: {
    bestMaxWinLoss: 0.5,
    excellentMaxWinLoss: 2.5,
    goodMaxWinLoss: 5.5,
    inaccuracyMaxWinLoss: 10.5,
    mistakeMaxWinLoss: 20.0,
    greatMinSecondBestGap: 12.0,
    brilliantMaxWinLoss: 2.0,
    brilliantMaxPreWinProb: 88.0,
    missPrevOpponentWinLoss: 12.0,
    missPlayerWinLoss: 8.0,
  },
} as const;
