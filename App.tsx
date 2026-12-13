import './global.css';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts
} from '@expo-google-fonts/inter';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { colorScheme } from 'nativewind';
import React, { useEffect, useMemo } from 'react';
import { AppState, Dimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  initialWindowMetrics,
  SafeAreaProvider
} from 'react-native-safe-area-context';
import { ActionSheetHost } from './src/components/ui/ActionSheet';
import { AppDialogHost } from './src/components/ui/AppDialog';
import { AppToast } from './src/components/ui/AppToast';
import { appLinking } from './src/navigation/linking';
import { RootNavigator } from './src/navigation/RootNavigator';
import { syncResponsiveRem } from './src/theme/responsive';
import { useAppTheme } from './src/theme/useAppTheme';

syncResponsiveRem();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15000
    }
  }
});

function ThemedRoot(): React.JSX.Element {
  const { mode, isDark, colors } = useAppTheme();

  useEffect(() => {
    // NativeWind web throws if the stylesheet flag is still 'media' during first paint.
    try {
      colorScheme.set(mode);
    } catch {
      // Theme colors still apply via useAppTheme; dark: utilities may lag one frame.
    }
  }, [mode]);

  useEffect(() => {
    syncResponsiveRem();
    const dimSub = Dimensions.addEventListener('change', () => {
      syncResponsiveRem();
    });
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncResponsiveRem();
      }
    });
    return () => {
      dimSub.remove();
      appSub.remove();
    };
  }, []);

  const navigationTheme = useMemo(
    () => ({
      ...DefaultTheme,
      dark: isDark,
      colors: {
        ...DefaultTheme.colors,
        background: colors.canvas,
        card: colors.surface,
        text: colors.textPrimary,
        border: colors.border,
        primary: colors.primary
      }
    }),
    [isDark, colors]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <NavigationContainer theme={navigationTheme} linking={appLinking}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <RootNavigator />
      </NavigationContainer>
    </View>
  );
}

export default function App(): React.JSX.Element | null {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <QueryClientProvider client={queryClient}>
          <ThemedRoot />
          <AppToast />
          <AppDialogHost />
          <ActionSheetHost />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
