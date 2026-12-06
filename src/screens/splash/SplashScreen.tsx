import * as ExpoSplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { JeenuAvatar } from '../../components/ui/JeenuAvatar';
import { useAuthStore } from '../../store/authStore';

void ExpoSplashScreen.preventAutoHideAsync().catch(() => undefined);

export interface SplashScreenProps {
  onReady: () => void;
}

export function SplashScreen({ onReady }: SplashScreenProps): React.JSX.Element {
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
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
    <SafeAreaView className="flex-1 bg-surface">
      <View className="flex-1 items-center justify-center px-8">
        <JeenuAvatar size="lg" />
        <Text
          style={{ fontSize: 22, fontWeight: '700', letterSpacing: -0.4 }}
          className="mt-3.5 text-ink"
        >
          Jeenora AI
        </Text>
        <Text style={{ fontSize: 13, fontWeight: '500' }} className="mt-1 text-secondary">
          AI Business Manager
        </Text>
      </View>
      <View className="items-center pb-8">
        <Text style={{ fontSize: 12 }} className="text-muted">
          Powered by Jeenu
        </Text>
      </View>
    </SafeAreaView>
  );
}
