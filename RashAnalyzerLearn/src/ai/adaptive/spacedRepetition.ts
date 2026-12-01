export interface ReviewScheduleInput {
  accuracy: number;
  previousEase: number;
  completions: number;
  now?: Date;
}

export interface ReviewScheduleOutput {
  nextReviewAt: string;
  nextEase: number;
}

/**
 * Lightweight offline SM-2 style scheduler for Duolingo-style Practice tab resurfacing.
 */
export function computeNextReviewSchedule({
  accuracy,
  previousEase,
  completions,
  now = new Date(),
}: ReviewScheduleInput): ReviewScheduleOutput {
  const quality = accuracy >= 0.9 ? 5 : accuracy >= 0.75 ? 4 : accuracy >= 0.5 ? 3 : 2;
  const nextEase = Math.max(
    1.3,
    previousEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  let days = 1;
  if (quality < 3) {
    days = 0.5;
  } else if (completions <= 1) {
    days = 1;
  } else if (completions === 2) {
    days = 3;
  } else {
    days = Math.round(3 * Math.pow(nextEase, completions - 2));
  }

  const nextDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return {
    nextReviewAt: nextDate.toISOString(),
    nextEase: Number(nextEase.toFixed(2)),
  };
}
