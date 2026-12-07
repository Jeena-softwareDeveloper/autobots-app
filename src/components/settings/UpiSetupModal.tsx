import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { errorPulse, successPulse } from '../../native/haptics';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import { upiConfigSchema } from '../../validations/recovery.validation';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ModalSheet';

export interface UpiSetupModalProps {
  visible: boolean;
  initialUpiId?: string | null;
  initialPayeeName?: string | null;
  initialBankName?: string | null;
  initialBankAccountHolder?: string | null;
  initialBankAccountNumber?: string | null;
  initialBankIfscCode?: string | null;
  onClose: () => void;
}

export function UpiSetupModal({
  visible,
  initialUpiId,
  initialPayeeName,
  initialBankName,
  initialBankAccountHolder,
  initialBankAccountNumber,
  initialBankIfscCode,
  onClose
}: UpiSetupModalProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [upiId, setUpiId] = useState(initialUpiId ?? '');
  const [payeeName, setPayeeName] = useState(
    initialPayeeName ?? activeTenant?.businessName ?? ''
  );
  const [bankAccountHolder, setBankAccountHolder] = useState(
    initialBankAccountHolder ?? ''
  );
  const [bankName, setBankName] = useState(initialBankName ?? '');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    initialBankAccountNumber ?? ''
  );
  const [bankIfscCode, setBankIfscCode] = useState(initialBankIfscCode ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setUpiId(initialUpiId ?? '');
      setPayeeName(initialPayeeName ?? activeTenant?.businessName ?? '');
      setBankAccountHolder(initialBankAccountHolder ?? '');
      setBankName(initialBankName ?? '');
      setBankAccountNumber(initialBankAccountNumber ?? '');
      setBankIfscCode(initialBankIfscCode ?? '');
      setValidationError(null);
    }
  }, [
    visible,
    initialUpiId,
    initialPayeeName,
    initialBankName,
    initialBankAccountHolder,
    initialBankAccountNumber,
    initialBankIfscCode,
    activeTenant?.businessName
  ]);

  const saveMutation = useMutation({
    mutationFn: () =>
      tenantService.updateUpiConfig({
        upiId: upiId.trim(),
        upiPayeeName: payeeName.trim() || undefined,
        bankName: bankName.trim(),
        bankAccountHolder: bankAccountHolder.trim(),
        bankAccountNumber: bankAccountNumber.trim(),
        bankIfscCode: bankIfscCode.trim().toUpperCase()
      }),
    onSuccess: async () => {
      successPulse();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['upi-config', activeTenantId] }),
        queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] })
      ]);
      showToast({
        type: 'success',
        message: 'Payment & bank details saved'
      });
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
      upiPayeeName: payeeName.trim() || undefined,
      bankName: bankName.trim(),
      bankAccountHolder: bankAccountHolder.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      bankIfscCode: bankIfscCode.trim().toUpperCase()
    });
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? 'Invalid payment or bank details'
      );
      return;
    }
    setValidationError(null);
    saveMutation.mutate();
  };

  const inputStyle = [
    styles.input,
    {
      borderColor: isDark ? '#3F3F46' : '#CBD5E1',
      backgroundColor: colors.canvas,
      color: colors.textPrimary,
      fontSize: rf(14)
    }
  ];

  const labelStyle = [
    styles.label,
    { fontSize: rf(12.5), color: colors.textPrimary }
  ];

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Direct UPI & Bank Details">
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.scrollArea}
      >
        <View style={styles.container}>
          <View style={styles.fieldGroup}>
            <Text style={labelStyle}>UPI ID (Optional)</Text>
            <TextInput
              value={upiId}
              onChangeText={(text) => {
                setUpiId(text);
                if (validationError) setValidationError(null);
              }}
              placeholder="e.g. business@okaxis"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              style={inputStyle}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={labelStyle}>Payee / Business Name</Text>
            <TextInput
              value={payeeName}
              onChangeText={setPayeeName}
              placeholder={activeTenant?.businessName ?? 'Business Name'}
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
          </View>

          <View
            style={[
              styles.divider,
              { backgroundColor: isDark ? '#1F2937' : '#F1F5F9' }
            ]}
          />

          <Text
            style={[
              styles.sectionHeading,
              { fontSize: rf(13), color: colors.textSecondary }
            ]}
          >
            Bank Account (Optional)
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={labelStyle}>Account Holder Name</Text>
            <TextInput
              value={bankAccountHolder}
              onChangeText={(text) => {
                setBankAccountHolder(text);
                if (validationError) setValidationError(null);
              }}
              placeholder="e.g. Sri Murugan Hardware"
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={labelStyle}>Bank Name</Text>
            <TextInput
              value={bankName}
              onChangeText={(text) => {
                setBankName(text);
                if (validationError) setValidationError(null);
              }}
              placeholder="e.g. State Bank of India"
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
          </View>

          <View style={styles.splitRow}>
            <View style={styles.splitLeft}>
              <Text style={labelStyle}>Account Number</Text>
              <TextInput
                value={bankAccountNumber}
                onChangeText={(text) => {
                  setBankAccountNumber(text.replace(/[^0-9]/g, ''));
                  if (validationError) setValidationError(null);
                }}
                placeholder="6-20 digits"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                maxLength={20}
                style={inputStyle}
              />
            </View>
            <View style={styles.splitRight}>
              <Text style={labelStyle}>IFSC Code</Text>
              <TextInput
                value={bankIfscCode}
                onChangeText={(text) => {
                  setBankIfscCode(text.toUpperCase());
                  if (validationError) setValidationError(null);
                }}
                placeholder="SBIN0001234"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={11}
                style={inputStyle}
              />
            </View>
          </View>

          {validationError ? (
            <Text style={styles.errorText}>{validationError}</Text>
          ) : null}

          <View style={styles.actionsRow}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={onClose}
              style={styles.flexOne}
            />
            <Button
              label={saveMutation.isPending ? 'Saving...' : 'Save Details'}
              onPress={handleSave}
              loading={saveMutation.isPending}
              style={styles.flexOne}
            />
          </View>
        </View>
      </ScrollView>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  scrollArea: {
    maxHeight: 440
  },
  container: {
    gap: 12,
    paddingBottom: 8
  },
  fieldGroup: {
    gap: 6
  },
  label: {
    fontFamily: FONT_FAMILY.semibold
  },
  sectionHeading: {
    fontFamily: FONT_FAMILY.semibold
  },
  divider: {
    height: 1,
    marginVertical: 2
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONT_FAMILY.regular
  },
  splitRow: {
    flexDirection: 'row',
    gap: 8
  },
  splitLeft: {
    flex: 1.25,
    gap: 6
  },
  splitRight: {
    flex: 1,
    gap: 6
  },
  errorText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12.5,
    color: '#DC2626'
  },
  actionsRow: {
    marginTop: 6,
    flexDirection: 'row',
    gap: 10
  }
});
