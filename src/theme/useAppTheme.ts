import { useColorScheme } from 'react-native';
import { DARK_COLORS, LIGHT_COLORS, type ThemeColors, type ThemeMode } from './themePalette';
import { useThemeStore } from './themeStore';

export interface ResolvedAppTheme {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
}

export function useAppTheme(): ResolvedAppTheme {
  const systemScheme = useColorScheme();
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return { mode, isDark, colors, setMode };
}
