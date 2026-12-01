import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Award, Flame, Gem, Trophy } from 'lucide-react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

const SAMPLE_LAB_RANKINGS = [
  { name: 'Rashdan', role: 'CEO / Lead', xp: 1420 },
  { name: 'Rafan', role: 'Main Lab', xp: 980 },
  { name: 'Tafeef', role: 'Main Lab', xp: 840 },
  { name: 'Rashik', role: 'Main Lab', xp: 790 },
  { name: 'Taslim', role: 'Main Lab', xp: 620 },
  { name: 'Talib', role: 'Main Lab', xp: 510 },
  { name: 'Rashmi / Raudza', role: 'Junior Lab', xp: 470 },
];

export default function LeaguesScreen() {
  const { colors } = useAppTheme();
  const { stats } = useAppState();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppText variant="display">Quests & Leagues</AppText>
        <AppText variant="body" muted>
          Weekly RashAnalyzer leaderboard syncs automatically whenever you reconnect.
        </AppText>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.row}>
            <Flame size={20} color={colors.streakAmber} />
            <AppText variant="subtitle" weight="bold">
              Daily Quests
            </AppText>
          </View>
          <View style={styles.questRow}>
            <Award size={18} color={colors.brandPrimary} />
            <AppText variant="body" style={{ flex: 1 }}>
              Complete 1 Hyper-Math or Chess lesson today
            </AppText>
            <AppText variant="meta" weight="bold" color={colors.xpGold}>
              +20 XP
            </AppText>
          </View>
          <View style={styles.questRow}>
            <Gem size={18} color={colors.gemCyan} />
            <AppText variant="body" style={{ flex: 1 }}>
              Your total XP this device:{' '}
              <AppText variant="body" accent="inter" weight="bold">
                {stats.xpTotal}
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
          <View style={styles.row}>
            <Trophy size={20} color={colors.xpGold} />
            <AppText variant="subtitle" weight="bold">
              RashAnalyzer Lab Standings
            </AppText>
          </View>
          {SAMPLE_LAB_RANKINGS.map((member, index) => (
            <View
              key={member.name}
              style={[styles.rankRow, { borderTopColor: colors.borderSubtle }]}
            >
              <AppText variant="label" accent="inter" weight="bold" style={styles.rankNum}>
                #{index + 1}
              </AppText>
              <View style={{ flex: 1 }}>
                <AppText variant="label">{member.name}</AppText>
                <AppText variant="meta" muted>
                  {member.role}
                </AppText>
              </View>
              <AppText variant="label" accent="inter" weight="bold" color={colors.brandPrimary}>
                {member.xp} XP
              </AppText>
            </View>
          ))}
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
  questRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rankRow: {
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rankNum: { width: 28 },
});
