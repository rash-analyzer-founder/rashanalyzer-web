export const FontFamilies = {
  // Primary typeface: Lexend Deca (most UI, headings, prompts, buttons, coach copy)
  primaryRegular: 'LexendDeca_400Regular',
  primaryMedium: 'LexendDeca_500Medium',
  primarySemiBold: 'LexendDeca_600SemiBold',
  primaryBold: 'LexendDeca_700Bold',
  primaryExtraBold: 'LexendDeca_800ExtraBold',

  // Secondary sprinkles: Inter (dense metadata, timestamps, PGN moves, numeric tables)
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemiBold: 'Inter_600SemiBold',
  interBold: 'Inter_700Bold',

  // Special-page accents (Certificates, Trophy banners, Football Matchday, Code blocks)
  // Uses LexendDeca/monospace until SpaceGrotesk & JetBrainsMono packages are loaded in _layout.tsx.
  displaySpecialBold: 'LexendDeca_800ExtraBold',
  monoRegular: 'monospace',
} as const;

export const LightColors = {
  brandPrimary: '#22C55E',
  brandPrimaryShadow: '#15803D',
  brandSecondary: '#0EA5E9',
  brandSecondaryShadow: '#0369A1',
  xpGold: '#F59E0B',
  xpGoldShadow: '#B45309',
  streakAmber: '#F97316',
  heartCoral: '#EF4444',
  heartCoralShadow: '#B91C1C',
  gemCyan: '#06B6D4',
  bgCanvas: '#FFFFFF',
  bgSurface: '#F8FAFC',
  bgElevated: '#F1F5F9',
  borderSubtle: '#E2E8F0',
  textPrimary: '#0F172A',
  textMuted: '#64748B',
  successBg: '#DCFCE7',
  errorBg: '#FEE2E2',
} as const;

export const DarkColors = {
  brandPrimary: '#22C55E',
  brandPrimaryShadow: '#166534',
  brandSecondary: '#38BDF8',
  brandSecondaryShadow: '#0284C7',
  xpGold: '#FBBF24',
  xpGoldShadow: '#B45309',
  streakAmber: '#FB923C',
  heartCoral: '#F87171',
  heartCoralShadow: '#991B1B',
  gemCyan: '#22D3EE',
  bgCanvas: '#0F172A',
  bgSurface: '#1E293B',
  bgElevated: '#273549',
  borderSubtle: '#334155',
  textPrimary: '#F8FAFC',
  textMuted: '#94A3B8',
  successBg: '#14532D',
  errorBg: '#450A0A',
} as const;

export const ChessBadgeColors = {
  brilliant: '#06B6D4',
  great: '#3B82F6',
  best: '#22C55E',
  excellent: '#4ADE80',
  good: '#84CC16',
  book: '#A16207',
  inaccuracy: '#EAB308',
  mistake: '#F97316',
  miss: '#FB7185',
  blunder: '#EF4444',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export type ThemePalette = { [K in keyof typeof LightColors]: string };
