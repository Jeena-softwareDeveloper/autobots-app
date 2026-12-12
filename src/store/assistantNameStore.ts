import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useTenantStore } from './tenantStore';

/** Shown until the owner names their assistant. */
export const DEFAULT_ASSISTANT_NAME = 'Business AI';

interface AssistantNameState {
  /** Server-confirmed names per tenant, cached so the name shows instantly on cold start. */
  names: Record<string, string>;
  /** Name of the last active tenant, for screens shown before tenants load (splash). */
  lastActiveName: string | null;
  /** `undefined` means the server didn't say (older API): keep the cached name. `null` clears it. */
  syncAssistantName: (tenantId: string | null | undefined, name: string | null | undefined) => void;
}

export const useAssistantNameStore = create<AssistantNameState>()(
  persist(
    (set, get) => ({
      names: {},
      lastActiveName: null,
      syncAssistantName: (tenantId, name) => {
        if (!tenantId || name === undefined) return;
        const next = name?.trim() || null;
        const { names, lastActiveName } = get();
        const isActive = useTenantStore.getState().activeTenantId === tenantId;
        if ((names[tenantId] ?? null) === next && (!isActive || lastActiveName === next)) return;
        const updated = { ...names };
        if (next) updated[tenantId] = next;
        else delete updated[tenantId];
        set({ names: updated, ...(isActive ? { lastActiveName: next } : {}) });
      }
    }),
    {
      name: 'assistant-name-v1',
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
);

// Every /tenants/mine refresh carries the server's names; keep the cache in step with it.
useTenantStore.subscribe((state, previous) => {
  if (state.tenants === previous.tenants && state.activeTenantId === previous.activeTenantId) return;
  const store = useAssistantNameStore.getState();
  for (const tenant of state.tenants) store.syncAssistantName(tenant.id, tenant.assistantName);
  if (state.activeTenantId !== previous.activeTenantId && state.activeTenantId) {
    useAssistantNameStore.setState({ lastActiveName: useAssistantNameStore.getState().names[state.activeTenantId] ?? null });
  }
});

/** The active tenant's assistant name, or "Business AI" until it is named. */
export function useAssistantName(): string {
  const tenantId = useTenantStore((s) => s.activeTenantId);
  const fresh = useTenantStore((s) => s.activeTenant?.assistantName);
  const cached = useAssistantNameStore((s) => (tenantId ? s.names[tenantId] : s.lastActiveName ?? undefined));
  const name = fresh === undefined ? cached : fresh;
  return name?.trim() || DEFAULT_ASSISTANT_NAME;
}

/** Records the name the server returned for the active tenant (chat replies, history). */
export function syncActiveAssistantName(name: string | null | undefined): void {
  const { activeTenantId, activeTenant, tenants } = useTenantStore.getState();
  useAssistantNameStore.getState().syncAssistantName(activeTenantId, name);
  if (name === undefined || !activeTenant || activeTenant.assistantName === name) return;
  useTenantStore.setState({
    activeTenant: { ...activeTenant, assistantName: name },
    tenants: tenants.map((t) => (t.id === activeTenant.id ? { ...t, assistantName: name } : t))
  });
}
