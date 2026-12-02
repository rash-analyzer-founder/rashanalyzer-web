import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { io, type Socket } from 'socket.io-client';
import {
  ArrowDown,
  ArrowUp,
  Gem,
  RefreshCw,
  Trophy,
} from 'lucide-react-native';

import {
  fetchCurrentLeague,
  getAccountToken,
  getBackendUrl,
  type CurrentLeague,
} from '@/api/backendClient';
import { AppText } from '@/components/ui/AppText';
import { TactileButton } from '@/components/ui/TactileButton';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export default function LeaguesScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const isFocused = useIsFocused();
  const [league, setLeague] = useState<CurrentLeague | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [hasAccount, setHasAccount] = useState(false);

  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    let socket: Socket | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const refresh = async (initial = false) => {
      try {
        const current = await fetchCurrentLeague();
        if (!active) return;
        setLeague(current);
        setError('');
        if (initial) setLoading(false);
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError instanceof Error ? requestError.message : 'Unable to load league standings.'
        );
        if (initial) setLoading(false);
      }
    };

    const connect = async () => {
      try {
        const token = await getAccountToken();
        if (!active) return;
        setLoading(true);
        setLeague(null);
        setHasAccount(Boolean(token));
        setError('');
        setConnected(false);
        if (!token) {
          setError('Create a profile or sign in to join the weekly league.');
          setLoading(false);
          return;
        }
        await refresh(true);
        if (!active) return;
        const backendUrl = getBackendUrl();
        if (!backendUrl) {
          setError('Backend URL is not configured for this device.');
          return;
        }
        socket = io(backendUrl, {
          auth: { token },
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 10_000,
        });
        socket.on('connect', () => {
          if (active) setConnected(true);
        });
        socket.on('disconnect', () => {
          if (active) setConnected(false);
        });
        socket.on('connect_error', (connectError: Error) => {
          if (active) setError(`Live updates unavailable: ${connectError.message}`);
        });
        socket.on('league:standings-updated', () => void refresh());
        pollTimer = setInterval(() => void refresh(), 30_000);
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError instanceof Error ? requestError.message : 'Unable to connect to the league.'
        );
        setLoading(false);
      }
    };

    void connect();
    return () => {
      active = false;
      socket?.disconnect();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [isFocused]);

  const weekEndLabel = league
    ? new Date(league.weekEndsAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : '';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppText variant="display">Leagues</AppText>
        <AppText variant="body" muted>
          Earn XP as you learn and climb the weekly standings.
        </AppText>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.leagueHeader}>
            <View style={styles.row}>
              <Trophy size={22} color={colors.xpGold} />
              <AppText variant="subtitle" weight="bold">
                {league ? `${league.tier} League` : 'Weekly League'}
              </AppText>
            </View>
            <View style={styles.liveLabel}>
              <View
                style={[
                  styles.liveDot,
                  { backgroundColor: connected ? colors.brandPrimary : colors.xpGold },
                ]}
              />
              <AppText variant="meta" muted>
                {connected
                  ? 'LIVE'
                  : loading
                    ? 'CONNECTING'
                    : hasAccount
                      ? league
                        ? 'RECONNECTING'
                        : 'UNAVAILABLE'
                      : 'SIGN IN'}
              </AppText>
            </View>
          </View>

          {loading ? (
            <AppText variant="caption" muted>Loading your division…</AppText>
          ) : league ? (
            <>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <AppText variant="meta" muted>YOUR RANK</AppText>
                  <AppText variant="title" accent="inter" weight="bold">
                    {league.rank === null ? '—' : `#${league.rank}`}
                  </AppText>
                </View>
                <View style={styles.summaryItem}>
                  <AppText variant="meta" muted>WEEKLY XP</AppText>
                  <AppText variant="title" accent="inter" weight="bold" color={colors.xpGold}>
                    {league.weeklyXp}
                  </AppText>
                </View>
                <View style={styles.summaryItem}>
                  <AppText variant="meta" muted>MEMBERS</AppText>
                  <AppText variant="title" accent="inter" weight="bold">
                    {league.divisionSize}/30
                  </AppText>
                </View>
              </View>
              <AppText variant="caption" muted>
                Week ends {weekEndLabel}. Top {league.promotionSlots} promote; bottom{' '}
                {league.demotionSlots} demote when the division has at least five members.
              </AppText>
              <View style={styles.movementRow}>
                <ArrowUp size={16} color={colors.brandPrimary} />
                <AppText variant="meta" color={colors.brandPrimary}>
                  Top {league.promotionSlots} promotion place(s)
                </AppText>
                <ArrowDown size={16} color={colors.heartCoral} />
                <AppText variant="meta" color={colors.heartCoral}>
                  Bottom {league.demotionSlots} demotion place(s)
                </AppText>
              </View>
              {league.standings.map((member) => (
                <View
                  key={member.id}
                  style={[styles.rankRow, { borderTopColor: colors.borderSubtle }]}
                >
                  <AppText variant="label" accent="inter" weight="bold" style={styles.rankNum}>
                    #{member.rank}
                  </AppText>
                  <View style={{ flex: 1 }}>
                    <AppText variant="label">{member.displayName}</AppText>
                    <AppText variant="meta" muted>@{member.username}</AppText>
                  </View>
                  <AppText variant="label" accent="inter" weight="bold" color={colors.brandPrimary}>
                    {member.weeklyXp} XP
                  </AppText>
                </View>
              ))}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Refresh league standings"
                onPress={() => void fetchCurrentLeague().then(setLeague).catch((requestError: unknown) =>
                  setError(requestError instanceof Error ? requestError.message : 'Unable to refresh standings.')
                )}
                style={[styles.refreshButton, { backgroundColor: colors.bgElevated }]}
              >
                <RefreshCw size={16} color={colors.textPrimary} />
                <AppText variant="meta">Refresh standings</AppText>
              </Pressable>
            </>
          ) : (
            <>
              <AppText variant="body" muted>{error}</AppText>
              <TactileButton
                label="Create a profile or sign in"
                leftIcon={<Gem size={18} color="#FFFFFF" />}
                onPress={() => router.push('/(tabs)/profile')}
              />
            </>
          )}
          {league && error ? <AppText variant="caption" color={colors.xpGold}>{error}</AppText> : null}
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
  leagueHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  liveLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  summaryItem: { flex: 1, gap: 4 },
  movementRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  rankRow: {
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rankNum: { width: 32 },
  refreshButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radii.md,
    padding: Spacing.sm,
  },
});
