import type { Course, Lesson } from './types';

export const COURSES: Course[] = [
  {
    id: 'hyper_math',
    departmentNumber: 1,
    title: 'Math (Hyper-Math)',
    shortTitle: 'Hyper-Math',
    description: 'RashAnalyzer Hyper-Math foundations from number systems to calculus.',
    accentColor: '#22C55E',
    isFlagship: true,
    units: [
      {
        id: 'hm_u1',
        title: 'Unit 1: Signs & Order of Operations',
        subtitle: 'Master negatives, PEMDAS, and equation balance',
        color: '#22C55E',
        shadowColor: '#15803D',
        lessons: [
          {
            id: 'hm_u1_l1',
            title: 'Order of Operations',
            xpReward: 15,
            exercises: [
              {
                id: 'hm_1',
                type: 'multiple_choice',
                prompt: 'Evaluate: 3 + 4 × 2',
                simplePrompt: 'Which answer is right for 3 + 4 × 2? (Multiply first!)',
                hint: 'Multiplication happens before addition.',
                explanation: '4 × 2 = 8 first, then 3 + 8 = 11.',
                errorTagMap: { opt_14: 'order_of_ops' },
                difficulty: 1,
                options: [
                  { id: 'opt_14', label: '14' },
                  { id: 'opt_11', label: '11' },
                  { id: 'opt_10', label: '10' },
                  { id: 'opt_24', label: '24' },
                ],
                correctOptionId: 'opt_11',
              },
              {
                id: 'hm_2',
                type: 'tap_to_match',
                prompt: 'Match each expression to its value',
                explanation: 'Parentheses and exponents always evaluate before addition.',
                difficulty: 1,
                pairs: [
                  { id: 'p1', left: '2 × (3 + 4)', right: '14' },
                  { id: 'p2', left: '3² + 1', right: '10' },
                  { id: 'p3', left: '-4 × -3', right: '12' },
                ],
              },
              {
                id: 'hm_3',
                type: 'fill_blank',
                prompt: 'Complete the rule for negative signs',
                explanation: 'Multiplying two negative numbers produces a positive result.',
                difficulty: 1,
                segments: [
                  { text: 'A negative times a negative gives a ' },
                  { blankId: 'b1' },
                  { text: ' number.' },
                ],
                answers: { b1: 'positive' },
                wordBank: ['positive', 'negative', 'zero'],
              },
              {
                id: 'hm_4',
                type: 'formula_code_builder',
                prompt: 'Arrange the steps to solve 2x + 4 = 10',
                explanation: 'Subtract 4 from both sides first, then divide by 2.',
                difficulty: 2,
                tokens: ['2x + 4 = 10', '2x = 6', 'x = 3'],
                distractors: ['2x = 14'],
                separator: '\n',
              },
            ],
          },
          {
            id: 'hm_u1_l2',
            title: 'Negative Numbers & Powers',
            xpReward: 20,
            exercises: [
              {
                id: 'hm_5',
                type: 'multiple_choice',
                prompt: 'What is (-2)³?',
                simplePrompt: 'Multiply -2 × -2 × -2.',
                explanation: '(-2) × (-2) = +4, and 4 × (-2) = -8.',
                errorTagMap: { opt_8: 'sign_error' },
                difficulty: 1,
                options: [
                  { id: 'opt_8', label: '8' },
                  { id: 'opt_neg8', label: '-8' },
                  { id: 'opt_neg6', label: '-6' },
                ],
                correctOptionId: 'opt_neg8',
              },
            ],
          },
        ],
      },
      {
        id: 'hm_u2',
        title: 'Unit 2: Linear Equations & Ratios',
        subtitle: 'Solve variables, slopes, and proportions',
        color: '#0EA5E9',
        shadowColor: '#0369A1',
        lessons: [
          {
            id: 'hm_u2_l1',
            title: 'Isolating x',
            xpReward: 20,
            exercises: [
              {
                id: 'hm_6',
                type: 'multiple_choice',
                prompt: 'If 5x - 5 = 20, what is x?',
                explanation: 'Add 5 to get 5x = 25, then divide by 5 to get x = 5.',
                difficulty: 1,
                options: [
                  { id: 'a', label: '3' },
                  { id: 'b', label: '4' },
                  { id: 'c', label: '5' },
                ],
                correctOptionId: 'c',
              },
            ],
          },
          {
            id: 'hm_u2_l2',
            title: 'Interactive Slope Explorer',
            xpReward: 20,
            exercises: [],
            pages: [
              {
                id: 'hm_slope_p1',
                title: 'Explore slope and intercept',
                vars: { m: 1, b: 0 },
                blocks: [
                  {
                    id: 'hm_slope_coach',
                    type: 'coach',
                    mood: 'thinking',
                    voice: false,
                    text: 'Slide m to tilt the line. Every step right changes y by {{m}}.',
                  },
                  { id: 'hm_slope_equation', type: 'equation', expr: 'y = {{m}}x + {{b}}' },
                  {
                    id: 'hm_slope_graph',
                    type: 'graph',
                    fn: 'm * x + b',
                    xRange: [-6, 6],
                    yRange: [-6, 6],
                    targetPoint: [2, 6],
                  },
                  {
                    id: 'hm_slope_sliders',
                    type: 'sliders',
                    controls: [
                      { var: 'm', label: 'Slope (m)', min: -3, max: 4, step: 1 },
                      { var: 'b', label: 'Intercept (b)', min: -4, max: 4, step: 1 },
                    ],
                  },
                  {
                    id: 'hm_slope_assertion',
                    type: 'var_assertion',
                    prompt: 'Adjust m and b so the line passes through (2, 6) with slope 2.',
                    equals: { m: 2, b: 2 },
                    explanation: 'When m = 2 and b = 2, y = 2(2) + 2 = 6!',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'csd',
    departmentNumber: 2,
    title: 'Computer Science (CSD)',
    shortTitle: 'CS & Code',
    description: 'Binary, logic, algorithms, Python/TypeScript, and data structures.',
    accentColor: '#0EA5E9',
    isFlagship: true,
    units: [
      {
        id: 'csd_u1',
        title: 'Unit 1: Binary & Logic',
        subtitle: 'Bits, bytes, and boolean conditions',
        color: '#0EA5E9',
        shadowColor: '#0369A1',
        lessons: [
          {
            id: 'csd_u1_l1',
            title: 'Bits & Binary',
            xpReward: 15,
            exercises: [
              {
                id: 'csd_1',
                type: 'multiple_choice',
                prompt: 'What is binary 1010 in decimal?',
                explanation: '1×8 + 0×4 + 1×2 + 0×1 = 10.',
                difficulty: 1,
                options: [
                  { id: 'a', label: '8' },
                  { id: 'b', label: '10' },
                  { id: 'c', label: '12' },
                ],
                correctOptionId: 'b',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'physics',
    departmentNumber: 3,
    title: 'Physics',
    shortTitle: 'Physics',
    description: 'Motion, forces, optics (Laslink prep), and circuits (Robosa prep).',
    accentColor: '#8B5CF6',
    isFlagship: true,
    units: [
      {
        id: 'phy_u1',
        title: 'Unit 1: Units & Kinematics',
        subtitle: 'Speed, velocity, and SI measurement',
        color: '#8B5CF6',
        shadowColor: '#6D28D9',
        lessons: [
          {
            id: 'phy_u1_l1',
            title: 'Velocity Basics',
            xpReward: 15,
            exercises: [
              {
                id: 'phy_1',
                type: 'multiple_choice',
                prompt: 'A Robosa drone travels 120 meters in 4 seconds. What is its average speed?',
                explanation: 'Speed = Distance / Time = 120 m / 4 s = 30 m/s.',
                errorTagMap: { a: 'unit_mismatch' },
                difficulty: 1,
                options: [
                  { id: 'a', label: '480 m/s' },
                  { id: 'b', label: '30 m/s' },
                  { id: 'c', label: '124 m/s' },
                ],
                correctOptionId: 'b',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'chess',
    departmentNumber: 0,
    title: 'Chess & Tactics',
    shortTitle: 'Chess',
    description: 'Master piece moves, forks, pins, endgames, and analyze your games.',
    accentColor: '#16A34A',
    isFlagship: true,
    units: [
      {
        id: 'ch_u1',
        title: 'Unit 1: Opening & Tactics',
        subtitle: 'Piece safety, forks, and checkmate patterns',
        color: '#16A34A',
        shadowColor: '#14532D',
        lessons: [
          {
            id: 'ch_u1_l1',
            title: 'Find the Mate in 1',
            xpReward: 20,
            exercises: [
              {
                id: 'ch_1',
                type: 'chess_move',
                prompt: 'White to move — deliver checkmate in one move!',
                simplePrompt: 'Move your Queen to trap the Black King.',
                hint: 'Look at the f7 square with your Queen and Bishop.',
                explanation: 'Qxf7# is checkmate! The Bishop on c4 protects the Queen.',
                difficulty: 1,
                fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
                orientation: 'white',
                acceptedMovesUci: ['h5f7'],
                hintArrow: { from: 'h5', to: 'f7' },
              },
            ],
          },
          {
            id: 'ch_u1_l2',
            title: 'Double Bishop Checkmate',
            xpReward: 20,
            exercises: [],
            pages: [
              {
                id: 'ch_double_bishop_p1',
                title: 'Coordinate two bishops',
                vars: { step: 0 },
                blocks: [
                  {
                    id: 'ch_double_bishop_coach',
                    type: 'coach',
                    mood: 'happy',
                    voice: true,
                    text: 'Two bishops slice diagonal corridors together to drive the lone king to the corner!',
                  },
                  {
                    id: 'ch_double_bishop_board',
                    type: 'chess_board',
                    mode: 'demo',
                    stepVar: 'step',
                    fens: [
                      '5B1k/5K2/6B1/8/8/8/8/8 w - - 0 1',
                      '7k/5KB1/6B1/8/8/8/8/8 b - - 1 1',
                    ],
                    arrows: [{ from: 'f8', to: 'g7' }],
                  },
                  {
                    id: 'ch_double_bishop_sliders',
                    type: 'sliders',
                    controls: [{ var: 'step', label: 'Move Step', min: 0, max: 1, step: 1 }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  { id: 'data', departmentNumber: 4, title: 'Data Analysis', shortTitle: 'Data', description: 'Statistics, charts, and signals.', accentColor: '#06B6D4', isFlagship: false, units: [] },
  { id: 'chemistry', departmentNumber: 5, title: 'Chemistry', shortTitle: 'Chemistry', description: 'Atoms, bonding, and reactions.', accentColor: '#F59E0B', isFlagship: false, units: [] },
  { id: 'biochem', departmentNumber: 6, title: 'Biochemistry', shortTitle: 'Biochem', description: 'Biomolecules, enzymes, and metabolism.', accentColor: '#10B981', isFlagship: false, units: [] },
  { id: 'bio_neuro', departmentNumber: 7, title: 'Biology & Neuroscience', shortTitle: 'Bio & Neuro', description: 'Cells, genetics, and neurons.', accentColor: '#EC4899', isFlagship: false, units: [] },
  { id: 'linguistics', departmentNumber: 8, title: 'Linguistics & Grammar', shortTitle: 'Grammar', description: 'Scientific English and sentence structure.', accentColor: '#6366F1', isFlagship: false, units: [] },
  { id: 'art', departmentNumber: 9, title: 'Art & Design', shortTitle: 'Art', description: 'Color, perspective, and composition.', accentColor: '#F43F5E', isFlagship: false, units: [] },
  { id: 'media', departmentNumber: 10, title: 'Media', shortTitle: 'Media', description: 'Storytelling, audio, and visual media.', accentColor: '#A855F7', isFlagship: false, units: [] },
  { id: 'history', departmentNumber: 11, title: 'History', shortTitle: 'History', description: 'Scientific and computing milestones.', accentColor: '#D97706', isFlagship: false, units: [] },
  { id: 'geo', departmentNumber: 12, title: 'Geography & Geology', shortTitle: 'Geography', description: 'Earth systems, mapping, and climate.', accentColor: '#14B8A6', isFlagship: false, units: [] },
];

export function getCourseById(courseId: string): Course {
  return COURSES.find((c) => c.id === courseId) ?? COURSES[0];
}

export function findLessonById(lessonId: string): { course: Course; lesson: Lesson } | null {
  for (const course of COURSES) {
    for (const unit of course.units) {
      const lesson = unit.lessons.find((l) => l.id === lessonId);
      if (lesson) return { course, lesson };
    }
  }
  return null;
}
