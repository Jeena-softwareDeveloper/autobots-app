import { useQueryClient } from '@tanstack/react-query';
import * as ExpoSplashScreen from 'expo-splash-screen';
import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { JeenuSplash } from '../../components/brand/JeenuSplash';
import { prefetchDailyChat } from '../../services/dailyChatCache';
import { workflowService } from '../../services/workflowService';
import { useAssistantName } from '../../store/assistantNameStore';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useThemeStore } from '../../theme/themeStore';
import { useAppTheme } from '../../theme/useAppTheme';

void ExpoSplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Upper bound on the warm-up so a slow network never traps the user on the splash. */
const WARMUP_BUDGET_MS = 4000;
/** Long enough for the bot to collect all three items and burst them out as result chips. */
const MIN_SPLASH_MS = 3700;

export interface SplashScreenProps {
  onReady: () => void;
}

export function SplashScreen({ onReady }: SplashScreenProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const { isDark } = useAppTheme();
  const [themeReady, setThemeReady] = useState(() => useThemeStore.persist.hasHydrated());
  const [ready, setReady] = useState(false);
  const assistantName = useAssistantName();
  const [statusText, setStatusText] = useState(`Waking up ${assistantName}...`);

  useEffect(() => {
    if (themeReady) return;
    const unsub = useThemeStore.persist.onFinishHydration(() => {
      setThemeReady(true);
    });
    if (useThemeStore.persist.hasHydrated()) {
      setThemeReady(true);
    }
    return unsub;
  }, [themeReady]);

  useEffect(() => {
    let active = true;

    const warmUp = async (): Promise<void> => {
      await hydrateSession();
      const tenantId = useTenantStore.getState().activeTenantId;
      if (!active || useAuthStore.getState().status !== 'authenticated' || !tenantId) {
        return;
      }
      setStatusText('Loading your AI profile, workflows and today\'s chat...');
      // Same query keys as the home screen, so it renders from cache instantly.
      await Promise.allSettled([
        queryClient.prefetchQuery({
          queryKey: ['blueprint', tenantId],
          queryFn: () => workflowService.getBlueprint(),
          staleTime: 60000
        }),
        queryClient.prefetchQuery({
          queryKey: ['workflows', tenantId],
          queryFn: () => workflowService.listWorkflows(),
          staleTime: 30000
        }),
        prefetchDailyChat(tenantId)
      ]);
    };

    const budget = new Promise<void>((resolve) => setTimeout(resolve, WARMUP_BUDGET_MS));
    const minimum = new Promise<void>((resolve) => setTimeout(resolve, MIN_SPLASH_MS));
    void Promise.all([Promise.race([warmUp().catch(() => undefined), budget]), minimum]).finally(() => {
      if (active) setReady(true);
    });

    return () => {
      active = false;
    };
  }, [hydrateSession, queryClient]);

  const handleLayout = useCallback(() => {
    if (!themeReady) return;
    void ExpoSplashScreen.hideAsync().catch(() => undefined);
  }, [themeReady]);

  useEffect(() => {
    if (!themeReady) return;
    void ExpoSplashScreen.hideAsync().catch(() => undefined);
  }, [themeReady]);

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <JeenuSplash ready={ready} statusText={statusText} onLayout={handleLayout} onFinish={onReady} />
    </>
  );
}
