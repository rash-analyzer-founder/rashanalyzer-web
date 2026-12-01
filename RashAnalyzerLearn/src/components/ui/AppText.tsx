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

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  weight?: AppTextWeight;
  /**
   * Default is Lexend Deca ('lexend'). Use 'inter' sparingly for dense metadata,
   * PGN move notation, timestamps, and numeric stat tables.
   */
  accent?: 'lexend' | 'inter';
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

function resolveFontFamily(accent: 'lexend' | 'inter', weight: AppTextWeight): string {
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

  const resolvedAccent: 'lexend' | 'inter' = accent ?? (variant === 'meta' ? 'inter' : 'lexend');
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
