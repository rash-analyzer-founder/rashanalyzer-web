import React from 'react';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { StockfishHostProps } from './StockfishHost.native';

export function StockfishHost({ onError }: StockfishHostProps) {
  const { colors } = useAppTheme();
  React.useEffect(() => {
    onError('Offline Stockfish is unavailable on this platform.');
  }, [onError]);

  return (
    <AppText variant="caption" color={colors.heartCoral}>
      Offline Stockfish is unavailable on this platform.
    </AppText>
  );
}
