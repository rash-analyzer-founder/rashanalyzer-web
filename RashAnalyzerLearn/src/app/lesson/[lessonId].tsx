import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Lightbulb,
  RotateCcw,
  SlidersHorizontal,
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
import { AppText } from '@/components/ui/AppText';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { TactileButton } from '@/components/ui/TactileButton';
import { findLessonById } from '@/curriculum/courses';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export default function LessonPlayerScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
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
  const [stepIndex, setStepIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  if (!found) {
    return (
      <SafeAreaView style={[styles.safe, styles.center, { backgroundColor: colors.bgCanvas }]}>
        <AppText variant="title">Lesson not found</AppText>
        <TactileButton label="Go Back" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const { course, lesson } = found;
  const exercise = lesson.exercises[stepIndex];
  const progressPct = Math.round(
    ((stepIndex + (feedback?.correct ? 1 : 0)) / Math.max(1, lesson.exercises.length)) * 100
  );

  const handleSubmitAnswer = async (submission: ExerciseSubmission) => {
    if (feedback) return;

    if (submission.correct) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setCorrectCount((c) => c + 1);
      const message =
        nextCombo >= 3 ? `${nextCombo} in a row! ${exercise.explanation}` : exercise.explanation;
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
      const message = getSubjectCoachLine(submission.errorTag, exercise.explanation);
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

  const handleContinue = async () => {
    await voiceEngine.stop();
    setFeedback(null);
    setShowHint(false);

    if (stepIndex + 1 < lesson.exercises.length) {
      setStepIndex((i) => i + 1);
      return;
    }

    const accuracy = correctCount / Math.max(1, lesson.exercises.length);
    await recordLessonCompletion({
      lessonId: lesson.id,
      courseId: course.id,
      xpEarned: lesson.xpReward,
      accuracy,
    });
    await playReactionClip('lesson_complete', preferences.sfxEnabled);
    setFinished(true);
  };

  if (finished) {
    const pct = Math.round((correctCount / Math.max(1, lesson.exercises.length)) * 100);
    return (
      <SafeAreaView style={[styles.safe, styles.completeWrap, { backgroundColor: colors.bgCanvas }]}>
        <FigmaAsset name="trophy_unit" size={88} />
        <AppText variant="display">Lesson Complete!</AppText>
        <AppText variant="body" muted style={{ textAlign: 'center' }}>
          Saved offline to your RashAnalyzer progress ledger.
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
              +{lesson.xpReward}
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
          <SlidersHorizontal size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.stage}>
        <View style={styles.metaRow}>
          <AppText variant="caption" muted>
            {course.shortTitle} • {lesson.title}
          </AppText>
          {combo >= 2 ? (
            <View style={[styles.comboBadge, { backgroundColor: colors.successBg }]}>
              <Zap size={14} color={colors.brandPrimary} />
              <AppText variant="meta" weight="bold" color={colors.brandPrimary}>
                {combo} COMBO
              </AppText>
            </View>
          ) : null}
        </View>

        <ExerciseRenderer
          key={exercise.id}
          exercise={exercise}
          simplifiedEnglish={preferences.simplifiedEnglish}
          showHintArrow={showHint}
          disabled={feedback !== null}
          onSubmitAnswer={(res) => void handleSubmitAnswer(res)}
        />

        {exercise.hint && !feedback ? (
          <Pressable
            accessibilityRole="button"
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
              backgroundColor: feedback.correct ? colors.successBg : colors.errorBg,
              borderTopColor: feedback.correct ? colors.brandPrimary : colors.heartCoral,
            },
          ]}
        >
          <View style={styles.feedbackHead}>
            {feedback.correct ? (
              <CheckCircle2 size={24} color={colors.brandPrimary} />
            ) : (
              <AlertCircle size={24} color={colors.heartCoral} />
            )}
            <AppText
              variant="subtitle"
              weight="extrabold"
              color={feedback.correct ? colors.brandPrimaryShadow : colors.heartCoralShadow}
              style={{ flex: 1 }}
            >
              {feedback.correct ? 'Nicely done!' : 'Review this step'}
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
            tone={feedback.correct ? 'primary' : 'danger'}
            label="Continue"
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
    width: 40,
    height: 40,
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
