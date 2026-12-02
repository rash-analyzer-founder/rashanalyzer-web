import type { LessonPage } from './blocks';

export type ExerciseType =
  | 'multiple_choice'
  | 'tap_to_match'
  | 'fill_blank'
  | 'formula_code_builder'
  | 'chess_move';

export interface BaseExercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  simplePrompt?: string;
  hint?: string;
  explanation: string;
  errorTagMap?: Record<string, string>;
  difficulty: 1 | 2 | 3;
}

export interface MultipleChoiceExercise extends BaseExercise {
  type: 'multiple_choice';
  options: {
    id: string;
    label: string;
    sublabel?: string;
  }[];
  correctOptionId: string;
}

export interface TapToMatchExercise extends BaseExercise {
  type: 'tap_to_match';
  pairs: {
    id: string;
    left: string;
    right: string;
  }[];
}

export interface FillBlankExercise extends BaseExercise {
  type: 'fill_blank';
  segments: ({ text: string } | { blankId: string })[];
  answers: Record<string, string>;
  wordBank: string[];
}

export interface FormulaCodeBuilderExercise extends BaseExercise {
  type: 'formula_code_builder';
  tokens: string[];
  distractors?: string[];
  separator?: ' ' | '\n' | '';
}

export interface ChessMoveExercise extends BaseExercise {
  type: 'chess_move';
  fen: string;
  orientation: 'white' | 'black';
  acceptedMovesUci: string[];
  hintArrow?: { from: string; to: string };
}

export type Exercise =
  | MultipleChoiceExercise
  | TapToMatchExercise
  | FillBlankExercise
  | FormulaCodeBuilderExercise
  | ChessMoveExercise;

export interface Lesson {
  id: string;
  title: string;
  xpReward: number;
  exercises: Exercise[];
  pages?: LessonPage[];
  activityKind?: 'lesson' | 'practical' | 'lightning_round' | 'final_review' | 'unit_review';
  timeLimitSeconds?: number;
}

export type UnitPathItemKind =
  | 'lesson'
  | 'practice'
  | 'challenge_mix'
  | 'weak_spot'
  | 'practical'
  | 'lightning_round'
  | 'final_review'
  | 'unit_review'
  | 'chest'
  | 'trophy';

export interface UnitPathItem {
  id: string;
  title: string;
  kind: UnitPathItemKind;
  lessonId?: string;
  afterLessonCount?: number;
  requiredLessonIds?: string[];
}

export interface Unit {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  shadowColor: string;
  lessons: Lesson[];
  path?: UnitPathItem[];
  chestEvery?: number;
}

export interface CourseSection {
  id: string;
  title: string;
  subtitle: string;
  unitIds: string[];
}

export interface Course {
  id: string;
  departmentNumber: number;
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  isFlagship: boolean;
  units: Unit[];
  sections?: CourseSection[];
}
