import { create } from 'zustand';

interface SidebarState {
  isOpen: boolean;
  queuedPrompt: { text: string; nonce: number } | null;
  resetChatNonce: number;
  homeTabNonce: number;
  openSidebar: () => void;
  closeSidebar: () => void;
  triggerPrompt: (text: string) => void;
  clearPrompt: () => void;
  triggerNewChat: () => void;
  triggerHome: () => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  isOpen: false,
  queuedPrompt: null,
  resetChatNonce: 0,
  homeTabNonce: 0,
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
      resetChatNonce: state.resetChatNonce + 1
    })),
  triggerHome: () =>
    set((state) => ({
      isOpen: false,
      homeTabNonce: state.homeTabNonce + 1
    }))
}));
