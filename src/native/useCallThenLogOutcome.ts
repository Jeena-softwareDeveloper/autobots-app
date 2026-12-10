import { useCallback, useEffect, useRef } from 'react';
import { AppState, Linking } from 'react-native';

/**
 * Dials a lead via the system dialer and invokes `onCallReturned` once the user comes back
 * to the app, so the call outcome can be logged while it is fresh. If the dialer cannot be
 * opened (no telephony), the outcome prompt is shown immediately.
 */
export function useCallThenLogOutcome<T>(onCallReturned: (target: T) => void) {
  const pendingRef = useRef<T | null>(null);
  const leftAppRef = useRef(false);
  const callbackRef = useRef(onCallReturned);
  callbackRef.current = onCallReturned;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        if (pendingRef.current !== null) {
          leftAppRef.current = true;
        }
        return;
      }
      if (state === 'active' && pendingRef.current !== null && leftAppRef.current) {
        const target = pendingRef.current;
        pendingRef.current = null;
        leftAppRef.current = false;
        callbackRef.current(target);
      }
    });
    return () => sub.remove();
  }, []);

  return useCallback((phone: string, target: T) => {
    if (!phone) return;
    pendingRef.current = target;
    leftAppRef.current = false;
    Linking.openURL(`tel:${phone}`).catch(() => {
      pendingRef.current = null;
      callbackRef.current(target);
    });
  }, []);
}
