import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ChevronRight, Link2, Minus, Plus } from 'lucide-react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Card } from '../../components/ui/Card';
import { Loader } from '../../components/ui/Loader';
import { ToggleSwitch } from '../../components/ui/ToggleSwitch';
import { COLORS } from '../../config/theme';
import { BOT_BRAND } from '../../config/brand';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { UpdateBotConfigPayload } from '../../types/tenant.types';

type Props = NativeStackScreenProps<AppStackParamList, 'BotConfig'>;

const AI_TONES = [
  { value: 'professional_tamil_english', label: 'Tamil + English' },
  { value: 'formal_english', label: 'English Formal' },
  { value: 'friendly_local', label: 'Friendly Local' }
] as const;

export function BotConfigScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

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
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const config = configQuery.data;

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        <AppHeader
          variant="contextual"
          title={`${BOT_BRAND.name} Settings`}
          subtitle={`Teach ${BOT_BRAND.name} how to run your business`}
          onBack={() => navigation.goBack()}
        />
      }
      contentClassName="gap-4"
    >
      {configQuery.isLoading || !config ? (
        <Loader label="Loading bot settings..." />
      ) : (
        <>
          <Card className="divide-y divide-border">
            <ToggleSwitch
              label={`Let ${BOT_BRAND.name} Find & Message New Leads`}
              description="Automatically WhatsApp new Meta Lead Ad prospects"
              value={config.autoOutreachEnabled}
              disabled={updateMutation.isPending}
              onValueChange={(val) =>
                updateMutation.mutate({ autoOutreachEnabled: val })
              }
            />
            <ToggleSwitch
              label={`Let ${BOT_BRAND.name} Reply & Close Sales on WhatsApp`}
              description="Answer customer queries instantly using your uploaded catalog"
              value={config.aiCloserEnabled}
              disabled={updateMutation.isPending}
              onValueChange={(val) =>
                updateMutation.mutate({ aiCloserEnabled: val })
              }
            />
            <ToggleSwitch
              label={`Let ${BOT_BRAND.name} Send Friendly Payment Reminders`}
              description="Run daily 10:00 AM IST UPI link reminders via WhatsApp & SMS"
              value={config.autoRecoveryEnabled}
              disabled={updateMutation.isPending}
              onValueChange={(val) =>
                updateMutation.mutate({ autoRecoveryEnabled: val })
              }
            />
          </Card>

          <Card>
            <Text className="mb-2.5 font-heading text-sm text-ink">
              {BOT_BRAND.name} Reply Tone
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {AI_TONES.map((tone) => {
                const active = config.aiSystemTone === tone.value;
                return (
                  <TouchableOpacity
                    key={tone.value}
                    disabled={updateMutation.isPending}
                    onPress={() => {
                      lightTap();
                      updateMutation.mutate({ aiSystemTone: tone.value });
                    }}
                    className={`min-h-[42px] justify-center rounded-full border px-4 ${
                      active
                        ? 'border-primary bg-primary'
                        : 'border-border bg-canvas'
                    }`}
                    accessibilityRole="button"
                  >
                    <Text
                      className={`font-sans-semibold text-xs ${
                        active ? 'text-white' : 'text-secondary'
                      }`}
                    >
                      {tone.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          <Card>
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="font-heading text-sm text-ink">
                  Pre-Due Reminder Lead Time
                </Text>
                <Text className="mt-0.5 font-sans text-xs text-secondary">
                  Days before due date to send gentle UPI reminder
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                <TouchableOpacity
                  disabled={updateMutation.isPending || config.reminderDaysBefore <= 0}
                  onPress={() => {
                    lightTap();
                    updateMutation.mutate({
                      reminderDaysBefore: Math.max(0, config.reminderDaysBefore - 1)
                    });
                  }}
                  className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-canvas"
                  accessibilityRole="button"
                  accessibilityLabel="Decrease reminder days"
                >
                  <Minus size={16} color={COLORS.textPrimary} />
                </TouchableOpacity>

                <Text className="min-w-[36px] text-center font-heading-bold text-base text-ink">
                  {config.reminderDaysBefore}d
                </Text>

                <TouchableOpacity
                  disabled={updateMutation.isPending || config.reminderDaysBefore >= 30}
                  onPress={() => {
                    lightTap();
                    updateMutation.mutate({
                      reminderDaysBefore: Math.min(30, config.reminderDaysBefore + 1)
                    });
                  }}
                  className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-canvas"
                  accessibilityRole="button"
                  accessibilityLabel="Increase reminder days"
                >
                  <Plus size={16} color={COLORS.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>
          </Card>

          <Card padded={false} className="divide-y divide-border">
            <TouchableOpacity
              onPress={() => navigation.navigate('OAuthConnections')}
              className="min-h-[56px] flex-row items-center justify-between px-4 py-3"
              accessibilityRole="button"
            >
              <View className="flex-row items-center">
                <Link2 size={18} color={COLORS.primary} />
                <View className="ml-3">
                  <Text className="font-sans-semibold text-sm text-ink">
                    Connected Apps (OAuth)
                  </Text>
                  <Text className="font-sans text-xs text-secondary">
                    WhatsApp Cloud, Meta Ads & Direct UPI ID
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('KnowledgeBase')}
              className="min-h-[56px] flex-row items-center justify-between px-4 py-3"
              accessibilityRole="button"
            >
              <View className="flex-row items-center">
                <BookOpen size={18} color={COLORS.warning} />
                <View className="ml-3">
                  <Text className="font-sans-semibold text-sm text-ink">
                    Business Price List & Catalog ({BOT_BRAND.name} Brain)
                  </Text>
                  <Text className="font-sans text-xs text-secondary">
                    Manage catalog & price sheets {BOT_BRAND.name} uses to quote rates
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </Card>
        </>
      )}
    </ScreenWrapper>
  );
}
