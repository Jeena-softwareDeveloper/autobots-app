import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LeftAgentDrawer } from '../components/navigation/LeftAgentDrawer';
import { AppsScreen } from '../screens/apps/AppsScreen';
import { CustomersScreen } from '../screens/customers/CustomersScreen';
import { ActivitiesScreen } from '../screens/dashboard/ActivitiesScreen';
import { HomeDashboardScreen } from '../screens/dashboard/HomeDashboardScreen';
import { MoneyScreen } from '../screens/money/MoneyScreen';
import { ProfileSettingsScreen } from '../screens/settings/ProfileSettingsScreen';
import type { MainTabParamList } from './navigationTypes';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator(): React.JSX.Element {
  return (
    <View style={styles.root}>
      <Tab.Navigator
        backBehavior="history"
        safeAreaInsets={{ bottom: 0 }}
        screenOptions={{
          headerShown: false
        }}
        tabBar={() => null}
      >
        <Tab.Screen name="HomeTab" component={HomeDashboardScreen} />
        <Tab.Screen name="AppsTab" component={AppsScreen} />
        <Tab.Screen name="CustomersTab" component={CustomersScreen} />
        <Tab.Screen name="MoneyTab" component={MoneyScreen} />
        <Tab.Screen name="ActivitiesTab" component={ActivitiesScreen} />
        <Tab.Screen name="ProfileTab" component={ProfileSettingsScreen} />
      </Tab.Navigator>
      <LeftAgentDrawer />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1
  }
});
