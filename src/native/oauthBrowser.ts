import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { env } from '../config/env';
import type { OAuthProvider } from '../types/tenant.types';

export interface OAuthLaunchResult {
  status: 'connected' | 'error' | 'cancelled';
  provider?: OAuthProvider;
  app?: string;
  reason?: string;
}

export async function launchOAuthFlow(
  authorizationUrl?: string | null,
  redirectPath = 'oauth/callback'
): Promise<OAuthLaunchResult> {
  const safeUrl = typeof authorizationUrl === 'string' ? authorizationUrl.trim() : '';
  if (!/^https?:\/\//i.test(safeUrl)) {
    return {
      status: 'error',
      reason: 'Missing or invalid OAuth authorization URL from server'
    };
  }
  const redirectUrl = `${env.APP_SCHEME}://${redirectPath}`;
  const result = await WebBrowser.openAuthSessionAsync(safeUrl, redirectUrl);

  if (result.type !== 'success' || !result.url) {
    return { status: 'cancelled' };
  }

  const parsed = Linking.parse(result.url);
  const query = parsed.queryParams ?? {};
  const rawStatus = typeof query['status'] === 'string' ? query['status'] : undefined;
  const rawProvider =
    typeof query['provider'] === 'string'
      ? (query['provider'] as OAuthProvider)
      : typeof query['app'] === 'string'
        ? (query['app'] as OAuthProvider)
        : undefined;
  const rawApp = typeof query['app'] === 'string' ? query['app'] : undefined;
  const rawReason = typeof query['reason'] === 'string' ? query['reason'] : undefined;

  if (rawStatus === 'connected') {
    return {
      status: 'connected',
      provider: rawProvider,
      ...(rawApp ? { app: rawApp } : {})
    };
  }

  return {
    status: 'error',
    provider: rawProvider,
    ...(rawApp ? { app: rawApp } : {}),
    reason: rawReason
  };
}
