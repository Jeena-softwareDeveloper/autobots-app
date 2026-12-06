import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { env } from '../config/env';

export interface CheckoutBrowserResult {
  status: 'paid' | 'cancelled' | 'error';
  orderId?: string;
}

export async function openCheckoutBrowser(
  checkoutUrl: string
): Promise<CheckoutBrowserResult> {
  const redirectUrl = `${env.APP_SCHEME}://subscription/callback`;
  const result = await WebBrowser.openAuthSessionAsync(
    checkoutUrl,
    redirectUrl
  );

  if (result.type !== 'success' || !result.url) {
    return { status: 'cancelled' };
  }

  const parsed = Linking.parse(result.url);
  const query = parsed.queryParams ?? {};
  const rawOrderId =
    typeof query['orderId'] === 'string' ? query['orderId'] : undefined;
  const rawStatus =
    typeof query['status'] === 'string'
      ? query['status'].toLowerCase()
      : undefined;

  if (rawStatus === 'paid') {
    return {
      status: 'paid',
      orderId: rawOrderId
    };
  }

  if (rawStatus === 'cancelled') {
    return {
      status: 'cancelled',
      orderId: rawOrderId
    };
  }

  return {
    status: 'error',
    orderId: rawOrderId
  };
}
