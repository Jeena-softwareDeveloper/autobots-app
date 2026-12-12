import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ThemeMode } from './themePalette';

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      setMode: (mode) => set({ mode })
    }),
    {
      name: 'jeenora_theme_mode',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        const raw = persistedState as { mode?: ThemeMode } | undefined;
        // v1/v2 defaulted to light; from v3 onward default follows the phone theme.
        if (version < 3 && (!raw?.mode || raw.mode === 'light')) {
          return { mode: 'system' } as ThemeState;
        }
        const mode: ThemeMode =
          raw?.mode === 'light' || raw?.mode === 'dark' || raw?.mode === 'system'
            ? raw.mode
            : 'system';
        return { mode } as ThemeState;
      }
    }
  )
);
