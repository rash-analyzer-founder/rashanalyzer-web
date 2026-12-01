import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeartHandshake, RotateCcw, Target } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { TactileButton } from '@/components/ui/TactileButton';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export default function PracticeScreen() {
  const { colors } = useAppTheme();
  const { stats, preferences, refillHearts } = useAppState();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppText variant="display">Practice Hub</AppText>
        <AppText variant="body" muted>
          Spaced repetition, mistake bank, and Chess Game Review puzzles live here—100% offline.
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
            Wrong answers from Hyper-Math, CS, and Chess Blunders automatically queue here for
            targeted practice.
          </AppText>
          <TactileButton
            tone="secondary"
            label={stats.mistakeCount > 0 ? 'Practice Mistakes' : 'No Pending Mistakes Yet'}
            disabled={stats.mistakeCount === 0}
            onPress={() => {}}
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
});
