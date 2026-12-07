import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  SETTINGS_BLUE,
  SettingsDivider,
  SettingsGroupCard,
  SettingsSectionLabel
} from '../../components/settings/SettingsPrimitives';
import { Button } from '../../components/ui/Button';
import { ToggleSwitch } from '../../components/ui/ToggleSwitch';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { tenantService } from '../../services/tenantService';
import {
  getTenantLocalSkills,
  useLocalSkillsStore
} from '../../store/localSkillsStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { UpdateBotConfigPayload } from '../../types/tenant.types';

type Props = NativeStackScreenProps<AppStackParamList, 'BotConfig'>;

const REPLY_STYLES = [
  { value: 'professional_tamil_english', label: 'Tamil + English' },
  { value: 'formal_english', label: 'Formal English' },
  { value: 'friendly_local', label: 'Friendly Local' }
] as const;

export function BotConfigScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const byTenant = useLocalSkillsStore((s) => s.byTenant);
  const setTenantSkill = useLocalSkillsStore((s) => s.setTenantSkill);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const localSkills = getTenantLocalSkills(byTenant, activeTenantId);

  const configQuery = useQuery({
    queryKey: ['bot-config', activeTenantId],
    queryFn: () => tenantService.getBotConfig(),
    enabled: Boolean(activeTenantId)
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateBotConfigPayload) =>
      tenantService.updateBotConfig(payload),
    onSuccess: (updated) => {
      successPulse();
      queryClient.setQueryData(['bot-config', activeTenantId], updated);
      void queryClient.invalidateQueries({
        queryKey: ['dashboard-summary', activeTenantId]
      });
      void queryClient.invalidateQueries({
        queryKey: ['tenant-skills', activeTenantId]
      });
      void queryClient.invalidateQueries({
        queryKey: ['activities-live', activeTenantId]
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const config = configQuery.data;

  const handleToggleLocalSkill = (
    key: 'voiceBilling' | 'dailySummary',
    value: boolean
  ): void => {
    if (!activeTenantId) {
      return;
    }
    setTenantSkill(activeTenantId, key, value);
    successPulse();
  };

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        <AppHeader
          variant="contextual"
          title="AI Assistant"
          onBack={() => navigation.goBack()}
        />
      }
      contentContainerStyle={styles.scrollContent}
    >
      {configQuery.isLoading ? (
        <View>
          <SettingsSectionLabel label="Skills" />
          <SettingsGroupCard>
            {[0, 1, 2, 3, 4].map((idx) => (
              <React.Fragment key={idx}>
                {idx > 0 ? <SettingsDivider /> : null}
                <View style={styles.skeletonRow}>
                  <View style={styles.skeletonText}>
                    <View
                      style={[
                        styles.skeletonTitle,
                        { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                      ]}
                    />
                    <View
                      style={[
                        styles.skeletonSub,
                        { backgroundColor: isDark ? '#18181B' : '#F1F5F9' }
                      ]}
                    />
                  </View>
                  <View
                    style={[
                      styles.skeletonSwitch,
                      { backgroundColor: isDark ? '#27272A' : '#E2E8F0' }
                    ]}
                  />
                </View>
              </React.Fragment>
            ))}
          </SettingsGroupCard>
        </View>
      ) : configQuery.isError || !config ? (
        <SettingsGroupCard style={styles.errorCard}>
          <Text
            style={[
              styles.errorTitle,
              { fontSize: rf(15), color: colors.textPrimary }
            ]}
          >
            Unable to load AI settings
          </Text>
          <Text style={[styles.errorSub, { fontSize: rf(13) }]}>
            Pull down or tap below to retry.
          </Text>
          <Button
            label="Try Again"
            onPress={() => void configQuery.refetch()}
            style={styles.retryBtn}
          />
        </SettingsGroupCard>
      ) : (
        <>
          <View>
            <SettingsSectionLabel label="Skills" />
            <SettingsGroupCard>
              <ToggleSwitch
                label="Auto Reply"
                description="Answer customer messages using your Price List & Info"
                value={config.aiCloserEnabled}
                disabled={updateMutation.isPending}
                onValueChange={(val) =>
                  updateMutation.mutate({ aiCloserEnabled: val })
                }
              />
              <SettingsDivider />
              <ToggleSwitch
                label="Voice Billing"
                description="Create bills and PDF receipts from spoken voice notes"
                value={localSkills.voiceBilling}
                onValueChange={(val) =>
                  handleToggleLocalSkill('voiceBilling', val)
                }
              />
              <SettingsDivider />
              <ToggleSwitch
                label="Payment Reminders"
                description="Send polite UPI payment reminders before due dates"
                value={config.autoRecoveryEnabled}
                disabled={updateMutation.isPending}
                onValueChange={(val) =>
                  updateMutation.mutate({ autoRecoveryEnabled: val })
                }
              />
              <SettingsDivider />
              <ToggleSwitch
                label="Auto Lead Outreach (WhatsApp)"
                description="Automatically message new leads on WhatsApp using your Reply Style"
                value={config.autoOutreachEnabled}
                disabled={updateMutation.isPending}
                onValueChange={(val) =>
                  updateMutation.mutate({ autoOutreachEnabled: val })
                }
              />
              <SettingsDivider />
              <ToggleSwitch
                label="Daily Summary"
                description="Morning snapshot of sales, new leads, and dues"
                value={localSkills.dailySummary}
                onValueChange={(val) =>
                  handleToggleLocalSkill('dailySummary', val)
                }
              />
            </SettingsGroupCard>
          </View>

          <View>
            <SettingsSectionLabel label="Assistant Rules" />
            <SettingsGroupCard>
              <View style={styles.ruleBlock}>
                <Text
                  style={[
                    styles.ruleTitle,
                    { fontSize: rf(15), color: colors.textPrimary }
                  ]}
                >
                  Reply Style
                </Text>
                <Text style={[styles.ruleSub, { fontSize: rf(12.5) }]}>
                  Choose how your assistant greets and replies to buyers
                </Text>

                <View style={styles.tonePillsRow}>
                  {REPLY_STYLES.map((tone) => {
                    const active = config.aiSystemTone === tone.value;
                    return (
                      <TouchableOpacity
                        key={tone.value}
                        activeOpacity={0.8}
                        disabled={updateMutation.isPending}
                        onPress={() => {
                          lightTap();
                          updateMutation.mutate({ aiSystemTone: tone.value });
                        }}
                        style={[
                          styles.tonePill,
                          {
                            backgroundColor: active
                              ? SETTINGS_BLUE
                              : isDark
                                ? '#18181B'
                                : '#F1F5F9',
                            borderColor: active
                              ? SETTINGS_BLUE
                              : isDark
                                ? '#27272A'
                                : '#E2E8F0'
                          }
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <Text
                          style={[
                            styles.tonePillText,
                            {
                              fontSize: rf(12.5),
                              color: active ? '#FFFFFF' : colors.textSecondary
                            }
                          ]}
                        >
                          {tone.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <SettingsDivider />

              <View style={styles.stepperRow}>
                <View style={styles.stepperTextWrap}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.ruleTitle,
                      { fontSize: rf(15), color: colors.textPrimary }
                    ]}
                  >
                    Reminder Lead Time
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.ruleSub, { fontSize: rf(12.5) }]}
                  >
                    Days before due date to send reminder
                  </Text>
                </View>

                <View style={styles.stepperControls}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={
                      updateMutation.isPending || config.reminderDaysBefore <= 0
                    }
                    onPress={() => {
                      lightTap();
                      updateMutation.mutate({
                        reminderDaysBefore: Math.max(
                          0,
                          config.reminderDaysBefore - 1
                        )
                      });
                    }}
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.canvas,
                        borderColor: isDark ? '#27272A' : '#E2E8F0',
                        opacity: config.reminderDaysBefore <= 0 ? 0.4 : 1
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease reminder days"
                  >
                    <Minus size={16} color={colors.textPrimary} />
                  </TouchableOpacity>

                  <Text
                    style={[
                      styles.stepValue,
                      { fontSize: rf(15), color: colors.textPrimary }
                    ]}
                  >
                    {config.reminderDaysBefore}d
                  </Text>

                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={
                      updateMutation.isPending ||
                      config.reminderDaysBefore >= 30
                    }
                    onPress={() => {
                      lightTap();
                      updateMutation.mutate({
                        reminderDaysBefore: Math.min(
                          30,
                          config.reminderDaysBefore + 1
                        )
                      });
                    }}
                    style={[
                      styles.stepBtn,
                      {
                        backgroundColor: colors.canvas,
                        borderColor: isDark ? '#27272A' : '#E2E8F0',
                        opacity: config.reminderDaysBefore >= 30 ? 0.4 : 1
                      }
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Increase reminder days"
                  >
                    <Plus size={16} color={colors.textPrimary} />
                  </TouchableOpacity>
                </View>
              </View>
            </SettingsGroupCard>
          </View>
        </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 18,
    paddingBottom: 28
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12
  },
  skeletonText: {
    flex: 1,
    gap: 6
  },
  skeletonTitle: {
    width: '40%',
    height: 14,
    borderRadius: 7
  },
  skeletonSub: {
    width: '78%',
    height: 11,
    borderRadius: 6
  },
  skeletonSwitch: {
    width: 44,
    height: 24,
    borderRadius: 12
  },
  errorCard: {
    padding: 20,
    alignItems: 'center',
    gap: 8
  },
  errorTitle: {
    fontFamily: FONT_FAMILY.bold,
    textAlign: 'center'
  },
  errorSub: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B',
    textAlign: 'center'
  },
  retryBtn: {
    marginTop: 6
  },
  ruleBlock: {
    padding: 14,
    gap: 4
  },
  ruleTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  ruleSub: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B'
  },
  tonePillsRow: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  tonePill: {
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tonePillText: {
    fontFamily: FONT_FAMILY.semibold
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 12
  },
  stepperTextWrap: {
    flex: 1
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepValue: {
    minWidth: 32,
    textAlign: 'center',
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums']
  }
});
