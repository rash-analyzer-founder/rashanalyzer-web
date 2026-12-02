import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CloudUpload,
  FlaskConical,
  Flame,
  Gem,
  Heart,
  HeartPulse,
  Lock,
  Brain,
  Settings,
  Target,
  Trophy,
  Zap,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { TactileButton } from '@/components/ui/TactileButton';
import { COURSES, getCourseById } from '@/curriculum/courses';
import { claimUnitChest, claimUnitTrophy, getClaimedUnitRewards } from '@/db/unitRewards';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { CourseSection, Unit, UnitPathItem } from '@/curriculum/types';
import { Radii, Spacing } from '@/theme/tokens';

const PATH_ALIGNMENTS = [
  'flex-start',
  'center',
  'flex-end',
  'flex-end',
  'center',
  'flex-start',
] as const;

export default function LearnScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { stats, preferences, setActiveCourse, updatePreferences, refreshState } = useAppState();
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [claimedChests, setClaimedChests] = useState<string[]>([]);
  const [claimedTrophies, setClaimedTrophies] = useState<string[]>([]);
  const [claimingReward, setClaimingReward] = useState<string | null>(null);
  const [rewardError, setRewardError] = useState('');

  const activeCourse = getCourseById(stats.activeCourseId);
  const sections: CourseSection[] = activeCourse.sections?.length
    ? activeCourse.sections
    : [
        {
          id: `${activeCourse.id}_default_section`,
          title: activeCourse.title,
          subtitle: activeCourse.description,
          unitIds: activeCourse.units.map((unit) => unit.id),
        },
      ];

  useEffect(() => {
    let active = true;
    void getClaimedUnitRewards()
      .then((rewards) => {
        if (active) {
          setClaimedChests(rewards.chestClaims);
          setClaimedTrophies(rewards.trophyClaims);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setRewardError(error instanceof Error ? error.message : 'Unable to load unit rewards.');
        }
      });
    return () => {
      active = false;
    };
  }, [stats.completedLessonIds, stats.gems]);

  const openLesson = (lessonId: string) => {
    router.push({ pathname: '/lesson/[lessonId]', params: { lessonId } });
  };

  const handleChestClaim = async (unit: Unit, item: UnitPathItem) => {
    if (!item.afterLessonCount || !item.requiredLessonIds || claimingReward) return;
    setClaimingReward(item.id);
    setRewardError('');
    try {
      const claimed = await claimUnitChest(unit.id, item.afterLessonCount, item.requiredLessonIds);
      if (claimed) {
        const key = `${unit.id}:${item.afterLessonCount}`;
        setClaimedChests((current) => [...current, key]);
        await refreshState();
      }
    } catch (error) {
      setRewardError(error instanceof Error ? error.message : 'Unable to collect this chest.');
    } finally {
      setClaimingReward(null);
    }
  };

  const handleTrophyClaim = async (unit: Unit, item: UnitPathItem) => {
    if (!item.lessonId || claimingReward) return;
    setClaimingReward(item.id);
    setRewardError('');
    try {
      const claimed = await claimUnitTrophy(unit.id, item.lessonId);
      if (claimed) {
        setClaimedTrophies((current) => [...current, unit.id]);
        await refreshState();
      }
    } catch (error) {
      setRewardError(error instanceof Error ? error.message : 'Unable to collect this trophy.');
    } finally {
      setClaimingReward(null);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <View style={[styles.hudBar, { borderBottomColor: colors.borderSubtle }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Switch course"
          onPress={() => setCoursePickerOpen(true)}
          style={[
            styles.coursePill,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <FigmaAsset name="logo_green_polygon" size={24} />
          <AppText variant="label" weight="bold">
            {activeCourse.shortTitle}
          </AppText>
          <ChevronDown size={16} color={colors.textMuted} />
        </Pressable>

        <View style={styles.hudRight}>
          <View style={styles.statBadge}>
            <Flame size={18} color={colors.streakAmber} />
            <AppText variant="caption" accent="inter" weight="bold">
              {stats.streakDays}
            </AppText>
          </View>
          <View style={styles.statBadge}>
            <Gem size={18} color={colors.gemCyan} />
            <AppText variant="caption" accent="inter" weight="bold">
              {stats.gems}
            </AppText>
          </View>
          <View style={styles.statBadge}>
            <Heart size={18} color={colors.heartCoral} />
            <AppText variant="caption" accent="inter" weight="bold">
              {stats.hearts}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={preferences.voiceEnabled ? 'Mute coach voice' : 'Unmute coach voice'}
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
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.syncBanner,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          {stats.pendingSyncCount > 0 ? (
            <CloudUpload size={16} color={colors.xpGold} />
          ) : (
            <Check size={16} color={colors.brandPrimary} />
          )}
          <AppText variant="meta" muted>
            {stats.pendingSyncCount > 0
              ? `${stats.pendingSyncCount} progress update(s) waiting to sync`
              : 'Progress saved on this device'}
          </AppText>
        </View>

        {activeCourse.units.length === 0 ? (
          <View
            style={[
              styles.emptyUnit,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <FigmaAsset name="coach_thinking" size={56} />
            <AppText variant="title">{activeCourse.title}</AppText>
            <AppText variant="body" muted style={styles.center}>
              Starter syllabus slot ready for Department {activeCourse.departmentNumber}. Switch to
              Hyper-Math, CS, Physics, or Chess to start playable units right away.
            </AppText>
            <TactileButton
              label="Explore Flagship Courses"
              onPress={() => setCoursePickerOpen(true)}
              hapticsEnabled={preferences.hapticsEnabled}
            />
          </View>
        ) : (
          sections.map((section) => (
            <View key={section.id} style={styles.sectionGroup}>
              <View
                style={[
                  styles.sectionBanner,
                  { backgroundColor: activeCourse.accentColor, borderColor: activeCourse.accentColor },
                ]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="subtitle" weight="extrabold" color="#FFFFFF">
                    {section.title}
                  </AppText>
                  <AppText variant="caption" color="rgba(255,255,255,0.9)">
                    {section.subtitle}
                  </AppText>
                </View>
                <BookOpen size={22} color="#FFFFFF" />
              </View>
              {section.unitIds.map((unitId) => activeCourse.units.find((unit) => unit.id === unitId))
                .filter((unit): unit is Unit => unit !== undefined)
                .map((unit) => (
                  <View key={unit.id} style={styles.unitPath}>
                    <View style={styles.unitMeta}>
                      <AppText variant="label" weight="bold">{unit.title}</AppText>
                      <AppText variant="caption" muted>{unit.subtitle}</AppText>
                    </View>
                    {(unit.path ?? []).map((item, pathIndex) => {
                      const completed = item.lessonId
                        ? stats.completedLessonIds.includes(item.lessonId)
                        : false;
                      const unlocked = (item.requiredLessonIds ?? []).every((id) =>
                        stats.completedLessonIds.includes(id)
                      );
                      const isPractice =
                        item.kind === 'practice' ||
                        item.kind === 'challenge_mix' ||
                        item.kind === 'weak_spot';
                      const chestKey = `${unit.id}:${item.afterLessonCount ?? 0}`;
                      const chestClaimed = item.kind === 'chest' && claimedChests.includes(chestKey);
                      const trophyClaimed = item.kind === 'trophy' && claimedTrophies.includes(unit.id);
                      const disabled = claimingReward !== null ||
                        (item.kind === 'chest' && (!unlocked || chestClaimed)) ||
                        (item.kind === 'trophy' && (!unlocked || trophyClaimed)) ||
                        (isPractice && !unlocked) ||
                        (item.lessonId !== undefined && !unlocked);
                      const lesson = item.lessonId
                        ? unit.lessons.find((candidate) => candidate.id === item.lessonId)
                        : undefined;
                      const nodeStyle = [
                        styles.pathNode,
                        {
                          backgroundColor: completed || chestClaimed || trophyClaimed
                            ? colors.bgElevated
                            : colors.bgSurface,
                          borderColor: item.kind === 'chest' || item.kind === 'trophy'
                            ? colors.xpGold
                            : unit.color,
                          opacity: disabled ? 0.6 : 1,
                          alignSelf: PATH_ALIGNMENTS[pathIndex % PATH_ALIGNMENTS.length],
                        },
                      ];

                      if (item.kind === 'chest') {
                        return (
                          <Pressable
                            key={item.id}
                            accessibilityRole="button"
                            accessibilityLabel={chestClaimed ? 'Unit chest collected' : 'Collect unit chest'}
                            disabled={disabled}
                            onPress={() => void handleChestClaim(unit, item)}
                            style={nodeStyle}
                          >
                            <FigmaAsset name={chestClaimed ? 'chest_open' : 'chest_closed'} size={42} />
                            <View style={styles.pathCopy}>
                              <AppText variant="label" weight="bold">
                                {chestClaimed ? 'Chest collected' : item.title}
                              </AppText>
                              <AppText variant="meta" muted>
                                {unlocked ? '+5 gems' : `Complete the first ${item.afterLessonCount} lessons`}
                              </AppText>
                            </View>
                          </Pressable>
                        );
                      }

                      if (item.kind === 'trophy') {
                        return (
                          <Pressable
                            key={item.id}
                            accessibilityRole="button"
                            accessibilityLabel={trophyClaimed ? 'Unit trophy collected' : 'Collect unit trophy'}
                            disabled={disabled}
                            onPress={() => void handleTrophyClaim(unit, item)}
                            style={nodeStyle}
                          >
                            <FigmaAsset name="trophy_unit" size={42} />
                            <View style={styles.pathCopy}>
                              <AppText variant="label" weight="bold">
                                {trophyClaimed ? 'Trophy collected' : item.title}
                              </AppText>
                              <AppText variant="meta" muted>
                                {unlocked ? '+10 gems' : 'Complete the unit review'}
                              </AppText>
                            </View>
                          </Pressable>
                        );
                      }

                      const Icon =
                        item.kind === 'challenge_mix'
                          ? Brain
                          : item.kind === 'weak_spot'
                            ? HeartPulse
                            : item.kind === 'practical'
                              ? FlaskConical
                              : item.kind === 'lightning_round'
                                ? Zap
                                : item.kind === 'final_review' ||
                                    lesson?.activityKind === 'final_review'
                                  ? Target
                                  : item.kind === 'unit_review' ||
                                      lesson?.activityKind === 'unit_review'
                                    ? Trophy
                                    : isPractice
                                      ? Target
                                      : BookOpen;
                      return (
                        <Pressable
                          key={item.id}
                          accessibilityRole="button"
                          accessibilityLabel={isPractice ? item.title : `Start ${item.title}`}
                          disabled={disabled}
                          onPress={() => {
                            if (isPractice) router.push('/(tabs)/practice');
                            else if (item.lessonId) openLesson(item.lessonId);
                          }}
                          style={nodeStyle}
                        >
                          <View style={[styles.pathIcon, { backgroundColor: unit.color }]}>
                            <Icon size={20} color="#FFFFFF" />
                          </View>
                          <View style={styles.pathCopy}>
                            <AppText variant="label" weight="bold">{item.title}</AppText>
                            <AppText variant="meta" muted>
                              {isPractice
                                ? item.kind === 'weak_spot'
                                  ? 'Revisit questions you missed'
                                  : 'Hard questions with a few weak spots mixed in'
                                : lesson
                                  ? `Up to ${lesson.xpReward} XP • accuracy-based`
                                  : item.kind}
                              {item.kind === 'lightning_round' ? ' • 90 seconds' : ''}
                            </AppText>
                          </View>
                          {completed ? (
                            <Check size={18} color={colors.xpGold} />
                          ) : disabled ? (
                            <Lock size={16} color={colors.textMuted} />
                          ) : (
                            <ChevronRight size={18} color={colors.textMuted} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
            </View>
          ))
        )}
        {rewardError ? (
          <AppText variant="caption" color={colors.heartCoral}>{rewardError}</AppText>
        ) : null}
      </ScrollView>

      <Modal
        visible={coursePickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCoursePickerOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.bgCanvas, borderColor: colors.borderSubtle },
            ]}
          >
            <View style={styles.modalHead}>
              <AppText variant="title">RashAnalyzer Departments</AppText>
              <Pressable
                onPress={() => setCoursePickerOpen(false)}
                style={[styles.iconBtn, { backgroundColor: colors.bgElevated }]}
              >
                <X size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.courseList}>
              {COURSES.map((course) => {
                const selected = course.id === activeCourse.id;
                return (
                  <Pressable
                    key={course.id}
                    onPress={() => {
                      void setActiveCourse(course.id);
                      setCoursePickerOpen(false);
                    }}
                    style={[
                      styles.courseRow,
                      {
                        backgroundColor: selected ? colors.successBg : colors.bgSurface,
                        borderColor: selected ? colors.brandPrimary : colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.courseDot, { backgroundColor: course.accentColor }]} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="label">{course.title}</AppText>
                      <AppText variant="caption" muted>
                        {course.units.length > 0
                          ? `${course.units.length} unit(s) ready`
                          : 'Syllabus placeholder'}
                      </AppText>
                    </View>
                    {selected ? <Check size={18} color={colors.brandPrimary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <AudioControlSheet
        visible={audioSheetOpen}
        onClose={() => setAudioSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  hudBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 2,
    gap: Spacing.sm,
  },
  coursePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radii.pill,
    borderWidth: 2,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    minHeight: 42,
  },
  hudRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 4 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: Spacing.lg, gap: Spacing.xl, paddingBottom: 40 },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  emptyUnit: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  center: { textAlign: 'center' },
  sectionGroup: { gap: Spacing.lg },
  sectionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radii.lg,
    borderWidth: 2,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  unitPath: { gap: Spacing.sm },
  unitMeta: { gap: 2, paddingHorizontal: Spacing.xs },
  pathNode: {
    minHeight: 68,
    width: '88%',
    maxWidth: 500,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  pathIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pathCopy: { flex: 1, gap: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '82%',
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: 2,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  courseList: { gap: Spacing.sm, paddingBottom: Spacing.xl },
  courseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 2,
    borderRadius: Radii.md,
    padding: Spacing.md,
  },
  courseDot: { width: 14, height: 14, borderRadius: 7 },
});
