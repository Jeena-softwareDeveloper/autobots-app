import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { AiTasksHubScreen } from '../screens/dashboard/AiTasksHubScreen';
import { AppActivityDetailScreen } from '../screens/apps/AppActivityDetailScreen';
import { AppsScreen } from '../screens/apps/AppsScreen';
import { WorkflowDetailScreen } from '../screens/automations/WorkflowDetailScreen';
import { BusinessInboxScreen } from '../screens/business/BusinessInboxScreen';
import { CreateWorkspaceScreen } from '../screens/auth/CreateWorkspaceScreen';
import { InvoiceDetailScreen } from '../screens/billing/InvoiceDetailScreen';
import { ChatDetailScreen } from '../screens/inbox/ChatDetailScreen';
import { LeadDetailScreen } from '../screens/leads/LeadDetailScreen';
import { LeadDiscoveryScreen } from '../screens/leads/LeadDiscoveryScreen';
import { BotConfigScreen } from '../screens/settings/BotConfigScreen';
import { BusinessProfileScreen } from '../screens/settings/BusinessProfileScreen';
import { KnowledgeBaseScreen } from '../screens/settings/KnowledgeBaseScreen';
import { ProfileSettingsScreen } from '../screens/settings/ProfileSettingsScreen';
import { SkillDetailScreen } from '../screens/settings/SkillDetailScreen';
import { SubscriptionPlansScreen } from '../screens/settings/SubscriptionPlansScreen';
import { TenantSkillsScreen } from '../screens/settings/TenantSkillsScreen';
import { JEENU_SPLASH_BG_DARK, JEENU_SPLASH_BG_LIGHT } from '../components/brand/JeenuSplash';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { useAuthStore } from '../store/authStore';
import { useTenantStore } from '../store/tenantStore';
import { useAppTheme } from '../theme/useAppTheme';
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
  const { isDark } = useAppTheme();
  const handleSplashReady = useCallback(() => {
    setSplashComplete(true);
  }, []);

  // Once the splash fades out we must leave it — an opacity-0 splash over a black canvas
  // looks like a hard hang (common on web when session hydrate lags).
  if (!splashComplete) {
    return <SplashScreen onReady={handleSplashReady} />;
  }

  if (authStatus === 'hydrating') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: isDark ? JEENU_SPLASH_BG_DARK : JEENU_SPLASH_BG_LIGHT
        }}
      />
    );
  }

  if (authStatus === 'unauthenticated') {
    return <AuthNavigator />;
  }

  const needsInitialOnboarding =
    tenants.length === 0 ||
    !activeTenantId ||
    (!skippedOnboarding &&
      Boolean(activeTenant) &&
      (activeTenant?.onboardingCompleted === false ||
        (activeTenant?.onboardingCompleted === undefined &&
          activeTenant?.businessCategory === 'General' &&
          !activeTenant?.businessDetails &&
          Boolean(activeTenant?.businessName.endsWith("'s Business")))));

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
      <AppStack.Screen name="Apps" component={AppsScreen} />
      <AppStack.Screen name="BusinessInbox" component={BusinessInboxScreen} />
      <AppStack.Screen name="LeadDiscovery" component={LeadDiscoveryScreen} />
      <AppStack.Screen name="LeadDetail" component={LeadDetailScreen} />
      <AppStack.Screen name="ChatDetail" component={ChatDetailScreen} />
      <AppStack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <AppStack.Screen name="ProfileSettings" component={ProfileSettingsScreen} />
      <AppStack.Screen name="BusinessProfile" component={BusinessProfileScreen} />
      <AppStack.Screen name="BotConfig" component={BotConfigScreen} />
      <AppStack.Screen name="KnowledgeBase" component={KnowledgeBaseScreen} />
      <AppStack.Screen name="TenantSkills" component={TenantSkillsScreen} />
      <AppStack.Screen name="SkillDetail" component={SkillDetailScreen} />
      <AppStack.Screen name="AppActivityDetail" component={AppActivityDetailScreen} />
      <AppStack.Screen name="AiTasksHub" component={AiTasksHubScreen} />
      <AppStack.Screen name="WorkflowDetail" component={WorkflowDetailScreen} />
      <AppStack.Screen name="SubscriptionPlans" component={SubscriptionPlansScreen} />
    </AppStack.Navigator>
  );
}
