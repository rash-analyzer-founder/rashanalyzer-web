import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brain, HeartHandshake, HeartPulse, RotateCcw } from 'lucide-react-native';

import {
  ExerciseRenderer,
  type ExerciseSubmission,
} from '@/components/exercises/ExerciseRenderer';
import { AppText } from '@/components/ui/AppText';
import { TactileButton } from '@/components/ui/TactileButton';
import { PRACTICE_CHALLENGES, type PracticeChallenge } from '@/curriculum/practiceChallenges';
import {
  getOpenMistakes,
  incrementMistakeWrongCount,
  recordLessonMistake,
  resolveMistake,
  type PracticeMistake,
} from '@/db/mistakeBank';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

type PracticeEntry =
  | { kind: 'challenge'; challenge: PracticeChallenge }
  | { kind: 'weak_spot'; mistake: PracticeMistake };

function createMixedQueue(mistakes: PracticeMistake[]): PracticeEntry[] {
  const challengeIds = new Set(PRACTICE_CHALLENGES.map((challenge) => challenge.id));
  const weakSpots = mistakes
    .filter((mistake) => !challengeIds.has(mistake.exercise.id))
    .slice(0, 3);
  const queue: PracticeEntry[] = [];
  let weakSpotIndex = 0;

  PRACTICE_CHALLENGES.forEach((challenge, index) => {
    queue.push({ kind: 'challenge', challenge });
    if ((index + 1) % 2 === 0 && weakSpotIndex < weakSpots.length) {
      queue.push({ kind: 'weak_spot', mistake: weakSpots[weakSpotIndex] });
      weakSpotIndex += 1;
    }
  });

  return queue;
}

