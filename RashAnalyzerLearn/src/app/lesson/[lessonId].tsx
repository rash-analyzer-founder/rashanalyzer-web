import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckCircle2,
  Heart,
  Lightbulb,
  RotateCcw,
  Settings,
  Timer,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react-native';

import { getSubjectCoachLine } from '@/ai/coach/coachBrain';
import { playReactionClip } from '@/ai/tts/clipPlayer';
import { voiceEngine } from '@/ai/tts/voiceEngine';
import {
  ExerciseRenderer,
  type ExerciseSubmission,
} from '@/components/exercises/ExerciseRenderer';
import { BlockPageRenderer } from '@/components/blocks/BlockPageRenderer';
import { AppText } from '@/components/ui/AppText';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { TactileButton } from '@/components/ui/TactileButton';
import { getDatabase } from '@/db/schema';
import { recordLessonMistake } from '@/db/mistakeBank';
import type { PageVars } from '@/curriculum/blocks';
import { findLessonById } from '@/curriculum/courses';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

function isPageVars(value: unknown): value is PageVars {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return Object.values(value).every(
    (entry) =>
      typeof entry === 'string' ||
      typeof entry === 'boolean' ||
      (typeof entry === 'number' && Number.isFinite(entry))
  );
}

export default function LessonPlayerScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const normalizedLessonId = lessonId ?? '';
  return <LessonPlayerContent key={normalizedLessonId} lessonId={normalizedLessonId} />;
}

