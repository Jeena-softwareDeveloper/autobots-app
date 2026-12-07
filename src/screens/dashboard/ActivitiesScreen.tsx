import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiveBotFlowCard } from '../../components/dashboard/LiveBotFlowCard';
import { LiveMovementsFeed } from '../../components/dashboard/LiveMovementsFeed';
import { TodaysPipelineGrid } from '../../components/dashboard/TodaysPipelineGrid';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { lightTap } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { activitiesService } from '../../services/activitiesService';
import { useTenantStore } from '../../store/tenantStore';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  ActivityMovementFilter,
  ActivityMovementTarget,
  BotActivityChannel,
  BotFlowChannelKey,
  BotFlowRowKey,
  LiveBotFlowItem
} from '../../types/activities.types';

function mapFlowChannelToApi(channelKey: BotFlowChannelKey): BotActivityChannel {
  return channelKey === 'upi' ? 'upi_pay' : channelKey;
}

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ActivitiesTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

export function ActivitiesScreen({ navigation }: Props): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);

  const [filter, setFilter] = useState<ActivityMovementFilter>('all');
  const [focusedRowKey, setFocusedRowKey] = useState<BotFlowRowKey | undefined>(
    undefined
  );

  const activitiesQuery = useQuery({
    queryKey: ['activities-live', activeTenantId, filter],
    queryFn: () => activitiesService.getLiveActivities(filter),
    enabled: Boolean(activeTenantId),
    refetchInterval: 15000,
    staleTime: 10000
  });

  const handleNavigateRow = (row: LiveBotFlowItem): void => {
    setFocusedRowKey(row.key);
    if (!row.connected) {
      const provider =
        row.channelKey === 'whatsapp'
          ? 'WHATSAPP_CLOUD'
          : row.channelKey === 'meta_ads' || row.channelKey === 'instagram'
            ? 'META_ADS'
            : undefined;
      navigation.navigate(
        'OAuthConnections',
        provider ? { provider } : undefined
      );
      return;
    }

    if (!row.enabled) {
      navigation.navigate('BotConfig');
      return;
    }

    navigation.navigate('BotActivityDetail', {
      channel: mapFlowChannelToApi(row.channelKey),
      title: row.integrationLabel
    });
  };

  const handlePressMovement = (target: ActivityMovementTarget): void => {
    switch (target.kind) {
      case 'lead':
        navigation.navigate('LeadDetail', { leadId: target.leadId });
        break;
      case 'chat':
        navigation.navigate('ChatDetail', {
          conversationId: target.conversationId,
          contactName: target.contactName,
          contactPhone: target.contactPhone,
          leadStatus: target.leadStatus
        });
        break;
      case 'invoice':
        navigation.navigate('InvoiceDetail', { invoiceId: target.invoiceId });
        break;
    }
  };

  const data = activitiesQuery.data;

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={[styles.screen, { backgroundColor: colors.canvas }]}
    >
      <View
        style={[
          styles.headerOuter,
          {
            paddingTop: Math.max(insets.top, 8) + 6,
            backgroundColor: colors.surface,
            borderBottomColor: colors.border
          }
        ]}
      >
        <View style={styles.topSwitchRow}>
          <View
            style={[
              styles.modeTabsRow,
              {
                backgroundColor: isDark ? '#18181B' : '#F1F5F9',
                borderColor: colors.border
              }
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                lightTap();
                navigation.navigate('HomeTab');
              }}
              style={styles.modeTabBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: false }}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.modeTabText,
                  { fontSize: rf(13.5), color: colors.textSecondary }
                ]}
              >
                Chat
              </Text>
            </TouchableOpacity>

            <View
              style={[styles.modeTabBtn, styles.modeTabBtnActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: true }}
            >
              <Text
                numberOfLines={1}
                style={[styles.modeTabText, { fontSize: rf(13.5), color: '#FFFFFF' }]}
              >
                Live Activities
              </Text>
            </View>
          </View>

          <HeaderRefreshButton
            isRefreshing={activitiesQuery.isFetching}
            onPress={() => void activitiesQuery.refetch()}
            accessibilityLabel="Refresh live activities"
          />
        </View>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 }
        ]}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        {activitiesQuery.isLoading && !data ? (
          <View
            style={[
              styles.stateCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border
              }
            ]}
          >
            <ActivityIndicator size="small" color="#0052CC" />
            <Text
              style={[
                styles.stateText,
                { fontSize: rf(13.5), color: colors.textSecondary }
              ]}
            >
              Loading live bot activities...
            </Text>
          </View>
        ) : activitiesQuery.isError && !data ? (
          <View
            style={[
              styles.stateCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border
              }
            ]}
          >
            <Text
              style={[
                styles.stateText,
                { fontSize: rf(13.5), color: colors.textSecondary }
              ]}
            >
              {activitiesQuery.error instanceof Error
                ? activitiesQuery.error.message
                : 'Unable to load live bot activities.'}
            </Text>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => {
                lightTap();
                void activitiesQuery.refetch();
              }}
              style={styles.retryBtn}
              accessibilityRole="button"
            >
              <Text style={[styles.retryBtnText, { fontSize: rf(13.5) }]}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        ) : data ? (
          <>
            <LiveBotFlowCard
              flows={data.flows}
              latencyMs={data.latencyMs}
              selectedRowKey={focusedRowKey}
              onSelectRow={handleNavigateRow}
              onPressStatusBar={() => navigation.navigate('OAuthConnections')}
            />

            <TodaysPipelineGrid
              activeLeadsCount={data.pipeline.activeLeadsCount}
              leadsTodayCount={data.pipeline.leadsTodayCount}
              liveChatsCount={data.pipeline.liveChatsCount}
              waitingChatsCount={data.pipeline.waitingChatsCount}
              billedTodayPaise={data.pipeline.billedTodayPaise}
              paidTodayCount={data.pipeline.paidTodayCount}
              pendingDuesPaise={data.pipeline.pendingDuesPaise}
              dueInvoicesCount={data.pipeline.dueInvoicesCount}
              onPressLeads={() =>
                navigation.navigate('MainTabs', {
                  screen: 'CustomersTab',
                  params: { segment: 'leads' }
                })
              }
              onPressChats={() =>
                navigation.navigate('MainTabs', {
                  screen: 'CustomersTab',
                  params: { segment: 'inbox' }
                })
              }
              onPressBilling={() =>
                navigation.navigate('MainTabs', {
                  screen: 'MoneyTab',
                  params: { segment: 'billing' }
                })
              }
              onPressDues={() =>
                navigation.navigate('MainTabs', {
                  screen: 'MoneyTab',
                  params: { segment: 'recovery' }
                })
              }
            />

            <LiveMovementsFeed
              movements={data.movements}
              filter={filter}
              onChangeFilter={setFilter}
              onPressMovement={handlePressMovement}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  flexOne: {
    flex: 1
  },
  headerOuter: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1
  },
  topSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  modeTabsRow: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4
  },
  modeTabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },
  modeTabBtnActive: {
    backgroundColor: '#0052CC'
  },
  modeTabText: {
    fontFamily: FONT_FAMILY.semibold
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 20
  },
  stateCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  stateText: {
    textAlign: 'center',
    fontFamily: FONT_FAMILY.medium
  },
  retryBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: '#0052CC',
    paddingHorizontal: 18,
    paddingVertical: 10
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold
  }
});
