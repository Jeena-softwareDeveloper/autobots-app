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
      mode: 'light',
      setMode: (mode) => set({ mode })
    }),
    {
      name: 'jeenora_theme_mode',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        if (version < 2) {
          return { mode: 'light' } as ThemeState;
        }
        const raw = persistedState as { mode?: ThemeMode } | undefined;
        const mode: ThemeMode =
          raw?.mode === 'light' || raw?.mode === 'dark' || raw?.mode === 'system'
            ? raw.mode
            : 'light';
        return { mode } as ThemeState;
      }
    }
  )
);
