import { create } from 'zustand';
import { tokenStorage } from '../services/tokenStorage';
import type { TenantSummary } from '../types/tenant.types';

interface TenantState {
  tenants: TenantSummary[];
  activeTenantId: string | null;
  activeTenant: TenantSummary | null;
  planLocked: boolean;
  setTenants: (list: TenantSummary[], preferredTenantId?: string | null) => void;
  selectTenant: (tenantId: string) => Promise<void>;
  setPlanLocked: (locked: boolean) => void;
  clearTenants: () => void;
}

function resolveActiveTenant(
  tenants: TenantSummary[],
  candidateId: string | null
): TenantSummary | null {
  if (tenants.length === 0) {
    return null;
  }
  if (candidateId) {
    const matched = tenants.find((item) => item.id === candidateId);
    if (matched) {
      return matched;
    }
  }
  return tenants[0] ?? null;
}

export const useTenantStore = create<TenantState>((set, get) => ({
  tenants: [],
  activeTenantId: null,
  activeTenant: null,
  planLocked: false,

  setTenants: (list, preferredTenantId) => {
    const targetId = preferredTenantId ?? get().activeTenantId;
    const active = resolveActiveTenant(list, targetId);
    const activeId = active?.id ?? null;
    if (activeId) {
      void tokenStorage.setActiveTenantId(activeId);
    } else {
      void tokenStorage.clearActiveTenantId();
    }
    set({
      tenants: list,
      activeTenantId: activeId,
      activeTenant: active,
      planLocked: active?.planStatus === 'SUSPENDED'
    });
  },

  selectTenant: async (tenantId) => {
    const { tenants } = get();
    const matched = tenants.find((item) => item.id === tenantId) ?? null;
    if (!matched) {
      return;
    }
    await tokenStorage.setActiveTenantId(matched.id);
    set({
      activeTenantId: matched.id,
      activeTenant: matched,
      planLocked: matched.planStatus === 'SUSPENDED'
    });
  },

  setPlanLocked: (locked) => {
    set({ planLocked: locked });
  },

  clearTenants: () => {
    void tokenStorage.clearActiveTenantId();
    set({
      tenants: [],
      activeTenantId: null,
      activeTenant: null,
      planLocked: false
    });
  }
}));
