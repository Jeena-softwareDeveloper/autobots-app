import {
  getStateFromPath as defaultGetStateFromPath,
  type LinkingOptions
} from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { env } from '../config/env';
import type { AppStackParamList } from './navigationTypes';

export const appLinking: LinkingOptions<AppStackParamList> = {
  prefixes: [Linking.createURL('/'), `${env.APP_SCHEME}://`],
  config: {
    screens: {
      Apps: 'oauth/callback',
      SubscriptionPlans: 'subscription/callback'
    }
  },
  // Meta returns `oauth/callback`; Google Workspace returns `oauth-callback`.
  getStateFromPath: (path, options) => {
    const normalized = path.replace(/^\//, '');
    if (normalized.startsWith('oauth-callback') || normalized.startsWith('oauth/callback')) {
      return { routes: [{ name: 'Apps' }] };
    }
    return defaultGetStateFromPath(path, options);
  }
};
