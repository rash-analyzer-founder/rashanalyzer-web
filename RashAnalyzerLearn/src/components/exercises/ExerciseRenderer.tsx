import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChessBoard } from '@/components/chess/ChessBoard';
import { AppText } from '@/components/ui/AppText';
import type { Exercise } from '@/curriculum/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export interface ExerciseSubmission {
  correct: boolean;
  errorTag?: string;
}

export interface ExerciseRendererProps {
  exercise: Exercise;
  simplifiedEnglish: boolean;
  showHintArrow?: boolean;
  disabled?: boolean;
  onSubmitAnswer: (result: ExerciseSubmission) => void;
}

export function ExerciseRenderer({
  exercise,
  simplifiedEnglish,
  showHintArrow = false,
  disabled = false,
  onSubmitAnswer,
}: ExerciseRendererProps) {
  const promptText =
    simplifiedEnglish && exercise.simplePrompt ? exercise.simplePrompt : exercise.prompt;

  return (
    <View style={styles.container}>
      <AppText variant="title">{promptText}</AppText>

      {exercise.type === 'multiple_choice' && (
        <MultipleChoiceBlock exercise={exercise} disabled={disabled} onSubmit={onSubmitAnswer} />
      )}

      {exercise.type === 'tap_to_match' && (
        <TapToMatchBlock exercise={exercise} disabled={disabled} onSubmit={onSubmitAnswer} />
      )}

      {exercise.type === 'fill_blank' && (
        <FillBlankBlock exercise={exercise} disabled={disabled} onSubmit={onSubmitAnswer} />
      )}

      {exercise.type === 'formula_code_builder' && (
        <FormulaBuilderBlock exercise={exercise} disabled={disabled} onSubmit={onSubmitAnswer} />
      )}

      {exercise.type === 'chess_move' && (
        <View style={styles.chessWrap}>
          <ChessBoard
            fen={exercise.fen}
            orientation={exercise.orientation}
            interactive={!disabled}
            highlightSquares={showHintArrow ? exercise.hintArrow : undefined}
            onMoveUci={(uci) => {
              const correct = exercise.acceptedMovesUci.includes(uci);
              onSubmitAnswer({ correct });
            }}
          />
          <AppText variant="caption" muted style={styles.centerHint}>
            Tap a piece, then tap its destination square.
          </AppText>
        </View>
      )}
    </View>
  );
}

