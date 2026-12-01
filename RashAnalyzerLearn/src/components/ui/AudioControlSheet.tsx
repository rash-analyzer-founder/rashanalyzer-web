import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import {
  BookOpen,
  Gauge,
  MessageSquareText,
  Mic,
  MicOff,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';

import { AppText } from './AppText';
import { TactileButton } from './TactileButton';
import { useAppState, type CoachMode, type VoiceSpeed } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export interface AudioControlSheetProps {
  visible: boolean;
  onClose: () => void;
  onReplayLastLine?: () => void;
}

const COACH_MODES: { value: CoachMode; label: string }[] = [
  { value: 'voice_and_text', label: 'Voice + Text' },
  { value: 'text_only', label: 'Text Only' },
  { value: 'off', label: 'Off' },
];

const VOICE_SPEEDS: VoiceSpeed[] = [0.85, 1.0, 1.15];

/**
 * Explicit, unambiguous Audio & Coach Settings modal.
 * Never hide mute/voice controls behind chat bubble taps or hidden gestures.
 */
export function AudioControlSheet({
  visible,
  onClose,
  onReplayLastLine,
}: AudioControlSheetProps) {
  const { colors } = useAppTheme();
  const { preferences, updatePreferences } = useAppState();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.bgCanvas, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <SlidersHorizontal size={20} color={colors.brandPrimary} />
              <AppText variant="title">Audio & Coach Settings</AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close audio settings"
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.bgElevated }]}
            >
              <X size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <SettingRow
              icon={
                preferences.voiceEnabled ? (
                  <Mic size={20} color={colors.brandPrimary} />
                ) : (
                  <MicOff size={20} color={colors.textMuted} />
                )
              }
              title="Offline Neural Coach Voice"
              subtitle="Natural bundled Piper speech for explanations"
              value={preferences.voiceEnabled}
              onChange={(voiceEnabled) => updatePreferences({ voiceEnabled })}
            />

            <SettingRow
              icon={
                preferences.sfxEnabled ? (
                  <Volume2 size={20} color={colors.brandSecondary} />
                ) : (
                  <VolumeX size={20} color={colors.textMuted} />
                )
              }
              title="Sound Effects & Stingers"
              subtitle="Lesson chimes, combo pops, chess piece captures"
              value={preferences.sfxEnabled}
              onChange={(sfxEnabled) => updatePreferences({ sfxEnabled })}
            />

            <SettingRow
              icon={<Smartphone size={20} color={colors.xpGold} />}
              title="Haptic Feedback"
              subtitle="Tactile vibration on buttons, answers, and checks"
              value={preferences.hapticsEnabled}
              onChange={(hapticsEnabled) => updatePreferences({ hapticsEnabled })}
            />

            <SettingRow
              icon={<BookOpen size={20} color={colors.gemCyan} />}
              title="Simplified English Hints"
              subtitle="Shows plain-language glossary hints on technical terms"
              value={preferences.simplifiedEnglish}
              onChange={(simplifiedEnglish) => updatePreferences({ simplifiedEnglish })}
            />

            <View style={styles.block}>
              <View style={styles.blockHeader}>
                <MessageSquareText size={18} color={colors.textPrimary} />
                <AppText variant="label">Coach Feedback Mode</AppText>
              </View>
              <View style={styles.segmentRow}>
                {COACH_MODES.map((item) => {
                  const active = preferences.coachMode === item.value;
                  return (
                    <Pressable
                      key={item.value}
                      accessibilityRole="button"
                      onPress={() => updatePreferences({ coachMode: item.value })}
                      style={[
                        styles.segmentBtn,
                        {
                          backgroundColor: active ? colors.brandPrimary : colors.bgSurface,
                          borderColor: active ? colors.brandPrimaryShadow : colors.borderSubtle,
                        },
                      ]}
                    >
                      <AppText
                        variant="caption"
                        weight="bold"
                        color={active ? '#FFFFFF' : colors.textPrimary}
                      >
                        {item.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.block}>
              <View style={styles.blockHeader}>
                <Gauge size={18} color={colors.textPrimary} />
                <AppText variant="label">Coach Voice Speed</AppText>
              </View>
              <View style={styles.segmentRow}>
                {VOICE_SPEEDS.map((speed) => {
                  const active = preferences.voiceSpeed === speed;
                  return (
                    <Pressable
                      key={speed}
                      accessibilityRole="button"
                      onPress={() => updatePreferences({ voiceSpeed: speed })}
                      style={[
                        styles.segmentBtn,
                        {
                          backgroundColor: active ? colors.brandSecondary : colors.bgSurface,
                          borderColor: active ? colors.brandSecondaryShadow : colors.borderSubtle,
                        },
                      ]}
                    >
                      <AppText
                        variant="caption"
                        accent="inter"
                        weight="bold"
                        color={active ? '#FFFFFF' : colors.textPrimary}
                      >
                        {speed.toFixed(2).replace(/\.00$/, '.0')}x
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {onReplayLastLine ? (
              <TactileButton
                tone="neutral"
                label="Replay Last Coach Line"
                leftIcon={<RotateCcw size={18} color={colors.textPrimary} />}
                onPress={onReplayLastLine}
                hapticsEnabled={preferences.hapticsEnabled}
              />
            ) : null}
          </ScrollView>

          <TactileButton
            label="Done"
            onPress={onClose}
            hapticsEnabled={preferences.hapticsEnabled}
          />
        </View>
      </View>
    </Modal>
  );
}

function SettingRow({
  icon,
  title,
  subtitle,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
      ]}
    >
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowText}>
        <AppText variant="label">{title}</AppText>
        <AppText variant="caption" muted>
          {subtitle}
        </AppText>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.borderSubtle, true: colors.brandPrimary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: 2,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 2,
    gap: Spacing.md,
  },
  rowIcon: {
    width: 36,
    alignItems: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  block: {
    gap: Spacing.sm,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
});
