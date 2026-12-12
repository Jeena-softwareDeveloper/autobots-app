import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import React, { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AuthStackParamList } from '../../navigation/navigationTypes';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { rf } from '../../theme/responsive';
import { useAppTheme } from '../../theme/useAppTheme';
import {
  buildAvatarInitials,
  getOrCreateDeviceId,
  saveLastAccount
} from '../../utils/deviceAuth';
import { verifyEmailCodeSchema } from '../../validations/auth.validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'EmailOtpVerify'>;

const OTP_LENGTH = 6;
const OTP_SLOTS = [0, 1, 2, 3, 4, 5] as const;

export function EmailOtpVerifyScreen({
  navigation,
  route
}: Props): React.JSX.Element {
  const { email } = route.params;
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useAppTheme();
  const showToast = useToastStore((s) => s.showToast);
  const setSession = useAuthStore((s) => s.setSession);
  const setTenants = useTenantStore((s) => s.setTenants);

  const hiddenInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(30);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const verifyMutation = useMutation({
    mutationFn: async (trimmedCode: string) => {
      const deviceId = await getOrCreateDeviceId();
      return authService.verifyEmailOtp(email, trimmedCode, deviceId);
    },
    onSuccess: async (data) => {
      const resolvedEmail = data.profile.email || email;
      await saveLastAccount({
        email: resolvedEmail,
        name: data.profile.fullName,
        avatarInitials: buildAvatarInitials(data.profile.fullName, resolvedEmail),
        provider: 'email',
        ...(data.deviceToken ? { deviceToken: data.deviceToken } : {})
      });
      setTenants(data.tenants, data.tenants[0]?.id ?? null);
      await setSession(
        {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken
        },
        data.profile
      );
      successPulse();
    },
    onError: (error: Error) => {
      errorPulse();
      setCodeError(error.message);
    }
  });

  const resendMutation = useMutation({
    mutationFn: async () => {
      const deviceId = await getOrCreateDeviceId();
      return authService.sendEmailOtp(email, deviceId);
    },
    onSuccess: () => {
      successPulse();
      setCooldown(30);
      showToast({ type: 'success', message: 'New 6-digit code sent' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleVerify = (): void => {
    lightTap();
    const parsed = verifyEmailCodeSchema.safeParse({ code: code.trim() });
    if (!parsed.success) {
      setCodeError(parsed.error.issues[0]?.message ?? 'Enter the 6-digit code');
      return;
    }
    setCodeError(null);
    verifyMutation.mutate(parsed.data.code);
  };

  const formattedCountdown = `00:${cooldown.toString().padStart(2, '0')}`;
  const bg = isDark ? colors.canvas : '#FFFFFF';
  const surface = isDark ? colors.surface : '#FFFFFF';
  const titleColor = isDark ? colors.textPrimary : '#0F172A';
  const secondaryColor = isDark ? colors.textSecondary : '#64748B';
  const focusedSlotIndex = Math.min(code.length, OTP_LENGTH - 1);

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.screen, { backgroundColor: bg }]}>
      {!isDark ? (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <RadialGradient id="otpTopGlow" cx="50%" cy="18%" r="65%">
              <Stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.45" />
              <Stop offset="55%" stopColor="#EFF6FF" stopOpacity="0.2" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#otpTopGlow)" />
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

        <View style={styles.stepBadgeGreen}>
          <View style={styles.stepDotGreen} />
          <Text style={styles.stepTextGreen}>Step 2 of 2</Text>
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
            <View style={styles.shieldOuterRing}>
              <View
                style={[
                  styles.shieldInnerCard,
                  { backgroundColor: isDark ? colors.elevated : '#FFFFFF' }
                ]}
              >
                <ShieldCheck size={24} strokeWidth={2} color="#15803D" />
              </View>
            </View>

            <Text style={[styles.title, { color: titleColor }]}>
              Enter 6-Digit Code
            </Text>

            <View style={styles.sentToRow}>
              <Text style={[styles.subtitle, { color: secondaryColor }]}>Sent to </Text>
              <Text style={[styles.subtitleEmail, { color: titleColor }]}>{email}</Text>
              <TouchableOpacity
                onPress={() => {
                  lightTap();
                  navigation.goBack();
                }}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessibilityRole="button"
              >
                <Text style={styles.changeLink}> Change</Text>
              </TouchableOpacity>
            </View>

            <Pressable
              onPress={() => hiddenInputRef.current?.focus()}
              style={styles.otpContainer}
              accessibilityRole="button"
              accessibilityLabel="Enter 6-digit verification code"
            >
              <TextInput
                ref={hiddenInputRef}
                value={code}
                onChangeText={(text) => {
                  const digitsOnly = text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
                  setCode(digitsOnly);
                  if (codeError) setCodeError(null);
                }}
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={OTP_LENGTH}
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                importantForAutofill="yes"
                autoFocus
                caretHidden
                contextMenuHidden={false}
                style={styles.codeInput}
              />

              <View pointerEvents="none" style={styles.otpBoxesRow}>
                {OTP_SLOTS.map((slotIndex) => {
                  const digit = code[slotIndex];
                  const isFocused = slotIndex === focusedSlotIndex && code.length < OTP_LENGTH;
                  return (
                    <View
                      key={slotIndex}
                      style={[
                        styles.otpBox,
                        {
                          backgroundColor: surface,
                          borderColor: codeError
                            ? '#DC2626'
                            : isFocused
                              ? '#0052CC'
                              : isDark
                                ? colors.border
                                : '#CBD5E1',
                          borderWidth: isFocused ? 2 : 1.2
                        }
                      ]}
                    >
                      {digit ? (
                        <Text style={[styles.otpDigit, { color: titleColor }]}>{digit}</Text>
                      ) : (
                        <View
                          style={[
                            styles.otpPlaceholderDot,
                            { backgroundColor: isDark ? colors.textMuted : '#94A3B8' }
                          ]}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            </Pressable>

            {codeError ? <Text style={styles.errorText}>{codeError}</Text> : null}

            <View style={styles.resendRow}>
              <Text style={[styles.resendPrompt, { color: secondaryColor }]}>
                Didn&apos;t get the code?
              </Text>
              <TouchableOpacity
                onPress={() => resendMutation.mutate()}
                disabled={cooldown > 0 || resendMutation.isPending}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.resendAction,
                    {
                      color: cooldown > 0 ? titleColor : '#0052CC'
                    }
                  ]}
                >
                  {resendMutation.isPending
                    ? 'Sending...'
                    : cooldown > 0
                      ? `Resend in ${formattedCountdown}`
                      : 'Resend Code'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleVerify}
              disabled={verifyMutation.isPending}
              style={styles.ctaButton}
              accessibilityRole="button"
            >
              {verifyMutation.isPending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.ctaButtonText}>Verify &amp; Continue</Text>
                  <CheckCircle2 size={17} strokeWidth={2.2} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.bottomFooter,
              { paddingBottom: Math.max(insets.bottom, 16) + 6 }
            ]}
          >
            <Text style={[styles.spamHint, { color: secondaryColor }]}>
              Check spam or promotions if not in inbox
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
  stepBadgeGreen: {
    backgroundColor: '#DCFCE7',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  stepDotGreen: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A'
  },
  stepTextGreen: {
    fontSize: rf(12.5),
    fontWeight: '700',
    color: '#15803D'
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
  shieldOuterRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18
  },
  shieldInnerCard: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2
  },
  title: {
    fontSize: rf(24),
    fontWeight: '700',
    textAlign: 'center'
  },
  sentToRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8
  },
  subtitle: {
    fontSize: rf(14)
  },
  subtitleEmail: {
    fontSize: rf(14),
    fontWeight: '600'
  },
  changeLink: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#0052CC'
  },
  otpContainer: {
    width: '100%',
    marginTop: 26,
    position: 'relative'
  },
  codeInput: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
    opacity: 0.02,
    color: 'transparent',
    fontSize: rf(20)
  },
  otpBoxesRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  otpDigit: {
    fontSize: rf(20.5),
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  },
  otpPlaceholderDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5
  },
  errorText: {
    fontSize: rf(12.5),
    color: '#DC2626',
    marginTop: 10,
    textAlign: 'center'
  },
  resendRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16
  },
  resendPrompt: {
    fontSize: rf(13)
  },
  resendAction: {
    fontSize: rf(13),
    fontWeight: '700',
    fontVariant: ['tabular-nums']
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
    marginTop: 20
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: rf(15.5),
    fontWeight: '700'
  },
  bottomFooter: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12
  },
  spamHint: {
    fontSize: rf(12),
    textAlign: 'center'
  }
});
