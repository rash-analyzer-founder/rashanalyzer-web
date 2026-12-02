import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calculator,
  CloudUpload,
  Cpu,
  ShieldCheck,
  Settings,
  SunMoon,
} from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { AccountCard } from '@/components/account/AccountCard';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { TactileButton } from '@/components/ui/TactileButton';
import { syncWithBackend } from '@/db/syncClient';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export default function ProfileLabHubScreen() {
  const { colors, isDark, setPreference } = useAppTheme();
  const { stats, preferences, refreshState } = useAppState();
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncMessage('');
    try {
      const result = await syncWithBackend();
      try {
        await refreshState();
      } catch (error) {
        setSyncMessage(
          result.ok
            ? `Synced ${result.pushed} event(s), but stats could not refresh: ${
                error instanceof Error ? error.message : 'Unknown error.'
              }`
            : result.error ?? 'Unable to refresh sync status.'
        );
        return;
      }
      setSyncMessage(
        result.ok
          ? `Synced ${result.pushed} event(s); ${result.pendingRemaining} still waiting.`
          : `${result.error ?? 'Sync unavailable'} (${result.pendingRemaining} waiting locally).`
      );
    } catch (error) {
      setSyncMessage(error instanceof Error ? `Sync failed: ${error.message}` : 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <FigmaAsset name="logo_green_polygon" size={56} />
          <View style={{ flex: 1 }}>
            <AppText variant="title">RashAnalyzer Lab Hub</AppText>
            <AppText variant="caption" muted>
              XP{' '}
              <AppText variant="caption" accent="inter" weight="bold">
                {stats.xpTotal}
              </AppText>{' '}
              • Lessons{' '}
              <AppText variant="caption" accent="inter" weight="bold">
                {stats.completedLessonIds.length}
              </AppText>{' '}
              • Elo{' '}
              <AppText variant="caption" accent="inter" weight="bold">
                {stats.eloRating}
              </AppText>
            </AppText>
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <AppText variant="subtitle" weight="bold">
            Settings & Progress Sync
          </AppText>
          <TactileButton
            tone="secondary"
            label="Audio, Voice & Coach Settings"
            leftIcon={<Settings size={18} color="#FFFFFF" />}
            onPress={() => setAudioSheetOpen(true)}
            hapticsEnabled={preferences.hapticsEnabled}
          />
          <TactileButton
            tone="neutral"
            label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Lab Mode'}
            leftIcon={<SunMoon size={18} color={colors.textPrimary} />}
            onPress={() => setPreference(isDark ? 'light' : 'dark')}
            hapticsEnabled={preferences.hapticsEnabled}
          />
          <TactileButton
            tone="primary"
            label={syncing ? 'Syncing...' : `Sync Now (${stats.pendingSyncCount} pending)`}
            disabled={syncing}
            leftIcon={<CloudUpload size={18} color="#FFFFFF" />}
            onPress={() => void handleSync()}
            hapticsEnabled={preferences.hapticsEnabled}
          />
          {syncMessage ? (
            <AppText variant="caption" accent="inter" muted>
              {syncMessage}
            </AppText>
          ) : null}
        </View>

        <AccountCard />

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <AppText variant="subtitle" weight="bold">
            Upcoming Lab Modules (Phases 3–4)
          </AppText>
          <View style={styles.moduleRow}>
            <ShieldCheck size={20} color={colors.brandPrimary} />
            <AppText variant="body">Role Admission Exams (Commander, Worker, Admin)</AppText>
          </View>
          <View style={styles.moduleRow}>
            <Cpu size={20} color={colors.brandSecondary} />
            <AppText variant="body">Robosa & Laslink Project Tracker</AppText>
          </View>
          <View style={styles.moduleRow}>
            <Calculator size={20} color={colors.xpGold} />
            <AppText variant="body">Scientific Calculator & Formula Reference</AppText>
          </View>
        </View>
      </ScrollView>

      <AudioControlSheet
        visible={audioSheetOpen}
        onClose={() => setAudioSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: Spacing.xl, gap: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  card: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  moduleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
