import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeartHandshake, RotateCcw, Target } from 'lucide-react-native';

import {
  ExerciseRenderer,
  type ExerciseSubmission,
} from '@/components/exercises/ExerciseRenderer';
import { AppText } from '@/components/ui/AppText';
import { TactileButton } from '@/components/ui/TactileButton';
import {
  getOpenMistakes,
  incrementMistakeWrongCount,
  resolveMistake,
  type PracticeMistake,
} from '@/db/mistakeBank';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export default function PracticeScreen() {
  const { colors } = useAppTheme();
  const { stats, preferences, refillHearts, refreshState } = useAppState();
  const isFocused = useIsFocused();
  const [mistakes, setMistakes] = useState<PracticeMistake[]>([]);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [answerState, setAnswerState] = useState<'correct' | 'wrong' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [queueError, setQueueError] = useState<string | null>(null);
  const answering = useRef(false);
  const activeMistake = mistakes[0];

  useEffect(() => {
    if (!isFocused) return;

    let active = true;
    const loadMistakes = async () => {
      try {
        const openMistakes = await getOpenMistakes();
        if (active) {
          setMistakes(openMistakes);
          setQueueError(null);
        }
      } catch (error) {
        if (active) {
          setQueueError(error instanceof Error ? error.message : 'Unable to load practice items.');
        }
      }
    };

    void loadMistakes();
    return () => {
      active = false;
    };
  }, [isFocused]);

  const handlePracticeAnswer = async (result: ExerciseSubmission) => {
    if (!activeMistake || answerState !== null || answering.current) return;
    answering.current = true;
    setQueueError(null);

    try {
      if (result.correct) {
        await resolveMistake(activeMistake.id);
        setMistakes((items) => items.filter((item) => item.id !== activeMistake.id));
        setAnswerState('correct');
        await refreshState();
      } else {
        await incrementMistakeWrongCount(activeMistake.id);
        setMistakes((items) =>
          items.map((item) =>
            item.id === activeMistake.id
              ? { ...item, wrongCount: item.wrongCount + 1 }
              : item
          )
        );
        setAnswerState('wrong');
      }
    } catch (error) {
      setQueueError(error instanceof Error ? error.message : 'Unable to update this practice item.');
    } finally {
      answering.current = false;
    }
  };

  const continuePractice = () => {
    setAnswerState(null);
    setAttempt(0);
    if (mistakes.length === 0) setPracticeOpen(false);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppText variant="display">Practice Hub</AppText>
        <AppText variant="body" muted>
          Retry missed lesson exercises offline. Scheduled reviews and chess puzzle practice are
          still being built.
        </AppText>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.row}>
            <Target size={22} color={colors.brandSecondary} />
            <AppText variant="subtitle" weight="bold">
              Mistake Bank ({stats.mistakeCount})
            </AppText>
          </View>
          <AppText variant="body" muted>
            Missed lesson exercises are saved locally. Correct retries clear them from this queue.
          </AppText>
          <TactileButton
            tone="secondary"
            label={stats.mistakeCount > 0 ? 'Practice Mistakes' : 'No Pending Mistakes Yet'}
            disabled={stats.mistakeCount === 0}
            onPress={() => {
              setPracticeOpen(true);
              setAnswerState(null);
              setAttempt(0);
            }}
            hapticsEnabled={preferences.hapticsEnabled}
          />
          {queueError ? (
            <AppText variant="caption" color={colors.heartCoral}>
              {queueError}
            </AppText>
          ) : null}
          {practiceOpen ? (
            <View style={styles.practiceSession}>
              <View style={styles.practiceHeader}>
                <AppText variant="label" weight="bold">
                  {activeMistake
                    ? `${activeMistake.courseId} • ${activeMistake.wrongCount} missed attempt(s)`
                    : 'Practice queue complete'}
                </AppText>
                <TactileButton
                  tone="neutral"
                  label="Close"
                  onPress={() => setPracticeOpen(false)}
                  hapticsEnabled={preferences.hapticsEnabled}
                />
              </View>
              {answerState === 'correct' ? (
                <>
                  <AppText variant="body">Correct. This item is cleared from your queue.</AppText>
                  <TactileButton
                    label={mistakes.length > 0 ? 'Next Mistake' : 'Finish Practice'}
                    onPress={continuePractice}
                    hapticsEnabled={preferences.hapticsEnabled}
                  />
                </>
              ) : activeMistake ? (
                <>
                  <ExerciseRenderer
                    key={`${activeMistake.id}-${attempt}`}
                    exercise={activeMistake.exercise}
                    simplifiedEnglish={preferences.simplifiedEnglish}
                    disabled={answerState === 'wrong'}
                    onSubmitAnswer={(result) => void handlePracticeAnswer(result)}
                  />
                  {answerState === 'wrong' ? (
                    <>
                      <AppText variant="body" color={colors.heartCoral}>
                        Not quite. The item stays in your queue; try again.
                      </AppText>
                      <TactileButton
                        label="Try Again"
                        onPress={() => {
                          setAnswerState(null);
                          setAttempt((value) => value + 1);
                        }}
                        hapticsEnabled={preferences.hapticsEnabled}
                      />
                    </>
                  ) : null}
                </>
              ) : (
                <AppText variant="body" muted>
                  No open mistakes. Complete a lesson to add more practice items.
                </AppText>
              )}
            </View>
          ) : null}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.row}>
            <HeartHandshake size={22} color={colors.heartCoral} />
            <AppText variant="subtitle" weight="bold">
              Refill Hearts ({stats.hearts}/5)
            </AppText>
          </View>
          <AppText variant="body" muted>
            Running low on hearts? Run a quick offline refresher anytime to restore hearts.
          </AppText>
          <TactileButton
            tone="primary"
            label="Practice to Refill Hearts"
            leftIcon={<RotateCcw size={18} color="#FFFFFF" />}
            onPress={() => void refillHearts(5)}
            hapticsEnabled={preferences.hapticsEnabled}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: Spacing.xl, gap: Spacing.lg },
  card: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  practiceSession: { gap: Spacing.md, paddingTop: Spacing.sm },
  practiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
});
