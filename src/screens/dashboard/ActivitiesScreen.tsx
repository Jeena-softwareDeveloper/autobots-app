import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { ListChecks, Sparkles } from 'lucide-react-native';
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
import { IntegrationHealthBanner } from '../../components/diagnostics/IntegrationHealthBanner';
import { LiveMovementsFeed } from '../../components/dashboard/LiveMovementsFeed';
import { TodaysPipelineGrid } from '../../components/dashboard/TodaysPipelineGrid';
import { AppHeader } from '../../components/layout/AppHeader';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { lightTap } from '../../native/haptics';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { activitiesService } from '../../services/activitiesService';
import { integrationsService } from '../../services/integrationsService';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type {
  ActivityMovementFilter,
  ActivityMovementTarget,
  BotFlowRowKey,
  LiveBotFlowItem
} from '../../types/activities.types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ActivitiesTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

export function ActivitiesScreen({ navigation }: Props): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const triggerHome = useSidebarStore((s) => s.triggerHome);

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

  const catalogQuery = useQuery({
    queryKey: ['integrations-catalog', activeTenantId],
    queryFn: () => integrationsService.listCatalog(),
    enabled: Boolean(activeTenantId),
    staleTime: 30000
  });

  const handleNavigateRow = (row: LiveBotFlowItem): void => {
    setFocusedRowKey(row.key);
    const targetAppKey = (row.appKey || row.channelKey || '').trim();
    if (!targetAppKey) {
      navigation.navigate('Apps');
      return;
    }

    // Every app row (including Direct UPI and internal flows) opens the AI-allocated detail card.
    navigation.navigate('AppActivityDetail', {
      appKey: targetAppKey,
      title: row.integrationLabel,
      logoUrl: row.logoUrl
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
        style={{
          paddingTop: insets.top,
          backgroundColor: colors.surface
        }}
      >
        <AppHeader
          variant="contextual"
          title="Live Activities"
          onBack={() => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('HomeTab');
            }
          }}
          rightAction={
            <View style={styles.headerActions}>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => {
                  lightTap();
                  navigation.navigate('AiTasksHub');
                }}
                style={[
                  styles.hubBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border
                  }
                ]}
                accessibilityLabel="Open AI Tasks Hub"
              >
                <ListChecks size={17} color={colors.textPrimary} />
              </TouchableOpacity>
              <HeaderRefreshButton
                isRefreshing={activitiesQuery.isFetching}
                onPress={() => {
                  void Promise.all([
                    activitiesQuery.refetch(),
                    catalogQuery.refetch()
                  ]);
                }}
                accessibilityLabel="Refresh live activities"
              />
            </View>
          }
        />
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 76 }
        ]}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        <IntegrationHealthBanner
          tenantId={activeTenantId}
          onReconnect={(appKey) =>
            navigation.navigate(
              'Apps',
              appKey ? { focusAppKey: appKey, initialSearch: appKey } : undefined
            )
          }
        />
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
              connectedApps={(catalogQuery.data ?? []).filter((app) => app.connected)}
              latencyMs={data.latencyMs}
              selectedRowKey={focusedRowKey}
              onSelectRow={handleNavigateRow}
              onSelectConnectedApp={(app) =>
                navigation.navigate('AppActivityDetail', {
                  appKey: app.appKey,
                  title: app.displayName,
                  logoUrl: app.logoUrl
                })
              }
              onPressStatusBar={() => navigation.navigate('Apps')}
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

      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() => {
          lightTap();
          triggerHome();
          navigation.navigate('HomeTab');
        }}
        style={[
          CARD_ELEVATION,
          styles.askAiFab,
          { bottom: Math.max(insets.bottom, 16) + 10 }
        ]}
        accessibilityRole="button"
        accessibilityLabel="Ask AI and return to Home"
      >
        <Sparkles size={15} strokeWidth={2.2} color="#FFFFFF" />
        <Text style={styles.askAiFabText}>Ask AI</Text>
      </TouchableOpacity>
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
  },
  askAiFab: {
    position: 'absolute',
    right: 16,
    minHeight: 42,
    borderRadius: 999,
    backgroundColor: DESIGN_TOKENS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16
  },
  askAiFabText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0
  },
  hubBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  }
});