export default function PracticeScreen() {
  const { colors } = useAppTheme();
  const { stats, preferences, refillHearts, refreshState } = useAppState();
  const isFocused = useIsFocused();
  const [mistakes, setMistakes] = useState<PracticeMistake[]>([]);
  const [session, setSession] = useState<PracticeEntry[]>([]);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [answerState, setAnswerState] = useState<'correct' | 'wrong' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [queueError, setQueueError] = useState<string | null>(null);
  const answering = useRef(false);
  const activeEntry = session[sessionIndex];
  const isSessionComplete = sessionOpen && session.length > 0 && !activeEntry;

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

  const startMixedSession = () => {
    setSession(createMixedQueue(mistakes));
    setSessionIndex(0);
    setAnswerState(null);
    setAttempt(0);
    setSessionOpen(true);
    setQueueError(null);
  };

  const startWeakSpotReview = () => {
    setSession(mistakes.map((mistake) => ({ kind: 'weak_spot', mistake })));
    setSessionIndex(0);
    setAnswerState(null);
    setAttempt(0);
    setSessionOpen(true);
    setQueueError(null);
  };

  const handlePracticeAnswer = async (result: ExerciseSubmission) => {
    if (!activeEntry || answerState !== null || answering.current) return;
    answering.current = true;
    setQueueError(null);

    try {
      if (activeEntry.kind === 'weak_spot') {
        if (result.correct) {
          await resolveMistake(activeEntry.mistake.id);
          setMistakes((items) => items.filter((item) => item.id !== activeEntry.mistake.id));
          await refreshState();
        } else {
          await incrementMistakeWrongCount(activeEntry.mistake.id);
          setMistakes((items) =>
            items.map((item) =>
              item.id === activeEntry.mistake.id
                ? { ...item, wrongCount: item.wrongCount + 1 }
                : item
            )
          );
        }
      } else if (result.correct) {
        const relatedMistake = mistakes.find(
          (mistake) => mistake.exercise.id === activeEntry.challenge.id
        );
        if (relatedMistake) {
          await resolveMistake(relatedMistake.id);
          setMistakes((items) => items.filter((item) => item.id !== relatedMistake.id));
          await refreshState();
        }
      } else {
        await recordLessonMistake({
          lessonId: 'practice_challenges',
          courseId: activeEntry.challenge.courseId,
          exercise: activeEntry.challenge.exercise,
        });
        setMistakes(await getOpenMistakes());
        await refreshState();
      }

      setAnswerState(result.correct ? 'correct' : 'wrong');
    } catch (error) {
      setQueueError(error instanceof Error ? error.message : 'Unable to update this practice item.');
    } finally {
      answering.current = false;
    }
  };

  const continuePractice = () => {
    setAnswerState(null);
    setAttempt(0);
    setSessionIndex((index) => index + 1);
  };

  const activeCourseLabel =
    activeEntry?.kind === 'challenge'
      ? activeEntry.challenge.courseTitle
      : activeEntry?.kind === 'weak_spot'
        ? `Weak spot · ${activeEntry.mistake.courseId}`
        : '';
  const activeExercise =
    activeEntry?.kind === 'challenge'
      ? activeEntry.challenge.exercise
      : activeEntry?.kind === 'weak_spot'
        ? activeEntry.mistake.exercise
        : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppText variant="display">Practice</AppText>
        <AppText variant="body" muted>
          Stretch your skills with tough questions and revisit the things that need another look.
        </AppText>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.row}>
            <Brain size={22} color={colors.brandSecondary} />
            <AppText variant="subtitle" weight="bold">Challenge Mix</AppText>
          </View>
          <AppText variant="body" muted>
            A varied set of harder questions, with a few of your weak spots mixed in.
          </AppText>
          <TactileButton
            label="Start mixed practice"
            onPress={startMixedSession}
            hapticsEnabled={preferences.hapticsEnabled}
          />
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.row}>
            <HeartPulse size={22} color={colors.heartCoral} />
            <AppText variant="subtitle" weight="bold">
              Weak Spots ({mistakes.length})
            </AppText>
          </View>
          <AppText variant="body" muted>
            Questions you missed are saved here until you get them right.
          </AppText>
          <TactileButton
            tone="secondary"
            label={mistakes.length > 0 ? 'Review weak spots' : 'No weak spots to review'}
            disabled={mistakes.length === 0}
            onPress={startWeakSpotReview}
            hapticsEnabled={preferences.hapticsEnabled}
          />
        </View>

        {queueError ? (
          <AppText variant="caption" color={colors.heartCoral}>
            {queueError}
          </AppText>
        ) : null}

        {sessionOpen ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <View style={styles.practiceHeader}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" weight="bold">
                  {activeEntry
                    ? `${activeCourseLabel} · ${sessionIndex + 1} of ${session.length}`
                    : 'Session complete'}
                </AppText>
                <AppText variant="meta" muted>
                  {activeEntry?.kind === 'weak_spot' ? 'Saved for review' : 'Challenge'}
                </AppText>
              </View>
              <TactileButton
                tone="neutral"
                label="Close"
                onPress={() => setSessionOpen(false)}
                hapticsEnabled={preferences.hapticsEnabled}
              />
            </View>
            {isSessionComplete ? (
              <>
                <AppText variant="body">Nice work. Your practice session is complete.</AppText>
                <TactileButton
                  label="Start another session"
                  onPress={startMixedSession}
                  hapticsEnabled={preferences.hapticsEnabled}
                />
              </>
            ) : activeExercise ? (
              <>
                {answerState === 'correct' ? (
                  <AppText variant="body">
                    {activeEntry?.kind === 'weak_spot'
                      ? 'Correct. This weak spot is cleared.'
                      : 'Correct. Keep going.'}
                  </AppText>
                ) : (
                  <ExerciseRenderer
                    key={`${activeEntry?.kind}-${activeExercise.id}-${attempt}`}
                    exercise={activeExercise}
                    simplifiedEnglish={preferences.simplifiedEnglish}
                    disabled={answerState === 'wrong'}
                    onSubmitAnswer={(result) => void handlePracticeAnswer(result)}
                  />
                )}
                {answerState === 'wrong' ? (
                  <>
                    <AppText variant="body" color={colors.heartCoral}>
                      Not quite. Take another look and try again.
                    </AppText>
                    <TactileButton
                      label="Try again"
                      onPress={() => {
                        setAnswerState(null);
                        setAttempt((value) => value + 1);
                      }}
                      hapticsEnabled={preferences.hapticsEnabled}
                    />
                  </>
                ) : null}
                {answerState === 'correct' ? (
                  <TactileButton
                    label={sessionIndex + 1 < session.length ? 'Next question' : 'Finish practice'}
                    onPress={continuePractice}
                    hapticsEnabled={preferences.hapticsEnabled}
                  />
                ) : null}
              </>
            ) : null}
          </View>
        ) : null}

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
            Run a quick refresher to restore your hearts.
          </AppText>
          <TactileButton
            tone="primary"
            label="Practice to refill hearts"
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
  practiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
});