function MultipleChoiceBlock({
  exercise,
  disabled,
  onSubmit,
}: {
  exercise: Extract<Exercise, { type: 'multiple_choice' }>;
  disabled: boolean;
  onSubmit: (res: ExerciseSubmission) => void;
}) {
  const { colors } = useAppTheme();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <View style={styles.stack}>
      {exercise.options.map((opt) => {
        const active = selected === opt.id;
        return (
          <Pressable
            key={opt.id}
            disabled={disabled}
            onPress={() => {
              setSelected(opt.id);
              onSubmit({
                correct: opt.id === exercise.correctOptionId,
                errorTag: exercise.errorTagMap?.[opt.id],
              });
            }}
            style={[
              styles.optionTile,
              {
                backgroundColor: active ? colors.bgElevated : colors.bgSurface,
                borderColor: active ? colors.brandSecondary : colors.borderSubtle,
              },
            ]}
          >
            <AppText variant="subtitle" weight="semibold">
              {opt.label}
            </AppText>
            {opt.sublabel ? (
              <AppText variant="caption" muted>
                {opt.sublabel}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function TapToMatchBlock({
  exercise,
  disabled,
  onSubmit,
}: {
  exercise: Extract<Exercise, { type: 'tap_to_match' }>;
  disabled: boolean;
  onSubmit: (res: ExerciseSubmission) => void;
}) {
  const { colors } = useAppTheme();
  const [leftPick, setLeftPick] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);

  const shuffledRight = useMemo(
    () => [...exercise.pairs].sort((a, b) => a.right.localeCompare(b.right)),
    [exercise.pairs]
  );

  const handleRightPick = (pairId: string) => {
    if (!leftPick || disabled) return;
    if (leftPick === pairId) {
      const next = [...matchedIds, pairId];
      setMatchedIds(next);
      setLeftPick(null);
      if (next.length === exercise.pairs.length) {
        onSubmit({ correct: true });
      }
    } else {
      setLeftPick(null);
      onSubmit({ correct: false });
    }
  };

  return (
    <View style={styles.matchColumns}>
      <View style={styles.matchCol}>
        {exercise.pairs.map((p) => {
          const done = matchedIds.includes(p.id);
          const active = leftPick === p.id;
          return (
            <Pressable
              key={p.id}
              disabled={done || disabled}
              onPress={() => setLeftPick(p.id)}
              style={[
                styles.matchCard,
                {
                  backgroundColor: done
                    ? colors.successBg
                    : active
                      ? colors.bgElevated
                      : colors.bgSurface,
                  borderColor: done
                    ? colors.brandPrimary
                    : active
                      ? colors.brandSecondary
                      : colors.borderSubtle,
                },
              ]}
            >
              <AppText variant="label">{p.left}</AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.matchCol}>
        {shuffledRight.map((p) => {
          const done = matchedIds.includes(p.id);
          return (
            <Pressable
              key={p.id}
              disabled={done || disabled}
              onPress={() => handleRightPick(p.id)}
              style={[
                styles.matchCard,
                {
                  backgroundColor: done ? colors.successBg : colors.bgSurface,
                  borderColor: done ? colors.brandPrimary : colors.borderSubtle,
                },
              ]}
            >
              <AppText variant="label">{p.right}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function FillBlankBlock({
  exercise,
  disabled,
  onSubmit,
}: {
  exercise: Extract<Exercise, { type: 'fill_blank' }>;
  disabled: boolean;
  onSubmit: (res: ExerciseSubmission) => void;
}) {
  const { colors } = useAppTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const firstBlankId = Object.keys(exercise.answers)[0];

  return (
    <View style={styles.stack}>
      <View
        style={[
          styles.sentenceBox,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
        ]}
      >
        <AppText variant="subtitle">
          {exercise.segments
            .map((seg) => ('text' in seg ? seg.text : `[ ${picked ?? '____'} ]`))
            .join('')}
        </AppText>
      </View>
      <View style={styles.chipRow}>
        {exercise.wordBank.map((word) => {
          const active = picked === word;
          return (
            <Pressable
              key={word}
              disabled={disabled}
              onPress={() => {
                setPicked(word);
                onSubmit({ correct: word === exercise.answers[firstBlankId] });
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.bgElevated : colors.bgSurface,
                  borderColor: active ? colors.brandSecondary : colors.borderSubtle,
                },
              ]}
            >
              <AppText variant="label">{word}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function FormulaBuilderBlock({
  exercise,
  disabled,
  onSubmit,
}: {
  exercise: Extract<Exercise, { type: 'formula_code_builder' }>;
  disabled: boolean;
  onSubmit: (res: ExerciseSubmission) => void;
}) {
  const { colors } = useAppTheme();
  const [chosen, setChosen] = useState<string[]>([]);
  const pool = useMemo(
    () => [...exercise.tokens, ...(exercise.distractors ?? [])].sort(),
    [exercise.distractors, exercise.tokens]
  );

  const toggleToken = (token: string) => {
    if (disabled) return;
    const next = chosen.includes(token)
      ? chosen.filter((t) => t !== token)
      : [...chosen, token];
    setChosen(next);
    if (next.length === exercise.tokens.length) {
      const correct = next.every((val, idx) => val === exercise.tokens[idx]);
      onSubmit({ correct });
    }
  };

  return (
    <View style={styles.stack}>
      <View
        style={[
          styles.sentenceBox,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
        ]}
      >
        {chosen.length === 0 ? (
          <AppText variant="caption" muted>
            Tap steps in the correct order below...
          </AppText>
        ) : (
          chosen.map((line, idx) => (
            <AppText key={`${line}-${idx}`} variant="label">
              {idx + 1}. {line}
            </AppText>
          ))
        )}
      </View>
      <View style={styles.chipRow}>
        {pool.map((token) => {
          const active = chosen.includes(token);
          return (
            <Pressable
              key={token}
              disabled={disabled}
              onPress={() => toggleToken(token)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.brandSecondary : colors.bgSurface,
                  borderColor: active ? colors.brandSecondaryShadow : colors.borderSubtle,
                },
              ]}
            >
              <AppText variant="label" color={active ? '#FFFFFF' : colors.textPrimary}>
                {token}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.lg },
  stack: { gap: Spacing.md },
  optionTile: {
    minHeight: 56,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  matchColumns: { flexDirection: 'row', gap: Spacing.md },
  matchCol: { flex: 1, gap: Spacing.sm },
  matchCard: {
    minHeight: 54,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sentenceBox: {
    borderRadius: Radii.md,
    borderWidth: 2,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    minHeight: 46,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
  },
  chessWrap: { gap: Spacing.sm },
  centerHint: { textAlign: 'center' },
});
