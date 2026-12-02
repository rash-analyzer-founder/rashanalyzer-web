import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Minus, Plus, RotateCcw, Volume2 } from 'lucide-react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { voiceEngine } from '@/ai/tts/voiceEngine';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { AppText } from '@/components/ui/AppText';
import { FigmaAsset } from '@/components/ui/FigmaAsset';
import { TactileButton } from '@/components/ui/TactileButton';
import {
  interpolateVars,
  type LessonBlock,
  type LessonPage,
  type PageVars,
  type PageVarValue,
} from '@/curriculum/blocks';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export interface BlockPageRendererProps {
  page: LessonPage;
  initialVars?: PageVars;
  disabled?: boolean;
  onVarsChange?: (vars: PageVars) => void;
  onPageResult?: (correct: boolean, explanation: string) => void;
}

/**
 * Starter composable renderer for Block + Shared Vars lesson pages.
 * Allows building interactive math, CS, physics, and chess lessons purely from JSON.
 */
export function BlockPageRenderer({
  page,
  initialVars,
  disabled = false,
  onVarsChange,
  onPageResult,
}: BlockPageRendererProps) {
  const { colors } = useAppTheme();
  const { preferences } = useAppState();
  const [vars, setVars] = useState<PageVars>(() => ({ ...(initialVars ?? page.vars) }));
  const autoSpokenPageId = useRef<string | null>(null);

  useEffect(() => {
    if (
      autoSpokenPageId.current === page.id ||
      preferences.coachMode !== 'voice_and_text' ||
      !preferences.voiceEnabled
    ) {
      return;
    }
    const autoVoiceBlock = page.blocks.find(
      (b) => b.type === 'coach' && b.voice && b.autoSpeak !== false
    );
    if (autoVoiceBlock && autoVoiceBlock.type === 'coach') {
      autoSpokenPageId.current = page.id;
      void voiceEngine.speak(interpolateVars(autoVoiceBlock.text, vars), {
        voiceEnabled: preferences.voiceEnabled,
        speed: preferences.voiceSpeed,
      });
    }
  }, [page.id, page.blocks, preferences.coachMode, preferences.voiceEnabled, preferences.voiceSpeed, vars]);

  const setVar = (key: string, value: PageVarValue) => {
    if (disabled) return;
    const nextVars = { ...vars, [key]: value };
    setVars(nextVars);
    onVarsChange?.(nextVars);
  };

  const resetVars = () => {
    if (disabled) return;
    const nextVars = { ...page.vars };
    setVars(nextVars);
    onVarsChange?.(nextVars);
  };

  return (
    <View style={styles.page}>
      <View style={styles.topActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reset interactive page values"
          disabled={disabled}
          onPress={resetVars}
          style={[
            styles.resetBtn,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
              opacity: disabled ? 0.5 : 1,
            },
          ]}
        >
          <RotateCcw size={14} color={colors.textMuted} />
          <AppText variant="meta" muted>
            Reset
          </AppText>
        </Pressable>
      </View>

      {page.blocks.map((block) => (
        <BlockItem
          key={block.id}
          block={block}
          vars={vars}
          disabled={disabled}
          setVar={setVar}
          voiceSpeed={preferences.voiceSpeed}
          hapticsEnabled={preferences.hapticsEnabled}
          onPageResult={onPageResult}
        />
      ))}
    </View>
  );
}

