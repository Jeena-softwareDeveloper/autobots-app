import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Mic, Phone, Send } from 'lucide-react-native';
import React from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Loader } from '../../components/ui/Loader';
import { StatusPill } from '../../components/ui/StatusPill';
import { ToggleSwitch } from '../../components/ui/ToggleSwitch';
import { COLORS } from '../../config/theme';
import { BOT_BRAND } from '../../config/brand';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { leadService } from '../../services/leadService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { LeadStatus, UpdateLeadPayload } from '../../types/lead.types';
import { formatDisplayPhone } from '../../utils/phone';

type Props = NativeStackScreenProps<AppStackParamList, 'LeadDetail'>;

const STATUS_OPTIONS: LeadStatus[] = [
  'NEW',
  'AI_CHATTING',
  'HOT',
  'CONVERTED',
  'LOST'
];

export function LeadDetailScreen({ navigation, route }: Props): React.JSX.Element {
  const { leadId } = route.params;
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const leadQuery = useQuery({
    queryKey: ['lead-detail', activeTenantId, leadId],
    queryFn: () => leadService.getLead(leadId),
    enabled: Boolean(activeTenantId && leadId)
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateLeadPayload) => leadService.updateLead(leadId, payload),
    onSuccess: () => {
      successPulse();
      void queryClient.invalidateQueries({
        queryKey: ['lead-detail', activeTenantId, leadId]
      });
      void queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const outreachMutation = useMutation({
    mutationFn: () => leadService.launchOutreach([leadId]),
    onSuccess: () => {
      successPulse();
      showToast({ type: 'success', message: `${BOT_BRAND.name} outreach queued` });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const lead = leadQuery.data;

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        <AppHeader
          variant="contextual"
          title={lead?.contactName ?? 'Lead Details'}
          subtitle={lead ? formatDisplayPhone(lead.contactPhone) : undefined}
          onBack={() => navigation.goBack()}
        />
      }
      contentClassName="gap-4"
    >
      {leadQuery.isLoading || !lead ? (
        <Loader label="Loading lead details..." />
      ) : (
        <>
          <Card className="gap-3">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="font-heading-bold text-lg text-ink">
                  {lead.contactName}
                </Text>
                <Text className="mt-0.5 font-sans text-sm text-secondary">
                  {formatDisplayPhone(lead.contactPhone)}
                </Text>
                {lead.companyName ? (
                  <Text className="mt-1 font-sans text-xs text-muted">
                    {lead.companyName}
                    {lead.city ? ` • ${lead.city}` : ''}
                  </Text>
                ) : null}
              </View>
              <StatusPill status={lead.status} />
            </View>

            <View className="flex-row flex-wrap gap-2">
              <Badge label={lead.source.label} tone="neutral" />
              {lead.assignedProfile ? (
                <Badge label={`Assigned: ${lead.assignedProfile.fullName}`} tone="primary" />
              ) : null}
            </View>

            <View className="flex-row gap-2.5 border-t border-border pt-3">
              <Button
                label="Call Customer"
                variant="outline"
                leftIcon={<Phone size={15} color={COLORS.primary} />}
                onPress={() => void Linking.openURL(`tel:${lead.contactPhone}`)}
                className="flex-1"
              />
              <Button
                label="Create Voice Bill"
                variant="secondary"
                leftIcon={<Mic size={15} color={COLORS.primary} />}
                onPress={() =>
                  navigation.navigate('MainTabs', {
                    screen: 'MoneyTab',
                    params: { segment: 'billing' }
                  })
                }
                className="flex-1"
              />
            </View>
          </Card>

          {lead.aiSummary ? (
            <Card>
              <Text className="font-heading text-sm text-ink">
                {BOT_BRAND.name} Summary
              </Text>
              <Text className="mt-1.5 font-sans text-sm leading-5 text-secondary">
                {lead.aiSummary}
              </Text>
            </Card>
          ) : null}

          <Card>
            <ToggleSwitch
              label={`${BOT_BRAND.name} Auto-Reply`}
              description={`Allow ${BOT_BRAND.name} to reply automatically on WhatsApp`}
              value={lead.aiAutoReply}
              disabled={updateMutation.isPending}
              onValueChange={(nextValue) =>
                updateMutation.mutate({ aiAutoReply: nextValue })
              }
            />
          </Card>

          <Card>
            <Text className="mb-2.5 font-heading text-sm text-ink">Lead Stage</Text>
            <View className="flex-row flex-wrap gap-2">
              {STATUS_OPTIONS.map((statusOpt) => {
                const active = lead.status === statusOpt;
                return (
                  <TouchableOpacity
                    key={statusOpt}
                    disabled={updateMutation.isPending}
                    onPress={() => {
                      lightTap();
                      updateMutation.mutate({ status: statusOpt });
                    }}
                    className={`min-h-[40px] justify-center rounded-full border px-3.5 ${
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
                      {statusOpt.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          <View className="gap-2.5">
            {lead.conversation ? (
              <Button
                label={`Open ${BOT_BRAND.name} Chat`}
                variant="primary"
                leftIcon={<MessageSquare size={16} color="#FFFFFF" />}
                onPress={() =>
                  navigation.navigate('ChatDetail', {
                    conversationId: lead.conversation!.id,
                    contactName: lead.contactName,
                    contactPhone: lead.contactPhone,
                    leadStatus: lead.status
                  })
                }
              />
            ) : (
              <Button
                label={`Let ${BOT_BRAND.name} Message`}
                variant="primary"
                loading={outreachMutation.isPending}
                leftIcon={<Send size={16} color="#FFFFFF" />}
                onPress={() => outreachMutation.mutate()}
              />
            )}
          </View>
        </>
      )}
    </ScreenWrapper>
  );
}
