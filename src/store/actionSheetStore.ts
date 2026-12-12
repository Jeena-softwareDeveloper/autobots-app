import { create } from 'zustand';
import type { ReactNode } from 'react';

export interface ActionSheetOption {
  key: string;
  label: string;
  subtitle?: string;
  icon?: ReactNode;
  destructive?: boolean;
  onPress: () => void;
}

export interface ActionSheetOptions {
  title: string;
  subtitle?: string;
  options: ActionSheetOption[];
  cancelLabel?: string;
}

interface ActionSheetState {
  visible: boolean;
  options: ActionSheetOptions | null;
  showActionSheet: (options: ActionSheetOptions) => void;
  hideActionSheet: () => void;
}

export const useActionSheetStore = create<ActionSheetState>((set) => ({
  visible: false,
  options: null,
  showActionSheet: (options) => set({ visible: true, options }),
  hideActionSheet: () => set({ visible: false, options: null })
}));
