import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface LocalSkillFlags {
  voiceBilling: boolean;
  dailySummary: boolean;
}

interface LocalSkillsState {
  byTenant: Record<string, LocalSkillFlags>;
  setTenantSkill: (
    tenantId: string,
    key: keyof LocalSkillFlags,
    value: boolean
  ) => void;
}

const DEFAULT_FLAGS: LocalSkillFlags = {
  voiceBilling: true,
  dailySummary: true
};

export const useLocalSkillsStore = create<LocalSkillsState>()(
  persist(
    (set) => ({
      byTenant: {},
      setTenantSkill: (tenantId, key, value) =>
        set((state) => {
          const current = state.byTenant[tenantId] ?? DEFAULT_FLAGS;
          return {
            byTenant: {
              ...state.byTenant,
              [tenantId]: {
                ...current,
                [key]: value
              }
            }
          };
        })
    }),
    {
      name: 'jeenora_local_skills',
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
);

export function getTenantLocalSkills(
  byTenant: Record<string, LocalSkillFlags>,
  tenantId: string | null | undefined
): LocalSkillFlags {
  if (!tenantId) {
    return DEFAULT_FLAGS;
  }
  return byTenant[tenantId] ?? DEFAULT_FLAGS;
}