function LessonPlayerContent({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    stats,
    preferences,
    updatePreferences,
    recordLessonCompletion,
    loseHeart,
  } = useAppState();

  const found = useMemo(() => findLessonById(lessonId ?? ''), [lessonId]);
  const pages = useMemo(() => found?.lesson.pages ?? [], [found]);
  const [stepIndex, setStepIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [pageVars, setPageVars] = useState<PageVars>(() => ({ ...(pages[0]?.vars ?? {}) }));
  const [draftLoaded, setDraftLoaded] = useState(pages.length === 0);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const outcomeInProgress = useRef(false);

  useEffect(() => {
    if (!found || pages.length === 0) return;

    let cancelled = false;

    const loadDraft = async () => {
      try {
        const db = await getDatabase();
        const draft = await db.getFirstAsync<{
          page_index: number;
          vars_json: string;
          combo: number;
        }>(
          `SELECT page_index, vars_json, combo FROM lesson_drafts WHERE lesson_id = ?`,
          [found.lesson.id]
        );
        if (cancelled) return;

        if (draft) {
          const parsedVars: unknown = JSON.parse(draft.vars_json);
          if (
            !Number.isInteger(draft.page_index) ||
            draft.page_index < 0 ||
            draft.page_index >= pages.length ||
            !Number.isInteger(draft.combo) ||
            !isPageVars(parsedVars)
          ) {
            throw new Error('The saved lesson draft contains invalid progress data.');
          }
          setStepIndex(draft.page_index);
          setPageVars(parsedVars);
          setCombo(draft.combo);
        }
        setDraftLoaded(true);
      } catch (error) {
        if (!cancelled) {
          setDraftError(error instanceof Error ? error.message : 'Unable to load lesson progress.');
        }
      }
    };

    void loadDraft();
    return () => {
      cancelled = true;
    };
  }, [found, pages]);

  useEffect(() => {
    const timeLimit = found?.lesson.timeLimitSeconds;
    if (!timeLimit) {
      setTimeRemaining(null);
      return;
    }

    setTimeRemaining(timeLimit);
    const timerId = setInterval(() => {
      setTimeRemaining((remaining) => {
        if (remaining === null) return null;
        if (remaining <= 1) {
          clearInterval(timerId);
          return 0;
        }
        return remaining - 1;
      });
    }, 1000);
    return () => clearInterval(timerId);
  }, [found]);

  useEffect(() => {
    if (timeRemaining === 0 && !feedback && !finished) {
      setFeedback({
        correct: false,
        message: 'Time is up. Review what you completed, then keep learning.',
      });
    }
  }, [feedback, finished, timeRemaining]);

  useEffect(() => {
    if (finished || !draftLoaded || draftError || !found || pages.length === 0) return;

    let cancelled = false;
    const saveDraft = async () => {
      try {
        const db = await getDatabase();
        await db.runAsync(
          `INSERT INTO lesson_drafts (lesson_id, page_index, vars_json, combo, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(lesson_id) DO UPDATE SET
             page_index = excluded.page_index,
             vars_json = excluded.vars_json,
             combo = excluded.combo,
             updated_at = excluded.updated_at`,
          [
            found.lesson.id,
            stepIndex,
            JSON.stringify(pageVars),
            combo,
            new Date().toISOString(),
          ]
        );
      } catch (error) {
        if (!cancelled) {
          setDraftError(error instanceof Error ? error.message : 'Unable to save lesson progress.');
        }
      }
    };

    void saveDraft();
    return () => {
      cancelled = true;
    };
  }, [combo, draftError, draftLoaded, finished, found, pageVars, pages.length, stepIndex]);

  if (!found) {
    return (
      <SafeAreaView style={[styles.safe, styles.center, { backgroundColor: colors.bgCanvas }]}>
        <AppText variant="title">Lesson not found</AppText>
        <TactileButton label="Go Back" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const { course, lesson } = found;
  const isPageLesson = pages.length > 0;
  const totalSteps = isPageLesson ? pages.length : lesson.exercises.length;
  const page = isPageLesson ? pages[stepIndex] : undefined;
  const exercise = isPageLesson ? undefined : lesson.exercises[stepIndex];
  const scoredPageCount = pages.filter((lessonPage) =>
    lessonPage.blocks.some(
      (block) =>
        block.type === 'var_assertion' ||
        block.type === 'mcq' ||
        (block.type === 'chess_board' && block.mode === 'puzzle')
    )
  ).length;
  const accuracy = isPageLesson
    ? scoredPageCount === 0
      ? 1
      : correctCount / scoredPageCount
    : correctCount / Math.max(1, totalSteps);
  const progressPct = Math.round(
    ((stepIndex + (feedback?.correct ? 1 : 0)) / Math.max(1, totalSteps)) * 100
  );

  const applyOutcome = async (correct: boolean, rawMessage: string, errorTag?: string) => {
    if (feedback) return;

    if (correct) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setCorrectCount((c) => c + 1);
      const message = nextCombo >= 3 ? `${nextCombo} in a row! ${rawMessage}` : rawMessage;
      setFeedback({ correct: true, message });
      await playReactionClip(nextCombo >= 3 ? 'combo' : 'correct', preferences.sfxEnabled);
      if (preferences.coachMode === 'voice_and_text') {
        void voiceEngine.speak(message, {
          voiceEnabled: preferences.voiceEnabled,
          speed: preferences.voiceSpeed,
        });
      }
    } else {
      setCombo(0);
      await loseHeart();
      const message = errorTag ? getSubjectCoachLine(errorTag, rawMessage) : rawMessage;
      setFeedback({ correct: false, message });
      await playReactionClip('wrong', preferences.sfxEnabled);
      if (preferences.coachMode === 'voice_and_text') {
        void voiceEngine.speak(message, {
          voiceEnabled: preferences.voiceEnabled,
          speed: preferences.voiceSpeed,
        });
      }
    }
  };

  const handleSubmitAnswer = async (submission: ExerciseSubmission) => {
    if (!exercise || feedback || timeRemaining === 0 || outcomeInProgress.current) return;
    outcomeInProgress.current = true;
    setActionError(null);
    try {
      if (!submission.correct) {
        await recordLessonMistake({ lessonId: lesson.id, courseId: course.id, exercise });
      }
      await applyOutcome(submission.correct, exercise.explanation, submission.errorTag);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to save lesson progress.');
    } finally {
      outcomeInProgress.current = false;
    }
  };

  const handleContinue = async () => {
    await voiceEngine.stop();
    setFeedback(null);
    setShowHint(false);

    if (stepIndex + 1 < totalSteps && timeRemaining !== 0) {
      if (isPageLesson) setPageVars({ ...pages[stepIndex + 1].vars });
      setStepIndex((i) => i + 1);
      return;
    }

    const earned = await recordLessonCompletion({
      lessonId: lesson.id,
      courseId: course.id,
      baseXp: lesson.xpReward,
      accuracy,
    });
    setXpAwarded(earned);
    const db = await getDatabase();
    await db.runAsync(`DELETE FROM lesson_drafts WHERE lesson_id = ?`, [lesson.id]);
    await playReactionClip('lesson_complete', preferences.sfxEnabled);
    setFinished(true);
  };

  const handlePageResult = (correct: boolean, message: string) => {
    if (feedback || timeRemaining === 0 || outcomeInProgress.current) return;
    outcomeInProgress.current = true;
    setActionError(null);
    void applyOutcome(correct, message)
      .catch((error: unknown) => {
        setActionError(error instanceof Error ? error.message : 'Unable to save lesson progress.');
      })
      .finally(() => {
        outcomeInProgress.current = false;
      });
  };

  if (isPageLesson && !draftLoaded && !draftError) {
    return (
      <SafeAreaView style={[styles.safe, styles.center, { backgroundColor: colors.bgCanvas }]}>
        <AppText variant="body">Resuming lesson...</AppText>
      </SafeAreaView>
    );
  }

  if (draftError) {
    return (
      <SafeAreaView style={[styles.safe, styles.center, { backgroundColor: colors.bgCanvas }]}>
        <AppText variant="subtitle">Unable to resume this lesson</AppText>
        <AppText variant="body" muted style={{ textAlign: 'center' }}>
          {draftError}
        </AppText>
        <TactileButton label="Go Back" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  if (finished) {
    const pct = Math.round(accuracy * 100);
    return (
      <SafeAreaView style={[styles.safe, styles.completeWrap, { backgroundColor: colors.bgCanvas }]}>
        <FigmaAsset name="trophy_unit" size={88} />
        <AppText variant="display">Lesson Complete!</AppText>
        <AppText variant="body" muted style={{ textAlign: 'center' }}>
          Progress saved on this device.
        </AppText>
        <View style={styles.summaryRow}>
          <View
            style={[
              styles.summaryBox,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <AppText variant="meta" muted>
              XP EARNED
            </AppText>
            <AppText variant="title" accent="inter" color={colors.xpGold}>
              +{xpAwarded}
            </AppText>
          </View>
          <View
            style={[
              styles.summaryBox,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <AppText variant="meta" muted>
              ACCURACY
            </AppText>
            <AppText variant="title" accent="inter" color={colors.brandPrimary}>
              {pct}%
            </AppText>
          </View>
        </View>
        <TactileButton
          label="Back to Path"
          onPress={() => router.back()}
          style={{ width: '100%' }}
          hapticsEnabled={preferences.hapticsEnabled}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Exit lesson"
          onPress={() => {
            void voiceEngine.stop();
            router.back();
          }}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
        >
          <X size={20} color={colors.textPrimary} />
        </Pressable>

        <View style={[styles.progressTrack, { backgroundColor: colors.bgElevated }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: colors.brandPrimary },
            ]}
          />
        </View>

        <View style={styles.heartsBadge}>
          <Heart size={18} color={colors.heartCoral} />
          <AppText variant="label" accent="inter" weight="bold">
            {stats.hearts}
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={preferences.voiceEnabled ? 'Mute voice' : 'Unmute voice'}
          onPress={() => updatePreferences({ voiceEnabled: !preferences.voiceEnabled })}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
        >
          {preferences.voiceEnabled ? (
            <Volume2 size={18} color={colors.brandPrimary} />
          ) : (
            <VolumeX size={18} color={colors.textMuted} />
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open audio and coach settings"
          onPress={() => setAudioSheetOpen(true)}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
        >
          <Settings size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.stage}>
        <View style={styles.metaRow}>
          <AppText variant="caption" muted>
            {course.shortTitle} • {lesson.title}
          </AppText>
          {timeRemaining !== null ? (
            <View style={[styles.comboBadge, { backgroundColor: colors.bgElevated }]}>
              <Timer size={14} color={colors.xpGold} />
              <AppText variant="meta" accent="inter" weight="bold" color={colors.xpGold}>
                {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
              </AppText>
            </View>
          ) : null}
          {combo >= 2 ? (
            <View style={[styles.comboBadge, { backgroundColor: colors.successBg }]}>
              <Zap size={14} color={colors.brandPrimary} />
              <AppText variant="meta" weight="bold" color={colors.brandPrimary}>
                {combo} COMBO
              </AppText>
            </View>
          ) : null}
        </View>

        {page ? (
          <>
            {page.title ? <AppText variant="subtitle">{page.title}</AppText> : null}
            <BlockPageRenderer
              key={`${lesson.id}-${stepIndex}`}
              page={page}
              initialVars={pageVars}
              disabled={feedback !== null}
              onVarsChange={setPageVars}
              onPageResult={handlePageResult}
            />
            {(!page.blocks.some(
              (block) =>
                block.type === 'var_assertion' ||
                block.type === 'mcq' ||
                (block.type === 'chess_board' && block.mode === 'puzzle')
            ) ||
              feedback !== null) &&
            (!feedback || preferences.coachMode === 'off') ? (
              <TactileButton
                label={stepIndex + 1 < totalSteps ? 'Continue' : 'Finish Lesson'}
                onPress={() => void handleContinue()}
                hapticsEnabled={preferences.hapticsEnabled}
              />
            ) : null}
          </>
        ) : exercise ? (
          <ExerciseRenderer
            key={exercise.id}
            exercise={exercise}
            simplifiedEnglish={preferences.simplifiedEnglish}
            showHintArrow={showHint}
            disabled={feedback !== null}
            onSubmitAnswer={(res) => void handleSubmitAnswer(res)}
          />
        ) : (
          <AppText variant="body" muted>
            This lesson has no activities yet.
          </AppText>
        )}

        {feedback && preferences.coachMode === 'off' && exercise ? (
          <TactileButton
            label={timeRemaining === 0 ? 'Finish Round' : 'Continue'}
            onPress={() => void handleContinue()}
            hapticsEnabled={preferences.hapticsEnabled}
          />
        ) : null}

        {actionError ? (
          <AppText variant="caption" color={colors.heartCoral}>
            {actionError}
          </AppText>
        ) : null}

        {exercise?.hint && !feedback ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showHint ? 'Hide hint' : 'Show hint'}
            onPress={() => setShowHint((v) => !v)}
            style={[
              styles.hintBtn,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <Lightbulb size={18} color={colors.xpGold} />
            <AppText variant="caption" weight="semibold">
              {showHint ? exercise.hint : 'Show Hint'}
            </AppText>
          </Pressable>
        ) : null}
      </ScrollView>

      {feedback && preferences.coachMode !== 'off' ? (
        <View
          style={[
            styles.feedbackSheet,
            {
              backgroundColor: colors.bgElevated,
              borderTopColor: colors.xpGold,
            },
          ]}
        >
          <View style={styles.feedbackHead}>
            {feedback.correct ? (
              <CheckCircle2 size={24} color={colors.xpGold} />
            ) : (
              <Lightbulb size={24} color={colors.xpGold} />
            )}
            <AppText
              variant="subtitle"
              weight="extrabold"
              color={colors.xpGold}
              style={{ flex: 1 }}
            >
              {feedback.correct ? 'Good thinking!' : "Let's try a new approach"}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Speak explanation"
              onPress={() =>
                void voiceEngine.speak(feedback.message, {
                  voiceEnabled: true,
                  speed: preferences.voiceSpeed,
                })
              }
              style={[styles.iconBtn, { backgroundColor: colors.bgCanvas }]}
            >
              <RotateCcw size={16} color={colors.textPrimary} />
            </Pressable>
          </View>
          <AppText variant="body">{feedback.message}</AppText>
          <TactileButton
            tone="neutral"
            label={timeRemaining === 0 ? 'Finish Round' : 'Continue'}
            onPress={() => void handleContinue()}
            hapticsEnabled={preferences.hapticsEnabled}
          />
        </View>
      ) : null}

      <AudioControlSheet
        visible={audioSheetOpen}
        onClose={() => setAudioSheetOpen(false)}
        onReplayLastLine={() =>
          void voiceEngine.replayLast({
            voiceEnabled: true,
            speed: preferences.voiceSpeed,
          })
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.xl },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: { flex: 1, height: 14, borderRadius: Radii.pill, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: Radii.pill },
  heartsBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  stage: { padding: Spacing.xl, gap: Spacing.lg, paddingBottom: 40 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  comboBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
    borderWidth: 2,
    borderRadius: Radii.md,
    padding: Spacing.md,
    alignSelf: 'flex-start',
  },
  feedbackSheet: {
    borderTopWidth: 2,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  feedbackHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  completeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  summaryRow: { flexDirection: 'row', gap: Spacing.md, width: '100%' },
  summaryBox: {
    flex: 1,
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
});
