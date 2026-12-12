import { useCallback, useMemo } from 'react';
import {
  useActionSheetStore,
  type ActionSheetOptions
} from '../store/actionSheetStore';

export type UseActionSheetResult = {
  show: (options: ActionSheetOptions) => void;
  hide: () => void;
};

export function useActionSheet(): UseActionSheetResult {
  const showActionSheet = useActionSheetStore((s) => s.showActionSheet);
  const hideActionSheet = useActionSheetStore((s) => s.hideActionSheet);

  const show = useCallback(
    (options: ActionSheetOptions) => {
      showActionSheet(options);
    },
    [showActionSheet]
  );

  const hide = useCallback(() => {
    hideActionSheet();
  }, [hideActionSheet]);

  return useMemo(() => ({ show, hide }), [show, hide]);
}
