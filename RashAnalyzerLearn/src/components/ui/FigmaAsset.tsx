import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Award,
  FlaskConical,
  Hexagon,
  Package,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react-native';

import { useAppTheme } from '@/theme/ThemeProvider';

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
 * Typed slot wrapper for Figma artwork.
 * Until SVG/PNG exports are placed in assets/figma/ and registered here,
 * it renders crisp Lucide/vector fallbacks with matching dimensions so layout never breaks.
 */
export function FigmaAsset({ name, size = 40 }: FigmaAssetProps) {
  const { colors } = useAppTheme();

  switch (name) {
    case 'logo_green_polygon':
      return (
        <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.28, backgroundColor: colors.brandPrimary }]}>
          <Hexagon size={size * 0.62} color="#FFFFFF" strokeWidth={2.5} />
        </View>
      );
    case 'coach_happy':
      return (
        <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.successBg, borderColor: colors.brandPrimary, borderWidth: 2 }]}>
          <Sparkles size={size * 0.54} color={colors.brandPrimary} />
        </View>
      );
    case 'coach_warning':
      return (
        <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.errorBg, borderColor: colors.heartCoral, borderWidth: 2 }]}>
          <Shield size={size * 0.54} color={colors.heartCoral} />
        </View>
      );
    case 'chest_closed':
    case 'chest_open':
      return (
        <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: colors.xpGold }]}>
          <Package size={size * 0.55} color="#0F172A" />
        </View>
      );
    case 'trophy_unit':
      return (
        <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.xpGold }]}>
          <Trophy size={size * 0.55} color="#0F172A" />
        </View>
      );
    case 'coach_thinking':
      return (
        <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.bgElevated, borderColor: colors.brandSecondary, borderWidth: 2 }]}>
          <Award size={size * 0.54} color={colors.brandSecondary} />
        </View>
      );
    case 'coach_neutral':
    default:
      return (
        <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.bgElevated, borderColor: colors.brandPrimary, borderWidth: 2 }]}>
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
