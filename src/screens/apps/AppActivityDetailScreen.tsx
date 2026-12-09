import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowUpRight,
  Clock,
  Pause,
  Play,
  Sparkles,
  Zap
} from 'lucide-react-native';
import React, { useState } from 'react';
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
import type {
  AppLiveDashboardPayload,
  IntegrationCategory
} from '../../types/integrations.types';
import { formatTimeAgoOrClock } from '../../utils/date';

type Props = NativeStackScreenProps<AppStackParamList, 'AppActivityDetail'>;

type DashboardItem = AppLiveDashboardPayload['sections'][number]['items'][number];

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

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ['app-live-dashboard', activeTenantId, appKey],
    queryFn: () => integrationsService.getAppLiveDashboard(appKey),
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

  const handleAnalyzeItem = (item: DashboardItem): void => {
    const resolvedAppKey = data?.appKey ?? appKey;
    const resolvedName = data?.displayName ?? title;
    const budgetMetric = item.metrics?.find((m) =>
      /(budget|amount|balance|spend|price|due)/i.test(m.label)
    );
    const metricsSummary = (item.metrics ?? [])
      .map((m) => `${m.label}: ${m.value}`)
      .join(', ');

    const payloadJson = JSON.stringify({
      appKey: resolvedAppKey,
      displayName: resolvedName,
      itemId: item.id,
      itemTitle: item.title,
      status: item.statusBadge ?? item.toggleAction?.currentState ?? data?.status ?? 'ACTIVE',
      budget: budgetMetric?.value ?? item.subtitle ?? undefined,
      metrics: item.metrics ?? [],
      createdByJeenu: Boolean(item.createdByJeenu)
    });

    const prompt = `[Analyze Connected App / Task] Analyze "${item.title}" in ${resolvedName} (${metricsSummary || item.subtitle || 'live task'}). Load relevant skills and explain enna poitu iruku (current status) and ena ena mathanum (recommended changes) with actionable options.\nContext: ${payloadJson}`;
    navigateHomeAskAi(prompt);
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

    const prompt = `[Analyze Connected App / Task] Analyze overall ${resolvedName} account & workflows (${kpiSummary || data?.statusSummary || 'live dashboard'}). Load relevant skills and tell me enna poitu iruku (current status) and ena ena mathanum (recommended changes).\nContext: ${payloadJson}`;
    navigateHomeAskAi(prompt);
  };

  const handleToggleItem = async (item: DashboardItem): Promise<void> => {
    if (!item.toggleAction || togglingId) {
      return;
    }
    lightTap();
    setTogglingId(item.id);
    const nextState: 'ACTIVE' | 'PAUSED' =
      item.toggleAction.currentState === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';

    try {
      await integrationsService.executeAction(
        data?.appKey ?? appKey,
        item.toggleAction.actionKey,
        {
          campaignId: item.toggleAction.targetId,
          id: item.toggleAction.targetId,
          status: nextState
        }
      );
      successPulse();
      showToast({
        type: 'success',
        message: `${item.title} ${nextState === 'ACTIVE' ? 'activated' : 'paused'}`
      });
      await Promise.all([
        dashboardQuery.refetch(),
        queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] })
      ]);
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Unable to update item status'
      });
    } finally {
      setTogglingId(null);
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
            label: 'Paused'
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
              onPress={() => void dashboardQuery.refetch()}
              accessibilityLabel="Refresh live app dashboard"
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
          {data?.status === 'DISCONNECTED' ? (
            <View
              style={[
                CARD_ELEVATION,
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border
                }
              ]}
            >
              <Text
                style={[
                  styles.summarySubtitle,
                  { fontSize: rf(12.8), color: colors.textSecondary }
                ]}
              >
                {data.statusSummary}
              </Text>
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
            </View>
          ) : data?.statusSummary ? (
            <Text
              numberOfLines={2}
              style={[
                styles.liveSummaryLine,
                { fontSize: rf(12.2), color: colors.textSecondary }
              ]}
            >
              {data.statusSummary}
            </Text>
          ) : null}

          {dashboardQuery.isLoading && !data ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={DESIGN_TOKENS.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Fetching live dashboard...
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
            </View>
          ) : data ? (
            <>
              {/* KPI Grid */}
              {data.kpis.length > 0 ? (
                <View style={styles.kpiGrid}>
                  {data.kpis.map((kpi) => {
                    const valueColor =
                      kpi.tone === 'success'
                        ? isDark
                          ? '#4ADE80'
                          : '#15803D'
                        : kpi.tone === 'warning'
                          ? isDark
                            ? '#FBBF24'
                            : '#B45309'
                          : colors.textPrimary;
                    return (
                      <View
                        key={kpi.label}
                        style={[
                          CARD_ELEVATION,
                          styles.kpiCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border
                          }
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.kpiLabel,
                            { fontSize: rf(11.5), color: colors.textMuted }
                          ]}
                        >
                          {kpi.label}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.kpiValue,
                            { fontSize: rf(19), color: valueColor }
                          ]}
                        >
                          {kpi.value}
                        </Text>
                        {kpi.subtext ? (
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.kpiSub,
                              { fontSize: rf(11.2), color: colors.textSecondary }
                            ]}
                          >
                            {kpi.subtext}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : null}

              {/* Dynamic Sections */}
              {data.sections.map((section) => (
                <View
                  key={section.id}
                  style={[
                    CARD_ELEVATION,
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border
                    }
                  ]}
                >
                  <View style={styles.sectionHeader}>
                    <Activity
                      size={15}
                      strokeWidth={2}
                      color={isDark ? '#60A5FA' : DESIGN_TOKENS.primary}
                    />
                    <Text
                      style={[
                        styles.sectionTitle,
                        { fontSize: rf(14), color: colors.textPrimary }
                      ]}
                    >
                      {section.title}
                    </Text>
                  </View>

                  {section.items.length === 0 ? (
                    <Text
                      style={[
                        styles.emptyText,
                        { fontSize: rf(12.8), color: colors.textSecondary }
                      ]}
                    >
                      {section.emptyText}
                    </Text>
                  ) : (
                    <View style={styles.itemsList}>
                      {section.items.map((item) => {
                        const toneStyle =
                          item.statusTone === 'success'
                            ? {
                                bg: isDark ? '#052E16' : '#DCFCE7',
                                text: isDark ? '#4ADE80' : '#15803D'
                              }
                            : item.statusTone === 'warning'
                              ? {
                                  bg: isDark ? '#451A03' : '#FEF3C7',
                                  text: isDark ? '#FCD34D' : '#B45309'
                                }
                              : {
                                  bg: isDark ? '#27272A' : '#F1F5F9',
                                  text: colors.textSecondary
                                };
                        const isBusy = togglingId === item.id;
                        const isActiveState =
                          item.toggleAction?.currentState === 'ACTIVE';

                        return (
                          <View
                            key={item.id}
                            style={[
                              styles.itemRow,
                              {
                                backgroundColor: isDark
                                  ? colors.elevated
                                  : '#F8FAFC',
                                borderColor: colors.border
                              }
                            ]}
                          >
                            <View style={styles.itemTopRow}>
                              <View style={styles.flexOne}>
                                <Text
                                  numberOfLines={2}
                                  style={[
                                    styles.itemTitle,
                                    {
                                      fontSize: rf(13.5),
                                      color: colors.textPrimary
                                    }
                                  ]}
                                >
                                  {item.title}
                                </Text>
                                {item.subtitle ? (
                                  <Text
                                    numberOfLines={2}
                                    style={[
                                      styles.itemSub,
                                      {
                                        fontSize: rf(12),
                                        color: colors.textSecondary
                                      }
                                    ]}
                                  >
                                    {item.subtitle}
                                  </Text>
                                ) : null}
                              </View>
                              <View style={styles.itemBadgeStack}>
                                {item.statusBadge ? (
                                  <View
                                    style={[
                                      styles.statusBadge,
                                      { backgroundColor: toneStyle.bg }
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.statusBadgeText,
                                        { color: toneStyle.text }
                                      ]}
                                    >
                                      {item.statusBadge}
                                    </Text>
                                  </View>
                                ) : null}
                                {item.createdByJeenu ? (
                                  <View
                                    style={[
                                      styles.jeenuBadge,
                                      {
                                        backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF',
                                        borderColor: isDark ? '#4338CA' : '#C7D2FE'
                                      }
                                    ]}
                                  >
                                    <Sparkles
                                      size={10}
                                      strokeWidth={2.2}
                                      color={isDark ? '#A5B4FC' : '#4F46E5'}
                                    />
                                    <Text
                                      style={[
                                        styles.jeenuBadgeText,
                                        { color: isDark ? '#C7D2FE' : '#4338CA' }
                                      ]}
                                    >
                                      Jeenu AI
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            </View>

                            {item.metrics && item.metrics.length > 0 ? (
                              <View style={styles.metricsWrap}>
                                {item.metrics.map((metric) => (
                                  <View
                                    key={`${item.id}-${metric.label}`}
                                    style={[
                                      styles.metricChip,
                                      {
                                        backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                                        borderColor: colors.border
                                      }
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.metricLabel,
                                        { fontSize: rf(10.8), color: colors.textMuted }
                                      ]}
                                    >
                                      {metric.label}:{' '}
                                    </Text>
                                    <Text
                                      style={[
                                        styles.metricValue,
                                        { fontSize: rf(11.3), color: colors.textPrimary }
                                      ]}
                                    >
                                      {metric.value}
                                    </Text>
                                  </View>
                                ))}
                              </View>
                            ) : null}

                            <View style={styles.itemActionsRow}>
                              {item.toggleAction ? (
                                <TouchableOpacity
                                  activeOpacity={0.82}
                                  disabled={isBusy}
                                  onPress={() => void handleToggleItem(item)}
                                  style={[
                                    styles.toggleBtn,
                                    {
                                      backgroundColor: isActiveState
                                        ? isDark
                                          ? '#451A03'
                                          : '#FEF3C7'
                                        : isDark
                                          ? '#172554'
                                          : '#EFF6FF',
                                      borderColor: isActiveState
                                        ? '#D97706'
                                        : DESIGN_TOKENS.primary
                                    }
                                  ]}
                                  accessibilityRole="button"
                                >
                                  {isBusy ? (
                                    <ActivityIndicator
                                      size="small"
                                      color={
                                        isActiveState
                                          ? '#D97706'
                                          : DESIGN_TOKENS.primary
                                      }
                                    />
                                  ) : isActiveState ? (
                                    <>
                                      <Pause size={13} color="#D97706" />
                                      <Text
                                        style={[
                                          styles.toggleBtnText,
                                          { color: '#D97706', fontSize: rf(12) }
                                        ]}
                                      >
                                        Pause
                                      </Text>
                                    </>
                                  ) : (
                                    <>
                                      <Play
                                        size={13}
                                        color={DESIGN_TOKENS.primary}
                                      />
                                      <Text
                                        style={[
                                          styles.toggleBtnText,
                                          {
                                            color: DESIGN_TOKENS.primary,
                                            fontSize: rf(12)
                                          }
                                        ]}
                                      >
                                        Activate
                                      </Text>
                                    </>
                                  )}
                                </TouchableOpacity>
                              ) : null}

                              <TouchableOpacity
                                activeOpacity={0.82}
                                onPress={() => handleAnalyzeItem(item)}
                                style={[
                                  styles.aiAnalyzeBtn,
                                  {
                                    backgroundColor: isDark ? '#1E1B4B' : '#EEF2FF',
                                    borderColor: isDark ? '#4F46E5' : '#A5B4FC'
                                  }
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel={`Analyze ${item.title} with Jeenu AI`}
                              >
                                <Sparkles
                                  size={13}
                                  strokeWidth={2.1}
                                  color={isDark ? '#A5B4FC' : '#4F46E5'}
                                />
                                <Text
                                  style={[
                                    styles.aiAnalyzeBtnText,
                                    {
                                      color: isDark ? '#C7D2FE' : '#4338CA',
                                      fontSize: rf(11.8)
                                    }
                                  ]}
                                >
                                  AI Analyze
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              ))}

              {/* Recent Bot Executions */}
              {data.recentExecutions.length > 0 ? (
                <View
                  style={[
                    CARD_ELEVATION,
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border
                    }
                  ]}
                >
                  <View style={styles.sectionHeader}>
                    <Clock size={15} strokeWidth={2} color={colors.textMuted} />
                    <Text
                      style={[
                        styles.sectionTitle,
                        { fontSize: rf(14), color: colors.textPrimary }
                      ]}
                    >
                      Recent Bot Executions
                    </Text>
                  </View>

                  <View style={styles.itemsList}>
                    {data.recentExecutions.slice(0, 8).map((exec) => (
                      <View
                        key={exec.id}
                        style={[
                          styles.execRow,
                          { borderBottomColor: colors.border }
                        ]}
                      >
                        <View style={styles.flexOne}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.execTitle,
                              { fontSize: rf(13), color: colors.textPrimary }
                            ]}
                          >
                            {exec.title}
                          </Text>
                          {exec.detail ? (
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.execDetail,
                                {
                                  fontSize: rf(11.8),
                                  color: colors.textSecondary
                                }
                              ]}
                            >
                              {exec.detail}
                            </Text>
                          ) : null}
                        </View>
                        <View style={styles.execRight}>
                          <Text
                            style={[
                              styles.execStatus,
                              {
                                fontSize: rf(11.2),
                                color:
                                  exec.status === 'EXECUTED'
                                    ? '#16A34A'
                                    : '#D97706'
                              }
                            ]}
                          >
                            {exec.status}
                          </Text>
                          <Text
                            style={[
                              styles.execTime,
                              { fontSize: rf(11), color: colors.textMuted }
                            ]}
                          >
                            {formatTimeAgoOrClock(exec.timestamp)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Quick AI Prompts */}
              {data.quickPrompts.length > 0 ? (
                <View
                  style={[
                    CARD_ELEVATION,
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border
                    }
                  ]}
                >
                  <View style={styles.sectionHeader}>
                    <Zap
                      size={15}
                      strokeWidth={2}
                      color={isDark ? '#FBBF24' : '#D97706'}
                    />
                    <Text
                      style={[
                        styles.sectionTitle,
                        { fontSize: rf(14), color: colors.textPrimary }
                      ]}
                    >
                      Quick Actions with AI
                    </Text>
                  </View>
                  <View style={styles.promptsWrap}>
                    {data.quickPrompts.map((qp) => (
                      <TouchableOpacity
                        key={qp.label}
                        activeOpacity={0.8}
                        onPress={() => navigateHomeAskAi(qp.prompt)}
                        style={[
                          styles.promptChip,
                          {
                            backgroundColor: isDark ? '#172554' : '#EFF6FF',
                            borderColor: isDark ? '#1E3A8A' : '#BFDBFE'
                          }
                        ]}
                        accessibilityRole="button"
                      >
                        <Text
                          style={[
                            styles.promptChipText,
                            {
                              fontSize: rf(12.5),
                              color: isDark ? '#93C5FD' : DESIGN_TOKENS.primary
                            }
                          ]}
                        >
                          {qp.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}
            </>
          ) : null}
        </ScrollView>

        {/* Bottom Floating AI Bar -> Analyze App or open Home AI Chat */}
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
    gap: 8
  },
  headerStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4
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
  liveSummaryLine: {
    fontFamily: FONT_FAMILY.medium,
    paddingHorizontal: 2
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12
  },
  summarySubtitle: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 17
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  statusBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11
  },
  jeenuBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  jeenuBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5
  },
  connectBtn: {
    minHeight: 42,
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
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  kpiCard: {
    width: '48.5%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 3
  },
  kpiLabel: {
    fontFamily: FONT_FAMILY.medium
  },
  kpiValue: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  },
  kpiSub: {
    fontFamily: FONT_FAMILY.regular
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  emptyText: {
    fontFamily: FONT_FAMILY.regular,
    lineHeight: 18
  },
  itemsList: {
    gap: 9
  },
  itemRow: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
    gap: 8
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8
  },
  itemBadgeStack: {
    alignItems: 'flex-end',
    gap: 4
  },
  itemTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontWeight: '700'
  },
  itemSub: {
    marginTop: 2,
    fontFamily: FONT_FAMILY.regular
  },
  metricsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  metricLabel: {
    fontFamily: FONT_FAMILY.medium
  },
  metricValue: {
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums']
  },
  itemActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8
  },
  toggleBtn: {
    minHeight: 34,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  toggleBtnText: {
    fontFamily: FONT_FAMILY.bold
  },
  aiAnalyzeBtn: {
    minHeight: 34,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  aiAnalyzeBtnText: {
    fontFamily: FONT_FAMILY.bold
  },
  execRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  execTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  execDetail: {
    marginTop: 1,
    fontFamily: FONT_FAMILY.regular
  },
  execRight: {
    alignItems: 'flex-end',
    gap: 2
  },
  execStatus: {
    fontFamily: FONT_FAMILY.bold
  },
  execTime: {
    fontFamily: FONT_FAMILY.regular
  },
  promptsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  promptChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  promptChipText: {
    fontFamily: FONT_FAMILY.semibold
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
