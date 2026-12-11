import { create } from 'zustand';

interface SidebarState {
  isOpen: boolean;
  queuedPrompt: { text: string; nonce: number } | null;
  resetChatNonce: number;
  clearChatNonce: number;
  homeTabNonce: number;
  selectedSessionId: string | null;
  selectSessionNonce: number;
  openSidebar: () => void;
  closeSidebar: () => void;
  triggerPrompt: (text: string) => void;
  clearPrompt: () => void;
  triggerNewChat: () => void;
  triggerClearChat: () => void;
  selectSession: (sessionId: string) => void;
  triggerHome: () => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  isOpen: false,
  queuedPrompt: null,
  resetChatNonce: 0,
  clearChatNonce: 0,
  homeTabNonce: 0,
  selectedSessionId: null,
  selectSessionNonce: 0,
  openSidebar: () => set({ isOpen: true }),
  closeSidebar: () => set({ isOpen: false }),
  triggerPrompt: (text: string) =>
    set({
      isOpen: false,
      queuedPrompt: { text, nonce: Date.now() }
    }),
  clearPrompt: () => set({ queuedPrompt: null }),
  triggerNewChat: () =>
    set((state) => ({
      isOpen: false,
      queuedPrompt: null,
      selectedSessionId: null,
      resetChatNonce: state.resetChatNonce + 1
    })),
  triggerClearChat: () =>
    set((state) => ({
      isOpen: false,
      queuedPrompt: null,
      clearChatNonce: state.clearChatNonce + 1
    })),
  selectSession: (sessionId: string) =>
    set((state) => ({
      isOpen: false,
      queuedPrompt: null,
      selectedSessionId: sessionId,
      selectSessionNonce: state.selectSessionNonce + 1
    })),
  triggerHome: () =>
    set((state) => ({
      isOpen: false,
      homeTabNonce: state.homeTabNonce + 1
    }))
}));
