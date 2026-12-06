import { useMutation } from '@tanstack/react-query';
import { MailCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { verifyEmailCodeSchema } from '../../validations/auth.validation';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ModalSheet';

export function EmailVerifyBanner(): React.JSX.Element | null {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const showToast = useToastStore((s) => s.showToast);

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
      <View className="mx-3 mt-2 flex-row items-center justify-between rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2">
        <View className="flex-1 flex-row items-center gap-2 pr-2">
          <MailCheck size={16} strokeWidth={2} color="#D97706" />
          <Text
            numberOfLines={1}
            style={{ fontSize: 12.5, fontWeight: '600' }}
            className="flex-1 text-[#92400E]"
          >
            Verify your email
          </Text>
        </View>
        <Pressable
          onPress={() => {
            lightTap();
            setCodeError(null);
            setModalOpen(true);
          }}
          className="rounded-lg bg-[#D97706] px-3 py-1.5"
          accessibilityRole="button"
        >
          <Text style={{ fontSize: 11.5, fontWeight: '700' }} className="text-white">
            Verify
          </Text>
        </Pressable>
      </View>

      <ModalSheet
        visible={modalOpen}
        title="Verify Your Email"
        onClose={() => setModalOpen(false)}
      >
        <View className="gap-3">
          <Text style={{ fontSize: 13, lineHeight: 19 }} className="text-[#475569]">
            Enter the 6-digit verification code sent to{' '}
            <Text style={{ fontWeight: '600' }} className="text-[#0F172A]">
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
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            maxLength={6}
            style={{ letterSpacing: 6, textAlign: 'center', fontSize: 20, fontWeight: '700' }}
            className="h-12 rounded-xl border border-[#CBD5E1] bg-white px-4 text-[#0F172A]"
          />

          {codeError ? (
            <Text style={{ fontSize: 12 }} className="text-[#DC2626]">
              {codeError}
            </Text>
          ) : null}

          <View className="flex-row gap-2.5">
            <Button
              label={resendMutation.isPending ? 'Sending...' : 'Resend Code'}
              variant="secondary"
              loading={resendMutation.isPending}
              disabled={verifyMutation.isPending}
              onPress={() => resendMutation.mutate()}
              className="flex-1"
            />
            <Button
              label={verifyMutation.isPending ? 'Verifying...' : 'Verify'}
              loading={verifyMutation.isPending}
              disabled={resendMutation.isPending}
              onPress={handleVerify}
              className="flex-1"
            />
          </View>
        </View>
      </ModalSheet>
    </>
  );
}
