import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppText } from './AppText';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export type ButtonTone = 'primary' | 'secondary' | 'neutral' | 'danger' | 'gold';

export interface TactileButtonProps {
  label?: string;
  onPress: () => void;
  tone?: ButtonTone;
  disabled?: boolean;
  hapticsEnabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: string;
  children?: React.ReactNode;
}

export function TactileButton({
  label,
  onPress,
  tone = 'primary',
  disabled = false,
  hapticsEnabled = true,
  leftIcon,
  rightIcon,
  style,
  accessibilityLabel,
  children,
}: TactileButtonProps) {
  const { colors } = useAppTheme();
  const pressed = useSharedValue(0);

  const tonePalette = (() => {
    if (disabled) {
      return {
        bg: colors.bgElevated,
        border: colors.borderSubtle,
        text: colors.textMuted,
      };
    }
    switch (tone) {
      case 'secondary':
        return {
          bg: colors.brandSecondary,
          border: colors.brandSecondaryShadow,
          text: '#FFFFFF',
        };
      case 'danger':
        return {
          bg: colors.heartCoral,
          border: colors.heartCoralShadow,
          text: '#FFFFFF',
        };
      case 'gold':
        return {
          bg: colors.xpGold,
          border: colors.xpGoldShadow,
          text: '#0F172A',
        };
      case 'neutral':
        return {
          bg: colors.bgSurface,
          border: colors.borderSubtle,
          text: colors.textPrimary,
        };
      case 'primary':
      default:
        return {
          bg: colors.brandPrimary,
          border: colors.brandPrimaryShadow,
          text: '#FFFFFF',
        };
    }
  })();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * 3 }],
  }));

  const handlePressIn = () => {
    if (disabled) return;
    pressed.value = withTiming(1, { duration: 60 });
  };

  const handlePressOut = () => {
    pressed.value = withTiming(0, { duration: 90 });
  };

  const handlePress = () => {
    if (disabled) return;
    if (hapticsEnabled) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          styles.button,
          {
            backgroundColor: tonePalette.bg,
            borderColor: tonePalette.border,
          },
          animatedStyle,
          style,
        ]}
      >
        <View style={styles.row}>
          {leftIcon}
          {children ?? (
            <AppText variant="label" weight="bold" color={tonePalette.text}>
              {label}
            </AppText>
          )}
          {rightIcon}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderBottomWidth: 5,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
});
