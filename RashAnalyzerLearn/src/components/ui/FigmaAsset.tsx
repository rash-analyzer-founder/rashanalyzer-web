import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import {
  Award,
  FlaskConical,
  Package,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react-native';

import { useAppTheme } from '@/theme/ThemeProvider';

const RASH_LOGO = require('@/assets/brand/RashAnalyzerAppLogoRainbowversion.png');

export type FigmaAssetKey =
  | 'logo_green_polygon'
  | 'coach_neutral'
  | 'coach_happy'
  | 'coach_thinking'
  | 'coach_warning'
  | 'chest_closed'
  | 'chest_open'
  | 'trophy_unit';

export interface FigmaAssetProps {
  name: FigmaAssetKey;
  size?: number;
}

/**
 * Typed slot wrapper for brand & Figma artwork.
 * Uses the wired RashAnalyzer logo for brand identity and crisp Lucide/vector
 * fallbacks for mascot/chest/trophy slots until Figma SVGs/PNGs are exported.
 */
export function FigmaAsset({ name, size = 40 }: FigmaAssetProps) {
  const { colors } = useAppTheme();

  switch (name) {
    case 'logo_green_polygon':
      return (
        <Image
          source={RASH_LOGO}
          style={{ width: size, height: size, borderRadius: size * 0.24 }}
          resizeMode="contain"
        />
      );
    case 'coach_happy':
      return (
        <View
          style={[
            styles.badge,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.successBg,
              borderColor: colors.brandPrimary,
              borderWidth: 2,
            },
          ]}
        >
          <Sparkles size={size * 0.54} color={colors.brandPrimary} />
        </View>
      );
    case 'coach_warning':
      return (
        <View
          style={[
            styles.badge,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.errorBg,
              borderColor: colors.heartCoral,
              borderWidth: 2,
            },
          ]}
        >
          <Shield size={size * 0.54} color={colors.heartCoral} />
        </View>
      );
    case 'chest_closed':
    case 'chest_open':
      return (
        <View
          style={[
            styles.badge,
            {
              width: size,
              height: size,
              borderRadius: size * 0.3,
              backgroundColor: name === 'chest_open' ? colors.brandPrimary : colors.xpGold,
            },
          ]}
        >
          <Package size={size * 0.55} color={name === 'chest_open' ? '#FFFFFF' : '#0F172A'} />
        </View>
      );
    case 'trophy_unit':
      return (
        <View
          style={[
            styles.badge,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.xpGold },
          ]}
        >
          <Trophy size={size * 0.55} color="#0F172A" />
        </View>
      );
    case 'coach_thinking':
      return (
        <View
          style={[
            styles.badge,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.bgElevated,
              borderColor: colors.brandSecondary,
              borderWidth: 2,
            },
          ]}
        >
          <Award size={size * 0.54} color={colors.brandSecondary} />
        </View>
      );
    case 'coach_neutral':
    default:
      return (
        <View
          style={[
            styles.badge,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.bgElevated,
              borderColor: colors.brandPrimary,
              borderWidth: 2,
            },
          ]}
        >
          <FlaskConical size={size * 0.54} color={colors.brandPrimary} />
        </View>
      );
  }
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
