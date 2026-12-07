import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Building2, IndianRupee, Repeat } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { SafeBottomContainer } from '../../components/layout/SafeBottomContainer';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  SETTINGS_BLUE,
  SettingsDivider,
  SettingsGroupCard,
  SettingsNavRow,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { UpiSetupModal } from '../../components/settings/UpiSetupModal';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { profileService } from '../../services/profileService';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { PreferredLanguage } from '../../types/auth.types';
import { updateProfileSchema } from '../../validations/auth.validation';

type Props = NativeStackScreenProps<AppStackParamList, 'BusinessProfile'>;

const LANGUAGE_OPTIONS: Array<{ value: PreferredLanguage; label: string }> = [
  { value: 'ta', label: 'Tamil (தமிழ்)' },
  { value: 'en', label: 'English' }
];

export function BusinessProfileScreen({
  navigation
}: Props): React.JSX.Element {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState<PreferredLanguage>(
    profile?.preferredLanguage ?? 'ta'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [upiModalOpen, setUpiModalOpen] = useState(false);

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const updateMutation = useMutation({
    mutationFn: profileService.updateMe,
    onSuccess: (updated) => {
      successPulse();
      updateProfile(updated);
      showToast({ type: 'success', message: 'Changes saved' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleSave = (): void => {
    const parsed = updateProfileSchema.safeParse({
      fullName,
      email: email.trim() || null,
      preferredLanguage
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[String(issue.path[0] ?? 'form')] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    updateMutation.mutate(parsed.data);
  };

  const locationSummary = [
    activeTenant?.city,
    activeTenant?.state,
    activeTenant?.country
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      keyboardAvoiding
      header={
        <AppHeader
          variant="contextual"
          title="Business Profile"
          onBack={() => navigation.goBack()}
        />
      }
      bottomBar={
        <SafeBottomContainer>
          <Button
            label="Save Changes"
            variant="primary"
            size="lg"
            fullWidth
            loading={updateMutation.isPending}
            onPress={handleSave}
          />
        </SafeBottomContainer>
      }
      contentContainerStyle={styles.scrollContent}
    >
      <View>
        <SettingsSectionLabel label="Active Business" />
        <SettingsGroupCard>
          <SettingsNavRow
            title={activeTenant?.businessName ?? 'Select Business'}
            subtitle={
              locationSummary
                ? `${activeTenant?.businessCategory ?? 'Business'} · ${locationSummary}`
                : activeTenant?.businessCategory ?? 'Tap to switch workspace'
            }
            icon={
              <Building2
                size={18}
                strokeWidth={2}
                color={isDark ? '#60A5FA' : SETTINGS_BLUE}
              />
            }
            iconBackground={isDark ? '#1E293B' : '#EFF6FF'}
            onPress={() => setSwitcherOpen(true)}
            rightElement={
              <View
                style={[
                  styles.switchBadge,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#EFF6FF'
                  }
                ]}
              >
                <Repeat
                  size={12}
                  strokeWidth={2.2}
                  color={isDark ? '#93C5FD' : SETTINGS_BLUE}
                />
                <Text
                  style={[
                    styles.switchBadgeText,
                    { color: isDark ? '#93C5FD' : SETTINGS_BLUE }
                  ]}
                >
                  Switch
                </Text>
              </View>
            }
          />
          <SettingsDivider />
          <SettingsNavRow
            title="UPI & Bank Details"
            subtitle={
              upiQuery.data?.upiId ?? 'Set payment link & bank info for bills'
            }
            icon={
              <IndianRupee
                size={18}
                strokeWidth={2}
                color={isDark ? '#4ADE80' : '#16A34A'}
              />
            }
            iconBackground={isDark ? '#052E16' : '#ECFDF5'}
            onPress={() => setUpiModalOpen(true)}
          />
        </SettingsGroupCard>
      </View>

      <View>
        <SettingsSectionLabel label="Owner Profile" />
        <SettingsGroupCard style={styles.formCard}>
          <Input
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your full name"
            error={errors['fullName']}
          />

          <Input
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="owner@business.com"
            error={errors['email']}
          />

          <View style={styles.langField}>
            <Text
              style={[
                styles.langLabel,
                { fontSize: rf(13), color: colors.textPrimary }
              ]}
            >
              Preferred Language
            </Text>
            <View style={styles.langRow}>
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = preferredLanguage === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      lightTap();
                      setPreferredLanguage(opt.value);
                    }}
                    style={[
                      styles.langPill,
                      {
                        borderColor: active
                          ? SETTINGS_BLUE
                          : isDark
                            ? '#3F3F46'
                            : '#CBD5E1',
                        backgroundColor: active
                          ? SETTINGS_BLUE
                          : colors.surface
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.langText,
                        {
                          fontSize: rf(13.5),
                          color: active ? '#FFFFFF' : colors.textSecondary
                        }
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </SettingsGroupCard>
      </View>

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />

      <UpiSetupModal
        visible={upiModalOpen}
        initialUpiId={upiQuery.data?.upiId}
        initialPayeeName={upiQuery.data?.upiPayeeName}
        initialBankName={upiQuery.data?.bankName}
        initialBankAccountHolder={upiQuery.data?.bankAccountHolder}
        initialBankAccountNumber={upiQuery.data?.bankAccountNumber}
        initialBankIfscCode={upiQuery.data?.bankIfscCode}
        onClose={() => setUpiModalOpen(false)}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 18,
    paddingBottom: 24
  },
  switchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999
  },
  switchBadgeText: {
    fontFamily: FONT_FAMILY.semibold,
    fontSize: 12
  },
  formCard: {
    padding: 16,
    gap: 14
  },
  langField: {
    gap: 8
  },
  langLabel: {
    fontFamily: FONT_FAMILY.semibold
  },
  langRow: {
    flexDirection: 'row',
    gap: 10
  },
  langPill: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  langText: {
    fontFamily: FONT_FAMILY.semibold
  }
});
