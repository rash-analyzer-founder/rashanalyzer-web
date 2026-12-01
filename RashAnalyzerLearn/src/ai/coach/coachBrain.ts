import chessMotifs from '@/assets/ai/coach/chess-motifs.json';
import subjectHints from '@/assets/ai/coach/subject-hints.json';

const recentPhrases: string[] = [];
const ANTI_REPEAT_WINDOW = 5;

function pickNonRepeating(pool: string[]): string {
  const fresh = pool.filter((item) => !recentPhrases.includes(item));
  const source = fresh.length > 0 ? fresh : pool;
  const chosen = source[Math.floor(Math.random() * source.length)] ?? '';
  if (chosen) {
    recentPhrases.push(chosen);
    if (recentPhrases.length > ANTI_REPEAT_WINDOW) {
      recentPhrases.shift();
    }
  }
  return chosen;
}

export function getSubjectCoachLine(errorTag?: string, fallbackExplanation = ''): string {
  if (errorTag && errorTag in subjectHints) {
    const pool = subjectHints[errorTag as keyof typeof subjectHints];
    const line = pickNonRepeating(pool);
    if (line) return line;
  }
  return fallbackExplanation;
}

export function getChessMotifCoachLine(motif?: string, fallbackExplanation = ''): string {
  if (motif && motif in chessMotifs) {
    const pool = chessMotifs[motif as keyof typeof chessMotifs];
    const line = pickNonRepeating(pool);
    if (line) return line;
  }
  return fallbackExplanation;
}
