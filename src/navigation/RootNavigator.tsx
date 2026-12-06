import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { CreateWorkspaceScreen } from '../screens/auth/CreateWorkspaceScreen';
import { InvoiceDetailScreen } from '../screens/billing/InvoiceDetailScreen';
import { ChatDetailScreen } from '../screens/inbox/ChatDetailScreen';
import { LeadDetailScreen } from '../screens/leads/LeadDetailScreen';
import { LeadDiscoveryScreen } from '../screens/leads/LeadDiscoveryScreen';
import { BotConfigScreen } from '../screens/settings/BotConfigScreen';
import { KnowledgeBaseScreen } from '../screens/settings/KnowledgeBaseScreen';
import { OAuthConnectionsScreen } from '../screens/settings/OAuthConnectionsScreen';
import { ProfileSettingsScreen } from '../screens/settings/ProfileSettingsScreen';
import { SubscriptionPlansScreen } from '../screens/settings/SubscriptionPlansScreen';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { useAuthStore } from '../store/authStore';
import { useTenantStore } from '../store/tenantStore';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import type { AppStackParamList } from './navigationTypes';

const AppStack = createNativeStackNavigator<AppStackParamList>();

export function RootNavigator(): React.JSX.Element {
  const [splashComplete, setSplashComplete] = useState(false);
  const [skippedOnboarding, setSkippedOnboarding] = useState(false);
  const authStatus = useAuthStore((state) => state.status);
  const tenants = useTenantStore((state) => state.tenants);
  const activeTenant = useTenantStore((state) => state.activeTenant);
  const activeTenantId = useTenantStore((state) => state.activeTenantId);

  if (!splashComplete || authStatus === 'hydrating') {
    return <SplashScreen onReady={() => setSplashComplete(true)} />;
  }

  if (authStatus === 'unauthenticated') {
    return <AuthNavigator />;
  }

  const needsInitialOnboarding =
    tenants.length === 0 ||
    !activeTenantId ||
    (!skippedOnboarding &&
      Boolean(activeTenant) &&
      activeTenant?.businessCategory === 'General' &&
      !activeTenant?.businessDetails &&
      Boolean(activeTenant?.businessName.endsWith("'s Business")));

  if (needsInitialOnboarding) {
    return (
      <CreateWorkspaceScreen
        onSkip={
          tenants.length > 0 && activeTenantId
            ? () => setSkippedOnboarding(true)
            : undefined
        }
      />
    );
  }

  return (
    <AppStack.Navigator screenOptions={{ headerShown: false }}>
      <AppStack.Screen name="MainTabs" component={MainTabNavigator} />
      <AppStack.Screen name="LeadDiscovery" component={LeadDiscoveryScreen} />
      <AppStack.Screen name="LeadDetail" component={LeadDetailScreen} />
      <AppStack.Screen name="ChatDetail" component={ChatDetailScreen} />
      <AppStack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <AppStack.Screen name="ProfileSettings" component={ProfileSettingsScreen} />
      <AppStack.Screen name="BotConfig" component={BotConfigScreen} />
      <AppStack.Screen name="OAuthConnections" component={OAuthConnectionsScreen} />
      <AppStack.Screen name="KnowledgeBase" component={KnowledgeBaseScreen} />
      <AppStack.Screen name="SubscriptionPlans" component={SubscriptionPlansScreen} />
    </AppStack.Navigator>
  );
}
