export function calculateAccuracyXp(baseXp: number, accuracy: number): number {
  const boundedBaseXp = Math.max(1, Math.min(50, Math.round(baseXp)));
  const boundedAccuracy = Number.isFinite(accuracy) ? Math.max(0, Math.min(1, accuracy)) : 0;
  return Math.round(boundedBaseXp * (0.75 + boundedAccuracy * 0.25));
}
