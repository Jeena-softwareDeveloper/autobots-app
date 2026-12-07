import * as ExpoSplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { JeenuAvatar } from '../../components/ui/JeenuAvatar';
import { useAuthStore } from '../../store/authStore';
import { useResponsiveScale } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';

void ExpoSplashScreen.preventAutoHideAsync().catch(() => undefined);

export interface SplashScreenProps {
  onReady: () => void;
}

export function SplashScreen({ onReady }: SplashScreenProps): React.JSX.Element {
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    void hydrateSession().finally(() => {
      if (active) {
        setHydrated(true);
      }
    });

    return () => {
      active = false;
    };
  }, [hydrateSession]);

  useEffect(() => {
    if (hydrated) {
      void ExpoSplashScreen.hideAsync().finally(() => {
        onReady();
      });
    }
  }, [hydrated, onReady]);

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      <View className="flex-1 items-center justify-center px-8">
        <JeenuAvatar size="lg" />
        <Text
          style={{
            fontSize: rf(22),
            fontWeight: '700',
            letterSpacing: -0.4,
            color: colors.textPrimary
          }}
          className="mt-3.5"
        >
          Jeenora AI
        </Text>
        <Text
          style={{
            fontSize: rf(13.5),
            fontWeight: '500',
            color: colors.textSecondary
          }}
          className="mt-1"
        >
          AI Business Manager
        </Text>
      </View>
      <View className="items-center pb-8">
        <Text style={{ fontSize: rf(12.5), color: colors.textMuted }}>
          Powered by Jeenu
        </Text>
      </View>
    </SafeAreaView>
  );
}
