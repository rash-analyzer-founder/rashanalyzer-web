import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { FontFamilies } from '@/theme/tokens';

export type AppTextWeight = 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';
export type AppTextVariant =
  | 'display'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'label'
  | 'caption'
  | 'meta';

export type AppTextAccent = 'lexend' | 'inter' | 'displaySpecial' | 'mono';

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  weight?: AppTextWeight;
  /**
   * Default is Lexend Deca ('lexend').
   * - 'inter': dense metadata, PGN notation, timestamps, numeric tables
   * - 'displaySpecial': trophy banners, certificates, Football matchday headers
   * - 'mono': CS code blocks, raw equations, FEN strings
   */
  accent?: AppTextAccent;
  muted?: boolean;
  color?: string;
}

const VARIANT_STYLES: Record<AppTextVariant, Pick<TextStyle, 'fontSize' | 'lineHeight'>> = {
  display: { fontSize: 28, lineHeight: 34 },
  title: { fontSize: 22, lineHeight: 28 },
  subtitle: { fontSize: 17, lineHeight: 23 },
  body: { fontSize: 15, lineHeight: 22 },
  label: { fontSize: 14, lineHeight: 19 },
  caption: { fontSize: 12, lineHeight: 17 },
  meta: { fontSize: 11, lineHeight: 15 },
};

function resolveFontFamily(accent: AppTextAccent, weight: AppTextWeight): string {
  if (accent === 'displaySpecial') {
    return FontFamilies.displaySpecialBold;
  }
  if (accent === 'mono') {
    return FontFamilies.monoRegular;
  }
  if (accent === 'inter') {
    switch (weight) {
      case 'medium':
        return FontFamilies.interMedium;
      case 'semibold':
        return FontFamilies.interSemiBold;
      case 'bold':
      case 'extrabold':
        return FontFamilies.interBold;
      default:
        return FontFamilies.interRegular;
    }
  }

  switch (weight) {
    case 'medium':
      return FontFamilies.primaryMedium;
    case 'semibold':
      return FontFamilies.primarySemiBold;
    case 'bold':
      return FontFamilies.primaryBold;
    case 'extrabold':
      return FontFamilies.primaryExtraBold;
    default:
      return FontFamilies.primaryRegular;
  }
}

export function AppText({
  variant = 'body',
  weight,
  accent,
  muted = false,
  color,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { colors } = useAppTheme();

  const resolvedAccent: AppTextAccent = accent ?? (variant === 'meta' ? 'inter' : 'lexend');
  const resolvedWeight: AppTextWeight =
    weight ??
    (variant === 'display' || variant === 'title'
      ? 'bold'
      : variant === 'subtitle' || variant === 'label'
        ? 'semibold'
        : 'regular');

  return (
    <Text
      {...rest}
      style={[
        VARIANT_STYLES[variant],
        {
          fontFamily: resolveFontFamily(resolvedAccent, resolvedWeight),
          color: color ?? (muted ? colors.textMuted : colors.textPrimary),
        },
        resolvedAccent === 'inter' ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
