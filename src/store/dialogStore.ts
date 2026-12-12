import { create } from 'zustand';

export type DialogVariant = 'info' | 'warning' | 'danger';

export interface DialogAction {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'danger' | 'outline' | 'secondary';
}

export interface DialogOptions {
  title: string;
  message: string;
  variant?: DialogVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  showCancel?: boolean;
  confirmVariant?: 'primary' | 'danger';
  onConfirm?: () => void;
  onCancel?: () => void;
  /** Extra actions beyond confirm/cancel (e.g. Open Settings). If set, replaces default confirm. */
  actions?: DialogAction[];
}

interface DialogState {
  visible: boolean;
  options: DialogOptions | null;
  showDialog: (options: DialogOptions) => void;
  hideDialog: () => void;
}

export const useDialogStore = create<DialogState>((set) => ({
  visible: false,
  options: null,
  showDialog: (options) => set({ visible: true, options }),
  hideDialog: () => set({ visible: false, options: null })
}));
