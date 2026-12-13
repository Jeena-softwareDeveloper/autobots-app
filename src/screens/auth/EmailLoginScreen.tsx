import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Mail, X, Zap } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { z } from 'zod';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { signInWithGoogleIdToken } from '../../native/googleAuth';
import type { AuthStackParamList } from '../../navigation/navigationTypes';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { rf } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';
import {
  buildAvatarInitials,
  clearLastAccount,
  getLastAccount,
  getOrCreateDeviceId,
  saveLastAccount
} from '../../utils/deviceAuth';

type Props = NativeStackScreenProps<AuthStackParamList, 'EmailLogin'>;

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address');

export function EmailLoginScreen({ navigation }: Props): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useAppTheme();
  const showToast = useToastStore((s) => s.showToast);
  const setSession = useAuthStore((s) => s.setSession);
  const setTenants = useTenantStore((s) => s.setTenants);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  const sendOtpMutation = useMutation({
    mutationFn: async (payload: { normalizedEmail: string; password?: string }) => {
      const { normalizedEmail, password: demoPassword } = payload;
      const deviceId = await getOrCreateDeviceId();

      // Meta App Review: when a password is provided, hit env-gated /auth/login.
      if (demoPassword) {
        const session = await authService.login({
          email: normalizedEmail,
          password: demoPassword,
          deviceId
        });
        return { passwordSession: session, deviceId };
      }

      const saved = await getLastAccount();

      if (
        saved &&
        saved.email.toLowerCase() === normalizedEmail.toLowerCase() &&
        saved.deviceToken
      ) {
        try {
          const trustedSession = await authService.deviceLogin({
            deviceId,
            email: normalizedEmail,
            deviceToken: saved.deviceToken
          });
          return {
            trustedSession,
            preservedDeviceToken: saved.deviceToken
          };
        } catch {
          await clearLastAccount();
        }
      }

      const otpResult = await authService.sendEmailOtp(normalizedEmail, deviceId);
      return { otpResult, normalizedEmail };
    },
    onSuccess: async (data) => {
      if ('passwordSession' in data && data.passwordSession) {
        const session = data.passwordSession;
        const resolvedEmail = session.profile.email || '';
        if (resolvedEmail) {
          await saveLastAccount({
            email: resolvedEmail,
            name: session.profile.fullName,
            avatarInitials: buildAvatarInitials(session.profile.fullName, resolvedEmail),
            provider: 'email',
            ...(session.deviceToken ? { deviceToken: session.deviceToken } : {})
          });
        }
        setTenants(session.tenants, session.tenants[0]?.id ?? null);
        await setSession(
          {
            accessToken: session.accessToken,
            refreshToken: session.refreshToken
          },
          session.profile
        );
        successPulse();
        return;
      }

      if ('trustedSession' in data && data.trustedSession) {
        const session = data.trustedSession;
        const resolvedEmail = session.profile.email || '';
        if (resolvedEmail) {
          await saveLastAccount({
            email: resolvedEmail,
            name: session.profile.fullName,
            avatarInitials: buildAvatarInitials(session.profile.fullName, resolvedEmail),
            provider: 'email',
            deviceToken: session.deviceToken ?? data.preservedDeviceToken
          });
        }
        setTenants(session.tenants, session.tenants[0]?.id ?? null);
        await setSession(
          {
            accessToken: session.accessToken,
            refreshToken: session.refreshToken
          },
          session.profile
        );
        successPulse();
        return;
      }

      if ('otpResult' in data && data.otpResult) {
        successPulse();
        navigation.navigate('EmailOtpVerify', {
          email: data.normalizedEmail,
          expiresAt: data.otpResult.expiresAt
        });
      }
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const googleMutation = useMutation({
    mutationFn: async () => {
      const deviceId = await getOrCreateDeviceId();
      const idToken = await signInWithGoogleIdToken();
      if (!idToken) {
        return null;
      }
      return authService.googleLogin(idToken, deviceId);
    },
    onSuccess: async (data) => {
      if (!data) return;
      const savedEmail = data.profile.email || '';
      if (savedEmail) {
        await saveLastAccount({
          email: savedEmail,
          name: data.profile.fullName,
          avatarInitials: buildAvatarInitials(data.profile.fullName, savedEmail),
          provider: 'google',
          ...(data.deviceToken ? { deviceToken: data.deviceToken } : {})
        });
      }
      setTenants(data.tenants, data.tenants[0]?.id ?? null);
      await setSession(
        { accessToken: data.accessToken, refreshToken: data.refreshToken },
        data.profile
      );
      successPulse();
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleContinue = (): void => {
    lightTap();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }
    setEmailError(null);
    const trimmedPassword = password.trim();
    sendOtpMutation.mutate({
      normalizedEmail: parsed.data,
      ...(trimmedPassword ? { password: trimmedPassword } : {})
    });
  };

  const isBusy = sendOtpMutation.isPending || googleMutation.isPending;
  const bg = isDark ? colors.canvas : '#FFFFFF';
  const surface = isDark ? colors.surface : '#FFFFFF';
  const titleColor = isDark ? colors.textPrimary : '#0F172A';
  const secondaryColor = isDark ? colors.textSecondary : '#64748B';
  const borderColor = emailError
    ? '#DC2626'
    : isDark
      ? colors.border
      : '#CBD5E1';

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.screen, { backgroundColor: bg }]}>
      {!isDark ? (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <RadialGradient id="emailBottomGlow" cx="20%" cy="92%" r="65%">
              <Stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.48" />
              <Stop offset="55%" stopColor="#EFF6FF" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#emailBottomGlow)" />
        </Svg>
      ) : null}

      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 8) + 4 }]}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            lightTap();
            navigation.goBack();
          }}
          style={[
            styles.backBtn,
            {
              backgroundColor: isDark ? colors.elevated : '#FFFFFF',
              borderColor: isDark ? colors.border : '#F1F5F9'
            }
          ]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={19} strokeWidth={2} color={titleColor} />
        </TouchableOpacity>

        <View
          style={[
            styles.stepBadge,
            { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF' }
          ]}
        >
          <View style={styles.stepDot} />
          <Text
            style={[
              styles.stepText,
              { color: isDark ? '#93C5FD' : '#2563EB' }
            ]}
          >
            Step 1 of 2
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior="padding"
      >
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
        >
          <View style={styles.centerContent}>
            <View
              style={[
                styles.iconCard,
                {
                  backgroundColor: isDark ? colors.elevated : '#FFFFFF',
                  borderColor: isDark ? colors.border : '#F1F5F9'
                }
              ]}
            >
              <View style={styles.envelopeWrap}>
                <Mail size={26} strokeWidth={2} color="#0052CC" />
                <View style={styles.envelopeGreenDot} />
              </View>
            </View>

            <Text style={[styles.title, { color: titleColor }]}>
              Sign in with Email
            </Text>
            <Text style={[styles.subtitle, { color: secondaryColor }]}>
              We will send a 6-digit verification code to your{'\n'}work inbox.
            </Text>

            <View style={styles.formBlock}>
              <Text style={[styles.label, { color: titleColor }]}>Work Email</Text>

              <View
                style={[
                  styles.inputPill,
                  { backgroundColor: surface, borderColor }
                ]}
              >
                <Mail size={17} strokeWidth={1.9} color={secondaryColor} />
                <TextInput
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (emailError) setEmailError(null);
                  }}
                  placeholder="you@company.com"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType={password.trim() ? 'done' : 'next'}
                  onSubmitEditing={handleContinue}
                  style={[styles.inputField, { color: titleColor }]}
                />
                {email.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => {
                      setEmail('');
                      setEmailError(null);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel="Clear email"
                  >
                    <X size={16} strokeWidth={2} color={secondaryColor} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <Text style={[styles.label, { color: titleColor, marginTop: rf(14) }]}>
                Password (optional)
              </Text>
              <View
                style={[
                  styles.inputPill,
                  { backgroundColor: surface, borderColor: isDark ? colors.border : '#CBD5E1' }
                ]}
              >
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Leave blank for OTP"
                  placeholderTextColor={isDark ? colors.textMuted : '#94A3B8'}
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry
                  returnKeyType="done"
                  onSubmitEditing={handleContinue}
                  style={[styles.inputField, { color: titleColor }]}
                />
              </View>

              <View style={styles.statusSlot}>
                {emailError ? (
                  <Text style={styles.errorText}>{emailError}</Text>
                ) : (
                  <View style={styles.helperRow}>
                    <Zap size={13} strokeWidth={2.2} color="#16A34A" />
                    <Text style={[styles.helperText, { color: secondaryColor }]}>
                      {password.trim()
                        ? 'Password sign-in when enabled by the server'
                        : 'Instant OTP · No password needed'}
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleContinue}
                disabled={isBusy}
                style={styles.ctaButton}
                accessibilityRole="button"
              >
                {sendOtpMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.ctaButtonText}>
                      {password.trim() ? 'Sign In' : 'Send Verification Code'}
                    </Text>
                    <ArrowRight size={17} strokeWidth={2.2} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[
              styles.bottomFooter,
              { paddingBottom: Math.max(insets.bottom, 16) + 6 }
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.75}
              disabled={isBusy}
              onPress={() => {
                lightTap();
                googleMutation.mutate();
              }}
              accessibilityRole="button"
            >
              {googleMutation.isPending ? (
                <ActivityIndicator size="small" color="#0052CC" />
              ) : (
                <Text style={styles.googleLink}>Use Google instead</Text>
              )}
            </TouchableOpacity>
            <Text style={[styles.securedText, { color: secondaryColor }]}>
              Secured by Jeenora AI
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  topBar: {
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2
  },
  stepBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563EB'
  },
  stepText: {
    fontSize: rf(12.5),
    fontWeight: '700'
  },
  flexOne: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between'
  },
  centerContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16
  },
  iconCard: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },
  envelopeWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center'
  },
  envelopeGreenDot: {
    position: 'absolute',
    right: -3,
    top: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16A34A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF'
  },
  title: {
    fontSize: rf(24),
    fontWeight: '700',
    textAlign: 'center'
  },
  subtitle: {
    fontSize: rf(14),
    lineHeight: rf(21),
    textAlign: 'center',
    marginTop: 8
  },
  formBlock: {
    width: '100%',
    marginTop: 28
  },
  label: {
    fontSize: rf(13.5),
    fontWeight: '600',
    marginBottom: 8
  },
  inputPill: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    borderWidth: 1.2,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  inputField: {
    flex: 1,
    fontSize: rf(15),
    paddingVertical: 0
  },
  statusSlot: {
    minHeight: 24,
    marginTop: 10,
    justifyContent: 'center'
  },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 4
  },
  helperText: {
    fontSize: rf(12.5),
    fontWeight: '500'
  },
  errorText: {
    fontSize: rf(12.5),
    color: '#DC2626',
    paddingLeft: 4
  },
  ctaButton: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0052CC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: rf(15.5),
    fontWeight: '700'
  },
  bottomFooter: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 12
  },
  googleLink: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#0052CC'
  },
  securedText: {
    fontSize: rf(12)
  }
});
