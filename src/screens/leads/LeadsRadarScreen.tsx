import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { Compass, Plus, Send, Users, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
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
import { COLORS } from '../../config/theme';
import { BOT_BRAND } from '../../config/brand';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { leadService } from '../../services/leadService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { CreateLeadPayload } from '../../types/lead.types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'LeadsTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

export function LeadsRadarScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const [statusFilter, setStatusFilter] = useState<LeadFilterValue>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [activeOutreachLeadId, setActiveOutreachLeadId] = useState<string | null>(null);

  const selectionMode = selectedLeadIds.length > 0;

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
    mutationFn: (payload: CreateLeadPayload) => leadService.createLead(payload),
    onSuccess: () => {
      successPulse();
      setManualOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] });
      showToast({ type: 'success', message: 'Lead added successfully' });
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

  return (
    <ScreenWrapper
      edges={['top']}
      className="bg-surface"
      header={
        <AppHeader
          variant="workspace"
          onPressWorkspace={() => setSwitcherOpen(true)}
          onPressSettings={() => navigation.navigate('BotConfig')}
          onPressProfile={() => navigation.navigate('ProfileSettings')}
        />
      }
      bottomBar={
        selectionMode ? (
          <SafeBottomContainer>
            <View className="flex-row items-center gap-2.5">
              <Button
                label="Cancel"
                variant="outline"
                leftIcon={<X size={15} strokeWidth={1.75} color={COLORS.textPrimary} />}
                onPress={() => setSelectedLeadIds([])}
              />
              <Button
                label={`Ask ${BOT_BRAND.name} (${selectedLeadIds.length})`}
                variant="primary"
                loading={outreachMutation.isPending}
                leftIcon={<Send size={15} strokeWidth={1.75} color="#FFFFFF" />}
                onPress={() => outreachMutation.mutate(selectedLeadIds)}
                className="flex-1"
              />
            </View>
          </SafeBottomContainer>
        ) : undefined
      }
    >
      <View
        style={{
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: COLORS.border
        }}
        className="bg-surface px-4 pb-2.5 pt-2.5"
      >
        <View className="mb-2.5 flex-row gap-2">
          <Pressable
            onPress={() => {
              lightTap();
              navigation.navigate('LeadDiscovery');
            }}
            android_ripple={{ color: 'rgba(255, 255, 255, 0.2)' }}
            style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
            className="min-h-[40px] flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-primary px-4"
            accessibilityRole="button"
          >
            <Compass size={15} strokeWidth={1.75} color="#FFFFFF" />
            <Text style={{ fontSize: 13.5, fontWeight: '600' }} className="text-white">
              Discover leads
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              lightTap();
              setManualOpen(true);
            }}
            android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
            style={({ pressed }) => (pressed ? { opacity: 0.72 } : undefined)}
            className="min-h-[40px] flex-row items-center justify-center gap-1 rounded-full border border-border bg-surface px-4"
            accessibilityRole="button"
          >
            <Plus size={15} strokeWidth={1.75} color={COLORS.primary} />
            <Text style={{ fontSize: 13.5, fontWeight: '500' }} className="text-ink">
              Add manual
            </Text>
          </Pressable>
        </View>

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
          contentContainerClassName="flex-grow bg-surface pb-6"
          refreshControl={
            <RefreshControl
              refreshing={leadsQuery.isRefetching}
              onRefresh={() => void leadsQuery.refetch()}
              tintColor={COLORS.primary}
            />
          }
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
              icon={<Users size={26} color={COLORS.primary} />}
              title="No leads found"
              description="Discover local business leads from Google Maps or add a customer manually."
              actionLabel="Discover Leads"
              onAction={() => navigation.navigate('LeadDiscovery')}
            />
          }
          ListFooterComponent={
            leadsQuery.isFetchingNextPage ? (
              <Text className="py-3 text-center font-sans text-xs text-muted">
                Loading more leads...
              </Text>
            ) : undefined
          }
        />
      )}

      <ManualLeadModal
        visible={manualOpen}
        loading={createLeadMutation.isPending}
        onClose={() => setManualOpen(false)}
        onSubmit={async (payload) => {
          await createLeadMutation.mutateAsync(payload);
        }}
      />

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </ScreenWrapper>
  );
}
