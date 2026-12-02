import type { Exercise } from '@/curriculum/types';
import { getDatabase } from './schema';

export interface PracticeMistake {
  id: string;
  courseId: string;
  exercise: Exercise;
  wrongCount: number;
  createdAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    isRecord(value) &&
    Object.values(value).every((entry) => typeof entry === 'string')
  );
}

function hasValidBaseFields(value: Record<string, unknown>): boolean {
  return (
    typeof value.id === 'string' &&
    typeof value.prompt === 'string' &&
    typeof value.explanation === 'string' &&
    (value.difficulty === 1 || value.difficulty === 2 || value.difficulty === 3) &&
    (value.simplePrompt === undefined || typeof value.simplePrompt === 'string') &&
    (value.hint === undefined || typeof value.hint === 'string') &&
    (value.errorTagMap === undefined || isStringRecord(value.errorTagMap))
  );
}

function isExercise(value: unknown): value is Exercise {
  if (!isRecord(value) || !hasValidBaseFields(value)) return false;

  switch (value.type) {
    case 'multiple_choice':
      return (
        typeof value.correctOptionId === 'string' &&
        Array.isArray(value.options) &&
        value.options.every(
          (option) =>
            isRecord(option) &&
            typeof option.id === 'string' &&
            typeof option.label === 'string' &&
            (option.sublabel === undefined || typeof option.sublabel === 'string')
        )
      );
    case 'tap_to_match':
      return (
        Array.isArray(value.pairs) &&
        value.pairs.every(
          (pair) =>
            isRecord(pair) &&
            typeof pair.id === 'string' &&
            typeof pair.left === 'string' &&
            typeof pair.right === 'string'
        )
      );
    case 'fill_blank':
      return (
        Array.isArray(value.segments) &&
        value.segments.every(
          (segment) =>
            isRecord(segment) &&
            ((typeof segment.text === 'string' && segment.blankId === undefined) ||
              (typeof segment.blankId === 'string' && segment.text === undefined))
        ) &&
        isStringRecord(value.answers) &&
        Array.isArray(value.wordBank) &&
        value.wordBank.every((word) => typeof word === 'string')
      );
    case 'formula_code_builder':
      return (
        Array.isArray(value.tokens) &&
        value.tokens.every((token) => typeof token === 'string') &&
        (value.distractors === undefined ||
          (Array.isArray(value.distractors) &&
            value.distractors.every((token) => typeof token === 'string'))) &&
        (value.separator === undefined ||
          value.separator === ' ' ||
          value.separator === '\n' ||
          value.separator === '')
      );
    case 'chess_move':
      return (
        typeof value.fen === 'string' &&
        (value.orientation === 'white' || value.orientation === 'black') &&
        Array.isArray(value.acceptedMovesUci) &&
        value.acceptedMovesUci.every((move) => typeof move === 'string') &&
        (value.hintArrow === undefined ||
          (isRecord(value.hintArrow) &&
            typeof value.hintArrow.from === 'string' &&
            typeof value.hintArrow.to === 'string'))
      );
    default:
      return false;
  }
}

export async function recordLessonMistake(params: {
  lessonId: string;
  courseId: string;
  exercise: Exercise;
}): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO mistake_bank (id, source_type, course_id, exercise_json, wrong_count, resolved, created_at)
     VALUES (?, 'lesson', ?, ?, 1, 0, ?)
     ON CONFLICT(id) DO UPDATE SET
       wrong_count = wrong_count + 1,
       resolved = 0`,
    [
      `lesson:${params.lessonId}:${params.exercise.id}`,
      params.courseId,
      JSON.stringify(params.exercise),
      new Date().toISOString(),
    ]
  );
}

export async function getOpenMistakes(): Promise<PracticeMistake[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    course_id: string;
    exercise_json: string;
    wrong_count: number;
    created_at: string;
  }>(
    `SELECT id, course_id, exercise_json, wrong_count, created_at
     FROM mistake_bank
    WHERE resolved = 0 AND source_type = 'lesson'
     ORDER BY created_at ASC`
  );

  return rows.map((row) => {
    const exercise: unknown = JSON.parse(row.exercise_json);
    if (!isExercise(exercise)) {
      throw new Error(`Saved practice item ${row.id} is not a valid lesson exercise.`);
    }
    return {
      id: row.id,
      courseId: row.course_id,
      exercise,
      wrongCount: row.wrong_count,
      createdAt: row.created_at,
    };
  });
}

export async function incrementMistakeWrongCount(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE mistake_bank SET wrong_count = wrong_count + 1 WHERE id = ? AND resolved = 0`,
    [id]
  );
}

export async function resolveMistake(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`UPDATE mistake_bank SET resolved = 1 WHERE id = ?`, [id]);
}