function BlockItem({
  block,
  vars,
  disabled,
  setVar,
  voiceSpeed,
  hapticsEnabled,
  onPageResult,
}: {
  block: LessonBlock;
  vars: PageVars;
  disabled: boolean;
  setVar: (key: string, value: PageVarValue) => void;
  voiceSpeed: 0.85 | 1.0 | 1.15;
  hapticsEnabled: boolean;
  onPageResult?: (correct: boolean, explanation: string) => void;
}) {
  const { colors } = useAppTheme();

  if (block.visibleIfVar && vars[block.visibleIfVar.key] !== block.visibleIfVar.equals) {
    return null;
  }

  switch (block.type) {
    case 'coach': {
      const text = interpolateVars(block.text, vars);
      const moodMap = {
        neutral: 'coach_neutral',
        happy: 'coach_happy',
        thinking: 'coach_thinking',
        warning: 'coach_warning',
      } as const;
      return (
        <View
          style={[
            styles.card,
            styles.coachRow,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <FigmaAsset name={moodMap[block.mood]} size={44} />
          <AppText variant="body" style={{ flex: 1 }}>
            {text}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Read coach note aloud"
            onPress={() =>
              void voiceEngine.speak(text, { voiceEnabled: true, speed: voiceSpeed })
            }
            style={[styles.speakBtn, { backgroundColor: colors.bgElevated }]}
          >
            <Volume2 size={16} color={block.voice ? colors.brandPrimary : colors.textMuted} />
          </Pressable>
        </View>
      );
    }

    case 'text':
      return (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <AppText variant="body">{interpolateVars(block.text, vars)}</AppText>
        </View>
      );

    case 'equation':
      return (
        <View
          style={[
            styles.card,
            styles.equationBox,
            { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
          ]}
        >
          <AppText variant="title" accent="mono" weight="bold">
            {interpolateVars(block.expr, vars)}
          </AppText>
          {block.caption ? (
            <AppText variant="caption" muted>
              {interpolateVars(block.caption, vars)}
            </AppText>
          ) : null}
        </View>
      );

    case 'graph': {
      const m = Number(vars.m ?? 1);
      const b = Number(vars.b ?? 0);
      const size = 220;
      const [xMin, xMax] = block.xRange;
      const [yMin, yMax] = block.yRange;
      const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * size;
      const toPxY = (y: number) => size - ((y - yMin) / (yMax - yMin)) * size;
      const y1 = m * xMin + b;
      const y2 = m * xMax + b;

      return (
        <View
          style={[
            styles.card,
            styles.center,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <Svg width={size} height={size}>
            <Line x1={0} y1={toPxY(0)} x2={size} y2={toPxY(0)} stroke={colors.borderSubtle} strokeWidth={2} />
            <Line x1={toPxX(0)} y1={0} x2={toPxX(0)} y2={size} stroke={colors.borderSubtle} strokeWidth={2} />
            <Line
              x1={toPxX(xMin)}
              y1={toPxY(y1)}
              x2={toPxX(xMax)}
              y2={toPxY(y2)}
              stroke={colors.brandPrimary}
              strokeWidth={3}
            />
            {block.targetPoint ? (
              <Circle
                cx={toPxX(block.targetPoint[0])}
                cy={toPxY(block.targetPoint[1])}
                r={6}
                fill={colors.xpGold}
              />
            ) : null}
          </Svg>
        </View>
      );
    }

    case 'sliders':
      return (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          {block.controls.map((ctrl) => {
            const current = Number(vars[ctrl.var] ?? ctrl.min);
            return (
              <View key={ctrl.var} style={styles.sliderRow}>
                <View style={{ flex: 1 }}>
                  <AppText variant="label">{ctrl.label}</AppText>
                  <AppText variant="meta" accent="inter" muted>
                    Range {ctrl.min} to {ctrl.max}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Decrease ${ctrl.label}`}
                  disabled={disabled}
                  onPress={() =>
                    setVar(ctrl.var, Math.max(ctrl.min, Number((current - ctrl.step).toFixed(2))))
                  }
                  style={[styles.stepBtn, { backgroundColor: colors.bgElevated, opacity: disabled ? 0.5 : 1 }]}
                >
                  <Minus size={16} color={colors.textPrimary} />
                </Pressable>
                <AppText variant="subtitle" accent="inter" weight="bold" style={styles.valText}>
                  {current}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Increase ${ctrl.label}`}
                  disabled={disabled}
                  onPress={() =>
                    setVar(ctrl.var, Math.min(ctrl.max, Number((current + ctrl.step).toFixed(2))))
                  }
                  style={[styles.stepBtn, { backgroundColor: colors.bgElevated, opacity: disabled ? 0.5 : 1 }]}
                >
                  <Plus size={16} color={colors.textPrimary} />
                </Pressable>
              </View>
            );
          })}
        </View>
      );

    case 'chess_board': {
      const idx = block.stepVar ? Number(vars[block.stepVar] ?? 0) : 0;
      const clampedIdx = Math.max(0, Math.min(block.fens.length - 1, idx));
      const activeFen = block.fens[clampedIdx] ?? block.fens[0];
      return (
        <ChessBoard
          fen={activeFen}
          orientation={block.orientation ?? 'white'}
          interactive={block.mode === 'puzzle' && !disabled}
          highlightSquares={block.arrows?.[0]}
          onMoveUci={(uci) => {
            if (block.mode === 'puzzle' && block.acceptedMovesUci) {
              onPageResult?.(block.acceptedMovesUci.includes(uci), 'Chess block check complete.');
            }
          }}
        />
      );
    }

    case 'code_trace': {
      const step = block.stepVar ? Number(vars[block.stepVar] ?? 0) : 0;
      const activeLine = block.activeLineByStep?.[step] ?? -1;
      return (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
          ]}
        >
          {block.lines.map((line, i) => (
            <AppText
              key={`${line}-${i}`}
              variant="caption"
              accent="mono"
              color={i === activeLine ? colors.brandPrimary : colors.textPrimary}
            >
              {i + 1}. {interpolateVars(line, vars)}
            </AppText>
          ))}
        </View>
      );
    }

    case 'var_assertion':
      return (
        <View style={styles.assertionWrap}>
          <AppText variant="label">{block.prompt}</AppText>
          <TactileButton
            label="Check Values"
            disabled={disabled}
            hapticsEnabled={hapticsEnabled}
            onPress={() => {
              const passed = Object.entries(block.equals).every(
                ([k, expected]) => vars[k] === expected
              );
              onPageResult?.(passed, block.explanation);
            }}
          />
        </View>
      );

    case 'mcq':
      return (
        <View style={styles.assertionWrap}>
          <AppText variant="subtitle" weight="bold">
            {interpolateVars(block.prompt, vars)}
          </AppText>
          {block.options.map((opt) => (
            <TactileButton
              key={opt.id}
              tone="neutral"
              label={opt.label}
              disabled={disabled}
              hapticsEnabled={hapticsEnabled}
              onPress={() =>
                onPageResult?.(opt.id === block.correctOptionId, block.explanation)
              }
            />
          ))}
        </View>
      );

    case 'custom':
    default:
      return (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <AppText variant="caption" muted>
            Custom block slot: {block.type}
          </AppText>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  page: { gap: Spacing.md },
  topActions: { flexDirection: 'row', justifyContent: 'flex-end' },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  card: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  coachRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  equationBox: { alignItems: 'center', paddingVertical: Spacing.lg },
  center: { alignItems: 'center' },
  sliderRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valText: { minWidth: 36, textAlign: 'center' },
  assertionWrap: { gap: Spacing.sm },
});
