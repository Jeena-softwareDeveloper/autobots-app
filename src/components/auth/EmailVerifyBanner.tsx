import { useMutation } from '@tanstack/react-query';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { errorPulse, successPulse } from '../../native/haptics';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { verifyEmailCodeSchema } from '../../validations/auth.validation';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ModalSheet';
import { StatusFixLine } from '../ui/StatusFixLine';

export function EmailVerifyBanner(): React.JSX.Element | null {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const showToast = useToastStore((s) => s.showToast);
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const verifyMutation = useMutation({
    mutationFn: (trimmedCode: string) => authService.verifyEmail(trimmedCode),
    onSuccess: (result) => {
      successPulse();
      updateProfile(result.profile);
      setModalOpen(false);
      setCode('');
      setCodeError(null);
      showToast({ type: 'success', message: 'Email verified successfully' });
    },
    onError: (error: Error) => {
      errorPulse();
      setCodeError(error.message);
    }
  });

  const resendMutation = useMutation({
    mutationFn: () => authService.resendVerifyCode(),
    onSuccess: (result) => {
      successPulse();
      showToast({
        type: 'success',
        message: result.alreadyVerified
          ? 'Your email is already verified'
          : 'Verification code sent to your email'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  if (!profile || profile.emailVerified !== false || !profile.email) {
    return null;
  }

  const handleVerify = (): void => {
    const parsed = verifyEmailCodeSchema.safeParse({ code: code.trim() });
    if (!parsed.success) {
      setCodeError(parsed.error.issues[0]?.message ?? 'Enter a 6-digit code');
      return;
    }
    setCodeError(null);
    verifyMutation.mutate(parsed.data.code);
  };

  return (
    <>
      <View style={styles.bannerWrap}>
        <StatusFixLine
          tone="attention"
          message="Email needs attention. Verify your email address"
          actionLabel="Verify"
          onPress={() => {
            setCodeError(null);
            setModalOpen(true);
          }}
        />
      </View>

      <ModalSheet
        visible={modalOpen}
        title="Verify Your Email"
        onClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBody}>
          <Text
            style={[
              styles.modalCopy,
              {
                fontSize: rf(14),
                lineHeight: rf(20),
                color: colors.textSecondary
              }
            ]}
          >
            Enter the 6-digit verification code sent to{' '}
            <Text style={[styles.emailStrong, { color: colors.textPrimary }]}>
              {profile.email}
            </Text>
            .
          </Text>

          <TextInput
            value={code}
            onChangeText={(text) => {
              setCode(text.replace(/[^0-9]/g, '').slice(0, 6));
              if (codeError) setCodeError(null);
            }}
            placeholder="000000"
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            maxLength={6}
            style={[
              styles.codeInput,
              {
                fontSize: rf(20),
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.textPrimary
              }
            ]}
          />

          {codeError ? (
            <Text style={[styles.errorText, { fontSize: rf(12.5) }]}>
              {codeError}
            </Text>
          ) : null}

          <View style={styles.actionsRow}>
            <Button
              label={resendMutation.isPending ? 'Sending...' : 'Resend Code'}
              variant="secondary"
              loading={resendMutation.isPending}
              disabled={verifyMutation.isPending}
              onPress={() => resendMutation.mutate()}
              style={styles.flexOne}
            />
            <Button
              label={verifyMutation.isPending ? 'Verifying...' : 'Verify'}
              loading={verifyMutation.isPending}
              disabled={resendMutation.isPending}
              onPress={handleVerify}
              style={styles.flexOne}
            />
          </View>
        </View>
      </ModalSheet>
    </>
  );
}

const styles = StyleSheet.create({
  bannerWrap: {
    marginHorizontal: 14,
    marginBottom: 4
  },
  modalBody: {
    gap: 12
  },
  modalCopy: {
    fontFamily: FONT_FAMILY.regular
  },
  emailStrong: {
    fontFamily: FONT_FAMILY.semibold
  },
  codeInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    letterSpacing: 6,
    textAlign: 'center',
    fontFamily: FONT_FAMILY.bold
  },
  errorText: {
    fontFamily: FONT_FAMILY.medium,
    color: '#DC2626'
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10
  },
  flexOne: {
    flex: 1
  }
});
