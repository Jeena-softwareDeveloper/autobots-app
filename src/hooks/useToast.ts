import { useCallback, useMemo } from 'react';
import { useToastStore, type ToastType } from '../store/toastStore';

export type UseToastResult = {
  show: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
  hide: () => void;
};

/** Thin API over `useToastStore` so screens can use `useToast()` consistently. */
export function useToast(): UseToastResult {
  const showToast = useToastStore((s) => s.showToast);
  const hideToast = useToastStore((s) => s.hideToast);

  const show = useCallback(
    (message: string, type: ToastType = 'info') => {
      showToast({ type, message });
    },
    [showToast]
  );

  const success = useCallback(
    (message: string) => showToast({ type: 'success', message }),
    [showToast]
  );
  const error = useCallback(
    (message: string) => showToast({ type: 'error', message }),
    [showToast]
  );
  const info = useCallback(
    (message: string) => showToast({ type: 'info', message }),
    [showToast]
  );
  const warning = useCallback(
    (message: string) => showToast({ type: 'warning', message }),
    [showToast]
  );
  const hide = useCallback(() => hideToast(), [hideToast]);

  return useMemo(
    () => ({ show, success, error, info, warning, hide }),
    [show, success, error, info, warning, hide]
  );
}
