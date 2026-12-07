import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { Compass, MessageSquare, Plus, Send, Users, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { SafeBottomContainer } from '../../components/layout/SafeBottomContainer';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { LeadCard } from '../../components/leads/LeadCard';
import {
  LeadFilterBar,
  type LeadFilterValue
} from '../../components/leads/LeadFilterBar';
import { ManualLeadModal } from '../../components/leads/ManualLeadModal';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loader } from '../../components/ui/Loader';
import { SearchInput } from '../../components/ui/SearchInput';
import { BOT_BRAND } from '../../config/brand';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { leadService } from '../../services/leadService';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { CaptureLeadPayload } from '../../types/lead.types';

export interface LeadsRadarScreenProps {
  embedded?: boolean;
}

export function LeadsRadarScreen({
  embedded = false
}: LeadsRadarScreenProps = {}): React.JSX.Element {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [statusFilter, setStatusFilter] = useState<LeadFilterValue>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [activeOutreachLeadId, setActiveOutreachLeadId] = useState<string | null>(null);

  const selectionMode = selectedLeadIds.length > 0;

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
    enabled: Boolean(activeTenantId)
  });

  const leads = useMemo(
    () => leadsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [leadsQuery.data]
  );

  const createLeadMutation = useMutation({
    mutationFn: (payload: CaptureLeadPayload) => leadService.captureLead(payload),
    onSuccess: (res) => {
      successPulse();
      setManualOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] });

      if (res.outreachQueued) {
        showToast({
          type: 'success',
          message: 'Lead saved · Jeenu will message on WhatsApp shortly'
        });
      } else if (!res.whatsappConnected) {
        showToast({
          type: 'info',
          message: 'Lead saved · Tap Call or connect WhatsApp to auto-message'
        });
      } else if (!res.isNew) {
        showToast({
          type: 'info',
          message: 'Number already saved in Leads'
        });
      } else {
        showToast({ type: 'success', message: 'Lead saved' });
      }
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const outreachMutation = useMutation({
    mutationFn: (leadIds: string[]) => leadService.launchOutreach(leadIds),
    onSuccess: (res) => {
      successPulse();
      setActiveOutreachLeadId(null);
      setSelectedLeadIds([]);
      showToast({
        type: 'success',
        message: `${BOT_BRAND.name} queued outreach for ${res.queuedCount} lead(s)`
      });
    },
    onError: (error: Error) => {
      errorPulse();
      setActiveOutreachLeadId(null);
      showToast({ type: 'error', message: error.message });
    }
  });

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
        <View style={styles.topActionRow}>
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              lightTap();
              navigation.navigate('LeadDiscovery');
            }}
            style={styles.discoverBtn}
            accessibilityRole="button"
          >
            <Compass size={16} strokeWidth={2} color="#FFFFFF" />
            <Text
              numberOfLines={1}
              style={[styles.discoverBtnText, { fontSize: rf(13.5) }]}
            >
              Discover leads
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              lightTap();
              setManualOpen(true);
            }}
            style={[
              styles.addManualBtn,
              {
                backgroundColor: colors.canvas,
                borderColor: colors.border
              }
            ]}
            accessibilityRole="button"
          >
            <Plus size={16} strokeWidth={2} color="#0052CC" />
            <Text
              numberOfLines={1}
              style={[
                styles.addManualText,
                { fontSize: rf(13), color: colors.textPrimary }
              ]}
            >
              Add / Call Number
            </Text>
          </TouchableOpacity>
        </View>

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
                navigation.navigate('OAuthConnections', {
                  provider: 'WHATSAPP_CLOUD'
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
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<Users size={26} color="#0052CC" />}
              title="No leads found"
              description="Discover local business leads from Google Maps or add a customer manually."
              actionLabel="Discover Leads"
              onAction={() => navigation.navigate('LeadDiscovery')}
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
              label={`Ask ${BOT_BRAND.name} (${selectedLeadIds.length})`}
              variant="primary"
              loading={outreachMutation.isPending}
              leftIcon={<Send size={15} strokeWidth={1.75} color="#FFFFFF" />}
              onPress={() => outreachMutation.mutate(selectedLeadIds)}
              style={styles.flexOne}
            />
          </View>
        </SafeBottomContainer>
      ) : null}

      <ManualLeadModal
        visible={manualOpen}
        loading={createLeadMutation.isPending}
        onClose={() => setManualOpen(false)}
        onSubmit={async (payload) => {
          await createLeadMutation.mutateAsync(payload);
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
  topActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10
  },
  discoverBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: '#0052CC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16
  },
  discoverBtnText: {
    fontFamily: FONT_FAMILY.semibold,
    color: '#FFFFFF'
  },
  addManualBtn: {
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 14
  },
  addManualText: {
    fontFamily: FONT_FAMILY.semibold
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
