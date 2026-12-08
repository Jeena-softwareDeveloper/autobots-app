import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import { Mail, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { AuthPreviewCarousel } from '../../components/auth/AuthPreviewCarousel';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { signInWithGoogleIdToken } from '../../native/googleAuth';
import type { AuthStackParamList } from '../../navigation/navigationTypes';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { rf } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';
import type { AuthSessionResult } from '../../types/auth.types';
import {
  buildAvatarInitials,
  clearLastAccount,
  getLastAccount,
  getOrCreateDeviceId,
  saveLastAccount,
  type LastAccountRecord
} from '../../utils/deviceAuth';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

function GoogleLogoBadge(): React.JSX.Element {
  return (
    <View style={styles.googleIconBadge}>
      <Svg width={14} height={14} viewBox="0 0 24 24">
        <Path
          fill="#4285F4"
          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
        />
        <Path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
        />
        <Path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
        />
        <Path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
        />
      </Svg>
    </View>
  );
}

export function LoginScreen({ navigation }: Props): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useAppTheme();
  const showToast = useToastStore((s) => s.showToast);
  const setSession = useAuthStore((s) => s.setSession);
  const setTenants = useTenantStore((s) => s.setTenants);

  const [lastAccount, setLastAccount] = useState<LastAccountRecord | null>(null);
  const [deviceId, setDeviceId] = useState<string | undefined>(undefined);

  useEffect(() => {
    let active = true;

    void Promise.all([getLastAccount(), getOrCreateDeviceId()]).then(
      async ([saved, resolvedDeviceId]) => {
        if (!active) return;
        setDeviceId(resolvedDeviceId);

        if (saved?.deviceToken) {
          setLastAccount(saved);
        }

        try {
          const lookup = await authService.deviceLookup(resolvedDeviceId);
          if (!active) return;
          if (lookup.hasTrustedAccount) {
            const matchingToken =
              saved?.email.toLowerCase() === lookup.email.toLowerCase()
                ? saved.deviceToken
                : undefined;

            if (matchingToken) {
              setLastAccount({
                email: lookup.email,
                name: lookup.name,
                avatarInitials: buildAvatarInitials(lookup.name, lookup.email),
                provider: lookup.provider,
                deviceToken: matchingToken
              });
            } else {
              setLastAccount({
                email: lookup.email,
                name: lookup.name,
                avatarInitials: buildAvatarInitials(lookup.name, lookup.email),
                provider: lookup.provider
              });
            }
          } else if (saved) {
            setLastAccount(null);
            await clearLastAccount();
          }
        } catch {
          if (!active) return;
          if (saved?.deviceToken) {
            setLastAccount(saved);
          }
        }
      }
    );

    return () => {
      active = false;
    };
  }, []);

  const completeSession = async (
    data: AuthSessionResult,
    provider: 'google' | 'email',
    existingDeviceToken?: string
  ): Promise<void> => {
    const email = data.profile.email || '';
    const resolvedDeviceToken = data.deviceToken ?? existingDeviceToken;
    if (email) {
      await saveLastAccount({
        email,
        name: data.profile.fullName,
        avatarInitials: buildAvatarInitials(data.profile.fullName, email),
        provider,
        ...(resolvedDeviceToken ? { deviceToken: resolvedDeviceToken } : {})
      });
    }
    setTenants(data.tenants, data.tenants[0]?.id ?? null);
    await setSession(
      {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken
      },
      data.profile
    );
    successPulse();
  };

  const googleMutation = useMutation({
    mutationFn: async () => {
      const resolvedDeviceId = deviceId ?? (await getOrCreateDeviceId());
      const idToken = await signInWithGoogleIdToken();
      if (!idToken) {
        return null;
      }
      return authService.googleLogin(idToken, resolvedDeviceId);
    },
    onSuccess: async (data) => {
      if (!data) {
        return;
      }
      await completeSession(data, 'google');
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const continueLastAccountMutation = useMutation({
    mutationFn: async (account: LastAccountRecord) => {
      const resolvedDeviceId = deviceId ?? (await getOrCreateDeviceId());

      if (account.deviceToken) {
        try {
          const session = await authService.deviceLogin({
            deviceId: resolvedDeviceId,
            email: account.email,
            deviceToken: account.deviceToken
          });
          return {
            cancelled: false as const,
            session,
            provider: account.provider,
            preservedDeviceToken: account.deviceToken
          };
        } catch {
          await clearLastAccount();
        }
      }

      if (account.provider === 'google') {
        const idToken = await signInWithGoogleIdToken();
        if (!idToken) {
          return { cancelled: true as const };
        }
        const session = await authService.googleLogin(idToken, resolvedDeviceId);
        return {
          cancelled: false as const,
          session,
          provider: 'google' as const,
          preservedDeviceToken: undefined
        };
      }

      await authService.sendEmailOtp(account.email, resolvedDeviceId);
      return { cancelled: false as const, emailOtpSentTo: account.email };
    },
    onSuccess: async (result) => {
      if (result.cancelled) {
        return;
      }
      if ('session' in result && result.session) {
        await completeSession(
          result.session,
          result.provider,
          result.preservedDeviceToken
        );
        return;
      }
      if ('emailOtpSentTo' in result && result.emailOtpSentTo) {
        successPulse();
        navigation.navigate('EmailOtpVerify', {
          email: result.emailOtpSentTo
        });
      }
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleForgetAccount = async (): Promise<void> => {
    if (!lastAccount) return;
    lightTap();
    const resolvedDeviceId = deviceId ?? (await getOrCreateDeviceId());
    await clearLastAccount();
    setLastAccount(null);
    await authService
      .forgetDevice({ deviceId: resolvedDeviceId, email: lastAccount.email })
      .catch(() => undefined);
  };

  const isBusy = googleMutation.isPending || continueLastAccountMutation.isPending;
  const screenBg = isDark ? colors.canvas : '#FFFFFF';
  const secondaryBg = isDark ? colors.surface : '#FFFFFF';
  const secondaryBorder = isDark ? colors.border : '#CBD5E1';
  const secondaryText = isDark ? colors.textPrimary : '#0F172A';

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.screen, { backgroundColor: screenBg }]}>
      <View style={[styles.topContent, { paddingTop: Math.max(insets.top, 8) + 16 }]}>
        <AuthPreviewCarousel />
      </View>

      <View
        style={[
          styles.bottomAuthContainer,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 }
        ]}
      >
        {lastAccount ? (
          <View
            style={[
              styles.lastAccountBtn,
              { backgroundColor: colors.pillPrimaryBg }
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.86}
              disabled={isBusy}
              onPress={() => {
                lightTap();
                continueLastAccountMutation.mutate(lastAccount);
              }}
              style={styles.lastAccountMainTap}
              accessibilityRole="button"
            >
              <View style={styles.lastAccountAvatarWrap}>
                <View style={styles.lastAccountAvatar}>
                  <Text style={styles.lastAccountInitials}>
                    {lastAccount.avatarInitials}
                  </Text>
                </View>
                <View style={styles.providerMiniBadge}>
                  {lastAccount.provider === 'google' ? (
                    <Text style={styles.providerMiniG}>G</Text>
                  ) : (
                    <Mail size={8} strokeWidth={2.5} color="#0052CC" />
                  )}
                </View>
              </View>
              <View style={styles.lastAccountCopy}>
                <Text
                  numberOfLines={1}
                  style={[styles.lastAccountTitle, { color: colors.pillPrimaryText }]}
                >
                  Continue with this account
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.lastAccountEmail, { color: colors.pillPrimaryText }]}
                >
                  {lastAccount.email}
                </Text>
              </View>
            </TouchableOpacity>

            {continueLastAccountMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.pillPrimaryText} />
            ) : (
              <TouchableOpacity
                onPress={() => void handleForgetAccount()}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Remove saved account"
              >
                <X size={16} strokeWidth={2.2} color={colors.pillPrimaryText} />
              </TouchableOpacity>
            )}
          </View>
        ) : null}

        <TouchableOpacity
          activeOpacity={0.86}
          disabled={isBusy}
          onPress={() => {
            lightTap();
            googleMutation.mutate();
          }}
          style={styles.googleButton}
          accessibilityRole="button"
        >
          {googleMutation.isPending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <GoogleLogoBadge />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.86}
          disabled={isBusy}
          onPress={() => {
            lightTap();
            navigation.navigate('EmailLogin');
          }}
          style={[
            styles.emailButton,
            { backgroundColor: secondaryBg, borderColor: secondaryBorder }
          ]}
          accessibilityRole="button"
        >
          <Mail size={18} strokeWidth={1.9} color={secondaryText} />
          <Text style={[styles.emailButtonText, { color: secondaryText }]}>
            Log in with Email
          </Text>
        </TouchableOpacity>

        <Text
          style={[
            styles.footerText,
            { color: isDark ? colors.textMuted : '#64748B' }
          ]}
        >
          Instant CRM sync · Secured by Testing AI
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'space-between'
  },
  topContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18
  },
  bottomAuthContainer: {
    width: '100%',
    paddingHorizontal: 20,
    gap: 12
  },
  lastAccountBtn: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  lastAccountMainTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingRight: 8
  },
  lastAccountAvatarWrap: {
    position: 'relative',
    width: 36,
    height: 36
  },
  lastAccountAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0052CC',
    alignItems: 'center',
    justifyContent: 'center'
  },
  lastAccountInitials: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#FFFFFF'
  },
  providerMiniBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  providerMiniG: {
    fontSize: rf(9),
    fontWeight: '800',
    color: '#0052CC'
  },
  lastAccountCopy: {
    flex: 1
  },
  lastAccountTitle: {
    fontSize: rf(14.5),
    fontWeight: '700'
  },
  lastAccountEmail: {
    fontSize: rf(12),
    opacity: 0.78
  },
  googleButton: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0052CC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  googleIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  googleButtonText: {
    color: '#FFFFFF',
    fontSize: rf(15.5),
    fontWeight: '600'
  },
  emailButton: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    borderWidth: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  emailButtonText: {
    fontSize: rf(15.5),
    fontWeight: '600'
  },
  footerText: {
    marginTop: 4,
    fontSize: rf(12),
    textAlign: 'center'
  }
});
