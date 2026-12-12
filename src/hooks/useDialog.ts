import { useCallback, useMemo } from 'react';
import {
  useDialogStore,
  type DialogOptions
} from '../store/dialogStore';

export type UseDialogResult = {
  show: (options: DialogOptions) => void;
  hide: () => void;
  /** Promise-based confirm; resolves true if confirmed, false if cancelled. */
  confirm: (
    options: Omit<DialogOptions, 'onConfirm' | 'onCancel'>
  ) => Promise<boolean>;
};

export function useDialog(): UseDialogResult {
  const showDialog = useDialogStore((s) => s.showDialog);
  const hideDialog = useDialogStore((s) => s.hideDialog);

  const show = useCallback(
    (options: DialogOptions) => {
      showDialog(options);
    },
    [showDialog]
  );

  const hide = useCallback(() => {
    hideDialog();
  }, [hideDialog]);

  const confirm = useCallback(
    (options: Omit<DialogOptions, 'onConfirm' | 'onCancel'>) =>
      new Promise<boolean>((resolve) => {
        showDialog({
          ...options,
          onConfirm: () => resolve(true),
          onCancel: () => resolve(false)
        });
      }),
    [showDialog]
  );

  return useMemo(() => ({ show, hide, confirm }), [show, hide, confirm]);
}
