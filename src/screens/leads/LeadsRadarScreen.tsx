import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { MessageSquare, Send, Users, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { SafeBottomContainer } from '../../components/layout/SafeBottomContainer';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import {
  LeadActivityModal,
  type LeadActivityModalMode
} from '../../components/leads/LeadActivityModal';
import { LeadCard } from '../../components/leads/LeadCard';
import {
  LeadFilterBar,
  type LeadFilterValue
} from '../../components/leads/LeadFilterBar';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loader } from '../../components/ui/Loader';
import { SearchInput } from '../../components/ui/SearchInput';
import { useDialog } from '../../hooks/useDialog';
import { useAssistantName } from '../../store/assistantNameStore';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { useCallThenLogOutcome } from '../../native/useCallThenLogOutcome';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { ApiClientError } from '../../services/apiClient';
import { leadService } from '../../services/leadService';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { Lead, LogLeadActivityPayload } from '../../types/lead.types';

const AI_CALL_POLL_MS = 8000;

export interface LeadsRadarScreenProps {
  embedded?: boolean;
}

export function LeadsRadarScreen({
  embedded = false
}: LeadsRadarScreenProps = {}): React.JSX.Element {
  const assistantName = useAssistantName();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const dialog = useDialog();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [statusFilter, setStatusFilter] = useState<LeadFilterValue>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [activeOutreachLeadId, setActiveOutreachLeadId] = useState<string | null>(null);
  const [activityModalLead, setActivityModalLead] = useState<Lead | null>(null);
  const [activityModalMode, setActivityModalMode] =
    useState<LeadActivityModalMode>('CALL_LOG');

  const selectionMode = selectedLeadIds.length > 0;

  const callThenLogOutcome = useCallThenLogOutcome<Lead>((lead) => {
    setActivityModalMode('CALL_LOG');
    setActivityModalLead(lead);
  });

  const whatsappStatusQuery = useQuery({
    queryKey: ['whatsapp-status', activeTenantId],
    queryFn: () => tenantService.getWhatsAppConnection(),
    enabled: Boolean(activeTenantId),
    staleTime: 20000
  });

  const whatsappConnected = whatsappStatusQuery.data?.status === 'CONNECTED';
  const showConnectWhatsAppPrompt =
    !whatsappStatusQuery.isLoading && !whatsappStatusQuery.isError && !whatsappConnected;

  const leadsQuery = useInfiniteQuery({
    queryKey: ['leads', activeTenantId, statusFilter, searchTerm],
    queryFn: ({ pageParam }) =>
      leadService.listLeads({
        cursor: pageParam,
        limit: 20,
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        ...(searchTerm ? { search: searchTerm } : {})
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(activeTenantId),
    refetchInterval: (query) =>
      query.state.data?.pages.some((page) =>
        page.items.some((lead) => lead.latestAiCall?.status === 'INITIATED')
      )
        ? AI_CALL_POLL_MS
        : false
  });

  const leads = useMemo(
    () => leadsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [leadsQuery.data]
  );

  const outreachMutation = useMutation({
    mutationFn: (leadIds: string[]) => leadService.launchOutreach(leadIds),
    onSuccess: (res) => {
      successPulse();
      setActiveOutreachLeadId(null);
      setSelectedLeadIds([]);
      showToast({
        type: 'success',
        message: `${assistantName} queued outreach for ${res.queuedCount} lead(s)`
      });
    },
    onError: (error: Error) => {
      errorPulse();
      setActiveOutreachLeadId(null);
      showToast({ type: 'error', message: error.message });
    }
  });

  const activityMutation = useMutation({
    mutationFn: ({
      leadId,
      payload
    }: {
      leadId: string;
      payload: LogLeadActivityPayload;
    }) => leadService.logActivity(leadId, payload),
    onSuccess: (_updated, vars) => {
      successPulse();
      setActivityModalLead(null);
      void queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] });
      showToast({
        type: 'success',
        message:
          vars.payload.outcome === 'CLOSED_WON'
            ? 'Sale marked as Won! Follow-ups stopped.'
            : 'Lead activity updated.'
      });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const aiCallMutation = useMutation({
    mutationFn: (lead: Lead) => leadService.startAiCall(lead.id),
    onSuccess: (res, lead) => {
      successPulse();
      const targets = new Set(res.invalidateScreens);
      if (targets.has('LEADS')) {
        void queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] });
      }
      if (targets.has('LIVE_ACTIVITIES')) {
        void queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] });
      }
      showToast({
        type: 'success',
        message: `${assistantName} is calling ${lead.contactName.split(' ')[0] || lead.contactName}…`
      });
    },
    onError: (error: Error) => {
      errorPulse();
      const code = error instanceof ApiClientError ? error.code : '';
      if (code === 'INTEGRATION_NOT_CONNECTED' || code === 'VOICE_BYOK_INCOMPLETE') {
        navigation.navigate('Apps', { focusAppKey: 'ai_voice_call' });
      }
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleAiCall = (lead: Lead): void => {
    dialog.show({
      title: `AI call ${lead.contactName}?`,
      message: `${assistantName} will call in Tamil / English, answer questions and update this lead with the result.`,
      variant: 'info',
      confirmLabel: 'Call now',
      cancelLabel: 'Cancel',
      onConfirm: () => aiCallMutation.mutate(lead)
    });
  };

  const handleOpenWhatsApp = (lead: Lead): void => {
    if (lead.conversation?.id) {
      navigation.navigate('ChatDetail', {
        conversationId: lead.conversation.id,
        contactName: lead.contactName,
        contactPhone: lead.contactPhone,
        leadStatus: lead.status
      });
      return;
    }
    if (whatsappConnected) {
      setActiveOutreachLeadId(lead.id);
      outreachMutation.mutate([lead.id]);
      return;
    }
    const digits = lead.contactPhone.replace(/\D/g, '');
    if (digits) {
      void Linking.openURL(`https://wa.me/${digits}`);
    }
  };

  const toggleSelectLead = (leadId: string): void => {
    lightTap();
    setSelectedLeadIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const content = (
    <View style={[styles.flexOne, { backgroundColor: colors.surface }]}>
      <View
        style={[
          styles.stickyControlsBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
      >
        {showConnectWhatsAppPrompt ? (
          <View
            style={[
              styles.whatsappBanner,
              {
                backgroundColor: isDark ? '#18181B' : '#EFF6FF',
                borderColor: isDark ? '#27272A' : '#BFDBFE'
              }
            ]}
          >
            <View style={styles.whatsappBannerLeft}>
              <MessageSquare
                size={15}
                strokeWidth={2}
                color={isDark ? '#60A5FA' : '#0052CC'}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.whatsappBannerText,
                  { fontSize: rf(12), color: colors.textSecondary }
                ]}
              >
                Connect WhatsApp to auto-message leads
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                navigation.navigate('Apps', {
                  focusAppKey: 'whatsapp'
                });
              }}
              style={styles.connectWaBtn}
              accessibilityRole="button"
            >
              <Text
                numberOfLines={1}
                style={[styles.connectWaBtnText, { fontSize: rf(12) }]}
              >
                Connect WhatsApp
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <SearchInput
          onDebouncedChange={setSearchTerm}
          placeholder="Search leads"
          containerClassName="mb-2"
        />

        <LeadFilterBar value={statusFilter} onChange={setStatusFilter} />
      </View>

      {leadsQuery.isLoading ? (
        <Loader label="Loading leads..." />
      ) : (
        <FlatList
          data={leads}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          overScrollMode="never"
          onEndReached={() => {
            if (leadsQuery.hasNextPage && !leadsQuery.isFetchingNextPage) {
              void leadsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <LeadCard
              lead={item}
              selectionMode={selectionMode}
              selected={selectedLeadIds.includes(item.id)}
              whatsappConnected={whatsappConnected || whatsappStatusQuery.isLoading}
              outreachLoading={
                outreachMutation.isPending && activeOutreachLeadId === item.id
              }
              onPress={() => {
                if (selectionMode) {
                  toggleSelectLead(item.id);
                } else {
                  navigation.navigate('LeadDetail', { leadId: item.id });
                }
              }}
              onLongPress={() => toggleSelectLead(item.id)}
              onPressOutreach={() => {
                setActiveOutreachLeadId(item.id);
                outreachMutation.mutate([item.id]);
              }}
              onPressWhatsApp={() => handleOpenWhatsApp(item)}
              onPressCall={() => callThenLogOutcome(item.contactPhone, item)}
              onPressAiCall={() => handleAiCall(item)}
              aiCallLoading={aiCallMutation.isPending && aiCallMutation.variables?.id === item.id}
              onPressLogCall={() => {
                setActivityModalMode('CALL_LOG');
                setActivityModalLead(item);
              }}
              onPressMarkWon={() => {
                setActivityModalMode('MARK_WON');
                setActivityModalLead(item);
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<Users size={26} color="#0052CC" />}
              title="No leads found"
              description="Incoming and captured leads will appear here."
            />
          }
          ListFooterComponent={
            leadsQuery.isFetchingNextPage ? (
              <Text
                style={[
                  styles.loadingMoreText,
                  { fontSize: rf(12), color: colors.textMuted }
                ]}
              >
                Loading more leads...
              </Text>
            ) : undefined
          }
        />
      )}

      {selectionMode ? (
        <SafeBottomContainer>
          <View style={styles.selectionFooterRow}>
            <Button
              label="Cancel"
              variant="outline"
              leftIcon={<X size={15} strokeWidth={1.75} color={colors.textPrimary} />}
              onPress={() => setSelectedLeadIds([])}
            />
            <Button
              label={`Ask ${assistantName} (${selectedLeadIds.length})`}
              variant="primary"
              loading={outreachMutation.isPending}
              leftIcon={<Send size={15} strokeWidth={1.75} color="#FFFFFF" />}
              onPress={() => outreachMutation.mutate(selectedLeadIds)}
              style={styles.flexOne}
            />
          </View>
        </SafeBottomContainer>
      ) : null}

      <LeadActivityModal
        visible={Boolean(activityModalLead)}
        lead={activityModalLead}
        initialMode={activityModalMode}
        submitting={activityMutation.isPending}
        onClose={() => setActivityModalLead(null)}
        onSubmit={(payload) => {
          if (!activityModalLead) return;
          activityMutation.mutate({ leadId: activityModalLead.id, payload });
        }}
      />

      {!embedded ? (
        <WorkspaceSwitcherSheet
          visible={switcherOpen}
          onClose={() => setSwitcherOpen(false)}
        />
      ) : null}
    </View>
  );

  if (embedded) {
    return content;
  }

  return (
    <ScreenWrapper
      edges={['top']}
      noPadding
      header={
        <AppHeader
          variant="workspace"
          onPressWorkspace={() => setSwitcherOpen(true)}
          onPressSettings={() => navigation.navigate('BotConfig')}
          onPressProfile={() => navigation.navigate('ProfileSettings')}
        />
      }
    >
      {content}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  stickyControlsBar: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  whatsappBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10
  },
  whatsappBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  whatsappBannerText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium
  },
  connectWaBtn: {
    backgroundColor: '#0052CC',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6
  },
  connectWaBtnText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#FFFFFF'
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24
  },
  loadingMoreText: {
    paddingVertical: 12,
    textAlign: 'center',
    fontFamily: FONT_FAMILY.regular
  },
  selectionFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  }
});
