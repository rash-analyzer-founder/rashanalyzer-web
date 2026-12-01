import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react-native';

import { analyzePgnGame, type GameReviewReport } from '@/ai/chess/gameReview';
import { voiceEngine } from '@/ai/tts/voiceEngine';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { AppText } from '@/components/ui/AppText';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { ChessBadgeColors, Radii, Spacing } from '@/theme/tokens';

const SAMPLE_PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4';

export default function GameReviewScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const { preferences, updatePreferences } = useAppState();

  const [report, setReport] = useState<GameReviewReport | null>(null);
  const [moveIndex, setMoveIndex] = useState(0);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void analyzePgnGame(SAMPLE_PGN).then((res) => {
      if (active) setReport(res);
    });
    return () => {
      active = false;
    };
  }, [gameId]);

  const currentMove = report?.moves[moveIndex];
  const badgeColor = currentMove
    ? ChessBadgeColors[currentMove.classification]
    : colors.brandPrimary;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle" weight="bold">
            Game Review
          </AppText>
          <AppText variant="meta" muted>
            {report
              ? `White ${report.whiteAccuracy}% • Black ${report.blackAccuracy}%`
              : 'Analyzing offline with Stockfish...'}
          </AppText>
        </View>
        <Pressable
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
          accessibilityLabel="Open audio and coach settings"
          onPress={() => setAudioSheetOpen(true)}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
        >
          <SlidersHorizontal size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <ChessBoard
          fen={
            currentMove?.fenAfter ??
            'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
          }
          interactive={false}
        />

        {currentMove ? (
          <View
            style={[
              styles.coachCard,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <FigmaAsset name="coach_thinking" size={44} />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.badgeRow}>
                <View style={[styles.badge, { backgroundColor: badgeColor }]}>
                  <AppText variant="meta" weight="bold" color="#FFFFFF">
                    {currentMove.classification.toUpperCase()}
                  </AppText>
                </View>
                <AppText variant="label" accent="inter" weight="bold">
                  {currentMove.san}
                </AppText>
              </View>
              <AppText variant="body">{currentMove.coachLine}</AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Speak coach explanation"
              onPress={() =>
                void voiceEngine.speak(currentMove.coachLine, {
                  voiceEnabled: true,
                  speed: preferences.voiceSpeed,
                })
              }
              style={[styles.iconBtn, { backgroundColor: colors.bgElevated }]}
            >
              <Volume2 size={18} color={colors.brandPrimary} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.navRow}>
          <Pressable
            disabled={moveIndex <= 0}
            onPress={() => setMoveIndex((i) => Math.max(0, i - 1))}
            style={[
              styles.stepBtn,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <ChevronLeft size={22} color={colors.textPrimary} />
            <AppText variant="label">Prev</AppText>
          </Pressable>
          <AppText variant="label" accent="inter" weight="bold">
            Move {moveIndex + 1} / {report?.moves.length ?? 0}
          </AppText>
          <Pressable
            disabled={!report || moveIndex >= report.moves.length - 1}
            onPress={() =>
              setMoveIndex((i) => Math.min((report?.moves.length ?? 1) - 1, i + 1))
            }
            style={[
              styles.stepBtn,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <AppText variant="label">Next</AppText>
            <ChevronRight size={22} color={colors.textPrimary} />
          </Pressable>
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
  header: {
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
  body: { padding: Spacing.lg, gap: Spacing.lg },
  coachCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.md,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  badge: { borderRadius: Radii.pill, paddingHorizontal: 8, paddingVertical: 2 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  stepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 46,
    borderWidth: 2,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.lg,
  },
});
