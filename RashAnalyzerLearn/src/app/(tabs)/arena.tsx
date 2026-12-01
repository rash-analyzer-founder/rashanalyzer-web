import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarChart3, Bot, Sparkles, Swords, Users } from 'lucide-react-native';

import { LAB_BOT_PRESETS } from '@/ai/chess/botEngine';
import { AppText } from '@/components/ui/AppText';
import { TactileButton } from '@/components/ui/TactileButton';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export default function ChessArenaScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { stats, preferences } = useAppState();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.head}>
          <View>
            <AppText variant="display">Chess Arena</AppText>
            <AppText variant="caption" muted>
              Play offline bots, member clones, or pass-and-play
            </AppText>
          </View>
          <View
            style={[
              styles.eloPill,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <AppText variant="meta" muted>
              RASH ELO
            </AppText>
            <AppText variant="subtitle" accent="inter" weight="bold">
              {stats.eloRating}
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
            <Users size={22} color={colors.brandPrimary} />
            <AppText variant="subtitle" weight="bold">
              Pass & Play (Offline 2P)
            </AppText>
          </View>
          <AppText variant="body" muted>
            Play on one device with board flip support—ideal for lab sessions without Wi-Fi.
          </AppText>
          <TactileButton
            label="Start Pass & Play Match"
            leftIcon={<Swords size={18} color="#FFFFFF" />}
            onPress={() =>
              router.push({
                pathname: '/chess/play/[gameId]',
                params: { gameId: `pass_play_${Date.now()}`, mode: 'pass_play' },
              })
            }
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
            <Sparkles size={22} color={colors.xpGold} />
            <AppText variant="subtitle" weight="bold">
              My Clone Bot & Lab Clones
            </AppText>
          </View>
          <AppText variant="body" muted>
            Trained locally from your saved PGNs + bundled human-policy.onnx so you can test
            yourself and prebuilt lab member bots offline.
          </AppText>
          <TactileButton
            tone="gold"
            label="Play vs. My Clone Bot"
            onPress={() =>
              router.push({
                pathname: '/chess/play/[gameId]',
                params: { gameId: `clone_${Date.now()}`, mode: 'clone' },
              })
            }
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
            <Bot size={22} color={colors.brandSecondary} />
            <AppText variant="subtitle" weight="bold">
              Lab Preset Bots
            </AppText>
          </View>
          {LAB_BOT_PRESETS.map((bot) => (
            <View
              key={bot.id}
              style={[styles.botRow, { borderTopColor: colors.borderSubtle }]}
            >
              <View style={{ flex: 1 }}>
                <AppText variant="label">
                  {bot.name}{' '}
                  <AppText variant="meta" accent="inter" muted>
                    (~{bot.approxElo})
                  </AppText>
                </AppText>
                <AppText variant="caption" muted>
                  {bot.description}
                </AppText>
              </View>
              <TactileButton
                tone="secondary"
                label="Play"
                onPress={() =>
                  router.push({
                    pathname: '/chess/play/[gameId]',
                    params: { gameId: `bot_${bot.id}_${Date.now()}`, mode: 'bot', botId: bot.id },
                  })
                }
                hapticsEnabled={preferences.hapticsEnabled}
              />
            </View>
          ))}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.row}>
            <BarChart3 size={22} color={colors.gemCyan} />
            <AppText variant="subtitle" weight="bold">
              Sample Game Review
            </AppText>
          </View>
          <AppText variant="body" muted>
            Preview the offline Stockfish + Win% + Coach Voice Game Review workspace.
          </AppText>
          <TactileButton
            tone="neutral"
            label="Open Sample Game Review"
            onPress={() =>
              router.push({
                pathname: '/chess/review/[gameId]',
                params: { gameId: 'sample_italian_game' },
              })
            }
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
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eloPill: {
    borderWidth: 2,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  card: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  botRow: {
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
