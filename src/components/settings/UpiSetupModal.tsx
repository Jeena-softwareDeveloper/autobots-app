import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { errorPulse, successPulse } from '../../native/haptics';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { upiConfigSchema } from '../../validations/recovery.validation';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ModalSheet';

export interface UpiSetupModalProps {
  visible: boolean;
  initialUpiId?: string | null;
  initialPayeeName?: string | null;
  onClose: () => void;
}

export function UpiSetupModal({
  visible,
  initialUpiId,
  initialPayeeName,
  onClose
}: UpiSetupModalProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const showToast = useToastStore((s) => s.showToast);

  const [upiId, setUpiId] = useState(initialUpiId ?? '');
  const [payeeName, setPayeeName] = useState(
    initialPayeeName ?? activeTenant?.businessName ?? ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setUpiId(initialUpiId ?? '');
      setPayeeName(initialPayeeName ?? activeTenant?.businessName ?? '');
      setValidationError(null);
    }
  }, [visible, initialUpiId, initialPayeeName, activeTenant?.businessName]);

  const saveMutation = useMutation({
    mutationFn: () =>
      tenantService.updateUpiConfig({
        upiId: upiId.trim(),
        upiPayeeName: payeeName.trim() || undefined
      }),
    onSuccess: async () => {
      successPulse();
      await queryClient.invalidateQueries({
        queryKey: ['upi-config', activeTenantId]
      });
      showToast({ type: 'success', message: 'UPI ID saved for direct payments' });
      onClose();
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleSave = (): void => {
    const parsed = upiConfigSchema.safeParse({
      upiId: upiId.trim(),
      upiPayeeName: payeeName.trim() || undefined
    });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Invalid UPI ID');
      return;
    }
    setValidationError(null);
    saveMutation.mutate();
  };

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Direct UPI ID Setup">
      <View className="gap-3">
        <Text style={{ fontSize: 13, lineHeight: 19 }} className="text-[#475569]">
          Customers receive your direct UPI payment link (`upi://pay`) on WhatsApp and pay
          straight to your bank account with zero gateway fees.
        </Text>

        <View className="gap-1.5">
          <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-[#0F172A]">
            UPI ID *
          </Text>
          <TextInput
            value={upiId}
            onChangeText={(text) => {
              setUpiId(text);
              if (validationError) setValidationError(null);
            }}
            placeholder="e.g. business@okaxis"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-[14px] text-[#0F172A]"
          />
          {validationError ? (
            <Text style={{ fontSize: 12 }} className="text-[#DC2626]">
              {validationError}
            </Text>
          ) : null}
        </View>

        <View className="gap-1.5">
          <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-[#0F172A]">
            Payee / Business Name
          </Text>
          <TextInput
            value={payeeName}
            onChangeText={setPayeeName}
            placeholder={activeTenant?.businessName ?? 'Business Name'}
            placeholderTextColor="#94A3B8"
            className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-[14px] text-[#0F172A]"
          />
        </View>

        <View className="mt-1 flex-row gap-2.5">
          <Button
            label="Cancel"
            variant="secondary"
            onPress={onClose}
            className="flex-1"
          />
          <Button
            label={saveMutation.isPending ? 'Saving...' : 'Save UPI ID'}
            onPress={handleSave}
            loading={saveMutation.isPending}
            className="flex-1"
          />
        </View>
      </View>
    </ModalSheet>
  );
}
