import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface UiPreferencesState {
  simpleMode: boolean;
  setSimpleMode: (value: boolean) => void;
  toggleSimpleMode: () => void;
}

export const useUiPreferencesStore = create<UiPreferencesState>()(
  persist(
    (set) => ({
      simpleMode: false,
      setSimpleMode: (simpleMode) => set({ simpleMode }),
      toggleSimpleMode: () => set((state) => ({ simpleMode: !state.simpleMode }))
    }),
    {
      name: 'jeenu-ui-preferences-v1',
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
);
