import type { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { env } from '../config/env';
import type { AppStackParamList } from './navigationTypes';

export const appLinking: LinkingOptions<AppStackParamList> = {
  prefixes: [Linking.createURL('/'), `${env.APP_SCHEME}://`],
  config: {
    screens: {
      OAuthConnections: 'oauth/callback',
      SubscriptionPlans: 'subscription/callback'
    }
  }
};
