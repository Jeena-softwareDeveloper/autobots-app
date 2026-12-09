import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Sparkles } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBrandLogo } from '../../components/apps/AppBrandLogo';
import { GenerativeUiCard } from '../../components/chat/GenerativeUiCard';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { HeaderRefreshButton } from '../../components/ui/HeaderRefreshButton';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { integrationsService } from '../../services/integrationsService';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { useResponsiveScale } from '../../theme/responsive';
import { CARD_ELEVATION, DESIGN_TOKENS } from '../../theme/tokens';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';
import type { IntegrationCategory } from '../../types/integrations.types';
import type { GenerativeUiRow } from '../../types/jeenu.types';

type Props = NativeStackScreenProps<AppStackParamList, 'AppActivityDetail'>;

function toIntegrationCategory(raw?: string): IntegrationCategory {
  if (
    raw === 'MARKETING' ||
    raw === 'COMMUNICATION' ||
    raw === 'PRODUCTIVITY' ||
    raw === 'COMMERCE' ||
    raw === 'CRM'
  ) {
    return raw;
  }
  return 'PRODUCTIVITY';
}

export function AppActivityDetailScreen({
  navigation,
  route
}: Props): React.JSX.Element {
  const { appKey, title, logoUrl } = route.params;
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const triggerPrompt = useSidebarStore((s) => s.triggerPrompt);
  const triggerHome = useSidebarStore((s) => s.triggerHome);
  const showToast = useToastStore((s) => s.showToast);
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const [runningActionKey, setRunningActionKey] = useState<string | null>(null);
  const forceRefreshRef = useRef(false);
  const dashboardQueryKey = ['app-live-dashboard', activeTenantId, appKey] as const;

  const dashboardQuery = useQuery({
    queryKey: dashboardQueryKey,
    queryFn: async () => {
      const forceRefresh = forceRefreshRef.current;
      forceRefreshRef.current = false;
      return integrationsService.getAppLiveDashboard(appKey, { refresh: forceRefresh });
    },
    enabled: Boolean(activeTenantId),
    refetchInterval: 30000,
    staleTime: 10000
  });

  const data = dashboardQuery.data;

  const navigateHomeAskAi = (promptText?: string): void => {
    lightTap();
    if (promptText) {
      triggerPrompt(promptText);
    } else {
      triggerHome();
    }
    navigation.navigate('MainTabs', { screen: 'HomeTab' });
  };

  const handleAnalyzeApp = (): void => {
    const resolvedAppKey = data?.appKey ?? appKey;
    const resolvedName = data?.displayName ?? title;
    const kpiSummary = (data?.kpis ?? []).map((k) => `${k.label}: ${k.value}`).join(', ');
    const payloadJson = JSON.stringify({
      appKey: resolvedAppKey,
      displayName: resolvedName,
      status: data?.status ?? 'ACTIVE',
      statusSummary: data?.statusSummary ?? '',
      kpis: data?.kpis ?? []
    });

    navigateHomeAskAi(
      `[Analyze Connected App / Task] Analyze overall ${resolvedName} account & workflows (${kpiSummary || data?.statusSummary || 'live dashboard'}). Load relevant skills and tell me enna poitu iruku (current status) and ena ena mathanum (recommended changes).\nContext: ${payloadJson}`
    );
  };

  const refreshDashboard = (): void => {
    forceRefreshRef.current = true;
    void dashboardQuery.refetch();
    void queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] });
  };

  const handleRowAction = async (row: GenerativeUiRow): Promise<void> => {
    if (!row.liveAction) {
      if (row.actionPrompt) {
        navigateHomeAskAi(row.actionPrompt);
      }
      return;
    }
    if (runningActionKey) {
      return;
    }

    lightTap();
    setRunningActionKey(row.liveAction.actionKey);
    try {
      const res = await integrationsService.runLiveAction(
        data?.appKey ?? appKey,
        row.liveAction.actionKey,
        row.liveAction.inputs
      );
      if (res.dashboard) {
        queryClient.setQueryData(dashboardQueryKey, res.dashboard);
      }
      successPulse();
      showToast({ type: 'success', message: `${row.title} updated live` });
      void queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to run live action'
      });
    } finally {
      setRunningActionKey(null);
    }
  };

  const statusTone =
    data?.status === 'ACTIVE' || !data
      ? {
          bg: isDark ? '#052E16' : '#DCFCE7',
          text: isDark ? '#4ADE80' : '#15803D',
          dot: '#22C55E',
          label: 'Connected'
        }
      : data.status === 'NEEDS_ATTENTION'
        ? {
            bg: isDark ? '#451A03' : '#FEF3C7',
            text: isDark ? '#FCD34D' : '#B45309',
            dot: '#F59E0B',
            label: 'Needs attention'
          }
        : {
            bg: isDark ? '#450A0A' : '#FEE2E2',
            text: isDark ? '#FCA5A5' : '#DC2626',
            dot: '#EF4444',
            label: 'Offline'
          };

  return (
    <ScreenWrapper edges={['left', 'right', 'top']} noPadding>
      <AppHeader
        variant="contextual"
        title={data?.displayName ?? title}
        leftElement={
          <AppBrandLogo
            appKey={data?.appKey ?? appKey}
            category={toIntegrationCategory(data?.category)}
            logoUrl={data?.logoUrl ?? logoUrl}
            isDark={isDark}
            size={17}
            boxSize={28}
          />
        }
        onBack={() => navigation.goBack()}
        rightAction={
          <View style={styles.headerRightCluster}>
            <View
              style={[styles.headerStatusPill, { backgroundColor: statusTone.bg }]}
            >
              <View
                style={[styles.headerStatusDot, { backgroundColor: statusTone.dot }]}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.headerStatusText,
                  { color: statusTone.text, fontSize: rf(11) }
                ]}
              >
                {statusTone.label}
              </Text>
            </View>
            <HeaderRefreshButton
              isRefreshing={dashboardQuery.isFetching}
              onPress={refreshDashboard}
              accessibilityLabel="Refresh live app dashboard with fresh AI layout"
            />
          </View>
        }
      />

      <View style={styles.flexOne}>
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 98 }
          ]}
          showsVerticalScrollIndicator={false}
        >
          {dashboardQuery.isLoading && !data ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={DESIGN_TOKENS.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Allocating AI dashboard...
              </Text>
            </View>
          ) : dashboardQuery.isError && !data ? (
            <View
              style={[
                CARD_ELEVATION,
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border }
              ]}
            >
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {dashboardQuery.error instanceof Error
                  ? dashboardQuery.error.message
                  : 'Unable to load app live dashboard.'}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={refreshDashboard}
                style={styles.retryBtn}
                accessibilityRole="button"
              >
                <Text style={[styles.retryBtnText, { fontSize: rf(13) }]}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : data ? (
            <>
              <GenerativeUiCard
                data={data.generativeUi}
                onRowAction={(row) => {
                  void handleRowAction(row);
                }}
                onRunPrompt={(prompt) => navigateHomeAskAi(prompt)}
              />

              {data.status === 'DISCONNECTED' ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    lightTap();
                    navigation.navigate('Apps', {
                      focusAppKey: data.appKey,
                      autoConnect: true
                    });
                  }}
                  style={styles.connectBtn}
                  accessibilityRole="button"
                >
                  <ArrowUpRight size={15} strokeWidth={2.2} color="#FFFFFF" />
                  <Text style={[styles.connectBtnText, { fontSize: rf(13.5) }]}>
                    Connect {data.displayName}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </>
          ) : null}
        </ScrollView>

        <View
          pointerEvents="box-none"
          style={[
            styles.floatingBar,
            { bottom: Math.max(insets.bottom, 16) + 10 }
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleAnalyzeApp}
            style={[
              CARD_ELEVATION,
              styles.analyzeAppFab,
              {
                backgroundColor: isDark ? '#1E1B4B' : '#FFFFFF',
                borderColor: isDark ? '#4F46E5' : '#C7D2FE'
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Analyze ${data?.displayName ?? title} with AI`}
          >
            <Sparkles
              size={14}
              strokeWidth={2.2}
              color={isDark ? '#A5B4FC' : '#4F46E5'}
            />
            <Text
              style={[
                styles.analyzeAppFabText,
                { color: isDark ? '#C7D2FE' : '#4338CA' }
              ]}
            >
              Analyze App
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => navigateHomeAskAi()}
            style={[CARD_ELEVATION, styles.askAiFab]}
            accessibilityRole="button"
            accessibilityLabel="Ask AI and go to Home Chat"
          >
            <Sparkles size={15} strokeWidth={2.2} color="#FFFFFF" />
            <Text style={styles.askAiFabText}>Ask AI</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1
  },
  headerRightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  headerStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    flexShrink: 0
  },
  headerStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 999
  },
  headerStatusText: {
    fontFamily: FONT_FAMILY.bold
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12
  },
  emptyText: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  },
  retryBtn: {
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: DESIGN_TOKENS.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold
  },
  connectBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: DESIGN_TOKENS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  connectBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold
  },
  loadingWrap: {
    paddingVertical: 36,
    alignItems: 'center',
    gap: 8
  },
  loadingText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13
  },
  floatingBar: {
    position: 'absolute',
    right: 16,
    left: 16,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10
  },
  analyzeAppFab: {
    minHeight: 42,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14
  },
  analyzeAppFabText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13
  },
  askAiFab: {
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
  }
});
