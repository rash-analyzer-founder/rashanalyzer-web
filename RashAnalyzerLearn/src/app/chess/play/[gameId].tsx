import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react-native';

import { LAB_BOT_PRESETS, pickLabBotMove } from '@/ai/chess/botEngine';
import { playReactionClip } from '@/ai/tts/clipPlayer';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { AppText } from '@/components/ui/AppText';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { TactileButton } from '@/components/ui/TactileButton';
import { saveCompletedChessGame } from '@/db/chessGames';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export default function ChessPlayScreen() {
  const { gameId, mode = 'pass_play', botId } = useLocalSearchParams<{
    gameId: string;
    mode?: string;
    botId?: string;
  }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const { preferences, updatePreferences, refreshState } = useAppState();

  const [game, setGame] = useState(() => new Chess());
  const [fen, setFen] = useState(() => game.fen());
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const savedGameId = useRef<string | null>(null);
  const savingGame = useRef(false);

  const activeBot = useMemo(
    () => LAB_BOT_PRESETS.find((b) => b.id === botId) ?? LAB_BOT_PRESETS[0],
    [botId]
  );

  const statusText = useMemo(() => {
    if (game.isCheckmate()) return `Checkmate! ${game.turn() === 'w' ? 'Black' : 'White'} wins`;
    if (game.isDraw()) return 'Draw';
    return `${game.turn() === 'w' ? 'White' : 'Black'} to move${game.inCheck() ? ' (Check!)' : ''}`;
  }, [game]);

  const persistFinishedGame = async (finishedGame: Chess) => {
    if (!gameId || savingGame.current || savedGameId.current === gameId) return;

    savingGame.current = true;
    setSaveStatus('saving');
    setSaveError(null);
    try {
      await saveCompletedChessGame({
        id: gameId,
        mode,
        opponentId: mode === 'bot' || mode === 'clone' ? activeBot.id : 'local_player',
        playerColor: 'white',
        pgn: finishedGame.pgn(),
        result: finishedGame.isCheckmate()
          ? finishedGame.turn() === 'w'
            ? '0-1'
            : '1-0'
          : '1/2-1/2',
        termination: finishedGame.isCheckmate() ? 'checkmate' : 'draw',
        playedAt: new Date().toISOString(),
      });
      savedGameId.current = gameId;
      setSaveStatus('saved');
      try {
        await refreshState();
      } catch (error) {
        setSaveError(
          error instanceof Error ? `Game saved, but stats could not refresh: ${error.message}` :
            'Game saved, but stats could not refresh.'
        );
      }
    } catch (error) {
      setSaveStatus('error');
      setSaveError(error instanceof Error ? error.message : 'Unable to save the completed game.');
    } finally {
      savingGame.current = false;
    }
  };

  const handlePlayerMove = (uci: string) => {
    const next = new Chess(game.fen());
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length > 4 ? uci[4] : undefined;
    const move = next.move({ from, to, promotion });
    if (!move) return;

    void playReactionClip(
      next.inCheck() ? 'chess_check' : move.captured ? 'chess_capture' : 'chess_move',
      preferences.sfxEnabled
    );

    if ((mode === 'bot' || mode === 'clone') && !next.isGameOver()) {
      const botSan = pickLabBotMove(next.fen(), activeBot);
      if (botSan) next.move(botSan);
    }

    setGame(next);
    setFen(next.fen());
    if (next.isGameOver()) void persistFinishedGame(next);
  };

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
            {mode === 'pass_play'
              ? 'Pass & Play'
              : mode === 'clone'
                ? 'Vs. Clone Bot'
                : activeBot.name}
          </AppText>
          <AppText variant="caption" muted>
            {statusText}
          </AppText>
        </View>
        <Pressable
          accessibilityLabel="Flip chess board"
          onPress={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
        >
          <ArrowUpDown size={18} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Mute sound"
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
          accessibilityLabel="Open audio settings"
          onPress={() => setAudioSheetOpen(true)}
          style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
        >
          <SlidersHorizontal size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <ChessBoard
          fen={fen}
          orientation={orientation}
          interactive={!game.isGameOver()}
          onMoveUci={handlePlayerMove}
        />

        {game.isGameOver() ? (
          <View style={styles.saveStatus}>
            <AppText
              variant="caption"
              color={saveStatus === 'error' ? colors.heartCoral : colors.textMuted}
            >
              {saveError ??
                (saveStatus === 'saved'
                  ? 'Completed game saved for review and sync.'
                  : saveStatus === 'saving'
                    ? 'Saving completed game...'
                    : 'Completed game is ready to save.')}
            </AppText>
            {saveStatus === 'error' ? (
              <TactileButton
                tone="secondary"
                label="Retry Save"
                onPress={() => void persistFinishedGame(game)}
                hapticsEnabled={preferences.hapticsEnabled}
              />
            ) : null}
          </View>
        ) : null}

        <View
          style={[
            styles.pgnCard,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <AppText variant="meta" muted>
            MOVES (PGN)
          </AppText>
          <AppText variant="caption" accent="inter">
            {game.history().join(' ') || 'No moves played yet.'}
          </AppText>
        </View>

        <TactileButton
          tone="secondary"
          label={saveStatus === 'saved' ? 'Open Game Review' : 'Review After Game Ends'}
          disabled={saveStatus !== 'saved'}
          leftIcon={<BarChart3 size={18} color="#FFFFFF" />}
          onPress={() =>
            router.push({
              pathname: '/chess/review/[gameId]',
              params: { gameId: gameId ?? 'local_game' },
            })
          }
          hapticsEnabled={preferences.hapticsEnabled}
        />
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
  pgnCard: {
    borderWidth: 2,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: 4,
  },
  saveStatus: { gap: Spacing.sm },
});
