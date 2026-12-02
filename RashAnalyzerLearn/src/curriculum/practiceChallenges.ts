import type { Exercise } from './types';

export interface PracticeChallenge {
  id: string;
  courseId: string;
  courseTitle: string;
  exercise: Exercise;
}

export const PRACTICE_CHALLENGES: PracticeChallenge[] = [
  {
    id: 'challenge_math_linear',
    courseId: 'hyper_math',
    courseTitle: 'Hyper-Math',
    exercise: {
      id: 'challenge_math_linear',
      type: 'multiple_choice',
      prompt: 'Solve: 3(2x − 5) = 21',
      hint: 'Undo the multiplication by 3, then isolate x.',
      explanation: 'Divide by 3 to get 2x − 5 = 7, then x = 6.',
      difficulty: 3,
      options: [
        { id: 'a', label: '4' },
        { id: 'b', label: '5' },
        { id: 'c', label: '6' },
        { id: 'd', label: '8' },
      ],
      correctOptionId: 'c',
    },
  },
  {
    id: 'challenge_math_fractions',
    courseId: 'hyper_math',
    courseTitle: 'Hyper-Math',
    exercise: {
      id: 'challenge_math_fractions',
      type: 'multiple_choice',
      prompt: 'What is 5/6 ÷ 10/9?',
      hint: 'Keep, change, flip.',
      explanation: '5/6 × 9/10 = 45/60, which simplifies to 3/4.',
      difficulty: 3,
      options: [
        { id: 'a', label: '3/4' },
        { id: 'b', label: '4/3' },
        { id: 'c', label: '5/9' },
        { id: 'd', label: '15/16' },
      ],
      correctOptionId: 'a',
    },
  },
  {
    id: 'challenge_math_slope',
    courseId: 'hyper_math',
    courseTitle: 'Hyper-Math',
    exercise: {
      id: 'challenge_math_slope',
      type: 'multiple_choice',
      prompt: 'For y = −2x + 7, what is y when x = 4?',
      hint: 'Substitute 4 for x before simplifying.',
      explanation: 'y = −2(4) + 7 = −8 + 7 = −1.',
      difficulty: 3,
      options: [
        { id: 'a', label: '−1' },
        { id: 'b', label: '1' },
        { id: 'c', label: '7' },
        { id: 'd', label: '15' },
      ],
      correctOptionId: 'a',
    },
  },
  {
    id: 'challenge_cs_logic',
    courseId: 'csd',
    courseTitle: 'Computer Science',
    exercise: {
      id: 'challenge_cs_logic',
      type: 'multiple_choice',
      prompt: 'Which expression is equivalent to !(A || B)?',
      hint: 'Apply De Morgan’s law.',
      explanation: 'Negating an OR turns it into an AND of the negated terms.',
      difficulty: 3,
      options: [
        { id: 'a', label: '!A || !B' },
        { id: 'b', label: '!A && !B' },
        { id: 'c', label: 'A && B' },
        { id: 'd', label: 'A || !B' },
      ],
      correctOptionId: 'b',
    },
  },
  {
    id: 'challenge_cs_binary',
    courseId: 'csd',
    courseTitle: 'Computer Science',
    exercise: {
      id: 'challenge_cs_binary',
      type: 'multiple_choice',
      prompt: 'What is binary 101101 in decimal?',
      hint: 'Add the place values where the bit is 1.',
      explanation: '32 + 8 + 4 + 1 = 45.',
      difficulty: 3,
      options: [
        { id: 'a', label: '41' },
        { id: 'b', label: '43' },
        { id: 'c', label: '45' },
        { id: 'd', label: '53' },
      ],
      correctOptionId: 'c',
    },
  },
  {
    id: 'challenge_physics_distance',
    courseId: 'physics',
    courseTitle: 'Physics',
    exercise: {
      id: 'challenge_physics_distance',
      type: 'multiple_choice',
      prompt: 'A runner moves at 18 m/s for 25 s. How far do they travel?',
      hint: 'Distance = speed × time.',
      explanation: '18 × 25 = 450 metres.',
      difficulty: 3,
      options: [
        { id: 'a', label: '43 m' },
        { id: 'b', label: '450 m' },
        { id: 'c', label: '720 m' },
        { id: 'd', label: '1,800 m' },
      ],
      correctOptionId: 'b',
    },
  },
  {
    id: 'challenge_physics_acceleration',
    courseId: 'physics',
    courseTitle: 'Physics',
    exercise: {
      id: 'challenge_physics_acceleration',
      type: 'multiple_choice',
      prompt: 'Speed rises from 4 m/s to 16 m/s in 3 s. What is the acceleration?',
      hint: 'Acceleration = change in speed ÷ time.',
      explanation: '(16 − 4) ÷ 3 = 4 m/s².',
      difficulty: 3,
      options: [
        { id: 'a', label: '3 m/s²' },
        { id: 'b', label: '4 m/s²' },
        { id: 'c', label: '6 m/s²' },
        { id: 'd', label: '12 m/s²' },
      ],
      correctOptionId: 'b',
    },
  },
  {
    id: 'challenge_chess_opening',
    courseId: 'chess',
    courseTitle: 'Chess',
    exercise: {
      id: 'challenge_chess_opening',
      type: 'chess_move',
      prompt: 'Play a strong first move for White.',
      hint: 'Control the centre with a central pawn.',
      explanation: '1. e4 claims central space and opens lines for the queen and bishop.',
      difficulty: 3,
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      orientation: 'white',
      acceptedMovesUci: ['e2e4', 'd2d4'],
      hintArrow: { from: 'e2', to: 'e4' },
    },
  },
];
