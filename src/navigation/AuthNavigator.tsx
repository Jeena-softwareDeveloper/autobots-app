import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { EmailLoginScreen } from '../screens/auth/EmailLoginScreen';
import { EmailOtpVerifyScreen } from '../screens/auth/EmailOtpVerifyScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import type { AuthStackParamList } from './navigationTypes';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator(): React.JSX.Element {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="EmailLogin" component={EmailLoginScreen} />
      <Stack.Screen name="EmailOtpVerify" component={EmailOtpVerifyScreen} />
    </Stack.Navigator>
  );
}
