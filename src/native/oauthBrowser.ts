import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { env } from '../config/env';
import type { OAuthProvider } from '../types/tenant.types';

export interface OAuthLaunchResult {
  status: 'connected' | 'error' | 'cancelled';
  provider?: OAuthProvider;
  reason?: string;
}

export async function launchOAuthFlow(
  authorizationUrl: string,
  redirectPath = 'oauth/callback'
): Promise<OAuthLaunchResult> {
  const redirectUrl = `${env.APP_SCHEME}://${redirectPath}`;
  const result = await WebBrowser.openAuthSessionAsync(authorizationUrl, redirectUrl);

  if (result.type !== 'success' || !result.url) {
    return { status: 'cancelled' };
  }

  const parsed = Linking.parse(result.url);
  const query = parsed.queryParams ?? {};
  const rawStatus = typeof query['status'] === 'string' ? query['status'] : undefined;
  const rawProvider =
    typeof query['provider'] === 'string'
      ? (query['provider'] as OAuthProvider)
      : undefined;
  const rawReason = typeof query['reason'] === 'string' ? query['reason'] : undefined;

  if (rawStatus === 'connected') {
    return {
      status: 'connected',
      provider: rawProvider
    };
  }

  return {
    status: 'error',
    provider: rawProvider,
    reason: rawReason
  };
}
