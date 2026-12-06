import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { View } from 'react-native';
import { LeftAgentDrawer } from '../components/navigation/LeftAgentDrawer';
import { VoiceBillingScreen } from '../screens/billing/VoiceBillingScreen';
import { HomeDashboardScreen } from '../screens/dashboard/HomeDashboardScreen';
import { InboxListScreen } from '../screens/inbox/InboxListScreen';
import { LeadsRadarScreen } from '../screens/leads/LeadsRadarScreen';
import { PaymentRecoveryScreen } from '../screens/recovery/PaymentRecoveryScreen';
import { ProfileSettingsScreen } from '../screens/settings/ProfileSettingsScreen';
import type { MainTabParamList } from './navigationTypes';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator(): React.JSX.Element {
  return (
    <View className="flex-1">
      <Tab.Navigator
        safeAreaInsets={{ bottom: 0 }}
        screenOptions={{
          headerShown: false
        }}
        tabBar={() => null}
      >
        <Tab.Screen name="HomeTab" component={HomeDashboardScreen} />
        <Tab.Screen name="ProfileTab" component={ProfileSettingsScreen} />
        <Tab.Screen name="LeadsTab" component={LeadsRadarScreen} />
        <Tab.Screen name="InboxTab" component={InboxListScreen} />
        <Tab.Screen name="BillingTab" component={VoiceBillingScreen} />
        <Tab.Screen name="RecoveryTab" component={PaymentRecoveryScreen} />
      </Tab.Navigator>
      <LeftAgentDrawer />
    </View>
  );
}
