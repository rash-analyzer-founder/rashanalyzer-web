import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookOpen,
  Check,
  ChevronDown,
  CloudCheck,
  CloudUpload,
  Flame,
  Gem,
  Heart,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { TactileButton } from '@/components/ui/TactileButton';
import { COURSES, getCourseById } from '@/curriculum/courses';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

const NODE_OFFSETS = [0, 38, 56, 32, -28, -52, -30];

export default function LearnScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { stats, preferences, setActiveCourse, updatePreferences } = useAppState();
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);

  const activeCourse = getCourseById(stats.activeCourseId);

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
            <SlidersHorizontal size={18} color={colors.textPrimary} />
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
            <CloudCheck size={16} color={colors.brandPrimary} />
          )}
          <AppText variant="meta" muted>
            {stats.pendingSyncCount > 0
              ? `${stats.pendingSyncCount} offline update(s) queued for sync`
              : 'Offline-first ready • All progress saved locally'}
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
          activeCourse.units.map((unit) => (
            <View key={unit.id} style={styles.unitSection}>
              <View
                style={[
                  styles.unitBanner,
                  { backgroundColor: unit.color, borderColor: unit.shadowColor },
                ]}
              >
                <View style={styles.unitBannerText}>
                  <AppText variant="subtitle" weight="extrabold" color="#FFFFFF">
                    {unit.title}
                  </AppText>
                  <AppText variant="caption" color="rgba(255,255,255,0.9)">
                    {unit.subtitle}
                  </AppText>
                </View>
                <BookOpen size={22} color="#FFFFFF" />
              </View>

              <View style={styles.pathColumn}>
                {unit.lessons.map((lesson, idx) => {
                  const completed = stats.completedLessonIds.includes(lesson.id);
                  const offset = NODE_OFFSETS[idx % NODE_OFFSETS.length];
                  return (
                    <View
                      key={lesson.id}
                      style={[styles.nodeWrapper, { transform: [{ translateX: offset }] }]}
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Start ${lesson.title}`}
                        onPress={() =>
                          router.push({
                            pathname: '/lesson/[lessonId]',
                            params: { lessonId: lesson.id },
                          })
                        }
                        style={[
                          styles.lessonNode,
                          {
                            backgroundColor: completed ? colors.xpGold : unit.color,
                            borderColor: completed ? colors.xpGoldShadow : unit.shadowColor,
                          },
                        ]}
                      >
                        {completed ? (
                          <Check size={28} color="#0F172A" strokeWidth={3} />
                        ) : (
                          <Play size={26} color="#FFFFFF" fill="#FFFFFF" />
                        )}
                      </Pressable>
                      <AppText variant="caption" weight="bold" style={styles.nodeTitle}>
                        {lesson.title}
                      </AppText>
                      <AppText variant="meta" muted>
                        +{lesson.xpReward} XP
                      </AppText>
                    </View>
                  );
                })}

                <View style={styles.nodeWrapper}>
                  <FigmaAsset name="chest_closed" size={56} />
                  <AppText variant="caption" muted>
                    Unit Chest
                  </AppText>
                </View>
              </View>
            </View>
          ))
        )}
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
  unitSection: { gap: Spacing.xl },
  unitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  unitBannerText: { flex: 1, gap: 2 },
  pathColumn: { alignItems: 'center', gap: Spacing.xl },
  nodeWrapper: { alignItems: 'center', gap: 4 },
  lessonNode: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 2,
    borderBottomWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeTitle: { marginTop: 4 },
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
