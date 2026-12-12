import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link2, Minus, Plus, Trash2 } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppBrandLogo } from '../../components/apps/AppBrandLogo';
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
import { integrationsService } from '../../services/integrationsService';
import { jeenuService } from '../../services/jeenuService';
import { tenantService } from '../../services/tenantService';
import { autopilotService } from '../../services/workflowService';
import { useAssistantName } from '../../store/assistantNameStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { IntegrationCatalogItem } from '../../types/integrations.types';
import type { UpdateBotConfigPayload } from '../../types/tenant.types';

type Props = NativeStackScreenProps<AppStackParamList, 'BotConfig'>;

const REPLY_STYLES = [
  { value: 'auto_match', label: 'Auto (Match User)' },
  { value: 'formal_english', label: 'Formal English' },
  { value: 'friendly_local', label: 'Friendly Local' }
] as const;

export function BotConfigScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const assistantName = useAssistantName();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const configQuery = useQuery({
    queryKey: ['bot-config', activeTenantId],
    queryFn: () => tenantService.getBotConfig(),
    enabled: Boolean(activeTenantId)
  });

  const catalogQuery = useQuery({
    queryKey: ['integrations-catalog', activeTenantId],
    queryFn: () => integrationsService.listCatalog(),
    enabled: Boolean(activeTenantId),
    staleTime: 20000
  });

  const memoriesQuery = useQuery({
    queryKey: ['jeenu-memories', activeTenantId],
    queryFn: () => jeenuService.listMemories(),
    enabled: Boolean(activeTenantId),
    staleTime: 30000
  });

  const autopilotQuery = useQuery({
    queryKey: ['autopilot-settings', activeTenantId],
    queryFn: () => autopilotService.getSettings(),
    enabled: Boolean(activeTenantId)
  });

  const autopilotMutation = useMutation({
    mutationFn: (enabled: boolean) => autopilotService.updateSettings(enabled),
    onSuccess: (updated) => {
      successPulse();
      queryClient.setQueryData(['autopilot-settings', activeTenantId], updated);
    },
    onError: () => {
      errorPulse();
      showToast({ type: 'error', message: 'Could not update Autopilot. Try again.' });
    }
  });

  const deleteMemoryMutation = useMutation({
    mutationFn: (memoryId: string) => jeenuService.deleteMemory(memoryId),
    onSuccess: (_res, memoryId) => {
      successPulse();
      queryClient.setQueryData<{
        memories: Array<{ id: string; fact: string; category: string; supportingQuote: string; createdAt: string }>;
      }>(['jeenu-memories', activeTenantId], (prev) =>
        prev ? { memories: prev.memories.filter((m) => m.id !== memoryId) } : prev
      );
    },
    onError: (err: Error) => {
      errorPulse();
      showToast({ type: 'error', message: err.message });
    }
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

  const toggleAppSkillMutation = useMutation({
    mutationFn: ({ appKey, active }: { appKey: string; active: boolean }) =>
      integrationsService.setAppActive(appKey, active),
    onMutate: async ({ appKey, active }) => {
      await queryClient.cancelQueries({
        queryKey: ['integrations-catalog', activeTenantId]
      });
      const previous = queryClient.getQueryData<IntegrationCatalogItem[]>([
        'integrations-catalog',
        activeTenantId
      ]);
      if (previous) {
        queryClient.setQueryData<IntegrationCatalogItem[]>(
          ['integrations-catalog', activeTenantId],
          previous.map((item) =>
            item.appKey === appKey ? { ...item, skillEnabled: active } : item
          )
        );
      }
      return { previous };
    },
    onSuccess: () => {
      successPulse();
      void queryClient.invalidateQueries({
        queryKey: ['activities-live', activeTenantId]
      });
    },
    onError: (error: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ['integrations-catalog', activeTenantId],
          context.previous
        );
      }
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const config = configQuery.data;
  const connectedApps = (catalogQuery.data ?? []).filter((app) => app.connected);
  const memories = memoriesQuery.data?.memories ?? [];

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
              {catalogQuery.isLoading ? (
                [0, 1].map((idx) => (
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
                ))
              ) : connectedApps.length === 0 ? (
                <View style={styles.emptySkillsWrap}>
                  <View
                    style={[
                      styles.emptySkillsIcon,
                      {
                        backgroundColor: isDark ? '#172554' : '#EFF6FF',
                        borderColor: isDark ? '#1E3A8A' : '#DBEAFE'
                      }
                    ]}
                  >
                    <Link2 size={18} strokeWidth={2} color="#0052CC" />
                  </View>
                  <Text
                    style={[
                      styles.emptySkillsTitle,
                      { fontSize: rf(14.5), color: colors.textPrimary }
                    ]}
                  >
                    No connected apps yet
                  </Text>
                  <Text style={[styles.emptySkillsSub, { fontSize: rf(12.5) }]}>
                    Connect apps in the Apps tab to turn them on or off here.
                  </Text>
                  <Button
                    label="Connect Apps"
                    size="md"
                    onPress={() => navigation.navigate('Apps')}
                    style={styles.connectAppsBtn}
                  />
                </View>
              ) : (
                connectedApps.map((app, index) => {
                  const isActive = app.skillEnabled !== false;
                  const isToggling =
                    toggleAppSkillMutation.isPending &&
                    toggleAppSkillMutation.variables?.appKey === app.appKey;
                  return (
                    <React.Fragment key={app.appKey}>
                      {index > 0 ? <SettingsDivider /> : null}
                      <View style={styles.appSkillRow}>
                        <AppBrandLogo
                          appKey={app.appKey}
                          category={app.category}
                          logoUrl={app.logoUrl}
                          isDark={isDark}
                          size={22}
                          boxSize={38}
                        />
                        <View style={styles.appSkillTextCol}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.appSkillName,
                              { fontSize: rf(15), color: colors.textPrimary }
                            ]}
                          >
                            {app.displayName}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.appSkillStatus,
                              {
                                fontSize: rf(12),
                                color: isActive ? '#16A34A' : colors.textMuted
                              }
                            ]}
                          >
                            {isActive ? 'Active' : 'Paused'}
                          </Text>
                        </View>
                        <ToggleSwitch
                          value={isActive}
                          disabled={isToggling}
                          onValueChange={(val) =>
                            toggleAppSkillMutation.mutate({
                              appKey: app.appKey,
                              active: val
                            })
                          }
                        />
                      </View>
                    </React.Fragment>
                  );
                })
              )}
            </SettingsGroupCard>
          </View>

          <View>
            <SettingsSectionLabel label="Autopilot" />
            <SettingsGroupCard>
              <View style={styles.appSkillRow}>
                <View style={styles.appSkillTextCol}>
                  <Text
                    style={[styles.appSkillName, { fontSize: rf(15), color: colors.textPrimary }]}
                  >
                    Proactive suggestions
                  </Text>
                  <Text style={[styles.ruleSub, { fontSize: rf(12.5) }]}>
                    Morning briefing, hot-lead nudges and ad-spend alerts in chat. Spending money
                    or messaging many customers always waits for your OK.
                  </Text>
                </View>
                <ToggleSwitch
                  value={autopilotQuery.data?.autopilotEnabled ?? true}
                  disabled={autopilotQuery.isLoading || autopilotMutation.isPending}
                  onValueChange={(val) => autopilotMutation.mutate(val)}
                />
              </View>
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

          <View>
            <SettingsSectionLabel label="Saved Business Memory" />
            <SettingsGroupCard>
              {memories.length === 0 ? (
                <View style={styles.emptySkillsWrap}>
                  <Text style={[styles.emptySkillsSub, { fontSize: rf(12.5) }]}>
                    Durable preferences and rules you tell {assistantName} in chat appear here and never expire after 2 days.
                  </Text>
                </View>
              ) : (
                memories.map((mem, idx) => (
                  <React.Fragment key={mem.id}>
                    {idx > 0 ? <SettingsDivider /> : null}
                    <View style={styles.appSkillRow}>
                      <View style={styles.appSkillTextCol}>
                        <Text
                          numberOfLines={2}
                          style={[styles.appSkillName, { fontSize: rf(13.8), color: colors.textPrimary }]}
                        >
                          {mem.fact}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[styles.appSkillStatus, { fontSize: rf(11.5), color: colors.textMuted }]}
                        >
                          {mem.category} · &ldquo;{mem.supportingQuote}&rdquo;
                        </Text>
                      </View>
                      <TouchableOpacity
                        activeOpacity={0.75}
                        disabled={deleteMemoryMutation.isPending}
                        onPress={() => {
                          lightTap();
                          deleteMemoryMutation.mutate(mem.id);
                        }}
                        style={styles.forgetBtn}
                        accessibilityRole="button"
                        accessibilityLabel="Forget memory note"
                      >
                        <Trash2 size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </React.Fragment>
                ))
              )}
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
  forgetBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  appSkillRow: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12
  },
  appSkillTextCol: {
    flex: 1,
    justifyContent: 'center'
  },
  appSkillName: {
    fontFamily: FONT_FAMILY.semibold
  },
  appSkillStatus: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.medium
  },
  emptySkillsWrap: {
    padding: 18,
    alignItems: 'center',
    gap: 8
  },
  emptySkillsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptySkillsTitle: {
    fontFamily: FONT_FAMILY.bold,
    textAlign: 'center'
  },
  emptySkillsSub: {
    fontFamily: FONT_FAMILY.regular,
    color: '#64748B',
    textAlign: 'center'
  },
  connectAppsBtn: {
    marginTop: 4,
    minHeight: 40,
    paddingHorizontal: 18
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
