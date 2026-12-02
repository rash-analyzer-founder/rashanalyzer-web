import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import {
  analyzePgnGame,
  type GameAnalysisProgress,
  type GameReviewReport,
} from '@/ai/chess/gameReview';
import { ANALYSIS_CONFIG } from '@/ai/chess/analysisConfig';
import { getStockfishAssets } from '@/ai/chess/stockfishAssets';
import { voiceEngine } from '@/ai/tts/voiceEngine';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { StockfishHost } from '@/components/chess/StockfishHost';
import { AppText } from '@/components/ui/AppText';
import { AudioControlSheet } from '@/components/ui/AudioControlSheet';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { TactileButton } from '@/components/ui/TactileButton';
import { getChessGame } from '@/db/chessGames';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { ChessBadgeColors, Radii, Spacing } from '@/theme/tokens';

const SAMPLE_PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4';
const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const GRAPH_WIDTH = 320;
const GRAPH_HEIGHT = 96;

export default function GameReviewScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const { preferences, updatePreferences } = useAppState();
  const { width } = useWindowDimensions();
  const desktopLayout = Platform.OS === 'web' && width >= 980;

  const [report, setReport] = useState<GameReviewReport | null>(null);
  const [sourcePgn, setSourcePgn] = useState<string | null>(null);
  const [moveIndex, setMoveIndex] = useState(-1);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [engineMount, setEngineMount] = useState(0);
  const [analysisAttempt, setAnalysisAttempt] = useState(0);
  const [analysisDepth, setAnalysisDepth] = useState<number>(ANALYSIS_CONFIG.defaultOfflineDepth);
  const [progress, setProgress] = useState<GameAnalysisProgress | null>(null);
  const [licenseVisible, setLicenseVisible] = useState(false);
  const [licenseText, setLicenseText] = useState('');
  const [noticeText, setNoticeText] = useState('');
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const analysisController = useRef<AbortController | null>(null);

  const handleEngineReady = useCallback(() => {
    setEngineReady(true);
    setEngineError(null);
  }, []);

  const handleEngineError = useCallback((message: string) => {
    setEngineReady(false);
    setEngineError(message);
  }, []);

  useEffect(() => {
    let active = true;
    setSourcePgn(null);
    setReport(null);
    setMoveIndex(-1);
    setReviewError(null);

    const loadGame = async () => {
      try {
        const savedGame = gameId ? await getChessGame(gameId) : null;
        const pgn = savedGame?.pgn ?? (gameId === 'sample_italian_game' ? SAMPLE_PGN : null);
        if (!pgn) {
          throw new Error('No saved game was found. Finish a chess game before opening its review.');
        }
        if (active) setSourcePgn(pgn);
      } catch (error) {
        if (active) {
          setReviewError(
            error instanceof Error ? error.message : 'Unable to load this game for review.'
          );
        }
      }
    };

    void loadGame();
    return () => {
      active = false;
    };
  }, [gameId]);

  useEffect(() => {
    if (!sourcePgn || !engineReady) return;

    const controller = new AbortController();
    analysisController.current = controller;
    setReport(null);
    setMoveIndex(-1);
    setProgress({ completedPlies: 0, totalPlies: 0 });
    setReviewError(null);

    void analyzePgnGame(
      sourcePgn,
      analysisDepth,
      (nextProgress) => {
        if (!controller.signal.aborted) setProgress(nextProgress);
      },
      controller.signal
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setReport(result);
          setProgress({
            completedPlies: result.moves.length,
            totalPlies: result.moves.length,
          });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setReviewError(
          error instanceof Error ? error.message : 'Stockfish could not analyze this game.'
        );
      });

    return () => {
      controller.abort();
      if (analysisController.current === controller) analysisController.current = null;
    };
  }, [analysisAttempt, analysisDepth, engineReady, sourcePgn]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !report) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))
      ) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setMoveIndex((index) => Math.max(-1, index - 1));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setMoveIndex((index) => Math.min(report.moves.length - 1, index + 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [report]);

  const openLicense = async () => {
    setLicenseError(null);
    try {
      const assets = await getStockfishAssets();
      setLicenseText(assets.licenseText);
      setNoticeText(assets.noticeText);
      setLicenseVisible(true);
    } catch (error) {
      setLicenseError(
        error instanceof Error ? error.message : 'Unable to load the bundled Stockfish license.'
      );
    }
  };

  const retryEngine = () => {
    setEngineReady(false);
    setEngineError(null);
    setReviewError(null);
    setEngineMount((value) => value + 1);
  };

  const currentMove = moveIndex >= 0 ? report?.moves[moveIndex] : undefined;
  const currentWinPct = report?.evalSeries[moveIndex + 1];
  const badgeColor = currentMove
    ? ChessBadgeColors[currentMove.classification]
    : colors.brandPrimary;
  const isAnalyzing = Boolean(sourcePgn && engineReady && !report && !reviewError);
  const progressLabel =
    progress && progress.totalPlies > 0
      ? `Analyzing ply ${Math.min(progress.completedPlies + 1, progress.totalPlies)} of ${progress.totalPlies} at depth ${analysisDepth}...`
      : `Starting Stockfish at depth ${analysisDepth}...`;
  const moveList = report?.moves.map((move, index) => {
    const isSelected = index === moveIndex;
    return (
      <Pressable
        key={`${move.ply}-${move.uci}`}
        accessibilityRole="button"
        accessibilityLabel={`Go to move ${move.ply}: ${move.san}`}
        onPress={() => setMoveIndex(index)}
        style={[
          styles.moveChip,
          {
            backgroundColor: isSelected ? colors.brandSecondary : colors.bgSurface,
            borderColor: isSelected ? colors.brandSecondaryShadow : colors.borderSubtle,
          },
        ]}
      >
        <AppText
          variant="label"
          weight="semibold"
          color={isSelected ? '#FFFFFF' : colors.textPrimary}
        >
          {Math.ceil(move.ply / 2)}{move.color === 'w' ? '.' : '...'} {move.san}
        </AppText>
      </Pressable>
    );
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to chess"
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
              : engineError
                ? 'Stockfish unavailable'
                : reviewError
                  ? 'Review could not be loaded'
                  : engineReady
                    ? progressLabel
                    : 'Loading offline Stockfish...'}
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

      <ScrollView contentContainerStyle={styles.body}>
        {engineError ? (
          <View style={styles.statusCard}>
            <AppText variant="body" color={colors.heartCoral}>
              {engineError}
            </AppText>
            <TactileButton
              tone="secondary"
              label="Retry Stockfish"
              onPress={retryEngine}
              hapticsEnabled={preferences.hapticsEnabled}
            />
          </View>
        ) : null}

        {reviewError && !engineError ? (
          <View style={styles.statusCard}>
            <AppText variant="body" color={colors.heartCoral}>
              {reviewError}
            </AppText>
            {sourcePgn ? (
              <TactileButton
                tone="secondary"
                label="Retry Analysis"
                onPress={() => setAnalysisAttempt((attempt) => attempt + 1)}
                hapticsEnabled={preferences.hapticsEnabled}
              />
            ) : null}
          </View>
        ) : null}

        {isAnalyzing ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={colors.brandPrimary} />
            <AppText variant="body" muted>
              {progressLabel}
            </AppText>
          </View>
        ) : null}

        {report ? (
          <>
            <View style={desktopLayout ? styles.reviewLayout : undefined}>
              <View style={desktopLayout ? styles.boardColumn : undefined}>
                <View style={styles.depthCard}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="label" weight="bold">
                      Stockfish 19 Lite • Depth {report.depth}
                    </AppText>
                    <AppText variant="caption" muted>
                      Offline engine analysis
                    </AppText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Lower Stockfish depth"
                    disabled={analysisDepth <= 8}
                    onPress={() => setAnalysisDepth((depth) => Math.max(8, depth - 2))}
                    style={[
                      styles.depthButton,
                      {
                        backgroundColor: colors.bgElevated,
                        opacity: analysisDepth <= 8 ? 0.45 : 1,
                      },
                    ]}
                  >
                    <Minus size={18} color={colors.textPrimary} />
                  </Pressable>
                  <AppText variant="meta" accent="inter" weight="bold">
                    {analysisDepth}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Increase Stockfish depth"
                    disabled={analysisDepth >= 16}
                    onPress={() => setAnalysisDepth((depth) => Math.min(16, depth + 2))}
                    style={[
                      styles.depthButton,
                      {
                        backgroundColor: colors.bgElevated,
                        opacity: analysisDepth >= 16 ? 0.45 : 1,
                      },
                    ]}
                  >
                    <Plus size={18} color={colors.textPrimary} />
                  </Pressable>
                </View>

                <ChessBoard
                  fen={currentMove?.fenAfter ?? STARTING_FEN}
                  interactive={false}
                />

                <View
                  style={[
                    styles.evalCard,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View style={styles.evalSummary}>
                    <AppText variant="label" weight="bold">
                      White {currentWinPct?.toFixed(1) ?? '—'}%
                    </AppText>
                    <AppText variant="caption" muted>
                      {moveIndex < 0 ? 'Starting position' : `After ${currentMove?.san}`}
                    </AppText>
                    <AppText variant="label" weight="bold">
                      Black {currentWinPct === undefined ? '—' : (100 - currentWinPct).toFixed(1)}%
                    </AppText>
                  </View>
                  <View style={[styles.winBar, { backgroundColor: colors.bgElevated }]}>
                    <View
                      style={[
                        styles.winBarWhite,
                        {
                          width: `${currentWinPct ?? 50}%`,
                          backgroundColor: colors.textPrimary,
                        },
                      ]}
                    />
                  </View>
                  <EvaluationGraph
                    values={report.evalSeries}
                    selectedIndex={moveIndex + 1}
                    color={colors.brandSecondary}
                    mutedColor={colors.borderSubtle}
                  />
                </View>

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
                          {Math.ceil(currentMove.ply / 2)}
                          {currentMove.color === 'w' ? '.' : '...'} {currentMove.san}
                        </AppText>
                      </View>
                      <AppText variant="body">{currentMove.coachLine}</AppText>
                      <AppText variant="caption" muted>
                        Best move: {currentMove.bestMoveSan} • Move accuracy: {currentMove.accuracy}%
                      </AppText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Speak coach explanation"
                      onPress={() =>
                        void voiceEngine.speak(currentMove.coachLine, {
                          voiceEnabled: preferences.voiceEnabled,
                          speed: preferences.voiceSpeed,
                        })
                      }
                      style={[styles.iconBtn, { backgroundColor: colors.bgElevated }]}
                    >
                      <Volume2 size={18} color={colors.brandPrimary} />
                    </Pressable>
                  </View>
                ) : null}
              </View>

              <View style={desktopLayout ? styles.movesColumn : undefined}>
                <AppText variant="subtitle" weight="bold">Moves</AppText>
                {desktopLayout ? (
                  <ScrollView
                    style={styles.desktopMoveList}
                    contentContainerStyle={styles.moveList}
                    showsVerticalScrollIndicator
                  >
                    {moveList}
                  </ScrollView>
                ) : (
                  <View style={styles.moveList}>{moveList}</View>
                )}

                <View style={styles.navRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous move"
                    disabled={moveIndex < 0}
                    onPress={() => setMoveIndex((index) => Math.max(-1, index - 1))}
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.bgSurface,
                        borderColor: colors.borderSubtle,
                        opacity: moveIndex < 0 ? 0.45 : 1,
                      },
                    ]}
                  >
                    <ChevronLeft size={22} color={colors.textPrimary} />
                    <AppText variant="label">Prev</AppText>
                  </Pressable>
                  <AppText variant="label" accent="inter" weight="bold">
                    {moveIndex < 0 ? 'Start position' : `Ply ${moveIndex + 1} / ${report.moves.length}`}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next move"
                    disabled={moveIndex >= report.moves.length - 1}
                    onPress={() =>
                      setMoveIndex((index) => Math.min(report.moves.length - 1, index + 1))
                    }
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.bgSurface,
                        borderColor: colors.borderSubtle,
                        opacity: moveIndex >= report.moves.length - 1 ? 0.45 : 1,
                      },
                    ]}
                  >
                    <AppText variant="label">Next</AppText>
                    <ChevronRight size={22} color={colors.textPrimary} />
                  </Pressable>
                </View>
              </View>
            </View>
          </>
        ) : null}

        <View style={styles.licenseSection}>
          <AppText variant="meta" muted>
            Stockfish 19 Lite is distributed under GPL-3.0.
          </AppText>
          <Pressable accessibilityRole="button" onPress={() => void openLicense()}>
            <AppText variant="caption" accent="inter" weight="bold" color={colors.brandSecondary}>
              View Stockfish license
            </AppText>
          </Pressable>
          {licenseError ? (
            <AppText variant="caption" color={colors.heartCoral}>
              {licenseError}
            </AppText>
          ) : null}
        </View>
      </ScrollView>

      <StockfishHost
        key={engineMount}
        onReady={handleEngineReady}
        onError={handleEngineError}
      />

      <AudioControlSheet visible={audioSheetOpen} onClose={() => setAudioSheetOpen(false)} />

      <Modal
        visible={licenseVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLicenseVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.licenseModal, { backgroundColor: colors.bgSurface }]}>
            <View style={styles.modalHeader}>
              <AppText variant="subtitle" weight="bold">
                GNU GPL v3 License
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close license"
                onPress={() => setLicenseVisible(false)}
                style={[styles.iconBtn, { backgroundColor: colors.bgElevated }]}
              >
                <ChevronRight
                  size={20}
                  color={colors.textPrimary}
                  style={{ transform: [{ rotate: '90deg' }] }}
                />
              </Pressable>
            </View>
            <ScrollView>
              <AppText variant="caption" accent="inter">
                {noticeText}
              </AppText>
              <AppText variant="caption" accent="inter">
                {licenseText}
              </AppText>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function EvaluationGraph({
  values,
  selectedIndex,
  color,
  mutedColor,
}: {
  values: number[];
  selectedIndex: number;
  color: string;
  mutedColor: string;
}) {
  const points = values
    .map((value, index) => {
      const x = values.length <= 1 ? GRAPH_WIDTH / 2 : (index / (values.length - 1)) * GRAPH_WIDTH;
      const y = GRAPH_HEIGHT - (Math.max(0, Math.min(100, value)) / 100) * GRAPH_HEIGHT;
      return `${x},${y}`;
    })
    .join(' ');
  const selectedValue = values[selectedIndex];
  const selectedX =
    values.length <= 1 ? GRAPH_WIDTH / 2 : (selectedIndex / (values.length - 1)) * GRAPH_WIDTH;
  const selectedY =
    selectedValue === undefined
      ? 0
      : GRAPH_HEIGHT - (Math.max(0, Math.min(100, selectedValue)) / 100) * GRAPH_HEIGHT;

  return (
    <Svg
      width="100%"
      height={GRAPH_HEIGHT + 8}
      viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
      accessibilityLabel="White win probability graph"
    >
      <Line
        x1={0}
        y1={GRAPH_HEIGHT / 2}
        x2={GRAPH_WIDTH}
        y2={GRAPH_HEIGHT / 2}
        stroke={mutedColor}
        strokeDasharray="4 5"
      />
      {points ? (
        <Polyline points={points} fill="none" stroke={color} strokeWidth={3} />
      ) : null}
      {selectedValue !== undefined ? (
        <Circle cx={selectedX} cy={selectedY} r={5} fill={color} />
      ) : null}
    </Svg>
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
  body: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  reviewLayout: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xl },
  boardColumn: { flex: 1, minWidth: 0, gap: Spacing.lg },
  movesColumn: { width: 320, maxWidth: '36%', gap: Spacing.md },
  desktopMoveList: { maxHeight: 560 },
  statusCard: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  loadingCard: {
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.xl,
  },
  depthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: Radii.md,
  },
  depthButton: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evalCard: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  evalSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  winBar: { height: 8, borderRadius: Radii.pill, overflow: 'hidden' },
  winBarWhite: { height: '100%' },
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
  moveList: { gap: Spacing.sm, paddingBottom: Spacing.xs },
  moveChip: {
    width: '100%',
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
  },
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
  licenseSection: { alignItems: 'center', gap: Spacing.xs, paddingVertical: Spacing.sm },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  licenseModal: {
    maxHeight: '85%',
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
});
