import { TurboModuleRegistry } from 'react-native';
import { env } from '../config/env';

type GoogleSigninModule = typeof import('@react-native-google-signin/google-signin');

let isConfigured = false;

function getGoogleSigninSdk(): GoogleSigninModule | null {
  if (!TurboModuleRegistry.get('RNGoogleSignin')) {
    return null;
  }
  return require('@react-native-google-signin/google-signin') as GoogleSigninModule;
}

export async function signInWithGoogleIdToken(): Promise<string | null> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new Error(
      'Google Sign-In is not configured. Set EXPO_PUBLIC_GOOGLE_CLIENT_ID in app/.env.'
    );
  }

  const sdk = getGoogleSigninSdk();
  if (!sdk) {
    throw new Error(
      'Native Google Sign-In requires the EAS Android APK or Dev Build. Please use Email OTP in Expo Go or install the APK.'
    );
  }

  const { GoogleSignin, isCancelledResponse, isErrorWithCode, isSuccessResponse, statusCodes } =
    sdk;

  if (!isConfigured) {
    GoogleSignin.configure({
      webClientId: env.GOOGLE_CLIENT_ID
    });
    isConfigured = true;
  }

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    await GoogleSignin.signOut().catch(() => undefined);

    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) {
      return null;
    }

    if (!isSuccessResponse(response)) {
      return null;
    }

    const idToken = response.data.idToken ?? (await GoogleSignin.getTokens()).idToken;
    if (!idToken) {
      throw new Error('Google Sign-In did not return an ID token');
    }

    return idToken;
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (
        error.code === statusCodes.SIGN_IN_CANCELLED ||
        error.code === statusCodes.IN_PROGRESS
      ) {
        return null;
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Google Play Services is unavailable or outdated on this device.');
      }
    }
    throw error;
  }
}
