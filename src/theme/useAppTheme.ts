import { useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { profileService } from '../services/profileService';
import { useAuthStore } from '../store/authStore';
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
  const setStoreMode = useThemeStore((s) => s.setMode);

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      setStoreMode(nextMode);
      const authState = useAuthStore.getState();
      if (authState.status !== 'authenticated') {
        return;
      }
      if (authState.profile && authState.profile.preferredTheme !== nextMode) {
        authState.updateProfile({
          ...authState.profile,
          preferredTheme: nextMode
        });
      }
      void profileService
        .updateMe({ preferredTheme: nextMode })
        .then((updated) => {
          if (useThemeStore.getState().mode === nextMode) {
            useAuthStore.getState().updateProfile(updated);
          }
        })
        .catch(() => undefined);
    },
    [setStoreMode]
  );

  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return { mode, isDark, colors, setMode };
}
