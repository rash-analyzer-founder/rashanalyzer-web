export type PageVarValue = number | string | boolean;
export type PageVars = Record<string, PageVarValue>;

export type BlockType =
  | 'coach'
  | 'text'
  | 'equation'
  | 'graph'
  | 'sliders'
  | 'chess_board'
  | 'code_trace'
  | 'var_assertion'
  | 'mcq'
  | 'custom';

export interface BaseBlock {
  id: string;
  type: BlockType;
  visibleIfVar?: { key: string; equals: PageVarValue };
}

export interface CoachBlock extends BaseBlock {
  type: 'coach';
  mood: 'neutral' | 'happy' | 'thinking' | 'warning';
  /** Supports {{var}} interpolation from the page's shared vars. */
  text: string;
  /** When false, coach renders silently unless user explicitly taps Read Aloud. */
  voice: boolean;
  autoSpeak?: boolean;
}

export interface TextBlock extends BaseBlock {
  type: 'text';
  tone?: 'neutral' | 'tip' | 'warning';
  text: string;
}

export interface EquationBlock extends BaseBlock {
  type: 'equation';
  /** Supports {{var}} interpolation, e.g. "y = {{m}}x + {{b}}" */
  expr: string;
  caption?: string;
}

export interface GraphBlock extends BaseBlock {
  type: 'graph';
  /** Simple linear/quadratic expression using x and page vars, e.g. "m * x + b" */
  fn: string;
  xRange: [number, number];
  yRange: [number, number];
  targetPoint?: [number, number];
}

export interface SliderControlSpec {
  var: string;
  label: string;
  min: number;
  max: number;
  step: number;
}

export interface SlidersBlock extends BaseBlock {
  type: 'sliders';
  controls: SliderControlSpec[];
}

export interface ChessBoardBlock extends BaseBlock {
  type: 'chess_board';
  mode: 'demo' | 'puzzle';
  /** For mode='demo', indexes into fens[] using page vars[stepVar]. */
  stepVar?: string;
  fens: string[];
  orientation?: 'white' | 'black';
  acceptedMovesUci?: string[];
  arrows?: { from: string; to: string }[];
}

export interface CodeTraceBlock extends BaseBlock {
  type: 'code_trace';
  language: 'python' | 'ts' | 'pseudocode';
  lines: string[];
  stepVar?: string;
  activeLineByStep?: number[];
}

export interface VarAssertionBlock extends BaseBlock {
  type: 'var_assertion';
  prompt: string;
  equals: PageVars;
  explanation: string;
}

export interface McqBlock extends BaseBlock {
  type: 'mcq';
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export interface CustomBlock extends BaseBlock {
  type: 'custom';
  componentKey: string;
  props: Record<string, unknown>;
}

export type LessonBlock =
  | CoachBlock
  | TextBlock
  | EquationBlock
  | GraphBlock
  | SlidersBlock
  | ChessBoardBlock
  | CodeTraceBlock
  | VarAssertionBlock
  | McqBlock
  | CustomBlock;

export interface LessonPage {
  id: string;
  title?: string;
  vars: PageVars;
  blocks: LessonBlock[];
}

/**
 * Replaces {{varName}} tokens in block strings with live values from PageVars.
 */
export function interpolateVars(template: string, vars: PageVars): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = vars[key];
    return value !== undefined ? String(value) : `{{${key}}}`;
  });
}
